---
id: icu-message-format
title: ICU MessageFormat + CLDR
triggers: [icu message format, cldr, plurals, i18n format, intl, plural rules]
domains: [i18n, frontend]
taskTypes: [feature]
weight: 5
---

# ICU MessageFormat + CLDR Plurals Protocol

String concat ile çeviri **asla** çalışmaz (cinsiyet, çoğul, para, tarih). ICU MessageFormat = Unicode'un standardı, 60+ dilin kuralını barındırır. Arapça 6 plural formuna sahip; "1 item" / "2 items" İngilizce'den ibaret düşünme.

## ICU Temel Sözdizimi

```
{variable, type, style}
```

- **type**: `plural`, `select`, `selectordinal`, `number`, `date`, `time`
- **style**: `short/long`, `currency/USD`, `percent`, vb.

## Plural (CLDR Kategorileri)

```
{count, plural,
  =0   {No items}
  one  {1 item}
  few  {# items}
  many {# items}
  other {# items}
}
```

CLDR kategorileri: `zero`, `one`, `two`, `few`, `many`, `other`.
- İngilizce: `one` (1) + `other` (0, 2, 3, …)
- Arapça: hepsi (zero/one/two/few/many/other) — **6 form**
- Rusça: `one` (1, 21), `few` (2-4), `many` (0, 5-20), `other` (kesirli)

`=0`, `=1` exact match → CLDR kategorisinden önce eşleşir.

## Select (Cinsiyet / Enum)

```
{gender, select,
  male   {He liked your post}
  female {She liked your post}
  other  {They liked your post}
}
```

**other zorunlu** — bilinmeyen değer için fallback.

## Nested (ICU'nun gücü)

```
{photoCount, plural,
  =0 {{name} hasnt uploaded any photos}
  one {{name} uploaded 1 photo}
  other {{name} uploaded # photos}
}
```

`#` = count değeri otomatik yerleştirilir (locale-aware number format).

## Number / Currency / Date

```
Total: {amount, number, ::currency/USD}
Due: {date, date, long}
Time: {time, time, short}
Discount: {pct, number, ::percent .##}

-> "Total: $1,299.00"
-> "Due: December 31, 2026"
-> "Time: 3:45 PM"
-> "Discount: 12.5%"
```

`::skeleton` syntax (ICU 62+, modern).

## Yanlış vs Doğru

```js
// WRONG - translation imkansiz, plural/gender kirilir
const msg = "You have " + count + " " + (count === 1 ? "item" : "items")
// Turkceye cevir: "1 urunün var" / "2 urunün var" — "urunün" Turkce'de sabit, ama:
// Rusca "1 tovar" / "2 tovara" / "5 tovarov" — 3 form var, kod desteklemiyor

// RIGHT - ICU plural
import { FormattedMessage } from 'react-intl'
<FormattedMessage
  id="cart.count"
  defaultMessage="{count, plural, =0 {Cart is empty} one {# item in cart} other {# items in cart}}"
  values={{ count }}
/>
```

Catalog örneği: İngilizce 2 form (`one`/`other`), Arapça 6 form (`zero`/`one`/`two`/`few`/`many`/`other`), Türkçe tek form yetmez (`=0` + `other`).

## Library Seçimi

| Library | Ekosistem | Artılar |
|---|---|---|
| `@formatjs/intl` + `react-intl` | React | Native Intl API, en yaygın |
| `Lingui` | React/Vue | Macro ile compile-time, bundle küçük |
| `i18next` + `i18next-icu` | Framework-agnostic | En geniş plugin ekosistemi |
| `next-intl` | Next.js App Router | App Router'a native |

## Next.js + next-intl

```tsx
// messages/en.json: { "notifications": "{count, plural, =0 {No} one {# notification} other {# notifications}}" }
import { useTranslations } from 'next-intl'
const t = useTranslations()
<span>{t('notifications', { count: 5 })}</span>
```

## Pseudolocalization — Çeviri Yapmadan Test

"Hello World" → `[Ħéłłô Ŵöŕłð₁₂₃]`

Neyi yakalar:
- **%30-40 string expansion** (Almanca, Fince longer) → layout kırılması
- **Hardcoded string** (dönüşüm yapılmadıysa = ham kalır, görünür bug)
- **RTL kontrolleri** (Arapça/İbranice) → CSS `dir="rtl"` eksikliği
- **Unicode encoding bug** (UTF-8 BOM, NFC/NFD)
- **Interpolation hatası** ({name} yerine geçmeyen)

```js
// pseudo-localize kullanimi
import pseudoLocalize from 'pseudo-localize'
const pseudo = pseudoLocalize("Welcome back!")  // [Ẃéłčöɱé ƀáčķ!‽]

// FormatJS pseudo
npx formatjs compile en.json --ast --out-file pseudo.json --pseudo-locale en-XA
```

Locale `en-XA` / `en-XB` → browser dil olarak seç, tüm UI'ı gez.

## Locale Negotiation

```js
// WRONG - Accept-Language'i parse etmeden tek dile zorla
const locale = 'en'

// RIGHT - @formatjs/intl-localematcher ile en iyi eslesmeyi bul
import { match } from '@formatjs/intl-localematcher'
import Negotiator from 'negotiator'

const SUPPORTED = ['en', 'tr', 'de', 'ar', 'es']
const DEFAULT = 'en'

function resolveLocale(req) {
  const headers = { 'accept-language': req.headers['accept-language'] ?? '' }
  const langs = new Negotiator({ headers }).languages()
  return match(langs, SUPPORTED, DEFAULT)
}
```

Fallback zinciri: `tr-TR` → `tr` → `en` (DEFAULT).

## selectordinal & Extraction

```
{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}  -> 1st, 2nd, 3rd
```

```bash
npx formatjs extract 'src/**/*.{ts,tsx}' --out-file lang/en.json --id-interpolation-pattern '[sha512:contenthash:base64:6]'
npx formatjs compile lang/tr.json --out-file compiled/tr.json --ast
```

## Claude Kurallari

- String concat ile çeviri ASLA; her user-facing string ICU mesajı olsun
- Plural'da `one`/`other` yetmez — `=0`, `zero`, `two`, `few`, `many`'yi de CLDR'a göre koy
- `select` mesajında `other` zorunlu (fallback)
- Currency/date/number'ı ASLA elle format etme; `::currency/USD`, `::date/long` skeleton kullan
- Message ID'leri hash'ten türet (`--id-interpolation-pattern`), duplicate'i önle
- Pseudolocalization'ı CI'da koş; hardcoded string'leri erken yakala
- `en-XA` pseudo locale'i prod build'e de eklenebilir (internal QA için)
- Accept-Language header'ı parse et; `@formatjs/intl-localematcher` kullan
- Translator'a ham template ver; context note ekle (`{name} = user's first name`)
- RTL test: `dir="rtl"` + Arapça/İbranice catalog olmadan ship yok
