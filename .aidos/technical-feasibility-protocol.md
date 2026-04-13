---
id: technical-feasibility-protocol
title: Technical Feasibility + Scale Planning
triggers: [feasibility, scale planning, spike, prototype, technical discovery, capacity]
domains: [engineering, process]
taskTypes: [discovery]
weight: 6
---

# Technical Feasibility + Scale Planning Protocol

> Mimari kararlar erken verilir, maliyeti gecikmeli odenir. Dogru sor, erken karar ver.

## Why This Matters

"Simdilik calisiyor" diyerek baslanan sistemler, buyudukce yeniden yazilir.
Scale planlamasi, o yeniden yazimdan kacmaktir — ya da kactigi yerde ucuz ve kontroLLu yapmaktir.
Bu protokol: hangi bilesenin ne zaman, ne sebeple degisecegini onceden gorur.

---

## 1. Capacity Planning: Temel Metrikler

Her proje baslangicinda su sayilari tahmin et:

```
DAU (Daily Active Users)  : Gunluk aktif kullanici
RPS (Requests Per Second) : Saniyedeki istek sayisi
p99 Latency              : En yavas %1'in bekleme suresi (< 500ms hedef)
Data Volume / ay         : Ne kadar veri uretiliyor?
Concurrency              : Ayni anda kac kullanici aktif?
```

**Formul:** `RPS ~ DAU x (Istek/kullanici/gun) / 86400`
Ornek: 10K DAU, gunluk 50 istek → ~6 RPS (peak'te 3-5x = ~30 RPS)

---

## 2. Scale Tiers

### Tier 1: 0 — 1.000 Kullanici
- **Amac:** Product-market fit bul. Mimariye fazla yatirim yapma.
- **DB:** SQLite veya tek PostgreSQL instance
- **Cache:** Yok (veya uygulama icinde in-memory)
- **Hosting:** Single VPS (Hetzner/DigitalOcean, ~$10-20/ay)
- **Deployment:** Manuel veya basit CI/CD
- **Tahmini maliyet:** $20-50/ay

### Tier 2: 1.000 — 10.000 Kullanici
- **Amac:** Buyume, stakeholder confidence.
- **DB:** Managed PostgreSQL (RDS, Supabase)
- **Cache:** Redis (session, hot queries)
- **Hosting:** 2-3 uygulama sunucusu, load balancer
- **Monitoring:** APM baslangici (Sentry, Datadog Lite)
- **Tahmini maliyet:** $100-300/ay

### Tier 3: 10.000 — 100.000 Kullanici
- **Amac:** Scale ozellikleri artik zorunlu.
- **DB:** PostgreSQL + read replicas, connection pooling (PgBouncer)
- **Cache:** Redis + CDN (static assets, API response cache)
- **Hosting:** Auto-scaling group, container orchestration (ECS/K8s)
- **Monitoring:** Full APM, distributed tracing, alerting
- **Tahmini maliyet:** $500-2.000/ay

### Tier 4: 100.000 — 1.000.000+ Kullanici
- **Amac:** Platform seviyesinde guvenilirlik.
- **DB:** Sharding veya read/write split, CQRS dusunulmeli
- **Cache:** Multi-region CDN, tiered cache (L1/L2)
- **Hosting:** Multi-region, chaos engineering ready
- **DB alternatifleri:** CockroachDB, PlanetScale, Vitess
- **Tahmini maliyet:** $5.000-50.000+/ay

---

## 3. Database Choice Per Scale

| Scale | Onerilen DB | Neden |
|---|---|---|
| MVP | SQLite | Sifir devops, dosya tabanli |
| 1K-10K | PostgreSQL (managed) | Solid, ACID, JSON support |
| 10K-100K | PostgreSQL + replicas | Okuma dagitimi |
| 100K+ | PostgreSQL sharded / NewSQL | Yatay buyume |
| Analitik | ClickHouse / BigQuery | OLAP, yuksek hacimdeki sorgular |
| Arama | Elasticsearch / Typesense | Full-text search |

---

## 4. Caching Strategy Per Scale

```
Tier 1: Cache yok — erken optimizasyon kacinilmali
Tier 2: Redis — session, auth token, hot queries
Tier 3: Redis + CDN — statik varliklar, API yanit cache
Tier 4: Multi-layer — edge cache, regional, origin
```

**Cache invalidation kurali:** Cache key stratejisi tasarimda belirlenmeli,
"ne zaman gecersiz olur?" sorusu her cacheable kaynak icin cevaplanmali.

---

## 5. Cost Projection Per Scale

| Tier | Kullanici | Tahmini Maliyet/ay | Kritik Kalem |
|---|---|---|---|
| 1 | 0-1K | $20-50 | VPS |
| 2 | 1K-10K | $100-300 | Managed DB |
| 3 | 10K-100K | $500-2K | Compute + Cache |
| 4 | 100K-1M | $5K-50K | Multi-region infra |

**Kural:** Her tier gecisinde maliyet 5-10x artacak. Bunu butceye yaz.

---

## 6. Bottleneck Identification

Her mimari icin su sorulari sor:

1. **Darbogazim nerede?** DB? Network? Compute? External API?
2. **Ilk cokecek sey ne?** Load testi yapmadan bilinmez — yapilmali.
3. **Horizontal scale edilebilir mi?** Stateless servisler mi? Session nerede?
4. **3rd party API rate limit var mi?** Harici servis limitleri planlanmali.
5. **N+1 query var mi?** ORM sorgulari analiz edilmeli (query log).

---

## 7. Technology Risk Matrix

| Teknoloji | Olgunluk | Topluluk | Biz biliyor muyuz? | Risk |
|---|---|---|---|---|
| PostgreSQL | Yuksek | Buyuk | Evet | Dusuk |
| Next.js | Yuksek | Buyuk | Belki | Orta |
| Rust/backend | Yuksek | Orta | Hayir | Yuksek |
| Yeni LLM API | Dusuk | Buyuk | Belki | Yuksek |

**Kural:** Tek projede 2'den fazla yuksek riskli teknoloji kullanma.
Yeni teknoloji = spike (PoC) zorunlu, uretim oncesinde.

---

## 8. Build vs. Buy Framework

```
BUY (SaaS kullan) eger:
- Core business degil
- Vendor kaliteli ve stable
- Kendi yapmak 3x+ pahaliya gelir
- GDPR/KVKK compliance vendor'da hazir

BUILD eger:
- Rekabet avantaji
- Veri hassasiyeti cok yuksek
- Vendor lock-in riski kabul edilemez
- Vendor yoksa veya yetersizse
```

Ornek kararlar: Auth → Auth0/Supabase (buy). Core iş akiş → build.
Email gönderimi → Resend/SendGrid (buy). Fatura kesme → Stripe (buy).

---

## 9. Output: .devos/feasibility.json

```json
{
  "project": "string",
  "current_scale_tier": 1,
  "capacity_estimates": {
    "dau_current": 0,
    "dau_target_12m": 0,
    "rps_peak": 0,
    "data_volume_gb_monthly": 0
  },
  "tech_stack": [
    {
      "component": "string",
      "technology": "string",
      "maturity": "high|medium|low",
      "team_familiarity": "high|medium|low",
      "risk": "high|medium|low",
      "build_or_buy": "build|buy"
    }
  ],
  "bottlenecks_identified": ["string"],
  "scale_plan": {
    "tier2_trigger": "string",
    "tier3_trigger": "string",
    "tier4_trigger": "string"
  },
  "cost_projection": {
    "current_monthly": 0,
    "tier2_monthly": 0,
    "tier3_monthly": 0,
    "tier4_monthly": 0
  },
  "last_updated": "ISO8601"
}
```

---

## Claude Kurallari

1. `.devos/feasibility.json` dolmadan deployment mimarisi onerisinde bulunma.
2. Tech stack'te 2'den fazla "risk: high" teknoloji varsa uyari ver ve spike talep et.
3. Her scale tier gecisinde maliyet artisini butcede karsilamasinin planlandigini kontrol et.
4. "N+1 query var mi?" sorusunu her yeni ORM sorgusu eklendikten sonra sor.
5. Build vs. Buy kararini belgesiz birakma — her 3rd party servis icin karar gerekce yazilmali.
6. Bottleneck analizi yapilmamissa load testi adimi sprinte ekle.
7. SQLite'tan PostgreSQL'e gecis plani, kullanici sayisi 500'u gecmeden hazirlanmali.
