---
id: engineering-process
title: Engineering Process Protocol
triggers: [engineering process, dev process, workflow, sprint, agile, scrum]
domains: [process, engineering]
taskTypes: [discovery, docs]
weight: 5
---

# Engineering Process Protocol

## Code Review Standards
```
Her PR icin:
  - Min 1 reviewer (enterprise: min 2)
  - PR size: max 400 satir (buyukse bol)
  - Review SLA: 24 saat icinde
  - Self-review: PR acmadan once kendin oku

Review checklist:
  - [ ] Logic dogru mu? (bug potansiyeli)
  - [ ] Edge case'ler handle edilmis mi?
  - [ ] Test var mi? (yeni kod icin ZORUNLU)
  - [ ] Performance concern var mi?
  - [ ] Security concern var mi?
  - [ ] Naming anlamli mi?
  - [ ] Error handling yeterli mi?
```

## Branching Strategy
```
Trunk-based (tavsiye — kucuk-orta takimlar):
  main (production-ready)
  └── feature/TICKET-123-feature-name
  └── fix/TICKET-456-bug-name
  └── chore/update-deps

GitFlow (buyuk takimlar):
  main → production
  develop → integration
  └── feature/xxx
  └── release/v1.2.0
  └── hotfix/critical-bug

Branch naming: type/ticket-description (kebab-case)
Short-lived: max 3 gun (merge veya abandon)
```

## RFC Process (buyuk degisiklikler)
```
Ne zaman RFC yazilir:
  - Yeni mimari pattern
  - Buyuk refactor (>20 dosya)
  - Yeni dependency (major)
  - API breaking change
  - Yeni servis/modul

RFC template:
  Title, Author, Date, Status (Draft/Review/Accepted/Rejected)
  ## Problem
  ## Proposed Solution
  ## Alternatives Considered
  ## Risks & Mitigations
  ## Implementation Plan
  
Review: 3 is gunu review suresi, stakeholder onay
```

## Sprint Protocol (Agile)
```
Sprint suresi: 2 hafta

Monday:     Sprint planning (what to build)
Daily:      Standup (15 min — blockers only)
Thursday:   Mid-sprint review (on track?)
Friday W2:  Demo + retro

Story points: fibonacci (1, 2, 3, 5, 8, 13)
Velocity: son 3 sprint ortalaması
Carry-over: max %10 (fazlaysa sprint scope problem)
```

## Definition of Done
```
Code:
  - [ ] Implementation complete
  - [ ] Unit tests written + passing
  - [ ] Gate PASS
  - [ ] PR reviewed + approved

Product:
  - [ ] Acceptance criteria met
  - [ ] QA tested (if applicable)
  - [ ] Documentation updated
  - [ ] Changelog updated (if user-facing)

Deploy:
  - [ ] Merged to main
  - [ ] Deployed to staging
  - [ ] Smoke test passed
  - [ ] No regressions
```

## Claude Kurallari
1. Buyuk degisiklik (>20 dosya) → RFC olustur, kullaniciya goster
2. PR → template'e uygun description ZORUNLU
3. Branch → type/description format
4. Her task → Definition of Done kontrol et
5. Tech debt → sprint basinda %20 ayir
