---
id: developer-portal
title: Developer Portal: Backstage
triggers: [backstage, developer portal, service catalog, scorecards, idp, internal developer platform]
domains: [platform, devops]
taskTypes: [infra-setup]
weight: 5
---

# Developer Portal: Backstage, Service Catalog, Scorecards

## Why Developer Portals

In an organization with more than a few services, engineers constantly ask:
- Where does this service live? Who owns it?
- How do I spin up a new service? What's the golden path?
- Is this service production-ready? Has it passed the security bar?
- Where's the runbook? The dashboard? The on-call?

A **developer portal** centralizes all of this in one place, with
machine-readable ownership and automated scorecards.

## Backstage (Spotify)

Open-source platform by Spotify, de-facto standard for internal dev portals.

### Software Catalog Entities

- **Component** — a service, website, or library
- **API** — a published interface (OpenAPI, gRPC, GraphQL)
- **Resource** — infra pieces (DB, queue, bucket)
- **System** — a collection of components that work together
- **Domain** — business area (payments, identity)

### `catalog-info.yaml` Descriptor

```yaml
# Her servis reposunda bu dosya bulunur — machine-readable sahiplik
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: payments-api
  description: Handles charge, refund, webhook
  annotations:
    github.com/project-slug: acme/payments-api
    pagerduty.com/integration-key: abc123
    grafana/dashboard-selector: "service=payments-api"
spec:
  type: service
  lifecycle: production
  owner: team-payments
  system: checkout
  providesApis:
    - payments-v1
  dependsOn:
    - resource:postgres-payments
    - component:notification-service
```

### TechDocs

- Markdown in `docs/` rendered with MkDocs
- Per-service docs live next to code
- Backstage aggregates them into a searchable site
- Diataxis structure works great here

Plugins: Kubernetes, CI, Observability (Grafana/Datadog/PagerDuty), Cost.

## Alternatives

| Tool | Strengths |
|------|-----------|
| Port | Fast setup, flexible data model |
| Cortex | Scorecards, eng standards |
| OpsLevel | Maturity tracking |
| Roadie | Hosted Backstage |

## Service Catalog Metadata

Every service declares: owner (team), lifecycle, dependencies, runbook link,
observability links, on-call schedule.

## Scorecards — Engineering Standards

Automated checks run on every service; each gets a score and trend over time.

### Categories

| Category | Checks |
|----------|--------|
| Prod Readiness | Has runbook, has monitoring, has PR template, SLOs defined |
| Security | Secret scan clean, dep audit clean, SBOM published |
| Reliability | SLO defined, error budget tracked, chaos test done |
| Performance | Perf budget set, p95 < target, cache strategy documented |
| Compliance | PII fields tagged, GDPR DSR supported, data retention set |

```yaml
# Ornek scorecard rule — Cortex benzeri DSL
rules:
  - name: has-runbook
    description: Service must have RUNBOOK.md at repo root
    weight: 10
    check: file_exists("RUNBOOK.md")
  - name: slo-defined
    description: Service must have SLOs in catalog-info.yaml
    weight: 20
    check: entity.spec.slos != null
  - name: pager-wired
    description: PagerDuty integration key must be set
    weight: 15
    check: entity.annotations["pagerduty.com/integration-key"] != null
```

A service below 70% score cannot be promoted to production lifecycle.

## Tech Radar

ThoughtWorks-style guide. Four rings (**Adopt / Trial / Assess / Hold**)
across four quadrants (Languages, Tools, Platforms, Techniques). Quarterly
update, one-pager per tech.

```yaml
# radar.yaml — Backstage tech-radar plugin
entries:
  - { id: typescript, quadrant: languages, ring: adopt }
  - { id: rxjs, quadrant: languages, ring: hold }  # prefer async/await
  - { id: bun, quadrant: platforms, ring: trial }
```

## Internal Developer Platform (IDP)

Self-service env spin-up, golden paths (blessed templates), abstraction over
raw Terraform/K8s, cost transparency per service.

## Wrong: Stale Wiki

```markdown
<!-- SERVICES.md — Confluence wiki, kimse guncellemiyor -->
# Our Services
| Service | Owner | Repo |
|---|---|---|
| auth | ??? | github.com/acme/auth (belki?) |
| billing | Alice (ayrildi 2 yil once) | ??? |
```

No automation, no verification, no machine-readable ownership. Useless after
the first week.

## Right: Backstage catalog + scorecards

```yaml
# Her repo'nun kokunde catalog-info.yaml var, Backstage her gun okur
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: auth-service
spec:
  type: service
  lifecycle: production
  owner: team-identity
  system: platform
```

CI validates the file on PR; missing owner blocks merge. Portal always
reflects reality.

## Claude Kurallari

- Her yeni servis icin `catalog-info.yaml` zorunlu — CI'da validate et
- Owner alani bir TEAM olmali, bireysel kullanici degil
- Lifecycle alani production ise scorecard en az %70 gecmis olmali
- Runbook, dashboard, pager key annotation'larini zorunlu kil
- TechDocs icin Diataxis yapisini kullan (tutorials, how-to, reference, explanation)
- Scorecard kurallarini kod olarak tut (GitOps), manuel checklist olmasin
- Tech Radar'i quarterly guncelle, hold ring'deki tech'leri phase-out planla
- Golden path template'leri ile "yeni servis" acisini tek komuta indir
- Stale wiki'leri sil — tek kaynak Backstage catalog'u olmali
- Backstage yerine Port/Cortex tercih edilecekse de "catalog + scorecard + radar" uclusunden odun verme
