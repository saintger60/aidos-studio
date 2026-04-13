---
id: error-monitoring-protocol
title: Error Monitoring Protocol
triggers: [error monitoring, sentry, bugsnag, rollbar, crash reporting, error tracking]
domains: [observability]
taskTypes: [infra-setup, bugfix]
weight: 8
---

# Error Monitoring Protocol

## Setup (Adapter Bazli)

| Adapter | Service | Package |
|---------|---------|---------|
| nextjs | Sentry | @sentry/nextjs |
| nuxt | Sentry | @sentry/vue |
| react-native | Sentry | @sentry/react-native |
| flutter | Sentry | sentry_flutter |
| express/nestjs | Sentry | @sentry/node |
| fastapi/django | Sentry | sentry-sdk |
| go | Sentry | sentry-go |
| spring-boot | Sentry | sentry-spring-boot-starter |
| dotnet | Sentry | Sentry.AspNetCore |

## Zorunlu Yapilar

### 1. Error Boundary (Frontend)
```
- Global error boundary (app root level)
- Route-level error boundary (her sayfa)
- Component-level error boundary (kritik component'ler)
- Fallback UI: kullanici dostu hata mesaji + retry butonu
- ASLA stack trace gosterme kullaniciya
```

### 2. Structured Error Logging (Backend)
```
Her hata logu icermeli:
- error_code: "AUTH_001" (unique, aranabilir)
- message: insan-okunur aciklama
- context: { userId, requestId, endpoint }
- severity: critical / error / warning / info
- timestamp: ISO 8601
- stack_trace: (sadece development'ta)
```

### 3. Error Categorization
```
CRITICAL (aninda alert):
  - Database connection lost
  - Auth service down
  - Payment processing failure
  - Data corruption

ERROR (5 dakika icinde alert):
  - API 500 response
  - Unhandled exception
  - Third-party service failure
  - Rate limit exceeded

WARNING (gunluk rapor):
  - Slow query (>1s)
  - High memory usage (>80%)
  - Deprecated API usage
  - Missing env variable fallback

INFO (log only):
  - User action tracking
  - API request/response
  - Cache hit/miss
  - Background job completion
```

### 4. Alert Thresholds
```
- Error rate > 1% of requests -> WARNING
- Error rate > 5% of requests -> CRITICAL
- P95 latency > 2x baseline -> WARNING
- Any CRITICAL error -> immediate alert
- Same error > 10 times in 5min -> auto-create issue
```

### 5. User-Facing Error Messages
```
ASLA:
  - Stack trace
  - Database error details
  - Internal service names
  - Technical jargon

DAIMA:
  - Ne oldu (basit dil)
  - Ne yapabilir (retry, contact support, go back)
  - Reference code (error tracking icin)

Ornek:
  "Bir seyler ters gitti. Lutfen tekrar deneyin.
   Sorun devam ederse destek ekibiyle iletisime gecin.
   Referans: ERR-2024-ABC123"
```

## .env.example'a Eklenecekler
```
SENTRY_DSN=
SENTRY_ENVIRONMENT=development
SENTRY_TRACES_SAMPLE_RATE=0.1
```

## Claude Kurallari
1. Yeni API endpoint -> try/catch + structured error log
2. Yeni UI page -> error boundary ekle
3. External API call -> timeout + retry + fallback
4. Database query -> error handling + connection pool check
5. ASLA hatayi sessizce yutma (empty catch block YASAK)
