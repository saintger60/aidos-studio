---
id: soc2-protocol
title: SOC 2 / ISO 27001 Compliance
triggers: [soc2, soc 2, iso 27001, compliance, audit, controls, trust services, certification]
domains: [compliance, security]
taskTypes: [audit, security-review]
weight: 7
---

# SOC 2 / ISO 27001 Compliance Protocol

## Trust Service Criteria (SOC 2)
```
1. Security (CC) — access control, encryption, vuln management
2. Availability (A) — uptime SLAs, DR, capacity planning
3. Processing Integrity (PI) — data accuracy, error handling
4. Confidentiality (C) — data classification, NDA, access control
5. Privacy (P) — GDPR/KVKK alignment
```

## Control Mapping (Minimum)
```
Access Control:
  - MFA for all admin accounts
  - SSO (SAML/OIDC) for team access
  - Quarterly access review
  - Principle of least privilege
  - Automatic deprovisioning on offboarding

Change Management:
  - All changes through PR + review
  - CI/CD pipeline (no manual deploys)
  - Rollback capability
  - Change log (git history)

Incident Response:
  - Documented incident process (incident-management.md)
  - Incident log retention (1 year)
  - Post-mortem + action items

Monitoring:
  - Log retention (90 days min)
  - Alert on security events
  - Audit trail for admin actions

Vulnerability Management:
  - Dependency scanning (weekly)
  - Secret scanning (pre-commit)
  - Penetration testing (annual)
  - Remediation SLAs: critical=24h, high=7d, medium=30d
```

## Audit Evidence Collection
```
Otomatik toplanabilir:
  - Git history (change management)
  - CI/CD logs (deployment process)
  - Gate results (quality controls)
  - Dependency audit reports
  - Secret scan results
  - Access logs

Manuel gerekli:
  - Access review records
  - Training records
  - Vendor assessments
  - Business continuity plan
```
