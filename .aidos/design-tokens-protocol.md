---
id: design-tokens-protocol
title: Design Tokens Protocol
triggers: [design tokens, css variables, theme, colors, spacing, typography, style dictionary, w3c tokens, token]
domains: [design, frontend]
taskTypes: [design, feature]
weight: 8
---

# Design Tokens Protocol

> Design system referansinin iskeleti. 3 seviye hiyerarsi:
> Primitive → Semantic → Component. Dogru yapilmazsa 20 kisilik
> takimda token chaos olur.

## 3 Seviyeli Token Mimarisi

```
Level 1: PRIMITIVE (raw values)
  ↓
Level 2: SEMANTIC (intent-based)
  ↓
Level 3: COMPONENT (specific use)
```

### Level 1: Primitive Tokens
Raw degerler. Dogrudan kod kullanmaz.

```json
{
  "colors": {
    "blue-50": "#EFF6FF",
    "blue-100": "#DBEAFE",
    "blue-500": "#3B82F6",
    "blue-600": "#2563EB",
    "blue-700": "#1D4ED8",
    "neutral-0": "#FFFFFF",
    "neutral-50": "#F8FAFC",
    "neutral-900": "#0F172A"
  },
  "spacing": {
    "0": "0",
    "1": "0.25rem",
    "2": "0.5rem",
    "4": "1rem",
    "8": "2rem"
  },
  "fontSize": {
    "xs": "0.75rem",
    "sm": "0.875rem",
    "base": "1rem",
    "lg": "1.125rem"
  }
}
```

### Level 2: Semantic Tokens
Anlam tasiyan. Uygulama kodu bunlari kullanir.

```json
{
  "color": {
    "background": {
      "primary": "{colors.neutral-0}",
      "secondary": "{colors.neutral-50}",
      "inverse": "{colors.neutral-900}"
    },
    "text": {
      "primary": "{colors.neutral-900}",
      "secondary": "{colors.neutral-600}",
      "inverse": "{colors.neutral-0}",
      "link": "{colors.blue-600}"
    },
    "interactive": {
      "primary": "{colors.blue-600}",
      "primary-hover": "{colors.blue-700}",
      "primary-active": "{colors.blue-800}",
      "danger": "{colors.red-600}"
    },
    "border": {
      "default": "{colors.neutral-200}",
      "hover": "{colors.neutral-300}",
      "focus": "{colors.blue-500}"
    },
    "feedback": {
      "success": "{colors.green-600}",
      "warning": "{colors.amber-500}",
      "error": "{colors.red-600}",
      "info": "{colors.blue-600}"
    }
  }
}
```

### Level 3: Component Tokens (Opsiyonel)
Sadece cok ozellesmis component'ler icin.

```json
{
  "button": {
    "primary": {
      "background": "{color.interactive.primary}",
      "text": "{color.text.inverse}",
      "paddingX": "{spacing.4}",
      "paddingY": "{spacing.2}",
      "radius": "{radius.md}"
    }
  },
  "card": {
    "background": "{color.background.primary}",
    "border": "{color.border.default}",
    "radius": "{radius.lg}",
    "padding": "{spacing.6}",
    "shadow": "{shadow.md}"
  }
}
```

## Naming Conventions

```
PATTERN: {category}-{property}-{variant}-{state}

Ornek:
  color-text-primary
  color-text-primary-hover
  spacing-inline-md
  font-size-body-lg
  radius-button-default
  shadow-elevation-2

YASAK:
  ✗ color-blue (too specific to value)
  ✗ primary-color (adjective-first)
  ✗ btn-clr (abbreviation)
```

## Dark Mode

Semantic layer sayesinde otomatic:

```json
{
  "light": {
    "color": {
      "background": { "primary": "{colors.neutral-0}" },
      "text": { "primary": "{colors.neutral-900}" }
    }
  },
  "dark": {
    "color": {
      "background": { "primary": "{colors.neutral-950}" },
      "text": { "primary": "{colors.neutral-50}" }
    }
  }
}
```

Component kodu dark mode dusunmez — sadece `color.background.primary` kullanir, theme cozer.

## Multi-Brand / White-Label

```json
{
  "base": {
    "color": { "interactive": { "primary": "{colors.blue-600}" } }
  },
  "brand-acme": {
    "color": { "interactive": { "primary": "#FF5733" } }  // override
  },
  "brand-widgets": {
    "color": { "interactive": { "primary": "#00C896" } }
  }
}
```

## Token Governance (20 Kisi Olunca)

```
1. SINGLE SOURCE: .devos/design-tokens.json
2. NO HARDCODED: gate enforce eder (RAW_COLOR check)
3. PR REVIEW: token degisikligi designer + tech lead approve
4. VERSIONING: semver (patch: renk degisikligi, minor: yeni token, major: breaking)
5. DEPRECATION: eski token'i silmeden once 1 quarter deprecated isaretle
6. CHANGELOG: her token release'i dokumante et
7. DESIGN SYSTEM WIKI: her token'in kullanim rehberi
```

## Platform-Specific Outputs

Style Dictionary (veya tekilligini) ile tum platformlara:

```
design-tokens.json  (single source)
  ↓ build
  ├── web/tokens.css       (CSS variables)
  ├── web/tokens.ts        (TypeScript const)
  ├── ios/Tokens.swift     (Swift)
  ├── android/colors.xml   (Android XML)
  └── flutter/tokens.dart  (Dart)
```

```bash
# Build command (her design-tokens.json degisikliginde)
npx style-dictionary build
```

## Change Management

```
Yeni token eklemek:
  1. Designer onayi
  2. design-tokens.json'a ekle
  3. Style Dictionary build
  4. Commit + PR
  5. Gate PASS (design consistency check)
  6. Changelog update
  7. Designer'lar Figma'da sync (design library update)

Existing token degistirmek:
  1. Impact analizi (kac component etkileniyor)
  2. Deprecate eski, new olustur
  3. Migration guide yaz
  4. 1 quarter sonra eski'yi sil
```

## Common Mistakes

```
HATA 1: Semantic layer atlamak
  Kod: bg-blue-600 (primitive direkt)
  Dogru: bg-interactive-primary (semantic)
  Cozum: Component library sadece semantic token'lara sahip olsun

HATA 2: Cok fazla component token
  Her buton icin ayri token = maintenance cehennemi
  Cozum: Semantic yetiyorsa component token yaratma

HATA 3: Dark mode'u hardcoded yapmak
  Component kodunda "if (dark) color1 else color2"
  Cozum: CSS variables + theme context

HATA 4: Primitive'leri UI'da kullanmak
  Designer Figma'da "blue-500" kullanmis, dev bunu kopyalamis
  Cozum: Figma Library'de sadece semantic token'lar gorunsun

HATA 5: Naming consistency yok
  "color-primary" vs "primary-color" vs "brand-primary"
  Cozum: Linter rule — token naming enforce
```

## .devos/ Yapisi

```
.devos/
  design-tokens.json           # Single source
  design-tokens-changelog.md   # Versioning
  tokens/
    primitive.json             # Level 1
    semantic.json              # Level 2  
    component.json             # Level 3
  brands/                      # Multi-brand (optional)
    acme.json
    widgets.json
```

## Araclar

- **Style Dictionary** (Amazon, en yaygin) — JSON → CSS/Swift/Dart/Android
- **Tokens Studio** (Figma plugin) — Figma'dan JSON export
- **Figma Variables** (yeni) — Native Figma token system
- **Chromatic** — Visual regression on token changes

## Claude Kurallari

1. Raw hex renk kullanma — DAIMA semantic token
2. Component kodunda primitive token (blue-500) KULLANMA
3. Yeni renk ihtiyaci olursa → primitive + semantic ikisi birden olustur
4. Dark mode degiskeni semantic layer'da cozulsun, component degil
5. Design token degisikligi → designer review zorunlu
6. Token naming: `{category}-{property}-{variant}-{state}`
7. Deprecated token'lari 1 quarter gosterip sonra sil
