---
id: quarterly-planning-protocol
title: Quarterly Planning Protocol
triggers: [quarterly planning, okr, roadmap, planning cycle, q1 q2 q3 q4, quarter]
domains: [process]
taskTypes: [docs, discovery]
weight: 4
---

# Quarterly Planning Protocol

Structured ritual for kicking off each quarter with clarity on goals,
capacity, and dependencies.

## Planning Timeline

| Timing        | Activity                                          | Owner     |
|---------------|---------------------------------------------------|-----------|
| Q-3 weeks     | Last quarter review + data gathering              | EM        |
| Q-2 weeks     | Capacity planning, tech debt budget negotiation   | EM + TL   |
| Q-2 weeks     | Draft OKRs from company objectives                | PM + EM   |
| Q-1 week      | Dependency surfacing with other teams             | EM        |
| Q-1 week      | Roadmap refresh, prioritization                   | PM + EM   |
| Q Week 1      | Kick-off meeting with full team                   | EM        |
| Q Week 1      | Load new quarter JSON                             | Claude    |

## Last Quarter Review (60-minute session)

Agenda:
1. **Metrics review** (15 min): OKR scores, DORA metrics, incident count
2. **Shipped vs planned** (10 min): What landed, what slipped, why
3. **Team health** (10 min): Retro themes, action item completion rate
4. **Lessons to carry forward** (15 min): Top 3 process improvements
5. **What to stop doing** (10 min): Kill one process that isn't adding value

Template output:
```markdown
## Q{N} Review — {date}
Objective scores: O1: 0.8, O2: 0.6, O3: 0.4
Shipped: [list]
Slipped: [list + root cause]
Team health: [Green/Yellow/Red]
Top 3 lessons: [list]
Stop doing: [1 item]
```

## Capacity Planning

Formula:
```
Available capacity = (engineers × sprint_days) - planned_leave - oncall_load - infra_overhead
```

Inputs required:
- Headcount confirmed for quarter
- Planned leave (PTO, conferences, parental) per engineer
- On-call rotation burden (estimate 10% per engineer on rota)
- Infrastructure maintenance overhead (estimate 15% baseline)
- Tech debt budget: minimum 20% of remaining capacity

Example:
```
5 engineers × 60 days = 300 person-days
- 15 days planned leave
- 15 days on-call (5 eng × 10%)
- 45 days infra overhead (15%)
= 225 available person-days
- 45 days tech debt budget (20%)
= 180 days for new features
```

## OKR Setting for New Quarter

1. Receive company OKRs from leadership
2. Draft 2-3 team objectives that ladder up
3. Write 3-5 KRs per objective (with baselines from last quarter metrics)
4. Review with team: sanity check on ambition + feasibility
5. Sign off with PM and Director
6. Load into `.devos/okrs.json`

## Dependency Surfacing

Before finalizing roadmap, identify:
- What does this team need FROM other teams? (platform, data, API)
- What do other teams need FROM this team?
- Which dependencies have hard deadlines?
- Which are on the critical path?

Load into `.devos/dependencies.json` before Q Week 1.

## Tech Debt Budget Allocation

Minimum 20% of capacity is non-negotiable for tech debt. Allocation:
- 40% — reliability/observability improvements
- 30% — security and compliance
- 20% — developer experience (CI/CD, tooling)
- 10% — documentation

## Roadmap Refresh

Product roadmap for the quarter must be:
- [ ] Sequenced (not a flat list)
- [ ] Sized (T-shirt sizing minimum: S/M/L/XL)
- [ ] Prioritized (MoSCoW: Must/Should/Could/Won't)
- [ ] Linked to OKRs
- [ ] Reviewed by engineers for technical feasibility

## Output Schema: .devos/quarters/2026-Q2.json

```json
{
  "quarter": "2026-Q2",
  "start_date": "2026-04-01",
  "end_date": "2026-06-30",
  "last_quarter_review": {
    "okr_avg_score": 0.72,
    "shipped": ["Feature A", "Migration B"],
    "slipped": [{ "item": "Feature C", "reason": "dependency delay" }],
    "lessons": ["Improve dependency tracking", "Earlier alpha testing"],
    "stop_doing": "Weekly status report to Slack (replace with async doc)"
  },
  "capacity": {
    "engineers": 5,
    "total_person_days": 300,
    "deductions": { "leave": 15, "oncall": 15, "infra": 45, "tech_debt": 45 },
    "available_feature_days": 180
  },
  "okr_ids": ["O1", "O2", "O3"],
  "roadmap_items": [
    { "id": "RM-1", "title": "DB migration", "size": "L", "priority": "must", "okr_ref": "O1" }
  ],
  "dependencies": ["DEP-001", "DEP-002"],
  "product_brief_ref": ".devos/product-brief.json"
}
```

## Claude Kurallari

- Her quarter basinda `quarters/{YYYY-QN}.json` dosyasini `plan.json`'dan once olustur.
- `product-brief.json`'u `roadmap_items` ile senkronize et — eski briefingler kalmamali.
- Capacity planlama yapilmadan OKR yazma (nereye sigacagini bilmeden hedef koyma).
- `slipped` alandaki her item icin mutlaka `reason` gir; bos birakamazsin.
- Yeni quarter JSON'u olusturmadan once mevcut `quarters/` klasorunu listele, aynı quarter dosyasi varsa ezme — kullaniciya sor.
