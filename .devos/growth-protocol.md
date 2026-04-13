---
id: growth-protocol
title: Growth Engineering Protocol
triggers: [growth, growth engineering, activation, retention, viral, referral, funnel]
domains: [process, experiments]
taskTypes: [feature, discovery]
weight: 5
---

# Growth Engineering Protocol

## Activation
```
"Aha Moment" — kullanicinin urunun degerini ilk farkettigin an:
  Slack: ilk mesaj gonderme
  Dropbox: ilk dosya yukleme
  Twitter: 5 kisi takip etme

Claude icin:
  - Her proje icin aha moment tanimla
  - Onboarding'i aha moment'e optimize et
  - Time-to-value'yu minimuma indir
```

## Retention
```
Retention cohort'lari:
  D1:  %40+ hedef (ilk gunun ertesi geldi mi)
  D7:  %20+ hedef
  D30: %10+ hedef

Retention araclari:
  - Push notification (notification-strategy.md)
  - Email digest (haftalik ozet)
  - Streak mechanic (gunluk giris serisi)
  - Progress indicator (tamamlanma yuzdeleri)
```

## Churn Prevention
```
Erken uyari sinyalleri:
  - 7 gun giris yok
  - Feature kullanimi dusus
  - Support ticket artisi
  - Payment method expired

Mudahale:
  - Winback email serisi (7, 14, 30 gun)
  - In-app "Seni ozledik" (dikkatli kullan — spam hissettirme)
  - Discount offer (churn riski yuksek kullanicilara)
  - Exit survey (neden ayriliyorsun?)
```

## Referral
```
Viral loop: kullanici → davet → yeni kullanici → davet → ...
K-factor = invites x conversion rate (K>1 = viral buyume)

Implementasyon:
  - Unique referral link (/invite/USER_CODE)
  - Double-sided incentive (davet eden + davetli kazanir)
  - Easy sharing (WhatsApp, copy link, QR)
  - Fraud prevention (same IP, fake accounts)
```

## Experiment Framework
```
Her growth deneyimi:
  1. Hypothesis: "X degisikligi Y metrigini Z% arttiracak"
  2. Metric: primary (conversion) + guardrail (error rate)
  3. Duration: min 2 hafta veya min 1000 sample
  4. Holdout: %10 kontrol grubu
  5. Decision: statistical significance (p<0.05)
  6. Ship or kill
```

## Claude Kurallari
1. Onboarding → aha moment'e optimize et
2. Liste/dashboard → streak veya progress mechanic dusun
3. User inactivity → winback email trigger
4. Yeni ozellik → A/B test ile ship et
5. Referral → kolay paylasim mekanizmasi
