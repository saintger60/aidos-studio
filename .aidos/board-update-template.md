---
id: board-update-template
title: Board Update Template
triggers: [board update, investor update, board deck, metrics report]
domains: [finance]
taskTypes: [docs]
weight: 2
---

# Board Update Template

## Monthly Investor Email (1 Page Max)

**When:** 1st–5th of every month
**To:** All investors (bcc to keep emails private between investors)
**From:** Founder/CEO — personal, first-person voice
**Length:** 300–500 words in email body. Longer = less read.

---

### Email Template

```
Subject: [Company] — [Month Year] | MRR: $XX,XXX (+X% MoM) | Runway: X mo

Hi [Investor Name / "all"],

[ONE sentence intro — the month in one line]
"March was our best sales month — we crossed $50K MRR and closed 3 enterprise accounts."

## Highlights
- [Metric beat or milestone] — include a number
- [Product win or customer story]
- [Team / operational win]

## Lowlights
- [What didn't go well — be specific, not vague]
  → What we're doing about it: [concrete action]
- [Second challenge if relevant]

## Key Metrics
MRR:          $XX,XXX  (+X% vs last month)
ARR:          $XXX,XXX
New MRR:      $X,XXX   (X new customers)
Churned MRR:  $X,XXX   (X% churn)
Burn Rate:    $XX,XXX/month
Cash:         $XXX,XXX
Runway:       XX months
Customers:    XXX
CAC:          $XXX (blended)
LTV:          $X,XXX
NPS:          XX

## Asks
1. [Specific: "Intro to Emre at Accel — you mentioned you knew him?"]
2. [Specific: "Anyone who's done SOC 2 quickly and cheaply?"]
3. [Optional: strategic advice question]

[Signature]
[Name]
[Title] @ [Company]
[Phone — for urgent outreach]
```

---

## Metrics Reference: What to Always Include

| Metric | Formula | Why It Matters |
|--------|---------|---------------|
| **MRR** | Sum of all monthly recurring revenue | Core health signal |
| **ARR** | MRR × 12 | Investor language |
| **Net MRR Growth** | (New + Expansion) - (Churned + Contraction) | Quality of growth |
| **Gross Margin** | (Revenue - COGS) / Revenue | Business model health |
| **Burn Rate** | Monthly cash spent (net) | Urgency signal |
| **Runway** | Cash / Burn Rate | Months to zero |
| **CAC** | Sales+Mktg spend / New customers acquired | Efficiency |
| **LTV** | ACV × Gross Margin × Avg Customer Life | Unit economics |
| **LTV:CAC Ratio** | LTV / CAC | Target: >3x |
| **NPS** | % Promoters - % Detractors | Customer love |
| **Churn Rate** | Churned MRR / Prior month MRR | Retention |

---

## Ask Format — Good vs Bad

| Bad Ask | Good Ask |
|---------|---------|
| "Any intros to VCs?" | "Intro to Cem Sertoglu at Earlybird — you're connected on LinkedIn" |
| "Help with hiring" | "Intro to a great VP Sales who's done $0→$5M ARR before?" |
| "Advice on pricing" | "We're choosing between usage-based and flat fee — 30 min call?" |
| "Let us know if you can help" | Nothing — only add asks you actually need |

---

## Handling Bad News

**Rule: Never hide bad news from investors.**

Template for a difficult month:
```
## Lowlights
- We lost our biggest customer (Acme, $5K MRR). Reason: their budget freeze, not product.
  → Impact: MRR drops from $48K to $43K
  → Action: Accelerating pipeline with 3 similar-sized companies, 2 demos this week
  → Timeline: expect to recover by June

I'm available to discuss any questions on a call — [calendar link]
```

**Why transparency matters:**
- Investors find out anyway (their other portfolio companies talk)
- Trust = future capital, board support, intros
- Hiding = the worst outcome. Flagging early = problem-solver CEO signal

---

## Board Deck Structure (Formal Meetings)

For companies with a formal board (usually Series A+):

| Slide | Content | Duration |
|-------|---------|---------|
| 1 | Executive summary (metrics dashboard) | 5 min |
| 2 | Highlights + Lowlights | 5 min |
| 3-4 | Financial review (P&L, cash, ARR bridge) | 10 min |
| 5-6 | Sales + pipeline review | 10 min |
| 7 | Product roadmap + progress | 5 min |
| 8-9 | Strategic discussion (1-2 topics) | 20 min |
| 10 | Hiring plan + team | 5 min |
| 11 | Action items from last meeting | 5 min |
| — | Open discussion | 15 min |

**Send deck 48h before meeting. No surprises.**

---

## Board Meeting Agenda Template

```markdown
# Board Meeting — [Company] — [Date]

Time: 2 hours
Location / Zoom: [link]

Attendees: [Board members] + [CEO] + [Optional: CFO, VP Sales]

## Agenda
[0:00] Welcome + prior action items review (CEO, 5 min)
[0:05] Financial update (CEO/CFO, 15 min)
[0:20] Business update — sales, product, team (CEO, 20 min)
[0:40] Strategic discussion: [Topic 1] (Board, 25 min)
[1:05] Strategic discussion: [Topic 2] (Board, 20 min)
[1:25] Open items / CEO asks (15 min)
[1:40] Action items capture + next meeting (5 min)
[1:45] Executive session (board only, 15 min)

## Pre-reads (due 48h before)
- [ ] Monthly metrics report
- [ ] Financial statements (P&L, cash flow)
- [ ] Board deck (PDF)
- [ ] Prior meeting minutes
```

---

## Example: Good vs Bad Update

**Bad update (never write this):**
> "Things are going well! Team is growing and customers are happy. We expect to grow next quarter."

**Good update:**
> "March: $52,400 MRR (+8.3% MoM). Closed 4 new customers (avg ACV: $14K). Lost 1 customer (budget cut). Burn: $38K. Runway: 14 months. Pipeline strong — 8 qualified demos in April. Biggest risk: hiring — 2 senior eng roles open 60+ days."

---

## Output Files

`/Users/saintger/devos/.devos/investor-updates/2026-04.md`:
```markdown
# Investor Update — April 2026

**Date sent:** 2026-05-05
**MRR:** $XX,XXX | **Runway:** XX months

## Highlights
- [Fill in]

## Lowlights
- [Fill in]

## Metrics
| Metric | Apr 2026 | Mar 2026 | MoM |
|--------|---------|---------|-----|
| MRR | | | |
| ARR | | | |
| Customers | | | |
| Burn | | | |
| Runway | | | |

## Asks
1.
2.
```

---

## Claude Kurallari

- Update gönderilmeden önce tüm metrik satırları doldurulmuş olmalı, boş hücreli email gönderme
- "Lowlights" bölümü zorunlu — boş bırakmak yasak, iyi ay yoksa "no major issues" yaz ama kısa tut
- Bcc listesini her göndermede kontrol et, yanlış kişiye gitmesin
- Board deck 48 saat önceden gönderilmeli, toplantıda ilk kez görme yaşatma
- Ask'lar spesifik kişi veya kaynak içermeli, genel "please help" formatı kullanma
- Update arşivi `.devos/investor-updates/YYYY-MM.md` formatında saklanmalı
