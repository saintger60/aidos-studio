---
id: team-handbook-protocol
title: Team Handbook Protocol
triggers: [team handbook, handbook, playbook, team docs, onboarding docs]
domains: [process, documentation]
taskTypes: [docs]
weight: 3
---

# Team Handbook Protocol

Generates and maintains ENGINEERING_HANDBOOK.md — the single source of truth
for how this engineering team operates.

## When to Generate / Update

- New team member joins → generate fresh copy
- Working agreement changes → update relevant section
- Quarterly planning → review + refresh
- Post-incident that reveals process gap → update immediately

## Handbook Sections

### 1. Team Values

Template:
```
## Our Values

**Ship with confidence** — We test before we merge. No exceptions.
**Own your work** — If you built it, you monitor it.
**Default to async** — Respect deep work time; not everything needs a meeting.
**Disagree and commit** — Debate hard before the decision; align fully after.
**Blameless culture** — Systems fail, people learn. We fix processes, not people.
```

### 2. Working Agreements

```
## Working Agreements

Core hours: 10:00–15:00 local time (sync window)
Async-first: Default to written communication; meetings as last resort
Response SLA:
  - Slack DM: 4 hours within core hours
  - PR review: 1 business day
  - Incident page: 15 minutes
No-meeting blocks: Tuesday/Thursday mornings (deep work)
```

### 3. Decision-Making Norms

Decision types and who decides:

| Type                     | Authority       | Process              |
|--------------------------|-----------------|----------------------|
| Technical implementation | Owning engineer | RFC if affects >1    |
| Architecture change      | Tech Lead       | ADR required         |
| Team process change      | EM              | Team vote            |
| Product direction        | PM              | Stakeholder sign-off |
| Hire/fire                | EM + Director   | Structured process   |

**Disagree and Commit**: Once a decision is made and documented, the team
executes it fully. Disagreements go into the ADR, not into passive resistance.

### 4. Escalation Culture

```
Step 1: Try to resolve yourself (30 min rule)
Step 2: Ask in team channel (tag relevant person)
Step 3: Escalate to EM if unresolved in 4 hours
Step 4: EM escalates cross-team if needed within 1 day

Escalation is healthy. Sitting on blockers is not.
```

### 5. Communication Channel Usage

| Channel       | Use for                                        | Not for               |
|---------------|------------------------------------------------|-----------------------|
| #team-eng     | Team announcements, decisions, blockers        | Random chat           |
| #incidents    | Active incidents only                          | Post-mortems          |
| #deploys      | Deployment notifications (automated)          | Manual updates        |
| Jira/Linear   | All work items, bugs, features                 | Real-time discussion  |
| Email         | External comms, formal decisions, legal        | Engineering work      |
| Direct DM     | Sensitive/personal topics                      | Work decisions        |

### 6. Psychological Safety Statement

```
This team is a safe space to:
- Say "I don't know" or "I made a mistake"
- Challenge any technical or process decision (through proper channels)
- Ask for help without judgment
- Disagree openly before decisions are finalized

We measure team health through anonymous retro feedback quarterly.
Any team member can flag safety concerns to EM or skip-level directly.
```

### 7. Decision Authority Matrix

```json
{
  "hire": { "decider": "EM", "consulted": ["Tech Lead", "Director"] },
  "architecture": { "decider": "Tech Lead", "consulted": ["Team"], "record": "ADR" },
  "incident_response": { "decider": "On-call engineer", "escalate_to": "EM" },
  "sprint_scope": { "decider": "PM + EM", "consulted": ["Engineers"] },
  "tech_debt_budget": { "decider": "EM", "consulted": ["Tech Lead"] }
}
```

## Output: ENGINEERING_HANDBOOK.md

Claude generates this file at project root when triggered:

```
ENGINEERING_HANDBOOK.md
├── Team Values
├── Working Agreements
├── Decision-Making Norms
├── Escalation Culture
├── Communication Channels
├── Decision Authority Matrix
├── Psychological Safety Statement
└── Last Updated: {date} by Claude
```

## Handbook Health Checks

Monthly, Claude verifies:
- [ ] Core hours still match team timezone distribution
- [ ] Response SLAs are being met (from metrics)
- [ ] Decision authority matrix reflects actual org chart
- [ ] No orphaned working agreements (processes nobody follows)

## Claude Kurallari

- Handbook'u guncellerken mevcut `ENGINEERING_HANDBOOK.md`'yi once oku, sifirdan yazma.
- Degisiklikleri diff olarak goster, onayland iktan sonra dosyaya yaz.
- "Blameless culture" bolumunu asla kaldir — bu madde korunan icerik.
- Decision authority matrix'teki roller `plan.json`'daki team roster'la eslesmeli.
- Yeni working agreement eklenirken ekipten en az 1 onayi belgele (retro notu veya Slack screenshot ref).
