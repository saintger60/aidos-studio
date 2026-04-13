---
id: security-architecture
title: Security Architecture Protocol
triggers: [security architecture, threat model, defense in depth, zero trust, security design, controls]
domains: [security]
taskTypes: [security-review, discovery]
weight: 9
---

# Security Architecture Protocol

## Defense in Depth

Katmanlar soldan sağa, dıştan içe:
```
Internet → WAF → Load Balancer → API Gateway → Service Mesh → App → DB
           ↓          ↓               ↓              ↓          ↓    ↓
        DDoS/IP    TLS Term       Auth/Rate       mTLS/Authn  RBAC  Encryption
        Filtering  HSTS/CSP       Limit/JWT       Authz       Input  at-rest
```

- Her katman bağımsız savunma sağlamalı — bir katman atlanırsa diğerleri tutar
- Single point of failure yok — savunma mekanizmaları redundant

## STRIDE Threat Modeling

Her yeni feature veya servis için tehdit modeli yaz:

| STRIDE | Tehdit | Kontrol |
|--------|--------|---------|
| **S**poofing | Kimlik sahtekarlığı | MFA, mTLS, signed tokens |
| **T**ampering | Veri manipülasyonu | İmza doğrulama, audit log |
| **R**epudiation | İnkar | Immutable audit log |
| **I**nformation Disclosure | Veri sızıntısı | Encryption, RBAC, masking |
| **D**enial of Service | Servis dışı bırakma | Rate limit, circuit breaker |
| **E**levation of Privilege | Yetki yükseltme | Least privilege, RBAC |

```bash
# Threat model şablonu: her sprint başında review
# tools: OWASP Threat Dragon, Microsoft Threat Modeling Tool
```

## Trust Boundaries

- External (internet) ↔ DMZ: tamamen güvensiz — validate everything
- DMZ ↔ Internal: yarı güvenli — authenticated, rate-limited
- Internal ↔ DB tier: güvenli — encryption in transit, least privilege
- Servisler arası: mTLS + JWT audience claim

## Security Principles

**Zero Trust**: "Never trust, always verify"
- Her request kimlik doğrulama ve yetkilendirme ister
- Network lokasyonu güven göstergesi değil

**Secure by Default**:
- Yeni endpoint default olarak closed
- Config'de güvensiz özellikler opt-in olmalı

**Fail Secure**:
- Hata durumunda deny — erişim verme
- Circuit breaker: downstream hata → fail closed

**Separation of Concerns**:
- Auth servisi ayrı deploy unit
- Secrets management ayrı

## Supply Chain Security (SBOM)

```bash
# SBOM üret — her build'de
syft myapp:latest -o spdx-json > sbom.json
grype sbom:./sbom.json  # CVE tarama

# Artifact imzalama (Sigstore/cosign)
cosign sign --key cosign.key myregistry/myapp:v1.2.3
cosign verify --key cosign.pub myregistry/myapp:v1.2.3
```

- SBOM formatı: SPDX veya CycloneDX
- Her Docker image'ı imzala — supply chain attack koruması
- Dependency pinning: hash-pinned dependencies (`npm ci`, `pip install --require-hashes`)

## Security Headers

```typescript
// Express helmet konfigürasyonu
import helmet from 'helmet';
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'strict-dynamic'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
```

## Incident Response Tripleti

- **Detect**: SIEM alerting, anomaly detection
- **Contain**: feature flag ile kapat, IP ban, credential revoke
- **Recover**: runbook, rollback planı, post-mortem

---

## Claude Kurallari

1. Her yeni API surface için STRIDE tablosu doldur — PR template'e ekle.
2. Trust boundary geçişlerinde her zaman re-authenticate et.
3. Security header'lar olmadan endpoint oluşturma (helmet veya eşdeğeri).
4. SBOM olmadan container image build etme — CI'a ekle.
5. Artifact imzasız registry'e push etme — cosign zorunlu.
6. "Güvenli network içindeyiz" gerekçesiyle internal endpoint'lere auth koyma.
7. Dependency hash pinning olmadan lock file commit etme.
