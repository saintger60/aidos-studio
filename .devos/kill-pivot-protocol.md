---
id: kill-pivot-protocol
title: Kill / Pivot Protocol
triggers: [kill, pivot, sunset, deprecate, product decision, shutdown, kill switch]
domains: [process]
taskTypes: [discovery, audit]
weight: 4
---

# Kill / Pivot Protocol

> Killing a project is not failure. Continuing a dead project is. This protocol removes emotion from the decision.

---

## 1. Kill Criteria (Metric Triggers)

These are hard thresholds. When hit, a kill/pivot meeting is mandatory within 7 days.

| Timeframe | Metric | Threshold | Action |
|---|---|---|---|
| 3 months | Active users | <100 | Pivot review |
| 3 months | MoM growth | <10% for 2 consecutive months | Pivot review |
| 6 months | MAU | <1,000 | Kill or major pivot |
| 6 months | Paid conversion | <2% of active users | Kill or pricing pivot |
| Ongoing | CAC > LTV | True for 3 consecutive months | Kill or unit economics pivot |
| Ongoing | Churn | >10% monthly | Kill or retention pivot |
| Any | Runway | <3 months + no revenue traction | Kill |
| Any | Core team | Founder wants to quit | Kill (no zombie companies) |

**Exception process**: If a metric is hit but there is strong qualitative signal (users begging for it, clear path to fix), document why you're overriding. Override requires written justification.

## 2. When to Pivot (vs Kill)

Pivot when:
- Core technology works, but target market is wrong
- Demand exists, but for a different use case than built
- Revenue exists but unit economics are wrong
- Team is strong and motivated to keep going
- 1-2 specific changes could unlock growth

Kill when:
- No paying users after 6 months of trying
- Market doesn't exist at the size assumed
- Founder no longer believes in it
- Unit economics are structurally broken (not just execution issues)

## 3. Pivot Types

| Type | Description | When to Use |
|---|---|---|
| Zoom-in | Single feature becomes whole product | Feature traction >> overall product |
| Zoom-out | Feature becomes part of bigger platform | Feature too narrow to monetize alone |
| Segment | Same product, different customer | Product works, just for different buyer |
| Customer-need | Same customer, different problem | Deep user research reveals bigger pain |
| Value-capture | Same product, different revenue model | Product works, business model broken |
| Engine-of-growth | Same product, different growth channel | Channel exhausted / CAC too high |
| Channel | Same product, different distribution | Direct sales vs PLG vs partnership |
| Technology | Same market, different tech approach | Current approach has ceiling |
| Business architecture | High-margin to high-volume or vice versa | Unit economics require scale change |

**Pivot decision process**:
1. Write down what is NOT changing (keep the insight that is working)
2. Write down the single hypothesis you're testing
3. Set a 60-day timeline to validate the new direction
4. If 60 days: no validation = kill

## 4. Graceful Shutdown Protocol

**Week 1: Announce**
- [ ] Send email to all users: honest, warm, 30-day notice
- [ ] Update website with shutdown date and FAQ
- [ ] Pause all paid marketing immediately
- [ ] Cancel all vendor subscriptions (list below)

**Week 2: Data export**
- [ ] Build / verify data export feature (CSV + JSON)
- [ ] Send export instructions to all users
- [ ] Document alternative products users can migrate to
- [ ] Export internal data for post-mortem

**Week 3: Wind down**
- [ ] Stop accepting new signups
- [ ] Process refunds (see refund policy)
- [ ] Archive codebase to private GitHub
- [ ] Export and archive all user data (legal hold: 7 years for financial records)

**Week 4: Close**
- [ ] Delete user PII (GDPR/KVKK requirement)
- [ ] Cancel all remaining infrastructure (do a full audit)
- [ ] Take down production servers
- [ ] Redirect domain to shutdown page for 6 months, then let expire

## 5. Refund Policy for Shutdown

- Lifetime deal holders: 100% refund, no questions
- Annual plan holders: pro-rata refund for unused months
- Monthly plan: cancel immediately, no charge for next cycle
- Stripe: use Stripe dashboard for bulk refunds
- Timeline: all refunds within 14 days of announcement

## 6. User Notification Template

```
Subject: [Product] is shutting down on [DATE]

Hi [Name],

I'm [Founder]. I built [Product] because [original reason].

After [X] months, I've decided to shut it down on [DATE]. 
[One honest sentence about why].

What this means for you:
- Your data is available to export at [URL] until [DATE]
- [Refund details if applicable]
- I recommend [Alternative 1] or [Alternative 2] for your needs

Thank you for being an early user. It genuinely meant a lot.

[Founder name]
```

## 7. Post-Mortem Template

File: `docs/post-mortems/[project-name]-[date].md`

```markdown
# Post-Mortem: [Project Name]
Date: [DATE]
Duration: [Start] to [End]

## What We Built
[2 sentences]

## What We Hypothesized
[Original assumptions]

## What Actually Happened
[Metrics: MAU, revenue, CAC, LTV at shutdown]

## Why We Killed It
[Specific metrics that triggered the decision]

## What Worked
[Honest list]

## What Failed
[Honest list — no blame, focus on decisions]

## Key Learnings
[3-5 bullets — what would you do differently]

## What We're Taking Forward
[Skills, code, relationships, insights]
```

## 8. Learning Log

Every project (killed or pivoted) must add to `/docs/learning-log.md`:

```
## [Project Name] — [Date]
- Market: [what we learned about this market]
- Customer: [who they really were vs who we thought]
- Distribution: [what channels worked/didn't]
- Tech: [what we'd build differently]
- Team: [what we learned about working together]
```

---

## Output Schema

`.devos/kill-criteria.json`

```json
{
  "version": "1.0",
  "project": "",
  "evaluation_date": "",
  "metrics": {
    "mau": 0,
    "mom_growth_pct": 0,
    "paid_conversion_pct": 0,
    "monthly_churn_pct": 0,
    "cac": 0,
    "ltv": 0,
    "runway_months": 0
  },
  "triggers_hit": [],
  "decision": "continue|pivot|kill",
  "pivot_type": "",
  "kill_date": "",
  "users_notified": false,
  "refunds_processed": false,
  "post_mortem_written": false
}
```

---

## Claude Kurallari

- Kill criteria tetiklendiginde otomatik olarak `.devos/kill-criteria.json` guncelle
- Pivot kararinda hangi tip pivot oldugunu yazili olarak dokumante et — sezgiyle pivot olmuyor
- Graceful shutdown sirasinda kullanici verisi silme adimini en son yap (once export, sonra sil)
- Post-mortem yazilmadan projeyi arsivleme — learning log zorunlu
- Refund hesaplamasini Stripe API ile otomatik yap, elle yapma
- Kill/pivot toplantisi 7 gun icinde yapilmadiysa escalate et (kurucu/yatirimci bildirimi)
