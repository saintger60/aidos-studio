---
id: design-depth
title: Design Depth Protocols
triggers: [design depth, visual hierarchy, layering, shadows, elevation, depth, z-index]
domains: [design, frontend]
taskTypes: [design]
weight: 5
---

# Design Depth Protocols

## Design Tokens (Platform-Specific)
```
Single source of truth: .devos/design-tokens.json

Outputs:
  Web:     CSS custom properties (--color-primary-500)
  iOS:     Swift Asset Catalog + extension
  Android: Compose Theme + colors.xml
  Flutter: ThemeData + AppColors

Tool: Style Dictionary (amazon) — JSON → platform-specific output
```

## Typography System
```
Type scale (modular — ratio 1.25):
  xs:   0.75rem  (12px)
  sm:   0.875rem (14px)
  base: 1rem     (16px) — body text
  lg:   1.125rem (18px)
  xl:   1.25rem  (20px) — h4
  2xl:  1.5rem   (24px) — h3
  3xl:  1.875rem (30px) — h2
  4xl:  2.25rem  (36px) — h1

Web font loading:
  1. font-display: swap (FOUT > FOIT)
  2. Preload critical fonts: <link rel="preload">
  3. Subset: latin + turkish characters only
  4. Format: woff2 (smallest)
  5. Variable font if available (single file, multiple weights)
```

## Color System
```
Semantic tokens (not raw values):
  --color-bg-primary      (not --color-white)
  --color-bg-secondary
  --color-text-primary
  --color-text-secondary
  --color-border
  --color-accent
  --color-error
  --color-success
  --color-warning

Dark mode: her semantic token'in dark variant'i
High contrast: WCAG AAA (7:1 ratio)
```

## Icon System
```
- Lucide Icons (tavsiye — consistent, MIT, tree-shakeable)
- SVG format (not font icons — a11y + performance)
- Size: 16px (inline), 20px (default), 24px (large)
- Color: currentColor (parent text color)
- Stroke width: 1.5px (consistent)
- aria-hidden="true" + sr-only text for meaning
```

## Motion Design
```
Principles:
  1. Purposeful — her animasyon bir amaca hizmet etmeli
  2. Quick — 150-300ms (fast feedback)
  3. Natural — ease-in-out (not linear)
  4. Respectful — prefers-reduced-motion
  
Timing:
  Micro (button, toggle):     150ms
  Small (dropdown, tooltip):  200ms
  Medium (modal, drawer):     300ms
  Large (page transition):    400ms

Easing: cubic-bezier(0.4, 0, 0.2, 1) — Material standard
```

## Design Handoff Checklist
```
Designer → Developer:
  - [ ] Figma link (inspect mode acik)
  - [ ] All states defined (default, hover, active, disabled, error, loading, empty)
  - [ ] Responsive breakpoints tanimli
  - [ ] Dark mode variant tanimli
  - [ ] Animation specs (duration, easing)
  - [ ] Accessibility notes (focus order, screen reader)
  - [ ] Edge cases (long text, missing image, error)
  - [ ] Design tokens kullanilmis (raw hex YASAK)
```
