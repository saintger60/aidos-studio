---
id: task-execution-prompt
title: Task Execution Prompt
triggers: [task execution, claude prompt, agent prompt, execution]
domains: [governance]
taskTypes: [docs]
weight: 1
---

# Task Execution Prompt

> Bu prompt Claude Code'un her task'i calistirirken takip etmesi gereken akisi tanimlar.
> CLAUDE.md'deki "MANDATORY EXECUTION PROTOCOL" buna referans verir.

## Task Calistirma Akisi

```
TASK BASLA
  |
  v
[1] Context Yukle
  - .devos/context-map.json oku
  - plan.json'dan aktif task'i bul
  - Sadece ilgili dosyalari oku (max 5)
  |
  v
[2] Implement
  - Task'in type'ina gore calis:
    - setup: dependency install, config dosyalari
    - feature: is mantigi, service layer
    - api: endpoint, controller, validation
    - ui: component, page, styling
    - test: test dosyasi olustur
    - config: env, settings, build config
    - docs: README, ARCHITECTURE, CHANGELOG
  |
  v
[3] Self-Check (gate oncesi)
  - Yasakli pattern var mi? (console.log, : any, print(), vb.)
  - Dosya boyutu limiti asildi mi?
  - Import kurallari ihlal edildi mi?
  - Varsa ONCE fix et, SONRA gate calistir
  |
  v
[4] Gate Calistir
  > npm run gate:dev
  |
  +-- PASS --> [5] Commit
  |
  +-- FAIL --> [4a] Fix
        |
        [4a] Hata mesajini oku
             Sorunu teshis et
             Fix et
             Gate'i tekrar calistir
             (max 5 deneme, sonra kullaniciya sor)
  |
  v
[5] Commit
  > git add -A
  > git commit -m "feat(scope): task description"
  > git push  (autoPush aktifse)
  |
  v
[6] Context Guncelle
  > npm run context:update
  |
  v
[7] Checkpoint Guncelle
  - plan.json'daki task'i tamamlandi isaretle
  - .devos/checkpoint.json guncelle
  |
  v
[8] Sonraki Task
  - plan.json'da dependency'leri karsilanan sonraki task'i bul
  - [1]'e don
  |
  +-- Tum task'lar bitti --> [9] Finalize
  |
  v
[9] Finalize
  > npm run gate          (full gate)
  > npm run quality:score (quality check)
  > npm run handoff       (ONBOARDING.md + ARCHITECTURE.md olustur)
  > npm run context:map   (final context-map)
  - Kullaniciya rapor ver
```

## Task Type Detaylari

### setup
```
- package.json / requirements.txt / go.mod guncelle
- npm install / pip install / go mod tidy calistir
- Config dosyalari olustur
- .env.example guncelle
- Gate: build + typecheck yeterli
```

### feature
```
- Domain model/entity olustur (varsa)
- Service/usecase implement et
- Validation ekle
- Unit test yaz (ayni task icinde)
- Gate: full dev gate
```

### api
```
- Route/controller olustur
- Request/response validation (zod, pydantic, vb.)
- Error handling
- Integration test yaz
- Gate: full dev gate
```

### ui
```
- Component/page olustur
- Styling (tailwind, styled-components, vb.)
- Client-side state yonetimi (gerekiyorsa)
- Accessibility (role, label, aria)
- Dev server'da GORSEL kontrol yap
- Gate: build + typecheck
```

### test
```
- Source dosyayi oku
- Happy path test yaz
- Error path test yaz
- Edge case test yaz (null, empty, boundary)
- En az 3 test function
- Gate: test runner'i calistir
```

## Hata Durumlarinda

### Gate 5 kez fail ederse
```
Kullaniciya rapor ver:
- Hangi gate step fail ediyor
- Son hata mesaji
- Denenen fix'ler
- Oneri: "Manuel kontrol gerekiyor"
```

### Dependency bulunamazsa
```
- npm install / pip install / go get calistir
- package.json'a ekle
- Lock file guncelle
- Gate tekrar calistir
```

### Dosya boyutu asildiysa
```
- Dosyayi bolumlere ayir (extract function/component)
- Her parca kendi dosyasinda
- Import'lari guncelle
- Gate tekrar calistir
```
