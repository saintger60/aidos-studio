---
id: incident-management
title: Incident Management Protocol
triggers: [incident, incident management, on call, postmortem, runbook, sev, severity, incident response]
domains: [observability, process]
taskTypes: [infra-setup, audit]
weight: 8
---

# Incident Management Protocol

## Severity Levels

```
P0 — CRITICAL: Servis tamamen down, veri kaybi riski
  Response: 15 dakika icinde, tum ekip
  Ornek: Database down, auth broken, payment failure

P1 — HIGH: Major feature broken, %20+ kullanici etkileniyor
  Response: 1 saat icinde
  Ornek: Search calismiyyor, upload broken, slow (>10s)

P2 — MEDIUM: Minor feature broken, workaround mevcut
  Response: 4 saat icinde
  Ornek: Bildirimler gecikyor, export calismasi, UI glitch

P3 — LOW: Kozmetik sorun, performance degration
  Response: Sonraki is gunu
  Ornek: Yanlis renk, alignment sorunu, typo
```

## Incident Akisi

```
1. DETECT (Tespit)
   - Monitoring alert (otomatik)
   - Kullanici raporu
   - QA tespiti

2. TRIAGE (Derecelendirme)
   - Severity belirle (P0-P3)
   - Impact analizi (kac kullanici etkileniyor)
   - Assign: sorumlu kisi/ekip

3. INVESTIGATE (Arastirma)
   - Loglari incele
   - Son deploy'u kontrol et
   - Root cause teshis et

4. MITIGATE (Hafifletme)
   - Hizli fix veya rollback
   - Kullanicilara bilgi ver (status page)
   - Workaround sagla (mumkunse)

5. RESOLVE (Cozum)
   - Kalici fix implement et
   - Test et (regression dahil)
   - Deploy et

6. POST-MORTEM
   - core/communication/pr-template.md'deki post-mortem sablonu
   - Action items belirle
   - Monitoring iyilestirmesi yap
```

## Status Page

```
Her proje icin status page TAVSIYE:
- Betteruptime, Statuspage, veya custom
- Servis bazli durum (API, Web, Mobile, Database)
- Incident timeline
- Maintenance schedule
- Subscribe to updates (email/webhook)
```

## Runbook Sablonu

```markdown
# Runbook: [Senaryo Adi]

## Belirtiler
- [Alert / log pattern / kullanici raporu]

## Teshis Adimlari
1. [Komut / kontrol]
2. [Komut / kontrol]

## Cozum Adimlari
1. [Eylem]
2. [Eylem]

## Rollback
1. [Rollback adimi]

## Escalation
- Level 1: [Kim]
- Level 2: [Kim]
```
