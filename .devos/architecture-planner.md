---
id: architecture-planner
title: Architecture Planner Protocol
triggers: [architecture, system design, c4, architecture diagram, architecture decision, adr, planning]
domains: [engineering, backend]
taskTypes: [discovery, design]
weight: 8
---

# Architecture Planner Protocol

## Purpose
Select architectural patterns and generate folder structure based on project requirements.

## Architecture Patterns

### Layered (Default)
Best for: Most projects, MVPs, standard CRUD apps.
```
src/
  ui/           (or components/, pages/)
  application/  (use cases, services)
  domain/       (entities, value objects, interfaces)
  infrastructure/ (DB, API clients, external services)
```

### Hexagonal (Ports & Adapters)
Best for: Complex domain logic, many external integrations.
```
src/
  core/
    domain/     (entities, value objects)
    ports/      (interfaces — inbound + outbound)
    usecases/   (application services)
  adapters/
    inbound/    (controllers, CLI, events)
    outbound/   (repositories, API clients, messaging)
  config/       (DI, bootstrap)
```

### Clean Architecture
Best for: Enterprise apps, strict separation, long-lived projects.
```
src/
  entities/           (enterprise business rules)
  usecases/           (application business rules)
  interface-adapters/ (controllers, presenters, gateways)
  frameworks/         (DB, web, external tools)
```

### Modular Monolith
Best for: Starting monolith that may split into microservices later.
```
src/
  modules/
    auth/       (self-contained module)
      domain/
      application/
      infrastructure/
      api/
    products/   (self-contained module)
      domain/
      application/
      infrastructure/
      api/
  shared/       (cross-cutting concerns)
```

### Microservices
Best for: Large teams, independent scaling needs.
```
services/
  auth-service/
  product-service/
  order-service/
shared/
  proto/        (gRPC definitions)
  events/       (event schemas)
infra/
  docker-compose.yml
  k8s/
```

## Pattern Selection Logic

```
Scale = prototype/mvp + single team     → layered
Scale = mvp + complex domain            → hexagonal
Scale = growth + single deploy          → modular-monolith
Scale = enterprise + multiple teams     → microservices
User specifies pattern                  → user's choice (override)
```

## Monorepo Structure (Multi-Platform)

```
project-root/
├── apps/
│   ├── web/            # Web app (Next.js, Nuxt, etc.)
│   ├── mobile/         # Mobile app (React Native, Flutter)
│   ├── api/            # API server
│   └── desktop/        # Desktop app (Tauri, Electron)
├── packages/
│   ├── shared/         # Shared types, utils, validation
│   ├── ui/             # Shared UI components (if applicable)
│   └── config/         # Shared configs (eslint, tsconfig, etc.)
├── infra/              # Docker, CI/CD, deploy configs
├── docs/               # Project documentation
├── turbo.json          # Monorepo orchestration
├── devos.config.json   # DevOS config
└── plan.json           # Project plan
```

## Output
- Selected architecture pattern with rationale
- Complete folder structure
- Layer definitions for devos.config.json
- ADR entries for architectural decisions
