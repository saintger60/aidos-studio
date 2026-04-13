---
id: url-handling
title: URL Handling Safe
triggers: [url, url parsing, url encoding, query string, uri, url safe, href, redirect]
domains: [engineering, security]
taskTypes: [bugfix, security-review]
weight: 6
---

# URL Handling Safe

## WHATWG URL API (Kullan Bunu)

Modern JavaScript'te URL işlemek için tek doğru yol WHATWG URL API'dir.
Node.js `url.parse()` **deprecated**'tır, güvenlik açıkları mevcuttur.

```typescript
// Temel kullanım
const url = new URL("https://example.com/api/users?page=2&limit=10#section");
url.protocol  // "https:"
url.hostname  // "example.com"
url.port      // "" (default 443)
url.pathname  // "/api/users"
url.search    // "?page=2&limit=10"
url.hash      // "#section"
url.origin    // "https://example.com"
url.href      // tam URL string

// Invalid URL → throws TypeError
try {
  new URL("not-a-url");
} catch (e) {
  // geçersiz URL — handle et
}

// Relative URL → base ile çöz
const base = "https://api.example.com/v1/";
const url = new URL("users/123", base);
url.href; // "https://api.example.com/v1/users/123"
```

---

## URL Oluşturma — Asla String Concat Yapma

```typescript
// YANLIS: string concatenation ile URL oluştur
const userId = "123"; // ya "123/../admin" gelirse?
const url = `https://api.example.com/users/${userId}`; // path traversal riski

const query = "hello world&danger=<script>";
const searchUrl = `https://example.com/search?q=${query}`; // injection!

// DOGRU: URL API ile güvenli URL oluşturma
function buildUserUrl(userId: string): string {
  const url = new URL("/api/users", "https://api.example.com");
  url.pathname += `/${encodeURIComponent(userId)}`; // encode path segment
  return url.href;
}

// DOGRU: Query string için URLSearchParams
function buildSearchUrl(query: string, page: number): string {
  const url = new URL("https://example.com/search");
  url.searchParams.set("q", query);    // otomatik encode eder
  url.searchParams.set("page", String(page));
  return url.href;
  // "https://example.com/search?q=hello+world%26danger%3D%3Cscript%3E&page=1"
}

// searchParams API
const url = new URL("https://example.com?a=1&a=2&b=3");
url.searchParams.get("a");      // "1" (ilk değer)
url.searchParams.getAll("a");   // ["1", "2"] (tüm değerler)
url.searchParams.has("b");      // true
url.searchParams.delete("b");
url.searchParams.append("c", "4");
url.searchParams.toString();    // "a=1&a=2&c=4"
```

---

## Encoding Doğru Kullanımı

```typescript
// encodeURIComponent — path segment veya query value için
encodeURIComponent("hello world");   // "hello%20world"
encodeURIComponent("a=1&b=2");       // "a%3D1%26b%3D2" — & ve = encode eder
encodeURIComponent("Türkçe");        // "T%C3%BCrk%C3%A7e"

// encodeURI — tam URL için (daha az agresif, yapısal karakterleri korur)
encodeURI("https://example.com/path?a=1&b=2");
// "https://example.com/path?a=1&b=2" — & ve ? korunur

// YANLIS: manuel query string oluşturma
const params = `q=${searchTerm}&page=${page}`; // encoding yok!

// DOGRU: URLSearchParams
const params = new URLSearchParams({ q: searchTerm, page: String(page) });
params.toString(); // "q=hello+world&page=2" (+ ile space encoding — standart)

// Spaces: %20 vs +
// URLSearchParams → + (application/x-www-form-urlencoded, form standard)
// encodeURIComponent → %20 (RFC 3986, URL standard)
// Her ikisi de geçerli, tutarlı ol
```

---

## Open Redirect Güvenlik Açığı

```typescript
// YANLIS: user-provided URL'ye güvenip redirect yap
app.get("/logout", (req, res) => {
  const returnUrl = req.query.returnTo as string;
  res.redirect(returnUrl); // tehlikeli! "/logout?returnTo=https://evil.com"
});

// DOGRU: allowlist ile doğrula
const ALLOWED_REDIRECT_ORIGINS = new Set([
  "https://app.example.com",
  "https://staging.example.com",
]);

function isSafeRedirectUrl(rawUrl: string, requestOrigin: string): boolean {
  try {
    const url = new URL(rawUrl, requestOrigin); // relative'i absolute'a çevir
    // Sadece same-origin veya allowlist'te olan URL'lere izin ver
    return (
      url.origin === requestOrigin ||
      ALLOWED_REDIRECT_ORIGINS.has(url.origin)
    );
  } catch {
    return false; // geçersiz URL
  }
}

app.get("/logout", (req, res) => {
  const returnUrl = req.query.returnTo as string;
  const baseUrl = `${req.protocol}://${req.host}`;
  if (returnUrl && isSafeRedirectUrl(returnUrl, baseUrl)) {
    res.redirect(returnUrl);
  } else {
    res.redirect("/"); // safe default
  }
});
```

---

## URL Normalizasyon

```typescript
// Protocol-relative URL tuzağı
const url = "//example.com/path"; // https://example.com veya http://example.com?
// new URL("//example.com/path") → TypeError (protocol yok)
// DOGRU: explicit scheme ile normalize et
function normalizeUrl(input: string, defaultScheme = "https"): string {
  const withScheme = input.startsWith("//") ? `${defaultScheme}:${input}` : input;
  return new URL(withScheme).href;
}

// Trailing slash normalizasyon
const a = new URL("https://example.com/path");
const b = new URL("https://example.com/path/");
a.pathname; // "/path"
b.pathname; // "/path/"
// Tutarlı olmak için bir kural seç ve uygula

// Default port normalizasyon
new URL("https://example.com:443").href; // "https://example.com/" (port kaldırılır)
new URL("http://example.com:80").href;   // "http://example.com/"
new URL("https://example.com:8443").href; // "https://example.com:8443/" (non-default, kalır)

// Hostname: her zaman lowercase
new URL("https://EXAMPLE.COM/Path").hostname; // "example.com" (lowercase)
new URL("https://EXAMPLE.COM/Path").pathname; // "/Path" (path case-sensitive!)
```

---

## Userinfo ve IDN

```typescript
// Userinfo (tehlikeli, phishing vektörü)
const url = new URL("https://user:password@example.com");
url.username;  // "user"
url.password;  // "password"
url.host;      // "example.com" (userinfo dahil değil)
// URL'i log'a yazarken password'ü temizle:
function sanitizeUrl(url: URL): string {
  const clean = new URL(url.href);
  clean.password = "";
  clean.username = "";
  return clean.href;
}

// IDN (International Domain Names)
const idn = new URL("https://münchen.de");
idn.hostname; // "münchen.de" veya Punycode "xn--mnchen-3ya.de" — browser/Node farkı
// Her zaman normalize et
import { toASCII } from "tr46"; // IDN normalizasyon için
```

---

## Query String Edge Cases

```typescript
const url = new URL("https://example.com?a=1&a=2&b=&c");
url.searchParams.get("a");     // "1" (ilk)
url.searchParams.getAll("a");  // ["1", "2"] (tekrar eden key)
url.searchParams.get("b");     // "" (boş değer)
url.searchParams.get("c");     // "" (değersiz key → boş string)
url.searchParams.has("c");     // true (key var)
url.searchParams.get("d");     // null (key yok)
```

---

## Next.js App Router — `NextRequest.nextUrl` Notu

Next.js App Router route handler'larında `request.nextUrl` **zaten parse
edilmiş bir `URL` nesnesidir**. `new URL(request.url)` çağrısı teknik
olarak ikinci bir parse — isteğe bağlı ama gereksiz. İkisi de eşdeğer
güvenliği sağlar (ikisi de WHATWG URL, ikisi de string concat DEĞİL).

```typescript
// Next.js App Router: app/api/search/route.ts
import type { NextRequest } from "next/server";

// Option A — nextUrl (zero extra parse, Next.js-specific)
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");
  const page = request.nextUrl.searchParams.get("page");
  // ...
}

// Option B — new URL (framework-agnostic, Edge/Node her ikisi)
export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q");
  // ...
}
```

**Hangisi ne zaman:**
- **nextUrl**: Edge runtime'da en hızlı, Next.js'e özgü pathname rewriting'den yararlanmak istediğinde
- **new URL**: Handler'ı framework-agnostic (Bun, Deno, Hono, Nitro) yapmak istediğinde — daha taşınabilir

**Yasak olan:** `request.url.split("?")[1]` gibi manuel parsing. Gate
`URL_CONCAT` / `TEMPLATE_URL_CONCAT` bunu yakalar.

---

## Claude Kurallari

- `url.parse()` (Node.js legacy) **asla** kullanma — deprecated, güvenlik açığı var
- URL oluşturmak için **asla** string concat kullanma — `new URL()` + `searchParams.set()` kullan
- Query string encode için **`URLSearchParams`** kullan — manual encode yasak
- Open redirect: kullanıcı girdisini redirect'te kullanmadan **origin kontrolü** yap
- Path traversal: path segment'leri **`encodeURIComponent()`** ile encode et
- User-provided URL'yi log'a yazarken **`password` field'ı temizle**
- Relative URL → absolute: `new URL(relative, base)` — manuel join yasak
- Protocol-relative URL (`//example.com`) gelirse **explicit scheme ekle**
