---
id: log-redaction
title: Log Redaction & Sampling
triggers: [log redaction, pii in logs, log sampling, cardinality, log scrubbing, sensitive logs]
domains: [observability, privacy, security]
taskTypes: [security-review, infra-setup]
weight: 6
---

# Log Redaction, Sampling & Cardinality Protocol

Loglar = hem altın (debug) hem mayın (PII, cost, GDPR). Üç temel kural: **PII'ı source'ta redakte et, high-cardinality tag'i metric'e koyma, sample ederek cost'u kontrol et**. "Hepsini logla" stratejisi aylık 6 haneli faturaya döner.

## PII Redaction — Source'ta

**Allowlist > Blocklist**. Regex ile "email yakala" değil; "sadece bilinen-safe field'ları logla".

```js
// WRONG - tum request body'yi logla, password+token+email icinde
logger.info('login request', { body: req.body })

// RIGHT - sadece guvenli alanlari
logger.info('login request', {
  path: req.path,
  userId: req.body.userId,       // ID OK, email degil
  userAgent: req.headers['user-agent'],
  requestId: req.id
})
```

## Pino redact (Node.js)

```js
import pino from 'pino'
const logger = pino({
  redact: {
    paths: [
      'req.headers.authorization', 'req.headers.cookie',
      'req.body.password', 'req.body.creditCard', 'req.body.ssn',
      '*.password', '*.token', '*.apiKey', 'user.email', 'user.phone'
    ],
    censor: '[REDACTED]'
  }
})
logger.info({ req, user: { email: 'a@b.com' } }, 'request')
// -> user.email: '[REDACTED]'
```

## Winston / Python structlog

Winston: `winston.format((info) => clean(info))` — key regex ile recursive `[REDACTED]`.
Python: `structlog` processor:
```python
SENSITIVE = {'password', 'token', 'ssn', 'credit_card', 'api_key'}
def redact(_, __, d):
    for k in list(d): d[k] = '[REDACTED]' if k.lower() in SENSITIVE else d[k]
    return d
structlog.configure(processors=[redact, structlog.processors.JSONRenderer()])
```

## Regex Patterns (blocklist fallback)

```js
const REDACT_PATTERNS = [
  { re: /\b\d{3}-\d{2}-\d{4}\b/g, label: '[SSN]' },
  { re: /\b(?:\d[ -]*?){13,19}\b/g, label: '[CC]', check: luhn },  // Luhn false positive'i azaltir
  { re: /Bearer\s+[\w.-]+/gi, label: 'Bearer [REDACTED]' },
  { re: /eyJ[\w-]+\.[\w-]+\.[\w-]+/g, label: '[JWT]' },
  { re: /sk_live_[\w]{24,}/g, label: '[STRIPE_KEY]' },
  { re: /AKIA[0-9A-Z]{16}/g, label: '[AWS_ACCESS_KEY]' },
  { re: /password["\s:=]+["']?[^"'\s,}]+/gi, label: 'password=[REDACTED]' },
]
function scrub(s) {
  let out = s
  for (const { re, label, check } of REDACT_PATTERNS)
    out = out.replace(re, (m) => (check && !check(m)) ? m : label)
  return out
}
```

**Managed redaction**: Datadog Sensitive Data Scanner, Splunk Edge Processor, Cloudflare Logpush filters — merkezi pipeline, tüm servisler aynı kural seti.

## High-Cardinality — Metric Tag Yasağı

```js
// WRONG - Datadog tag olarak user_id koyma
// 1M user = 1M unique tag combination = billing kiyameti
statsd.increment('api.request', 1, [`user_id:${userId}`])

// RIGHT - bucket
statsd.increment('api.request', 1, [
  `endpoint:${endpoint}`,          // ~50 unique - OK
  `tier:${user.tier}`,             // 4 unique - OK
  `region:${user.region}`,         // 30 unique - OK
  // user_id -> LOG'a yaz, metric'e degil
])

logger.info({ userId, endpoint }, 'request')
```

Datadog limit: **custom metric tag × value combination** başına ücret. Tag value sayısı > 10K → drop et ya da aggregate.

High-cardinality uygun yer = **traces** (Tempo, Honeycomb, Datadog APM). Traces sampling'den geçer, tag patlaması metric gibi pahalı değil.

## Sampling Stratejileri

**Head sampling**: başta karar (`Math.random() < 0.01`) — basit ama error'u da kaçırır.
**Tail sampling (önerilen)**: trace bitince karar — error + slow her zaman, normal %1:
```yaml
# OpenTelemetry Collector
processors.tail_sampling.policies:
  - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }
  - { name: slow,   type: latency,     latency: { threshold_ms: 1000 } }
  - { name: base,   type: probabilistic, probabilistic: { sampling_percentage: 1 } }
```
**Adaptive**: incident anında sample rate otomatik artar (Honeycomb Refinery, Datadog APM).

## Log Level Policy

| Level | Prod | Staging | Dev |
|---|---|---|---|
| ERROR | ✓ (hepsi) | ✓ | ✓ |
| WARN | ✓ (hepsi) | ✓ | ✓ |
| INFO | ✓ (%10 sample) | ✓ | ✓ |
| DEBUG | ✗ (feature-flag ile açılabilir) | ✓ | ✓ |
| TRACE | ✗ | ✗ | ✓ |

```js
const level = process.env.LOG_LEVEL || (isProd ? 'info' : 'debug')
const logger = pino({ level })
```

## Cost Control + Retention

Datadog log indexing ≈ **$1.27/GB ingested** (1 TB/ay = $1,270). Optimizasyon:
1. Agent-level drop (`logs.processing_rules` — `exclude_at_match` health check)
2. `mask_sequences` ile CC/SSN maskele (ingestion öncesi)
3. Archive tier (S3 Glacier ≈ $0.02/GB)

Retention: **7 gün hot** (debug) / **30 gün warm** (audit) / **1-7 yıl cold** (compliance).

## GDPR — Right to Erasure

```js
// WRONG - log'da raw email
logger.info({ email: 'a@b.com' }, 'signup')

// RIGHT - stable hash, mapping DB'de user silinince mapping silinir -> log anonimlesir
const userHash = createHash('sha256').update(email + SALT).digest('hex').slice(0, 12)
logger.info({ userHash }, 'signup')
```

## Claude Kurallari

- PII redaction source'ta, allowlist yaklaşımı ile; Pino redact, structlog processor zorunlu
- Password, token, JWT, SSN, credit card, API key loglanamaz — hard rule
- Metric tag'e user_id, email, request_id, full URL ASLA; bucket kullan
- Tag kardinalitesi > 10K ise drop et; high-cardinality = traces/Honeycomb
- Tail sampling: error + slow her zaman, normal %1
- Prod INFO seviyesi %10 sample; DEBUG feature-flag arkasında
- Health check, static asset log'larını agent-level drop et
- Datadog Sensitive Data Scanner veya eşdeğer merkezi redaction pipeline zorunlu
- Retention: 7gün hot / 30gün warm / compliance için cold archive
- GDPR erasure için log'da user hash kullan, raw PII değil
- Aylık log cost budget > %20 artarsa alarm kur
- Production log schema'sını JSON'da kilitle, serbest metin yerine structured field
