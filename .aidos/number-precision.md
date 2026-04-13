---
id: number-precision
title: Number Precision Pitfalls
triggers: [number precision, floating point, decimal, bignum, bigint, rounding error, ieee 754]
domains: [engineering]
taskTypes: [bugfix, feature]
weight: 7
---

# Number Precision Pitfalls

## IEEE 754 ve Binary Temsil

JavaScript'teki tüm `number` değerleri 64-bit IEEE 754 double-precision float'tır.
Bazı ondalık sayılar binary'de tam olarak temsil edilemez.

```javascript
0.1 + 0.2            // 0.30000000000000004
0.1 + 0.2 === 0.3    // false
(1.005).toFixed(2)   // "1.00" — beklenen "1.01"
9007199254740992 + 1 // 9007199254740992 — değişmedi!
```

---

## Number.MAX_SAFE_INTEGER

```typescript
Number.MAX_SAFE_INTEGER  // 9007199254740991 (2^53 - 1)
Number.MIN_SAFE_INTEGER  // -9007199254740991

// Bu sınırı aşan integer'lar doğru temsil edilemez
9007199254740992 === 9007199254740993 // true (!)

// Postgres BIGINT, Twitter Snowflake ID, UUID benzeri büyük sayılar:
// YANLIS: JSON'dan number olarak parse et
const id = JSON.parse('{"id": 9999999999999999}').id;
// 10000000000000000 — precision kaybı!

// DOGRU: string olarak tut veya BigInt kullan
const id = BigInt("9999999999999999"); // 9999999999999999n — doğru
```

---

## BigInt

```typescript
// Ne zaman BigInt kullan:
// - Postgres BIGINT primary key (> 2^53)
// - Twitter/Snowflake ID
// - Kriptografik işlemler
// - Büyük integer aritmetik

const big = 9999999999999999n; // BigInt literal
const fromStr = BigInt("9999999999999999");
const fromNum = BigInt(42); // güvenli (MAX_SAFE_INTEGER altı)

// Aritmetik (sadece BigInt ile BigInt)
const a = 1000000000000000n;
const b = 2000000000000000n;
const sum = a + b; // 3000000000000000n

// YANLIS: BigInt + number
1n + 1; // TypeError: Cannot mix BigInt and other types

// DOGRU: tip birleştirme
const result = BigInt(someNumber) + 1n;

// JSON serializasyon gotcha
JSON.stringify({ id: 9999999999999999n }); // TypeError: BigInt is not JSON-serializable

// DOGRU: custom replacer
JSON.stringify(
  { id: 9999999999999999n },
  (_, value) => (typeof value === "bigint" ? value.toString() : value)
);
// '{"id":"9999999999999999"}' — frontend'de string olarak işle

// Prisma ile BigInt
// schema.prisma: id BigInt @id @default(autoincrement())
// TypeScript'e: id: bigint — otomatik

// API response'da string serialize
const user = await prisma.user.findUnique({ where: { id: 1n } });
res.json({ ...user, id: user.id.toString() });
```

---

## Parsing Gotcha'ları

```typescript
// Number() — strict
Number("123")       // 123
Number("12.5")      // 12.5
Number("12.5px")    // NaN — trailing chars kabul etmez
Number("")          // 0 — dikkat!
Number(null)        // 0 — dikkat!
Number(undefined)   // NaN
Number(true)        // 1
Number(false)       // 0

// parseInt() — baştan parse eder, ilerisi önemli değil
parseInt("12.5px")  // 12 — px'i görmezden gelir
parseInt("0x1F")    // 31 — hex parsing
parseInt("08")      // 8 — modern JS (eski: octal bug)
parseInt("abc")     // NaN

// parseFloat() — benzer, ondalık dahil
parseFloat("12.5px") // 12.5
parseFloat("12px.5") // 12

// DOGRU kullanım
// Kullanıcı girdisini parse etmeden önce validate et
function parsePositiveInt(input: string): number {
  const n = Number(input);
  if (!Number.isInteger(n) || !Number.isFinite(n) || n <= 0) {
    throw new Error(`Invalid positive integer: ${input}`);
  }
  return n;
}
```

---

## Validation: isNaN vs Number.isNaN

```typescript
// isNaN() — implicit coercion yapar, yanıltıcı
isNaN("hello")    // true (string convert → NaN)
isNaN(undefined)  // true
isNaN(null)       // false (null → 0)

// Number.isNaN() — strict, sadece gerçek NaN için true
Number.isNaN(NaN)       // true
Number.isNaN("hello")   // false — string, NaN değil
Number.isNaN(undefined) // false

// Number.isFinite() — Infinity ve NaN'ı yakalar
Number.isFinite(1 / 0)   // false (Infinity)
Number.isFinite(-1 / 0)  // false (-Infinity)
Number.isFinite(NaN)      // false
Number.isFinite(42)       // true

// DOGRU kullanım pattern
function safeNumberInput(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    throw new Error(`Expected a finite number, got: ${value}`);
  }
  return n;
}
```

---

## toFixed() Tuzağı

```typescript
// IEEE 754 precision kaybı nedeniyle toFixed güvenilmez
(1.005).toFixed(2)  // "1.00" — beklenen "1.01"
(1.255).toFixed(2)  // "1.25" — beklenen "1.26"
(1.005 * 1000)      // 1004.9999999999999

// YANLIS: para/finansal hesaplamada toFixed
const price = 1.005;
const displayed = price.toFixed(2); // "1.00" — yanlış

// DOGRU: library kullan veya integer-first
// Para için: integer cents (bkz. money-arithmetic.md)
// Genel: bignumber.js
import BigNumber from "bignumber.js";
new BigNumber("1.005").toFixed(2, BigNumber.ROUND_HALF_UP); // "1.01"

// toFixed kabul edilebilir kullanım:
// - Display formatting (hesaplama sonrası son adım)
// - Precision < 15 basamak
// - "Yuvarlama hatası önemli değil" durumları
```

---

## Intl.NumberFormat ile Display

```typescript
// YANLIS: manual format
const n = 1234567.89;
const display = n.toFixed(2); // "1234567.89" — locale bilgisi yok

// DOGRU: Intl.NumberFormat
new Intl.NumberFormat("tr-TR").format(1234567.89);  // "1.234.567,89"
new Intl.NumberFormat("en-US").format(1234567.89);  // "1,234,567.89"
new Intl.NumberFormat("de-DE").format(1234567.89);  // "1.234.567,89"

// Yüzde
new Intl.NumberFormat("tr-TR", { style: "percent" }).format(0.1234); // "%12"

// Birim
new Intl.NumberFormat("tr-TR", {
  style: "unit",
  unit: "kilometer",
  unitDisplay: "short",
}).format(42); // "42 km"

// Compact notation
new Intl.NumberFormat("tr-TR", { notation: "compact" }).format(1_500_000); // "1,5 Mn"
```

---

## Database: NUMERIC vs FLOAT vs INT

```sql
-- Ne zaman ne kullan:
INT / BIGINT     -- Para birimi alt birimi (cents), sayaçlar, ID'ler
NUMERIC(p, s)    -- Para, hassas ondalık — EXACT (p: toplam basamak, s: ondalık)
FLOAT / DOUBLE   -- Bilimsel hesaplama, koordinat, istatistik — approximate
SERIAL / BIGSERIAL -- Auto-increment ID (PostgreSQL)

-- Örnekler:
price_cents   BIGINT          -- 1050 = $10.50
price         NUMERIC(15, 4)  -- 10.5000 (muhasebe)
latitude      DOUBLE PRECISION -- 41.01384 (GPS)
rating        NUMERIC(3, 2)   -- 4.75
```

---

## Claude Kurallari

- Para aritmetiği için **asla** `number` float kullanma — integer cents veya `NUMERIC`
- `isNaN()` yerine **`Number.isNaN()`** kullan — implicit coercion hatasi
- `Number.isFinite()` ile güvenli sayı doğrulaması yap
- BigInt gereken yerlerde: JSON serialize ederken `toString()` kullan
- `BigInt` ile `number` karıştırma — `TypeError` verir, tip dönüşümü zorunlu
- `toFixed()` yalnızca display adımında, aritmetik hesaplamada yasak
- DB'de float/double para alanı açma — `NUMERIC(15,2)` veya `BIGINT` (cents)
- Büyük ID'ler (Postgres BIGINT) — API response'da string olarak gönder
