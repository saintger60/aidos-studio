---
id: rsc-streaming-ssr
title: React Server Components + Streaming SSR
triggers: [rsc, react server components, streaming ssr, suspense, next.js, use server, use client, server actions]
domains: [frontend]
taskTypes: [feature, performance-tuning]
weight: 7
---

# React Server Components + Streaming SSR + Suspense

## Evolution of React Rendering

- **CSR** — blank HTML, JS bundle builds UI, slow TTI
- **SSR** — HTML rendered server-side, hydration ships entire tree
- **SSG / ISR** — HTML built at build time (with revalidation)
- **RSC** — components run on server, zero JS shipped for non-interactive parts

RSC + Streaming SSR is the current frontier (Next App Router, Remix).

## Server Components vs Client Components

### Server Components (default in App Router)
- Run on the server, never ship to client
- CAN import node libs: `fs`, `db`, secrets, ORMs
- CANNOT use hooks (`useState`, `useEffect`), event handlers (`onClick`)
- Smaller bundle — zero JS for static parts
- Async by default: `async function Page() { const data = await db.query(...) }`

### Client Components (`'use client'`)
- Run on the server (for initial HTML) AND on the client (for hydration)
- MUST start with `'use client'` directive at top of file
- CAN use hooks and event handlers
- CANNOT import server-only code
- Become **hydration boundaries**

## Component Tree Rules

- Server -> Client: **one-way** (server can render client, not vice versa)
- Client components CANNOT `import` server components
- BUT: server components can be passed as `children` prop into client components

```tsx
// app/page.tsx — Server Component
import ServerData from './ServerData'
import ClientShell from './ClientShell'

export default async function Page() {
  const data = await db.posts.findMany() // sunucuda cagriliyor, gizli kalir
  return (
    <ClientShell>
      {/* Server child inside client parent — LEGAL */}
      <ServerData data={data} />
    </ClientShell>
  )
}
```

## Streaming SSR

HTML is sent in chunks as each part of the tree is ready. The shell (layout,
header) streams immediately; slow parts (DB-backed sections) stream later.
**Suspense boundary = chunk boundary**.

```tsx
// app/dashboard/page.tsx — streaming with Suspense
import { Suspense } from 'react'
import SlowFeed from './SlowFeed'
import FastSidebar from './FastSidebar'

export default function Dashboard() {
  return (
    <>
      <FastSidebar /> {/* hemen gelir */}
      <Suspense fallback={<FeedSkeleton />}>
        <SlowFeed /> {/* yavas, chunked olarak streamlenir */}
      </Suspense>
    </>
  )
}
```

## Suspense + async components

In RSC, a component can be async. `<Suspense>` catches the pending state.

```tsx
async function SlowFeed() {
  const posts = await fetch('https://api/posts', { cache: 'no-store' })
    .then(r => r.json())
  return <PostList posts={posts} />
}
```

## Selective Hydration + RSC Payload

React hydrates interactive parts first; less urgent parts hydrate in the
background. Server sends a serialized React tree (RSC payload), not raw HTML —
enables seamless navigation, partial updates, smaller payloads.

## Next.js App Router Conventions

```
app/
  layout.tsx   # Root layout (Server by default)
  page.tsx     # Route page
  loading.tsx  # Auto Suspense fallback
  error.tsx    # Error boundary (must be Client)
```

## Data Fetching in RSC

```tsx
// parallel fetch — waterfall'dan kacin
async function Page() {
  const [user, posts] = await Promise.all([
    getUser(),
    getPosts(),
  ])
  return <Layout user={user} posts={posts} />
}
```

Use React `cache()` for request deduplication:

```tsx
import { cache } from 'react'
export const getUser = cache(async (id: string) => db.user.find(id))
// Ayni render icinde ayni id ile cagrilirsa cache'ten gelir
```

## Caching Layers (Next.js)

| Layer | Scope | Invalidation |
|-------|-------|--------------|
| fetch() cache | Per fetch call | `revalidate`, `tags` |
| Data cache | Server-wide | `revalidateTag` |
| Full route cache | Per route | On deploy/mutation |
| Router cache | Client-side | Navigation |

## Wrong: useState in Server Component

```tsx
// app/bad/page.tsx — BU CALISMAZ
export default function Bad() {
  const [count, setCount] = useState(0) // HATA: Server Component'te hook yok
  return <button onClick={() => setCount(count + 1)}>{count}</button>
}
```

## Right: Keep server data server-side, client gets minimal

```tsx
// app/good/page.tsx — Server Component
import ClientCounter from './ClientCounter'

export default async function Good() {
  const initial = await db.getCount() // sunucuda, client'a sizmaz
  return <ClientCounter initial={initial} />
}
```

```tsx
// app/good/ClientCounter.tsx — Client Component
'use client'
import { useState } from 'react'
export default function ClientCounter({ initial }: { initial: number }) {
  const [count, setCount] = useState(initial)
  return <button onClick={() => setCount(count + 1)}>{count}</button>
}
```

## Claude Kurallari

- Default olarak Server Component yaz — `'use client'` sadece interaktif parcalar icin
- `'use client'` direktifini dosyanin EN UST satirina koy
- Server Component icinde `useState`, `useEffect`, `onClick` YASAK
- Client Component Server Component'i `import` edemez — sadece `children` olarak alabilir
- Yavas veri cekimi olan her parcayi `<Suspense>` ile sarmal — streaming aktif olur
- Paralel veri cekimi icin `Promise.all` kullan — waterfall yapma
- Ayni render icindeki tekrarli fetch'ler icin React `cache()` kullan
- Buyuk server verisini client'a props olarak gecme — gerektigi kadarini gonder
- `loading.tsx` dosyasi otomatik Suspense fallback saglar — kullan
- `error.tsx` Client Component olmali — Error Boundary hook'u gerekli
