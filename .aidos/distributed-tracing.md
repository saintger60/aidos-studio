---
id: distributed-tracing
title: Distributed Tracing Protocol
triggers: [tracing, distributed tracing, opentelemetry, otel, jaeger, zipkin, spans, traces, tempo]
domains: [observability]
taskTypes: [infra-setup, feature]
weight: 7
---

# Distributed Tracing Protocol

## Standard: OpenTelemetry

All services instrument via OTel SDK. No vendor-specific SDKs in business logic.

```typescript
// tracer.ts — initialize once at app startup
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-grpc';
import { Resource } from '@opentelemetry/resources';
import { SEMRESATTRS_SERVICE_NAME, SEMRESATTRS_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';

const sdk = new NodeSDK({
  resource: new Resource({
    [SEMRESATTRS_SERVICE_NAME]: process.env.SERVICE_NAME,
    [SEMRESATTRS_SERVICE_VERSION]: process.env.SERVICE_VERSION,
    'deployment.environment': process.env.NODE_ENV,
  }),
  traceExporter: new OTLPTraceExporter({
    url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT,
  }),
});

sdk.start();
```

## Trace Propagation (W3C)

Use W3C `traceparent` header. Never use B3 or X-B3 unless forced by legacy systems.

```typescript
// HTTP client — propagate context automatically
import { propagation, context } from '@opentelemetry/api';

const headers: Record<string, string> = {};
propagation.inject(context.active(), headers);
// headers now contains traceparent + tracestate
```

All ingress/egress points inject/extract W3C headers. Gateway-level propagation covers most cases — verify service mesh config.

## Span Naming Conventions

```
{method} {route}           → HTTP server spans:  "GET /users/:id"
{db.system} {operation}    → DB spans:           "postgresql query"
{messaging.system} {op}    → Queue spans:        "kafka receive"
{rpc.service}/{rpc.method} → gRPC spans:         "UserService/GetUser"
```

Span names must be low-cardinality. Never include user IDs or request bodies in span names.

## Required Span Attributes

```typescript
span.setAttributes({
  'http.method': req.method,
  'http.route': req.route?.path,
  'http.status_code': res.statusCode,
  'user.id': req.user?.id,          // for authenticated endpoints
  'tenant.id': req.tenantId,
  'error': err ? true : undefined,
  'error.type': err?.constructor?.name,
});
```

## Sampling Strategy

```yaml
# otel-collector config
processors:
  tail_sampling:
    decision_wait: 10s
    policies:
      - name: errors-policy
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: slow-traces
        type: latency
        latency: { threshold_ms: 1000 }
      - name: probabilistic
        type: probabilistic
        probabilistic: { sampling_percentage: 10 }
```

- Errors: 100% sampled
- Latency > 1s: 100% sampled
- Healthy: 10% sampled
- Adjust per service load — never disable sampling entirely

## Backend: Tempo / Jaeger

```yaml
# Grafana datasource
datasources:
  - name: Tempo
    type: tempo
    url: http://tempo:3200
    jsonData:
      tracesToLogs:
        datasourceUid: loki
        tags: [service.name, trace_id]
      serviceMap:
        datasourceUid: prometheus
```

Trace-to-logs correlation via `trace_id` field. Trace-to-metrics via exemplars.

## Instrumentation Coverage Targets

| Layer         | Target Coverage |
|---------------|-----------------|
| HTTP handlers | 100%            |
| DB queries    | 100%            |
| Cache ops     | 100%            |
| Queue publish | 100%            |
| Queue consume | 100%            |
| External APIs | 100%            |

## Claude Kurallari

- `ServiceName` icin hardcoded string kullanma — environment variable'dan al
- Span ismine dinamik deger (user ID, request param) yazma
- B3 propagation ekleme — W3C `traceparent` standardi kullan
- Error span'i `span.recordException()` ile isle, swallow etme
- Sampling'i %0'a cekme — minimum %1 probabilistic koru
- OTel SDK'yi business logic'e bagimli kilma — `tracer.ts` ayri module
- Trace ID'yi log satirina ekle — correlation zorunlu
