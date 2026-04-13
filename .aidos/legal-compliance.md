---
id: legal-compliance
title: Legal & Compliance Protocol
triggers: [legal compliance, regulatory, terms, privacy, compliance]
domains: [compliance, governance]
taskTypes: [audit, docs]
weight: 5
---

# Legal & Compliance Protocol

## GDPR / KVKK Uyumluluk

### Zorunlu Yapilar

#### 1. Privacy Policy
```
Her projede /privacy sayfasi ZORUNLU.
Icermeli:
- Hangi veriler toplanir
- Neden toplanir (legal basis)
- Nasil saklanir
- Kimlerle paylasilir
- Kullanici haklari (access, delete, export)
- Cookie kullanimi
- Iletisim bilgileri
```

#### 2. Cookie Consent
```
Web projelerinde cookie banner ZORUNLU:
- Zorunlu cookies: her zaman aktif (session, security)
- Analytics cookies: kullanici onayi gerekli
- Marketing cookies: kullanici onayi gerekli
- Tercihler kaydedilmeli (localStorage veya cookie)
- Reddedildiginde: analytics/marketing yuklenmemeli
```

#### 3. Data Retention
```
Kullanici verileri icin retention policy:
- Active account data: hesap aktif oldugu surece
- Deleted account: 30 gun icinde silme
- Logs: max 90 gun
- Analytics: anonymized, 2 yil
- Backups: max 30 gun
```

#### 4. Data Export (Right to Portability)
```
Kullanici tum verisini export edebilmeli:
- JSON format
- API endpoint: GET /api/v1/me/export
- Veya admin panel'den tetikleme
- Max 72 saat icinde hazir
```

#### 5. Data Deletion (Right to Erasure)
```
Kullanici hesabini silebilmeli:
- Soft delete (30 gun grace period)
- Hard delete (30 gun sonra)
- Cascading delete (iliskili veriler)
- Third-party'lere silme bildirimi
- Backup'lardan silme (next rotation)
```

### .env.example'a Eklenecekler
```
GDPR_CONTACT_EMAIL=privacy@company.com
DATA_RETENTION_DAYS=90
COOKIE_CONSENT_ENABLED=true
```

## License Compliance

### Dependency License Check
```
Izin verilen lisanslar:
  MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, 0BSD

Dikkatli kullan (legal review gerekli):
  LGPL-2.1, LGPL-3.0, MPL-2.0, CC-BY-4.0

YASAK (commercial projede kullanma):
  GPL-2.0, GPL-3.0, AGPL-3.0, CC-BY-NC, SSPL

Gate step:
  npx license-checker --failOn "GPL-2.0;GPL-3.0;AGPL-3.0"
```

### Attributions
```
Kullanilan open-source kutuphaneler icin:
- NOTICES.md veya licenses/ klasoru
- Build zamani otomatik uret
- App icinde "Open Source Licenses" sayfasi (mobile)
```

## Security Compliance

### OWASP Top 10 Kontrol Listesi
```
1. Injection         → Parameterized queries, input validation
2. Broken Auth       → JWT best practices, session management
3. Sensitive Data    → Encryption at rest + in transit, no secrets in code
4. XXE              → XML parser disabled, JSON tercih
5. Broken Access    → RBAC, resource-level authorization
6. Misconfig        → Security headers, no debug in prod
7. XSS              → Output encoding, CSP headers
8. Insecure Deser   → Input validation, schema validation
9. Known Vulns      → npm audit, dependency updates
10. Logging         → Structured logging, no sensitive data in logs
```

### Security Headers (Web)
```
Content-Security-Policy: default-src 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 0
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

## Claude Kurallari

1. User data topluyorsan -> consent mekanizmasi ZORUNLU
2. Yeni dependency -> license kontrol et
3. Auth endpoint -> OWASP standartlarina uy
4. Cookie/tracking -> consent sonrasi yukle
5. Kullanici silme istegi -> cascade delete implement et
6. Sensitive data -> encrypt at rest + in transit
