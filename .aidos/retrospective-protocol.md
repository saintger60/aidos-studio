---
id: retrospective-protocol
title: Retrospective Protocol
triggers: [retrospective, retro, postmortem, sprint retro, continuous improvement]
domains: [process]
taskTypes: [docs]
weight: 4
---

# Retrospective Protocol

Blameless, structured sprint retrospectives that generate real improvement,
not just venting.

## Core Principle: Blameless Culture

> "We assume everyone acted with good intent given what they knew at the time.
> We fix systems and processes. We do not blame individuals."

This statement is read aloud at the start of every retrospective.

Facilitator responsibility: redirect any blame toward systemic causes.

## Formats

### Format A: Start / Stop / Continue (default)

Best for: regular sprints, teams that know each other well

| Category  | Prompt                                      |
|-----------|---------------------------------------------|
| Start     | What should we begin doing we aren't now?   |
| Stop      | What's costing us more than it's giving us? |
| Continue  | What's working that we must protect?        |

### Format B: 4Ls Framework

Best for: post-launch, major milestone retrospectives

| L          | Prompt                              |
|------------|-------------------------------------|
| Liked      | What went well?                     |
| Learned    | What did we discover?               |
| Lacked     | What was missing or insufficient?   |
| Longed For | What do we wish we had?             |

### Format C: Mad / Sad / Glad

Best for: difficult sprints, team health check-ins, high-friction periods

| Category | Prompt                              |
|----------|-------------------------------------|
| Mad      | What frustrated you this sprint?    |
| Sad      | What disappointed you?              |
| Glad     | What made you proud or energized?   |

## Retro Structure (60 minutes)

```
00:00 - 05:00  Safety statement + format intro (facilitator)
05:00 - 20:00  Silent brainstorm (individuals write independently)
20:00 - 35:00  Share + discuss (no debating yet, just clarifying)
35:00 - 50:00  Dot-vote on top items; root-cause 2-3 highest items
50:00 - 60:00  Action items: 3 max, each with owner + due date
```

## Action Item Rules

- Maximum 3 action items per retro (more = none get done)
- Each item has exactly one owner (not "the team")
- Each item has a due date (not "next sprint" — a specific date)
- Format: `[ACTION] {what} — Owner: @{who} — Due: {YYYY-MM-DD}`

Example:
```
[ACTION] Add automated DB backup verification to CI — Owner: @bob — Due: 2026-04-25
[ACTION] Update on-call runbook for payment timeout — Owner: @alice — Due: 2026-04-19
[ACTION] Schedule 30min cross-team sync with Data Eng — Owner: EM — Due: 2026-04-16
```

## Next Sprint: Action Item Review (first 5 minutes of next retro)

Open every retro by reviewing previous action items:
```
Previous action items (Sprint {N-1}):
  ✓ DB backup verification: DONE
  ✗ Payment timeout runbook: NOT DONE — move to this sprint?
  ✓ Cross-team sync: DONE
```

Action item completion rate is a team health metric. Target: ≥ 80%.

## Retro Health Metrics

Track over time:
- Action item completion rate (target: ≥ 80%)
- Participation rate (target: all engineers present)
- Psych safety score (quarterly anonymous survey, 1-5, target: ≥ 4)
- "Getting better" self-assessment (scale 1-5 each retro)

## Learning Log Schema

Capture durable learnings (not just action items) in the learning log:

```json
// .devos/learning-log.json
{
  "entries": [
    {
      "date": "2026-04-12",
      "sprint": "SP-014",
      "category": "process",
      "learning": "Feature flags not cleaned up → CI confusion. Need a cleanup step in Definition of Done.",
      "action_taken": "Added flag cleanup to DoD checklist",
      "tags": ["feature-flags", "ci", "process"]
    }
  ]
}
```

## Output Files

```
.devos/retros/SP-014.md    ← individual sprint retro
.devos/learning-log.json   ← cumulative learnings
```

Sprint retro file template:
```markdown
# Retro — Sprint SP-014
Date: 2026-04-12
Facilitator: @alice
Format: Start/Stop/Continue
Attendance: 6/6

## Start
- [Add items here]

## Stop
- [Add items here]

## Continue
- [Add items here]

## Action Items
[ACTION] ... — Owner: @X — Due: YYYY-MM-DD

## Previous Sprint Action Items
- [list + status]

## Team Health Score
Getting better: 4/5 | Psych safety: 4/5
```

## Claude Kurallari

- Retro dosyasi olusturmadan once onceki sprint'in action item tamamlanma oranini hesapla ve goster.
- Action item sayisi 3'u asmaya calisirsa kullanicidan once 3'e indirmesini iste.
- Action item'da `owner` veya `due` bos birakilirsa kaydetme, doldurmasini iste.
- Her quarter sonunda `learning-log.json`'dan kategori bazinda pattern analizi yap.
- Retro dosyasi yazilirken "blame" veya belirli bir kisiyi suclayan ifadeler iceriyorsa uyar ve yeniden ifade etmesini iste.
