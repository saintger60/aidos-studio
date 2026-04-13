---
id: gtm-strategy-protocol
title: Go-to-Market Strategy
triggers: [gtm, go to market, launch strategy, market entry, positioning, segment]
domains: [process]
taskTypes: [discovery, docs]
weight: 5
---

# Go-to-Market Strategy Protocol

> GTM is a system, not a moment. This protocol ensures every launch is planned, executed, and measured.

---

## 1. Launch Tiers

| Tier | Trigger | Lead Time | Channels |
|---|---|---|---|
| T1 — Major Launch | New product / major version | 30 days | All channels, PR, paid |
| T2 — Feature Launch | Significant new feature | 14 days | Owned channels, community |
| T3 — Minor Update | Bug fix / small improvement | 3 days | Changelog, in-app notification |

> Rule: Never under-resource a T1. Never over-invest in a T3.

## 2. Target Audience Segments

Define before any campaign:

- **Primary ICP (Ideal Customer Profile)**: Job title, company size, pain, budget
- **Secondary segment**: Adjacent buyers who can refer or expand
- **Anti-ICP**: Who NOT to target (wastes CAC budget)

Template per segment:
```
Segment name:
Demographics: [role, company size, industry]
Pain: [specific problem they have]
Trigger: [what makes them look for a solution now]
Channel: [where they spend time]
Message: [one sentence why us]
```

## 3. Channel Strategy

| Channel | Tier | Owner | Budget |
|---|---|---|---|
| SEO / Content | T1, T2 | Marketing | Organic |
| Twitter/X | T1, T2, T3 | Founder | Organic |
| LinkedIn | T1, T2 | Marketing | Organic + paid |
| Paid (Google/Meta) | T1 only | Marketing | Budget TBD |
| Partnership | T1, T2 | BD | Sweat equity |
| PR / Media | T1 only | Founder + PR | PR retainer or DIY |
| Community (Discord/Reddit) | All | Community mgr | Organic |
| Product Hunt | T1 | Founder | Organic |
| Hacker News (Show HN) | T1, T2 | Founder | Organic |
| Newsletter sponsorship | T1 | Marketing | Paid |

## 4. Content Strategy

**Pre-launch content calendar (T-30 to T-0)**

- T-30: Problem-awareness post (no product mention)
- T-21: Teaser / behind the scenes
- T-14: Waitlist open — "why we're building this"
- T-7: Feature preview / screenshot walkthrough
- T-3: Launch countdown + social proof (beta quotes)
- T-0: Launch post — full announcement

**Formats**: Blog post + Twitter thread + LinkedIn post + Short video (60s) per major launch

**Blog post template**:
1. Hook (problem sentence)
2. Why existing solutions fail
3. Our approach
4. Demo / screenshots
5. Pricing / CTA

## 5. Pricing Communication

- Never bury pricing — link from announcement
- Lead with value, not features
- Anchor: show highest tier first, then recommended
- "Free forever" vs "Free trial" — be explicit
- Early adopter pricing: time-boxed with hard deadline
- Price increase notice: 30 days minimum

## 6. Launch Timeline

| Day | Action |
|---|---|
| T-30 | Finalize ICP, channel owners, budget |
| T-21 | Draft all copy (blog, social, email) |
| T-14 | Open waitlist, start teaser content |
| T-10 | Media outreach (journalists, newsletters) |
| T-7 | Beta users share feedback publicly |
| T-5 | Product Hunt hunter scheduled, assets ready |
| T-3 | Email warm-up to waitlist |
| T-1 | Final QA, staging smoke test, PH post drafted |
| T-0 | Launch: post PH at 00:01 PST, email blast, social |
| T+1 | Respond to every PH comment, monitor metrics |
| T+7 | First results review, double down on what worked |
| T+30 | Full GTM retrospective, update ICP if needed |

## 7. Press Release Template

```
FOR IMMEDIATE RELEASE

[COMPANY] Launches [PRODUCT] — [One-line value prop]

[CITY, DATE] — [Company] today announced the launch of [Product], 
a [category] that [primary benefit] for [target audience].

"[Founder quote about why this exists]"

[Product] is available at [URL] starting at [price]. [Free trial CTA].

Key features:
- [Feature 1]
- [Feature 2]
- [Feature 3]

About [Company]: [2-sentence company description]

Contact: [name@domain.com]
```

## 8. Product Hunt Launch Checklist

- [ ] Hunter identified and briefed (ideally 500+ follower hunter)
- [ ] Tagline: 60 chars max, benefit-focused, no buzzwords
- [ ] Description: 260 chars, specific not vague
- [ ] Gallery: 5 screenshots (first is hero — must show the UI)
- [ ] Video: 60s demo, no intro fluff, product in first 5 seconds
- [ ] First comment from maker: personal story of why built
- [ ] Upvote ask sent to network T-1 (not day-of — looks spammy)
- [ ] Respond to every comment within 2 hours on launch day
- [ ] Cross-post to relevant PH collections

## 9. Influencer / Creator Outreach

- Target: micro-influencers (5K-50K) in exact niche > mega with broad audience
- Offer: free lifetime plan + revenue share on referrals
- Template message: problem they have → how product solves it → ask to try
- Max outreach: 20 at a time, track responses
- No spray-and-pray DMs — personalize every message

## 10. Waitlist Mechanics

- Collect: email + use case + company size
- Confirmation email: sent immediately with "you're #N in line"
- Referral loop: share link → move up waitlist
- Weekly update emails: build anticipation, show progress
- VIP tier: power users who refer 10+ get early access

## 11. Referral Program

- Trigger: after user completes core action (not on signup)
- Incentive: billing credit or free month (not cash)
- Mechanic: unique link, real-time tracking dashboard
- Payout: automatic via Stripe billing credit
- Min viable: 2-sided incentive (referrer + referee both win)

---

## Output Schema

`.devos/gtm-plan.json`

```json
{
  "version": "1.0",
  "project": "",
  "launch_tier": "T1|T2|T3",
  "launch_date": "",
  "icp": { "primary": "", "secondary": "", "anti_icp": "" },
  "channels": [],
  "content_calendar": [],
  "waitlist_count": 0,
  "referral_active": false,
  "ph_scheduled": false,
  "pr_outreach_count": 0,
  "t0_checklist_complete": false
}
```

---

## Claude Kurallari

- Yeni bir urun veya onemli feature icin her zaman launch tier'ini belirle — tier belirlemeden copy yazma
- T1 launch'ta press release + PH checklist zorunlu, T2-3'te optional
- ICP dokumante edilmeden paid ads butcesi onaylama
- Launch timeline'i `.devos/gtm-plan.json` icine kaydet ve guncelle
- Content takvimine gore blog + social + email uc formatini birlikte hazirla
- Waitlist 0 ise launch'tan 14 gun once mutlaka ac
