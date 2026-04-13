---
id: http-semantics
title: HTTP Semantics
triggers: [http methods, status codes, rest, http semantics, put post patch delete, idempotent]
domains: [api, backend]
taskTypes: [feature, docs]
weight: 8
---

# HTTP Semantics

## Method Semantics

```
Method    Safe?  Idempotent?  Body?  Cached?  Kullanım
────────  ─────  ───────────  ─────  ───────  ──────────────────────
GET       YES    YES          No     YES      Veri oku
HEAD      YES    YES          No     YES      Metadata oku (boyut, var mı?)
OPTIONS   YES    YES          No     YES      CORS preflight, capabilities
POST      NO     NO           Yes    NO       Yeni kaynak yarat, action
PUT       NO     YES          Yes    NO       Tam kaynak güncelle/yarat
PATCH     NO     NO*          Yes    NO       Kısmi güncelle
DELETE    NO     YES          No     NO       Sil (var olmayan → 404 veya 204)
```

*PATCH idempotent olabilir (JSON Patch) veya olmayabilir (increment gibi)

```typescript
// YANLIS — GET ile state değiştirme
// GET /api/users/123/activate → YANLIS

// DOGRU — doğru method semantiği
// POST /api/users/123/activate → action
// PUT /api/users/123 → tam replace
// PATCH /api/users/123 → kısmi update

// Idempotency örneği:
// PUT /api/orders/456 { status: "shipped" }
// → N kez çağırsan sonuç aynı (idempotent)

// POST /api/cart/items { productId: "abc" }
// → Her çağrıda yeni item eklenir (not idempotent)
```

---

## Status Codes

### 2xx — Success

```typescript
// 200 OK — genel başarı
res.status(200).json(data);

// 201 Created — kaynak oluşturuldu
res.status(201)
   .setHeader("Location", `/api/users/${newUser.id}`)
   .json(newUser);

// 202 Accepted — işlem kuyruğa alındı (async)
res.status(202).json({ jobId: "abc-123", status: "queued" });

// 204 No Content — başarılı ama body yok (DELETE, PUT sonrası)
res.status(204).end();
```

### 3xx — Redirect

```
301 Moved Permanently — SEO için kalıcı yönlendirme (GET olarak tekrar eder)
302 Found — geçici yönlendirme (GET olarak tekrar eder)
307 Temporary Redirect — geçici, method korunur (POST → POST)
308 Permanent Redirect — kalıcı, method korunur (POST → POST)

SEO redirect: 301
Login redirect sonrası: 302
Form POST sonrası redirect: 303 See Other (GET'e zorlar)
API versioning: 308 (method korunur)
```

### 4xx — Client Error

```typescript
// 400 Bad Request — validation hatası
res.status(400).json({
  error: "VALIDATION_ERROR",
  details: [{ field: "email", message: "Invalid format" }],
});

// 401 Unauthorized — authentication gerekli (token yok/geçersiz)
res.status(401)
   .setHeader("WWW-Authenticate", "Bearer")
   .json({ error: "UNAUTHENTICATED" });

// 403 Forbidden — authenticated ama unauthorized
// "Kim olduğunu biliyoruz, ama izni yok"
res.status(403).json({ error: "INSUFFICIENT_PERMISSIONS" });

// 404 Not Found — kaynak yok
res.status(404).json({ error: "NOT_FOUND", resource: "User", id });

// 409 Conflict — state conflict (duplicate, optimistic lock failed)
res.status(409).json({ error: "CONFLICT", message: "Email already taken" });

// 422 Unprocessable Entity — semantik hata (syntax OK ama mantık hatalı)
res.status(422).json({ error: "UNPROCESSABLE", message: "Start > End date" });

// 429 Too Many Requests — rate limit
res.status(429)
   .setHeader("Retry-After", "60")
   .setHeader("X-RateLimit-Limit", "100")
   .setHeader("X-RateLimit-Remaining", "0")
   .setHeader("X-RateLimit-Reset", resetTimestamp.toString())
   .json({ error: "RATE_LIMITED" });
```

### 5xx — Server Error

```typescript
// 500 Internal Server Error — beklenmedik hata
res.status(500).json({ error: "INTERNAL_ERROR", requestId });
// Stack trace'i ASLA expose etme

// 502 Bad Gateway — upstream yanıt vermedi
// 503 Service Unavailable — geçici olarak kullanılamaz (deploy, overload)
res.status(503)
   .setHeader("Retry-After", "30")
   .json({ error: "SERVICE_UNAVAILABLE" });

// 504 Gateway Timeout — upstream timeout
```

---

## ETags + Conditional Requests

```typescript
// ETag: kaynak içeriğinin hash'i
// Conditional GET: ETag değişmediyse 304 Not Modified döner → bandwidth tasarrufu

// Server: ETag header gönder
app.get("/api/users/:id", async (req, res) => {
  const user = await db.users.findById(req.params.id);
  const etag = `"${hashObject(user)}"`;

  res.setHeader("ETag", etag);
  res.setHeader("Cache-Control", "private, max-age=0, must-revalidate");

  // Conditional request: client aynı ETag'i gönderdi mi?
  if (req.headers["if-none-match"] === etag) {
    return res.status(304).end(); // Not Modified — body yok
  }

  res.json(user);
});

// Client: ETag'i sakla, sonraki istekte gönder
const response = await fetch("/api/users/123");
const etag = response.headers.get("etag");

const next = await fetch("/api/users/123", {
  headers: { "If-None-Match": etag ?? "" },
});
// 304 ise → cached data kullan
// 200 ise → yeni data var

// Last-Modified ile de çalışır:
// Server: Last-Modified: Thu, 01 Jan 2026 00:00:00 GMT
// Client: If-Modified-Since: Thu, 01 Jan 2026 00:00:00 GMT
```

---

## Content Negotiation

```typescript
// Accept: client hangi format istediğini belirtir
// Server: en uygun formatı seçer

app.get("/api/reports/:id", (req, res) => {
  const accept = req.headers.accept ?? "application/json";

  if (accept.includes("text/csv")) {
    res.setHeader("Content-Type", "text/csv");
    return res.send(generateCSV(report));
  }
  if (accept.includes("application/pdf")) {
    res.setHeader("Content-Type", "application/pdf");
    return res.send(generatePDF(report));
  }
  // Default: JSON
  res.json(report);
});

// Accept-Language: dil tercihi
// Accept-Encoding: sıkıştırma tercihi
```

---

## Compression

```typescript
// gzip — yaygın, iyi sıkıştırma, hızlı
// brotli — daha iyi sıkıştırma (~15% daha küçük), modern tarayıcı

// Express ile otomatik compression
import compression from "compression";
app.use(compression({
  level: 6,             // 1-9 arası (6: iyi denge)
  threshold: 1024,      // 1KB altını sıkıştırma
  filter: (req, res) => {
    if (req.headers["x-no-compression"]) return false;
    return compression.filter(req, res);
  },
}));

// Ne zaman sıkıştırma YAPMA:
// - Resimler (zaten sıkıştırılmış)
// - Video/audio (zaten sıkıştırılmış)
// - Küçük response'lar (< 1KB — overhead > kazanç)
// - Real-time streaming (latency artışı)
```

---

## CORS Preflight

```typescript
// Simple request → preflight YOK
// Koşullar: GET/HEAD/POST + basit headers + application/x-www-form-urlencoded

// Preflight tetikleyen:
// - PUT, DELETE, PATCH
// - Content-Type: application/json
// - Authorization header
// - Custom headers
// → Browser önce OPTIONS gönderir

app.options("/api/*", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", getAllowedOrigin(req));
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400"); // 24h preflight cache
  res.status(204).end();
});

// Wildcard (*) ile Authorization header gönderilemez
// "Access-Control-Allow-Origin: *" + "Authorization" → CORS error
// Spesifik origin + credentials için:
res.setHeader("Access-Control-Allow-Credentials", "true");
res.setHeader("Access-Control-Allow-Origin", req.headers.origin ?? "");
```

---

## Cache-Control Direktifleri

```
no-cache    → cache'e yaz ama her seferinde revalidate et (304 olabilir)
no-store    → hiç cache'leme — private/sensitive data için
public      → CDN dahil her cache katmanı saklayabilir
private     → yalnızca browser cache (user-specific data)
max-age=N   → N saniye fresh kabul et
s-maxage=N  → CDN için max-age override
must-revalidate → expire sonrası stale kullanma, revalidate et
immutable   → asla değişmeyecek (hashed assets için)
stale-while-revalidate=N → stale dönerken arka planda yenile
```

```typescript
// Static asset (contenthash'li) — 1 yıl cache, immutable
res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

// API response — cache'leme ama revalidate et
res.setHeader("Cache-Control", "private, no-cache");

// Sensitive data — hiç cache'leme
res.setHeader("Cache-Control", "no-store");

// CDN + browser farklı TTL
res.setHeader("Cache-Control", "public, max-age=60, s-maxage=3600");

// Stale-while-revalidate pattern
res.setHeader("Cache-Control", "public, max-age=1, stale-while-revalidate=59");
```

---

## Claude Kurallari

1. **GET endpoint'leri side effect üretmez.** State değiştiren işlemler POST/PUT/PATCH/DELETE olmalı — GET idempotent ve safe olmalı.

2. **Status code semantiğine uy.** 401 vs 403 farkına dikkat: 401 → "kim olduğunu bilmiyorum", 403 → "biliyorum ama izni yok". Yanlış kullanım client'ı yanıltır.

3. **Create işlemlerinde 201 + Location header döndür.** `res.status(201).setHeader("Location", url)` — client yeni kaynağın URL'ini bilmeli.

4. **Rate limiting için 429 + Retry-After header kullan.** Retry-After olmayan 429 client'ın ne zaman tekrar deneyeceğini bilmesini engeller.

5. **ETag veya Last-Modified ile conditional request desteği ekle.** Sık okunan ve nadiren değişen resource'lar için bandwidth ve latency optimizasyonu zorunlu.

6. **Cache-Control header olmayan public endpoint yasak.** Her API endpoint için explicit `Cache-Control` direktifi koy — default browser caching davranışına güvenme.

7. **CORS preflight'ta `Access-Control-Max-Age` set et.** Preflight'ı cache'le (86400s = 24h) — OPTIONS spam'ı önle.
