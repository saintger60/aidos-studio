---
id: investor-relations-protocol
title: Investor Relations Protocol
triggers: [investor relations, ir, fundraising, investor update, cap table]
domains: [finance]
taskTypes: [docs]
weight: 2
---

# Investor Relations Protocol

## Fundraising Stage Comparison

| Stage | Amount | Instrument | Valuation | Investor Type |
|-------|--------|-----------|-----------|---------------|
| **Pre-seed** | $100K-$500K | SAFE (no cap or high cap) | N/A | Angels, micro-VCs |
| **Seed** | $500K-$3M | SAFE (valuation cap) or priced | $3M-$12M post | Seed VCs, angels |
| **Series A** | $3M-$15M | Priced round (preferred equity) | $15M-$50M post | Institutional VCs |

---

## Instrument Choice: SAFE vs Priced Round

**Use SAFE when:**
- Pre-product or pre-revenue
- Speed matters (close in days, not months)
- Small check sizes ($25K-$500K each)
- Template: YC SAFE (post-money cap) — do not customize heavily

**Use Priced Round when:**
- Revenue > $50K MRR
- Raising > $2M from institutional investors
- Investors require board seat or pro-rata rights
- Need clean cap table for Series A

**SAFE Valuation Cap Rule of Thumb:**
- Pre-revenue: $3M-$6M cap
- $10K-$30K MRR: $6M-$15M cap
- $30K+ MRR: negotiate based on ARR multiple (10-20x)

---

## Monthly Investor Update Template

**Subject:** [Company Name] Update — [Month Year] | MRR: $X | Runway: N months

```markdown
## Highlights
- [Biggest win: customer signed, feature shipped, partnership closed]
- [Second win]
- [Third win or metric beat]

## Lowlights
- [Honest miss: churn, delayed feature, team issue]
- [What we learned + what changes]

## Key Metrics
| Metric | This Month | Last Month | MoM |
|--------|-----------|-----------|-----|
| MRR | $XX,XXX | $XX,XXX | +X% |
| ARR | $XXX,XXX | $XXX,XXX | +X% |
| Customers | N | N | +N |
| Burn Rate | $XX,XXX | $XX,XXX | — |
| Runway | N months | N months | — |
| NPS | XX | XX | — |

## Asks
1. Intro to [Name/Company] for partnership — do you know [specific person]?
2. Referral to [specific VC] for Series A exploration
3. Advice on [specific decision: pricing / hiring / GTM]

## Appendix
[Optional: detailed financials, hiring pipeline, product roadmap]
```

**Cadence:** Monthly (within 5 days of month close). Never skip two months.

---

## Pitch Deck Structure (10 Slides)

| Slide | Content | Max Words |
|-------|---------|-----------|
| 1 — Problem | Pain + who has it + why now | 50 |
| 2 — Solution | What you do + core insight | 50 |
| 3 — Market | TAM/SAM/SOM with source | 40 |
| 4 — Traction | MRR graph + key customers | Charts |
| 5 — Business Model | Revenue streams, pricing, unit economics | 60 |
| 6 — GTM | How you acquire customers at scale | 60 |
| 7 — Team | Why this team + relevant experience | 40 |
| 8 — Competition | Honest comparison, your moat | Chart |
| 9 — Financials | 18-month P&L + use of funds | Chart |
| 10 — Ask | Amount, valuation/cap, close date | 30 |

---

## Board Meeting Prep (If Board Exists)

**2 days before:**
- Send board package: prior minutes, financials, KPI dashboard, agenda
- No surprises — pre-call key board members for sensitive topics

**Agenda template (2h meeting):**
```
[0:00-0:15]  CEO update (highlights + lowlights)
[0:15-0:45]  Financial review (P&L, cash, runway)
[0:45-1:15]  Strategic discussion (1-2 topics, board input needed)
[1:15-1:45]  Functional updates (Product, Sales, Hiring)
[1:45-2:00]  Action items + next meeting date
```

---

## Cap Table Basics

**Healthy pre-Series A cap table:**
```
Founders:        65-75% (post-seed, pre-Series A)
Option Pool:     10-15% (expand before Series A)
Seed Investors:  15-20%
Total:           100%
```

**Dilution example:**
- Founders start: 100%
- After $500K seed at $5M cap (SAFE): founders ~90%, investors ~10%
- After $3M Series A at $15M pre: founders ~60%, seed ~7%, Series A ~20%, pool ~13%

**Cap table tool:** Carta (preferred), Pulley (cheaper), or manual spreadsheet (pre-seed only)

---

## Due Diligence Data Room

Organize at `drive/data-room/` with these folders:

```
/corporate
  - Certificate of incorporation
  - Shareholder agreement
  - Board resolutions
/financial
  - Last 12 months P&L (monthly)
  - Bank statements (last 3 months)
  - Customer contracts (top 5)
/legal
  - IP assignment agreements (all founders + employees)
  - NDA template
  - Employment contracts
/technical
  - Architecture overview (1-pager)
  - Security audit / penetration test (if available)
  - SLA / uptime history
/team
  - Org chart
  - Key employee offer letters
  - Equity grants
```

---

## Investor Targeting Strategy

**Priority order:**
1. Portfolio founders of target VC → warm intro via mutual founder
2. VC partners who tweeted about your space in last 6 months
3. Operators turned angels (ex-Trendyol, ex-Peak, ex-Getir for Turkey)
4. Cold email (last resort, <5% conversion)

**Cold email template (if needed):**
```
Subject: [Mutual connection] suggested I reach out — [Company] at $XXK MRR

Hi [Name],

[One sentence: what you do + traction signal]

Building [X] — $XXK MRR, growing XX% MoM. Raising $XM seed.
[Mutual name] thought you'd find this relevant given your investment in [similar co].

Deck attached. 15 min call?

[Name]
```

---

## Output Schema

`.devos/investor-relations.json`:
```json
{
  "schema_version": "1.0",
  "fundraising_stage": "seed",
  "instrument": "SAFE",
  "valuation_cap": 8000000,
  "target_raise": 1500000,
  "target_close_date": "2026-07-01",
  "update_cadence": "monthly",
  "update_day_of_month": 5,
  "investor_list": [],
  "data_room_url": "",
  "cap_table_tool": "Carta",
  "board_meeting_cadence": "quarterly",
  "next_board_meeting": ""
}
```

`.devos/investor-updates/` — one `.md` file per month, filename: `YYYY-MM.md`

---

## Claude Kurallari

- Investor update ayın 5'ine kadar gönderilmeli, asla atlanmamalı
- SAFE terms'te MFN clause varsa her yeni SAFE'de kontrol et
- Data room'a hiçbir zaman tam source code veya müşteri PII koyma
- Cap table değişikliklerinde hukuki danışman onayı al
- Pitch deck'i 6 ayda bir veya major traction event'te güncelle
- "Soft circle" olan yatırımcıları committed saymadan finansal planlama yapma
