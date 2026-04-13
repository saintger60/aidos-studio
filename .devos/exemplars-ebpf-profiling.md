---
id: exemplars-ebpf-profiling
title: Advanced Observability (eBPF, Profiling)
triggers: [ebpf, continuous profiling, exemplars, pyroscope, parca, bcc, flame graphs, profiling]
domains: [observability, performance]
taskTypes: [performance-tuning, infra-setup]
weight: 4
---

# Advanced Observability (Exemplars, eBPF, Continuous Profiling)

> Metric → trace → log. Tek click'te p99 spike'tan root-cause satirina.

## Exemplars — Metric ve Trace Arasindaki Kopru

Klasik problem: Grafana'da p99 latency 5s'ye firladi. "Hangi request?" — metric sana soylemez. Log'da kac milyon satir, trace'de kac milyon span — hangisini acacaksin?

**Exemplar** = metric sample'ina eklenen **trace ID** (ve/veya label seti). Histogram bucket'ina dustugu an, "bu bucket'i dolduran gercek trace sudur" referansi kalir.

### Prometheus/OpenMetrics format

```
# HELP http_request_duration_seconds
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{le="0.1",route="/api/checkout"} 1523
http_request_duration_seconds_bucket{le="0.5",route="/api/checkout"} 2891
http_request_duration_seconds_bucket{le="1.0",route="/api/checkout"} 3102 # {trace_id="abc123def456"} 0.87 1713024000.123
http_request_duration_seconds_bucket{le="5.0",route="/api/checkout"} 3198 # {trace_id="aaa999bbb111"} 4.21 1713024000.456
```

Grafana exemplar UI: histogram tiklarsin → trace ID'ler nokta olarak gorunur → tiklarsin → Tempo/Jaeger'da trace acilir.

### OTel instrumentation (Go)

```go
import (
    "go.opentelemetry.io/otel/metric"
    "go.opentelemetry.io/otel/trace"
)

histogram, _ := meter.Float64Histogram("http.server.duration")

ctx, span := tracer.Start(ctx, "checkout")
defer span.End()

start := time.Now()
// ... handle request ...

// OTel SDK otomatik exemplar olarak span.SpanContext() ekler
histogram.Record(ctx, time.Since(start).Seconds(),
    metric.WithAttributes(attribute.String("route", "/api/checkout")))
```

Backend: Prometheus (exemplar storage acik), Mimir, Tempo. Grafana link'ler kurulur.

## eBPF-Based Observability

eBPF = kernel icinde sandboxed program calistir, syscall / network / trace / profile goru. **Uygulama instrumentation gerektirmez**.

### Ne saglar

- Network flow (TCP retransmit, RTT, drop)
- Syscall latency
- L7 (HTTP, gRPC, Kafka) visibility without proxy
- CPU + memory profiling (always-on)
- File I/O latency

### Tools

- **Pixie** (New Relic) — k8s-native, auto-instrument HTTP/gRPC/MySQL/Postgres/Kafka.
- **Cilium Hubble** — Cilium mesh observability, L3-L7 flows.
- **Parca / Pyroscope eBPF mode** — CPU profiling without runtime support.
- **bpftrace / BCC** — ad-hoc kernel tracing.

```bash
# bpftrace — her TCP retransmit'i gor, real-time
sudo bpftrace -e 'kprobe:tcp_retransmit_skb { printf("retx %s\n", comm); }'
```

### Avantaj

- No language-specific SDK
- No sidecar injection
- Kernel-level truth (gercek cpu time, network ne oldugunu bilir)

### Dezavantaj

- Requires recent kernel (5.8+)
- Privileges (CAP_BPF, CAP_SYS_ADMIN)
- Managed k8s'te bazen kisitli

## Continuous Profiling

Klasik profiling = "sorunu gordum, profiler acayim, tekrar et". Sorun cozulmus olsa da "niye p99 yavaslamis 3 saat once?" sorusu cevapsiz.

**Continuous profiling** = always-on, dusuk overhead (%1-3 CPU), tum hostlar, history ile.

### Tools

- **Pyroscope** (Grafana) — open source, Go/Java/Python/Ruby/Rust agent.
- **Parca** (CNCF) — eBPF-based, language-agnostic.
- **Grafana Phlare** → Pyroscope'a merge oldu.

### Correlate with Traces

Pyroscope + Tempo integration: trace aciyorsun, o spanning time aralindaki CPU profile'i "exemplar" gibi cagrilabilir. "Neden bu span 2 saniye surdu?" → direkt flame graph.

```go
// Pyroscope Go agent
pyroscope.Start(pyroscope.Config{
    ApplicationName: "api",
    ServerAddress:   "http://pyroscope:4040",
    ProfileTypes: []pyroscope.ProfileType{
        pyroscope.ProfileCPU,
        pyroscope.ProfileAllocObjects,
        pyroscope.ProfileAllocSpace,
        pyroscope.ProfileInuseObjects,
        pyroscope.ProfileInuseSpace,
    },
})
```

## Holy Trinity: Metric ↔ Trace ↔ Log

**Butun signalleri tek bir request'e baglayabilmeyi** saglar. OpenTelemetry bunun standardini cizer.

### Log'a trace ID inject

```typescript
import { trace } from '@opentelemetry/api';

function log(msg: string, fields = {}) {
  const span = trace.getActiveSpan();
  const ctx = span?.spanContext();
  console.log(JSON.stringify({
    ts: new Date().toISOString(),
    msg,
    trace_id: ctx?.traceId,    // EN ONEMLI FIELD
    span_id: ctx?.spanId,
    ...fields,
  }));
}
```

Loki'de `{job="api"} | json | trace_id="abc123"` → o request'in tum loglari. Grafana "Logs for this trace" butonu.

## Log Pipeline Architecture

```
[App] → [Agent]       → [Aggregator]   → [Storage]
        (Vector,        (Fluentd,        (Loki,
         Fluent Bit,     Logstash,        ClickHouse,
         Datadog)        Kafka)           Elasticsearch)
```

- **Agent** (node-local): parse, drop noisy, add metadata, forward.
- **Aggregator** (opsiyonel): buffer, route, transform at scale.
- **Storage**: query layer.

### Cost Optimization — Drop at Source

WRONG: tum log'u storage'a yolla, storage'da filter kur. Ingestion ucreti zaten alinmis.

RIGHT: agent'ta drop et.

```yaml
# Vector.toml
[transforms.drop_health_checks]
type = "filter"
inputs = ["kubernetes_logs"]
condition = '.message != "GET /health"'
```

## Distributed Tracing Pitfalls

### 1. Sampling bias
1% head sampling → rare error'lar kacar. Sev1 traceing'in olmayacak ama aslinda o %1'de sakli.

**Cozum**: **tail sampling** — spanning tamamlandiktan sonra karar. "error olan %100, p99 olan %100, rastgele %1" gibi.

```yaml
# OTel Collector tail sampling
processors:
  tail_sampling:
    policies:
      - name: errors-policy
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: slow-policy
        type: latency
        latency: { threshold_ms: 1000 }
      - name: random-policy
        type: probabilistic
        probabilistic: { sampling_percentage: 1 }
```

### 2. Missing propagation
Async boundary (message queue, cron, background job) trace bag'ini kaybeder.

**Cozum**: W3C `traceparent` header'i queue message header'larina manuel kopyala.

```typescript
// Producer
const headers = {};
propagation.inject(context.active(), headers);
queue.publish('orders', payload, { headers });

// Consumer
const ctx = propagation.extract(context.active(), msg.headers);
context.with(ctx, () => {
  // span burada parent'a baglidir
});
```

### 3. Cardinality explosion
Span attribute olarak `user_id`, `request_id` yazmak trace store'u patlatir.

**Cozum**: high-cardinality field'lari **log**'a ver, trace attribute'lari bounded tut (route, method, status_class).

### 4. Storage cost
- Jaeger/Tempo storage cost = bytes * retention * replicas.
- Tail sampling %1-5'e dusurmek typical.
- Tempo, parquet-based, cheap on S3.
- Datadog APM per-host fiyatlandirma pahali olabilir scale'de.

## Head vs Tail Sampling

| | Head | Tail |
|---|---|---|
| Decision | At start, before spans | After trace complete |
| Latency | Zero overhead | Buffer all spans until decision |
| Memory | Low | High (buffer) |
| Bias-free? | No (random) | Yes (can keep all errors) |
| Infra | Simple | Needs collector layer |

Production: tail sampling through OTel Collector + tier 1-2 %100 sampling.

## SLO Burn Rate Alerts + Exemplars

SLO: "%99.9 request < 300ms at p99". Burn rate alert = error budget ne kadar hizli tukeniyor.

```yaml
# Fast burn (2% budget in 1h)
- alert: CheckoutLatencyBurnFast
  expr: |
    (
      histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket{route="/api/checkout"}[5m])) by (le))
      > 0.3
    )
  labels: { severity: page }
```

Alert aciklandiginda Grafana'da exemplar'larla o periyottaki **somut trace'lere** tiklanabilir — root cause 30 saniyede.

## Wrong vs Right

```
WRONG:
- Unstructured logs: "ERROR processing order"
- Metrics store Prometheus, traces Jaeger, logs Elasticsearch
- No trace ID in logs
- Head sampling %1, Sev1'de trace yok
- Attribute olarak full user object trace'e yaziliyor
- Agent'a drop yok, storage'da filter
```

```
RIGHT:
- Structured JSON logs + trace_id field
- OTel unified → Mimir + Tempo + Loki (or Datadog/Honeycomb)
- Exemplars enabled in Prometheus + Grafana link
- Tail sampling: 100% errors, 100% slow, 1% random
- Continuous profiling (Pyroscope) per-service
- Drop noisy logs at Vector agent
- Burn rate alerts → exemplar → trace → log chain
```

## Claude Kurallari

- **Her zaman** log'a `trace_id` + `span_id` field'larini structured olarak ekle.
- **Her zaman** metric histogram'larda exemplar acik, OTel SDK ile otomatik.
- **Asla** high-cardinality field'i (user_id, request_id) span attribute yapma; log'a ver.
- **Her zaman** tail sampling kullan: 100% error + 100% slow + small random.
- **Her zaman** async boundary'lerde W3C traceparent header'i manuel propagate et (queue, cron).
- Log drop'u **agent'ta** yap, storage'da degil (cost).
- Continuous profiling'i prod'da always-on ac (Pyroscope/Parca), overhead < %3.
- eBPF observability'i managed k8s'te kontrol et (kernel versiyon, CAP_BPF).
- Jaeger -> Tempo gecisi öner (ucuz object storage backed).
- Burn rate alert + exemplar chain kurulmamissa SLO'yu "kagit uzerinde" sayma.
