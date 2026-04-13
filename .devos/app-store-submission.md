---
id: app-store-submission
title: App Store Submission Protocol
triggers: [app store, play store, submission, review, testflight, internal testing, publish]
domains: [mobile, release]
taskTypes: [infra-setup, docs]
weight: 5
---

# App Store Submission Protocol

## Pre-Submission Checklist
- [ ] All placeholder content removed; no "Lorem Ipsum"
- [ ] Crash-free on latest iOS/Android versions (test on physical device)
- [ ] Privacy policy URL live and accessible
- [ ] Age rating set correctly; content flags accurate
- [ ] IAP items have descriptions; restore purchase flow tested
- [ ] No references to competitor platforms (e.g., "available on Android")
- [ ] App does not request login before demonstrating value (App Store rule)

## App Store (iOS) Metadata
- Title: max 30 chars; include primary keyword naturally
- Subtitle: max 30 chars; secondary keyword placement
- Description: first 3 lines are above the fold — make them convert
- Keywords field: 100 chars; comma-separated, no spaces; no repeating title words
- What's New: plain language, user-facing; reference version number
- Screenshots: required sizes — 6.9" (iPhone 16 Pro Max), 6.5", 5.5"; optional iPad
- Preview video: max 30s, starts with the best feature

## Play Store Metadata
- Short description: 80 chars; hook + top keyword
- Full description: 4000 chars; first paragraph shown without expansion
- Feature graphic: 1024x500px; no text near edges (cropped on devices)
- Screenshots: min 2, max 8 per device type; phone required
- Content rating: complete IARC questionnaire accurately

## ASO Keywords
- Research with AppFollow, Sensor Tower, or MobileAction
- Target mid-competition keywords (volume 30-70 range)
- iOS: keywords field + title + subtitle are indexed
- Android: title + short desc + long desc (first 1000 chars weighted most)
- Refresh keywords every 60 days based on ranking data

## Rejection Prevention
| Common Rejection Reason | Fix |
|---|---|
| Guideline 2.1 — App Completeness | No placeholder text/images, all flows functional |
| Guideline 4.3 — Spam | Unique functionality, not a web wrapper |
| Guideline 5.1.1 — Privacy | All data collection disclosed in Privacy Nutrition Label |
| Guideline 3.1.1 — In-App Purchase | Digital goods must use IAP; no external payment links |
| Guideline 1.4.3 — Physical Harm | Avoid crisis triggers without safety resources |

## Review Timeline
- App Store: ~24-48h standard; expedite available for critical bugs
- Play Store: new apps 7 days; updates ~3 days
- Submit updates at least 10 days before a marketing campaign

## Claude Kurallari
- Metadata'yi her release'de guncelle — eski "What's New" birak
- Privacy Nutrition Label'i yeni veri tipi eklenince guncelle
- Screenshot'lari yeni UI degisikliginde yenile; eski UI ile submit etme
- Expedited review'i gercek bug fix disinda kullanma
