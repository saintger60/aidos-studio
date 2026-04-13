---
id: load-testing-strategy
title: Load Testing Strategy
triggers: [load testing strategy, stress test, soak test, spike test, k6 strategy]
domains: [performance, testing]
taskTypes: [performance-tuning, test]
weight: 5
---

# Load Testing Strategy

## Test Types
| Type | Purpose | Duration | Load |
|---|---|---|---|
| Baseline | Establish normal performance | 10 min | Expected avg |
| Load | Verify SLOs under normal + peak | 30 min | Expected peak (2x avg) |
| Stress | Find breaking point | Until failure | Ramp up until SLO breach |
| Soak | Detect memory leaks / degradation | 4-8h | Sustained 80% peak |
| Spike | Simulate viral/flash crowd | 5 min | 10x normal sudden |

## Tool Selection
- **k6**: modern, JS scripting, excellent CI integration — preferred for API/HTTP
- **Gatling**: Scala DSL, detailed reports — use for complex scenarios
- **Locust**: Python, easier for complex business flows — use when team knows Python
- All three support thresholds/assertions for CI gating

## k6 Baseline Test Structure
```js
import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  stages: [
    { duration: '2m', target: 100 },   // ramp up
    { duration: '5m', target: 100 },   // sustained
    { duration: '1m', target: 0 },     // ramp down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],     // <1% errors
    http_req_duration: ['p(99)<500'],  // p99 < 500ms
  },
}

export default function () {
  const res = http.get('https://api.example.com/health')
  check(res, { 'status 200': (r) => r.status === 200 })
  sleep(1)
}
```

## CI Gating
- Run baseline test on every PR to staging environment
- Gate: p99 latency regression > 20% → block merge
- Gate: error rate > 1% → block merge
- Soak + stress tests: run weekly on main; not per PR (too slow)
- Store results as CI artifacts; trend over time with k6 Cloud or Grafana

## Auto-Scaling Validation
- Test confirms auto-scaling triggers before target load
- Scale-out time < 2 min for stateless services
- Validate: new instances healthy and receiving traffic before old instances drain
- Test scale-in: verify no dropped requests during scale-down

## Environments
- Never run load tests against production without explicit approval + runbook
- Staging should mirror production: same instance types, same DB size
- Use test data that mimics production shape (volume, variance)
- Isolate load test traffic: separate VPC or `X-Load-Test: true` header for filtering

## Reporting
- Metrics to capture: RPS, p50/p95/p99 latency, error rate, CPU/memory during test
- Compare against previous baseline — surface regressions
- Archive reports: `load-tests/results/YYYY-MM-DD-test-type.json`

## Claude Kurallari
- Production'a izinsiz load test calistirma
- Threshold'suz test yazma — CI gate olmadan sonuc anlamsiz
- Soak test'i haftalik CI'ye al; memory leak erken yakala
- Auto-scaling testini her instance type degisikliginde tekrarla
