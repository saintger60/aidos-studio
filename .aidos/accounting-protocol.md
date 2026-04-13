---
id: accounting-protocol
title: Accounting Protocol
triggers: [accounting, revenue recognition, gaap, ifrs, deferred revenue, ledger]
domains: [finance]
taskTypes: [docs, feature]
weight: 4
---

# Accounting Protocol

## Chart of Accounts (SaaS Startup)

```
REVENUE
  4000  SaaS Subscription Revenue (recurring)
  4100  Professional Services / Implementation
  4200  Usage-Based / Overage Revenue

COST OF REVENUE (COGS)
  5000  Hosting & Infrastructure (AWS/GCP/Azure)
  5100  Third-party APIs & Services (per-customer)
  5200  Customer Support (headcount allocated to CS)
  5300  Implementation / Onboarding Labor

  GROSS PROFIT = Revenue - COGS

OPERATING EXPENSES (OpEx)
  Sales & Marketing
    6000  Sales Salaries + Commissions
    6100  Marketing Salaries
    6200  Advertising & Paid Media
    6300  Events & Sponsorships
    6400  CRM / Sales Tools

  Research & Development
    7000  Engineering Salaries
    7100  Product Salaries
    7200  Dev Tools & Licenses
    7300  Capitalized Software (if applicable)

  General & Administrative
    8000  Executive / G&A Salaries
    8100  Legal & Professional Fees
    8200  Accounting & Audit
    8300  Office / Rent
    8400  Insurance
    8500  HR Tools & Benefits Admin
    8600  Misc / Other G&A

OTHER
  9000  Interest Income
  9100  FX Gain/Loss (critical for Turkey)
  9200  Depreciation & Amortization
```

---

## Revenue Recognition (ASC 606 — SaaS)

### Performance Obligations
For a typical SaaS product, obligations are:
1. **Platform access** (ongoing, recognized ratably over subscription period)
2. **Onboarding/implementation** (one-time, recognize when delivered)
3. **Training** (recognize when delivered)

### Recognition Rules

| Contract Type | How to Recognize |
|--------------|-----------------|
| Monthly subscription | Recognize in month billed |
| Annual prepaid ($12K/year) | Recognize $1K/month over 12 months |
| Multi-year ($30K/3 years) | Recognize $833/month over 36 months |
| One-time setup fee | Recognize when setup is complete |
| Usage-based overage | Recognize in period usage occurred |

### Deferred Revenue Journal Entry
```
When annual payment received ($12,000):
  DR: Cash                 $12,000
  CR: Deferred Revenue     $12,000

Each month ($1,000 recognized):
  DR: Deferred Revenue      $1,000
  CR: SaaS Revenue          $1,000
```

---

## Accounts Receivable / Payable

### AR Workflow
```
1. Invoice generated → auto-send via Stripe/Chargebee/Paddle
2. Payment terms: Net 0 (auto-charge) for subscriptions
                  Net 30 for enterprise invoices
3. Overdue >10 days: automated reminder email
4. Overdue >30 days: account manager personal outreach
5. Overdue >60 days: suspend access, escalate to CEO
6. Write-off after 90+ days uncollectible
```

### AP Workflow
```
1. Invoice received → into accounting system (Xero/QuickBooks)
2. 2-way approval >$5,000: manager + finance
3. Payment: batch process on 15th and last day of month
4. Critical vendors (AWS, payroll): immediate payment
```

---

## Month-End Close Process

**Timeline:** Close by the 10th of following month

| Day | Action | Owner |
|-----|--------|-------|
| M+1 | Pull bank statement, reconcile to ledger | Bookkeeper |
| M+2 | Recognize deferred revenue for the month | Finance |
| M+3 | Post payroll journal entries | Bookkeeper |
| M+4 | Reconcile credit card statements | Bookkeeper |
| M+5 | Expense accruals (invoices not yet received) | Finance |
| M+7 | P&L review vs budget, flag variances >10% | CFO/Founder |
| M+10 | Final P&L + Balance Sheet locked, report issued | Finance |

---

## External Accountant Handoff

**Send monthly (by 5th of following month):**
```yaml
documents:
  - Bank statements (all accounts, PDF)
  - Credit card statements
  - Payroll summary (from Bordro365 or HR system)
  - New contracts signed this month (for revenue recognition)
  - Major invoices received (>1000 USD/TL)
  - Receipt/expense report scan

questions_to_answer_for_accountant:
  - Any new recurring vendors?
  - Any write-offs or bad debt?
  - Any capital expenditures >5000 TL?
  - Any employee equity exercises?
```

---

## Tax Filing Cadence (Turkey)

| Tax | Period | Due Date | Who Files |
|-----|--------|----------|-----------|
| KDV (VAT) | Monthly | 26th of following month | Mali müşavir |
| Muhtasar (withholding tax) | Monthly | 26th of following month | Mali müşavir |
| Geçici vergi | Quarterly | 3-month intervals | Mali müşavir |
| Kurumlar vergisi | Annual | April 30 (for Dec year-end) | Mali müşavir |
| SGK beyannamesi | Monthly | End of month | HR / Mali müşavir |

**Note:** E-fatura zorunluluğu (2023+): Yıllık cirosu 1M TL üzeri olan işletmeler e-fatura kullanmalı

---

## P&L Statement Format (Monthly)

```
[COMPANY NAME] — P&L Statement
Period: [Month Year]   |   Currency: TRY

REVENUE
  Subscription Revenue:        XXX,XXX
  Professional Services:         XX,XXX
  Total Revenue:               XXX,XXX

COST OF REVENUE
  Infrastructure:               XX,XXX
  Customer Support:             XX,XXX
  Third-party APIs:              X,XXX
  Total COGS:                   XX,XXX

GROSS PROFIT:                 XXX,XXX
Gross Margin:                    XX%

OPERATING EXPENSES
  Sales & Marketing:            XX,XXX
  R&D:                          XX,XXX
  G&A:                          XX,XXX
  Total OpEx:                  XXX,XXX

EBITDA:                       (XX,XXX)
  Depreciation:                  X,XXX

EBIT / Operating Income:      (XX,XXX)
  Interest / FX:                 X,XXX

NET INCOME:                   (XX,XXX)
```

---

## Cash Flow Basics

**3 sections:**
1. **Operating:** Cash from/to core business (collections, payroll, vendor payments)
2. **Investing:** Equipment purchases, capitalized software
3. **Financing:** Investor capital in, debt repayments

**Key metric:** Free Cash Flow = Operating Cash Flow - CapEx

**Turkey FX note:** Report USD/TRY exposure separately. TRY devaluation creates FX loss on USD-denominated expenses even when operations look healthy.

---

## When to Hire Finance Leadership

| Company Stage | Right Hire |
|--------------|-----------|
| Pre-revenue | Outsourced bookkeeper + mali müşavir |
| $0-$500K ARR | Part-time CFO (fractional, $2-5K/mo) |
| $500K-$2M ARR | Full-time Controller or Senior Accountant |
| $2M-$5M ARR | VP Finance or CFO |
| $5M+ ARR | Full CFO + Controller + FP&A analyst |

---

## Output Schema

`.devos/accounting.json`:
```json
{
  "schema_version": "1.0",
  "accounting_system": "Xero",
  "base_currency": "TRY",
  "reporting_currency": "USD",
  "fiscal_year_end": "December",
  "revenue_recognition_method": "ASC606",
  "close_day_of_month": 10,
  "external_accountant": {
    "name": "",
    "firm": "",
    "email": "",
    "handoff_day": 5
  },
  "tax_cadence": {
    "kdv": "monthly",
    "muhtasar": "monthly",
    "gecici_vergi": "quarterly",
    "kurumlar_vergisi": "annual"
  }
}
```

---

## Claude Kurallari

- Aylık P&L'yi ayın 10'una kadar kilitle, geç kalmak kabul edilemez
- Deferred revenue hesabı doğru tutulmazsa ARR rakamın yanıltıcı olur — her ay kontrol et
- Yabancı para cinsinden gider varsa FX gain/loss ayrı hesapta izle
- KDV iade talebi için belgeleri düzenli tut (e-arşiv faturalar)
- Investor update'teki metrikler muhasebe sistemindeki rakamlarla eşleşmeli — farklıysa açıkla
- $5K üzeri her harcamada 2-kişi onayı zorunlu
