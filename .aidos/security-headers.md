---
id: security-headers
title: HTTP Security Headers
triggers: [security headers, csp, hsts, x-frame-options, referrer policy, permissions policy, cors, coep, coop]
domains: [security, frontend]
taskTypes: [security-review, feature]
weight: 8
---

# HTTP Security Headers Protocol

HTTP response header'ları tarayıcıya davranış kuralları verir. Eksik veya yanlış header = XSS, clickjacking, MITM, bilgi sızıntısı. Production sitesi securityheaders.com'da en az A derecesi almalı.

## Zorunlu Header Seti

| Header | Amaç | Default |
|---|---|---|
| Content-Security-Policy | XSS koruması | nonce-based |
| Strict-Transport-Security | MITM / SSL strip | max-age=63072000; includeSubDomains; preload |
| X-Content-Type-Options | MIME sniff | nosniff |
| X-Frame-Options | Clickjacking (legacy) | DENY (ve CSP frame-ancestors) |
| Referrer-Policy | URL bilgi sızıntısı | strict-origin-when-cross-origin |
| Permissions-Policy | API kısıtı | camera=(), microphone=(), geolocation=() |
| Cross-Origin-Opener-Policy | Spectre, cross-origin isolation | same-origin |
| Cross-Origin-Embedder-Policy | Isolated context | require-corp |
| Cross-Origin-Resource-Policy | Cross-site yükleme | same-site |

## CSP: nonce-based, strict-dynamic

```js
// WRONG - unsafe-inline tum XSS'i geri aciyor
"Content-Security-Policy": "default-src 'self' 'unsafe-inline' 'unsafe-eval'"

// RIGHT - nonce + strict-dynamic (modern, guvenli)
// Her istekte yeni nonce uret, inline <script nonce="..."> icinde kullan
const nonce = crypto.randomBytes(16).toString('base64')
res.setHeader('Content-Security-Policy', [
  `default-src 'self'`,
  `script-src 'nonce-${nonce}' 'strict-dynamic' https:`,
  `style-src 'self' 'nonce-${nonce}'`,
  `img-src 'self' data: https:`,
  `font-src 'self'`,
  `connect-src 'self' https://api.example.com`,
  `frame-ancestors 'none'`,        // X-Frame-Options'i override eder
  `base-uri 'self'`,
  `form-action 'self'`,
  `object-src 'none'`,
  `upgrade-insecure-requests`,
  `report-uri /csp-report`,         // ihlalleri topla
  `report-to csp-endpoint`
].join('; '))
```

**CSP hash**: static inline için `'sha256-BASE64HASH'`. Nonce dinamik sayfalar için tercih edilir.

## HSTS: Preload Listesine Kayıt

```nginx
# Nginx - 2 yil + alt domain'ler + preload
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
```

Domain'i hstspreload.org'a ekle → Chrome/Firefox built-in listesine gir → HTTP'ye hiç dönemezsin. Önce 300s → 1gün → 1yıl → 2yıl aşamalı test et. **Rollback zor**; dikkatli ol.

## Next.js next.config.js

```js
// next.config.js - Next 14+
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), fullscreen=(self)' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
]

module.exports = {
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  }
}
// NOT: CSP middleware'den ver (nonce dinamik olmali)
```

## Express + Helmet

```js
import helmet from 'helmet'
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", (req, res) => `'nonce-${res.locals.nonce}'`],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      frameAncestors: ["'none'"],
      reportUri: '/csp-report',
    },
  },
  strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true, preload: true },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
}))
```

## SRI (Subresource Integrity) — CDN Script'leri İçin

```html
<!-- WRONG - CDN ele gecerse senin sitende kod calistirir -->
<script src="https://cdn.example.com/lib.js"></script>

<!-- RIGHT - hash eslesmezse tarayici calistirmaz -->
<script src="https://cdn.example.com/lib.js"
        integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC"
        crossorigin="anonymous"></script>
```

Hash üret: `openssl dgst -sha384 -binary lib.js | openssl base64 -A`

## Cross-Origin İzolasyon (SharedArrayBuffer için)

```
Cross-Origin-Opener-Policy: same-origin     # popup'tan izole
Cross-Origin-Embedder-Policy: require-corp  # tum embedded kaynaklar CORP/CORS
Cross-Origin-Resource-Policy: same-site     # resource'lari sadece same-site'a ver
```

Bunlar olmadan `SharedArrayBuffer`, `performance.measureUserAgentSpecificMemory()` kullanılamaz.

## CSP Reporting (report-to)

```js
// /csp-report endpoint
app.post('/csp-report', express.json({ type: 'application/csp-report' }), (req, res) => {
  const violation = req.body['csp-report']
  logger.warn('CSP violation', {
    blocked: violation['blocked-uri'],
    directive: violation['violated-directive'],
    source: violation['source-file']
  })
  res.status(204).end()
})
```

Önce `Content-Security-Policy-Report-Only` ile test et, rapor topla, sonra enforce'a çevir.

## Test Tool'ları

- **securityheaders.com** — overall grade (A+ hedef)
- **observatory.mozilla.org** — Mozilla'nın daha sıkı denetimi
- **csp-evaluator.withgoogle.com** — CSP policy'i analiz eder
- **chrome DevTools → Security tab** — aktif header'lar + CSP ihlalleri

## Claude Kurallari

- Yeni Next.js/Express projesinde 9 zorunlu header'ı ilk PR'da ekle
- CSP'de `'unsafe-inline'` ve `'unsafe-eval'` ASLA kullanma; nonce veya hash şart
- HSTS preload'a geçmeden önce 24 saat `max-age=300` ile test et, sonra 63072000 yap
- `X-Frame-Options: DENY` + `CSP frame-ancestors 'none'` ikisini de yaz (defans derinliği)
- CDN'den çekilen her `<script>`/`<link>` için `integrity` SRI zorunlu
- Production'a gitmeden önce securityheaders.com'da A+ al; PR'a screenshot ekle
- CSP ihlali report endpoint'i her zaman aktif; ihlaller Sentry/Datadog'a düşsün
- `Permissions-Policy` default: camera, microphone, geolocation kapalı; ihtiyaç duyduğun feature'ı açıkça aç
- `Content-Security-Policy-Report-Only` ile önce 7 gün dene, sonra enforce et
