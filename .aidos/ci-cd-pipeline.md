---
id: ci-cd-pipeline
title: CI/CD Pipeline Protocol
triggers: [ci, cd, github actions, pipeline, jenkins, gitlab ci, circleci, build pipeline, deploy, continuous delivery]
domains: [devops]
taskTypes: [infra-setup]
weight: 9
---

# CI/CD Pipeline Protocol

## Pipeline Stages

```
lint → test → build → scan → publish → deploy → smoke
```

Every stage is a separate job. No stage skipping without explicit override flag.

## GitHub Actions Structure

```yaml
on:
  push:
    branches: [main, 'release/**']
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps: [checkout, setup, lint]

  test:
    needs: lint
    strategy:
      matrix:
        node: [18, 20]
    steps: [checkout, setup, test, upload-coverage]

  build:
    needs: test
    steps: [checkout, setup, build, upload-artifact]

  scan:
    needs: build
    steps: [trivy, snyk, sonarcloud]

  publish:
    needs: scan
    if: github.ref == 'refs/heads/main'
    steps: [docker-build, docker-push]

  deploy:
    needs: publish
    environment: staging
    steps: [deploy, smoke-test]
```

## Gate Criteria

| Gate       | Pass Condition                          |
|------------|-----------------------------------------|
| lint       | 0 errors, warnings allowed              |
| test       | coverage >= 80%, 0 failures             |
| scan       | 0 CRITICAL CVEs, HIGH reviewed          |
| smoke      | health endpoint 200 within 60s          |

Gate failure = pipeline stops. No bypass without `SKIP_GATE=reason` secret.

## Artifact Caching

```yaml
- uses: actions/cache@v4
  with:
    path: |
      ~/.npm
      node_modules
      .turbo
    key: ${{ runner.os }}-${{ hashFiles('**/package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-node-
```

Cache invalidation: change in lockfile hash. Never cache build outputs across branches.

## Parallel Jobs

- Lint + security pre-checks run in parallel before test
- Matrix builds run fully parallel (no `max-parallel` cap unless cost concern)
- Integration tests split by tag: `[unit, integration, e2e]` as separate jobs

## Matrix Builds

```yaml
strategy:
  fail-fast: false
  matrix:
    os: [ubuntu-latest, windows-latest]
    node: [18, 20]
    exclude:
      - os: windows-latest
        node: 18
```

`fail-fast: false` always. One matrix failure must not cancel siblings.

## Artifact Policy

- Build artifacts retained 7 days on PRs, 30 days on main
- Production artifacts tagged with `sha-<commit>` and `v<semver>`
- Docker images: push `sha-<commit>` tag first, then semantic tag on success

## Environment Promotion

```
PR → preview (auto)
main → staging (auto, gated)
staging → prod (manual approval required)
```

Rollback = re-run previous successful deploy job. Never revert via force push.

## Claude Kurallari

- Pipeline dosyasini degistirmeden once mevcut stage'leri listele
- Gate degerlerini dusurme — coverage threshold asla 80% altina inme
- `fail-fast: false` kalsin; matrix job'larda degistirme
- Yeni job eklerken `needs:` zincirini kir
- Secret'lari workflow'a inline yazma — GitHub Secrets kullan
- Her deploy job'i icin `environment:` tanimla (protection rules icin)
