---
id: communication-cadence-protocol
title: Communication Cadence Protocol
triggers: [communication cadence, standup, weekly, sync, async comm, meeting cadence]
domains: [process]
taskTypes: [docs]
weight: 3
---

# Communication Cadence Protocol

Structured, predictable internal communication rhythm. No meeting that could
be a doc. No doc that could be a one-liner.

## Async-First Principles

1. **Default to written**: Decisions, updates, and context go in writing first.
2. **Meetings for divergent thinking**: Brainstorms, conflict resolution, sensitive conversations.
3. **Respect deep work**: Respect no-meeting blocks (Tue/Thu mornings).
4. **Over-communicate decisions**: Who decided what, why, and what it means for you.

## Communication Channels

| Channel             | Purpose                               | Response SLA     |
|---------------------|---------------------------------------|------------------|
| #team-eng           | Team announcements, blockers, wins    | 4h core hours    |
| #incidents          | Active incidents only                 | 15 min           |
| #deploys            | Automated deploy notifications        | No reply needed  |
| #eng-updates        | Weekly written engineering updates    | No reply needed  |
| Linear/Jira         | All work items                        | 1 business day   |
| Email               | External, formal, legal               | 1 business day   |
| Direct message      | Personal/sensitive only               | 4h core hours    |

Escalation vs Normal Slack:
- Use `@here` only for incidents or urgent blockers
- Never `@channel` except for fire drills
- If you need someone's attention urgently outside core hours, call them

## Daily Standup (15 minutes, async-friendly)

Format (written first, then sync):
```
Yesterday: [what was completed]
Today: [what is planned]
Blockers: [what is blocking progress — this is the only thing discussed sync]
```

Rules:
- 15 minutes hard stop
- Only blockers get discussion; status is read async
- If no blockers, standup is async-only (skip the call)
- No task-level updates — only sprint goal progress

## Weekly Team Sync (30 minutes, Mondays)

Agenda template:
```
00:00 - 05:00  Sprint health: velocity, blockers, burn-down check
05:00 - 10:00  Dependency status review (from dependencies.json)
10:00 - 20:00  Technical discussion (1 topic per week, scheduled in advance)
20:00 - 28:00  Cross-team updates (what other teams shipped that affects us)
28:00 - 30:00  Action items captured, Slack summary posted
```

Meeting notes posted to #team-eng within 30 minutes of meeting end.

## Monthly Engineering All-Hands (60 minutes, last Thursday of month)

Agenda:
```
00:00 - 10:00  OKR progress check (EM presents)
10:00 - 20:00  Engineering achievement spotlight (engineer presents)
20:00 - 35:00  Technical deep-dive (rotating presenter, any topic)
35:00 - 45:00  Leadership update + company context (Director)
45:00 - 55:00  Q&A (anonymous questions allowed via Slido/Mentimeter)
55:00 - 60:00  Action items
```

Recording mandatory. Async watchers get 48 hours to submit questions.

## Weekly Engineering Update to Leadership (written, 1 page max)

Published every Friday by EM to leadership Slack channel.
Template:
```markdown
## Engineering Update — Week of {date}

**Status**: 🟢 On track / 🟡 At risk / 🔴 Off track

### Shipped This Week
- [item 1]
- [item 2]

### Next Week Plan
- [item 1]
- [item 2]

### Risks & Blockers
- [risk 1 + mitigation]

### Metrics Snapshot
- Deploy frequency: {N}/week
- Incident count: {N}
- Open P1 bugs: {N}
```

## Decision Communication Protocol

When a decision is made, communicate it within 24 hours to all affected parties:
```
DECISION: [What was decided]
MADE BY: [Who]
DATE: [When]
RATIONALE: [Why — 2-3 sentences]
WHAT CHANGES: [What people need to do differently]
QUESTIONS TO: [Contact]
```

## Output Schema: .devos/comms-cadence.json

```json
{
  "updated": "2026-04-12",
  "cadence": {
    "daily_standup": { "format": "async+sync", "duration_min": 15, "time": "09:30" },
    "weekly_sync": { "day": "Monday", "duration_min": 30, "time": "10:00" },
    "monthly_allhands": { "day": "last_thursday", "duration_min": 60 },
    "eng_update": { "day": "Friday", "format": "written", "channel": "#eng-updates" }
  },
  "no_meeting_blocks": ["Tuesday 08:00-12:00", "Thursday 08:00-12:00"],
  "channels": {
    "team": "#team-eng",
    "incidents": "#incidents",
    "updates": "#eng-updates"
  }
}
```

## Claude Kurallari

- Standup suresi 15 dakikayi asiyorsa uyar; tartismayi async'e tasimak icin ayri kanal ac.
- Haftalik engineering update'i EM olusturmamissa Cuma ogleden sonra otomatik hatirlatma gonder.
- Decision log bos birakilmis kararlar icin 24 saat sonra takip mesaji gonder.
- Acil olmayan konularda `@here` kullanimi tespit edilirse protokol ihlali olarak kaydet.
- `comms-cadence.json` degisikliklerinde takim working agreements ile cakisma kontrol et.
