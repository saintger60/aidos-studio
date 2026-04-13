---
id: money-arithmetic
title: Money Arithmetic
triggers: [money, decimal, currency, rounding, floating point, bigint money, financial calc, odeme, para]
domains: [finance, engineering]
taskTypes: [feature, bugfix]
weight: 9
---

# Money Arithmetic

## Neden Kritik?

IEEE 754 floating point sayılar ikili (binary) sistemde saklanır. Bazı ondalıklı
sayılar tam olarak temsil edilemez. Bu, para hesaplamalarında hata birikimine ve
yanlış sonuçlara yol açar.

```javascript
0.1 + 0.2 === 0.3         // false!
0.1 + 0.2                  // 0.30000000000000004
(1.005).toFixed(2)          // "1.00" — beklenen: "1.01"
```

**KURAL: Para için asla float kullanma.**

---

## Depolama Desenleri

```typescript
// YANLIS: float olarak sakla
interface Product {
  price: number; // 10.50 — IEEE 754 hatası birikir
}

// DOGRU SECENEK 1: En küçük birimi integer olarak sakla (cent/kuruş)
interface Product {
  priceCents: number; // 1050 → 10.50 TL
  currency: string;   // "TRY"
}

// Dönüştürme
const priceInCents = Math.round(parseFloat("10.50") * 100); // 1050
const displayPrice = priceInCents / 100; // 10.50 — sadece display için
```

```sql
-- YANLIS: PostgreSQL'de float
price FLOAT     -- asla
price DOUBLE PRECISION  -- asla para için

-- DOGRU: exact decimal
price NUMERIC(15, 2)  -- 15 toplam basamak, 2 ondalık
-- veya integer cents
price_cents INTEGER   -- 1050 = 10.50
```

---

## dinero.js (Çok Para Birimi, Modern)

```typescript
import { dinero, add, subtract, multiply, toDecimal, toSnapshot } from "dinero.js";
import { USD, TRY, EUR } from "@dinero.js/currencies";

// YANLIS: float ile toplama
const total = 10.50 + 5.25 + 0.25; // 16.00 — ama 10.50+5.25+0.25 bazen yanlış

// DOGRU: Dinero ile
const item1 = dinero({ amount: 1050, currency: USD }); // $10.50
const item2 = dinero({ amount: 525, currency: USD });  // $5.25
const item3 = dinero({ amount: 25, currency: USD });   // $0.25
const total = add(add(item1, item2), item3);
// amount: 1800 → $18.00 — hatasız

// Display
const formatted = toDecimal(total, ({ value, currency }) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.code,
  }).format(Number(value))
);
// "$18.00"

// DB'ye yaz
const { amount, currency } = toSnapshot(total);
// amount: 1800, currency: { code: "USD", base: 10, exponent: 2 }

// Snapshot'tan tekrar oluştur
const fromDb = dinero({ amount: 1800, currency: USD });
```

---

## Yuvarlama Kuralları

```typescript
import { Dinero, up, halfUp, halfEven } from "dinero.js";

// YANLIS: toFixed() ile yuvarlama (display-only, math için değil)
const price = 1.005;
price.toFixed(2); // "1.00" — yanlış! (IEEE 754 hatası)

// HALF_UP: standart yuvarlama (display için)
// 2.5 → 3, 2.55 → 2.6

// HALF_EVEN (Banker's rounding): finansal hesaplama için
// 2.5 → 2 (en yakın çift), 3.5 → 4 (en yakın çift)
// Büyük kitlelerde bias'ı önler

// Vergi hesaplama — round at the END, not in the middle
function calculateTax(priceCents: number, taxRate: number): number {
  // YANLIS: her adımda yuvarlama
  const taxFloat = (priceCents / 100) * taxRate;
  const roundedTax = Math.round(taxFloat * 100) / 100; // ara yuvarlama = hata birikimi

  // DOGRU: integer'da hesapla, en sonda yuvarlama
  const taxCents = Math.round(priceCents * taxRate); // 1050 * 0.18 = 189
  return taxCents; // 189 kuruş = 1.89 TL vergi
}

// KDV örneği
const priceCents = 1000; // 10.00 TL
const vatRate = 0.18;    // %18
const vatCents = Math.round(priceCents * vatRate); // 180 = 1.80 TL
const totalCents = priceCents + vatCents;           // 1180 = 11.80 TL
```

---

## Para Birimi Dönüşümü

```typescript
// YANLIS: hardcode exchange rate
const eurToUsd = 1.08;
const usdAmount = eurAmount * eurToUsd; // float çarpma, stale rate

// DOGRU: rate API'den al, Dinero ile dönüştür
import { convert } from "dinero.js";

async function convertCurrency(
  amount: Dinero<number>,
  targetCurrency: typeof USD,
  rateApiUrl: string
): Promise<Dinero<number>> {
  const rates = await fetchExchangeRates(rateApiUrl); // "EUR": 1.08, "TRY": 32.50
  const rate = rates[targetCurrency.code];
  if (!rate) throw new Error(`No rate for ${targetCurrency.code}`);

  // convert: tam integer precision ile çalışır
  return convert(amount, targetCurrency, {
    [targetCurrency.code]: { amount: Math.round(rate * 100), scale: 2 },
  });
}
```

---

## Reduce ile Toplama

```typescript
// YANLIS: float array reduce
const prices = [10.50, 5.25, 0.25, 7.99];
const total = prices.reduce((sum, p) => sum + p, 0);
// 24.0 — ama floating point birikimi riski var büyük listelerde

// DOGRU: cent integer array reduce
const pricesCents = [1050, 525, 25, 799];
const totalCents = pricesCents.reduce((sum, p) => sum + p, 0); // 2399
const display = (totalCents / 100).toFixed(2); // "23.99" — sadece display
```

---

## Intl.NumberFormat ile Display

```typescript
// Para birimini locale-aware göster — asla manual format etme
function formatMoney(cents: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

formatMoney(1050, "USD", "en-US"); // "$10.50"
formatMoney(1050, "TRY", "tr-TR"); // "₺10,50"
formatMoney(1050, "EUR", "de-DE"); // "10,50 €"
```

---

## Kütüphane Seçimi

| Kütüphane | Ne Zaman |
|-----------|----------|
| **dinero.js v2** | Çok para birimi, immutable, modern API — tercih et |
| **currency.js** | Tek para birimi, basit proje |
| **bignumber.js** | Para dışı genel yüksek-precision aritmetik |
| **decimal.js** | Ağır finansal hesaplama (BigDecimal benzeri) |

## Minimum-Dependency Fallback (Library Yokken)

DevOS'un `startup-mvp` preset'inde dinero.js **otomatik yüklü değildir**.
Hobi/MVP projesinde ek bağımlılık istemezseniz aşağıdaki pattern resmen
**bless edilmiş** — gate sadece "float aritmetik yapma"yı zorlar, hangi
yolla tamsayı cents tuttuğunuza karışmaz.

```typescript
// lib/money.ts — minimal integer-cents helper (sıfır dependency)
import { z } from "zod";

// Zod'da safe-integer + non-negative cent miktarı
export const CentsSchema = z
  .number()
  .int("Para tamsayı cent olmalı")
  .nonnegative("Negatif para kabul edilmez")
  .safe("Miktar Number.MAX_SAFE_INTEGER sınırını aşıyor");

export type Cents = z.infer<typeof CentsSchema>;

// Integer cents toplamı — IEEE 754 bulaşmaz, overflow guardlı
export function sumCents(items: readonly Cents[]): Cents {
  const total = items.reduce((acc, c) => acc + c, 0);
  if (!Number.isSafeInteger(total)) {
    throw new Error("Money overflow: total exceeds MAX_SAFE_INTEGER");
  }
  return total;
}

// KDV (Türkiye %18 örneği) — son aşamada yuvarlama, ara adımlarda değil
export function addVat(subtotalCents: Cents, ratePercent: number): Cents {
  // ratePercent = 18 (not 0.18) to keep integer math as long as possible
  const vat = Math.round((subtotalCents * ratePercent) / 100);
  return sumCents([subtotalCents, vat]);
}

// Display için — aritmetik için DEĞİL
export function formatCents(cents: Cents, locale = "tr-TR", currency = "TRY"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
    cents / 100
  );
}
```

**Wrong:**
```typescript
const total = items.reduce((a, b) => a + b.price, 0); // float bulaşmış
```

**Right:**
```typescript
const total = sumCents(items.map((i) => i.priceCents));
```

**Ne zaman dinero.js'e geçmeli:**
- Birden fazla para birimi (multi-currency)
- FX dönüşümleri
- Ara yuvarlama kuralları karmaşıklaştığında (half-even, banker's rounding)
- Enterprise preset (DevOS otomatik suggest eder)

---

## Claude Kurallari

- Para için **asla float** kullanma — her zaman integer cents veya NUMERIC(15,2)
- `parseFloat` / `Number()` ile string → para dönüşümü yasak; `Math.round(x * 100)` kullan
- `0.toFixed(2)` yalnızca **display** içindir — aritmetik hesaplamada kullanma
- Vergiyi en sonda yuvarlama, her adımda değil
- DB'de `FLOAT` / `DOUBLE PRECISION` para alanı açma — `NUMERIC(15,2)` veya integer
- `reduce()` ile float toplama yapma — cents integer kullan
- Çok para birimi: **dinero.js** — exchange rate'i asla hardcode etme
- Display: **Intl.NumberFormat** — locale'e göre otomatik format
