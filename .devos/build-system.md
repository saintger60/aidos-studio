---
id: build-system
title: Build System Protocol
triggers: [build, build system, webpack, vite, esbuild, rollup, turbopack, bundling, compile, derleme]
domains: [devops, frontend]
taskTypes: [infra-setup, performance-tuning]
weight: 7
---

# Build System Protocol

## Monorepo Tooling

| Repo Type        | Tool       | Config File        |
|------------------|------------|--------------------|
| TypeScript/JS    | Turborepo  | `turbo.json`       |
| Mixed languages  | Nx         | `nx.json`          |
| Go               | Bazel      | `BUILD.bazel`      |
| Python           | Pants      | `BUILD`            |

Default choice: Turborepo for JS/TS monorepos. Nx for cross-language.

## Turborepo Configuration

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"],
      "cache": true
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"],
      "cache": true,
      "env": ["CI", "NODE_ENV"]
    },
    "lint": {
      "outputs": [],
      "cache": true
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  },
  "remoteCache": {
    "enabled": true
  }
}
```

## Remote Cache Setup

```bash
# Turborepo remote cache (Vercel or self-hosted)
TURBO_TOKEN=<token>
TURBO_TEAM=<org>
```

```yaml
# Self-hosted ducktape cache (alternative)
- uses: dtinth/setup-github-actions-caching-for-turbo@v1
```

Cache hit ratio target: > 70% in CI. Log cache efficiency weekly.

## Affected-Only Builds

```bash
# Run only affected packages vs main
npx turbo run build test --filter=...[origin/main]

# Run affected in PR context
npx turbo run test --filter=...[HEAD^1]

# Run specific package and its dependents
npx turbo run build --filter=@org/api...
```

In CI, always use `--filter=...[origin/main]` on PRs. Full build only on main.

## Dependency Graph

```bash
# Visualize graph
npx turbo run build --graph=graph.dot
dot -Tsvg graph.dot > graph.svg

# List affected packages
npx turbo run build --dry=json --filter=...[origin/main] | jq '.tasks[].package'
```

Breaking circular dependencies: enforce with `eslint-plugin-import` boundaries.

## Nx Configuration

```json
// nx.json
{
  "tasksRunnerOptions": {
    "default": {
      "runner": "nx/tasks-runners/default",
      "options": {
        "cacheableOperations": ["build", "test", "lint", "e2e"],
        "remoteCache": {
          "enabled": true,
          "url": "https://nx-cache.org.internal"
        }
      }
    }
  },
  "affected": {
    "defaultBase": "main"
  }
}
```

## Task Orchestration

```bash
# Parallel execution with concurrency limit
npx turbo run build --concurrency=4

# Sequential (e.g., for deploy order)
npx turbo run deploy --concurrency=1

# Run across specific workspaces
npx turbo run test --filter=@org/api --filter=@org/worker
```

## Package Structure (workspace)

```
packages/
  api/          package.json { "name": "@org/api" }
  worker/       package.json { "name": "@org/worker" }
  shared/       package.json { "name": "@org/shared" }
  ui/           package.json { "name": "@org/ui" }
apps/
  web/          package.json { "name": "@org/web" }
  admin/        package.json { "name": "@org/admin" }
```

Internal packages: `"@org/shared": "*"` in dependencies (resolved by workspace).

## Versioning in Monorepo

Use Changesets:
```bash
# Add changeset for a PR
npx changeset add

# Publish all changed packages
npx changeset publish
```

`.changeset/config.json` controls versioning strategy per package group.

## Claude Kurallari

- CI'da `turbo run build` yaparken `--filter=...[origin/main]` ekle (affected only)
- Remote cache token'ini kod'a yazmak yasak — environment variable kullan
- `dev` pipeline'ini cache'leme (`cache: false` koru)
- Circular dependency olusturan import'lari ekleme
- `packages/` altina yeni paket eklerken workspace'e kaydettir
- Concurrency limit olmadan deploy task'i calistirma
- Changeset olmadan versiyon bump yapma
