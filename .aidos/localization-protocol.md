---
id: localization-protocol
title: Localization (i18n) Protocol
triggers: [i18n, l10n, localization, translation, locale, intl, multi language, i18next, formatjs]
domains: [i18n, frontend]
taskTypes: [feature]
weight: 7
---

# Localization (i18n) Protocol

## Framework Secimi

| Adapter | i18n Library | Config |
|---------|-------------|--------|
| nextjs | next-intl | i18n.config.ts |
| nuxt | @nuxtjs/i18n | nuxt.config.ts |
| react-native | react-i18next | i18n.ts |
| flutter | flutter_localizations + intl | l10n.yaml |
| express/nestjs | i18next | i18n middleware |
| django | django.utils.translation | settings.py |
| rails | rails-i18n | config/locales/ |
| spring-boot | MessageSource | messages.properties |
| dotnet | IStringLocalizer | Resources/ |

## Dosya Yapisi

```
locales/
  en/
    common.json     # Paylasilmis: buttons, labels, errors
    auth.json       # Auth modulu
    dashboard.json  # Dashboard modulu
  tr/
    common.json
    auth.json
    dashboard.json
  [lang]/
    ...
```

## Kurallar

### 1. Hardcoded String YASAK
```
// YANLIS
<h1>Welcome to our app</h1>

// DOGRU
<h1>{t('common.welcome')}</h1>
```

### 2. Key Naming Convention
```
namespace.section.element

Ornekler:
  common.buttons.submit
  common.buttons.cancel
  auth.login.title
  auth.login.emailPlaceholder
  auth.errors.invalidPassword
  dashboard.stats.totalUsers
```

### 3. Interpolation
```json
{
  "greeting": "Welcome, {name}!",
  "items": "{count, plural, one {# item} other {# items}}",
  "lastSeen": "Last seen {date, date, medium}"
}
```

### 4. RTL Destegi
```
- dir="auto" veya locale-based direction
- CSS logical properties: margin-inline-start (not margin-left)
- Flexbox: row direction locale-aware
- Icon mirroring (back arrow, vb.)
```

### 5. Formatting
```
- Tarih: Intl.DateTimeFormat (locale-aware)
- Sayi: Intl.NumberFormat (locale-aware)
- Para: Intl.NumberFormat with currency
- ASLA manual format (DD/MM/YYYY vs MM/DD/YYYY)
```

## Gate Entegrasyonu

Claude her UI task'inda:
1. Yeni string ekliyorsa -> locales/ dosyasina ekle (en + proje dili)
2. Hardcoded string varsa -> t() ile degistir
3. Yeni sayfa ekliyorsa -> yeni locale namespace olustur

## Default Diller
- en (zorunlu — base language)
- Proje locale'i (devos.config.json'dan veya plan.json'dan)
