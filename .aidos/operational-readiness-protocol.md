---
id: operational-readiness-protocol
title: Operational Readiness Protocol
triggers: [operational readiness, ops readiness, launch checklist, production readiness, prr, go live]
domains: [process, devops]
taskTypes: [infra-setup, audit]
weight: 6
---

# Operational Readiness Protocol

> Gate: nothing ships to production without every item in this checklist marked DONE.

---

## 1. Monitoring Setup

- [ ] Sentry DSN configured + source maps uploaded
- [ ] Error grouping rules defined (ignore known noisy errors)
- [ ] Datadog / Grafana / Better Stack agent installed on all instances
- [ ] Custom dashboards: error rate, p50/p95/p99 latency, throughput, DB query time
- [ ] Real-time log aggregation pipeline active (Axiom or Datadog Logs)

## 2. Alerting Rules

| Signal | Threshold | Severity | Channel |
|---|---|---|---|
| 5xx error rate | >1% for 5 min | P1 | PagerDuty + Slack |
| p95 latency | >2000ms for 5 min | P2 | Slack |
| Uptime | <99.9% | P1 | PagerDuty + SMS |
| DB CPU | >80% for 10 min | P2 | Slack |
| Disk usage | >85% | P2 | Slack |
| Failed jobs | >10 in 1 hour | P2 | Slack |

- [ ] All alerts have an assigned owner
- [ ] Alert fatigue audit done (no noisy low-signal alerts)

## 3. On-Call Rotation

- [ ] Primary + secondary on-call assigned for launch week
- [ ] Escalation path documented: Primary → Secondary → Founder
- [ ] Incident response time SLA per tier documented (see below)
- [ ] On-call handoff checklist exists

## 4. SLA Definitions

| Tier | Uptime | First Response | Resolution |
|---|---|---|---|
| P1 (Service down) | — | 15 min | 4 hours |
| P2 (Degraded) | — | 1 hour | 24 hours |
| P3 (Minor) | — | 4 hours | 72 hours |
| Monthly uptime target | 99.9% | — | — |

- [ ] SLA communicated on status page and Terms of Service

## 5. Runbooks

Location: `/docs/runbooks/`

Required runbooks before launch:
- [ ] `service-down.md` — full outage recovery steps
- [ ] `high-error-rate.md` — triage and rollback
- [ ] `db-slow-queries.md` — query kill + index add
- [ ] `memory-leak.md` — heap dump + pod restart
- [ ] `failed-payments.md` — stripe webhook retry flow
- [ ] `data-breach-suspected.md` — isolation + notification steps

Format per runbook: Symptoms → Diagnosis commands → Fix steps → Post-fix verification → Escalate if unresolved after X minutes.

## 6. Backup + Disaster Recovery

- [ ] Database: automated daily backup, 30-day retention, tested restore
- [ ] Backup restore tested in staging within last 30 days
- [ ] Point-in-time recovery (PITR) enabled
- [ ] RTO target defined: ___ minutes | RPO target: ___ minutes
- [ ] Multi-region failover plan documented (if applicable)
- [ ] Secrets backed up in separate vault (1Password / AWS Secrets Manager)

## 7. Support Channels

- [ ] Support email configured (support@yourdomain.com)
- [ ] In-app chat (Intercom / Crisp / Tawk) installed
- [ ] Status page live (BetterStack / Instatus) and linked from app
- [ ] First-response auto-reply configured
- [ ] Support escalation to engineering path defined

## 8. Load Testing

- [ ] Baseline: run k6 / Artillery at 10x expected day-1 traffic
- [ ] Spike test: 100x traffic for 30 seconds — verify graceful degradation
- [ ] Identified bottlenecks fixed before launch
- [ ] DB connection pool limits tested under load
- [ ] CDN + cache verified (static assets served from edge)

## 9. Rollback Plan

- [ ] One-command rollback procedure documented
- [ ] Previous 3 Docker images / deployment slugs retained
- [ ] DB migration rollback scripts written for every migration
- [ ] Feature flags configured so features can be killed without deploy
- [ ] Rollback decision owner assigned (who can pull the trigger)

## 10. First 48 Hours Checklist

**T+0 (Launch)**
- [ ] Deploy to production + verify health checks green
- [ ] Smoke test: sign up → core action → payment flow
- [ ] Status page set to "Operational"
- [ ] Announce (social, email, PH)

**T+4 hours**
- [ ] Review error rates + latency dashboards
- [ ] Check support inbox — respond to all tickets
- [ ] Review Sentry for new error groups

**T+24 hours**
- [ ] First metrics review: signups, activation, conversion
- [ ] Fix top 3 bugs reported by users
- [ ] Update status page if any incidents occurred

**T+48 hours**
- [ ] Post-launch retrospective (team sync)
- [ ] Backlog prioritized based on user feedback
- [ ] Alerting thresholds tuned based on real traffic

---

## Output Schema

`.devos/ops-readiness.json`

```json
{
  "version": "1.0",
  "project": "",
  "launch_date": "",
  "monitoring": { "sentry": false, "metrics": false, "logs": false },
  "alerting": { "rules_count": 0, "pagerduty": false },
  "oncall": { "primary": "", "secondary": "" },
  "sla": { "uptime_target": "99.9%", "p1_response_min": 15 },
  "runbooks": [],
  "backup": { "daily": false, "restore_tested": false, "pitr": false },
  "load_test": { "done": false, "max_rps_tested": 0 },
  "rollback": { "one_command": false, "feature_flags": false },
  "checklist_complete": false
}
```

---

## Claude Kurallari

- Bu dosya production launch gate'i olarak kullanilir — teorik degil, her madde birer checkbox
- Launch tarihi belirlendikten sonra `.devos/ops-readiness.json` dosyasini olustur ve her alan icin gercek degerleri doldur
- Runbook klasoru yoksa `docs/runbooks/` olustur ve eksik runbook'lari yaz
- Load test sonuclari olmadan launch onaylama — sonuclari `ops-readiness.json` icine yaz
- P1 alertleri icin her zaman PagerDuty veya SMS kanalini zorunlu tut, sadece Slack yeterli degil
- Rollback proseduru test edilmemisse launch'i blokla
