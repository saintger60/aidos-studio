---
id: circuit-breaker-protocol
title: Circuit Breaker Protocol
triggers: [circuit breaker, bulkhead, retry, timeout, fallback, resilience, hystrix, resilience4j]
domains: [backend, infrastructure]
taskTypes: [feature, bugfix]
weight: 7
---

# Circuit Breaker Protocol

## Circuit Breaker States
- **Closed**: normal operation; requests pass through; failures counted
- **Open**: requests short-circuit immediately; fallback returned
- **Half-Open**: probe request sent; if success → Closed; if fail → Open

## Configuration Defaults
| Parameter | Value | Notes |
|---|---|---|
| Failure threshold | 50% in 10 requests | Open circuit |
| Wait duration | 30s | Before half-open probe |
| Slow call threshold | 60% calls > 2s | Treat as failure |
| Timeout | 5s per call | Hard timeout |

## Implementation (Node.js — `opossum`)
```ts
import CircuitBreaker from 'opossum'

const breaker = new CircuitBreaker(callPaymentService, {
  timeout: 5000,
  errorThresholdPercentage: 50,
  resetTimeout: 30000,
  volumeThreshold: 10,
})

breaker.fallback(() => ({ status: 'degraded', message: 'Payment unavailable' }))
breaker.on('open', () => metrics.increment('circuit_breaker.open', { service: 'payment' }))
```

## Retry with Backoff
- Max retries: 3
- Base delay: 100ms; exponential with jitter: `delay = base * 2^attempt + random(0, 100)`
- Retry only on: 429, 503, 504, network errors
- Never retry on: 400, 401, 403, 404, 409 — client errors
- Idempotency key required for retried mutations

## Timeout Cascades Prevention
- Set timeout at each layer: HTTP client < service timeout < upstream SLA
- Example: client 3s → service 4s → load balancer 5s
- Propagate deadlines via context/headers: `X-Request-Deadline`
- Circuit breaker timeout < retry timeout × max retries

## Bulkhead Isolation
- Separate thread pools / connection pools per downstream dependency
- Prevents one slow service from exhausting all resources
- Example: payment pool (20 connections), inventory pool (10 connections)
- Kubernetes: separate Deployment per critical dependency path

## Fallback Strategies
| Scenario | Fallback |
|---|---|
| Search service down | Return cached results |
| Recommendation engine down | Return top sellers |
| Payment service down | Queue for retry; show pending state |
| Auth service down | Allow cached session (short TTL) |
| Notification service down | Log + retry queue; silent fail |

## Monitoring
- Alert on: circuit open > 60s, fallback invocations > 5% of traffic
- Dashboard: circuit state per service, fallback rate, error rate

## Claude Kurallari
- Her external HTTP client'a circuit breaker sar
- Retry listesine 4xx koyma — sadece 5xx/network retry et
- Fallback dondurken loglama yap — sessiz hata kabul edilmez
- Bulkhead icin farkli connection pool'lar tanimla; paylasimli pool kullanma
