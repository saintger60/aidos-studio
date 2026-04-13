---
id: frontend-security
title: Frontend Security Protocol
triggers: [frontend security, xss, csrf, csp, sri, dompurify, iframe, clickjacking, browser security]
domains: [frontend, security]
taskTypes: [security-review, feature]
weight: 8
---

# Frontend Security Protocol

## Content Security Policy (CSP)
- Start strict: `default-src 'self'`
- Avoid `'unsafe-inline'` for scripts — use nonces or hashes
- Next.js: configure in `next.config.js` `headers()` or middleware
- Report-only mode first: `Content-Security-Policy-Report-Only` with `report-uri`
- CSP violations → send to `/api/csp-report` endpoint for monitoring

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-{RANDOM}';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https://cdn.example.com;
  connect-src 'self' https://api.example.com;
  frame-ancestors 'none';
  report-uri /api/csp-report;
```

## CORS Policy
- Never use `Access-Control-Allow-Origin: *` for authenticated endpoints
- Allowlist origins explicitly; validate on server
- Frontend: do not set custom headers unless required — triggers preflight
- Cookies: `SameSite=Strict` or `SameSite=Lax`; `Secure` flag always in production

## XSS Prevention
- Never use `dangerouslySetInnerHTML` with user data
- Sanitize HTML with DOMPurify if rich text rendering is required
- Escape all user-provided data rendered in templates
- Use `Content-Type: application/json` — never `text/html` for API responses
- HTTPOnly cookies for session tokens — JS cannot read them

## CSRF Prevention
- For cookie-based auth: use SameSite cookies + CSRF token
- For token-based auth (Authorization header): CSRF not applicable for XHR
- Double-submit cookie pattern as fallback for legacy forms
- Custom request header (`X-Requested-With: XMLHttpRequest`) as simple check

## Clickjacking
- Set `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`
- Never embed your app in an external iframe without explicit intent

## iframe Sandboxing
```html
<iframe sandbox="allow-scripts allow-same-origin" src="..." />
```
- Minimum required permissions in `sandbox` attribute
- Never `allow-top-navigation` on untrusted iframes

## Subresource Integrity (SRI)
- For externally hosted scripts/styles: add `integrity` + `crossorigin` attributes
- Generate hash: `openssl dgst -sha384 -binary file.js | openssl base64 -A`
- Self-hosted assets do not need SRI

## Security Headers Checklist
```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

## Claude Kurallari
- `dangerouslySetInnerHTML` kullanma — DOMPurify ile sanitize et
- Authenticated endpoint'lere `Allow-Origin: *` koyma
- Auth token'i localStorage'a yazma — httpOnly cookie kullan
- Her deploy'da security headers'i Lighthouse veya securityheaders.com ile dogrula
