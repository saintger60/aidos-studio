---
id: multi-region-tax
title: Multi-Region Data Residency + Tax + Currency
triggers: [data residency, multi region, tax engine, vat, multi currency, fx, tax calculation, regional]
domains: [compliance, finance, infrastructure]
taskTypes: [feature, infra-setup]
weight: 5
---

# Multi-Region Data Residency + Multi-Tax Engine + Multi-Currency

## Multi-Region Data Residency

### Neden?

- **GDPR** (EU) — EU verisi EU'da saklanır (ya da uygun transfer mekanizması)
- **PIPL** (Çin) — kritik veri Çin'de kalır, transfer approval gerekir
- **LGPD** (Brezilya) — Brezilyalı kullanıcı verisi
- **DPDP Act** (Hindistan 2023) — hassas veri lokalizasyon
- **Rusya 242-FZ** — Rus vatandaşı verisi Rusya'da

### Schrems II (EU-US)

2020 ECJ kararı: Privacy Shield geçersiz. EU→US transfer için:
- SCC (Standard Contractual Clauses) 2021 versiyonu
- TIA (Transfer Impact Assessment)
- Ek koruma (encryption, pseudonymization)

```typescript
// WRONG — tek global DB, EU user US'de saklanıyor
const user = await globalDb.users.insert(data);

// RIGHT — region bazlı sharding
const region = resolveRegion(ctx.locale, ctx.ipCountry, user.preferences);
const db = regionDbs[region]; // eu-west, us-east, ap-south
await db.users.insert({ ...data, region });
// Cross-region replication sadece non-PII metadata'sı
```

### Regional deployment pattern'leri

```
eu-west-1 cluster        → EU users only (Frankfurt/Ireland)
us-east-1 cluster        → US users
ap-south-1 cluster       → India (DPDP)
cn-north-1 cluster       → Çin (ICP license + ayrı stack)
global edge (CF/Fastly)  → static + cache, PII yok
```

Çin için: **ICP lisansı** olmadan domain host edilemez. Ayrı stack ve takım.

## Multi-Currency

### Saklama kuralları

```typescript
// WRONG — float, tek currency
const amount: number = 19.99; // floating point hatası
const column = "amount_usd"; // herkes USD'ye çevrili sanılıyor

// RIGHT — minor units integer + currency code
interface Money {
  amountMinor: bigint; // 19.99 USD → 1999n
  currency: "TRY" | "USD" | "EUR" | "GBP" | "JPY";
}

// DB kolon
// amount_minor BIGINT NOT NULL
// currency CHAR(3) NOT NULL
```

Referans: `core/finance/money-arithmetic.md`

### Conversion

- **Eagerly convert yapma** — native currency sakla, display'de çevir
- Historical FX rate'lar da sakla (fatura için lazım)
- Rounding: banker's rounding (IEEE 754 round half to even)

```typescript
// Display sırasında çevir
function displayMoney(m: Money, displayCurrency: string, fx: FxTable): string {
  if (m.currency === displayCurrency) return format(m);
  const rate = fx.get(m.currency, displayCurrency, new Date());
  const converted = (m.amountMinor * rate) / 10000n; // 4 decimal rate
  return format({ amountMinor: converted, currency: displayCurrency });
}
```

## Multi-Tax — Cehennem

### EU VAT

- **B2C**: alıcının ülkesi rate'i (Almanya %19, Fransa %20, Macaristan %27)
- **B2B**: reverse charge (seller VAT eklemez, buyer kendi öder)
- **OSS (One-Stop Shop)**: tek kayıt ile tüm AB ülkelerine satış
- **IOSS**: düşük değer ithalat

```typescript
async function calcVat(order: Order, buyer: Buyer): Promise<Tax> {
  if (buyer.isBusiness && await validVatId(buyer.vatId)) {
    // Reverse charge — rate 0, fatura notu zorunlu
    return { rate: 0, note: "Reverse charge — VAT to be accounted by recipient" };
  }
  const rate = euVatRates[buyer.country]; // destination principle
  return { rate, amountMinor: order.netMinor * BigInt(rate) / 100n };
}
```

### US Sales Tax

- Eyalet + county + city + district → **10.000+ farklı rate**
- **Nexus** — satıcının vergi yükümlülüğü (physical/economic nexus)
- **Wayfair v. South Dakota (2018)** — economic nexus yasal
- Eşikler eyaletten eyalete değişir ($100K / 200 transaction tipik)

→ Kendi hesaplama yok. **Tax engine kullan**: Avalara, TaxJar, Stripe Tax.

### GST

- **Hindistan**: CGST + SGST + IGST (intra-state / inter-state)
- **Avustralya**: %10 flat
- **Kanada**: GST + PST (eyalet farkı, Quebec QST)

### Tax Engines

```typescript
// Stripe Tax ile otomatik
const session = await stripe.checkout.sessions.create({
  line_items: [{ price: priceId, quantity: 1 }],
  mode: "payment",
  automatic_tax: { enabled: true },
  customer_update: { address: "auto" },
  customer: customerId,
});
// Stripe destination country + product tax code'a göre doğru oran uygular
```

## Tax Invoice Zorunluluğu

| Ülke | Gereklilik |
|---|---|
| EU | VAT ID, seller/buyer details, VAT amount breakdown, sequential invoice no |
| Brezilya | NFe (electronic invoice), hükümet sistemine gönder |
| Meksika | CFDI (SAT onayı) |
| İtalya | SDI (Sistema di Interscambio) |
| Türkiye | e-Fatura / e-Arşiv (GİB) |

```typescript
// Invoice number sequential, boşluk olamaz
async function nextInvoiceNumber(year: number): Promise<string> {
  const seq = await db.invoiceSequences.increment(year);
  return `INV-${year}-${String(seq).padStart(6, "0")}`;
}
```

## Locale-Aware Formatting

```typescript
// Tarih
new Intl.DateTimeFormat("tr-TR").format(new Date()); // "15.01.2024"
new Intl.DateTimeFormat("en-US").format(new Date()); // "1/15/2024"
new Intl.DateTimeFormat("de-DE").format(new Date()); // "15.1.2024"

// Sayı
new Intl.NumberFormat("tr-TR").format(1234.56); // "1.234,56"
new Intl.NumberFormat("en-US").format(1234.56); // "1,234.56"

// Currency
new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" })
  .format(1234.56); // "₺1.234,56"

// Göreli zaman
new Intl.RelativeTimeFormat("tr-TR", { numeric: "auto" })
  .format(-1, "day"); // "dün"
```

## Pricing Strategy

- Geo-IP ile kullanıcının currency'sini **tahmin et**, ama override izni ver
- Psikolojik pricing her pazara özel: $9.99 vs ¥999 vs ₺199
- PPP (Purchasing Power Parity) indirimi bazı SaaS ürünlerde (Notion, JetBrains)

## Arşivleme

| Jurisdiction | Minimum saklama |
|---|---|
| EU VAT | 10 yıl |
| ABD Federal | 7 yıl (IRS) |
| Türkiye | 10 yıl (VUK) |
| Brezilya | 5 yıl |

Immutable archive (WORM storage, S3 Object Lock) kullan.

## Ters Örnek

```
WRONG:
  - Tek "amount_usd" kolonu, tek %20 VAT
  - EU user'lar US bölgesinde saklanıyor
  - Fatura sequential değil, numara atlıyor
  → GDPR ceza + vergi denetimi fail + müşteri kaybı

RIGHT:
  - amount_minor + currency per row
  - Region sharding (eu/us/ap)
  - Tax engine (Stripe Tax / Avalara)
  - Sequential invoice no, 10 yıl WORM archive
  - Intl.NumberFormat locale-aware UI
```

## Claude Kurallari

- Para **her zaman** minor unit integer + currency code ile saklanır
- Eagerly currency conversion **yok** — native sakla, display'de çevir
- EU kullanıcı verisi EU bölgesinde kalır — cross-border transfer SCC + TIA
- Kendi vergi hesaplaman **yok** — Stripe Tax / Avalara / TaxJar kullan
- Fatura numaraları **sequential**, boşluk yok, audit için kritik
- Tarih/sayı/currency format için **Intl API** kullan, hardcoded format YOK
- Çin operasyonu için ICP lisansı + ayrı stack — gözardı etme
- Vergi faturaları 7–10 yıl (jurisdiction) immutable archive (WORM)
- EU B2B'de VAT ID doğrulama + reverse charge notu zorunlu
- Schrems II farkındalığı — EU→US transfer SCC + TIA + ek teknik koruma
