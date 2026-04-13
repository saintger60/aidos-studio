---
id: trunk-based-development
title: Trunk-Based Development + Release Trains
triggers: [trunk based, feature flags, release train, changesets, branching, main branch, git workflow, continuous integration]
domains: [devops, process]
taskTypes: [infra-setup, discovery]
weight: 7
---

# Trunk-Based Development + Changesets + Release Trains

## Why Trunk-Based

- **Short-lived branches** — merged within a day
- **Continuous integration** — everyone integrates to trunk daily
- **Fewer merge conflicts** — small, frequent merges instead of big bang
- **Faster feedback** — problems surface immediately
- **Used by**: Google, Meta, Netflix, Amazon, Uber

The DORA research shows trunk-based is one of the top predictors of elite
engineering performance.

## Trunk-Based vs GitFlow

| Aspect | GitFlow | Trunk-Based |
|--------|---------|-------------|
| Branches | main, develop, feature/*, release/*, hotfix/* | main + short feature branches |
| Branch lifetime | Weeks | Hours to a day |
| Merge conflicts | Frequent, large | Rare, small |
| Deploy model | Release-based | Continuous |
| Fit | Versioned desktop apps | SaaS, web services |

GitFlow made sense in 2010 for shrink-wrap software. For modern SaaS, it's
slow and error-prone.

## Trunk-Based With Feature Flags

The key trick: merge **incomplete features** behind a flag.

```ts
// Feature flag ile merge — kullanici bunu gormez, ama kod trunk'ta
if (flags.newCheckout.isEnabled(user)) {
  return <NewCheckout />
}
return <OldCheckout />
```

- **Deploy != release** — ship dark, enable later
- **Enables A/B tests**, gradual rollout, instant kill switch
- **Prevents long branches** — you never need a 3-week branch because you can
  merge half-done work safely

See: LaunchDarkly, Unleash, Flagsmith, OpenFeature standard.

## Release Trains (Scheduled Releases)

Used when continuous deployment isn't possible (mobile app stores, hardware,
compliance reviews).

- **Cadence**: every N days (weekly, bi-weekly, monthly)
- **Whatever is ready rides the train** — late features wait for next
- **Examples**: Chromium (6-week cycle), Firefox (4-week), iOS (yearly major)
- **Rule**: no begging to hold the train — it leaves on schedule

## Release Branches

Cut from trunk at release time. **Never develop on release branches.** Only
cherry-pick critical fixes back.

```bash
# Release cutting
$ git checkout main
$ git pull
$ git checkout -b release/2024.04
$ git push origin release/2024.04
# Gelistirme HALA trunk'ta devam eder
# Kritik fix gerekirse:
$ git cherry-pick <sha> # trunk'tan release branch'e
```

## Changesets (Monorepo Versioning)

The [`changesets`](https://github.com/changesets/changesets) tool solves
"what version should this package be?" in monorepos.

```bash
# Her PR bir changeset dosyasi ekler
$ npx changeset
# Type: minor
# Packages: @acme/ui, @acme/button
# Message: add loading state to Button
# -> .changeset/quick-fox.md dosyasi olusturulur
```

```md
<!-- .changeset/quick-fox.md -->
---
"@acme/ui": minor
"@acme/button": patch
---
Add loading state to Button component
```

Release script:
```bash
$ npx changeset version   # tum changeset'leri toplar, CHANGELOG ve package.json guncellenir
$ npx changeset publish   # npm'e yayinlar
```

## Monorepo + Trunk-Based

Nx / Turborepo / Bazel detect which packages changed (affected graph) — only
test/build/deploy what changed.

```bash
# Sadece degisen paketleri test et
$ turbo run test --filter="...[origin/main]"
```

## Continuous Deployment

PR merges to main -> CI tests -> staging smoke -> canary 5% -> metrics check
-> full rollout -> auto-rollback on SLO breach.

## PR Hygiene

- **< 400 lines changed** — reviewable in < 10 minutes
- **Single purpose** — no "also fix this other thing"
- **Merge same day** — no stale PRs rotting for a week
- **CI < 10 minutes** — developers wait on this

Big PRs get less thorough review. Research shows defects per line increase
with PR size.

## Anti-Patterns

- **Long-lived feature branches** — merge hell, stale divergence, fear of merging
- **Code freezes** — modern model is always-shippable; if you need a freeze, fix the pipeline instead

## Wrong: GitFlow with long branches

```bash
# KOTU
$ git checkout develop
$ git checkout -b feature/big-refactor
# 3 hafta sonra merge hell, develop ile main senkron degil
# release branch'te fix yapiliyor, develop'a geri port ediliyor, hata riski yuksek
```

## Right: Trunk + feature flags + small PRs

```bash
# IYI
$ git checkout main
$ git pull
$ git checkout -b alice/checkout-button-loading
# ~200 satir degisiklik, feature flag arkasinda
$ git push -u origin HEAD
$ gh pr create --title "feat(checkout): add loading state"
# 1 saat icinde review + merge + prod (canary)
```

```ts
// Flag arkasinda, kullanici gorusune henuz acik degil
if (flags.checkoutLoadingState.isEnabled(user)) {
  return <CheckoutWithLoading />
}
return <CheckoutLegacy />
```

## Claude Kurallari

- Feature branch'ler 1 gunden uzun yasamasin — trunk-based calis
- Yarim feature'i feature flag arkasinda trunk'a merge et (ship dark)
- PR boyutu 400 satirdan az olsun — buyukse parcalara bol
- CI suresi 10 dakikadan az olsun — yoksa developer flow kirilir
- Monorepo'da turbo/nx ile sadece degisen paketleri test et
- Changesets ile monorepo versioning — her PR bir .changeset/*.md dosyasi
- Deploy != release — feature flag ile release zamanlamasini decouple et
- Release branch'te gelistirme yasak — sadece cherry-pick ile fix
- Code freeze yerine always-shippable pipeline kur
- GitFlow'u modern SaaS'ta kullanma — trunk-based + flags + canary yeterli
