---
id: dashboards-protocol
title: Dashboards Protocol
triggers: [dashboards, grafana, datadog, kibana, dashboard design, red method, use method]
domains: [observability]
taskTypes: [infra-setup, docs]
weight: 5
---

# Dashboards Protocol

## Dashboard Hierarchy

```
1. Golden Signals (org-wide)    — every service, one pane
2. Service Health               — per-service, on-call view
3. SLO Dashboard                — error budget, burn rate
4. Team Dashboards              — domain-specific, team-owned
5. Debug/Deep-dive              — ad-hoc, not permanent
```

All dashboards in code (JSON/Grafonnet). No click-to-create in production Grafana.

## Dashboard-as-Code

```bash
# Directory structure
dashboards/
  golden-signals.json
  services/
    api.json
    worker.json
  slo/
    api-slo.json
  team/
    backend.json
```

```yaml
# Grafana provisioning
apiVersion: 1
providers:
  - name: dashboards
    type: file
    options:
      path: /etc/grafana/dashboards
      foldersFromFilesStructure: true
```

Changes to dashboards via PR. Dashboard UID pinned (never auto-generate in prod).

## Golden Signals Dashboard

Four panels per service, single row:

```
[ Request Rate ]  [ Error Rate ]  [ p99 Latency ]  [ Saturation ]
```

```promql
# Request Rate
sum(rate(http_server_requests_total{service="$service"}[5m]))

# Error Rate
sum(rate(http_server_requests_total{service="$service",status=~"5.."}[5m]))
/ sum(rate(http_server_requests_total{service="$service"}[5m]))

# p99 Latency
histogram_quantile(0.99, sum by(le)(
  rate(http_server_request_duration_seconds_bucket{service="$service"}[5m])
))

# Saturation (CPU)
rate(process_cpu_seconds_total{service="$service"}[5m])
```

## SLO Dashboard

```
[ Error Budget Remaining ]  [ Burn Rate 1h ]  [ Burn Rate 6h ]

[ Error Budget Timeline (30d) ]

[ SLO Status: GOOD / AT_RISK / BREACHED ]
```

```promql
# Error budget remaining %
(1 - (
  sum(rate(http_server_requests_total{status=~"5.."}[30d]))
  / sum(rate(http_server_requests_total[30d]))
)) / (1 - 0.999) * 100
```

## Service Health Dashboard

Panels per service:
1. Health status (stat panel — GREEN/RED)
2. Request rate (time series)
3. Error rate (time series, threshold at 1% and 5%)
4. Latency heatmap (histogram_quantile p50/p95/p99)
5. Active instances / replica count
6. DB connection pool utilization
7. Recent alerts (alert list panel)

## Panel Standards

- Time range default: last 1 hour
- Refresh: 30s for on-call dashboards, 5m for trend dashboards
- Thresholds: green < 1%, yellow 1–5%, red > 5% (for error rates)
- Units: always set — seconds, bytes, requests/s (not raw numbers)
- Legend: always show current value and max
- Null value handling: `connected` for time series (not `null`)

## Variables

```json
{
  "templating": {
    "list": [
      {
        "name": "service",
        "type": "query",
        "query": "label_values(http_server_requests_total, service)",
        "refresh": 2
      },
      {
        "name": "env",
        "type": "custom",
        "options": "prod,staging,dev",
        "current": "prod"
      }
    ]
  }
}
```

## Datadog Dashboard Standards

```python
# Using datadog-api-client for IaC
from datadog_api_client.v1.model.dashboard import Dashboard

dashboard = Dashboard(
    title="API Service Health",
    layout_type="ordered",
    tags=["team:backend", "service:api"],
    widgets=[...]
)
```

Same golden signals structure. Datadog monitors link to dashboard via `@dashboard-url`.

## Claude Kurallari

- Grafana UI'da dashboard olusturma — JSON dosyasina yaz, PR ac
- Dashboard UID'sini degistirme — mevcut UID'yi koru (bookmark'lar bozulur)
- `debug` kategorisindeki dashboard'lari kalici hale getirme
- Panel'e hardcoded metric deger yazma — template variable kullan
- SLO dashboard'undan hata butce panelini kaldirma
- Threshold degerlerini SLO ile tutarsiz set etme
- Dashboard'u alerts olmadan on-call icin olusturma — alert list paneli zorunlu
