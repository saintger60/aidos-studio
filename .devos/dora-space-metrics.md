---
id: dora-space-metrics
title: DORA Metrics + SPACE Framework
triggers: [dora, space, metrics, devex, deployment frequency, lead time, mttr, change failure, developer productivity, engineering metrics, four keys]
domains: [observability, engineering, process]
taskTypes: [audit, discovery]
weight: 6
---

# DORA Metrics + SPACE Framework (DevEx Measurement)

> "LoC/day" olcen takim kendi mezarini kaziyor. DORA + SPACE = scientific DevEx.

## DORA Four Keys (Google DORA / Accelerate book)

14 yillik calisma: yuksek performansli takimlari ayiran 4 metric.

### 1. Deployment Frequency
Ne kadar sik prod'a gidiyorsun? (on-demand / daily / weekly / monthly).

### 2. Lead Time for Changes
Commit → prod sure. Gercek lead time, "kac gun PR acikti" degil.

### 3. Change Failure Rate
Prod deployment'larin % kaci incident/rollback/hotfix gerektirdi?

### 4. Mean Time to Recovery (MTTR)
Incident acildiginda recovery'ye kadar gecen sure. Bazi ekipler "time to detect + time to mitigate" olarak ayirir.

## Performance Tiers (2023 State of DevOps)

| Tier | Deploy Freq | Lead Time | CFR | MTTR |
|---|---|---|---|---|
| **Elite** | On demand (multi/day) | < 1 hour | 0-15% | < 1 hour |
| **High** | Daily–weekly | 1 day – 1 week | 16-30% | < 1 day |
| **Medium** | Weekly–monthly | 1 week – 1 month | 16-30% | 1 day – 1 week |
| **Low** | Monthly–6 months | 1-6 months | 46-60% | 1 week – 1 month |

**Onemli bulgu**: high throughput ve yuksek stability **birlikte** gider. "Hizli gidersen bozarsin" yanlis.

## How to Measure

### Deployment Frequency
```sql
-- CI/CD metadata'dan (GitHub Actions, GitLab, Jenkins)
SELECT
  DATE_TRUNC('week', completed_at) AS week,
  COUNT(*) FILTER (WHERE environment = 'production' AND status = 'success') AS deploys
FROM deployments
WHERE completed_at > NOW() - INTERVAL '90 days'
GROUP BY 1;
```

### Lead Time for Changes
```
lead_time = prod_deploy_time - first_commit_time (on merged PR)
```

Git + CI bitiskisi. `git log` + deployment timestamp join.

### Change Failure Rate
```
CFR = (deployments_requiring_rollback_or_hotfix) / (total_deployments)
```

Rollback + hotfix + incident-linked deploy. Label PRs: `bugfix`, `rollback`.

### MTTR
Incident tracker (Opsgenie, PagerDuty, Linear) → `resolved_at - created_at`. Sev1/Sev2 icin ayri olc.

## Tools

| Tool | Type |
|---|---|
| **LinearB** | Commercial, auto-extract from GitHub/GitLab |
| **Sleuth** | Commercial, DORA-focused |
| **Haystack** | Commercial |
| **Faros AI** | Open-core |
| In-house | GitHub Actions + metadata → warehouse |

Start: in-house SQL from CI logs → dbt model → Metabase dashboard. Pahaliya gitme.

## SPACE Framework

DORA delivery'yi olcer. SPACE **developer experience**'i olcer (McConnell, Forsgren et al, 2021).

**S**atisfaction & well-being
**P**erformance
**A**ctivity
**C**ommunication & collaboration
**E**fficiency & flow

### Neden SPACE?

"Elite DORA ama mutsuz engineer" → kisa vadede hizli, uzun vadede burnout → turnover → collapse.

SPACE kategorileri:

- **Satisfaction**: eNPS, "would recommend working here", tool satisfaction survey.
- **Performance**: code review quality, outcome-oriented (business metric impact).
- **Activity**: PR count, commit count — **destekleyici**, **not ana metric**.
- **Communication**: review turnaround, knowledge sharing, cross-team collab.
- **Efficiency & flow**: interruption-free focus time, time-in-flow, context switch count.

## Inner Loop vs Outer Loop

- **Inner loop**: edit → build → test → **lokal** dongu. Haftada 100+ kez.
- **Outer loop**: commit → push → CI → review → deploy. Haftada 5-20 kez.

Inner loop'un 30s → 3s optimize edilmesi = gunluk 30dk tasarruf per engineer = tum yilda haftalar.

### Inner Loop Optimization

- Hot reload (Vite, Turbopack, Next fast refresh)
- Test selection (sadece etkilenen testleri kosa: Jest `--onlyChanged`, Bazel, Nx affected)
- Incremental build (bazel, turbo, nx)
- Watch mode (tsc --watch, pytest-watch)
- Fast type check (tsc --noEmit incremental, swc, esbuild)

### Local Dev Parity

```yaml
# devcontainer.json — tum takim ayni env'de
{
  "image": "mcr.microsoft.com/devcontainers/typescript-node:20",
  "features": {
    "ghcr.io/devcontainers/features/docker-in-docker:2": {}
  },
  "postCreateCommand": "pnpm install"
}
```

Alternatives: Docker Compose (shared services), Nix (reproducible toolchain), `mise` / `asdf` (version pinning).

## Anti-Patterns

### LoC/day
Gamesable. Verbose code > terse. Cut/paste > refactor. **Anti-metric**.

### Commits/day
Anlamsiz commit'ler yazmak kolay. Comment typo fix, WIP commit. Meaningless.

### PR count
Small PR'lar optimize eder ama business outcome'dan kopar. Metrik hedef olur, oyunun kurallari bozulur.

### Test pass rate as KPI
Ekip flaky test'i skip eder, yeni test yazmaz. Cheese the metric.

## Goodhart's Law

> "When a measure becomes a target, it ceases to be a good measure."

Her metrigi hedef yaparsan gameable olur. DORA'da:
- Deploy freq hedef → meaningless "chore: bump version" deploys.
- CFR hedef → incident'i "incident degil" etiketler ekip.
- Lead time hedef → PR'i mikro PR'lara bolerek metric shiner.

**Savunma**: metric'leri birlikte bak (DORA 4 birlikte), SPACE ile dengele, qualitative signal (survey) ekle, metric'i **hedef** degil **signal** olarak kullan.

## Quarterly DORA Review Template

```
1. DORA 4 keys — current quarter + trend (vs last 4Q)
2. DORA tier — Elite/High/Medium/Low
3. SPACE satisfaction survey results
4. Top 3 bottlenecks identified (CI time, review latency, flaky tests...)
5. Inner loop friction scorecard (dev survey)
6. Experiment list for next quarter (+ owner + success criteria)
7. Metric health check — any gaming observed?
```

## Wrong vs Right

```
WRONG:
- "Engineer X yilda 50000 LoC yazdi, terfi etsin"
- Sprint velocity story points halinde olculuyor, hedef arttirma
- Deploy freq hedef, `chore: readme typo` deploylari sayiyor
- Test pass rate hedef, flaky testler silinmis
```

```
RIGHT:
- DORA 4 birlikte raporlaniyor (throughput + stability)
- SPACE satisfaction quarterly survey, action items
- Inner loop time measured, local dev experience invested
- Outcome-oriented goals: "checkout conversion +2%" — not LoC
- Goodhart awareness: metric gaming patterns actively tespit
```

## Claude Kurallari

- **Her zaman** DORA 4'u **birlikte** raporla — tek basina throughput stability'i gizler.
- **Asla** LoC / commits / PR count'u performans metrigi olarak oner.
- **Her zaman** SPACE'in S (satisfaction) kismini survey ile olc; sadece sistemden cekilen Activity metric'ine guvenme.
- **Her zaman** inner loop friction'a ayri bak; outer loop CI'dan daha sik calisir.
- **Asla** metric'i hedef yap — Goodhart's Law uyari ver.
- Lead time'i "PR open duration" degil "first commit → prod" olarak olc.
- MTTR'i Sev1/Sev2 olarak ayir; ortalamayi yapmasin.
- CFR dusuk ama deploy freq yoksa celiskili — kimse deploy etmiyor demektir, bu Elite degil.
- Tool secerken: in-house SQL + Metabase kucuk takim icin yeter; LinearB 20+ engineer'da anlamli.
- Devcontainer / Nix / compose ile local parity saglanmamis ise "inner loop fix" priority.
