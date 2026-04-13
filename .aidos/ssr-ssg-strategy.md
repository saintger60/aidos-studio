---
id: ssr-ssg-strategy
title: SSR / SSG / ISR Strategy
triggers: [ssr, ssg, isr, static site, server rendering, incremental, next.js, astro, rendering strategy]
domains: [frontend, performance]
taskTypes: [feature, performance-tuning]
weight: 7
---

# SSR / SSG / ISR Strategy

## Decision Framework
| Signal | Strategy |
|---|---|
| Content changes > once/hour | SSR |
| Content changes < once/hour, public | ISR |
| Content never changes (docs, blog) | SSG |
| Content is user-specific | SSR or CSR |
| Real-time data (live feed, chat) | CSR + WebSocket |
| SEO critical + personalized | SSR with cache headers |

## Per-Route Strategy (Next.js App Router)
```ts
// SSG — build-time only
export const dynamic = 'force-static'

// SSR — per request
export const dynamic = 'force-dynamic'

// ISR — revalidate every N seconds
export const revalidate = 60
```
- Default in App Router: Server Components fetch at request time (SSR)
- Use `unstable_cache` for explicit data caching with tags

## Hydration
- Avoid hydration mismatch: no `Date.now()`, `Math.random()`, or browser-only APIs in Server Components
- Use `suppressHydrationWarning` only for known unavoidable cases (theme, timestamps)
- `useEffect` runs client-only — safe for browser APIs
- Test for mismatch: run `next build && next start`; check console for warnings

## Streaming SSR
- Use `<Suspense>` boundaries to stream shell immediately, defer slow data
- Put `loading.tsx` at route segment level in App Router
- Skeleton UI renders server-side; data-dependent content streams in
- Avoid `await` at the top of a Server Component layout — it blocks streaming

```tsx
// Good: parallel data fetching + streaming
const [userData, feedData] = await Promise.all([getUser(), getFeed()])

// Bad: sequential — doubles TTFB
const user = await getUser()
const feed = await getFeed(user.id) // only if feed truly depends on user
```

## Cache Strategy
- `fetch` with `cache: 'force-cache'` for static data
- `next: { revalidate: N }` for time-based ISR
- `next: { tags: ['product'] }` + `revalidateTag('product')` for on-demand ISR
- CDN: set `Cache-Control: s-maxage=60, stale-while-revalidate=300` for ISR pages

## Common Pitfalls
- Context providers must be Client Components — wrap layout in `'use client'` provider
- Large Server Component trees: don't pass non-serializable props (functions, class instances) to Client Components
- ISR: cold cache on first request still hits your backend — handle slow responses

## Claude Kurallari
- Her route icin rendering stratejisini PR'da belirt
- Streaming icin Suspense boundary koy — tum layout'u blocklatma
- Browser-only API'yi Server Component'e yazma
- ISR revalidate degerini veri degisim frekansina gore sec
