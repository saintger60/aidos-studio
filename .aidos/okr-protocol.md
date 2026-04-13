---
id: okr-protocol
title: OKR Protocol
triggers: [okr, objectives key results, kpi, goal setting, measurable outcomes]
domains: [process]
taskTypes: [docs]
weight: 4
---

# OKR Protocol

Quarterly Objectives + Key Results framework for engineering teams.

## Definitions

**Objective**: Qualitative, inspirational statement of what to achieve.
- Must fit in one sentence
- Must be time-bound (quarter)
- Must be ambitious but achievable (70% completion = success)

**Key Result**: Measurable outcome that signals progress toward the objective.
- Format: `Metric moves from {baseline} to {target} by {date}`
- Max 3-5 KRs per Objective
- No tasks — KRs measure outcomes, not activities

## OKR Hierarchy (Cascading)

```
Company OKRs  →  Team OKRs  →  Sprint Goals
     ↓                ↓               ↓
 Strategic          Tactical       Execution
 (CEO/Board)       (EM/PM)        (Engineer)
```

Every team OKR must link to at least one company-level objective.
Every sprint goal must link to at least one team OKR.

## Quarterly Cadence

| Week        | Activity                                      |
|-------------|-----------------------------------------------|
| Q-4 weeks   | Draft OKRs, gather input from team            |
| Q-2 weeks   | Finalize OKRs, load into okrs.json            |
| Q Week 1    | Kick-off, align every engineer to OKRs        |
| Q Week 6    | Mid-quarter check-in (score + adjust)         |
| Q Week 12   | Final scoring, retrospective, lessons         |
| Q+1 Week 1  | New OKRs live                                 |

## Writing Good Key Results

```
BAD:  "Improve performance"
GOOD: "p95 API latency drops from 420ms to 150ms by 2026-06-30"

BAD:  "Launch feature X"
GOOD: "Feature X reaches 10% rollout with NPS ≥ 40 by 2026-06-15"
```

Checklist for each KR:
- [ ] Has a numeric baseline
- [ ] Has a numeric target
- [ ] Has a deadline
- [ ] Owned by exactly one person
- [ ] Measurable without subjective judgment

## OKR Scoring (0.0 – 1.0)

| Score | Meaning                                    |
|-------|--------------------------------------------|
| 0.0   | No progress                                |
| 0.3   | Started but severely short of target       |
| 0.7   | Strong progress; missed target slightly    |
| 1.0   | Target hit or exceeded                     |

Score 0.7 is the expected bar. Score 1.0 consistently → targets are too easy.

## Mid-Quarter Check-In Format (Week 6)

```
OKR: [Objective title]
KR1: [Description]
  Current: [value]  Target: [value]  Score: [0.0-1.0]
  Confidence: 🟢 On track / 🟡 At risk / 🔴 Off track
  Blockers: [list]
  Adjustment: [none | revised target | deprioritized]
```

## Output Schema: .devos/okrs.json

```json
{
  "quarter": "2026-Q2",
  "updated": "2026-04-12",
  "objectives": [
    {
      "id": "O1",
      "title": "Deliver a resilient, observable platform",
      "owner": "alice",
      "company_okr_ref": "CO-2",
      "key_results": [
        {
          "id": "O1-KR1",
          "description": "p95 API latency from 420ms to 150ms",
          "baseline": 420,
          "target": 150,
          "unit": "ms",
          "deadline": "2026-06-30",
          "owner": "bob",
          "mid_score": null,
          "final_score": null,
          "status": "on_track"
        }
      ]
    }
  ]
}
```

## Integration with plan.json

In `.devos/plan.json`, each sprint goal references its OKR KR:

```json
{
  "sprint_goals": [
    { "goal": "Ship DB connection pooling", "okr_ref": "O1-KR1" }
  ]
}
```

Claude reads `okrs.json` + `plan.json` before generating sprint plans to ensure
work aligns to quarterly targets.

## Quarterly Review Format

1. Score all KRs (0.0-1.0)
2. Calculate Objective score: average of KR scores
3. Celebrate what score 0.7+ teams accomplished
4. Root-cause any score < 0.3
5. Extract 3 lessons → feed into next quarter's planning
6. Archive to `.devos/quarters/{YYYY-QN}.json`

## Claude Kurallari

- `okrs.json` dosyasini okumadan sprint plani olusturma.
- Her sprint goal'u bir OKR KR'a bagla; baglantisiz goal'a izin verme.
- Mid-quarter check-in'de score < 0.3 olan KR'lari otomatik "at_risk" olarak isaretleyin ve EM'e bildir.
- Yeni OKR yazilirken baseline deger bos birakilamaz — olcum yoksa OKR kabul etme.
- `plan.json` guncellenmeden once `okrs.json`'un mevcut quarter'a ait oldugunu dogrula.
