---
id: partnerships-protocol
title: Partnerships Protocol
triggers: [partnership, bizdev, integration partner, alliance, channel partner]
domains: [process]
taskTypes: [docs, discovery]
weight: 3
---

# Partnerships Protocol

## Partnership Types

| Type | Description | Revenue Impact | Effort |
|------|-------------|---------------|--------|
| **Technology / Integration** | Your product integrates with another | Indirect (stickiness) | Medium |
| **Referral** | They refer customers, you pay commission | Direct (partner-sourced leads) | Low |
| **Channel Reseller** | They sell your product to their customers | Direct (significant) | High |
| **Co-marketing** | Joint campaigns, content, events | Pipeline & brand | Low-Medium |
| **Marketplace / App Store** | List your product on their platform | Direct (inbound) | High upfront |

---

## Partner Tier System

| Tier | Annual Revenue Contribution | Benefits |
|------|---------------------------|---------|
| **Bronze** | $0-$25K partner-sourced ARR | Listed in partner directory, basic commission |
| **Silver** | $25K-$100K partner-sourced ARR | Co-marketing budget ($2K), priority support, QBR |
| **Gold** | $100K+ partner-sourced ARR | Joint GTM plan, dedicated partner manager, custom terms |

**Upgrade:** Automatic at anniversary review. Downgrade: 6-month grace period.

---

## Integration Partner Program

### Qualification Checklist (before investing eng time)
```yaml
partner_qualification:
  overlap_icp: true          # Do they sell to same customers?
  user_count: "> 10,000"     # Their platform has enough users
  api_available: true        # They have a real API
  data_security: "SOC2 or equivalent"
  champion_at_partner: true  # We have an internal advocate
  timeline: "< 90 days to ship"
```

### Integration Development Process
```
Week 1-2:  Technical discovery (their API docs, auth method, data model)
Week 2-4:  MVP integration (auth flow + core use case)
Week 4-6:  Testing with 3 design partner customers
Week 6-8:  Documentation + support runbook
Week 8:    Joint launch (their marketplace + our changelog + joint blog post)
```

### Integration Launch Checklist
- [ ] Listed in their app marketplace / integration directory
- [ ] Your marketplace page includes their logo, screenshots, use case
- [ ] Joint press release or blog post drafted + published
- [ ] Support team briefed on common integration issues
- [ ] Tracking: UTM parameters on marketplace listing for attribution

---

## Referral Program Mechanics

### Commission Structure
```
Standard SaaS referral rates:
  SMB deals (<$10K ACV): 15-20% of first year
  Mid-market ($10K-$50K ACV): 10-15% first year
  Enterprise (>$50K ACV): 5-10% first year (or flat fee)

Payout timing: 30 days after customer payment clears
Clawback: Full reversal if customer churns within 90 days
```

### Tracking Setup
```
1. Partner registers at partners.yourcompany.com (PartnerStack / Impact / custom)
2. Partner gets unique referral link (UTM + cookie-based)
3. Lead submits form → CRM creates deal tagged "partner_source: [partner_name]"
4. Conversion confirmed → partner portal updates, invoice generated
5. 30 days after payment → payout via bank transfer / PayPal
```

### Referral Agreement Template (Key Terms)
```markdown
1. Commission: X% of first-year ACV for referred customers
2. Cookie duration: 90 days from first click
3. Qualified lead: Must be new customer (not existing)
4. Disputes resolved within 14 days of partner request
5. Exclusivity: None (non-exclusive referral program)
6. Termination: 30 days notice; pending commissions paid out
```

---

## Co-Marketing Agreements

### Joint Webinar Playbook
```
Week -4: Agree on topic + speaker from each company
Week -3: Draft registration landing page + email sequences
Week -2: Promote to both companies' lists (emails + social)
Week -1: Final run-through, tech check
Day 0:   Webinar (60 min: 40 content + 20 Q&A)
Day +1:  Share recording + summary + CTAs
Day +7:  Share qualified leads with each other (consent-based)
```

**Lead sharing rules:** Only share attendees who consented to "hearing from partners"

### Case Study Collaboration
```
1. Identify mutual customer willing to participate
2. Interview (45 min, both companies' questions)
3. Draft written by your team, reviewed by partner + customer
4. Dual-logo PDF + web version
5. Both companies publish on own blog + promote via social
6. Measure: leads attributed within 90 days
```

---

## Partner Enablement

Every Gold/Silver partner gets:
```
/partner-portal (or Notion workspace):
  - Product overview (1-pager PDF)
  - Demo environment access (dedicated sandbox)
  - Objection handling guide
  - Integration documentation
  - Pricing guidelines (MSRP + max discount allowed)
  - Support escalation path (Slack channel)
  - Co-marketing asset library (logos, banners)
```

**Partner onboarding:** 2h kickoff call + 30-day check-in + quarterly business review (Gold tier)

---

## Partnership Metrics

| Metric | Formula | Target |
|--------|---------|--------|
| **Partner-sourced Revenue** | ARR from partner-originated deals | 20-30% of total ARR (Series A+) |
| **Partner Pipeline** | Open deals tagged as partner-sourced | 2x monthly partner-sourced close |
| **Partner Activation Rate** | Partners who referred ≥1 deal / Total partners | > 40% |
| **Integration DAU** | Daily active users using the integration | Growing MoM |
| **Time to First Referral** | Days from partner signup to first deal | < 60 days |

---

## When to Add a Partnerships Hire

| Signal | Action |
|--------|--------|
| > 5 active partners producing revenue | Part-time partner manager (existing AE) |
| Partner pipeline > 20% of total pipeline | Dedicated Head of Partnerships |
| > 15 integration requests from customers | Dedicated Partnerships / Ecosystem PM |
| ARR > $2M | Full-time BD/Partnerships hire justified |

**First partnerships hire profile:** Former AE or CS lead with technical curiosity, existing network in your ecosystem.

---

## Output Schema

`.devos/partnerships.json`:
```json
{
  "schema_version": "1.0",
  "partner_program_active": false,
  "referral_commission_pct": 15,
  "referral_cookie_days": 90,
  "clawback_days": 90,
  "payout_net_days": 30,
  "partner_portal_url": "",
  "tracking_tool": "PartnerStack",
  "tiers": {
    "bronze": { "min_arr": 0, "max_arr": 25000 },
    "silver": { "min_arr": 25000, "max_arr": 100000 },
    "gold": { "min_arr": 100000, "max_arr": null }
  },
  "active_partners": [],
  "partner_sourced_arr_target_pct": 0.2
}
```

---

## Claude Kurallari

- Entegrasyon geliştirmeye başlamadan önce partner qualification checklist'i tamamla
- Referral ödeme yapmadan önce müşterinin 30 gün ödemesini beklediğini doğrula
- Lead paylaşımından önce müşteri KVKK/GDPR onayını kontrol et
- Partner tier review'u her altı ayda bir yap, eskimiş veri ile karar alma
- Co-marketing içeriklerinde her iki şirketin hukuku review etmeli (özellikle claim'ler için)
- Partnerships pipeline CRM'de ayrı tagged olmalı, manuel attribution kabul etme
