---
id: dependency-management
title: Dependency Management Protocol
triggers: [dependencies, npm, renovate, dependabot, cve, lockfile, package json, supply chain, version pin]
domains: [devops, security]
taskTypes: [security-review, infra-setup]
weight: 7
---

# Dependency Management Protocol

## Dependency Ekleme Kurallari

```
Yeni dependency eklemeden ONCE:
1. Gercekten gerekli mi? (stdlib / kucuk util ile yazilabilir mi?)
2. Bundle size etkisi (bundlephobia.com kontrol)
3. Maintenance durumu (son commit ne zaman, issue sayisi)
4. License uyumlu mu (GPL YASAK — compliance/legal-compliance.md)
5. Guvenlik acigi var mi (npm audit / pip-audit)
6. Alternatifler? (daha kucuk, daha aktif)
```

## Version Pinning

```
DOGRU (exact):
  "next": "14.1.0"
  "react": "18.2.0"

KABUL EDILEBILIR (minor):
  "next": "^14.1.0"
  "react": "^18.2.0"

YASAK (major range):
  "next": "*"
  "react": ">=18"

Lock file DAIMA commit'e dahil:
  package-lock.json / yarn.lock / pnpm-lock.yaml
  Pipfile.lock / poetry.lock
  go.sum
  Cargo.lock
```

## Guncelleme Stratejisi

```
Haftalik:  Security patch'leri (npm audit fix)
Aylik:     Minor version updates (test suite ile dogrula)
Ceyreklik: Major version updates (breaking change analizi)

Otomatik: Dependabot / Renovate bot
  - Security: auto-merge (minor/patch)
  - Non-security: PR olustur, review gerekli
```

## Audit

```
Gate step (enterprise):
{
  "name": "Dependency Audit",
  "cmd": "npm audit --audit-level=high",
  "devSkip": true
}

Python: pip-audit
Go: govulncheck
Ruby: bundle audit
.NET: dotnet list package --vulnerable
```
