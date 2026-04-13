---
id: documentation-protocol
title: Documentation Protocol
triggers: [documentation, docs, readme, docs site, documentation style, writing docs]
domains: [documentation]
taskTypes: [docs]
weight: 7
---

# Documentation Protocol

## Dokuman Turleri ve Sorumluluklar

### Auto-Generated (Claude olusturur)
```
- API Reference: OpenAPI spec'den → Swagger UI / Redoc
- Component Docs: JSDoc/TSDoc'dan → Storybook / Typedoc
- Database Schema: migration'lardan → dbdocs.io / SchemaSpy
- Changelog: git log'dan → CHANGELOG.md
- Architecture: devos memory'den → ARCHITECTURE.md
- Onboarding: devos config'den → ONBOARDING.md
```

### Manual Required (insan yazar, Claude yardim eder)
```
- User guides / tutorials
- Business logic explanations
- Decision rationale (ADRs)
- Operational runbooks
- Troubleshooting guides
```

## Architecture Decision Records (ADR)
```
Format: .devos/memory/decisions/ADR-001-*.md

Her ADR icermeli:
  - Context: neden bu karar gerekti
  - Decision: ne secildi
  - Alternatives: neler dusunuldu
  - Consequences: ne olacak (olumlu + olumsuz)
  - Status: Proposed / Accepted / Deprecated / Superseded
```

## API Documentation Standards
```
Her endpoint icin:
  - Summary (tek cumle)
  - Description (detayli aciklama)
  - Parameters (name, type, required, description)
  - Request body (schema + example)
  - Response (schema + example for each status code)
  - Error codes (code + message + resolution)
  - Authentication (required? which method?)
  - Rate limit info
  - Code examples (curl + 2 language)
```

## README Standards
```
Her proje README'si:
  1. Project name + one-line description
  2. Quick Start (3 adim max)
  3. Prerequisites (Node 18+, Docker, vb.)
  4. Installation
  5. Usage
  6. Architecture overview (brief)
  7. Contributing guide link
  8. License
```

## Docs Freshness
```
Kural: stale docs > no docs DEGIL — stale docs WORSE than no docs
(Yanlis bilgi > bilgi olmamasi daha tehlikeli)

Freshness check:
  - README: her major release'de review
  - API docs: her API degisikliginde auto-update
  - ADRs: asla guncelleme (immutable — supersede ile)
  - Runbooks: her incident sonrasi review
  - ARCHITECTURE.md: npm run handoff ile yeniden uret
```

## Claude Kurallari
1. Yeni API endpoint → OpenAPI annotation ZORUNLU
2. Buyuk mimari karar → ADR olustur
3. Her proje → README Quick Start (3 adim)
4. API projesi → /docs endpoint ZORUNLU
5. Proje bitiminde → npm run handoff (ONBOARDING + ARCHITECTURE)
