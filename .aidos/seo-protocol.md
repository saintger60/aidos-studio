---
id: seo-protocol
title: SEO Protocol
triggers: [seo, search engine optimization, meta tags, sitemap, schema markup, structured data, robots.txt, canonical]
domains: [frontend]
taskTypes: [feature, audit]
weight: 6
---

# SEO Protocol

> Web projeleri icin ZORUNLU. Mobile/desktop/API projeleri icin ATLA.

## Her Sayfa Icin Zorunlu

### 1. Meta Tags
```html
<head>
  <title>{pageTitle} | {siteName}</title>
  <meta name="description" content="{155 karakter max}" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="canonical" href="{canonical URL}" />
  <meta name="robots" content="index, follow" />
</head>
```

### 2. Open Graph (Sosyal Medya)
```html
<meta property="og:title" content="{title}" />
<meta property="og:description" content="{description}" />
<meta property="og:image" content="{1200x630 image URL}" />
<meta property="og:url" content="{canonical URL}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="{siteName}" />
```

### 3. Twitter Card
```html
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="{title}" />
<meta name="twitter:description" content="{description}" />
<meta name="twitter:image" content="{image URL}" />
```

### 4. Structured Data (JSON-LD)
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "{appName}",
  "description": "{description}",
  "url": "{url}"
}
</script>
```

## Teknik SEO

### Sitemap
```
public/sitemap.xml — otomatik uret (build zamani)
Her public route icermeli
lastmod, changefreq, priority deger'leri
```

### robots.txt
```
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Sitemap: https://domain.com/sitemap.xml
```

### Performance (SEO etkisi)
```
- Core Web Vitals: LCP < 2.5s, CLS < 0.1
- TTFB < 600ms
- Render-blocking resources minimize
- Image optimization (WebP, lazy loading)
```

### Semantic HTML
```
- <h1> her sayfada 1 tane (SADECE 1)
- Heading hierarchy: h1 > h2 > h3 (skip etme)
- <nav> for navigation
- <main> for main content
- <article> for standalone content
- <time datetime="..."> for dates
```

## Framework-Specific

### Next.js
```typescript
// app/layout.tsx — Metadata API
export const metadata: Metadata = {
  title: { default: 'SiteName', template: '%s | SiteName' },
  description: '...',
  openGraph: { ... },
};

// generateMetadata for dynamic pages
export async function generateMetadata({ params }): Promise<Metadata> { ... }

// next-sitemap for sitemap generation
```

### Nuxt
```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  app: { head: { ... } },
  site: { url: '...' },
})
// useHead() composable for per-page meta
```

## Checklist (Her Yeni Sayfa Icin)
- [ ] Title tag (unique, <60 char)
- [ ] Meta description (unique, <155 char)
- [ ] Canonical URL
- [ ] Open Graph tags
- [ ] H1 tag (1 per page)
- [ ] Heading hierarchy
- [ ] Image alt texts
- [ ] Internal linking
- [ ] Loading speed < 3s
