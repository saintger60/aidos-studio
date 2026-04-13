---
id: experiment-registry-protocol
title: Experiment Registry Protocol
triggers: [experiment registry, feature flag, experiment tracking, experimentation platform]
domains: [experiments, data]
taskTypes: [feature, infra-setup]
weight: 5
---

# Experiment Registry Protocol

Persistent, structured log of every A/B test and experiment run by the team.
Institutional memory for what was tried, what worked, and what didn't.

## Why Track Experiments

- Prevents running the same failed experiment twice
- Builds meta-knowledge: which hypotheses are reliably wrong
- Provides evidence base for product decisions
- Enables cumulative learning across team members

## Experiment Naming Convention

Format: `EXP-{NNN}-{slug}`

Examples:
- `EXP-001-checkout-cta-color`
- `EXP-014-onboarding-step-reduction`
- `EXP-031-notification-frequency`

Numbers are sequential and never reused. Slug describes the change tested.

## Experiment Schema: .devos/experiments/EXP-{NNN}.md

```markdown
# EXP-001: Checkout CTA Color

**Status**: [planned | running | paused | concluded]
**Created**: 2026-04-12
**Owner**: @alice

## Hypothesis

We believe that changing the CTA from grey to blue will increase
checkout completion rate because blue signals action more strongly.

## Variants

| Variant   | Description           | Traffic % |
|-----------|-----------------------|-----------|
| Control   | Grey CTA button       | 50%       |
| Treatment | Blue CTA button       | 50%       |

## Primary Metric

checkout_completion_rate (currently 34.2%)

## Secondary Metrics

- add_to_cart_rate
- revenue_per_session

## Sample Size & Duration

Required sample: 4,800 sessions per variant (power: 80%, MDE: 2%)
Duration: 14 days minimum (to capture weekly patterns)
Start date: 2026-04-15
End date:   2026-04-29

## Feature Flag

Flag name: `checkout_blue_cta`
System: LaunchDarkly / Unleash / custom
Rollout: 100% of new sessions (50/50 split within flag)

## Results

| Metric                   | Control | Treatment | Lift  | p-value | Significant? |
|--------------------------|---------|-----------|-------|---------|--------------|
| checkout_completion_rate | 34.2%   | 36.8%     | +7.6% | 0.021   | YES          |
| add_to_cart_rate         | 48.1%   | 48.4%     | +0.6% | 0.71    | no           |

## Decision

**SHIP**: Treatment wins. Roll out to 100%.
Feature flag: removed 2026-05-03. Default is now blue CTA.

## Learnings

- Blue CTA outperforms grey in checkout context
- Add-to-cart not affected — effect is specific to purchase intent moment
- 14-day window was sufficient; no novelty decay detected

## Tags

`checkout` `cta` `conversion` `color`
```

## Quarterly Experiment Review

Last week of each quarter, review all experiments from the quarter:

Agenda (45 minutes):
1. **Experiment count**: How many ran, how many concluded
2. **Ship rate**: % that shipped (target: ≥ 40%)
3. **Null result analysis**: What categories consistently show no effect?
4. **Winner patterns**: What types of changes reliably move metrics?
5. **Quality review**: Were sample sizes adequate? Were experiments clean?

## Meta-Analysis: Failure Pattern Tracking

After 10+ experiments, analyze:
```
By category:
  UI color changes:    3 wins / 8 tests = 37% win rate
  Copy changes:        1 win  / 6 tests = 17% win rate
  Onboarding flow:     5 wins / 7 tests = 71% win rate ← prioritize this

Hypothesis quality score:
  Experiments with explicit "because" clause: 68% win rate
  Experiments without "because": 23% win rate
  → Always require hypothesis to include causation rationale
```

## Link to Feature Flags

Every experiment must reference a feature flag:
- Flag name in experiment file
- Flag must be cleaned up within 2 weeks of decision (ship or kill)
- Stale flags (>30 days post-conclusion) are tech debt

Claude tracks flag cleanup as part of weekly dependency check.

## Output: .devos/experiments/ directory

```
.devos/experiments/
├── EXP-001-checkout-cta-color.md
├── EXP-002-onboarding-email-subject.md
├── registry.json          ← index of all experiments
└── meta-analysis.md       ← quarterly meta-analysis output
```

```json
// registry.json
{
  "updated": "2026-04-12",
  "total": 14,
  "running": 2,
  "concluded": 12,
  "shipped": 5,
  "experiments": [
    {
      "id": "EXP-001",
      "slug": "checkout-cta-color",
      "status": "concluded",
      "decision": "ship",
      "owner": "alice",
      "concluded_date": "2026-05-03",
      "tags": ["checkout", "cta", "conversion"]
    }
  ]
}
```

## Claude Kurallari

- Yeni deney baslatilirken once `registry.json`'u oku — ayni hipotez daha once test edilmis mi kontrol et.
- `hypothesis` alani "because" icermeyen deneyleri kabul etme, kullaniciya revize ettir.
- Sample size hesabi yapilmadan `status: running` set etme.
- Deney sonuclandi mi: feature flag cleanup tarihini 14 gun ileriye set et ve takibe al.
- 30+ gun suredir kapanmamis feature flag'leri weekly raporda uyari olarak goster.
- Her quarter sonunda `meta-analysis.md`'yi otomatik guncelle.
