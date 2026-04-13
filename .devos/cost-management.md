---
id: cost-management
title: Cost & Resource Management
triggers: [cost, aws cost, cloud cost, finops, resource optimization, cost optimization]
domains: [finance, devops]
taskTypes: [performance-tuning, audit]
weight: 5
---

# Cost & Resource Management Protocol

## Cloud Cost Bilincliligi

### Gelistirme Sirasinda
```
Claude her altyapi karari verirken maliyet etkisini dusunmeli:

UCUZ tercihler:
  - Serverless (kullandikca ode) vs Always-on (sabit maliyet)
  - Edge functions vs Central server
  - SQLite / Supabase free tier vs Dedicated DB
  - Cloudflare R2 (no egress) vs S3 (egress ucretli)
  - Resend free tier (100/gun) vs SES ($0.10/1000)

PAHALI kacinilacaklar:
  - Over-provisioned database (buyuk instance, az traffic)
  - Unnecessary real-time (polling yeterliyse WebSocket kullanma)
  - Uncompressed images/assets
  - Missing cache headers (CDN'den fayda yok)
  - N+1 queries (database load artisi)
```

### Free Tier Stratejisi (MVP)
```
Hosting:    Vercel / Netlify / Railway (free tier)
Database:   Supabase (500MB free) / PlanetScale (5GB free)
Auth:       Supabase Auth / Clerk (10K MAU free)
Storage:    Supabase Storage (1GB free) / Cloudflare R2 (10GB free)
Email:      Resend (100/gun free) / Postmark (100/ay free)
Analytics:  PostHog (1M events free) / Plausible ($9/ay)
Monitoring: Sentry (5K events free) / Betterstack (free tier)
Search:     Meilisearch (self-hosted free)
CI/CD:      GitHub Actions (2000 min/ay free)

Toplam MVP maliyeti: $0/ay (free tier'larla)
```

### Scaling Budget Alarmlari
```
.devos/budget.json:
{
  "monthlyBudget": 100,
  "alerts": [
    { "threshold": 50, "action": "email" },
    { "threshold": 80, "action": "email + slack" },
    { "threshold": 95, "action": "auto-scale-down" }
  ]
}
```

## Capacity Planning

```
Traffic tahminleri:
  MVP:      <1K DAU, <10 rps
  Growth:   1K-50K DAU, 10-500 rps
  Scale:    50K+ DAU, 500+ rps

Her seviye icin:
  - Database: connection pool size
  - API: instance count + auto-scaling rules
  - CDN: cache hit ratio hedefi (>90%)
  - Storage: aylik buyume tahmini
```
