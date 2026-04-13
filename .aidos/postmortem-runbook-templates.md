---
id: postmortem-runbook-templates
title: Postmortem, Runbook & ADR Templates
triggers: [postmortem, runbook, adr, architecture decision record, template, incident review]
domains: [process, documentation]
taskTypes: [docs, audit]
weight: 6
---

# Postmortem, Runbook & ADR Templates

"Docs as Code" = dökümanlar repo'da, review'dan geçer, versiyonlanır. Incident yaşadın? 5 gün içinde postmortem. Yeni servis? Runbook olmadan prod'a gitmez. Mimari karar? ADR olmadan alındı sayılmaz.

## ADR (Architecture Decision Record)

Format: **Michael Nygard template**. Dosya: `docs/adr/0001-use-postgres.md`, numaralı ve sıralı.

```markdown
# ADR-0001: PostgreSQL Kullanımı
**Status**: Accepted · **Date**: 2026-04-13 · **Deciders**: @alice, @bob

## Context
OLTP DB seçimi. Yük: 10K write/sec, 100K read/sec, strong consistency (finansal), JSONB, tek region → multi-region 12 ay.

## Decision
PostgreSQL 16 + RDS Multi-AZ, read replica ölçekleme.

## Alternatives
- MySQL 8: JSON zayıf · DynamoDB: strong consistency pahalı · CockroachDB: cost 3x, takım deneyimsiz

## Consequences
(+) Takım biliyor, managed, SQL+JSONB · (−) Multi-region için Aurora'ya geçiş · Risk: connection pool → PgBouncer day-1
```

**Kural**: ADR immutable. Karar değişirse yeni ADR aç ve `Supersedes: ADR-0001` yaz, eskisini `Status: Superseded by ADR-0042` yap.

## Runbook Template

Her prod servisin runbook'u olmalı. Dosya: `docs/runbooks/payment-service.md`.

```markdown
# Runbook: payment-service

## Overview
Stripe entegrasyonu + faturalama. NodeJS 20, Fastify, PG 16.
**Owner**: @billing-team (Slack: #billing-oncall)

## On-Call
PagerDuty: `billing-primary` / `billing-secondary`
Rotation: Weekly, Pazartesi 09:00 TRT

## Dependencies
PostgreSQL RDS, Redis, Stripe API, auth-service, notification-service

## Dashboards / SLO
Datadog, Grafana, Sentry linkleri. SLO: 99.95% availability, P95 300ms, budget 21 min/month

## Common Alerts

### `PaymentServiceHighErrorRate` (5xx > 1% over 5min)
**Diagnose**: Sentry feed, `kubectl logs -l app=payment-service`, Stripe status, DB connection dashboard.
**Mitigate**: Stripe down → `FEATURE_FLAG_PAYMENTS=false`; DB pool full → scale pgbouncer; crashloop → `kubectl rollout undo`.

## Escalation
Primary (5dk) → Secondary (10dk) → EM (30dk) → Stripe support

## Recent Changes / Deploy
ArgoCD auto-sync `main`; rollback: `kubectl rollout undo deploy/payment-service`
```

## Postmortem Template (Blameless)

Dosya: `docs/postmortems/2026-04-12-payment-outage.md`. **5 gün içinde yaz**.

```markdown
# Postmortem: Payment Service 23-min Outage

**Date**: 2026-04-12
**Authors**: @alice, @bob
**Status**: Final
**Severity**: SEV-1

## Summary
12 Nisan 14:32-14:55 UTC arası payment-service %100 5xx döndü. Root cause:
PgBouncer config değişikliği sonrası max_client_conn limitinin yanlış hesaplanması,
connection pool exhaustion. Rollback ile 23 dakikada kapandı.

## Impact
- **Users affected**: ~12,400 (tüm aktif ödeme akışları)
- **Duration**: 23 minutes (14:32 - 14:55 UTC)
- **Revenue lost**: ~$48,000 (başarısız checkout)
- **SLO**: Aylık error budget'in %110'u tek olayda kullanıldı

## Timeline (all UTC)
14:28 PR merged · 14:32 alarm · 14:33 PagerDuty · 14:41 incident channel · 14:45 rollback (sync kilidi) · 14:50 manuel rollout undo · 14:55 recovered · 15:10 resolved

## Root Cause (5 Whys)
1. **Why 5xx?** → PG connection acquire timeout
2. **Why timeout?** → PgBouncer pool exhausted
3. **Why exhausted?** → `max_client_conn=100` yanlış set edildi (eski `1000`)
4. **Why yanlış?** → PR review'da gözden kaçtı, CI'da load test yoktu
5. **Why gözden kaçtı?** → Config değişiklikleri için checklist yoktu

## Went Well / Wrong
(+) PagerDuty 2dk, rollback playbook vardı, comms düzenli
(−) ArgoCD sync kilidi, status page 10dk geç, config CI testi yoktu

## Action Items
| # | Owner | Due | Item |
|---|---|---|---|
| AI-1 | @bob | 04-20 | PgBouncer config CI load test |
| AI-2 | @alice | 04-17 | ArgoCD rollback doc güncelle |
| AI-3 | @carol | 04-25 | Statuspage otomasyonu |

## Lessons
Infrastructure config = code (CI testi şart), rollback drill eksikti. **Blameless**: süreç kusurlu, kişi değil.
```

## RFC (Request for Comments)

Büyük tasarım için `docs/rfcs/0042-async-job-queue.md`:

```markdown
# RFC-0042: Async Job Queue
**Author**: @alice · **Status**: Draft/Review/Accepted/Rejected

## Background / Proposal
Mail, report, ETL bugün sync HTTP'de — blocking, retry zor. BullMQ (Redis) job queue, ayrı worker pool.

## Alternatives
AWS SQS+Lambda · Temporal · Celery

## Open Questions
Redis cluster vs standalone · retry/backoff policy · DLQ monitoring

## Timeline
W1-2 prototype · W3 review · W4-6 rollout
```

## Storage Convention

```
docs/adr/           # immutable (NNNN-kebab.md)
docs/runbooks/      # living
docs/postmortems/   # blameless
docs/rfcs/          # design proposals
```

## Araçlar
`adr-tools` CLI · Backstage TechDocs · MkDocs Material · `madr` template

## Claude Kurallari

- Her mimari karar ADR'a yazılır; karar olmadan merge yok
- Her prod servis için runbook zorunlu; deploy öncesi çekişme yapılır
- Incident sonrası 5 gün içinde postmortem; gecikme = SRE debt
- Postmortem **blameless**; süreç/araç suçlanır, kişi değil
- 5 Whys root cause analizi zorunlu; yüzeysel "bug oldu" yok
- Action item'lar owner + due date + status ile table'da
- ADR dosya adı `NNNN-kebab-case.md`, sayılar sıralı, silme yok (supersede)
- RFC'yi PR olarak aç, review al, accept olunca ADR'a dönüştür
- Runbook'ta alert → diagnose → mitigate üçlüsü zorunlu
- `docs/` klasörünü Backstage/MkDocs ile yayınla, herkes okuyabilsin
