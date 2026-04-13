---
id: frontend-architecture
title: Frontend Architecture Protocol
triggers: [frontend architecture, spa, mpa, micro frontend, module federation, nextjs, nuxt, remix, frontend]
domains: [frontend]
taskTypes: [feature, infra-setup, discovery]
weight: 9
---

# Frontend Architecture Protocol

## Component Architecture
- Atomic design: `atoms/`, `molecules/`, `organisms/`, `templates/`, `pages/`
- Co-locate component, styles, tests, stories: `Button/Button.tsx`, `Button.test.tsx`, `Button.stories.tsx`
- Smart vs Dumb split: pages/containers fetch data; UI components receive props only
- Max component size: 150 lines — extract sub-components beyond that
- No prop drilling beyond 2 levels — use composition or context

## Module Boundaries
- Feature modules: `features/auth/`, `features/checkout/`
- Shared modules: `shared/ui/`, `shared/utils/`, `shared/hooks/`
- Cross-feature imports forbidden — features communicate via shared layer or events
- Enforce with ESLint `import/no-restricted-paths` or `eslint-plugin-boundaries`
- Barrel exports (`index.ts`) at feature root only; avoid deep internal imports

## State Management Decision Tree
```
Is it server data? → React Query / SWR
Is it URL-derived? → Router state (useSearchParams)
Is it local UI? → useState / useReducer
Is it shared client state? → Zustand
Is it complex with history? → Redux Toolkit
```
- Do not use Redux for server state — double source of truth
- Zustand stores: one per domain, not one global store

## Code Splitting
- Route-based splitting: default in Next.js/Remix; manual in Vite with `lazy()`
- Component-level: heavy libraries (charts, editors) — `React.lazy` + `Suspense`
- Never lazy-load above-the-fold critical path components
- Analyze bundle with `vite-bundle-analyzer` or `next/bundle-analyzer` per release

## Folder Structure (Next.js example)
```
src/
  app/               # App Router pages
  features/          # Feature modules
    auth/
      components/
      hooks/
      store.ts
      api.ts
  shared/
    ui/              # Design system components
    hooks/
    utils/
  styles/
```

## Performance Baselines
- LCP < 2.5s, FID/INP < 200ms, CLS < 0.1
- Bundle: initial JS < 200KB gzipped
- Measure with Lighthouse CI on every PR

## Claude Kurallari
- Feature icinden baska feature'a direkt import etme — shared katmanindan gec
- Server state icin Zustand acma — React Query kullan
- Bundle analizi yapmadan buyuk dependency ekleme
- Component 150 satiri asinca refactor et
