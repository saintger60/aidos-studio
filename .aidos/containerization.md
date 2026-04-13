---
id: containerization
title: Containerization Protocol
triggers: [docker, container, dockerfile, image, oci, buildkit, multi-stage, podman, containerize]
domains: [devops, infrastructure]
taskTypes: [infra-setup]
weight: 8
---

# Containerization Protocol

## Dockerfile Best Practices

- One process per container
- No secrets in image layers (use runtime env or secrets manager)
- Non-root user always — `USER node` or `USER appuser`
- `.dockerignore` must exclude: `node_modules`, `.git`, `*.env`, `coverage/`
- Explicit tags on base images — never `latest`

## Multi-Stage Build Template

```dockerfile
# ---- deps stage ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# ---- build stage ----
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- runtime stage ----
FROM node:20-alpine AS runner
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json .
USER appuser
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "dist/main.js"]
```

## Base Image Policy

| Type       | Approved Base              | Forbidden          |
|------------|----------------------------|--------------------|
| Node.js    | `node:20-alpine`           | `node:latest`      |
| Python     | `python:3.12-slim`         | `python:latest`    |
| Go         | `gcr.io/distroless/static` | `golang:latest`    |
| Java       | `eclipse-temurin:21-jre`  | `openjdk:latest`   |

Distroless preferred for statically compiled binaries.

## Layer Optimization

- COPY `package*.json` before COPY source — leverage layer cache
- Merge RUN commands with `&&` to reduce layers:
  ```dockerfile
  RUN apt-get update && apt-get install -y --no-install-recommends \
      curl \
      && rm -rf /var/lib/apt/lists/*
  ```
- Sort multi-line args alphabetically for clean diffs
- Install only `--no-install-recommends` for apt packages

## Security Scanning (Trivy)

```yaml
- name: Scan image
  uses: aquasecurity/trivy-action@master
  with:
    image-ref: ${{ env.IMAGE }}
    format: sarif
    output: trivy-results.sarif
    severity: CRITICAL,HIGH
    exit-code: '1'
```

- CRITICAL = pipeline fails immediately
- HIGH = reviewed within 5 business days, tracked in issue
- Results uploaded to GitHub Security tab via SARIF

## Runtime Security

```dockerfile
# Read-only root filesystem
# Set in k8s securityContext, not Dockerfile
# Dockerfile: ensure writable paths are explicit
RUN mkdir -p /tmp/app-cache && chown appuser /tmp/app-cache
```

```yaml
# k8s pod spec
securityContext:
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  runAsNonRoot: true
  capabilities:
    drop: ["ALL"]
```

## Image Tagging Convention

```
<registry>/<org>/<service>:<sha-abcdef>
<registry>/<org>/<service>:v1.2.3
<registry>/<org>/<service>:latest  # only on main, points to newest sha tag
```

Never push `:latest` as the only tag. Always push sha tag first.

## Claude Kurallari

- `FROM ... AS` multi-stage kullan, tek stage Dockerfile yaratma
- `latest` tag kullanan base image'lara izin verme
- Root user ile calistiran image olusturma — `USER` directive zorunlu
- `HEALTHCHECK` her production Dockerfile'da olmali
- Secret, token, password ASLA Dockerfile'a yazma
- Trivy taramasi gecilemez — CRITICAL CVE'yi workaround ile gecme
- `.dockerignore` dosyasini guncelle, unutma
