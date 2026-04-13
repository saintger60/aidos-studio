---
id: research-repository-protocol
title: User Research Repository
triggers: [user research, research repo, user interview, research insights, dovetail]
domains: [ux]
taskTypes: [discovery, docs]
weight: 4
---

# User Research Repository Protocol

## Why a Research Repository

One-off interviews create institutional amnesia. A research repository means:
- Never re-interviewing to learn what you already know
- New hires onboard to customer context in days, not months
- Product decisions backed by citable evidence, not "I heard someone say..."
- Patterns across 10 interviews > insights from the latest 1

---

## Repository Structure

```
.devos/research/
  interviews/
    YYYY-MM-DD-[participant-id]-[segment].md
    e.g.: 2026-03-15-p042-smb-hr-manager.md
  surveys/
    YYYY-MM-DD-[survey-name]-results.md
  usability-tests/
    YYYY-MM-DD-[feature]-usability-test.md
  insights/
    themes/
      theme-onboarding-friction.md
      theme-reporting-needs.md
      theme-integration-requests.md
    INSIGHT-INDEX.md    ← master list of all tagged insights
```

---

## Interview Transcript Format

File: `.devos/research/interviews/2026-04-10-p051-smb-ops-director.md`

```markdown
---
participant_id: p051
date: 2026-04-10
interviewer: "@researcher-name"
segment: "SMB / Operations Director"
company_size: "50-200 employees"
tenure_as_customer: "6 months"
interview_type: "problem discovery | usability | churn | onboarding"
duration_minutes: 45
recording_url: "[Google Drive or Notion link]"
---

## Context
[2-3 sentences about participant's role, use case, company background]

## Questions + Responses

### Q: Walk me through how you handle [X] today.
**Response:** [Verbatim or close paraphrase]
**Observation:** [What was notable — hesitation, workaround, surprise]

### Q: What's most frustrating about your current process?
**Response:** ...

### Q: If you could change one thing about [product/process], what would it be?
**Response:** ...

## Key Insights
- [Insight 1 — one sentence, actionable]
- [Insight 2]

## Quotes (verbatim)
> "We spend 3 hours every Monday manually pulling this report. It's insane."

## Follow-up Actions
- [ ] Feature request logged: [link to issue]
- [ ] Share with Product team: @PM
```

---

## Insight Tagging System

Every insight gets tagged with:

```yaml
insight:
  id: "INS-0147"
  source: "interview/2026-04-10-p051"
  theme: "reporting-friction"       # main theme tag
  subtheme: "manual-export"
  severity: "critical | high | medium | low"
  confidence: "high | medium | low"  # how many sources confirm this?
  sources_count: 3                   # how many interviews mention this?
  segment: "SMB"
  quote: "We spend 3 hours every Monday manually pulling this report."
  implication: "Automated scheduled reports would save ~3h/week per SMB customer"
  linked_feature_request: "GH-#442"
  status: "open | in-progress | addressed | wont-fix"
```

---

## INSIGHT-INDEX.md Format

```markdown
# Insight Index — Last updated: YYYY-MM-DD

## By Theme

### onboarding-friction (12 insights)
| ID | Severity | Confidence | Sources | Summary |
|----|---------|-----------|---------|---------|
| INS-0023 | critical | high | 8 | First-run experience unclear without onboarding call |
| INS-0031 | high | medium | 4 | CSV import errors not recoverable without support |

### reporting-needs (8 insights)
| ID | Severity | Confidence | Sources | Summary |
|----|---------|-----------|---------|---------|
| INS-0147 | high | high | 5 | Manual export 3h/week pain for SMB ops |

### integration-requests (15 insights)
...
```

---

## Search + Retrieval

No special tooling needed. Use ripgrep from the repo root:

```bash
# Find all insights about a theme
rg "theme: reporting" .devos/research/

# Find all critical insights
rg "severity: critical" .devos/research/insights/

# Find interviews with a specific segment
rg "segment: SMB" .devos/research/interviews/

# Find all unaddressed insights
rg "status: open" .devos/research/insights/

# Find verbatim quotes about a feature
rg "scheduled reports" .devos/research/
```

---

## Integration with Customer Development Protocol

When a new interview is conducted:
1. Create transcript file in `interviews/` within 24h
2. Extract insights → tag and add to `INSIGHT-INDEX.md`
3. Cross-reference: does this contradict or confirm existing insights?
4. If insight has 3+ sources and is "high/critical" → flag in next sprint planning

When writing a PRD or feature spec:
```
Required section: "Research Evidence"
  - Link to ≥2 interview transcripts supporting the problem
  - Cite insight IDs from INSIGHT-INDEX.md
  - Segment affected: [SMB | Mid-market | Enterprise]
```

---

## Quarterly Insight Review

**When:** Last week of each quarter
**Who:** Product + Design + Growth
**Duration:** 2 hours

**Agenda:**
```
[0:00-0:20] Review new insights added this quarter (count, themes, segments)
[0:20-0:50] Are critical open insights addressed? If not, why?
[0:50-1:20] Patterns: What has changed from last quarter?
[1:20-1:50] Research gaps: What do we NOT know that we should?
[1:50-2:00] Plan next quarter's research questions
```

**Output:** Updated INSIGHT-INDEX.md + quarterly research report (1-pager)

---

## Participant Management

### Recruitment Panel
Maintain a list of customers/prospects willing to talk:
```yaml
# .devos/research/participant-panel.yaml (not committed to public repo)
- id: "p051"
  name: "Ayşe K."  # first name + initial only for privacy
  company_type: "SMB / Retail"
  segment: "Operations Director"
  last_interviewed: "2026-04-10"
  next_available_after: "2026-07-10"  # 90-day cooldown
  consent_on_file: true
  compensation_sent: true
  notes: "Very vocal, great for concept testing"
```

### Incentives
- B2B participants: Gift card or donation to charity of choice ($50-$100)
- Customers: Early access to new feature (often preferred over money)
- Churned customers: Higher incentive ($100+), harder to get

### KVKK / GDPR Compliance
- Written consent before recording
- Recordings stored in private, access-controlled drive
- Transcripts anonymized before sharing broadly
- Retention policy: raw recordings deleted after 12 months

---

## Output Schema

`.devos/insights.json`:
```json
{
  "schema_version": "1.0",
  "total_interviews": 0,
  "total_insights": 0,
  "last_updated": "",
  "themes": ["onboarding-friction", "reporting-needs", "integration-requests"],
  "critical_open_insights": 0,
  "research_cadence": "4_interviews_per_month",
  "quarterly_review": true,
  "participant_panel_size": 0,
  "repository_path": ".devos/research/"
}
```

---

## Claude Kurallari

- Interview sonrası 24 saat içinde transcript dosyası oluşturulmalı, bir hafta bekleme yok
- Her PRD en az 2 interview transcript'e link vermediyse eksik kabul edilir
- Aynı kişiyle 90 günden önce tekrar görüşme yapılmamalı (participant fatigue)
- Recordings saklamadan önce katılımcı onayı dosyada olmalı
- Quarterly insight review'u atlamak yasak — hafif versiyon (1h) bile olsa yapılmalı
- Insight'lara itiraz etmek için en az 3 farklı kaynak göster
