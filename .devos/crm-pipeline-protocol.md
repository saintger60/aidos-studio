---
id: crm-pipeline-protocol
title: CRM Pipeline Protocol
triggers: [crm, sales pipeline, hubspot, salesforce, pipedrive, deal, lead, sales process]
domains: [process]
taskTypes: [feature, docs]
weight: 4
---

# CRM Pipeline Protocol

## Lead Qualification Framework

### BANT (Pre-seed to Seed stage)
| Criteria | Disqualify | Qualify |
|----------|-----------|---------|
| Budget | No budget, no timeline | Budget allocated or authority to approve |
| Authority | End user with no influence | Economic buyer or champion with access |
| Need | Vague pain, nice-to-have | Explicit pain, active search for solution |
| Timeline | "Maybe next year" | Active evaluation, 30-90 day decision window |

### MEDDIC (Series A+, deal size > $10K ACV)
- **M**etrics: What KPI improves? By how much?
- **E**conomic Buyer: Who signs the contract?
- **D**ecision Criteria: What does ideal solution look like?
- **D**ecision Process: What steps to close? Legal? Security review?
- **I**dentify Pain: Quantified business impact if unresolved?
- **C**hampion: Who sells internally on your behalf?

---

## CRM Pipeline Stages

```
Lead → MQL → SQL → Demo → Proposal → Negotiation → Closed Won/Lost
```

### Stage Definitions + Entry Criteria

| Stage | Entry Criteria | Exit Criteria | Avg Duration |
|-------|---------------|---------------|-------------|
| **Lead** | Any inbound / outbound contact | Responded to outreach | 0-7 days |
| **MQL** | Fits ICP, showed intent (demo request, pricing page) | Sales accepts | 1-3 days |
| **SQL** | BANT/MEDDIC partially qualified | Demo scheduled | 3-7 days |
| **Demo** | Demo completed | Proposal requested or follow-up call booked | 7-14 days |
| **Proposal** | Proposal sent ($, terms, scope) | Legal/procurement engaged | 7-21 days |
| **Negotiation** | Active redline / pricing back-and-forth | Contract signed or deal dead | 7-30 days |
| **Closed Won** | Contract executed, invoice sent | — | — |
| **Closed Lost** | No decision, competitor, budget freeze | Lost reason recorded | — |

---

## Demo Script Template (30 minutes)

```
[0:00-5:00]  Discovery recap — "Last time you mentioned X problem, still the case?"
[5:00-10:00] Show the "aha moment" first — most impressive feature for their pain
[10:00-20:00] Guided walkthrough matching their workflow
[20:00-25:00] Handle objections (see objection bank below)
[25:00-30:00] Next step — "What would need to be true for you to move forward?"
```

### Objection Bank
- "Too expensive" → Anchor to cost of problem, not product price
- "We built it internally" → "How many eng-hours per month to maintain?"
- "We need to talk to IT/Legal" → "Let's loop them in — I can run a security review session"
- "Not the right time" → "What changes in Q2 that makes this a priority?"

---

## Proposal / Quote Generation

```markdown
## Proposal: [Company Name] x [Your Product]
Date: YYYY-MM-DD
Valid: 30 days

### Package: [Tier Name]
- Seats: N users
- Modules: X, Y, Z
- Onboarding: [Standard/Premium]
- Annual price: $XX,XXX / year
- Monthly equivalent: $X,XXX / month

### Implementation timeline: 4 weeks
### Success metrics: [From discovery]
### References available: Yes
```

---

## Contract Negotiation Workflow

1. Send Standard MSA + Order Form via DocuSign / PandaDoc
2. Prospect redlines → Legal reviews within 48h (use external counsel for >$50K)
3. Approval matrix:
   - < $10K ACV: AE can approve standard terms
   - $10K-$50K ACV: Head of Sales approves
   - > $50K ACV: CEO + Legal sign-off required
4. Never agree to: uncapped liability, IP assignment, exclusivity
5. Always protect: limitation of liability (2x ACV cap), SLA carve-outs, data ownership

---

## Sales Handoff to Onboarding

Handoff doc (fill before first onboarding call):

```yaml
account_name: "Acme Corp"
arr: 24000
contract_start: "2026-05-01"
champion: "Elif Yılmaz, Head of Ops"
economic_buyer: "CTO"
pain_solved: "Manual reporting taking 20h/week"
promised_outcomes:
  - "Reporting time < 2h/week by day 30"
  - "3 dashboards live by day 14"
integration_requirements: ["Slack", "Jira"]
red_flags: "IT approval still pending for SSO"
notes: "CEO wants QBR at 90-day mark"
```

---

## CRM Tool Comparison

| Tool | Best For | Price/mo | Turkey Support |
|------|---------|---------|----------------|
| **HubSpot** | All-in-one, free tier available | $0-$800 | Yes (Turkish UI) |
| **Pipedrive** | Sales-focused, simple pipeline | $15-$99/user | Partial |
| **Attio** | Modern, data-enriched, API-first | $34-$99/user | English only |
| **Notion** | 0-5 person teams, not scalable | $8-$15/user | Yes |

**Recommendation**: HubSpot free → Pipedrive/Attio at 5+ AEs

---

## Sales Metrics Dashboard

| Metric | Formula | Target (Early Stage) |
|--------|---------|---------------------|
| **Pipeline Velocity** | (Deals × Win Rate × ACV) / Sales Cycle | Growing MoM |
| **Conversion Rate** | SQL → Closed Won | 20-30% |
| **ACV** | Total ARR / # Customers | Track by cohort |
| **Win Rate** | Won / (Won + Lost) | > 25% |
| **Sales Cycle** | Avg days SQL → Close | < 45 days (SMB) |
| **CAC** | Sales + Marketing spend / New customers | < 1/3 LTV |

---

## Sales Compensation (Early Stage)

```
Base: 60-70% of OTE
Commission: 30-40% of OTE at 100% quota

OTE examples (Turkey 2026, gross):
  AE L1: 800K TL base + 400K TL at quota = 1.2M TL OTE
  AE L2: 1.2M TL base + 600K TL at quota = 1.8M TL OTE

Accelerators:
  100-120% quota: 1.25x commission rate
  > 120% quota: 1.5x commission rate

Clawback: 90-day customer churn = commission reversed
```

---

## Output Schema

`.devos/sales-pipeline.json`:
```json
{
  "schema_version": "1.0",
  "pipeline_stages": ["Lead","MQL","SQL","Demo","Proposal","Negotiation","Closed Won","Closed Lost"],
  "qualification_method": "BANT",
  "avg_sales_cycle_days": 30,
  "target_win_rate": 0.25,
  "target_acv": 12000,
  "crm_tool": "HubSpot",
  "commission_structure": {
    "base_pct": 0.65,
    "commission_pct": 0.35,
    "accelerator_threshold": 1.2,
    "accelerator_multiplier": 1.5
  },
  "handoff_required_fields": ["champion","economic_buyer","pain_solved","promised_outcomes","integration_requirements"]
}
```

---

## Claude Kurallari

- Yeni bir deal eklenirken stage, qualification notes ve next action ZORUNLU
- Demo sonrası 24 saat içinde follow-up email + CRM güncelleme yapılmali
- Closed Lost kayıtlarında lost_reason alanı boş bırakılamaz
- Handoff doc onaylanmadan onboarding call başlatılamaz
- Commission hesabı spreadsheet değil CRM otomasyonuyla yapılmalı
- Pipeline review her Pazartesi 09:00'da yapılır, hazırlıksız gelme
