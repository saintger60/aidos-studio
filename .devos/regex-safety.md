---
id: regex-safety
title: Regex Safety (ReDoS Prevention)
triggers: [regex, redos, regex dos, catastrophic backtracking, re2, regex safety, pattern]
domains: [security, backend]
taskTypes: [security-review, bugfix]
weight: 5
---

# Regex Safety (ReDoS Prevention)

## ReDoS Nedir?

Catastrophic backtracking: regex motoru bazı pattern'larda kötü niyetli bir giriş
için üstel sayıda dallanma dener. Tek bir request Node.js event loop'unu saniyeler
veya dakikalar boyunca dondurabilir. Bu **production-breaking** bir güvenlik açığıdır.

```
Zamansal karmaşıklık örnekleri:
(a+)+      → O(2^n)  — "aaaaaaaaaaaa!" için milisaniyeler
(a|a)+     → O(2^n)
(.*a){10}  → O(n^10)
```

---

## Vulnerable Pattern'lar

```typescript
// TEHLIKELI: iç içe quantifier'lar (catastrophic backtracking)
/^(a+)+$/.test("aaaaaaaaaaaaaaaaab");       // DONUYOR
/^([a-zA-Z]+)*$/.test("aaaaaaaaaaaaaaab");  // DONUYOR
/^(a|aa)+$/.test("aaaaaaaaaaaaaaaaab");     // DONUYOR

// TEHLIKELI: alternation + repetition
/^(ab|a)*b$/.test("aaaaaaaaaaaaaaab");      // DONUYOR

// TEHLIKELI: tekrarlayan wildcard
/(.*a){10}/.test("aaaaaaaaaaaaaaab");       // DONUYOR

// NEDEN: "aaaaab" için /^(a+)+$/:
// Motor önce a+ ile tüm a'ları alır, $ eşleşmez
// Geri çekilerek farklı kombinasyonlar dener: (a)(aaaa), (aa)(aaa), ...
// Kombinasyon sayısı 2^n → exponential
```

---

## Güvenli Alternatifler

```typescript
// YANLIS: nested quantifier ile email validation
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
// Bazı input'larla yavaşlayabilir, karmaşık

// DOGRU: basit kontrol + library
function isValidEmail(email: string): boolean {
  // 1. Uzunluk kontrolü (input sınırlama)
  if (email.length > 254) return false;
  // 2. Basit @ kontrolü
  const atIndex = email.indexOf("@");
  if (atIndex < 1 || atIndex === email.length - 1) return false;
  // 3. Gerçek validation için library
  // validator.js: isEmail(email)
  return true;
}

// YANLIS: HTML parse için regex
const titleMatch = html.match(/<title>(.*?)<\/title>/s);

// DOGRU: parser kullan
import { JSDOM } from "jsdom";
const dom = new JSDOM(html);
const title = dom.window.document.querySelector("title")?.textContent;

// YANLIS: URL parse için regex
const urlRegex = /^https?:\/\/([\w.-]+)(\/[^\s]*)?$/;

// DOGRU: URL API
try {
  const url = new URL(input);
  // url.hostname, url.pathname, url.protocol
} catch {
  // geçersiz URL
}

// YANLIS: JSON parse için regex
const valueRegex = /"key"\s*:\s*"([^"]+)"/;

// DOGRU: JSON.parse
const data = JSON.parse(jsonStr);
```

---

## Linear-Time Güvenli Pattern'lar

```typescript
// YANLIS: gereksiz karmaşık regex
/^[\s\S]*$/ // her şeyi eşler, ama . yerine [\s\S] gerekince

// DOGRU: basit, belirli charset
/^[a-z0-9_-]{3,30}$/    // username: sadece izinli chars, sabit sınır
/^\d{4}-\d{2}-\d{2}$/   // tarih format: sabit yapı
/^[A-Z]{2}\d{10}$/      // sipariş no: belirli format

// Genel kural: quantifier iç içe geçme
// Güvenli:  (a+)     — tek quantifier
// Güvenli:  (a|b)+   — alternation, non-overlapping charset
// Tehlikeli: (a+)+   — iç içe quantifier
// Tehlikeli: (a|aa)+ — overlapping alternation
```

---

## Input Uzunluğu Sınırlama

```typescript
// Regex'ten önce her zaman uzunluk sınırla — bu tek başına büyük koruma sağlar
function validateUsername(input: string): boolean {
  // ADIM 1: uzunluk sınırı (regex'ten ÖNCE)
  if (input.length > 50) return false;

  // ADIM 2: güvenli regex (linear)
  return /^[a-zA-Z0-9_-]{3,50}$/.test(input);
}

// API middleware'de global sınır
app.use(express.json({ limit: "10kb" }));
app.use(express.text({ limit: "10kb" }));
```

---

## Tespit Araçları

```bash
# safe-regex: npm paket
npx safe-regex '(a+)+'
# Output: false — unsafe!

npx safe-regex '^[a-z0-9_-]{3,30}$'
# Output: true — safe

# ESLint kuralı (önerilir)
# eslint-plugin-regexp
```

```json
// .eslintrc.json
{
  "plugins": ["regexp"],
  "rules": {
    "regexp/no-super-linear-backtracking": "error",
    "regexp/no-misleading-capturing-group": "error",
    "regexp/prefer-regexp-exec": "warn"
  }
}
```

---

## Modern Regex Flag'ları

```typescript
// /u — Unicode farkındalığı (Node 6+)
/\p{L}/u.test("ş")     // true — Unicode letter
/\p{Emoji}/u.test("🎉") // true

// /v — Unicode set notation (Node 20+, V8 11.1+)
// Daha zengin Unicode property expression
/[\p{Script=Latin}&&\p{Uppercase_Letter}]/v.test("A") // true

// /d — indices (match.indices, Node 16+)
const match = "hello world".match(/(\w+)/d);
match?.indices?.[1]; // [0, 5] — "hello" start/end index'i

// /s — dotAll (. newline eşler, Node 10+)
/^.+$/s.test("hello\nworld"); // true

// Önerilmez:
/./   // \n eşlemez — genellikle bug
/./s  // her şeyi eşler — dikkatli kullan
```

---

## Performans: Compile Once

```typescript
// YANLIS: hot path'de her çağrıda regex oluştur
function validate(input: string): boolean {
  return /^[a-zA-Z0-9_-]{3,30}$/.test(input); // her çağrıda yeni regex objesi
}

// DOGRU: module seviyesinde compile et
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,30}$/;

function validate(input: string): boolean {
  return USERNAME_REGEX.test(input); // compile once, reuse
}

// Anchor kullan — engine erken durur
/abc/.test("xxxxxxxxxabc");  // tüm string'i tarar
/^abc$/.test("xxxxxxxxxabc"); // hızlıca false (anchor)
```

---

## Ne Zaman Regex Kullanma

```typescript
// Email → validator.js veya basit @ kontrolü
import { isEmail } from "validator";

// HTML → parse et
import { parse } from "node-html-parser";

// URL → URL API
new URL(input);

// JSON → JSON.parse()

// Karmaşık grammar → parser (PEG.js, nearley, ANTLR)

// IP adresi → net.isIP() (Node.js built-in)
import net from "net";
net.isIP("192.168.1.1"); // 4
net.isIP("::1");          // 6
net.isIP("invalid");      // 0
```

---

## Claude Kurallari

- Regex'ten **önce her zaman** `input.length > MAX` kontrolü yap
- `(a+)+`, `(a|aa)+`, `(.*x){n}` gibi iç içe quantifier pattern'ları **yasak**
- `safe-regex` veya ESLint `regexp/no-super-linear-backtracking` ile statik analiz
- Email validation için regex değil **`validator.js`** veya minimal `@` kontrolü kullan
- HTML parse etmek için regex değil **parser** (jsdom, node-html-parser) kullan
- URL parse için regex değil **`new URL()`** API kullan
- Regex'leri module scope'ta **bir kez compile et** — hot path'de tekrar oluşturma
- Her yeni regex: `npx safe-regex 'pattern'` ile test et
