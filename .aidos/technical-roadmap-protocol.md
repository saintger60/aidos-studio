---
id: technical-roadmap-protocol
title: Technical Roadmap Protocol
triggers: [roadmap, technical roadmap, milestones, initiative, planning]
domains: [process, engineering]
taskTypes: [docs, discovery]
weight: 5
---

# Technical Roadmap Protocol

A separate, explicitly managed roadmap for infrastructure, platform, and
engineering quality investments — not features, not product scope.

## Why a Separate Technical Roadmap

Product roadmaps optimize for user-visible value. Technical roadmaps optimize
for system health and engineering velocity. Both are necessary. Mixing them
causes technical work to be perpetually deprioritized.

The technical roadmap gets its own planning session, its own capacity budget
(20% rule), and its own quarterly review with leadership.

## Categories of Technical Work

| Category                | Examples                                          |
|-------------------------|---------------------------------------------------|
| Infrastructure migration| Cloud provider migration, monolith → services    |
| Platform upgrades       | Runtime version upgrades, database major versions |
| Performance investments | Caching layer, query optimization, CDN setup      |
| Security hardening      | Dependency audit, secret rotation, pen test fixes |
| Observability           | Distributed tracing, SLO dashboards, alerting     |
| Developer experience    | CI speed, local dev setup, test infrastructure    |
| Compliance              | SOC2, GDPR, data residency requirements           |

## The 20% Rule

Minimum 20% of every sprint's capacity is reserved for technical roadmap work.
This is non-negotiable and cannot be traded for features.

If a sprint has 100 story points: 20 points go to technical work.
If product pressure mounts: negotiate on scope, not the 20% floor.

Exception: if technical work exceeds 20%, it can (and should) go higher.

## Expressing Technical Work in Business Terms

Engineers must articulate technical work in terms leadership understands:

```
WEAK:  "Migrate from v8 to v18 Node.js"
STRONG: "Upgrade runtime to remove 3 critical CVEs and cut cold-start
         latency by 40%, reducing customer-facing error rate by ~0.3%"

WEAK:  "Add distributed tracing"
STRONG: "Reduce MTTR from 45min to <10min — each hour of incident costs
         approximately $15K in SLA penalties"
```

Template for expressing ROI of tech debt:
```
Investment: {X} engineer-weeks
Current cost: {describe pain} → estimated {Y} hours/month of lost productivity
Expected outcome: {specific metric improvement}
Payback period: {investment / monthly_savings}
```

## Technical Roadmap Item Schema

```json
{
  "id": "TR-012",
  "category": "observability",
  "title": "Implement distributed tracing with OpenTelemetry",
  "description": "Instrument all services with OTEL SDK; export to Jaeger",
  "business_case": "Reduce MTTR from 45min to <10min",
  "effort": "M",
  "quarters": ["2026-Q2"],
  "owner": "bob",
  "status": "planned",
  "okr_ref": "O1-KR2",
  "dependencies": [],
  "success_metric": "p95 incident resolution time < 10 minutes",
  "risk_if_deferred": "Each month delayed costs ~3 incidents × 45min MTTR = 2.25 eng-hours wasted"
}
```

## Scheduling Within Sprint Capacity

Sprint capacity allocation template:
```
Sprint 12 Capacity: 100 story points
├── Feature work (80%): 80 points
│   ├── OKR O1-KR1 work: 40 points
│   ├── OKR O2-KR2 work: 30 points
│   └── Bug fixes: 10 points
└── Technical roadmap (20%): 20 points
    ├── TR-012 OTEL instrumentation: 13 points
    └── TR-008 CI pipeline speed: 7 points
```

## Quarterly Technical Roadmap Review

Presentation structure (20 minutes with leadership):

1. **Health scorecard** (5 min): SLOs, incidents, tech debt ratio, CI metrics
2. **Completed this quarter** (5 min): What shipped, what it unlocked
3. **Next quarter plan** (5 min): Priority items, business rationale, ROI
4. **Risks if deferred** (5 min): What gets worse if we cut technical budget

## Output Schema: .devos/technical-roadmap.json

```json
{
  "updated": "2026-04-12",
  "capacity_rule": "20% minimum per sprint",
  "items": [
    {
      "id": "TR-012",
      "category": "observability",
      "title": "OpenTelemetry distributed tracing",
      "effort": "M",
      "quarters": ["2026-Q2"],
      "owner": "bob",
      "status": "planned",
      "okr_ref": "O1-KR2",
      "success_metric": "MTTR < 10 minutes",
      "business_case": "Reduce MTTR from 45min to <10min"
    }
  ],
  "quarterly_summary": {
    "2026-Q2": {
      "planned_items": ["TR-012", "TR-013"],
      "completed_items": [],
      "deferred_items": [],
      "capacity_used_pct": 0
    }
  }
}
```

## Claude Kurallari

- Sprint plani olustururken teknik roadmap'ten en az 1 item'i sprint'e ata (20% kural).
- `business_case` bos olan TR item'larini sprint'e alma — once doldurmasi icin EM'i uyar.
- `risk_if_deferred` alani bos olan item'lari "low priority" olarak isaretleme — bu alan zorunlu.
- Her quarter review oncesinde `technical-roadmap.json`'daki `status: planned` itemlari listele ve sunanla birlikte hazirla.
- Teknik roadmap kalemlerini product roadmap'e karistirma — ayrimi koru.
