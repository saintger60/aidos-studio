---
id: secrets-management
title: Secrets Management Protocol
triggers: [secrets, vault, secret manager, env vars, api keys, rotation, hashicorp vault, aws secrets manager, .env]
domains: [security, devops]
taskTypes: [security-review, infra-setup]
weight: 9
---

# Secrets Management Protocol

## Temel Kurallar

- Secret asla source code'da olmaz — `.env` dosyası dahil git'e commit edilmez
- Secret asla log'a yazılmaz — maskeleme zorunlu
- Secret asla client-side bundle'a girmez
- Rotation olmayan secret = technical debt

## .gitignore Zorunlu Pattern'ler

```gitignore
# Secrets
.env
.env.*
!.env.example
*.pem
*.key
*.p12
*.pfx
secrets/
vault-token
.vault-token
serviceAccountKey.json
*credentials*.json
aws-credentials
```

## HashiCorp Vault

```bash
# Secret okuma
vault kv get secret/myapp/database

# Dynamic credential (geçici DB kullanıcısı)
vault read database/creds/my-role

# Lease renewal
vault lease renew <lease_id>
```

- AppRole auth: CI/CD için. Kubernetes auth: K8s pod'lar için
- Lease TTL: 1 saat (dynamic creds). Secret rotation: 90 gün
- Vault agent: sidecar olarak çalıştır, file injection yap

## AWS Secrets Manager

```typescript
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManagerClient({ region: 'us-east-1' });

async function getSecret(secretName: string): Promise<Record<string, string>> {
  const response = await client.send(
    new GetSecretValueCommand({ SecretId: secretName })
  );
  return JSON.parse(response.SecretString!);
}
```

- IAM role ile erişim — access key kullanma
- Automatic rotation: Lambda rotator ile
- VPC endpoint: internet üzerinden değil private erişim
- Cross-account: resource policy ile

## Environment Injection

```yaml
# Kubernetes: secret'ı env var olarak inject et
env:
  - name: DB_PASSWORD
    valueFrom:
      secretKeyRef:
        name: db-secret
        key: password

# Vault agent sidecar ile file injection
annotations:
  vault.hashicorp.com/agent-inject: "true"
  vault.hashicorp.com/agent-inject-secret-config: "secret/myapp/config"
```

## Rotation Stratejisi

- Database password: 90 günde bir, zero-downtime (dual credential rotation)
- API key: 30 günde bir veya compromise durumunda hemen
- TLS sertifika: 90 günde bir (cert-manager ile otomatik)
- JWT signing key: 365 günde bir, key versioning ile

```bash
# AWS Secrets Manager otomatik rotation
aws secretsmanager rotate-secret \
  --secret-id MyDatabaseSecret \
  --rotation-lambda-arn arn:aws:lambda:... \
  --rotation-rules AutomaticallyAfterDays=90
```

## Secret Scanning (Pre-commit)

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.0
    hooks:
      - id: gitleaks
  - repo: https://github.com/Yelp/detect-secrets
    rev: v1.4.0
    hooks:
      - id: detect-secrets
        args: ['--baseline', '.secrets.baseline']
```

## .env.example Şablonu

```bash
# .env.example — gerçek değer yazma, placeholder kullan
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
JWT_SECRET=<generate-with-openssl-rand-base64-32>
AWS_ACCESS_KEY_ID=<from-iam-console>
STRIPE_SECRET_KEY=sk_live_<your-key>
```

---

## Claude Kurallari

1. `.env` dosyası git'e commit edilirse — hemen `git filter-repo` ile history'den temizle.
2. Secret'ı `console.log` veya error message'a yazma.
3. `process.env.SECRET` değerini doğrudan response body'ye koyma.
4. CI/CD'de secret'ları platform secret store'undan oku (GitHub Secrets, GitLab CI Variables).
5. Rotation için script/automation yaz — manuel rotation kabul edilemez.
6. `.env.example` dosyasında sadece placeholder — asla gerçek değer.
7. Pre-commit hook'u olmayan repoya secret commit etme riski yüksek — hook ekle.
