---
id: performance-budget
title: Performance Budget Protocol
triggers: [performance budget, lighthouse, web vitals, lcp, inp, cls, performance, budget]
domains: [performance, frontend]
taskTypes: [performance-tuning, feature]
weight: 8
---

# Performance Budget Protocol

> Bu limitler CI'da otomatik kontrol edilir. Asim = gate FAIL.

## Web Performance Budgets

### Core Web Vitals (Hedefler)
| Metric | Good | Needs Improvement | Poor |
|--------|------|-------------------|------|
| LCP (Largest Contentful Paint) | < 2.5s | < 4.0s | > 4.0s |
| FID (First Input Delay) | < 100ms | < 300ms | > 300ms |
| CLS (Cumulative Layout Shift) | < 0.1 | < 0.25 | > 0.25 |
| INP (Interaction to Next Paint) | < 200ms | < 500ms | > 500ms |

### Bundle Size Limits
| Asset | Limit | Action if exceeded |
|-------|-------|--------------------|
| Main JS bundle | 200KB (gzipped) | Code split, lazy load |
| CSS bundle | 50KB (gzipped) | Purge unused, extract critical |
| Single route JS | 100KB (gzipped) | Lazy load heavy deps |
| Image (hero) | 200KB | WebP/AVIF, responsive srcset |
| Image (thumbnail) | 30KB | Blur placeholder + lazy |
| Font file | 100KB | Subset, woff2 only |
| Total page weight | 1MB (gzipped) | Audit and reduce |

### Lighthouse Targets
| Category | Minimum Score |
|----------|--------------|
| Performance | 90 |
| Accessibility | 90 |
| Best Practices | 90 |
| SEO | 90 |

## API Performance Budgets

| Metric | Target |
|--------|--------|
| Response time (p50) | < 100ms |
| Response time (p95) | < 500ms |
| Response time (p99) | < 1000ms |
| Error rate | < 0.1% |
| Throughput | > 100 rps (per instance) |
| Database query time | < 50ms (p95) |
| External API call | < 2s (timeout) |

## Mobile Performance Budgets

| Metric | iOS | Android |
|--------|-----|---------|
| App launch (cold) | < 2s | < 3s |
| App launch (warm) | < 1s | < 1.5s |
| Memory usage | < 150MB | < 200MB |
| Battery drain | < 5%/hour active | < 7%/hour active |
| App size (download) | < 50MB | < 50MB |
| Frame rate | 60fps | 60fps |
| Scroll jank | 0 dropped frames | < 3 dropped frames |

## CI Entegrasyonu

### Web (Next.js/Nuxt/Svelte)
```json
{
  "name": "Performance Budget",
  "cmd": "npx lighthouse --budget-path=.devos/perf-budget.json --output=json",
  "devSkip": true
}
```

### Bundle Size Check
```json
{
  "name": "Bundle Size",
  "cmd": "npx bundlesize",
  "devSkip": true
}
```

### API Benchmark
```json
{
  "name": "API Performance",
  "cmd": "npx autocannon -d 10 http://localhost:3000/api/health",
  "devSkip": true,
  "e2eOnly": true
}
```

## Claude Kurallari

1. Yeni dependency eklerken -> bundle size etkisini kontrol et
2. Buyuk library (>100KB) -> lazy load ZORUNLU
3. Resim ekliyorsan -> next/image veya responsive srcset
4. List render -> virtualization (>50 item)
5. API call -> loading state + skeleton (perceived perf)
6. Database query -> index kontrol et, N+1 onle
