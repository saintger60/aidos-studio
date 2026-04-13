---
id: tech-stack-selector
title: Tech Stack Selector
triggers: [tech stack, stack selection, framework choice, language choice, library selection, technology decision]
domains: [engineering, process]
taskTypes: [discovery, infra-setup]
weight: 7
---

# Tech Stack Selector Protocol

## Purpose
Select optimal technology stack based on project requirements and available adapters.

## Decision Matrix

### Web Framework Selection

| Condition | Framework | Adapter |
|-----------|-----------|---------|
| SSR + React + SEO important | Next.js 14+ | `nextjs` |
| SSR + Vue preferred | Nuxt 3 | `nuxt` |
| SSR + Svelte preferred | SvelteKit | `sveltekit` |
| Enterprise + Angular team | Angular 17+ | `angular` |
| Full-stack React + simple | Remix | `remix` |
| Content-heavy / static | Astro | `astro` |
| Default (no preference) | Next.js 14+ | `nextjs` |

### API Framework Selection

| Condition | Framework | Adapter |
|-----------|-----------|---------|
| Python + async + fast | FastAPI | `fastapi` |
| Python + full-featured | Django | `django` |
| Node.js + lightweight | Express | `express` |
| Node.js + enterprise + DI | NestJS | `nestjs` |
| High performance + Go team | Go + Gin | `go-gin` |
| High performance + Fiber | Go + Fiber | `go-fiber` |
| Java/Kotlin enterprise | Spring Boot | `spring-boot` |
| C# / .NET team | ASP.NET Core | `dotnet` |
| PHP team | Laravel | `laravel` |
| Ruby team | Rails | `rails` |
| Max performance + safety | Rust + Axum | `rust-axum` |
| Default (no preference) | Node.js stack matches web | — |

### Mobile Framework Selection

| Condition | Framework | Adapter |
|-----------|-----------|---------|
| Cross-platform + web team (JS/TS) | React Native (Expo) | `react-native` |
| Cross-platform + native feel | Flutter | `flutter` |
| iOS only + native perf | SwiftUI | `swiftui` |
| Android only + native perf | Kotlin Compose | `kotlin-compose` |
| Default cross-platform | React Native (Expo) | `react-native` |

### Desktop Framework Selection

| Condition | Framework | Adapter |
|-----------|-----------|---------|
| Cross-platform + small bundle | Tauri | `tauri` |
| Cross-platform + Node ecosystem | Electron | `electron` |
| Windows-focused + .NET | WPF/MAUI | `wpf-maui` |
| Default | Tauri | `tauri` |

### Database Selection

| Condition | Database | ORM |
|-----------|----------|-----|
| Relational + standard | PostgreSQL | Drizzle (TS), SQLAlchemy (Py), GORM (Go) |
| Rapid prototyping + auth included | Supabase (PostgreSQL) | Supabase client |
| Firebase ecosystem | Firebase/Firestore | Firebase SDK |
| Document-oriented | MongoDB | Mongoose (TS), Motor (Py) |
| Embedded / mobile | SQLite | Prisma (TS), SQLite3 (Py) |
| Default | PostgreSQL | Framework-matching ORM |

### Auth Selection

| Condition | Strategy |
|-----------|----------|
| Supabase DB | supabase-auth |
| Firebase DB | firebase-auth |
| Next.js + simple | nextauth |
| Managed + advanced | clerk |
| Custom control needed | jwt |
| Default | jwt |

## Monorepo vs Polyrepo

```
Single platform              → single repo (no monorepo needed)
Multi-platform + shared code → monorepo (turborepo)
Microservices + separate teams → polyrepo
Default multi-platform       → monorepo
```

## Output Format

```json
{
  "stack": {
    "web": { "framework": "nextjs", "language": "typescript", "adapter": "nextjs" },
    "api": { "framework": "fastapi", "language": "python", "adapter": "fastapi" }
  },
  "architecture": {
    "pattern": "layered",
    "repoStrategy": "monorepo",
    "database": { "type": "postgresql", "orm": "drizzle" },
    "auth": { "strategy": "supabase-auth", "providers": ["email", "google"] },
    "hosting": "vercel",
    "ci": "github-actions"
  },
  "decisions": [
    {
      "id": "ADR-001",
      "title": "Why Next.js over Remix",
      "decision": "Next.js 14 with App Router",
      "rationale": "Better ecosystem, Vercel deployment, RSC support",
      "alternatives": ["Remix", "SvelteKit"]
    }
  ]
}
```

## Rules
- ALWAYS match language across platforms when possible (e.g., TypeScript for web + mobile)
- If user has existing codebase, MATCH existing tech stack
- If user specifies a technology, USE it (don't override)
- Record every non-obvious decision as an ADR
