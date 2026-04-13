---
id: environment-strategy
title: Environment Strategy Protocol
triggers: [environments, dev staging prod, env strategy, preview env, ephemeral, env config, ortam]
domains: [devops, infrastructure]
taskTypes: [infra-setup]
weight: 7
---

# Environment Strategy Protocol

## Environment Tiers

| Tier       | Trigger            | Lifespan     | Data       | Auto-deploy |
|------------|--------------------|--------------|------------|-------------|
| preview    | PR open            | PR lifetime  | synthetic  | yes         |
| dev        | merge to develop   | permanent    | anonymized | yes         |
| staging    | merge to main      | permanent    | production clone (masked) | yes |
| prod       | manual / scheduled | permanent    | live       | no          |

## Dev/Staging/Prod Parity

- Same Docker image, same Helm chart, different values files
- Same infrastructure topology — no "staging uses SQLite" exceptions
- Database: staging uses same engine version as prod, different cluster
- Third-party services: use sandbox/test accounts in non-prod, not mocked

```yaml
# values-staging.yaml
replicaCount: 1        # scaled down
resources:
  requests:
    cpu: 100m
    memory: 128Mi
  limits:
    cpu: 500m
    memory: 512Mi
```

```yaml
# values-prod.yaml
replicaCount: 3
resources:
  requests:
    cpu: 500m
    memory: 512Mi
  limits:
    cpu: 2000m
    memory: 2Gi
```

## Ephemeral Environments

Created per PR, destroyed on PR close/merge.

```yaml
# .github/workflows/preview.yml
on:
  pull_request:
    types: [opened, synchronize, reopened, closed]

jobs:
  deploy-preview:
    if: github.event.action != 'closed'
    steps:
      - name: Deploy to preview
        run: |
          helm upgrade --install pr-${{ github.event.number }} ./chart \
            --namespace preview-${{ github.event.number }} \
            --create-namespace \
            -f values-preview.yaml \
            --set image.tag=${{ github.sha }}

  destroy-preview:
    if: github.event.action == 'closed'
    steps:
      - run: helm uninstall pr-${{ github.event.number }} -n preview-${{ github.event.number }}
      - run: kubectl delete namespace preview-${{ github.event.number }}
```

Preview URL format: `https://pr-{number}.preview.{domain}`

## Environment Variable Management

```
Level 1: Defaults in code (non-sensitive, safe to commit)
Level 2: values.yaml per environment (non-sensitive config)
Level 3: Kubernetes Secrets / Vault (sensitive at runtime)
Level 4: CI/CD secrets (deploy-time only)
```

Never promote secrets via environment variable files. Use external-secrets-operator:

```yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: api-credentials
spec:
  secretStoreRef:
    name: vault-backend
    kind: ClusterSecretStore
  target:
    name: api-credentials
  data:
    - secretKey: API_KEY
      remoteRef:
        key: secret/prod/api
        property: key
```

## Feature Branch Previews

Branch naming convention controls deployment:
- `feat/*` → preview environment (auto)
- `fix/*` → preview environment (auto)
- `chore/*` → no preview (skip)

Preview environments share a resource quota namespace. Total previews capped at 10 concurrent.

## Promotion Flow

```
feature branch → preview (automatic)
     ↓ PR merge
   develop → dev (automatic)
     ↓ release cut
    main → staging (automatic, smoke tested)
     ↓ manual approval + change ticket
    staging → prod (gated)
```

Hotfix bypass: `hotfix/*` → staging → prod with expedited approval (30 min SLA).

## Claude Kurallari

- Preview environment olusturulurken namespace'i `preview-{pr-number}` formatinda yap
- Prod ortamina otomatik deploy ekleme — manual approval gate koru
- Environment variable'lari kod icerisine hardcode etme
- `values-prod.yaml` dosyasinda replica count'u dusurme
- Ephemeral environment temizligini unutma — PR kapaninca destroy job calis
- Farkli ortam icin farkli Docker image olusturma — ayni image, farkli config
