---
id: conventional-commits
title: Conventional Commits
triggers: [conventional commits, commit message, commit format, commitlint, feat fix, commit convention]
domains: [engineering, governance]
taskTypes: [docs]
weight: 5
---

# Conventional Commits Specification

> Commit mesajlari makineler tarafindan okunur. Semantic-release, changelog otomasyonu bu standarda baglidir.

---

## Format

```
type(scope): description

[optional body]

[optional footer(s)]
```

### Zorunlu kurallar:
- `type` kucuk harf
- `scope` parantez icinde, optional ama onerilen
- `description` imperative mood, kucuk harf, nokta yok
- Body ile header arasinda bos satir

---

## Type Katalogu

| Type | Ne Zaman | Version Etkisi |
|------|----------|----------------|
| `feat` | Yeni ozellik | MINOR bump |
| `fix` | Bug duzeltme | PATCH bump |
| `docs` | Sadece dokumantasyon | Yok |
| `style` | Format, bosluk (logic degisiklik yok) | Yok |
| `refactor` | Bug fix veya feature olmayan code change | Yok |
| `test` | Test ekle/duzelt | Yok |
| `chore` | Build, bagimlilik, ayar | Yok |
| `perf` | Performans iyilestirmesi | PATCH bump |
| `build` | Build sistemi, CI | Yok |
| `ci` | CI/CD yapilandirmasi | Yok |
| `revert` | Onceki commit'i geri al | PATCH bump |
| `BREAKING CHANGE` | Geriye uyumsuz degisiklik | MAJOR bump |

---

## Iyi vs Kotu Commit Ornekleri

```bash
# WRONG: Ne yapildigini anlatiyor ama neden yok
git commit -m "fix bug"
git commit -m "update code"
git commit -m "WIP"
git commit -m "changes"
git commit -m "fixed the thing"
git commit -m "refactoring"

# WRONG: Fazla genel scope
git commit -m "feat: add stuff to user module"

# WRONG: Gecmis zaman kullanilmis
git commit -m "feat(auth): added login functionality"

# RIGHT: Imperative, spesifik, nedeni iceren
git commit -m "feat(auth): add OAuth2 login with Google provider"
git commit -m "fix(payments): prevent double charge on network timeout retry"
git commit -m "perf(search): add composite index on (status, created_at)"
git commit -m "refactor(user): extract email validation into standalone utility"
git commit -m "test(orders): add edge cases for concurrent order placement"
git commit -m "chore(deps): bump prisma from 5.4 to 5.8 for security patch"
```

---

## Body — Ne ve Neden (How Degil)

```bash
git commit -m "$(cat <<'EOF'
fix(payments): prevent double charge on timeout retry

Payment processor retried failed requests without checking if the
original request was processed. Under high load, this caused ~0.3%
of orders to be charged twice.

Added idempotency key (order_id + timestamp_bucket) to payment API
calls. Bucket rounds to 5 minutes to handle clock skew across pods.

Closes #1247
EOF
)"
```

**Body yazmak ne zaman zorunlu:**
- Non-obvious bug fix (neden olustugu ve neden bu sekilde cozuldu)
- Performance degisikligi (benchmark sonuclari)
- Breaking change detayi
- Security patch (CVE referansi)

---

## BREAKING CHANGE

```bash
# Yontem 1: Footer ile
git commit -m "$(cat <<'EOF'
feat(api): change user endpoint response format

Users now receive a paginated response wrapper for consistency
with other endpoints.

BREAKING CHANGE: GET /api/users no longer returns an array.
Response is now { data: User[], pagination: { page, total, limit } }.
Clients must update response parsing.
EOF
)"

# Yontem 2: Type'a ! ekle (kisa)
git commit -m "feat(api)!: change user endpoint response format"
```

---

## Scope Naming Rehberi

```bash
# Scope = feature area veya module — DOSYA ADI DEGIL

# WRONG: Dosya adi scope olarak
git commit -m "fix(userService.ts): ..."
git commit -m "feat(pages/login/index.tsx): ..."

# RIGHT: Domain/feature area
git commit -m "fix(auth): ..."       # Authentication modulu
git commit -m "feat(payments): ..."  # Odeme modulu
git commit -m "fix(api/users): ..."  # API katmani, users kaynagi
git commit -m "perf(db): ..."        # Veritabani katmani
git commit -m "chore(ci): ..."       # CI yapilandirmasi
git commit -m "docs(readme): ..."    # README guncelleme

# Monorepo scope
git commit -m "feat(web/checkout): ..."   # web uygulamasi, checkout
git commit -m "fix(api/auth): ..."        # api servisi, auth
git commit -m "chore(packages/ui): ..."   # shared ui paketi
```

---

## Semantic Release Entegrasyonu

```json
// .releaserc.json
{
  "branches": ["main"],
  "plugins": [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    "@semantic-release/changelog",
    "@semantic-release/npm",
    "@semantic-release/github"
  ]
}
```

```
Commit tipi → Otomatik versiyon bump:
feat: user profile update    → 1.3.0 → 1.4.0  (MINOR)
fix: email validation crash  → 1.4.0 → 1.4.1  (PATCH)
feat!: new API response      → 1.4.1 → 2.0.0  (MAJOR)
docs: update README          → versiyon degisiklik yok
```

---

## Auto-Generated CHANGELOG

```markdown
<!-- semantic-release tarafindan otomatik uretilen CHANGELOG.md ornegi -->

## [2.0.0] - 2026-04-12

### BREAKING CHANGES
- **api**: change user endpoint response format — clients must update parsing

### Features
- **auth**: add OAuth2 login with Google provider (#89)
- **payments**: add Apple Pay support (#92)

### Bug Fixes
- **payments**: prevent double charge on timeout retry (#87)
- **search**: fix empty results for unicode queries (#90)

### Performance
- **search**: add composite index reducing p99 latency from 450ms to 28ms (#88)
```

---

## Commitlint Kurulumu

```javascript
// commitlint.config.js
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [2, 'always', [
      'feat', 'fix', 'docs', 'style', 'refactor',
      'test', 'chore', 'perf', 'build', 'ci', 'revert',
    ]],
    'scope-case': [2, 'always', 'lower-case'],
    'subject-case': [2, 'always', 'lower-case'],
    'subject-max-length': [2, 'always', 72],
    'body-max-line-length': [2, 'always', 100],
  },
};
```

```bash
# .husky/commit-msg
npx --no -- commitlint --edit "$1"
```

---

## Claude Kurallari

1. Commit mesajlari conventional commits formatinda olmali — `fix: typo`, `update: stuff` gibi mesajlar bloklanmali.
2. `WIP`, `temp`, `asdf`, `test commit` gibi placeholder mesajlar kabul edilmez.
3. `feat` commits body'siz gonderilmemelidir — en azindan kisa "why" aciklamasi.
4. BREAKING CHANGE iceren commitlerde footer veya `!` zorunlu.
5. Scope dosya adi degil, feature area olmali.
6. Commitlint + husky kurulu olmayan projelere kurulum onerisi yapilmali.
7. Semantic-release veya changesets ile entegre olmayan monorepo'larda kurulum onerisi yap.
8. Commit mesaji imperative mood olmali: "add feature" degil "added feature" kabul edilmez.
