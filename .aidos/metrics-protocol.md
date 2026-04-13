---
id: metrics-protocol
title: Metrics Protocol
triggers: [metrics, prometheus, grafana, statsd, counter, histogram, gauge, telemetry, rate error duration]
domains: [observability]
taskTypes: [infra-setup, feature]
weight: 8
---

# Metrics Protocol

## Standards

- Metrics system: Prometheus (scrape) or OTLP push to Datadog/Grafana Cloud
- Naming: Prometheus naming conventions (snake_case, unit suffix)
- Methodology: USE for resources, RED for services

## Naming Conventions

```
# Pattern: {namespace}_{subsystem}_{name}_{unit}
http_server_requests_total          # counter
http_server_request_duration_seconds # histogram
db_connections_active               # gauge
cache_hits_total                    # counter
queue_messages_in_flight            # gauge
process_memory_bytes                # gauge
```

Rules:
- Counters: suffix `_total`
- Durations: suffix `_seconds` (not ms)
- Sizes: suffix `_bytes`
- Ratios: suffix `_ratio` (0.0–1.0)
- No camelCase, no hyphens

## USE Method (Resources)

For every resource (CPU, memory, disk, connections):

```
Utilization  = resource_used / resource_capacity
Saturation   = queue depth or wait time
Errors       = error count
```

```promql
# CPU utilization
rate(process_cpu_seconds_total[5m])

# Connection pool saturation
db_connections_waiting / db_connections_max

# Disk error rate
rate(disk_errors_total[5m])
```

## RED Method (Services)

For every service endpoint:

```
Rate     = requests per second
Errors   = error rate (5xx / total)
Duration = latency percentiles (p50, p95, p99)
```

```promql
# Request rate
rate(http_server_requests_total[5m])

# Error rate
rate(http_server_requests_total{status=~"5.."}[5m])
  / rate(http_server_requests_total[5m])

# p99 latency
histogram_quantile(0.99, rate(http_server_request_duration_seconds_bucket[5m]))
```

## Cardinality Management

High cardinality = Prometheus OOM. Rules:

- Label values must be bounded and finite
- Forbidden labels: `user_id`, `email`, `request_id`, `session_id`, `url` (full path)
- Allowed labels: `method`, `status`, `route` (template), `service`, `env`, `region`
- Max unique time series per metric: 10,000

```typescript
// Good — bounded cardinality
httpRequestsTotal.inc({ method: 'GET', route: '/users/:id', status: '200' });

// Bad — unbounded cardinality
httpRequestsTotal.inc({ user_id: userId, url: req.url });
```

## Custom Metrics (Node.js)

```typescript
import { register, Counter, Histogram, Gauge } from 'prom-client';

export const httpRequests = new Counter({
  name: 'http_server_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

export const httpDuration = new Histogram({
  name: 'http_server_request_duration_seconds',
  help: 'HTTP request latency',
  labelNames: ['method', 'route'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

export const activeConnections = new Gauge({
  name: 'db_connections_active',
  help: 'Active database connections',
});
```

## Histograms vs Summaries

| Use Case                    | Choose      |
|-----------------------------|-------------|
| Aggregatable percentiles    | Histogram   |
| Fixed percentiles, low card | Summary     |
| Cross-service aggregation   | Histogram   |
| Single-instance accuracy    | Summary     |

Default: always Histogram. Summaries cannot be aggregated across instances.

## Prometheus Scrape Config

```yaml
scrape_configs:
  - job_name: api
    scrape_interval: 15s
    scrape_timeout: 10s
    static_configs:
      - targets: ['api:9090']
    metric_relabel_configs:
      - source_labels: [__name__]
        regex: 'go_.*'
        action: drop  # drop unused default metrics
```

## Claude Kurallari

- Metric ismi snake_case olmali — camelCase ya da hyphen kullanma
- Counter'a `_total` suffix ekle, histogram'a `_seconds` (sureyle ilgiliyse)
- `user_id`, `email`, `request_id` label olarak ekleme — cardinality patlar
- Histogram bucket'larini is yuku ile eşlestirecek sekilde ayarla
- Summary kullanma — histogram tercih et
- `/metrics` endpoint'ini authentication olmadan dis internete acma
- Yeni metric eklerken kaldirilan metric'i dashboard'dan da sil
