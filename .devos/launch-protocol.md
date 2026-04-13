---
id: launch-protocol
title: Go-to-Market & Launch Protocol
triggers: [launch, gtm, release launch, product launch, launch checklist]
domains: [process, release]
taskTypes: [docs, discovery]
weight: 5
---

# Go-to-Market & Launch Protocol

## Launch Tiers
```
T1 — Major Launch: new product, major feature, rebrand
  - Press release, blog post, social media campaign
  - Product Hunt / Hacker News
  - Email blast to all users
  - Landing page update

T2 — Feature Launch: significant new feature
  - Blog post, in-app announcement
  - Email to relevant segment
  - Changelog update

T3 — Minor Update: bug fixes, small improvements
  - Changelog update only
  - In-app toast notification
```

## Launch Checklist
```
2 hafta once:
  - [ ] Feature complete + gate PASS
  - [ ] Landing page / marketing site updated
  - [ ] Documentation updated
  - [ ] Press release draft (T1)

1 hafta once:
  - [ ] Beta testing complete
  - [ ] Monitoring alerts configured
  - [ ] Rollback plan tested
  - [ ] Support team briefed
  - [ ] Email campaign scheduled

Launch gunu:
  - [ ] Deploy to production
  - [ ] Feature flag: ON (%5 → %25 → %100)
  - [ ] Monitor dashboards (1 saat)
  - [ ] Social media posts
  - [ ] Press release publish (T1)

1 hafta sonra:
  - [ ] Metrics review (conversion, error rate, NPS)
  - [ ] Bug triage
  - [ ] User feedback analysis
  - [ ] Retrospective
```

## Pricing Strategy
```
Freemium:   Core free, premium features paid (product-led growth)
Free Trial: Full access X gun, then paid (time-limited)
Paid Only:  No free tier (high-value B2B)
Usage-based: Pay per API call / storage / user (scalable)

Kural: MVP'de freemium veya free trial ile basla (adoption > revenue)
```

## Waitlist Protocol
```
1. Landing page + email collection
2. Referral mechanic (davet et = sirada one gec)
3. Drip emails (bekleme sirasinda engagement)
4. Cohort invites (100 → 500 → 1000 → public)
5. Early access badge / perk
```

## Claude Kurallari
1. Yeni proje → landing page + waitlist veya pricing page
2. Major feature → T2 launch checklist takip et
3. Public release → monitoring + rollback plan ZORUNLU
4. Pricing → max 3-4 tier, freemium default
