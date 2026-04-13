---
id: chaos-engineering
title: Chaos Engineering & Resilience
triggers: [chaos engineering, chaos monkey, fault injection, resilience, game day, failure mode, chaos mesh]
domains: [infrastructure, testing]
taskTypes: [test, infra-setup]
weight: 5
---

# Chaos Engineering & Resilience Patterns

> Production is the only real test environment. Chaos'tan kacamazsin, hazirlanabilirsin.

## Why Chaos Engineering

"Staging'de testi gectik, prod'da incident var" — normal. Gercekler:
- Prod scale = staging'in 100x'i
- Prod'da failure mode'lar (instance kayb, AZ down, DNS flap, GC pause) staging'de yok
- "Gray failure" — tam down degil, %5 error rate, en zor teshis

Chaos engineering = **kontrollu bir sekilde prod'a failure enjekte et**, recovery'i gozle, ogrenimleri uygula.

## Principles of Chaos (principlesofchaos.org)

1. **Build hypothesis around steady-state behavior** — "checkout success rate %99.5 olur".
2. **Vary real-world events** — instance kill, network latency, disk full, clock skew.
3. **Run experiments in production** — staging bilgilendirici, prod gercek.
4. **Automate experiments to run continuously** — tek seferlik degil, sistem sutunlari.
5. **Minimize blast radius** — kullaniciya en az zararla ogrenmek.

## Starting Point — Game Days

Full automation'a hemen gecme. Baslangic: **game day** (manuel, planned chaos).

```
GAME DAY TEMPLATE
─────────────────
Date: 2026-04-20, 14:00 UTC
Participants: on-call eng, SRE, incident commander, observer

Hypothesis:
  "Payments service, DB primary kaybi sonrasi < 60s icinde
   replica'ya failover eder, customer p99 < 2s kalir."

Blast radius:
  - Only staging-mirror-of-prod environment
  - 5% of synthetic traffic
  - Abort if real customer error rate > 0.1%

Procedure:
  1. [14:00] Run: aws rds reboot-db-instance --force-failover ...
  2. [14:00-14:05] Observe p99, error rate, replica lag
  3. [14:05] Assess hypothesis

Abort criteria:
  - Customer error > 0.1% → immediate rollback
  - Any Sev1 page → immediate rollback

Runbook: [link]
Post-exercise review: 14:30, Zoom [link]
```

## Automation — Chaos Platforms

| Tool | Scope |
|---|---|
| **Chaos Monkey** (Netflix) | EC2 instance kill |
| **LitmusChaos** (CNCF) | k8s-native, CR-based experiments |
| **Chaos Mesh** (CNCF) | k8s, rich fault types |
| **Gremlin** | Commercial, polished UI, multi-platform |
| **AWS FIS** (Fault Injection Simulator) | AWS-managed |
| **Azure Chaos Studio** | Azure-managed |

Recommendation: LitmusChaos / Chaos Mesh k8s for self-host; Gremlin commercial.

## Netflix Simian Army (Tarihsel)

- **Chaos Monkey** — rastgele EC2 kill (service seviyesinde).
- **Chaos Gorilla** — tum AZ kill.
- **Chaos Kong** — tum region kill.
- Latency Monkey, Conformity Monkey, Janitor Monkey (cleanup), Security Monkey.

Ana ders: fault injection'i **production rutinine** sokmak → sistem resilience for free.

## Blast Radius Calculation

Kontrolsüz chaos = SRE career ender. Her experiment icin radius:

```
Dimension            Low blast              High blast
─────────────────   ──────────────────    ─────────────────
Traffic %            1% canary              100% prod
User segment         Internal dogfooding    All customers
Region               Single AZ              Multi-region
Rollback time        < 30s (feature flag)   > 5 min (deploy)
Detection            Automated abort        Manual observation
```

Start at bottom-left, climb only as confidence grows.

## Load Shedding

Overload'da sisteminin **oncelik sirasiyla** istekleri dropping etmesi. Queue'da biriktirmek degil.

```go
// Priority-based shed
func handle(w http.ResponseWriter, r *http.Request) {
    p := priority(r)  // healthcheck=0, premium=1, free=2

    if load.Current() > 0.95 && p >= 2 {
        // free tier, drop fast
        w.Header().Set("Retry-After", "30")
        http.Error(w, "overloaded", 503)
        return
    }

    if load.Current() > 0.99 && p >= 1 {
        http.Error(w, "overloaded", 503)
        return
    }

    // healthcheck + critical hep gecsin
    process(w, r)
}
```

Rule: **fail fast**, kuyruga atma (queue = latency amplification).

## Bulkhead Pattern

Gemi bolmeleri gibi isolate et. Bir tenant/priority digerini coziiyemesin.

```java
// Resilience4j bulkhead — her tenant ayri thread pool
Bulkhead premiumBulkhead = Bulkhead.of("premium",
    BulkheadConfig.custom().maxConcurrentCalls(100).build());

Bulkhead freeBulkhead = Bulkhead.of("free",
    BulkheadConfig.custom().maxConcurrentCalls(20).build());
```

Free tier yuzunden premium'un erisim kaybettigi dunyanin sonu = bulkhead eksikligi.

## Retry with Jitter + Exponential Backoff

Simple exponential backoff = **retry storm**. Herkes ayni anda geri doner.

### Full jitter algorithm (AWS Builders' Library)

```python
# WRONG — deterministic
def backoff(attempt):
    return min(60, 2 ** attempt)   # 1, 2, 4, 8, ... herkes ayni anda retry

# RIGHT — full jitter
import random
def backoff(attempt):
    cap = 60
    base = 1
    return random.uniform(0, min(cap, base * 2 ** attempt))
```

Plus: `max_attempts`, `total_timeout_budget`, idempotent requests only.

## Circuit Breaker

Downstream bozulursa, sure sonra **kapat**, istekleri hizlica fail et, zaman zaman deneme (half-open).

```
States:
  CLOSED   — normal, istekler geciyor, failure count tutuluyor
  OPEN     — threshold asildi, istekler hemen reddediliyor (fail fast)
  HALF     — cooldown sonu, test istegi gonder, basarili ise CLOSED
```

```python
# Python fake circuit breaker
from pybreaker import CircuitBreaker

db_breaker = CircuitBreaker(fail_max=5, reset_timeout=30)

@db_breaker
def fetch_user(user_id):
    return db.query("SELECT * FROM users WHERE id=%s", user_id)
```

Libraries:
- **Resilience4j** (Java, Hystrix'in halefi)
- **Polly** (.NET)
- **pybreaker** (Python)
- **gobreaker** (Go)

Hystrix (Netflix, Java) **deprecated** — Resilience4j kullan.

## Timeout Budget Propagation

Request deadline'i her downstream service call'una propagate edilmeli. Aksi takdirde:
- Frontend 10s bekliyor
- Service A call service B, 15s timeout → frontend zaten timeout olduginda B hala calisiyor
- Wasted work, cascading load

```go
// Context deadline propagation
func handler(w http.ResponseWriter, r *http.Request) {
    ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
    defer cancel()

    // downstream otomatik ayni deadline'i devralir
    result, err := serviceB.Call(ctx, req)
    ...
}
```

gRPC deadline, HTTP `X-Request-Deadline` header ile uretim yap.

## Google DiRT (Disaster Recovery Testing)

Google yilda `DiRT exercises` calistirir. Multi-day, planned outages:
- Datacenter blackout
- Network partition
- Authoritative DNS lost
- Internal tool failure

**Herkes** katilir — SRE, dev, business. Ders: resilience = **kulturel praktik**, sadece teknoloji degil.

## Game Day Cadence

- Month 1-3: quarterly, simple experiments, high supervision
- Month 4-6: monthly game days, 5-10 experiment types
- Month 7+: automated chaos monkey (small blast radius) + quarterly big exercises

## Wrong vs Right

```
WRONG:
- "Prod kutsal, test stagingde"
- Staging != prod, kimse replicate etmiyor
- 1 yil sonra region down incident, kimse prosedur bilmiyor
- Retry: 1-2-4-8, cascading failure'da herkes ayni anda
- Timeout yok, downstream olurse upstream sonsuza kadar bekler
```

```
RIGHT:
- Monthly game days in prod (5% traffic blast)
- Chaos Monkey continuously, small scope
- Circuit breakers + bulkheads + priority shedding
- Full-jitter retry, idempotent only
- Deadline propagation across all RPCs
- Abort criteria + runbook for every experiment
- Post-exercise review → action items shipped
```

## Claude Kurallari

- **Asla** "chaos experiment" deyip blast radius tanimlamadan baslatma.
- **Her zaman** hypothesis + abort criteria + runbook yazili olsun once.
- **Asla** simple exponential backoff oner; **full jitter** algoritmasi.
- **Her zaman** retry'i sadece **idempotent** isteklerde ac.
- **Her zaman** timeout budget'i context deadline ile propagate et (gRPC / HTTP context).
- **Her zaman** kritik yollarda circuit breaker + bulkhead + load shedding.
- **Asla** overload'da queue'le; fail fast 503 + Retry-After.
- Tier-differentiated load shedding (healthcheck > premium > free).
- Chaos Monkey'i ilk gun %100 prod'a cozmeye calisma — once canary env, sonra %1 prod.
- Post-exercise review'sız game day = yapilmamis sayilir; action item takip et.
