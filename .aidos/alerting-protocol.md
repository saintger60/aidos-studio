---
id: alerting-protocol
title: Alerting Protocol
triggers: [alerts, alerting, pagerduty, alertmanager, slo alerts, on call, opsgenie, page]
domains: [observability, reliability]
taskTypes: [infra-setup]
weight: 8
---

# Alerting Protocol

## Severity Levels

| Severity | Response SLA | Channel                   | Example                          |
|----------|--------------|---------------------------|----------------------------------|
| P1       | 5 min        | PagerDuty (wake-up call)  | Service down, data loss, breach  |
| P2       | 30 min       | PagerDuty (no wake-up)    | Error rate > 5%, p99 > 5s        |
| P3       | 4 hours      | Slack #alerts             | Elevated errors, cache miss rate |
| P4       | Next sprint  | Jira ticket auto-created  | Capacity warning, deprecation    |

## Alert Rule Structure

```yaml
# prometheus/alerts/api.yaml
groups:
  - name: api.alerts
    interval: 1m
    rules:
      - alert: HighErrorRate
        expr: |
          rate(http_server_requests_total{status=~"5.."}[5m])
          / rate(http_server_requests_total[5m]) > 0.05
        for: 2m
        labels:
          severity: P2
          team: backend
          service: api
        annotations:
          summary: "High error rate on {{ $labels.service }}"
          description: "Error rate is {{ $value | humanizePercentage }} over last 5m"
          runbook: "https://wiki.org/runbooks/api-high-error-rate"
          dashboard: "https://grafana.org/d/api-overview"
```

Every alert must have: `severity`, `team`, `service`, `runbook`, `dashboard`.

## Runbook Requirement

Every P1/P2 alert must link to a runbook containing:
1. What this alert means
2. Immediate triage steps (numbered, < 5 steps)
3. Escalation path
4. Past incidents (link to post-mortems)

```
/runbooks/
  api-high-error-rate.md
  db-connection-exhaustion.md
  queue-consumer-lag.md
```

## Routing (Alertmanager)

```yaml
route:
  group_by: [alertname, service, env]
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: slack-default

  routes:
    - match:
        severity: P1
      receiver: pagerduty-critical
      repeat_interval: 5m

    - match:
        severity: P2
      receiver: pagerduty-high
      repeat_interval: 30m

    - match:
        severity: P3
      receiver: slack-alerts
```

## Noise Reduction

```yaml
# Inhibition rules — suppress child alerts when parent fires
inhibit_rules:
  - source_match:
      alertname: ServiceDown
    target_match_re:
      alertname: (HighErrorRate|HighLatency)
    equal: [service, env]

  - source_match:
      alertname: ClusterDown
    target_match_re:
      alertname: .*
    equal: [env]
```

Alert deduplication: `group_by` on `[alertname, service, env]`. Never group by `instance` alone.

## Alert Fatigue Prevention

- New alert must resolve within 30 min during testing or it is wrong
- Alert `for:` duration minimum 2m — never fire on single data point
- Review alert frequency monthly — > 10 alerts/day per service = tuning needed
- "noisy alert" label triggers auto-mute after 48h + Jira ticket
- On-call rotation: max 4 P1/P2 per week before escalating to eng lead

## PagerDuty / OpsGenie Config

```yaml
receivers:
  - name: pagerduty-critical
    pagerduty_configs:
      - routing_key: $PAGERDUTY_KEY
        description: '{{ template "pagerduty.default.description" . }}'
        severity: '{{ .GroupLabels.severity }}'
        links:
          - href: '{{ (index .Alerts 0).Annotations.runbook }}'
            text: 'Runbook'
          - href: '{{ (index .Alerts 0).Annotations.dashboard }}'
            text: 'Dashboard'
```

## SLO Burn Rate Alerts

```yaml
# 1h burn rate (fast burn) — P1
- alert: SLOFastBurn
  expr: |
    (
      rate(http_server_requests_total{status=~"5.."}[1h])
      / rate(http_server_requests_total[1h])
    ) > 14.4 * (1 - 0.999)
  labels:
    severity: P1

# 6h burn rate (slow burn) — P2
- alert: SLOSlowBurn
  expr: |
    (
      rate(http_server_requests_total{status=~"5.."}[6h])
      / rate(http_server_requests_total[6h])
    ) > 6 * (1 - 0.999)
  labels:
    severity: P2
```

## Claude Kurallari

- `runbook:` annotation'siz alert ekleme — her P1/P2 runbook'a ihtiyac duyar
- `for:` direktifini kaldirma veya 0'a set etme — minimum 2m
- Severity'yi P1'e inflate etme — wolf cry efekti alert fatigue yaratir
- Alert gruplama'yi `instance` label uzerinden yapma
- Inhibition kurallarini silme — ust seviye alert'lerin suppress edecegininden emin ol
- Test edilmemis alert'i production'a merge etme
