---
id: browser-compatibility
title: Browser Compatibility Protocol
triggers: [browser compat, polyfill, caniuse, baseline, cross-browser, safari, firefox, chrome, edge, browserslist]
domains: [frontend]
taskTypes: [feature, bugfix]
weight: 6
---

# Browser Compatibility Protocol

## Browser Support Matrix
Define per project; default baseline:
| Browser | Version | Notes |
|---|---|---|
| Chrome | last 2 | Primary target |
| Firefox | last 2 | |
| Safari | last 2 | iOS Safari critical for mobile web |
| Edge | last 2 | Chromium-based |
| Samsung Internet | last 2 | Android market share |
| iOS Safari | 16+ | |
| Android Chrome | last 2 | |

- IE11: not supported in any new project
- Document matrix in project root `BROWSERS.md`

## Polyfills
- Use Browserslist in `package.json` or `.browserslistrc` to drive Babel/PostCSS targets
- Vite/esbuild: set `target` in `vite.config.ts`
- Core-js: use `useBuiltIns: 'usage'` (Babel) — no manual polyfill imports
- ResizeObserver, IntersectionObserver: widely supported; no polyfill needed post-2022
- CSS: PostCSS + Autoprefixer for vendor prefixes

```
# .browserslistrc
last 2 Chrome versions
last 2 Firefox versions
last 2 Safari versions
last 2 Edge versions
iOS >= 16
```

## Progressive Enhancement
- Core content/functionality works without JS: form submissions, navigation
- JS enhances; never required for critical path (especially SEO pages)
- Test: disable JS in DevTools → verify content is readable
- CSS: use `@supports` queries for cutting-edge features

```css
/* Progressive enhancement example */
.grid { display: flex; flex-wrap: wrap; }
@supports (display: grid) {
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
}
```

## Graceful Degradation
- Use feature detection (Modernizr or manual `typeof`) not user-agent sniffing
- Provide fallback UI: if WebGL fails, show static image
- Error boundaries in React: catch render errors, show fallback component

## Can-I-Use Checks
- Before using any new web API: check caniuse.com
- Threshold: use feature only if >95% global support OR progressive enhancement fallback exists
- Add comment in code: `// caniuse: 94% (2024) - fallback above`
- CLI: `npx browserslist` to verify computed target list

## Testing Cross-Browser
- BrowserStack / LambdaTest for manual verification before major releases
- Playwright: test on `chromium`, `firefox`, `webkit` in CI
- Visual regression: Percy or Chromatic with multi-browser support
- Run Playwright webkit to catch Safari-specific issues

## Claude Kurallari
- Yeni CSS/JS API kullanmadan once caniuse.com'u kontrol et
- User-agent sniffing kullanma — feature detection kullan
- Browserslist tanimlamadan babel/postcss config yazma
- IE11 polyfill ekleme — desteklenmiyor
