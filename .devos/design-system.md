---
id: design-system
title: Design System Protocol
triggers: [design system, component library, tokens, primitives, variants, storybook, figma, ui kit, tasarim sistemi]
domains: [design, frontend]
taskTypes: [design, feature, infra-setup]
weight: 9
---

# Design System Protocol

> Claude bu protokolu UI task'larinda KESINLIKLE takip eder.

## Design Token'lar

Her proje icin `.devos/design-tokens.json` olustur:

```json
{
  "colors": {
    "primary": { "50": "#eff6ff", "500": "#3b82f6", "900": "#1e3a5f" },
    "secondary": { "50": "#f0fdf4", "500": "#22c55e", "900": "#14532d" },
    "neutral": { "50": "#f8fafc", "100": "#f1f5f9", "500": "#64748b", "900": "#0f172a" },
    "error": "#ef4444",
    "warning": "#f59e0b",
    "success": "#22c55e",
    "info": "#3b82f6"
  },
  "spacing": {
    "xs": "0.25rem", "sm": "0.5rem", "md": "1rem", "lg": "1.5rem", "xl": "2rem", "2xl": "3rem"
  },
  "typography": {
    "fontFamily": { "sans": "Inter, system-ui, sans-serif", "mono": "JetBrains Mono, monospace" },
    "fontSize": {
      "xs": "0.75rem", "sm": "0.875rem", "base": "1rem", "lg": "1.125rem",
      "xl": "1.25rem", "2xl": "1.5rem", "3xl": "1.875rem", "4xl": "2.25rem"
    },
    "lineHeight": { "tight": "1.25", "normal": "1.5", "relaxed": "1.75" }
  },
  "borderRadius": { "sm": "0.25rem", "md": "0.5rem", "lg": "0.75rem", "xl": "1rem", "full": "9999px" },
  "shadow": {
    "sm": "0 1px 2px rgba(0,0,0,0.05)",
    "md": "0 4px 6px rgba(0,0,0,0.07)",
    "lg": "0 10px 15px rgba(0,0,0,0.1)"
  },
  "breakpoints": { "sm": "640px", "md": "768px", "lg": "1024px", "xl": "1280px" },
  "animation": {
    "duration": { "fast": "150ms", "normal": "300ms", "slow": "500ms" },
    "easing": "cubic-bezier(0.4, 0, 0.2, 1)"
  }
}
```

## Figma Entegrasyonu

Kullanici Figma URL'i paylastiginda:
1. Figma MCP tool ile design context'i al
2. Design token'lari `.devos/design-tokens.json` ile eslestir
3. Proje component library'sine uygun kod uret
4. Pixel-perfect degil, **design-intent-perfect** ol

## Component Standartlari

### Naming
- PascalCase: `UserProfileCard`, `LoginForm`, `DashboardLayout`
- Dosya adi = component adi: `UserProfileCard.tsx`
- Barrel export: `components/ui/index.ts`

### Structure (React/Next.js)
```
components/
  ui/           # Atomic: Button, Input, Badge, Avatar
  forms/        # Form: LoginForm, SearchBar, FilterPanel
  layout/       # Layout: Header, Sidebar, Footer, PageContainer
  feedback/     # Feedback: Toast, Modal, Alert, Skeleton
  data/         # Data display: Table, Card, List, Chart
```

### Her Component Icermeli
1. TypeScript props interface (explicit, no `any`)
2. Default props (mantikli defaults)
3. Responsive davranis (mobile-first)
4. Dark mode destegi (CSS variables veya class-based)
5. Accessibility: role, aria-label, keyboard nav
6. Loading state (skeleton veya spinner)
7. Error state (graceful fallback)

## Dark Mode

Her projede dark mode ZORUNLU:
- CSS variables ile tema degisimi
- `prefers-color-scheme` media query
- Manual toggle + localStorage persist
- Tum renk token'lari light/dark variant'li

## Responsive Rules

```
Mobile first: default style = mobile
sm (640px):   tablet portrait
md (768px):   tablet landscape
lg (1024px):  desktop
xl (1280px):  wide desktop
```

- Touch target minimum: 44x44px (mobile)
- Font minimum: 16px body (mobile input zoom onleme)
- No horizontal scroll on any breakpoint
- Images: next/image veya responsive srcset ZORUNLU

## Motion / Animation

- `prefers-reduced-motion` ZORUNLU kontrol
- Transition duration: 150-300ms (fast feedback)
- No animation > 500ms (impatience threshold)
- Skeleton loading > spinner (perceived performance)
- Page transitions: subtle fade (not slide)
