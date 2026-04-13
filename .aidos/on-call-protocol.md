---
id: on-call-protocol
title: On-Call Protocol
triggers: [on call, pagerduty, oncall, rotation, escalation, incident]
domains: [observability, process]
taskTypes: [infra-setup]
weight: 6
---

# On-Call Protocol

## Rotation Schedule
- Weekly rotations; minimum team size: 4 (to avoid > 1 week/month per person)
- Primary + Secondary on-call at all times
- Handoff: Fridays 10:00 local time (avoid Monday/weekend transitions)
- Shadow rotation for new engineers: first 4 weeks as shadow before primary
- Document rotation in PagerDuty / OpsGenie; auto-escalate after 5 min

## Escalation Policy
```
L1: Primary on-call (5 min)
  ↓ no ack
L2: Secondary on-call (5 min)
  ↓ no ack
L3: Team lead (5 min)
  ↓ no ack
L4: Engineering manager
```
- SEV1 (service down): page L1 + L3 simultaneously
- SEV2 (degraded): page L1 only
- SEV3 (minor): ticket; no page

## Severity Definitions
| SEV | Criteria | Response Time |
|---|---|---|
| SEV1 | Customer-facing service fully down | 15 min |
| SEV2 | Significant degradation, >10% users affected | 30 min |
| SEV3 | Minor issue, workaround available | Next business day |
| SEV4 | Cosmetic / low impact | Sprint planning |

## Paging Philosophy
- Alert on user impact, not system metrics (e.g., alert on SLO burn rate, not CPU%)
- Every page must be actionable — if it wakes someone up without a clear action, fix the alert
- Target: < 2 pages/week per on-call; more → toil issue

## Incident Response Steps
1. Ack page within 5 min
2. Assess severity; declare SEV level
3. Open incident channel: `#inc-YYYY-MM-DD-description`
4. Assign Incident Commander if SEV1
5. Communicate status every 15 min during SEV1
6. Mitigation first, root cause second
7. Post-mortem within 48h for SEV1/SEV2

## Toil Tracking
- Log every page that required manual action: date, service, action taken, time spent
- Review toil log in weekly team meeting
- Any task done > twice manually → automate or alert-tune
- Toil budget: on-call should not exceed 25% of engineer's time

## Handoff Procedure
```
Handoff Template:
- Open incidents: [link]
- Active alerts / noise: [describe]
- Pending deployments: [list]
- Known fragile systems: [describe]
- Follow-ups needed: [list]
```
- Async handoff via Slack + incident tool; no verbal-only handoffs
- Incoming on-call shadows 24h before officially taking over

## Claude Kurallari
- Aksiyon alinamayan alert'i kapa veya duzelt — sessiz bırakma
- Toil logu tutulmayan on-call rotasyonu optimize edilemez
- SEV1'de iletisimi ilk 15 dakikada kur — sonradan update et
- Handoff notunu alma rotasyona girmeden once; verbal kabul yok
