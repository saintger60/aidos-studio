---
id: slo-sli-protocol
title: SLO / SLI / SLA Protocol
triggers: [slo, sli, sla, error budget, reliability, uptime, availability]
domains: [observability, process]
taskTypes: [infra-setup, discovery]
weight: 8
---

# SLO / SLI / SLA Protocol

## Definitions
- **SLI** (Service Level Indicator): measurable metric (e.g., request success rate)
- **SLO** (Service Level Objective): internal target (e.g., 99.9% success over 30d)
- **SLA** (Service Level Agreement): contractual commitment with consequences
- **Error Budget**: `1 - SLO` × time window (e.g., 99.9% → 43.8 min/month)

## Standard SLIs per Service Type
| Service Type | SLI |
|---|---|
| API | Availability (5xx rate), Latency (p99) |
| Web | LCP, TTFB, Availability |
| Batch | Completion rate, Duration p95 |
| Queue | Processing lag, Error rate |
| Storage | Durability, Read/Write latency |

## Defining SLOs
1. Start with user journey, not infra metrics
2. Set SLO below observed performance: if you achieve 99.95%, set SLO at 99.9%
3. Time window: rolling 28 days preferred over calendar month
4. Document in `slo.yaml` per service:
```yaml
service: payment-api
sli: http_requests_success_rate
slo: 99.9
window: 28d
error_budget_policy: stop_feature_work
```

## Error Budget Policy
| Budget Consumed | Action |
|---|---|
| 0-50% | Normal feature velocity |
| 50-75% | Review reliability risks in sprint |
| 75-90% | Freeze risky features; fix reliability |
| 90-100% | Incident review mandatory before new deploys |
| >100% | SLA breach risk; exec escalation |

## Burn Rate Alerts
- Fast burn (1h window): budget consumed 14x faster → page immediately
- Slow burn (6h window): budget consumed 6x faster → ticket/Slack alert
- Prometheus alerting rule:
```yaml
- alert: HighErrorBudgetBurnRate
  expr: error_budget_burn_rate_1h > 14
  labels: { severity: critical }
```

## Reporting
- Weekly SLO dashboard: current budget remaining, burn rate trend
- Monthly SLO review: miss causes, action items, SLO adjustments
- SLO breach post-mortem mandatory; outcome fed back into error budget policy

## Claude Kurallari
- SLO'yu infra metrigiyle degil user journey'iyle tanimla
- SLA < SLO olacak sekilde sla'yi belirle — buffer birak
- Error budget bitince feature deploy yapma — reliability onceligini al
- Her servis icin `slo.yaml` olustur; ad-hoc SLO tanimlamasindan kacin
