---
id: abuse-prevention
title: Abuse Prevention Protocol
triggers: [abuse, spam, bot, fraud, rate limit, captcha, abuse detection, trust safety]
domains: [security, backend]
taskTypes: [feature, security-review]
weight: 6
---

# Abuse Prevention Protocol

## Bot Koruma

### Level 1: Basic
```
- Rate limiting (API bazli — api-strategy.md)
- Honeypot fields (form'lara gorunmez alan ekle)
- User-Agent check (bilinen bot UA'lari engelle)
```

### Level 2: CAPTCHA
```
Ne zaman:
  - Kayit formu
  - Login (3 basarisiz deneme sonrasi)
  - Yorum/icerik gonderimi
  - Contact form

Secenekler:
  - Cloudflare Turnstile (ucretsiz, privacy-friendly)
  - hCaptcha (ucretsiz)
  - reCAPTCHA v3 (score-based, gorunmez)
```

### Level 3: Advanced
```
- IP-based rate limiting + geo-blocking
- Device fingerprinting
- Behavioral analysis (mouse movement, typing speed)
- Account age restrictions (yeni hesap = sinirli)
```

## Icerik Moderasyonu

```
User-generated content (UGC) olan projelerde:
1. Pre-moderation: icerik onaydan sonra gorunur (guvendi ama yavas)
2. Post-moderation: icerik hemen gorunur, sonra review (hizli ama riskli)
3. AI-assisted: otomatik filtre + insan review (dengeli)

Otomatik filtre:
  - Kufur / hate speech detection
  - Spam detection (link sayisi, tekrarlayan icerik)
  - NSFW image detection (API: Google Vision, AWS Rekognition)
  - PII detection (email, telefon, TC kimlik)
```

## Brute Force Koruma

```
Login:
  - 5 basarisiz deneme -> 15 dakika kilitle
  - 10 basarisiz deneme -> 1 saat kilitle + email uyarisi
  - 20 basarisiz deneme -> hesap kilidi + admin bildirimi

Password reset:
  - 3 istek/saat limiti
  - Token: 1 saat gecerli, tek kullanimlik
  - ASLA "bu email kayitli degil" deme (enumeration onleme)

API:
  - API key: 1000 req/saat
  - Auth token: 300 req/dakika
  - Public: 60 req/dakika
```

## .env.example
```
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100
```
