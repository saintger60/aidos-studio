---
id: log-aggregation
title: Log Aggregation Protocol
triggers: [logs, logging, log aggregation, loki, elk, elasticsearch, splunk, structured logs, datadog logs]
domains: [observability]
taskTypes: [infra-setup, feature]
weight: 8
---

# Log Aggregation Protocol

## Structured Logging (JSON)

Every log line is a JSON object. No plain-text logs in production.

```typescript
// logger.ts
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: {
    service: process.env.SERVICE_NAME,
    version: process.env.SERVICE_VERSION,
    env: process.env.NODE_ENV,
  },
  formatters: {
    level: (label) => ({ level: label }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['*.password', '*.token', '*.secret', '*.creditCard', 'req.headers.authorization'],
    censor: '[REDACTED]',
  },
});
```

Required fields on every log:
```json
{
  "timestamp": "2026-04-11T10:00:00.000Z",
  "level": "info",
  "service": "api",
  "version": "1.2.3",
  "env": "prod",
  "trace_id": "abc123",
  "span_id": "def456",
  "correlation_id": "req-uuid",
  "message": "..."
}
```

## Correlation IDs

```typescript
// middleware
import { AsyncLocalStorage } from 'async_hooks';

export const asyncStorage = new AsyncLocalStorage<{ correlationId: string }>();

app.use((req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] as string ?? crypto.randomUUID();
  res.setHeader('x-correlation-id', correlationId);
  asyncStorage.run({ correlationId }, next);
});

// In logger, pull from storage
const store = asyncStorage.getStore();
logger.info({ correlation_id: store?.correlationId }, 'Processing request');
```

## Log Levels

| Level | When to use                                          |
|-------|------------------------------------------------------|
| error | Unhandled exceptions, failed operations (alert)      |
| warn  | Recoverable issues, degraded mode, deprecation       |
| info  | Business events, state changes, lifecycle events     |
| debug | Diagnostic detail — disabled in prod                 |
| trace | Request/response bodies — never in prod              |

`LOG_LEVEL=info` in staging and prod. `debug` only in dev.

## PII Scrubbing

```typescript
// pino redact paths (extend as needed)
redact: {
  paths: [
    '*.password',
    '*.passwd',
    '*.secret',
    '*.token',
    '*.api_key',
    '*.apiKey',
    '*.ssn',
    '*.credit_card',
    '*.creditCardNumber',
    'req.headers.authorization',
    'req.headers.cookie',
    'res.headers["set-cookie"]',
  ],
  censor: '[REDACTED]',
}
```

PII audit: run `pii-scanner` against log samples quarterly.

## ELK / Loki Configuration

```yaml
# Loki label strategy — keep labels low cardinality
labels:
  - service
  - env
  - level
# DO NOT label: user_id, tenant_id, request_id (high cardinality → use log line fields)
```

```yaml
# Filebeat → Logstash pipeline (ELK)
processors:
  - decode_json_fields:
      fields: ["message"]
      target: ""
      overwrite_keys: true
  - drop_fields:
      fields: ["agent", "ecs", "host.mac"]
```

## Retention Policies

| Environment | Retention |
|-------------|-----------|
| prod        | 90 days   |
| staging     | 30 days   |
| dev         | 7 days    |
| audit logs  | 1 year (compliance) |

Audit logs (auth events, data access) stored separately with tamper-evident storage.

## Log Query Patterns

```logql
# Loki: errors in last 5m
{service="api", env="prod"} |= "error" | json | level="error"

# Slow requests
{service="api"} | json | duration > 1000

# Correlate by trace
{service=~"api|worker"} | json | trace_id="abc123"
```

## Claude Kurallari

- `console.log` kullanma production code'da — her zaman structured logger kullan
- Log satirina raw password/token/secret yazma — redact listesi genisletilmeli
- High-cardinality degerleri (user_id, request_id) Loki label olarak ekleme
- `trace` level'i production'da etkinlestirme
- Error log'larinda stack trace'i dahil et: `logger.error({ err }, 'msg')`
- Correlation ID'yi her request'te olustur ve downstream'e ilet
- PII iceren log'u index etmeden once scrub et
