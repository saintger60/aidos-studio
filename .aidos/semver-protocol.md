---
id: semver-protocol
title: Semantic Versioning Protocol
triggers: [semver, semantic versioning, version, major minor patch, breaking change, changelog]
domains: [engineering, release]
taskTypes: [release, docs]
weight: 6
---

# Semantic Versioning Protocol — SemVer 2.0

> Versiyon numarasi bir sozlesmedir. MAJOR.MINOR.PATCH — her sayi ne anlama gelir bilerek arttirilmali.

---

## SemVer 2.0 Kurallari

```
MAJOR.MINOR.PATCH

MAJOR — Geriye uyumsuz degisiklik (breaking change)
MINOR — Yeni ozellik, geriye uyumlu
PATCH — Bug fix, geriye uyumlu
```

**Sifirdan baslama:**
```
0.1.0  → Ilk gelistirme, public API stabil degil
1.0.0  → Public API ilk stabil release
```

**Kural:** `0.x.y` — her minor breaking olabilir. `1.0.0` sonrasi kontrat bagli.

---

## Breaking Change Tanimi — Artifact Bazinda

### Library (npm paketi, pip paketi)

```typescript
// Public API degisiklikleri MAJOR:

// v1.0.0
export function formatDate(date: Date): string { ... }

// BREAKING: Parametre eklendi zorunlu → MAJOR = v2.0.0
export function formatDate(date: Date, locale: string): string { ... }

// NON-BREAKING: Opsiyonel parametre → MINOR = v1.1.0
export function formatDate(date: Date, locale?: string): string { ... }

// NON-BREAKING: Yeni export → MINOR = v1.1.0
export function formatDateRelative(date: Date): string { ... }

// BREAKING: Fonksiyon kaldirildi → MAJOR = v2.0.0
// (Once deprecate: v1.x.x, sonra kaldır: v2.0.0)
```

### REST API

```
MAJOR (v2 prefix — /api/v2/...):
- Response field adi degistirme: { userId } → { user_id }
- Response field kaldirilma: { email, name } → { email } (name kaldirildi)
- HTTP metod degisiklik: GET /users/:id → DELETE /users/:id
- Required field ekleme (request body)
- Status code degisiklik: 200 → 201

NON-BREAKING (MINOR veya PATCH):
- Yeni optional response field ekleme
- Yeni endpoint ekleme
- Yeni optional query param
```

### SDK

```typescript
// SDK method signature degisikligi → MAJOR
// v1: sdk.getUser(id: string): User
// v2: sdk.getUser(options: { id: string; include?: string[] }): User  ← BREAKING

// Backward-compatible overload → MINOR
function getUser(id: string): User;
function getUser(options: { id: string; include?: string[] }): User;
function getUser(idOrOptions: string | { id: string }): User { ... }
```

### CLI Tool

```bash
# BREAKING:
# Flag kaldirilma: --verbose kaldirildi
# Subcommand yeniden adlandirma: deploy → release
# Output format degisimi (parse edilen scriptler bozulur)
# Default davranis degisimi

# NON-BREAKING:
# Yeni subcommand ekleme
# Yeni optional flag
# Yeni alias
```

### Mobile App

```
BREAKING (force upgrade gerekmesi):
- Local DB schema degisiklik (migration zorunlu)
- API versiyon yukseltme (eski app cevap alamaz)
- Notification payload format degisimi

NON-BREAKING:
- Yeni screen ekleme
- UI guncellemesi
- Performance iyilestirmesi
```

---

## Pre-release Versiyonlar

```bash
# Gelistirme asamalari
1.0.0-alpha.1    # Deneysel, API degisebilir
1.0.0-alpha.2    # ...
1.0.0-beta.1     # Ozellikler tamamlandi, stabilizasyon
1.0.0-beta.2     # Bug fix devam
1.0.0-rc.1       # Release candidate — production hazir olmadigina kadar
1.0.0-rc.2       # ...
1.0.0            # Stabil release

# npm'de pre-release yukleme
npm install my-lib@beta
npm install my-lib@1.0.0-rc.1
```

---

## Semantic Release Otomasyonu

```json
// .releaserc.json — commit mesajindan otomatik versiyon belirlenir
{
  "branches": ["main", { "name": "beta", "prerelease": true }],
  "plugins": [
    ["@semantic-release/commit-analyzer", {
      "releaseRules": [
        { "type": "feat", "release": "minor" },
        { "type": "fix", "release": "patch" },
        { "type": "perf", "release": "patch" },
        { "type": "revert", "release": "patch" },
        { "breaking": true, "release": "major" }
      ]
    }],
    "@semantic-release/release-notes-generator",
    "@semantic-release/changelog",
    ["@semantic-release/npm", { "npmPublish": true }],
    "@semantic-release/github"
  ]
}
```

```bash
# CI pipeline — main'e merge sonrasi otomatik:
# feat: ... commit → 1.3.0 → 1.4.0
# fix: ...  commit → 1.4.0 → 1.4.1
# feat!: ... commit → 1.4.1 → 2.0.0
```

---

## Deprecation Süreci

```typescript
// Adimlari: Duyur → Deprecate → Kaldir
// Minimum 12 ay deprecation window (major library'ler icin)

// Adim 1: Deprecate (MINOR release — v1.5.0)
/**
 * @deprecated Use `formatDateISO()` instead. Will be removed in v3.0.0.
 * Migration guide: https://docs.example.com/migration/v2-to-v3
 */
export function formatDate(date: Date): string {
  console.warn('[deprecated] formatDate() is deprecated. Use formatDateISO() instead.');
  return formatDateISO(date);
}

// Adim 2: Yeni implementasyon (ayni release)
export function formatDateISO(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('iso', options).format(date);
}

// Adim 3: Kaldır (MAJOR release — v3.0.0, en az 12 ay sonra)
// formatDate() export'u kaldirilir
// Migration guide CHANGELOG'da aciklanir
```

---

## Versiyon Dosyalari

```bash
# Tek kaynak — package.json veya pyproject.toml
# ASLA el ile degistirme — semantic-release veya bumpr kullan

# JS/TS — package.json
{
  "name": "my-lib",
  "version": "1.4.2"
}

# Python — pyproject.toml
[tool.poetry]
version = "1.4.2"

# Go — git tag ile
git tag v1.4.2
git push origin v1.4.2

# API versiyonlama — URL prefix
/api/v1/users  # Stabil
/api/v2/users  # Breaking change ile yeni major
# Header ile: Accept: application/vnd.myapi.v2+json
```

---

## Package.json Bagimlilik Versiyonlama

```json
{
  "dependencies": {
    "react": "^18.2.0",  // ^ = minor + patch guncelleme (18.x.x)
    "lodash": "~4.17.0", // ~ = patch guncelleme (4.17.x)
    "express": "4.18.2"  // Sabitleme — tam kontrol
  }
}

// Kurallar:
// ^ : Production library — minor guncelleme OK
// ~ : Kritik bagimlilik — sadece patch
// Sabit: Security-critical veya tam kontrol
// * : ASLA kullanma — her versiyon = yakininda patlar
```

---

## Claude Kurallari

1. Public API degisikligi olan PR'larda versiyon bump tipi (major/minor/patch) aciklanmali.
2. Breaking change olmaksizca MAJOR bump yapma — her 2.0.0 gerekce istenir.
3. Deprecation olmadan fonksiyon/endpoint/method kaldirma kabul edilmez — once deprecate.
4. `*` veya `latest` bagimliligi package.json'da kabul edilmez — spesifik versiyon zorunlu.
5. Semantic-release kurulu degil ve elle versiyon yaziliyorsa otomasyon kurulum onerisi yap.
6. API versiyonlamada /v1, /v2 prefix kuralini zorla — header versiyonlama kabul edilebilir ama tutarli olmali.
7. Deprecation window minimum 1 minor release sonraki major olmali — ayni major'da kaldirma kabul edilmez.
8. Pre-release (`-alpha`, `-beta`, `-rc`) public API garantisi tasimaz — production kullanimi uyariyla belgelenmeli.
