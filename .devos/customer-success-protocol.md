---
id: customer-success-protocol
title: Customer Success Protocol
triggers: [customer success, cs, churn, nps, csm, health score]
domains: [process]
taskTypes: [docs]
weight: 3
---

# Customer Success Protocol

> Support'tan farkli. Support reaktif — musteri sorar, cevap verirsin.
> Customer Success proaktif — musteri sormadan once hareket edersin.

## Ne Zaman Ihtiyac Var

- 10+ aylik odeme yapan musterin varsa: ZORUNLU
- 50+ musterin varsa: ayri CS kisi hire et
- Net Revenue Retention (NRR) > %100 hedefliyorsan: kritik
- B2B SaaS ise: bu olmadan growth yapamazsin

## Health Score

Her musteri icin 0-100 arasi saglik skoru hesapla:

```json
{
  "customerId": "c_123",
  "healthScore": 72,
  "signals": {
    "loginFrequency": { "value": 4, "unit": "per_week", "score": 80 },
    "featureAdoption": { "value": 3, "unit": "of_5_core", "score": 60 },
    "supportTicketVolume": { "value": 2, "unit": "last_30d", "score": 85 },
    "paymentStatus": { "value": "current", "score": 100 },
    "usageTrend": { "value": "declining", "score": 40 },
    "npsScore": { "value": 8, "score": 80 }
  },
  "status": "healthy"
}
```

### Health Score Formulu
```
healthScore = weighted_average([
  loginFrequency * 0.2,
  featureAdoption * 0.25,
  supportVolume * 0.15,
  paymentStatus * 0.15,
  usageTrend * 0.15,
  nps * 0.1
])

>= 80  → Healthy (green)
60-79  → At Risk (yellow)
< 60   → Critical (red) — aninda mudahale
```

## Lifecycle Stages

```
1. ONBOARDING (ilk 30 gun)
   Hedef: "Aha moment" — ilk degerli action
   KPI: Activation rate (first key action within 7 days)
   Action: Welcome email sequence, setup call, success checklist

2. ADOPTION (30-90 gun)
   Hedef: 3+ core feature kullanimi
   KPI: Feature adoption rate
   Action: In-app guide, tutorial email, 1:1 training (high-value)

3. RETENTION (90+ gun)
   Hedef: Stable usage, minimal churn risk
   KPI: Monthly active usage, DAU/MAU ratio
   Action: QBR (Quarterly Business Review), product updates

4. EXPANSION (180+ gun)
   Hedef: Upsell to higher tier or expand seats
   KPI: NRR (Net Revenue Retention)
   Action: Usage review, ROI case, expansion offer

5. RENEWAL (contract end)
   Hedef: Multi-year lock-in
   KPI: Renewal rate
   Action: 60-day renewal conversation, discount for upgrade
```

## Churn Sinyalleri (Early Warning)

Health score'u drop eden davraniilar:

```
CRITICAL (7 gun icinde mudahale et):
  - Login yok (14 gun)
  - Payment failed + retry fail
  - Primary champion ayrildi (user deleted)
  - Usage %80+ dustu
  - Support ticket cozulmedi + escalation yok

HIGH (30 gun icinde):
  - Feature usage dustu (son 30 gun)
  - NPS score < 6 verdi
  - Cancel sayfasini ziyaret etti
  - Competitor aramasi (ayrildiysa tell-tale sign)

MEDIUM (QBR'da gundem):
  - New feature onerilerine cevap yok
  - Webinar/training'lere katilim yok
  - Slack/community'de inaktif
```

## QBR (Quarterly Business Review)

Yuksek degerli musterilerle (> $500/ay veya > 10 seat) her ceyrek bir gorusme:

```markdown
# QBR Template

## 1. Son 3 Ay (10 dk)
- Kullanim metrikleri (feature adoption, DAU)
- Ticket count, resolution time
- Achieved outcomes (projelerini listele)

## 2. ROI Hesabi (10 dk)
- Zaman tasarrufu
- Para tasarrufu  
- Yeni gelir
- "Aylik $X odediniz, size $Y tasarruf ettirdik"

## 3. Feedback (10 dk)
- Ne iyi gidiyor?
- Ne iyi gitmiyor?
- Hangi yeni ozellik isterdiniz?

## 4. Roadmap (10 dk)
- Sizi etkileyecek yeni ozellikler
- Beta programlarına katilim
- Yeni use case'ler

## 5. Expansion (10 dk) — sadece uygun musterilerde
- Daha fazla seat?
- Upgrade to higher tier?
- New team?
```

## Success Metrics (ekip icin)

```
Primary:
  NRR (Net Revenue Retention): hedef %110+
  Gross Retention Rate: hedef %90+
  Expansion Revenue: hedef MRR'in %20'si
  Time to First Value: hedef < 7 gun

Secondary:
  NPS: hedef > 50
  CSAT: hedef > 4.5/5
  Support CSAT: hedef > 4.7/5
  Activation Rate: hedef > %60 (ilk 30 gun)
```

## Araclar

- ChurnZero / Gainsight (enterprise, pahali)
- Planhat (orta olcek)
- Custom: PostHog + Intercom + internal dashboard (startup)

## .env.example
```
CS_TOOL_API_KEY=
CHURN_ALERT_SLACK_WEBHOOK=
QBR_REMINDER_EMAIL=
```

## Claude Kurallari

1. B2B SaaS project baslatirken → CS protocol'unu discovery'de aktif et
2. User analytics kurulumu zorunlu (health score icin data lazim)
3. Health score drop alerts → Slack/email notification
4. Churn risk yuksek → automated save flow (discount, call offer)
5. QBR'lari takvime ekle — 3 ay once hatirlaticilar kur
6. NRR > %100 olmayan proje ciddi sorunlu — kill/pivot dusunmeye degir
7. Onboarding flow'u olculebilir yap — activation rate key metric
