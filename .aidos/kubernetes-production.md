---
id: kubernetes-production
title: Kubernetes Production
triggers: [kubernetes, k8s, helm, kustomize, pod, deployment, ingress, operator, eks, gke]
domains: [infrastructure, devops]
taskTypes: [infra-setup]
weight: 8
---

# Kubernetes Production Reflexes

> Production-grade k8s refleksleri. Apple/Google-level deployment discipline.

## When to use Kubernetes (ve ne zaman kullanma)

**Use k8s when:** multi-team, multi-service (20+), need orchestration primitives, multi-region, have platform team.

**DO NOT use k8s when:** small team (<5), monolith, <5 services. Use managed PaaS (Fly.io, Railway, Render, Cloud Run, App Runner). Kubernetes is a platform to build platforms — overkill for most startups.

## Core Objects

| Object | Purpose |
|---|---|
| `Pod` | Smallest unit, 1+ containers sharing network/volumes |
| `Deployment` | Stateless app, ReplicaSet + rolling update |
| `StatefulSet` | Stable network identity, ordered, PVC per pod (DBs, queues) |
| `Service` | Stable virtual IP — ClusterIP (internal), NodePort (node:port), LoadBalancer (cloud LB) |
| `Ingress` | L7 routing, host/path rules, TLS termination |
| `ConfigMap` / `Secret` | Config injection (env vars / files) |
| `Job` / `CronJob` | Batch and scheduled work |
| `PodDisruptionBudget` | Voluntary disruption guardrail |

## StatefulSet vs Deployment

- **Deployment**: pods are cattle, any pod is interchangeable. Use for stateless apps.
- **StatefulSet**: pods are pets — `pod-0`, `pod-1`, stable DNS, ordered rollout, PVC template. Use for Postgres, Kafka, Elasticsearch.

## Probes — hayati fark

```yaml
# startupProbe: yavas baslayan uygulamalar icin (calismaya basladi mi?)
startupProbe:
  httpGet: { path: /health, port: 8080 }
  failureThreshold: 30      # 30 x 10s = 5 dk baslangic suresi
  periodSeconds: 10

# livenessProbe: uygulama kilitlendi mi? (fail → pod restart)
livenessProbe:
  httpGet: { path: /health/live, port: 8080 }
  periodSeconds: 10

# readinessProbe: trafik alabilir mi? (fail → service'ten cikar)
readinessProbe:
  httpGet: { path: /health/ready, port: 8080 }
  periodSeconds: 5
```

**Gotcha**: liveness'i DB check ile sakin tutma — DB downse pod'lar restart loop'a girer. Liveness sadece process sagligi, readiness'de downstream check.

## Resources & QoS

```yaml
resources:
  requests: { cpu: 100m, memory: 256Mi }  # scheduling icin
  limits:   { cpu: 500m, memory: 512Mi }  # hard cap
```

- **Guaranteed** (requests == limits): en yuksek oncelik, OOM'da son oldurulur
- **Burstable** (requests < limits): orta
- **BestEffort** (hic yok): OOM kurban

## Rolling Update

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 25%        # extra pods during update
    maxUnavailable: 0    # never go below desired (prod default)
```

## PodDisruptionBudget — node drain'de downtime'i onler

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
spec:
  minAvailable: 2
  selector: { matchLabels: { app: api } }
```

## HPA / VPA / KEDA

- **HPA**: metric-based (CPU, memory, custom)
- **VPA**: right-sizes requests over time (don't mix with HPA on same metric)
- **KEDA**: event-based (Kafka lag, SQS depth, Prometheus query) — scale-to-zero destekler

## NetworkPolicy — deny-all default

```yaml
# Namespace'te default deny
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny, namespace: prod }
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
```

## PodSecurityStandards

`privileged` → `baseline` → `restricted`. Prod namespace'ler **restricted** olmali.

```yaml
metadata:
  labels:
    pod-security.kubernetes.io/enforce: restricted
```

## RBAC

```yaml
# Role (namespace-scoped) vs ClusterRole (cluster-wide)
kind: Role
rules:
  - apiGroups: [""]
    resources: [pods]
    verbs: [get, list]
---
kind: RoleBinding
subjects:
  - kind: ServiceAccount
    name: api-reader
roleRef: { kind: Role, name: pod-reader }
```

## Secrets — asla plain

- **Sealed Secrets** (Bitnami): encrypt in git, decrypt in cluster
- **External Secrets Operator**: pull from AWS SM / Vault / GCP SM
- **KMS envelope encryption** at etcd level

## Dockerfile — Production

```dockerfile
# WRONG — single stage, root user, latest tag
FROM node:latest
COPY . .
RUN npm install
CMD ["node", "server.js"]
```

```dockerfile
# RIGHT — multi-stage, distroless, non-root
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build

FROM gcr.io/distroless/nodejs20-debian12:nonroot
WORKDIR /app
COPY --from=build --chown=nonroot:nonroot /app /app
USER nonroot
EXPOSE 8080
CMD ["server.js"]
```

`.dockerignore`: `node_modules`, `.git`, `*.md`, `.env*`, `coverage/`, `.github/`.

## Wrong vs Right Namespace

```yaml
# WRONG — default namespace, root, no limits, no probes
apiVersion: v1
kind: Pod
metadata: { name: api }
spec:
  containers:
  - name: api
    image: myapi:latest
```

```yaml
# RIGHT — dedicated ns, restricted PSS, resources, probes, non-root
apiVersion: apps/v1
kind: Deployment
metadata: { name: api, namespace: prod-api }
spec:
  replicas: 3
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: api
        image: myapi:1.4.2@sha256:abc...
        ports: [{ containerPort: 8080 }]
        resources:
          requests: { cpu: 100m, memory: 256Mi }
          limits:   { cpu: 500m, memory: 512Mi }
        readinessProbe:
          httpGet: { path: /ready, port: 8080 }
        livenessProbe:
          httpGet: { path: /live, port: 8080 }
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: [ALL] }
```

## kubectl cheatsheet

```bash
kubectl get pods -A -o wide
kubectl describe pod <name> -n <ns>
kubectl logs -f <pod> -c <container> --tail=200
kubectl exec -it <pod> -- sh
kubectl rollout status deploy/api -n prod
kubectl rollout undo deploy/api -n prod
kubectl top pods -n prod
kubectl get events --sort-by=.lastTimestamp -n prod
```

## Claude Kurallari

- **Asla** `default` namespace'te prod deployment yapma; her env icin dedicated namespace.
- **Asla** `latest` image tag kullanma; her zaman immutable digest (`@sha256:...`).
- **Asla** root user ile container calistirma; `runAsNonRoot: true` zorunlu.
- **Her zaman** 3 probe'u ayir: startup + liveness + readiness, liveness'da downstream check yapma.
- **Her zaman** `requests` ve `limits` koy; prod'da Guaranteed QoS hedefle.
- **Her zaman** PodDisruptionBudget tanimla (minAvailable >= 1).
- **Her zaman** restricted PodSecurityStandard uygula prod namespace'lerde.
- **Her zaman** NetworkPolicy default-deny + explicit allow.
- **Asla** plain Secret commit etme; Sealed Secrets veya External Secrets kullan.
- Kucuk takim + monolith icin k8s onerme — managed PaaS (Fly/Railway/Cloud Run) yonlendir.
