---
id: analytics-protocol
title: Data & Analytics Protocol
triggers: [analytics, tracking, events, amplitude, mixpanel, segment, posthog, ga4, event tracking]
domains: [data, frontend]
taskTypes: [feature, infra-setup]
weight: 7
---

# Data & Analytics Protocol

## Event Tracking Plan

### Standard Events (Her Projede)
```json
{
  "events": {
    "page_view": { "properties": ["page_path", "referrer", "utm_source"] },
    "sign_up": { "properties": ["method", "source"] },
    "login": { "properties": ["method"] },
    "logout": {},
    "error": { "properties": ["error_code", "page_path"] },
    "feature_used": { "properties": ["feature_name", "context"] },
    "button_click": { "properties": ["button_id", "page_path"] },
    "form_submit": { "properties": ["form_name", "success"] },
    "search": { "properties": ["query", "results_count"] },
    "purchase": { "properties": ["amount", "currency", "items_count"] }
  }
}
```

### Event Naming Convention
```
snake_case, verb_noun format:
  view_page, click_button, submit_form, start_trial
  complete_onboarding, upgrade_plan, export_data

ASLA:
  clickButton, ButtonClicked, btn_clk
```

### Properties Convention
```
snake_case, descriptive:
  page_path, user_id, session_id, device_type
  utm_source, utm_medium, utm_campaign

ASLA kisisel veri:
  email, full_name, phone_number, ip_address
  (GDPR: anonymize veya consent ile)
```

## Analytics SDK Setup

| Platform | Service | Package |
|----------|---------|---------|
| Web | PostHog / Mixpanel / GA4 | posthog-js / mixpanel / @analytics |
| React Native | PostHog | posthog-react-native |
| Flutter | PostHog | posthog_flutter |
| Backend | PostHog | posthog-node |

### Privacy-First Setup
```typescript
// Analytics SADECE consent sonrasi yuklenir
if (userConsent.analytics) {
  initAnalytics({
    apiKey: process.env.ANALYTICS_KEY,
    autocapture: false,  // ASLA otomatik yakalama
    persistence: 'localStorage',
    ip: false,           // IP kaydetme
  });
}
```

## A/B Testing Framework

### Setup
```
1. Feature flag sistemi (DevOS feature-flags.mjs)
2. Variant assignment (user_id hash based)
3. Event tracking (variant + outcome)
4. Analysis (conversion rate per variant)
```

### Test Tanimlama
```json
{
  "experiment": "new_checkout_flow",
  "variants": {
    "control": { "weight": 50, "description": "Current checkout" },
    "treatment": { "weight": 50, "description": "New checkout" }
  },
  "metric": "purchase_completed",
  "minimumSampleSize": 1000,
  "duration": "14 days"
}
```

## Conversion Funnel

### Standard Funnels
```
Onboarding:  landing -> signup -> email_verify -> profile_complete -> first_action
Purchase:    view_product -> add_to_cart -> checkout_start -> payment -> purchase
Engagement:  login -> feature_used -> session_end (duration > 5min = engaged)
```

## .env.example'a Eklenecekler
```
ANALYTICS_KEY=
ANALYTICS_ENABLED=false
AB_TEST_ENABLED=false
POSTHOG_HOST=https://app.posthog.com
```

## Claude Kurallari
1. Yeni sayfa -> page_view event ZORUNLU
2. Yeni buton (CTA) -> click event ZORUNLU
3. Yeni form -> submit event + success/fail ZORUNLU
4. Analytics kodu -> consent check ZORUNLU
5. Kisisel veri -> ASLA event property olarak gonderme
