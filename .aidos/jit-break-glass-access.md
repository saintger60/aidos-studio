---
id: jit-break-glass-access
title: Just-in-Time Access + Break-Glass
triggers: [jit access, break glass, pam, privileged access, temporary access, elevation, zero standing]
domains: [security, auth]
taskTypes: [feature, security-review]
weight: 5
---

# Just-in-Time Access + Break-Glass + PAM

## Why Standing Access Is Dangerous

- **Insider threat** — disgruntled or compromised employee with prod access
- **Blast radius** — stolen credential = full production takeover
- **Audit noise** — who accessed what when no one cares until incident hits
- **Compliance** — SOC2, ISO27001, HIPAA all push for least privilege

Principle: **No one has production write access by default. Access is
requested per task, approved, time-limited, fully audited.**

## JIT Access Principle

1. User requests access ("deploy hotfix to payment-service")
2. Approver reviews (peer, manager, or automation)
3. Temporary credentials issued for a time window (e.g., 2 hours)
4. Session recorded (keystrokes, commands, queries)
5. Access auto-revokes when window ends
6. Audit log keeps everything forever

## Tools

| Tool | Scope |
|------|-------|
| AWS IAM Identity Center | Temporary AWS role credentials |
| Teleport | SSH, DB, K8s, app JIT + session record |
| StrongDM | DB, SSH, K8s, cloud gateway |
| ConductorOne | Identity governance + JIT workflow |
| Google BeyondCorp | Zero-trust network access |
| HashiCorp Boundary | Target access brokering |
| Okta Privileged Access | Enterprise PAM |

## Approval Workflows

- **Auto-approval** — low-risk actions (read-only docs, staging logs)
- **Peer approval (buddy)** — any engineer on the team can approve
- **Manager approval** — required for prod writes, DB schema changes
- **Dual approval** — two humans for destructive ops (delete table, rotate master key)

```yaml
# Ornek policy — ConductorOne benzeri
resource: prod-postgres
actions:
  read:
    approval: auto
    duration: 2h
  write:
    approval: peer
    duration: 1h
    justification_required: true
  schema_change:
    approval: dual
    approvers: [manager, dba]
    duration: 30m
    session_recording: required
```

## Break-Glass Access

Emergency override when the normal JIT flow is too slow (production on fire at 3am, approver asleep).

- **High friction** — multi-factor auth, typed justification, ticket ID
- **Time-bounded** — 30-60 min max
- **Alerted** — PagerDuty + Slack + security team in real time
- **Post-incident review** — every break-glass triggers mandatory PIR within 24h
- **Physical analogy** — the glass MUST be broken; using it is visible

```bash
# Break-glass CLI ornegi
$ break-glass request \
    --target prod-payment-db \
    --duration 30m \
    --incident INC-4421 \
    --justification "Payment processor down, restoring replica"
# MFA prompt -> notification -> credentials issued
```

## PAM (Privileged Access Management)

- **Vault-based credentials** — HashiCorp Vault, AWS Secrets Manager, CyberArk
- **Session recording** — `gotty`, Teleport, StrongDM capture every keystroke
- **Ephemeral SSH certs** — Vault SSH secrets engine issues short-lived certs (no persistent `authorized_keys`)
- **Database credential rotation** — rotate every access or every hour

```bash
# Ephemeral SSH cert — 1 saat gecerli, sonra cope
$ vault write -field=signed_key ssh-client-signer/sign/my-role \
    public_key=@$HOME/.ssh/id_rsa.pub \
    ttl=1h > ~/.ssh/id_rsa-cert.pub
```

## Just-Enough Access

Don't just limit duration — limit scope.

- **Role scoping** — `read-only` vs `write` vs `admin`
- **Resource scoping** — only `users` table, not the whole DB
- **Action scoping** — `SELECT` only, no `UPDATE`/`DELETE`

## Access Review Cadence

- **Quarterly** — every user's access reviewed by manager (SOC2 requirement)
- **Role change** — deprovision immediately on transfer
- **Offboarding** — revoke within 1 hour (use SCIM automation)

## Audit Trail

Every access request, approval, session, and command must land in a SIEM:
- Splunk, Elastic SIEM, Datadog Cloud SIEM, Panther
- Immutable storage (WORM S3, Object Lock)
- Retention per compliance (SOC2: 1yr, HIPAA: 6yr)

## Wrong: Standing admin role

```hcl
# BU KOTU — admin sonsuza kadar acik
resource "aws_iam_user" "alice" {
  name = "alice"
}
resource "aws_iam_user_policy_attachment" "admin" {
  user       = aws_iam_user.alice.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
  # Sonsuza kadar admin. Alice saldiriya ugrarsa ortam komple dusuyor.
}
```

## Right: JIT with time-boxed role assumption

```hcl
# Temel kullanici sadece read-only, admin icin role assume gerekli
resource "aws_iam_role" "prod_admin" {
  name = "prod-admin-jit"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = { AWS = "arn:aws:iam::123:user/alice" }
      Action = "sts:AssumeRole"
      Condition = {
        # Sadece MFA ve max 2 saat session
        Bool = { "aws:MultiFactorAuthPresent" = "true" }
        NumericLessThan = { "aws:MultiFactorAuthAge" = "900" }
      }
    }]
  })
  max_session_duration = 7200 # 2 saat
}
```

```bash
# Alice prod'a girmesi gerektiginde:
$ aws sts assume-role \
    --role-arn arn:aws:iam::123:role/prod-admin-jit \
    --role-session-name "deploy-hotfix-INC4421" \
    --duration-seconds 7200
# -> 2 saat sonra erisim otomatik biter
```

## Claude Kurallari

- Production write access asla kalici olarak verme — her zaman JIT + time-boxed
- Break-glass mekanizmasi kur ama yuksek friction ile (MFA + gerekce + ticket)
- Her break-glass kullanimi icin 24 saat icinde post-incident review zorunlu
- Session recording'i prod SSH/DB icin aktif tut — Teleport, StrongDM veya gotty
- SSH icin kalici `authorized_keys` kullanma — Vault SSH secrets engine ile ephemeral cert
- DB credential'lari her erisim sonrasi veya en gec saatlik rotate et
- Quarterly user access review yap — SOC2 gereksinimi
- Offboarding'de 1 saat icinde tum erisimleri kes (SCIM otomasyonu ile)
- Her erisim request/approval/session'i immutable SIEM'e yolla (WORM storage)
- Least privilege'i hem duration hem scope olarak uygula — role + resource + action
