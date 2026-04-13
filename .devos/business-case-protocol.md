---
id: business-case-protocol
title: Business Case + Unit Economics
triggers: [business case, unit economics, roi, ltv, cac, payback, npv, financial model]
domains: [finance, process]
taskTypes: [discovery, docs]
weight: 5
---

# Business Case + Unit Economics Protocol

> "Bu projeyi yapmaya deger mi?" sorusu cevaplanmadan kod yazilmaz.

## Why This Matters

Her proje bir kaynak harcamasi demektir: developer zamani, sunucu maliyeti, firsat maliyeti.
Business case olmadan baslamak, harita olmadan denize acilmaktir. Bu protokol o haritalari zorunlu kilar.

---

## 1. Revenue Model Selection

Projede ilk cevaplanacak soru: **Para nereden gelecek?**

| Model | Ne Zaman Uygun | Ornek |
|---|---|---|
| Freemium | Network effect gerekiyorsa | Notion, Slack |
| Paid (flat) | B2B, clear value prop | Basecamp |
| Usage-based | Infra/API urunleri | Stripe, AWS |
| Tiered | Genis kullanici yelpazesi | GitHub, Linear |
| Marketplace | Iki tarafli pazar | Fiverr, App Store |

Secim gerekce ile belgelenmeli. "Freemium cunku herkes yapiyor" kabul edilmez.

---

## 2. Pricing Tiers Template

```
Free:    Bireysel, sinirli kullanim — kullanici kazanimi icin
Pro:     $X/ay — guclu kullanici, temel ozellikler
Team:    $X/kullanici/ay — takim ozellikleri, admin panel
Enterprise: Ozel fiyat — SSO, audit log, SLA, onboarding
```

**Fiyat belirleme kurali:** Fiyati maliyetten degil, **degerden** belirle.
Musteri ne kadar deger kiliyor? Rakiplerin fiyati nerede?

---

## 3. Unit Economics

### CAC (Customer Acquisition Cost)
```
CAC = Toplam Pazarlama + Satis Gideri / Yeni Musteri Sayisi
Hedef: CAC < LTV / 3
```

### LTV (Lifetime Value)
```
LTV = Ortalama Aylik Gelir x Ortalama Musteri Omru (ay)
LTV = ARPU / Churn Rate
Hedef: LTV > 3x CAC
```

### LTV:CAC Ratio
- **< 1:1** — Her musteriden zarar ediyorsun. Dur.
- **1:1 — 3:1** — Surdurulebilir degil. Fiyatla veya CAC'i dusurmeli.
- **3:1 — 5:1** — Saglikli. Buyume icin yatirim yapilabilir.
- **> 5:1** — Cok az pazarlama yapiliyor olabilir. Gaz ver.

---

## 4. Burn Rate + Runway

```
Aylik Burn Rate = Giderler - Gelirler
Runway (ay) = Kasa Bakiyesi / Aylik Burn Rate
```

**Kural:** Runway < 6 ay ise yeni ozellik ekleme, geliri artir veya gideri kes.
**Hedef:** Her zaman 12+ ay runway.

---

## 5. Break-Even Analysis

```
Break-Even (musteri) = Sabit Giderler / (Fiyat - Degisken Maliyet)
Break-Even (ay) = Kac ayda gelir >= gider?
```

Projeksiyona girmeden break-even musteri sayisi bilinmeli.

---

## 6. Revenue Projections

Her projeksiyon uc senaryo icermeli:

| Senaryo | Varsayim | Ay 6 | Ay 12 | Ay 24 |
|---|---|---|---|---|
| Konservatif | Dusuk buyume, yuksek churn | $X | $X | $X |
| Gercekci | Sektore gore benchmark | $X | $X | $X |
| Iyimser | Viral buyume, dusuk churn | $X | $X | $X |

**Uygulama:** Excel/Google Sheets modeli zorunlu. "Kafadan tahmin" kabul edilmez.

---

## 7. Payment Collection

| Secenek | Ne Zaman | Not |
|---|---|---|
| Stripe | Global, kart odeme | KVKK uyumlu, DPA gerekli |
| Iyzico | Turkiye odakli | 3D Secure zorunlu |
| Manuel fatura | Enterprise, buyuk anlasma | 30-60 gun vade riski |
| Paddle | SaaS, vergi yonetimi | Merchant of Record |

---

## 8. Output: .devos/business-case.json

```json
{
  "project": "string",
  "revenue_model": "freemium|paid|usage|tiered|marketplace",
  "pricing": {
    "free_tier": { "price": 0, "limits": {} },
    "pro_tier": { "price_monthly": 0, "price_annual": 0, "features": [] },
    "team_tier": { "price_per_seat": 0, "features": [] },
    "enterprise_tier": { "price": "custom", "features": [] }
  },
  "unit_economics": {
    "target_cac": 0,
    "target_ltv": 0,
    "ltv_cac_ratio": 0,
    "target_churn_monthly_pct": 0
  },
  "burn_rate": {
    "monthly_expenses": 0,
    "monthly_revenue_current": 0,
    "runway_months": 0
  },
  "breakeven": {
    "customers_needed": 0,
    "estimated_month": 0
  },
  "projections": {
    "conservative": { "m6": 0, "m12": 0, "m24": 0 },
    "realistic": { "m6": 0, "m12": 0, "m24": 0 },
    "optimistic": { "m6": 0, "m12": 0, "m24": 0 }
  },
  "payment_provider": "stripe|iyzico|paddle|manual",
  "last_updated": "ISO8601"
}
```

---

## Claude Kurallari

1. `.devos/business-case.json` doldurmadan hicbir yeni feature planlamasi yapma.
2. LTV:CAC ratio < 3:1 ise pricing stratejisini sorgula ve notla.
3. Runway < 6 ay ise yeni ozellik onerisi yapma, gelir artirici cozumler one cikar.
4. Revenue modeli "henuz belli degil" ise proje planlama toplantisini blokla.
5. Fiyat onerisini maliyet + margin ile degil, musteri degeri + rekabet analizi ile destekle.
6. Her sprint'te burn rate ve runway'i guncelle — eskimis veri gormezden gelme.
7. Break-even musteri sayisi proje README'sine yaz — takimin gormesi gerekiyor.
