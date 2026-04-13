---
id: ui-brief-generator
title: UI Brief Generator
triggers: [ui brief, design spec, ui requirements, component brief, design handoff, ui planning]
domains: [design, frontend]
taskTypes: [design, discovery]
weight: 7
---

# UI Brief Generator Protocol

> Proje basinda veya UI/UX kararlari verildiginde
> .devos/ui-brief.json olusturulur.
> Claude HER UI TASK'INDA bu dosyayi okur.

## Ne Zaman Olusturulur

1. Discovery fazinda kullanici UI/UX hakkinda konusunca
2. Figma linki paylasilinca (Figma'dan extract et)
3. "Su tarza benzesin" denilince (referans siteden extract et)
4. Kullanici renk, font, stil tercihi belirtince

## .devos/ui-brief.json Formati

```json
{
  "brand": {
    "name": "FarmMarket",
    "personality": ["Warm", "Trustworthy", "Modern"],
    "tone": "Friendly but professional",
    "targetAudience": "Turkish farmers (35-55) and urban consumers (25-40)"
  },

  "style": {
    "direction": "clean-minimal",
    "references": [
      "apple.com — whitespace, typography hierarchy",
      "stripe.com — clean forms, subtle gradients",
      "linear.app — dark mode, crisp UI"
    ],
    "avoid": [
      "Overly colorful / playful",
      "Generic bootstrap look",
      "Dashboard-heavy admin feel"
    ]
  },

  "colors": {
    "primary": {
      "value": "#16A34A",
      "name": "Farm Green",
      "usage": "CTA buttons, active states, success indicators"
    },
    "secondary": {
      "value": "#F59E0B",
      "name": "Harvest Gold",
      "usage": "Badges, highlights, organic tags"
    },
    "neutral": {
      "background": "#FAFAF9",
      "surface": "#FFFFFF",
      "border": "#E7E5E4",
      "text": "#1C1917",
      "textSecondary": "#78716C"
    },
    "semantic": {
      "error": "#DC2626",
      "warning": "#F59E0B",
      "success": "#16A34A",
      "info": "#2563EB"
    },
    "darkMode": {
      "background": "#0C0A09",
      "surface": "#1C1917",
      "border": "#292524",
      "text": "#FAFAF9",
      "textSecondary": "#A8A29E"
    }
  },

  "typography": {
    "fontFamily": {
      "heading": "Inter",
      "body": "Inter",
      "mono": "JetBrains Mono"
    },
    "scale": {
      "hero": "48px / bold / -0.02em",
      "h1": "36px / bold / -0.02em",
      "h2": "28px / semibold / -0.01em",
      "h3": "22px / semibold",
      "h4": "18px / semibold",
      "body": "16px / regular / 1.6 line-height",
      "small": "14px / regular",
      "caption": "12px / medium / uppercase / 0.05em tracking"
    }
  },

  "spacing": {
    "sectionGap": "80px",
    "cardPadding": "24px",
    "inputGap": "16px",
    "elementGap": "12px",
    "pageMaxWidth": "1200px",
    "contentMaxWidth": "720px"
  },

  "borderRadius": {
    "button": "8px",
    "card": "12px",
    "input": "8px",
    "badge": "6px",
    "modal": "16px",
    "avatar": "full"
  },

  "shadow": {
    "card": "0 1px 3px rgba(0,0,0,0.08)",
    "cardHover": "0 4px 12px rgba(0,0,0,0.1)",
    "modal": "0 20px 60px rgba(0,0,0,0.15)",
    "dropdown": "0 4px 16px rgba(0,0,0,0.12)"
  },

  "components": {
    "button": {
      "primary": "bg-green-600 text-white hover:bg-green-700 rounded-lg px-6 py-3 font-medium",
      "secondary": "border border-neutral-300 text-neutral-700 hover:bg-neutral-50 rounded-lg px-6 py-3",
      "ghost": "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg px-4 py-2",
      "danger": "bg-red-50 text-red-600 hover:bg-red-100 rounded-lg px-6 py-3"
    },
    "input": "border border-neutral-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-green-500",
    "card": "bg-white rounded-xl border border-neutral-200 shadow-sm hover:shadow-md transition-shadow",
    "badge": {
      "success": "bg-green-50 text-green-700 rounded-md px-2.5 py-1 text-xs font-medium",
      "warning": "bg-amber-50 text-amber-700 rounded-md px-2.5 py-1 text-xs font-medium",
      "neutral": "bg-neutral-100 text-neutral-600 rounded-md px-2.5 py-1 text-xs font-medium"
    }
  },

  "patterns": {
    "pageLayout": "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8",
    "sectionTitle": "text-2xl font-bold text-neutral-900 mb-6",
    "emptyState": "flex flex-col items-center py-16 text-center",
    "formLayout": "max-w-lg mx-auto space-y-6",
    "gridProducts": "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
  },

  "figmaSource": null,
  "lastUpdated": "2026-04-12"
}
```

## Discovery'de Nasil Olusturulur

Claude discovery fazinda:

```
Claude: "UI stili icin birkaç yonum var:

  1. Clean Minimal (Apple/Stripe tarzi)
     → Cok bosluk, buyuk tipografi, subtle renkler
  
  2. Warm Organic (Etsy/Airbnb tarzi)
     → Yumusak renkler, rounded corners, illustration
  
  3. Bold Modern (Linear/Vercel tarzi)
     → Koyu tema, keskin tipografi, gradient aksanlar

  Hangisi projenize daha uygun? 
  Veya referans bir site var mi?"

Kullanici: "1 numara ama yesil tonlarda olsun, ciftci hissi versin"

Claude: .devos/ui-brief.json olusturur:
  - style.direction = "clean-minimal"
  - colors.primary = green tones
  - brand.personality = ["Warm", "Trustworthy", "Natural"]
  - Kullaniciya gosterir: "Bu brief'i onayliyor musun?"

Kullanici: "Evet" veya "Su rengi degistir"
```

## Figma'dan UI Brief Olusturma

```
Kullanici: "figma.com/design/xxx" paylasir

Claude:
  1. get_design_context ile Figma'dan token'lari ceker
  2. Renk paleti → colors
  3. Font kullanimi → typography
  4. Spacing pattern'leri → spacing
  5. Border radius → borderRadius
  6. Component stilleri → components
  7. .devos/ui-brief.json yazar
  8. "Figma'dan su brief'i cikarttim, onayliyor musun?"
```

## Referans Site'den UI Brief

```
Kullanici: "stripe.com gibi olsun"

Claude:
  1. Stripe'in bilinen design pattern'lerini uygular:
     - Beyaz arka plan, cok bosluk
     - Mavi-mor gradient aksanlar
     - Rounded-xl kartlar
     - Subtle shadow
  2. .devos/ui-brief.json yazar
  3. Proje renklerini adapte eder (stripe mavisi degil, proje rengi)
```

## Claude Her UI Task'inda

```
1. .devos/ui-brief.json oku (ZORUNLU)
2. Renkler → brief'ten (kendi renk secme)
3. Font → brief'ten
4. Spacing → brief'ten
5. Component pattern → brief'ten (button, card, input class'lari)
6. Style direction → brief'ten (minimal mi, bold mu, warm mi)
7. BRIEF'E UYMAYAN UI = YANLIS UI
```

## Claude Kurallari

1. UI task baslamadan ONCE .devos/ui-brief.json oku
2. Brief yoksa → kullaniciya sor veya default olustur
3. Renk secme → brief'ten al
4. Component class'lari → brief'teki patterns'den al
5. Brief degisirse → TUM mevcut component'leri guncelle
6. Yeni component → brief'teki style direction'a uy
7. Figma linki gelirse → brief'i Figma'dan guncelle
