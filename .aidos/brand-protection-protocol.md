---
id: brand-protection-protocol
title: Brand Protection Protocol
triggers: [brand, logo, trademark, brand guidelines, visual identity, brand voice, marka]
domains: [design, governance]
taskTypes: [design, docs]
weight: 5
---

# Brand Protection Protocol

## Trademark Registration

### Turkey — TÜRKPATENT
**Process:**
1. Availability search: [epats.turkpatent.gov.tr](https://epats.turkpatent.gov.tr) (free)
2. Nice classification — identify your classes (software = 42, SaaS = 35+42)
3. Online application at epats.turkpatent.gov.tr (~2,500 TL per class, 2026)
4. Examination period: 3-6 months
5. Publication in Official Trademark Bulletin: 2 months opposition window
6. Registration certificate: Total 12-18 months

**Cost estimate (Turkey):**
```
Application fee (1 class): ~2,500 TL
Each additional class: ~1,800 TL
Attorney fee (optional): 5,000-15,000 TL
Total (2 classes, no attorney): ~5,000 TL
```

### USA — USPTO
**Process:**
1. Search at [tmsearch.uspto.gov](https://tmsearch.uspto.gov)
2. File TEAS Plus (online): $250/class
3. Use-based (1a) vs Intent-to-Use (1b) — use 1b if not yet selling in US
4. Total timeline: 18-24 months
5. Required: US attorney if applicant is outside the US

**Cost estimate (US):**
```
TEAS Plus (1 class): $250
Attorney fee: $1,500-$3,000
Total: ~$2,000-$3,500
```

### EU — EUIPO
- Single application covers all 27 EU countries
- Fee: €850 for 1 class (EUTM)
- Timeline: 6-12 months if no opposition

---

## Registration Priority Matrix

| Market | When to File | Priority |
|--------|-------------|---------|
| Turkey | Day 1 (it's your home market) | Critical |
| USA | When US revenue > $10K or US investor joins | High |
| EU | When EU expansion planned | Medium |
| UK | Post-Brexit, separate from EU | Low-Medium |

---

## Brand Asset Management

### Approved File Structure
```
.devos/brand/
  logo/
    primary/
      logo-primary-color.svg     ← Main usage
      logo-primary-color.png     ← 2x, 4x variants
      logo-primary-dark.svg      ← On dark backgrounds
      logo-primary-white.svg     ← For colored backgrounds
    secondary/
      logomark-only.svg          ← Icon without wordmark
      wordmark-only.svg          ← Text only
    exports/
      social-avatar-512.png
      favicon-32.png
      favicon-16.png
  colors/
    brand-colors.json
  typography/
    font-files/
    typography-spec.md
  templates/
    email-signature.html
    presentation-template.pptx
    letterhead.docx
```

### Brand Colors JSON
```json
{
  "brand": {
    "primary": "#1A1A2E",
    "secondary": "#16213E",
    "accent": "#0F3460",
    "cta": "#E94560",
    "text_primary": "#FFFFFF",
    "text_secondary": "#A8A8B3"
  },
  "usage": {
    "primary": "Main UI, headers",
    "accent": "Buttons, links, highlights",
    "cta": "Primary call-to-action only"
  }
}
```

### Logo Usage Rules
| DO | DON'T |
|----|-------|
| Use approved SVG files only | Rasterize or screengrab the logo |
| Maintain minimum clear space (= logo height / 4) | Place logo on busy backgrounds |
| Use white version on dark/photo backgrounds | Stretch or distort proportions |
| Scale proportionally | Change brand colors |
| Use approved color combinations | Add shadows, gradients, or effects |

---

## Domain Strategy

```
Primary:      yourcompany.com        ← Protect this above all
Market:       yourcompany.com.tr     ← Required for Turkey credibility
Redirects:    yourcompany.co         ← Common typo/alternative
              yourcompany.io         ← Register if tech product
              youcompany.com         ← Typo with missing letter
              yourcornpany.com       ← Common OCR typo
API/Dev:      api.yourcompany.com    ← Subdomain, no separate reg needed
```

**Domain registrar:** Namecheap (.com), NIC.TR (for .com.tr, Turkish citizen/entity required)

**Auto-renewal:** Enable on all domains. A lapsed domain = irreversible brand damage.

---

## Social Handle Strategy

Reserve on all platforms on day 1, even if you don't plan to use:

```
Twitter/X:   @yourcompany
LinkedIn:    linkedin.com/company/yourcompany
Instagram:   @yourcompany
TikTok:      @yourcompany
YouTube:     youtube.com/@yourcompany
GitHub:      github.com/yourcompany
Product Hunt: producthunt.com/@yourcompany
```

**Tool:** Namechk.com — check availability across 100+ platforms at once

---

## Brand Monitoring

### Automated (set up day 1)
```
Google Alerts:
  - "your company name"
  - "your product name"
  - "your domain.com"
  Frequency: Daily digest

Trademark Watch:
  - TÜRKPATENT: Manual search quarterly
  - TrademarkNow or CompuMark (paid, $50-200/mo): Automated watch
```

### Manual Quarterly Review
- [ ] Google search for brand variations
- [ ] App stores: search for similar names
- [ ] GitHub: search for repos using your name
- [ ] NPM/PyPI: check for package squatting
- [ ] Social: report impersonation accounts

---

## Cease and Desist Response

**When someone is using your brand:**
1. Document the infringement (screenshots, URLs, dates)
2. Assess severity: competitor impersonation > small blog > honest review
3. For clear infringement: send C&D via lawyer (template available from attorney)
4. For gray areas: friendly outreach first ("Hey, we noticed...")
5. Escalation: TÜRKPATENT complaint → Court injunction

**C&D Letter must include:**
- Your trademark registration number
- Specific infringing use with evidence
- Demand: stop use within 14 days
- Consequences: legal action if unresolved

---

## Copyright Basics

- Code: Copyright exists automatically at creation (register for litigation benefit)
- Content: Blog posts, documentation — automatic copyright
- Registration (US): copyright.gov — $45-65 per work
- Turkey: FSEK (Fikir ve Sanat Eserleri Kanunu) — automatic, registration via notary for evidence

---

## Output Schema

`.devos/brand-checklist.json`:
```json
{
  "schema_version": "1.0",
  "trademark": {
    "turkey": { "status": "pending", "application_date": "", "registration_no": "", "classes": [35, 42] },
    "us": { "status": "not_filed", "application_date": "", "registration_no": "" }
  },
  "domains": {
    "primary": "yourcompany.com",
    "registered": ["yourcompany.com", "yourcompany.com.tr"],
    "to_register": ["yourcompany.co"]
  },
  "social_handles_secured": ["twitter", "linkedin", "instagram", "github"],
  "brand_assets_location": ".devos/brand/",
  "monitoring_tools": ["google_alerts"],
  "last_audit": ""
}
```

---

## Claude Kurallari

- Logo kullanımından önce `.devos/brand/logo/` klasörüne bak, internetten indirme
- Domain registrations'ta auto-renewal MUTLAKA açık olmalı
- Yeni pazara girildiğinde marka tescili o pazarda ilk aksiyonlardan biri olmalı
- C&D alınırsa 48 saat içinde hukuki danışmana ilet, kendin yanıt verme
- Sosyal medya handle'ları ürün adı değişirse güncellenip yönlendirme ayarlanmalı
- Brand monitoring alert'lerini haftalık incele, ayda birden seyrek değil
