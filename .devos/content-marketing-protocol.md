---
id: content-marketing-protocol
title: Content Marketing Protocol
triggers: [content marketing, blog, seo content, content strategy, editorial]
domains: [process]
taskTypes: [docs]
weight: 3
---

# Content Marketing Protocol

## Content Calendar Management

### Monthly Planning (last week of prior month)
```
Week -1: Review analytics, identify top/bottom performers
Week -1: Keyword research pulse (new opportunities, seasonality)
Week -1: Assign briefs for next 4 weeks
Week 0:  Freeze calendar — no changes after Monday of publish week
```

### Weekly Execution Rhythm
| Day | Activity |
|-----|---------|
| Monday | Finalize drafts due this week, send for edit |
| Tuesday | Publish Tuesday piece (best open rates) |
| Wednesday | Newsletter draft ready for review |
| Thursday | Newsletter send (8am local time) |
| Friday | Review week's performance, brief next week's content |

---

## Editorial Workflow

```
Brief (Day 1)
  ↓
Outline approved by editor (Day 2-3)
  ↓
First draft (Day 4-6)
  ↓
Edit: structure + facts + SEO (Day 7-8)
  ↓
Copy edit: grammar + style (Day 8-9)
  ↓
CMS upload + SEO metadata (Day 9)
  ↓
Publish (Day 10)
  ↓
Distribute: newsletter, social, community (Day 10-11)
  ↓
Performance check at 7 days + 30 days
```

### Content Brief Template
```yaml
title: "[Working title]"
target_keyword: "[Primary keyword]"
secondary_keywords: ["kw1", "kw2", "kw3"]
search_intent: "informational | commercial | transactional"
target_persona: "[ICP segment]"
word_count: 1500
cta: "[What should reader do after reading?]"
internal_links: ["[related article 1]", "[related article 2]"]
deadline_draft: "YYYY-MM-DD"
assigned_to: "@writer"
```

---

## Keyword Strategy

### Tier Structure
| Tier | Type | Volume | Difficulty | Purpose |
|------|------|--------|-----------|---------|
| 1 | Head terms | 10K-100K/mo | High (60-80) | Brand awareness, long-term |
| 2 | Mid-tail | 1K-10K/mo | Medium (30-60) | Qualified traffic |
| 3 | Long-tail | 100-1K/mo | Low (<30) | Conversion traffic |

**Example for a B2B SaaS HR tool:**
- Head: "HR software" (90K, difficulty 78) — write pillar, expect 12+ months
- Mid-tail: "employee onboarding software" (8K, difficulty 45) — target quarter 2
- Long-tail: "employee onboarding checklist template" (900, difficulty 22) — write now, rank in 60 days

### Topic Cluster Structure
```
PILLAR: "Employee Onboarding Guide" (3000+ words)
  ├── Supporting: "New hire first day checklist"
  ├── Supporting: "Remote employee onboarding best practices"
  ├── Supporting: "Onboarding vs orientation: what's the difference"
  ├── Supporting: "How to measure onboarding success"
  └── Supporting: "Employee onboarding software comparison"
```
All supporting articles link back to pillar. Pillar links to all supporting.

---

## Content Performance Metrics

| Metric | Tool | Target |
|--------|------|--------|
| Organic traffic | Google Search Console | +15% MoM |
| Keyword rankings (top 10) | Ahrefs | +5 new top-10/mo |
| Time on page | GA4 | > 3 minutes |
| Bounce rate | GA4 | < 65% |
| Conversion rate (content → signup) | GA4 | > 0.5% |
| Newsletter subscribers | Beehiiv/Substack | +X/week |
| Backlinks acquired | Ahrefs | +5/mo organic |

---

## Newsletter Program

### Setup
- **Tool:** Beehiiv (best for B2B growth + monetization), Substack (audience-first), Ghost (owned)
- **Frequency:** Weekly (Tuesday) for active content programs; biweekly minimum
- **Segments:**
  - Free subscribers (general audience)
  - Trial users (product-focused content)
  - Customers (retention + upsell content)
  - Churned users (win-back sequence)

### Newsletter Structure (B2B)
```markdown
Subject: [Number or "How to"] [Specific Outcome] | [Company] Weekly

## [Hook: one counterintuitive insight or stat]

[2-3 paragraphs body]

## This week's best resources
- [Link 1: external, relevant to ICP]
- [Link 2: your own content]
- [Link 3: tool or framework]

## [CTA — one per email]
[Button: Start free trial / Read the full guide / Book a demo]

---
Sent to [X] readers | [Unsubscribe] | [Manage preferences]
```

### A/B Subject Lines
Test one variable at a time. Run 4h with 20% of list, send winner to 80%.
- Variable A: Question ("Are you wasting 3 hours a week on X?")
- Variable B: Number ("5 ways to reduce X by 40%")
- Variable C: How-to ("How to fix [common problem] in 10 minutes")

---

## Content Repurposing Workflow

```
Blog Post (1500 words)
  → Twitter/X thread (10 tweets, key insights)
  → LinkedIn article (500 words, professional angle)
  → Newsletter section (300 words, direct value)
  → Short video script (TikTok/Reels, 60 sec, hook + insight)
  → Podcast talking points (if you have a show)
  → Infographic (visual version of key stat/process)
```

**Rule:** Write the long-form first. Repurpose down, never up.

---

## Guest Posting + Backlink Strategy

### Target Tiers
| Tier | Domain Rating | Strategy |
|------|-------------|---------|
| A | DR 70+ | Guest post pitch, 3-6 month relationship first |
| B | DR 40-70 | Guest post or data partnership |
| C | DR 20-40 | Link insertion in relevant existing article |

### Guest Post Pitch Template
```
Subject: Guest post idea for [Site Name]: "[Proposed Title]"

Hi [Editor name],

I've been reading [Site Name] for [X months] — specifically enjoyed [specific article].

I write for [Your Company] and would like to contribute:

"[Title]: [What readers will learn in one sentence]"

This fits your audience because [specific reason].
I'll write 1,500-2,000 words, include original data from [our research/dataset].

Past work: [2-3 published links with traffic/DR if possible]

Worth a short email? Happy to send an outline first.

[Name]
```

---

## Tool Stack

| Category | Recommended Tool | Cost/mo |
|---------|----------------|---------|
| SEO research | Ahrefs | $99-$399 |
| CMS | Ghost (self-hosted) | $0 (hosting ~$10) |
| Newsletter | Beehiiv | $0-$99 |
| Social scheduling | Buffer | $15-$100 |
| Analytics | GA4 + Search Console | Free |
| Design | Canva Pro | $13 |

---

## Output Schema

`.devos/content-calendar.json`:
```json
{
  "schema_version": "1.0",
  "publish_cadence": "2x_per_week",
  "newsletter_cadence": "weekly",
  "newsletter_tool": "Beehiiv",
  "seo_tool": "Ahrefs",
  "cms": "Ghost",
  "target_monthly_organic_traffic": 5000,
  "active_pillar_topics": [],
  "editorial_workflow_stages": ["brief","outline","draft","edit","copy_edit","cms","publish","distribute"],
  "performance_review_cadence": "weekly"
}
```

---

## Claude Kurallari

- Her içerik parçasının önce keyword brief'i hazırlanmalı, keyword araştırması olmadan draft başlatma
- Publish'ten önce internal link en az 2 adet olmalı
- Newsletter'da her mailin tek bir CTA'sı olmalı, birden fazla CTA açık oranı düşürür
- A/B test sonucunu kaydet, sezgisel kararla geçersiz kılma
- Aylık en az 1 pillar content + 4 supporting article hedefi — ikisi de yoksa SEO yavaşlar
- Backlink kazanılan her link Ahrefs'te takip edilmeli ve kayıt altına alınmalı
