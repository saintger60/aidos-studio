---
id: customer-development-protocol
title: Customer Development Protocol
triggers: [customer development, user interview, jobs to be done, jtbd, problem validation, discovery, mom test]
domains: [process]
taskTypes: [discovery]
weight: 5
---

# Customer Development Protocol

> Build what users need, not what you assume. This protocol makes customer insight a continuous process, not a one-time event.

---

## 1. Weekly Interview Schedule

- Minimum: 5 user interviews per week (pre-PMF) / 2 per week (post-PMF)
- Interview length: 30 minutes max
- Format: video call (Loom recording with consent) or async (Typeform)
- Recruiter: reach out to users who signed up in last 7 days + churned users
- Compensation: $20 Amazon gift card or feature request priority

**Calendar block**: Tuesdays 10:00-12:00 reserved for user interviews every week. Non-negotiable.

## 2. Interview Script Template

**DO NOT pitch the product during interviews. Listen, don't sell.**

### Opening (2 min)
"Thanks for your time. I'm trying to understand your experience — there are no right or wrong answers. Mind if I record? It's just for internal notes."

### Problem Discovery (10 min)
- "Walk me through how you currently handle [problem area]."
- "What's the most frustrating part of that process?"
- "How often does this come up?"
- "What have you already tried to solve it?"
- "What did you hate about those solutions?"

### Solution Fit (10 min — only if they're an existing user)
- "When did you first use [product]?"
- "What made you sign up?"
- "Walk me through the last time you used it."
- "What almost made you not use it?"
- "If [product] disappeared tomorrow, what would you do?"
- "What's the one thing that would make you recommend it to a colleague?"

### Closing (5 min)
- "Is there anything I didn't ask that you think I should know?"
- "Can you introduce me to one other person with this problem?"

### Red Flags (stop and reassess if you hear these)
- "I would use this if it also did X" (feature creep, not validation)
- "My boss would need to approve" (wrong level of buyer)
- "I don't really have this problem often" (not acute enough)

## 3. Feedback Channels

| Channel | Owner | Review Cadence | Priority |
|---|---|---|---|
| In-app feedback widget | Product | Daily | High |
| Support tickets | Support | Daily | High |
| Email replies | Founder | Daily | High |
| NPS follow-ups | Product | Weekly | Medium |
| Twitter/X mentions | Marketing | Daily | Medium |
| App Store reviews | Product | Weekly | Medium |
| Reddit / community | Community | Weekly | Low |

**Rule**: Every piece of feedback tagged in Notion with: [Channel] [Segment] [Feature area] [Sentiment] [Action taken]

## 4. Feature Request Prioritization (RICE)

Score each request before adding to roadmap.

| Dimension | Question | Scale |
|---|---|---|
| Reach | How many users affected per quarter? | Count |
| Impact | How much does it move the needle? | 0.25 / 0.5 / 1 / 2 / 3 |
| Confidence | How sure are we? | 100% / 80% / 50% |
| Effort | Person-months to build? | Count |

**Formula**: `RICE = (Reach × Impact × Confidence) / Effort`

Higher score = higher priority. Minimum 3 user requests before feature enters backlog.

## 5. User Segmentation

| Segment | Definition | Engagement | Action |
|---|---|---|---|
| Power users | Top 10% by usage, paying, referring | Weekly check-in | CAB candidates, case studies |
| Core users | Regular usage, paying | Monthly NPS | Retention focus |
| Casual users | Signed up, infrequent use | Activation campaign | Onboarding improvement |
| At-risk users | No activity 14+ days | Re-engagement email | Win-back or learn from churn |
| Churned | Cancelled or inactive 30+ days | Exit survey | Post-mortem learning |

**Rule**: Segment tags applied automatically via usage events. No manual tagging.

## 6. NPS Survey Cadence

- **Timing**: 30 days after signup (not day 1), then quarterly
- **Question**: "How likely are you to recommend [product] to a colleague? (0-10)"
- **Follow-up (required)**: "What's the main reason for your score?"
- **Benchmark target**: NPS > 40 before scaling marketing
- **Tool**: Delighted, Typeform, or in-app custom modal
- **Segmented NPS**: run separately for power users vs casual users

| NPS Range | Meaning | Action |
|---|---|---|
| > 50 | Strong PMF | Scale acquisition |
| 30-50 | Decent PMF | Fix top detractor issues |
| 10-30 | Weak PMF | Deep interview detractors |
| < 10 | No PMF | Stop scaling, fix product |

## 7. Beta Program Setup

- Size: 20-50 users (small enough to manage, large enough for signal)
- Criteria: power users + users from target ICP + early adopters
- Commitment asked: 2 interviews per month + weekly feedback form
- What they get: features 4 weeks early + direct Slack channel with founder
- Rotation: 25% new users every quarter (prevent stale perspectives)
- Off-boarding: thank you + gift + ask for public case study

## 8. Customer Advisory Board (CAB)

- Size: 6-10 members
- Criteria: power user + pays + influencer in their industry
- Meeting cadence: quarterly, 90 minutes
- Agenda: product roadmap review + problem validation + unfiltered feedback
- Compensation: equity not applicable — offer annual plan comped + recognition
- NDA: required before sharing roadmap

**CAB member profile**: 2 from SMB, 2 from mid-market, 2 from enterprise (if applicable), 2 churned power users.

## 9. Retention Analysis

**Key metrics to track weekly**:

| Metric | Formula | Target |
|---|---|---|
| Day-1 retention | Users active on day 1 / users who signed up | >60% |
| Day-7 retention | Users active on day 7 / users who signed up | >30% |
| Day-30 retention | Users active on day 30 / users who signed up | >15% |
| Monthly churn | Cancelled users / total active start of month | <5% |
| Net Revenue Retention | (MRR start + expansion - churn - contraction) / MRR start | >100% |

**Cohort analysis**: Run monthly. If day-7 retention drops >5 points week-over-week, trigger user interview sprint.

---

## Output Schema

`.devos/customer-dev.json`

```json
{
  "version": "1.0",
  "project": "",
  "interviews_this_week": 0,
  "total_interviews": 0,
  "nps_score": null,
  "nps_date": "",
  "segments": {
    "power_users": 0,
    "core_users": 0,
    "casual_users": 0,
    "at_risk": 0,
    "churned": 0
  },
  "top_requested_features": [],
  "beta_members": 0,
  "cab_members": 0,
  "retention": {
    "d1": null,
    "d7": null,
    "d30": null,
    "monthly_churn_pct": null,
    "nrr_pct": null
  },
  "pmf_signal": "none|weak|moderate|strong"
}
```

---

## Claude Kurallari

- Her sprint basinda `.devos/customer-dev.json` guncelle — interview sayisi ve NPS skoru dolu olmali
- Interview script'ten sapma — ozellikle "solution selling" yapma, sadece problem kesfet
- RICE skoru olmadan hicbir feature roadmap'e girmesin
- NPS < 40 iken scaling kampanyasi onerleme
- Churn analizi yapilmadan retention feature'i onceliklendirme — once sebebi bul
- CAB toplantisi ayarlanmadiysa quarterly reminder olustur
