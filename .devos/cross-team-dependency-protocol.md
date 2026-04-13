---
id: cross-team-dependency-protocol
title: Cross-Team Dependency Protocol
triggers: [cross team, dependency, team dependency, coordination, inter team]
domains: [process]
taskTypes: [docs, discovery]
weight: 4
---

# Cross-Team Dependency Protocol

Manage inter-team dependencies explicitly to prevent last-minute surprises
and delivery failures.

## Core Principle

Every dependency must be declared, agreed upon, and tracked. Undeclared
dependencies are the leading cause of sprint failures.

## Dependency Declaration Format

When team A needs something from team B:

```
Dependency ID: DEP-{NNN}
Requesting team: Platform
Providing team: Data Engineering
What is needed: Kafka topic schema for user-events v2
Why needed: Powers new real-time notification feature
Needed by (hard deadline): 2026-05-01
Impact if late: Feature blocked; Q2 OKR O2-KR1 at risk
Providing team contact: @carol
Requesting team contact: @dave
Status: [pending | confirmed | in_progress | delivered | blocked | cancelled]
```

## Internal SLA Expectations

| Dependency type         | Response SLA  | Delivery SLA   |
|-------------------------|---------------|----------------|
| Shared library update   | 2 business days | 1 sprint     |
| API contract change     | 3 business days | 2 sprints    |
| Data schema/pipeline    | 3 business days | 2-3 sprints  |
| Infrastructure provisioning | 5 business days | 1 sprint |
| Security review sign-off | 5 business days | 2 sprints   |

Providing team must **acknowledge** within response SLA even if delivery
takes longer.

## Escalation Path for Late Dependencies

```
Day 0:     Dependency declared and agreed
Day X-10:  Requesting team sends reminder (automated by Claude)
Day X-3:   Providing EM pinged directly if not confirmed delivered
Day X:     Deadline — if not delivered, escalate to both EMs
Day X+1:   Director-level escalation if blocking sprint commitment
```

Escalation message template:
```
[DEPENDENCY ESCALATION] DEP-{NNN} is overdue.
Requested by: {team}  |  Deadline: {date}
Impact: {sprint goal / OKR at risk}
Providing team EM: please confirm delivery date within 24 hours.
```

## plan.json Integration (blocked-by field)

Every work item that has a dependency must carry:

```json
{
  "id": "WI-42",
  "title": "Real-time notifications",
  "status": "blocked",
  "blocked_by": ["DEP-003"],
  "unblock_date": "2026-05-01"
}
```

Claude will flag any `status: blocked` item in sprint planning and refuse
to schedule it until `blocked_by` dependencies show `status: delivered`.

## Platform Team Contract Concept

Platform teams publish a **Service Catalog** listing what they provide, their
SLAs, and how to request work:

```json
{
  "service": "Kafka Event Bus",
  "owner_team": "Platform",
  "sla_availability": "99.9%",
  "new_topic_request_lead_time": "3 business days",
  "schema_change_lead_time": "5 business days",
  "contact": "#platform-requests"
}
```

Requesting teams must check Service Catalog before raising a dependency.

## Sprint Planning: Dependency Review

Agenda item in every sprint planning (10 minutes):
1. List all `status: blocked` work items
2. Review incoming dependency requests from other teams
3. Confirm delivery commitments for current sprint
4. Flag any new dependencies needed for next sprint

## Weekly Dependency Status Check

Every Monday, Claude generates a dependency status report:

```
DEPENDENCY STATUS — Week of {date}

OVERDUE (action required):
  DEP-002: Schema from Data Eng — 3 days overdue → escalate

DUE THIS WEEK:
  DEP-005: Auth tokens from Security → confirm with @carol

UPCOMING (next 2 weeks):
  DEP-007: CI runner upgrade — due 2026-05-14

DELIVERED THIS WEEK:
  DEP-001: Kafka topic v2 — delivered 2026-04-10 ✓
```

## Output Schema: .devos/dependencies.json

```json
{
  "updated": "2026-04-12",
  "dependencies": [
    {
      "id": "DEP-001",
      "requesting_team": "platform",
      "providing_team": "data-engineering",
      "description": "Kafka topic schema for user-events v2",
      "needed_by": "2026-05-01",
      "okr_ref": "O2-KR1",
      "blocked_work_items": ["WI-42"],
      "contact_requester": "dave",
      "contact_provider": "carol",
      "status": "in_progress",
      "status_updated": "2026-04-10",
      "delivered_date": null,
      "notes": "Carol confirmed schema draft by April 20"
    }
  ]
}
```

## Claude Kurallari

- Sprint plani olusturmadan once `dependencies.json`'u oku; `status: blocked` olan item'lari sprint'e koyma.
- Her Pazartesi basi otomatik dependency durum raporu olustur ve EM kanalina bildir.
- Deadline - 3 gun oldugunda providing EM'i direkt olarak etiketle.
- `okr_ref` bos birakilmis dependency'leri uyar — her dependency bir OKR ile iliskilendirilmeli.
- `status: cancelled` olan dependency'leri sil degil, arsivle — audit izi kalmali.
