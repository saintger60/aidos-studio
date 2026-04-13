---
id: billing-protocol
title: Billing & Finance Protocol
triggers: [billing, subscription, stripe billing, invoice, metered billing, chargebee, dunning]
domains: [finance, backend]
taskTypes: [feature]
weight: 7
---

# Billing & Finance Protocol

## Subscription Lifecycle
```
Trial → Active → Past Due → Canceled → Expired

Events:
  trial_started     → welcome email, countdown start
  subscription_created → payment confirmed, access granted
  payment_failed    → retry (day 1, 3, 7), dunning email, grace period
  subscription_canceled → access until period end, winback email
  subscription_expired → access revoked, reactivation offer
```

## Pricing Page Standards
```
- Max 3-4 tiers (decision paralysis onleme)
- Feature comparison table
- "Most Popular" badge (ortadaki plan)
- Annual/monthly toggle (annual discount goster)
- Enterprise "Contact Sales" option
- Money-back guarantee (varsa)
- FAQ section
```

## Invoice Requirements
```
Her fatura icermeli:
  - Invoice number (sequential)
  - Date
  - Company info (seller)
  - Customer info (buyer)
  - Line items (description, quantity, price)
  - Subtotal, tax, total
  - Payment method used
  - PDF download link
```

## Tax Handling
```
- Tax calculation: use Stripe Tax / TaxJar / manual
- Turkey: KDV %20
- EU: VAT (country-specific, reverse charge for B2B)
- US: Sales tax (nexus-based)
- Digital services: customer location determines tax
```

## Financial Metrics (SaaS)
```
MRR (Monthly Recurring Revenue)
ARR = MRR x 12
Churn Rate = lost customers / total customers
LTV = ARPU / churn rate
CAC = marketing spend / new customers
LTV:CAC ratio (hedef: >3:1)
```

## Claude Kurallari
1. Pricing page → max 3-4 tier, feature comparison ZORUNLU
2. Payment → Stripe/Iyzico webhook handling (idempotent)
3. Subscription → grace period + dunning email ZORUNLU
4. Invoice → sequential number + PDF download
5. Tax → provider-based calculation (manual hesaplama YASAK)
