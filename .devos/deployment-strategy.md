---
id: deployment-strategy
title: Deployment Strategy Protocol
triggers: [deployment, blue green, canary, rolling, feature flags, deploy strategy, release]
domains: [devops]
taskTypes: [infra-setup]
weight: 8
---

# Deployment Strategy Protocol

## Ortam Yonetimi

```
development  → Local gelistirme (hot reload, debug mode)
staging      → Production'in aynisi (test icin)
production   → Canli ortam (monitoring aktif)

Kural: staging ve production AYNI config'e sahip olmali
       (sadece secret'lar ve URL'ler farkli)
```

## Deployment Platformlari

| Proje Tipi | Platform | Neden |
|-----------|----------|-------|
| Next.js / Nuxt | Vercel / Netlify | Zero-config, edge |
| API (Node/Python/Go) | Railway / Fly.io / Render | Container-based |
| Full-stack | Docker + VPS / AWS | Tam kontrol |
| Mobile | App Store / Play Store | Zorunlu |
| Desktop | GitHub Releases | Auto-update |

## Deployment Checklist

```
Her deploy oncesi:
- [ ] Gate PASS (npm run gate)
- [ ] Secret scan PASS (npm run secret:scan)
- [ ] Quality score > 70 (npm run quality:score --min=70)
- [ ] Env vars set (staging/production)
- [ ] Database migrations run
- [ ] Rollback plan hazir
- [ ] Monitoring alert'lari aktif
```

## Release Strategy

### Blue/Green Deployment
```
1. Green (yeni) ortami deploy et
2. Smoke test calistir
3. Traffic'i green'e yonlendir
4. Blue (eski) ortami 1 saat tut (rollback icin)
5. Sorun yoksa blue'yu kapat
```

### Canary Release
```
1. Yeni version'i deploy et
2. Traffic'in %5'ini yeni version'a yonlendir
3. 30 dakika izle (error rate, latency)
4. Sorun yoksa: %25 -> %50 -> %100
5. Sorun varsa: aninda %0'a cek (rollback)
```

### Feature Flags ile Release
```
1. Kod merge olur (feature flag arkasinda)
2. Flag OFF ile deploy
3. Staging'de flag ON ile test
4. Production'da %5 -> %25 -> %100 rollout
5. Sorun varsa flag OFF (aninda, redeploy gerekmez)
```

## Rollback

```
Otomatik rollback tetikleri:
- Error rate > %5 (son 5 dakika)
- P95 latency > 2x baseline
- Health check fail (3 ardisik)
- Memory leak (80% threshold)

Rollback sureci:
1. Onceki version'a switch (blue/green) veya revert (container)
2. Alert: "Rollback triggered: [neden]"
3. Post-mortem baslat
```

## CI/CD Pipeline

```yaml
# Her push'ta:
1. Build
2. Test (unit + integration)
3. Lint + type check
4. Security scan
5. Quality score check

# main branch'e merge'de:
6. Docker build
7. Deploy to staging
8. Smoke test (staging)
9. Manual approval (production)
10. Deploy to production
11. Canary check (5 dakika)
12. Full rollout
```
