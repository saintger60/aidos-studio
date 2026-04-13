---
id: disaster-recovery
title: Disaster Recovery Protocol
triggers: [disaster recovery, dr, rpo, rto, backup, restore, failover, bcp]
domains: [infrastructure, devops]
taskTypes: [infra-setup, audit]
weight: 7
---

# Disaster Recovery Protocol

## RTO / RPO Targets
| Tier | Service Examples | RTO | RPO |
|---|---|---|---|
| Tier 0 (critical) | Auth, Payment, Core API | 15 min | 0 (sync replication) |
| Tier 1 (important) | Search, Recommendations | 1h | 15 min |
| Tier 2 (standard) | Analytics, Reports | 4h | 1h |
| Tier 3 (best-effort) | Internal tools | 24h | 24h |

- Document tier per service in service catalog
- RTO: time to restore service after incident declared
- RPO: max acceptable data loss

## Multi-Region Failover
- Active-Passive: primary handles all traffic; secondary is warm standby
- Active-Active: traffic splits across regions; requires conflict-free data model
- DNS failover: Route53 health checks with TTL ≤ 60s
- Database: read replica in secondary region; promote on failover
- Stateless services: route via load balancer; no state changes needed

## Backup Validation
- Backups are worthless without restore tests
- Test restore monthly: restore to isolated environment, verify data integrity
- Automated: daily backup + weekly restore test in CI pipeline
- RDS: automated snapshots + cross-region copy enabled
- S3: versioning enabled; MFA delete on critical buckets
- Runbook: step-by-step restore documented and tested by non-author

## DR Runbook Structure
```
# [Service] DR Runbook
## Triggers: when to execute this runbook
## Failover Steps: numbered, executable commands
## Validation: how to confirm failover succeeded
## Rollback: how to return to primary
## Owner: team, Slack channel
## Last Tested: date
```
- Store runbooks in git; link from PagerDuty incident template
- Every engineer on-call must execute runbook in staging before going live

## Chaos GameDays
- Schedule quarterly; scope: one failure scenario per session
- Scenarios: region failure, database failover, cache eviction, traffic spike 10x
- Process: announce 48h before → execute → measure vs RTO/RPO → post-mortem
- No blame post-mortem; document gaps found; create action items with owners
- Chaos tools: AWS Fault Injection Simulator, Chaos Monkey, Gremlin

## Checklist: Before a DR Test
- [ ] Notify stakeholders; set maintenance window
- [ ] Take fresh backup snapshot
- [ ] Verify runbook is up-to-date
- [ ] Confirm secondary region health
- [ ] Have rollback procedure ready

## Claude Kurallari
- Backup test etmeden "backup var" deme
- Runbook'u bir baskasi test etmeli — yazar kendi runbook'unu validate edemez
- RTO/RPO hedeflerini kod degisikligi gibi versiyon kontrol altinda tut
- GameDay aksiyonlarini sprint backlog'a al; kaybolmasin
