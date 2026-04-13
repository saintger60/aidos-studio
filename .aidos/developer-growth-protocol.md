---
id: developer-growth-protocol
title: Developer Growth Protocol
triggers: [developer growth, career ladder, engineering levels, growth framework, promotion]
domains: [process]
taskTypes: [docs]
weight: 3
---

# Developer Growth Protocol

Engineering levels, structured 1:1s, feedback frameworks, and career
development that engineers can actually use.

## Engineering Levels (IC1–IC5)

| Level | Title                    | Scope                                         | Autonomy                          |
|-------|--------------------------|-----------------------------------------------|-----------------------------------|
| IC1   | Junior Engineer          | Assigned tasks within defined scope           | Requires daily guidance           |
| IC2   | Engineer                 | Feature-level ownership                       | Weekly guidance                   |
| IC3   | Senior Engineer          | System-level ownership, cross-team impact     | Minimal guidance; sets direction  |
| IC4   | Staff Engineer           | Multi-team technical strategy                 | Self-directed; influences roadmap |
| IC5   | Principal Engineer       | Org-wide technical leadership                 | Drives company-level decisions    |

## Level Expectations (IC3 Example)

```
IC3 — Senior Engineer

Delivery:
  - Owns features end-to-end: design → deploy → monitor
  - Proactively identifies risks before they become incidents
  - Delivers to committed sprint goals ≥ 90% of the time

Technical Quality:
  - Code reviews improve others' code meaningfully
  - Writes ADRs for non-trivial decisions
  - Leaves systems better than found (test coverage, observability)

Collaboration:
  - Unblocks teammates without being asked
  - Communicates blockers early (not at deadline)
  - Contributes to technical hiring interviews

Growth:
  - Identifies own gaps; builds a learning plan
  - Mentors IC1/IC2 engineers consistently
```

## 1:1 Meeting Format (30 min, weekly)

Three topics, same order every week:

**Topic 1: Project** (10 min)
- Current sprint: any blockers I should remove?
- Anything about to go wrong that isn't visible yet?
- Anything you need from me or other teams?

**Topic 2: Growth** (10 min)
- Progress on current growth area (from growth plan)
- Anything you want to learn / try / own next quarter?
- Where do you feel underutilized or over-stretched?

**Topic 3: Feedback** (10 min)
- Feedback from me to you (SBI format, see below)
- Feedback from you to me (anonymous option always available)
- Team health check: how are you feeling about the team this week?

1:1 notes are owned by the engineer, not the EM. EM's notes are private.

## SBI Feedback Framework

**Situation** — specific context, not a pattern
**Behavior** — observable action, not interpretation
**Impact** — effect on team, product, or person

Examples:
```
WEAK:  "You're not communicating well."

STRONG: "In the sprint review on Tuesday [Situation], you presented the
         feature without showing any metrics or user feedback [Behavior].
         The stakeholders left without clarity on whether it succeeded,
         which caused a follow-up meeting that took 2 hours [Impact]."

WEAK:  "Great job this week!"

STRONG: "In this morning's incident [Situation], you took ownership
         immediately and kept the team calm with clear status updates
         every 10 minutes [Behavior]. It reduced the time to resolution
         by ~30 minutes and kept leadership informed [Impact]."
```

## Performance Review Cadence

| Frequency   | Format                     | Output                                  |
|-------------|----------------------------|-----------------------------------------|
| Weekly      | 1:1 feedback               | Running notes; no formal doc            |
| Quarterly   | Check-in (30 min)          | Written growth check: on track? adjust? |
| Annual      | Formal review              | Level assessment, comp adjustment       |

Quarterly check-in template:
```
Engineer: [name]  |  Quarter: 2026-Q2  |  Current level: IC3
Growth area: [from last quarter]
Progress: [what happened]
Next quarter focus: [1 specific area]
Level trajectory: [on track | ahead | behind — with reasoning]
Support needed from EM: [specific asks]
```

## Growth Area Identification

Pull growth signals from real work:
- **ADRs**: Does the engineer write them? Do they show good trade-off reasoning?
- **PRs**: Code review quality — are they reviewing others substantively?
- **Incident ownership**: Do they lead post-mortems and fix root causes?
- **Cross-team work**: Do they collaborate effectively beyond the immediate team?
- **Mentoring**: Are they helping IC1/IC2 engineers grow?

## Career Ladder

```
IC1 → IC2: 1-2 years; consistent delivery; growing ownership
IC2 → IC3: 2-3 years; system-level ownership; ADRs; mentors others
IC3 → IC4: 3-5 years; multi-team impact; drives technical strategy
IC4 → IC5: not time-based; organizational need + demonstrated impact
```

## Output Schema: .devos/levels.json

```json
{
  "updated": "2026-04-12",
  "engineers": [
    {
      "id": "alice",
      "name": "Alice Kim",
      "level": "IC3",
      "title": "Senior Engineer",
      "start_date": "2024-03-01",
      "current_growth_area": "System design: distributed systems patterns",
      "growth_evidence_refs": ["ADR-017", "INC-009", "PR-234"],
      "level_trajectory": "on_track",
      "next_review_date": "2026-07-01",
      "notes": "Leading Q2 platform migration; strong ownership signals"
    }
  ]
}
```

## Claude Kurallari

- 1:1 notu yazilirken SBI formati kullanilmamissa `STRONG` format ornegi goster.
- Quarterly check-in hazirlarken `growth_evidence_refs`'teki ADR/PR/incident dosyalarini oku ve somut ornek uret.
- `level_trajectory: behind` olan engineer icin otomatik olarak 60-gunluk gelisim plani olustu.
- `next_review_date` gecmis olan engineer'lari haftabaslangicinda EM'e hatirlatma olarak bildir.
- `levels.json`'daki engineer listesini `plan.json`'daki team roster ile eslestigini dogrula — tutarsizlik varsa uyar.
