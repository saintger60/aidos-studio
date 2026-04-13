---
id: cache-warming
title: Cache Warming Strategies
triggers: [cache warming, cache preload, cold cache, cache, warm up]
domains: [performance, backend]
taskTypes: [performance-tuning]
weight: 4
---

# Cache Warming Strategies

## Neden Kritik?

Soğuk cache + trafik patlaması = **cache stampede** (thundering herd).
Yüzlerce istek aynı anda cache miss yapar, hepsi DB'ye gider, sistem çöker.
Deploy sonrası, restart sonrası ve ölçeklendirme sırasında bu risk en yüksektir.

---

## Strateji 1: Startup Warming

```typescript
// YANLIS: uygulamayı cache'siz başlat, trafiği direkt al
app.listen(port, () => {
  console.log("Server ready"); // cache boş!
});

// DOGRU: ready olmadan önce kritik key'leri yükle
async function warmCache(redis: Redis): Promise<void> {
  console.log("Warming cache...");

  const warmingTasks = [
    warmFeatureFlags(redis),
    warmTopProducts(redis),
    warmSiteConfig(redis),
  ];

  // Timeout ile güvenli — warm başarısız olsa bile app başlar
  await Promise.race([
    Promise.all(warmingTasks),
    new Promise<void>((resolve) =>
      setTimeout(() => {
        console.warn("Cache warming timeout — starting anyway");
        resolve();
      }, 10_000) // 10 sn max wait
    ),
  ]);

  console.log("Cache warm complete");
}

async function warmFeatureFlags(redis: Redis): Promise<void> {
  const flags = await db.featureFlags.findAll({ where: { active: true } });
  const pipeline = redis.pipeline();
  for (const flag of flags) {
    pipeline.set(`ff:${flag.key}`, JSON.stringify(flag), "EX", 3600);
  }
  await pipeline.exec();
}

// Health check: cache'in hazır olup olmadığını kontrol et
let cacheWarmed = false;
app.get("/health/ready", (req, res) => {
  if (!cacheWarmed) {
    return res.status(503).json({ status: "warming" });
  }
  res.json({ status: "ready" });
});

// Load balancer bu endpoint'i poll eder — ready olana kadar trafik göndermez
```

---

## Strateji 2: Dump-and-Restore (Blue/Green Deploy)

```bash
# Eski instance'dan (blue) Redis snapshot al
redis-cli -h blue-redis BGSAVE
# RDB dosyasını kopyala
scp blue-redis:/var/lib/redis/dump.rdb /tmp/dump.rdb

# Yeni instance'a (green) restore et
# Redis başlamadan önce rdb dosyasını yerine koy
cp /tmp/dump.rdb /var/lib/redis/dump.rdb
systemctl start redis

# Artık green instance warm cache ile başlıyor
```

```typescript
// Uygulama kodu: blue/green geçişinde cache invalidation
async function onDeploy(redis: Redis) {
  // Versiyon tag'li key'ler: eski deploy key'leri hâlâ geçerli
  const deployId = process.env.DEPLOY_ID; // "2026-04-12-abc123"
  await redis.set("current:deploy", deployId);

  // Kritik key'leri yeniden üret (restore sırasında stale olabilir)
  await warmFeatureFlags(redis);
}
```

---

## Strateji 3: Scheduled Warming (Öngörülebilir Spike)

```typescript
import { CronJob } from "cron";

// Market açılmadan 5 dakika önce cache'i ısıt
const warmBeforeMarketOpen = new CronJob(
  "55 8 * * 1-5",     // Pazartesi-Cuma 08:55
  async () => {
    console.log("Pre-warming for market open...");
    await warmDashboardData(redis);
    await warmTickerPrices(redis);
  },
  null,
  true,
  "America/New_York" // explicit timezone
);

// Flash sale öncesi warming
async function warmForSale(saleId: string): Promise<void> {
  const products = await db.saleProducts.findAll({ where: { saleId } });
  const pipeline = redis.pipeline();
  for (const p of products) {
    pipeline.setex(`product:${p.id}`, 7200, JSON.stringify(p));
    pipeline.setex(`inventory:${p.id}`, 60, String(p.stock)); // kısa TTL, değişken
  }
  await pipeline.exec();
}
```

---

## Strateji 4: Refresh-Ahead (Stale-While-Revalidate)

```typescript
// Stale-while-revalidate: eski değeri sun, arka planda yenile
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  staleUntil: number; // expiresAt + grace period
}

async function getWithRefreshAhead<T>(
  redis: Redis,
  key: string,
  fetch: () => Promise<T>,
  ttlSeconds: number,
  staleSeconds = 60 // grace period
): Promise<T> {
  const raw = await redis.get(key);

  if (raw) {
    const entry: CacheEntry<T> = JSON.parse(raw);
    const now = Date.now();

    // Expiry yaklaşıyorsa arka planda yenile (non-blocking)
    if (now > entry.expiresAt - staleSeconds * 1000) {
      // Blocking etme — fire and forget
      fetch()
        .then((fresh) => {
          const newEntry: CacheEntry<T> = {
            data: fresh,
            expiresAt: Date.now() + ttlSeconds * 1000,
            staleUntil: Date.now() + (ttlSeconds + staleSeconds) * 1000,
          };
          redis.setex(key, ttlSeconds + staleSeconds, JSON.stringify(newEntry));
        })
        .catch(console.error);
    }

    // Stale grace period içindeyse sun
    if (now < entry.staleUntil) {
      return entry.data;
    }
  }

  // Cache miss: fetch et ve sakla
  const data = await fetch();
  const entry: CacheEntry<T> = {
    data,
    expiresAt: Date.now() + ttlSeconds * 1000,
    staleUntil: Date.now() + (ttlSeconds + staleSeconds) * 1000,
  };
  await redis.setex(key, ttlSeconds + staleSeconds, JSON.stringify(entry));
  return data;
}
```

---

## Strateji 5: Stampede Koruması (Singleflight / Distributed Lock)

```typescript
// PROBLEM: cache miss anında 100 istek aynı anda DB'ye gider
// COZUM: ilk istek fetch eder, diğerleri bekler

import { Mutex } from "async-mutex"; // veya Redis SET NX

// In-process singleflight (tek instance)
const inFlight = new Map<string, Promise<unknown>>();

async function cachedFetch<T>(
  key: string,
  fetch: () => Promise<T>,
  ttl: number
): Promise<T> {
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  // Zaten devam eden bir fetch var mı?
  if (inFlight.has(key)) {
    return inFlight.get(key) as Promise<T>;
  }

  // Yeni fetch başlat
  const promise = fetch().then(async (data) => {
    await redis.setex(key, ttl, JSON.stringify(data));
    inFlight.delete(key);
    return data;
  });

  inFlight.set(key, promise);
  return promise;
}

// Distributed lock (çok instance — Redis SET NX)
async function cachedFetchDistributed<T>(
  redis: Redis,
  key: string,
  fetch: () => Promise<T>,
  ttl: number
): Promise<T> {
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const lockKey = `lock:${key}`;
  const lockTtl = 5; // 5 saniye max

  // Lock al (SET NX EX — atomic)
  const acquired = await redis.set(lockKey, "1", "EX", lockTtl, "NX");

  if (!acquired) {
    // Başka instance fetch ediyor — kısa bekle ve tekrar dene
    await new Promise((r) => setTimeout(r, 100));
    const retried = await redis.get(key);
    if (retried) return JSON.parse(retried);
    throw new Error("Cache lock timeout");
  }

  try {
    const data = await fetch();
    await redis.setex(key, ttl, JSON.stringify(data));
    return data;
  } finally {
    await redis.del(lockKey); // lock'u serbest bırak
  }
}
```

---

## Warming Öncelikleri

```typescript
// Hangi key'ler önce warm edilmeli?
const warmingPriority = [
  // Tier 1: Kritik (hepsini warm et)
  () => warmFeatureFlags(redis),
  () => warmSiteConfig(redis),
  // Tier 2: Önemli (büyük çoğunluğu warm et)
  () => warmTopNProducts(redis, 1000),
  () => warmActiveUsers(redis),
  // Tier 3: Nice-to-have (zaman kalırsa)
  () => warmSearchSuggestions(redis),
];
```

---

## Warm Doğrulama ve Metrikler

```typescript
// Health endpoint'te cache hit ratio kontrol et
app.get("/metrics/cache", async (req, res) => {
  const info = await redis.info("stats");
  const hits = parseInt(info.match(/keyspace_hits:(\d+)/)?.[1] ?? "0");
  const misses = parseInt(info.match(/keyspace_misses:(\d+)/)?.[1] ?? "0");
  const ratio = hits / (hits + misses || 1);
  res.json({ hits, misses, hitRatio: ratio.toFixed(3) });
  // Startup sonrası hitRatio < 0.5 ise cache yeterince warm değil
});
```

---

## Claude Kurallari

- Deploy sonrası trafiği almadan önce **startup warming** uygula — health endpoint ile gate
- Büyük tablo warm için **pipeline/batch** kullan — tek tek SET yavaş ve bağlantı israfı
- Stampede koruması: **singleflight** (tek instance) veya **Redis SET NX** (multi-instance)
- Warm timeout ayarla — warm tamamlanmasa bile app başlamalı (10 sn makul)
- Stale-while-revalidate ile **expiry öncesi yenile** — kullanıcı beklemez
- Blue/green deploy: **dump-and-restore** ile new instance'ı warm başlat
- Scheduled warming: **explicit timezone** ile cron — sunucu TZ'sine güvenme
- Hit ratio metriği başlangıçta izle — < 0.5 ise warming yetersiz
