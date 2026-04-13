---
id: tech-debt
title: Technical Debt Management
triggers: [tech debt, technical debt, refactor, code smell, legacy, debt tracking]
domains: [engineering, process]
taskTypes: [refactor, audit]
weight: 6
---

# Technical Debt Management Protocol

## Debt Kaydı

`.devos/tech-debt.json` dosyasinda takip et:

```json
{
  "debts": [
    {
      "id": "TD-001",
      "title": "Auth service needs refactoring",
      "severity": "medium",
      "impact": "New auth features take 3x longer",
      "effort": "L",
      "file": "src/services/auth.ts",
      "createdAt": "2026-04-11",
      "createdBy": "AI",
      "tags": ["refactor", "auth"]
    }
  ]
}
```

## Debt Tipleri

```
CODE DEBT:
  - Buyuk dosyalar (limit asimi)
  - Duplicate kod
  - Missing types (any kullanimi)
  - TODO/FIXME/HACK comment'leri

ARCHITECTURE DEBT:
  - Layer ihlalleri (workaround)
  - Missing abstraction
  - Tight coupling
  - Wrong pattern choice

TEST DEBT:
  - Missing tests
  - Flaky tests
  - Low coverage areas
  - Missing edge cases

DOCUMENTATION DEBT:
  - Outdated docs
  - Missing API docs
  - No onboarding guide
  - Undocumented decisions

DEPENDENCY DEBT:
  - Outdated packages
  - Deprecated APIs
  - Security vulnerabilities
  - License issues
```

## Onceliklendirme

```
Severity x Impact matrisi:

              Low Impact    High Impact
High Sev:    P2 (plan)     P0 (hemen)
Low Sev:     P3 (backlog)  P1 (yakin)

Kural: Sprint basinda %20 zaman debt'e ayir
```

## Claude Kurallari
1. Workaround yazarken -> tech-debt.json'a kaydet
2. TODO/FIXME comment birakma -> debt kaydi olustur
3. Her 10 task'ta bir -> debt review onerisi
4. Buyuk refactor -> oncesinde debt analizi + plan
