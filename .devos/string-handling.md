---
id: string-handling
title: Unicode + String Pitfalls
triggers: [unicode, string, utf8, utf16, emoji, grapheme, normalization, nfc, nfd]
domains: [engineering]
taskTypes: [bugfix, feature]
weight: 6
---

# Unicode + String Pitfalls

## str.length Yalan Söyler

JavaScript stringleri UTF-16 code unit'leri sayar. Emoji ve bazı karakterler
birden fazla code unit kullanır, `length` gerçek karakter sayısını vermez.

```typescript
"hello".length      // 5 — doğru
"🎉".length          // 2 — yanlış! (surrogate pair: U+1F389)
"👨‍👩‍👧".length         // 8 — yanlış! (ZWJ sequence: 3 emoji + 2 ZWJ)
"é".length           // 1 veya 2 — normalizasyona göre değişir
"café".length        // 4 veya 5 — NFC vs NFD

// YANLIS: char limit kontrolü için length
function truncate(str: string, maxChars: number): string {
  return str.slice(0, maxChars); // surrogate pair'i bölebilir → bozuk string
}
truncate("🎉🎉🎉", 3); // "🎉\uD83C" — bozuk!

// DOGRU: Intl.Segmenter ile grapheme cluster sayımı (Node 16+, modern browsers)
function graphemeLength(str: string): number {
  return [...new Intl.Segmenter().segment(str)].length;
}
graphemeLength("🎉")      // 1
graphemeLength("👨‍👩‍👧")    // 1
graphemeLength("café")    // 4

function truncateGraphemes(str: string, max: number): string {
  const segments = [...new Intl.Segmenter().segment(str)];
  return segments.slice(0, max).map((s) => s.segment).join("");
}
truncateGraphemes("🎉🎉🎉", 2); // "🎉🎉" — doğru
```

---

## Unicode Normalizasyon

```typescript
// Görsel olarak aynı, binary olarak farklı
const nfc = "café"; // é = U+00E9 (composed, NFC)
const nfd = "café"; // e + ◌́ = U+0065 U+0301 (decomposed, NFD)

nfc === nfd         // false!
nfc.length          // 4
nfd.length          // 5

// DB'ye kaydederken veya karşılaştırma öncesi normalize et
// YANLIS: normalize etmeden karşılaştır
users.find(u => u.name === inputName); // aynı isim, farklı encoding → bulamaz

// DOGRU: normalize et
const normalized = inputName.normalize("NFC"); // veya NFD (tutarlı ol)
users.find(u => u.name.normalize("NFC") === normalized);

// Kural: DB'ye yazmadan önce normalize et
async function createUser(name: string) {
  await db.users.create({ name: name.normalize("NFC") });
}
```

---

## Sıralama (Locale-Aware)

```typescript
// YANLIS: default sort() — code point sırası, dil kurallarını bilmez
const names = ["Şeker", "armut", "çilek", "Badem", "üzüm"];
names.sort();
// ["Badem", "armut", "çilek", "Şeker", "üzüm"] — Türkçe alfabesine göre yanlış

// DOGRU: localeCompare
names.sort((a, b) => a.localeCompare(b, "tr", { sensitivity: "base" }));
// ["armut", "Badem", "çilek", "Şeker", "üzüm"] — Türkçe alfabesine göre doğru

// sensitivity seçenekleri:
// "base"    — a=A=à=á (accent ve case körü)
// "accent"  — a=A ≠ à (accent farkı var, case körü)
// "case"    — a ≠ A (case farkı var, accent körü)
// "variant" — a ≠ A ≠ à (her fark önemli)

// Intl.Collator — performanslı, büyük liste için
const collator = new Intl.Collator("tr", { sensitivity: "base" });
names.sort(collator.compare); // collator instance'ı yeniden kullan
```

---

## Büyük/Küçük Harf Dönüşümü

```typescript
// Türkçe özel durum: I ↔ ı, İ ↔ i
"I".toLowerCase()              // "i" — İngilizce
"I".toLocaleLowerCase("tr")    // "ı" — Türkçe

"i".toUpperCase()              // "I" — İngilizce
"i".toLocaleUpperCase("tr")    // "İ" — Türkçe

// YANLIS: locale belirtmeden büyük/küçük harf (Türkçe metin işlerken)
function normalize(str: string) {
  return str.toLowerCase().trim(); // Türkçe "İstanbul" → "istanbul" değil "ı̇stanbul"
}

// DOGRU: locale-aware
function normalizeForSearch(str: string, locale = "tr") {
  return str.toLocaleLowerCase(locale).normalize("NFC").trim();
}
normalizeForSearch("İstanbul"); // "istanbul" — Türkçe doğru
```

---

## Encoding

```typescript
// Node.js Buffer encoding seçenekleri
const buf = Buffer.from("Merhaba Dünya", "utf8");    // default
const latin = Buffer.from("Merhaba", "latin1");       // ISO-8859-1
const b64 = Buffer.from("hello", "base64");            // base64

// Dosya okuma — encoding belirtmezsen Buffer döner
import fs from "fs";

// YANLIS: encoding belirtilmemiş (Buffer döner, string değil)
const content = fs.readFileSync("data.csv"); // <Buffer 4d 65 72...>
content.split(","); // TypeError: split is not a function

// DOGRU: encoding belirt
const content = fs.readFileSync("data.csv", "utf8"); // string
// veya
const content = fs.readFileSync("data.csv").toString("utf8");

// TextEncoder / TextDecoder (browser + Node 16+)
const encoder = new TextEncoder();
const bytes = encoder.encode("Merhaba"); // Uint8Array

const decoder = new TextDecoder("utf-8");
const str = decoder.decode(bytes); // "Merhaba"
```

---

## Regex ile Unicode

```typescript
// /u flag: astral plane (emoji, bazı dil karakterleri) için gerekli
/^.$/.test("🎉")    // false — "." tek code unit eşler, emoji 2 code unit
/^.$/u.test("🎉")   // true — /u ile grapheme eşler

// YANLIS: /u flag olmadan emoji veya unicode karakterler
const hasEmoji = /[\u{1F600}-\u{1F64F}]/.test(str);   // \u{} /u gerektirir!

// DOGRU:
const hasEmoji = /[\u{1F600}-\u{1F64F}]/u.test(str);  // /u flag ile

// Unicode property escapes (/u ile)
/^\p{L}+$/u.test("Merhaba")  // true — sadece unicode harfler
/^\p{L}+$/u.test("123")      // false
/\p{Emoji}/u.test("🎉")      // true

// .matchAll() — global regex ile tüm eşleşmeleri bul
const text = "şeker 🎂 ve çilek 🍓";
const matches = [...text.matchAll(/\p{Emoji}/gu)];
matches.map(m => m[0]); // ["🎂", "🍓"]
```

---

## String Karşılaştırma

```typescript
// YANLIS: === ile dil-bağımsız karşılaştırma
const search = "istanbul";
const city = "İstanbul";
city.toLowerCase() === search; // false — Türkçe I sorunu

// DOGRU: localeCompare
city.localeCompare(search, "tr", { sensitivity: "base" }) === 0; // true

// Set/Map'te büyük/küçük harf körü arama
// YANLIS:
const citySet = new Set(["İstanbul", "Ankara"]);
citySet.has("istanbul"); // false

// DOGRU: normalize ederek sakla
const citySet = new Set(["İstanbul", "Ankara"].map(c => c.normalize("NFC").toLocaleLowerCase("tr")));
citySet.has("istanbul"); // true
```

---

## Claude Kurallari

- `str.length` ile karakter limiti kontrolü yapma — `Intl.Segmenter` kullan
- `str.slice()` ile unicode string kes**me** — surrogate pair bölünür; Segmenter kullan
- DB'ye yazmadan önce **`.normalize("NFC")`** uygula — görsel eşit ≠ binary eşit
- Türkçe metin için **`toLocaleLowerCase("tr")`** — `toLowerCase()` I→ı dönüşümünü bilmez
- String sort: **`localeCompare`** veya **`Intl.Collator`** — default `sort()` code point sırası
- Regex'te emoji veya geniş unicode: **`/u` flag** zorunlu
- Dosya okuma: **`encoding: "utf8"`** belirt — varsayılan Buffer döner
- Locale-aware karşılaştırma: **`localeCompare(str, "tr", { sensitivity: "base" })`**
