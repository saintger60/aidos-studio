---
id: hiring-protocol
title: Hiring Protocol
triggers: [hiring, interview, recruiting, technical interview, hiring process]
domains: [process]
taskTypes: [docs]
weight: 3
---

# Hiring Protocol

Derive hiring needs from roadmap, run a structured process, and map headcount
to delivery outcomes.

## Headcount → Roadmap Mapping

Before opening any role, answer:
1. Which roadmap items are blocked by missing capacity?
2. What skills are absent from the current team?
3. What is the expected delivery unlock if we hire this role?

Template:
```
Role: Senior Backend Engineer
Needed for: Q3 roadmap — payments service rewrite (TR-018, RM-024)
Without hire: Q3 delivery 60 days late; OKR O3-KR2 at risk
With hire by: 2026-07-01 (8-week ramp expected)
Headcount approval required from: Director + Finance
```

## Role Profile Template

```json
{
  "role_id": "HIRE-2026-003",
  "title": "Senior Backend Engineer",
  "team": "Platform",
  "level": "L4",
  "reports_to": "Engineering Manager",
  "roadmap_refs": ["TR-018", "RM-024"],
  "okr_refs": ["O3-KR2"],
  "target_start_date": "2026-07-01",
  "tech_stack_required": ["Go", "PostgreSQL", "Kafka"],
  "tech_stack_preferred": ["Kubernetes", "OpenTelemetry"],
  "key_responsibilities": [
    "Own payments service design and delivery",
    "Drive technical design docs (RFCs/ADRs)",
    "Mentor L2/L3 engineers"
  ],
  "success_at_6_months": "Payments service live in production; ramp complete",
  "compensation_band": { "base_min": 140000, "base_max": 175000, "equity": "0.05%-0.10%" }
}
```

## Interview Process

| Round | Format          | Duration | Assessors           | Criteria                         |
|-------|-----------------|----------|---------------------|----------------------------------|
| 1     | Recruiter screen| 30 min   | Recruiter           | Motivation, basics, availability |
| 2     | Technical phone | 60 min   | Tech Lead           | System design, coding            |
| 3     | Take-home / pair| 90 min   | 2 Senior Eng        | Code quality, problem solving    |
| 4     | System design   | 60 min   | Tech Lead + EM      | Architecture, trade-offs         |
| 5     | Values + growth | 45 min   | EM                  | Culture, growth mindset, collab  |
| 6     | Director chat   | 30 min   | Director            | Career goals, team fit           |

Max 7 days elapsed from Round 1 to offer. Candidate experience matters.

## Structured Evaluation Rubric

Rate each dimension 1-4 (1=No signal, 2=Weak, 3=Strong, 4=Exceptional):

```
Technical:
  [ ] Coding fundamentals (1-4)
  [ ] System design breadth (1-4)
  [ ] Debugging approach (1-4)
  [ ] Security/reliability awareness (1-4)

Collaboration:
  [ ] Communication clarity (1-4)
  [ ] Feedback receptiveness (1-4)
  [ ] Cross-team empathy (1-4)

Growth:
  [ ] Learning velocity signals (1-4)
  [ ] Ownership examples (1-4)
  [ ] Ambiguity tolerance (1-4)
```

Hire threshold: Average ≥ 3.0 with no dimension below 2.
Any single dimension at 1 = automatic no-hire.

## Debrief Protocol

After each round:
1. Interviewer submits scorecard within 4 hours (memory decay)
2. No discussion between interviewers until scorecards are in (avoid anchoring)
3. 30-minute debrief with all interviewers to align
4. EM makes final hire/no-hire call

## Ramp Expectations

| Week    | Expectation                                              |
|---------|----------------------------------------------------------|
| 1       | Setup, onboarding docs, meet everyone                   |
| 2-3     | First PR merged; shadow on-call                         |
| 4-6     | Owns first small feature end-to-end                     |
| 7-8     | Regular sprint contribution; first 1:1 growth check     |
| Week 12 | Fully ramped; owns roadmap items independently          |

## Output: .devos/hiring/role-profiles.json

```json
{
  "updated": "2026-04-12",
  "open_roles": [
    {
      "role_id": "HIRE-2026-003",
      "title": "Senior Backend Engineer",
      "status": "interviewing",
      "pipeline_stage": "round_3",
      "target_start": "2026-07-01",
      "roadmap_refs": ["TR-018", "RM-024"],
      "headcount_approved": true
    }
  ],
  "closed_roles": []
}
```

## Claude Kurallari

- Yeni rol acilmadan once `technical-roadmap.json` ve `okrs.json`'dan hangi item'in blocked oldugunu belirle.
- `headcount_approved: false` olan roller icin interview sureci baslatma.
- Scorecard 4 saatten gec gonderilmis interviewer'lara otomatik hatirlatma gonder.
- Offer letter uretirken compensation_band disina cikma — disina cikacaksa Director onayini iste.
- Ramp takvimini `plan.json`'daki sprint kapasitesine yansit (yeni engineer ilk 6 haftada 50% kapasiteyle hesaplanir).
