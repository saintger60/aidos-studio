---
id: gitops-protocol
title: GitOps Protocol
triggers: [gitops, argocd, flux, declarative, git source of truth, kubernetes deployment, gitops workflow]
domains: [devops, infrastructure]
taskTypes: [infra-setup]
weight: 7
---

# GitOps Protocol

## Core Principle

Git is the single source of truth. No manual `kubectl apply` or `helm upgrade` in production. All changes via PR → merge → reconciliation.

## Repository Structure

```
gitops-repo/
  apps/
    base/
      service-a/
        deployment.yaml
        service.yaml
        kustomization.yaml
    overlays/
      dev/
        kustomization.yaml   # patches for dev
      staging/
        kustomization.yaml
      prod/
        kustomization.yaml
  infrastructure/
    cert-manager/
    ingress-nginx/
    monitoring/
  clusters/
    dev/
      apps.yaml              # ArgoCD Application manifests
    staging/
    prod/
```

## ArgoCD Application Definition

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: service-a-prod
  namespace: argocd
  finalizers:
    - resources-finalizer.argocd.argoproj.io
spec:
  project: production
  source:
    repoURL: https://github.com/org/gitops-repo
    targetRevision: main
    path: apps/overlays/prod/service-a
  destination:
    server: https://kubernetes.default.svc
    namespace: production
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
      - PrunePropagationPolicy=foreground
    retry:
      limit: 3
      backoff:
        duration: 5s
        maxDuration: 3m
        factor: 2
```

## Reconciliation Policy

| Environment | Sync Mode   | Prune | Self-Heal |
|-------------|-------------|-------|-----------|
| dev         | auto        | yes   | yes       |
| staging     | auto        | yes   | yes       |
| prod        | auto        | yes   | yes (with notify) |

Self-heal alert: Slack notification when prod drifts and is auto-corrected.

## Drift Detection

ArgoCD health dashboard monitors sync status. Alert triggers when:
- App status = `OutOfSync` for > 5 minutes
- Health status = `Degraded`

```yaml
# argocd-notifications configmap
trigger.on-sync-failed: |
  - when: app.status.operationState.phase in ['Error', 'Failed']
    send: [slack-notify, pagerduty-low]
trigger.on-health-degraded: |
  - when: app.status.health.status == 'Degraded'
    send: [slack-notify, pagerduty-high]
```

## Sealed Secrets

All secrets committed to git as `SealedSecret`. Never commit raw `Secret`.

```bash
# Seal a secret
kubectl create secret generic db-creds \
  --from-literal=password=supersecret \
  --dry-run=client -o yaml | \
  kubeseal --controller-namespace=sealed-secrets \
  --format=yaml > sealed-db-creds.yaml
```

```yaml
# sealed-db-creds.yaml (safe to commit)
apiVersion: bitnami.com/v1alpha1
kind: SealedSecret
metadata:
  name: db-creds
  namespace: production
spec:
  encryptedData:
    password: AgBy3i4OJSWK+PiTySYZZA9rO43cGDEq...
```

Sealed Secrets controller decrypts at runtime. Re-seal on key rotation.

## Progressive Delivery

Using Argo Rollouts for canary deployments:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
spec:
  strategy:
    canary:
      steps:
        - setWeight: 5
        - pause: {duration: 10m}
        - setWeight: 20
        - pause: {duration: 10m}
        - analysis:
            templates:
              - templateName: error-rate
        - setWeight: 100
      analysis:
        successConditionMetricJsonPath: $.value[0] < 1
```

Automatic rollback on error-rate threshold breach. No manual intervention needed.

## Image Update Automation

```yaml
# Flux ImageUpdateAutomation
apiVersion: image.toolkit.fluxcd.io/v1beta1
kind: ImageUpdateAutomation
metadata:
  name: service-a
spec:
  interval: 1m
  sourceRef:
    kind: GitRepository
    name: gitops-repo
  git:
    commit:
      author:
        name: FluxBot
        email: flux@org.com
      messageTemplate: "chore(deploy): update {{.AutomationObject.Name}} to {{.NewValue}}"
  update:
    strategy: Setters
```

## Claude Kurallari

- `kubectl apply` komutunu production'da dogrudan calistirma — GitOps repo'ya PR ac
- Raw `Secret` manifest'i git'e commit etme — sadece `SealedSecret`
- ArgoCD sync policy'yi `manual` yapma (prod dahil) — self-heal korur
- Drift alert'ini kapatma veya suppress etme
- Image tag'ini `latest` olarak gitops repo'ya yazma — sha tag kullan
- Rollout'ta canary adimlarini atlama — hepsini koru
- ArgoCD finalizer'i kaldirma — cascade delete gerekir
