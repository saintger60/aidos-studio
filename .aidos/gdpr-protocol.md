---
id: gdpr-protocol
title: GDPR / KVKK Protocol
triggers: [gdpr, kvkk, data protection, dsr, privacy, consent, data subject, kisisel veri, dpo]
domains: [compliance, privacy]
taskTypes: [audit, security-review]
weight: 8
---

# GDPR / KVKK Deep Protocol

## Lawful Bases for Processing
```
1. Consent (acik riza) — opt-in, specific, informed, revocable
2. Contract (sozlesme) — servis saglamak icin gerekli
3. Legal obligation (yasal zorunluluk) — vergi, muhasebe
4. Legitimate interest (mesru menfaat) — analytics (anonymized)
5. Vital interest (hayati cikar) — acil durum
6. Public interest (kamu yarari) — devlet servisleri
```

## DPIA (Data Protection Impact Assessment)
```
Gerekli oldugu durumlar:
- Buyuk olcekli profiling
- Otomatik karar verme (kredi skorlama, vb.)
- Hassas veri isleme (saglik, biyometrik)
- Buyuk olcekli izleme (CCTV, location tracking)

DPIA icermeli: veri akisi, risk analizi, onlemler, DPO onayi
```

## Consent Management
```
- Opt-in: checkbox bos baslayacak (pre-checked YASAK)
- Granular: her amac icin ayri consent (analytics != marketing)
- Revocable: kolayca geri alinabilir (ayarlar sayfasi)
- Recorded: consent timestamp + version + IP kaydi
- Renewed: policy degisince yeniden consent al
```

## Data Subject Rights Implementation
```
/api/v1/me/data-export    → Right to portability (72 saat icinde)
/api/v1/me/delete-request → Right to erasure (30 gun icinde)
/api/v1/me/data           → Right to access
/api/v1/me/consent        → Consent management
/settings/privacy          → UI: tum haklari kullanabilecegi sayfa
```

## Cookie Consent Implementation
```
Katmanlar:
  Zorunlu:   session, CSRF, auth → her zaman aktif
  Analytics: PostHog, GA4        → consent sonrasi
  Marketing: Facebook Pixel, vb. → consent sonrasi

Banner: ilk ziyarette goster, tercihler kaydet
Reject: tum opsiyonel cookie'leri ENGELLE (sadece banner gizleme YASAK)
```

## Claude Kurallari
1. User data topluyorsan → consent mekanizmasi ZORUNLU
2. Cookie/tracker → consent sonrasi yukle
3. Delete endpoint → cascade + backup cleanup + 3rd party bildirim
4. Analytics → anonymize veya consent al
5. Cocuk verisi → COPPA/GDPR Article 8 (13/16 yas siniri)
