---
id: rate-limiting
title: Rate Limiting Protocol
triggers: [rate limit, throttle, token bucket, leaky bucket, quota, 429, rate limiting]
domains: [api, backend]
taskTypes: [feature, security-review]
weight: 8
---

# Rate Limiting Protocol

Rate limiting = API'yi abuse/DoS'tan koruma + ücretli tier'ı zorunlu kılma. **In-memory counter multi-instance'da kırılır**, prod'da Redis zorunlu. Algoritma seçimi işin karakterine bağlıdır.

## Algoritmalar

| Algoritma | Doğruluk | Memory | Burst | Kullanım |
|---|---|---|---|---|
| Fixed window | Düşük | Düşük | Window sınırında 2x burst | Basit, iç servis |
| Sliding window log | Yüksek | Yüksek (her istek kayıt) | Hayır | Doğruluk kritikse |
| Sliding window counter | Yüksek | Düşük | Kontrollü | **Önerilen (public API)** |
| Token bucket | Orta | Düşük | Evet (burst allowed) | User-facing burstable |
| Leaky bucket | Düşük | Düşük | Hayır (smooth) | Downstream protection |

### Fixed Window (naive)
```
[0-60s] -> 100 istek say, 61. sn'de sıfırla
Sorun: 59-61 arası 200 istek gecirebilir (boundary burst).
```

### Sliding Window Counter (önerilen)
```
weight = (prev_window_count * (1 - elapsed_in_curr/window)) + curr_window_count
Ornek: 75 + (100 * 0.25) = 100 -> limit 100 ise reddet
Hem dogru hem ucuz (sadece 2 counter).
```

## Redis Atomic Implementation

```lua
-- WRONG - race condition: GET, check, SET (TOCTOU)
-- iki istek ayni anda GET yapip ikisi de gecer

-- RIGHT - INCR atomik, TTL ilk INCR'de set edilir
-- rate_limit.lua
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])

local current = redis.call('INCR', key)
if current == 1 then
  redis.call('EXPIRE', key, window)
end

if current > limit then
  local ttl = redis.call('TTL', key)
  return {0, limit, 0, ttl}  -- blocked
end
return {1, limit, limit - current, redis.call('TTL', key)}  -- allowed
```

```js
// Node.js caller
const [allowed, limit, remaining, reset] = await redis.eval(
  RATE_LIMIT_LUA,
  1,                      // KEYS sayısı
  `ratelimit:user:${userId}:${endpoint}`,
  100,                    // limit
  60                      // window seconds
)

res.setHeader('X-RateLimit-Limit', limit)
res.setHeader('X-RateLimit-Remaining', remaining)
res.setHeader('X-RateLimit-Reset', Math.floor(Date.now()/1000) + reset)

if (!allowed) {
  res.setHeader('Retry-After', reset)
  return res.status(429).json({ error: 'Too Many Requests' })
}
```

## Express + rate-limit-redis

```js
import rateLimit from 'express-rate-limit'
import RedisStore from 'rate-limit-redis'
import { createClient } from 'redis'

const redis = createClient({ url: process.env.REDIS_URL })
await redis.connect()

// WRONG - default in-memory, 4 instance = 4x limit
app.use(rateLimit({ windowMs: 60_000, max: 100 }))

// RIGHT - Redis-backed, cluster-safe
app.use(rateLimit({
  store: new RedisStore({ sendCommand: (...args) => redis.sendCommand(args) }),
  windowMs: 60_000,
  max: (req) => req.user?.tier === 'pro' ? 1000 : 100,  // tier-based
  keyGenerator: (req) => req.user?.id ?? req.ip,
  skip: (req) => INTERNAL_IPS.has(req.ip),               // bypass
  standardHeaders: 'draft-7',                            // RFC 6585 + RateLimit-*
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'rate_limited',
      retryAfter: res.getHeader('Retry-After')
    })
  }
}))
```

## Tier Tablosu (örnek SaaS)

```ts
const TIERS = {
  anonymous: { rpm: 20,   rph: 200,   burst: 5 },
  free:      { rpm: 60,   rph: 1000,  burst: 10 },
  pro:       { rpm: 600,  rph: 10000, burst: 50 },
  enterprise:{ rpm: 6000, rph: 100000, burst: 200 },
}
```

Key hiyerarşisi:
1. `ip:<ip>` — anonymous kapısı
2. `user:<id>` — giriş yapmış
3. `apikey:<key>` — server-to-server
4. `endpoint:<path>` — ağır endpoint ekstra sınırlı (örn. `/search` 10/min)

## Token Bucket (burst izni)

```js
// kullanici 10 token ile baslar, saniyede 1 token eklenir, max 10
// buyuk burst yapabilir ama ortalama 1 rps'e duser
async function tokenBucket(key, capacity = 10, refillRate = 1) {
  const now = Date.now()
  const data = await redis.hGetAll(key)
  const tokens = parseFloat(data.tokens ?? capacity)
  const last = parseInt(data.last ?? now)
  const refilled = Math.min(capacity, tokens + (now - last) / 1000 * refillRate)
  if (refilled < 1) return false
  await redis.hSet(key, { tokens: refilled - 1, last: now })
  await redis.expire(key, 3600)
  return true
}
```

## Response Header Standardı (RFC draft-polli-ratelimit-headers)

```
RateLimit-Limit: 100
RateLimit-Remaining: 42
RateLimit-Reset: 58            # saniye (Retry-After formatı ile aynı)
Retry-After: 58                # 429'da zorunlu
```

## DDoS Katmanları (defense in depth)

1. **Cloudflare / AWS Shield** — L3/L4 flood
2. **WAF** (Cloudflare Rules, AWS WAF) — L7 pattern attack
3. **Cloudflare Rate Limiting Rules** — edge'de 10k rps rahat
4. **App-level rate limit** (Redis) — business logic
5. **Database connection pool limit** — last line

## Gözlemlenebilirlik

- `rate_limit.blocked` counter metric, `endpoint` + `tier` tag'leri
- %5'ten fazla block oranı alarmı (ya saldırı ya da limit çok düşük)
- Top 10 blocked key'i dashboard'da göster

## Claude Kurallari

- Rate limit store **ASLA in-memory olmasın** (test hariç); prod = Redis
- Header trio zorunlu: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` + 429'da `Retry-After`
- Anonymous/free/pro/enterprise tier'ları ilk sürümde tanımla; sonra eklemek zor
- Lua script ile atomik INCR+EXPIRE; JS'de GET+SET yazma (TOCTOU)
- `/login`, `/search`, `/upload` gibi ağır endpoint'lere ayrı düşük limit koy
- 429 response'u loglanır ama body'de detay sızdırma
- Internal servisler için IP allowlist bypass; allowlist config'den gelsin
- Cloudflare Rate Limiting Rules'u edge'de aç; origin korumayı ekle
- Blocked oranı %5'i aşarsa alert kur
