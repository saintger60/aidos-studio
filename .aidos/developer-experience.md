---
id: developer-experience
title: Developer Experience Protocol
triggers: [dx, developer experience, tooling, local dev, onboarding dev, dev ux]
domains: [engineering, platform]
taskTypes: [infra-setup, discovery]
weight: 6
---

# Developer Experience (DX) Protocol

## Local Development Environment
```
Tek komutla calisir hale gelmeli:
  git clone → npm install → cp .env.example .env → npm run dev
  
Gereksinimler:
  - .env.example tum degiskenleri icermeli (aciklamali)
  - Docker Compose (external services: DB, Redis, vb.)
  - Seed data (development icin ornek veri)
  - README: "Getting Started" bolumu (3 adim max)
```

## Developer Portal (API Projeleri)
```
/docs veya docs.api.com:
  - Getting started (5 dakika icinde ilk API call)
  - Authentication guide
  - API reference (auto-generated — OpenAPI)
  - Code examples (curl, JS, Python, Go)
  - SDKs (language-specific client libraries)
  - Rate limits + error codes
  - Changelog
  - Status page link
```

## SDK Strategy
```
Onceklik sirasi:
  1. TypeScript/JavaScript (npm)
  2. Python (pip)
  3. Go (module)
  4. Ruby (gem)
  5. PHP (composer)
  6. Java/Kotlin (maven)
  7. C# (.NET — nuget)

Her SDK:
  - Auto-generated from OpenAPI spec (openapi-generator)
  - Type-safe (generic response types)
  - Auth built-in
  - Retry + error handling
  - README + quickstart
```

## CLI Tool (varsa)
```
Design principles:
  - Intuitive subcommands: devos init, devos gate, devos deploy
  - --help her komutta calisir
  - --json output (piping icin)
  - --verbose / --quiet flags
  - Colorful output (tty detected)
  - Auto-update mechanism
  - Error mesajlari: ne oldu + ne yapilacak
```

## Developer Onboarding (yeni takim uyesi)
```
Day 1:
  - [ ] Repo erisimi
  - [ ] Local dev environment calisir
  - [ ] ONBOARDING.md okundu
  - [ ] ARCHITECTURE.md okundu
  - [ ] Ilk "Hello World" PR

Week 1:
  - [ ] First bug fix (kucuk, guvenli)
  - [ ] Code review yapma (2-3 PR oku)
  - [ ] Gate + deployment sureci deneyimi
  - [ ] Team norms + conventions

Month 1:
  - [ ] First feature (small)
  - [ ] On-call shadow (1 hafta izleme)
  - [ ] Architecture deep dive
```

## Claude Kurallari
1. Yeni proje → README "Quick Start" 3 adim max
2. API proje → /docs endpoint + API reference ZORUNLU
3. Karmasik setup → Docker Compose ZORUNLU
4. .env.example → her degisken aciklamali
5. Yeni developer icin → ONBOARDING.md uretilebilir (npm run handoff)
