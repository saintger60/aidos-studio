---
id: budget-protocol
title: Budget Protocol
triggers: [budget, budgeting, forecast, finance planning, opex, capex]
domains: [finance]
taskTypes: [docs]
weight: 3
---

# Budget Protocol

## Department Allocation Framework

### Early Stage (Pre-Series A, < $2M ARR)

```
Total Annual Budget: $1,000,000 (example)

Engineering & Product:   60%  → $600,000
Sales:                   15%  → $150,000
Marketing:               10%  → $100,000
Operations (HR, IT):     10%  → $100,000
G&A (Legal, Finance):    5%   → $50,000
```

### Growth Stage (Series A, $2M-$10M ARR)

```
Total Annual Budget: $5,000,000 (example)

Engineering & Product:   45%  → $2,250,000
Sales:                   25%  → $1,250,000
Marketing:               15%  → $750,000
Operations:              10%  → $500,000
G&A:                      5%  → $250,000
```

**Rule of thumb:** If you're burning more than 50% on eng at Series A+, sales may be underfunded.

---

## Budget Planning Cadence

| Activity | Timing | Owner | Output |
|----------|--------|-------|--------|
| Annual budget planning | October (for Jan-Dec) | CEO + Dept Heads | Approved annual budget |
| Q1 actuals + reforecast | April | Finance | Q2-Q4 revised plan |
| Q2 actuals + reforecast | July | Finance | H2 revised plan |
| Q3 actuals + reforecast | October | Finance | Q4 revised plan + next year planning |
| Monthly review | 10th of each month | Finance + CEO | Budget vs actual report |
| Weekly check | Monday | Dept Heads | Spending against weekly pace |

---

## Budget Planning Template (Annual)

```yaml
# budget-plan-2026.yaml
year: 2026
total_budget_usd: 1000000
headcount_budget: 600000      # salaries + benefits + equity cost
non_headcount_budget: 400000

departments:
  engineering:
    headcount:
      engineers: 5
      avg_salary_usd: 72000
      benefits_pct: 0.15
      total: 414000
    tools_and_infra:
      aws: 48000
      dev_tools: 12000
      total: 60000
    dept_total: 474000

  sales:
    headcount:
      aes: 2
      ote_usd: 90000
      total: 180000
    tools:
      crm: 6000
      prospecting: 3600
      total: 9600
    dept_total: 189600

  marketing:
    headcount:
      marketers: 1
      salary: 72000
    paid_media: 36000
    content_tools: 6000
    events: 12000
    dept_total: 126000
```

---

## Tracking Spend vs Plan

### Weekly Pace Check
```
Weekly spend budget = Annual dept budget / 52

Engineering weekly target: $474,000 / 52 = $9,115/week
If week 12 actual = $125,000 total spent, expected = 12 × $9,115 = $109,384
Variance: $125,000 - $109,384 = $15,616 over (14.3%)
Action: Investigate before it compounds
```

### Monthly Budget vs Actual Report Format

```markdown
# Budget vs Actual — [Month Year]

| Department | Budget | Actual | Variance | Variance % | Status |
|------------|--------|--------|---------|-----------|--------|
| Engineering | $39,500 | $41,200 | +$1,700 | +4.3% | OK |
| Sales | $15,800 | $14,100 | -$1,700 | -10.8% | Under |
| Marketing | $10,500 | $16,200 | +$5,700 | +54.3% | REVIEW |
| Operations | $8,300 | $8,100 | -$200 | -2.4% | OK |
| G&A | $4,200 | $4,900 | +$700 | +16.7% | Watch |
| **TOTAL** | **$78,300** | **$84,500** | **+$6,200** | **+7.9%** | **REVIEW** |

### Variance Notes
Marketing +54%: Sponsorship invoice accelerated from next month. One-time.
G&A +16%: Legal fees for contract review (Series A prep). Expected.
```

**Thresholds:**
- < 10% variance: OK, no action
- 10-20%: Watch, note explanation
- > 20%: Escalate to CEO, reforecast required

---

## Mid-Quarter Reforecast

**Trigger any of:**
- Actual burn rate deviates > 20% from plan for 2 consecutive months
- Major unplanned expense (acquisition, legal, key hire)
- Revenue significantly above or below plan (±25%)
- Fundraise closes (new capital changes all assumptions)

**Reforecast process:**
1. Pull actuals to date
2. Re-project remaining quarters with updated assumptions
3. Present to CEO: revised runway, revised year-end cash
4. Approve or reject budget reallocations
5. Communicate changes to department heads

---

## Cloud Cost Attribution

### Tagging Strategy (AWS/GCP/Azure)
Every resource must have these tags:

```yaml
required_tags:
  Environment: "production | staging | development"
  Department: "engineering | sales | marketing | operations"
  Service: "[product/service name]"
  Owner: "[team or engineer email]"
  CostCenter: "[CC-001 etc]"
```

### Monthly Cloud Cost Report
```
Total AWS spend this month: $12,400

By environment:
  production:   $9,800  (79%)
  staging:      $1,800  (15%)
  development:  $800    (6%)

By service:
  API servers:     $4,200
  Database (RDS):  $3,100
  Storage (S3):    $1,800
  Analytics:       $1,600
  CDN/Other:       $1,700

Untagged resources: $450 ← MUST resolve within 48h
```

**Alert:** Set billing alerts at 80% and 100% of monthly cloud budget.

---

## Finance Tools Stack

| Category | Tool | Cost | When to Use |
|---------|------|------|------------|
| **Banking (US)** | Mercury | Free | US entity, best for startups |
| **Banking (Turkey)** | Garanti BBVA / QNB | Standard | Turkish entity |
| **Corporate card** | Ramp (US) or Paycademy (TR) | Free | Expense management |
| **Budgeting** | Brex + Brex Empower | Free-$12/user | Spend controls per dept |
| **Accounting** | Xero | $15-$70/mo | General ledger |
| **Payroll (Turkey)** | Bordro365 | ~500TL/emp | SGK entegrasyonu |
| **FP&A** | Causal / Mosaic | $200+/mo | Series A+ |
| **Runway modeling** | Google Sheets | Free | Pre-Series A |

---

## When to Add First Finance Hire

| Stage | Hire | Why |
|-------|------|-----|
| < $500K ARR | Outsourced bookkeeper + mali müşavir | Not worth full-time |
| $500K-$1M ARR | Part-time / fractional CFO (10-20h/mo) | Investor reporting, fundraise prep |
| $1M-$3M ARR | Full-time controller or senior accountant | Month-end close, AR/AP |
| $3M-$7M ARR | VP Finance | FP&A, board reporting, department budgets |
| $7M+ ARR | Full CFO | Capital allocation, M&A, board |

**First finance hire mistake:** Hiring a full CFO too early (pre-$3M ARR). They get bored and leave. Hire a controller first.

---

## Output Schema

`.devos/budget.json`:
```json
{
  "schema_version": "1.0",
  "fiscal_year": 2026,
  "total_annual_budget_usd": 1000000,
  "base_currency": "TRY",
  "reporting_currency": "USD",
  "department_allocation": {
    "engineering": 0.60,
    "sales": 0.15,
    "marketing": 0.10,
    "operations": 0.10,
    "g_and_a": 0.05
  },
  "variance_thresholds": {
    "ok": 0.10,
    "watch": 0.20,
    "escalate": 0.20
  },
  "reforecast_cadence": "quarterly",
  "banking_tool": "Mercury",
  "expense_tool": "Ramp",
  "accounting_tool": "Xero",
  "cloud_tagging_required": true,
  "monthly_close_day": 10
}
```

---

## Claude Kurallari

- Budget vs actual raporu ayın 10'undan önce hazır olmalı, delay kabul edilemez
- Untagged cloud resources 48 saat içinde tag'lenmeli veya silinmeli
- Departman bütçesi aşımı >20% olduğunda CEO hemen bilgilendirilmeli
- Reforecast yapılmadan yeni headcount onayı verilmemeli
- Tüm harcamalar $5K üzeri ise iki kişi onaylamalı (four-eyes principle)
- Runway hiçbir zaman 12 ayın altına düşmemeli; 9 ayda alarm, 6 ayda fundraise emergency
