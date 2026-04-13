---
id: bundler-concepts
title: Build/Bundler Concepts
triggers: [bundler, webpack, vite, rollup, tree shaking, code splitting, esbuild, parcel, chunks]
domains: [devops, frontend, performance]
taskTypes: [performance-tuning, infra-setup]
weight: 6
---

# Build/Bundler Concepts

## Tree Shaking

Kullanılmayan export'ların bundle'dan çıkarılması. Yalnızca ESM ile çalışır.

### Nasıl Çalışır?

```javascript
// math.js — utility library
export function add(a, b) { return a + b; }
export function subtract(a, b) { return a - b; }
export function multiply(a, b) { return a * b; } // kullanılmıyor

// main.js
import { add } from "./math";
console.log(add(1, 2));

// Bundle sonucu: multiply() dahil edilmez — tree shaked
```

### Tree Shaking'i Kıran Şeyler

```javascript
// 1. CJS dinamik require — static analysis imkânsız
const utils = require("./utils"); // hangi export'u kullandığı bilinemez
utils[dynamicKey]();              // tree shake edilemez

// 2. Barrel file içinde side-effect import
// utils/index.js
export { format } from "./format";
import "./polyfill"; // side effect → tüm barrel bundle'da kalır

// 3. Dynamic import string interpolation
import(`./modules/${name}`); // hangi modül yükleneceği bilinemez

// DOGRU — static string ile dynamic import
if (feature === "chart") {
  const { Chart } = await import("./modules/chart"); // treeshakeable
}

// 4. Eval ve dynamic access
const methods = { add, subtract };
methods[userInput](); // tree shake edilemez
```

---

## sideEffects Konfigürasyonu

```json
// package.json — library yayınlarken
{
  "name": "my-utils",
  "sideEffects": false
}
// Bundler: "tüm dosyalar pure, kullanılmayan export'ları at"

// CSS ve polyfill varsa:
{
  "sideEffects": [
    "**/*.css",
    "src/polyfills/*.js",
    "src/setup.ts"
  ]
}
```

```typescript
// Uygulama kodunda (uygulamanın kendi webpack.config veya vite.config'i):
// vite.config.ts
export default {
  build: {
    rollupOptions: {
      treeshake: {
        moduleSideEffects: false, // tüm modüller pure varsay
      },
    },
  },
};
```

---

## Dead Code Elimination

Tree shaking ≠ dead code elimination.

```typescript
// Tree shaking: unused EXPORTS kaldırır (module level)
// Dead code elimination: unreachable CODE kaldırır (function level)

// Dead code — minifier kaldırır
function processData(data: Data) {
  if (false) {                         // dead branch
    console.log("never reached");     // eliminated
  }
  const DEBUG = process.env.NODE_ENV === "development";
  if (DEBUG) {
    expensiveValidation(data);         // production build'de eliminated
  }
  return transform(data);
}

// TypeScript const enum → inline edilir, JS nesnesi oluşmaz
const enum Direction { Up = "UP", Down = "DOWN" }
const dir = Direction.Up; // compile → const dir = "UP" — enum kodu yok
```

---

## Minification vs Uglification

```
Minification:
- Whitespace, yorum kaldırma
- Kısa değişken isimleri (a, b, c)
- Property shorthand
- ~60-70% küçülme

Uglification (terser, esbuild):
- Minification +
- Dead code elimination
- Constant folding (2 + 3 → 5)
- Function inlining
- ~70-80% küçülme

Brotli ile sıkıştırma sonrası:
Orijinal:   100KB
Minified:   30KB
+Brotli:    8KB
```

```javascript
// Terser örneği:
// Önce
function greet(name) {
  const greeting = "Hello";
  return greeting + ", " + name + "!";
}

// Sonra (terser)
function greet(e){return"Hello, "+e+"!"}
```

---

## Source Maps

```
Tip          Açıklama                              Kullanım
──────────   ─────────────────────────────────     ────────────────────────
inline       Base64 bundle içinde                  Dev, small bundles
external     Ayrı .map dosyası                     Production + Sentry
hidden       .map ayrı, bundle'da referans yok     Production error tracking
nosources    Sadece line mapping, kod yok           Privacy + production
```

```typescript
// vite.config.ts
export default {
  build: {
    sourcemap: process.env.NODE_ENV === "production" ? "hidden" : "inline",
    // hidden: source map dosyası üretilir ama bundle içinde referans yok
    // Sentry'ye upload edilir, son kullanıcıya gönderilmez
  },
};

// Sentry source map upload (CI)
// sentry-cli releases files VERSION upload-sourcemaps ./dist
```

### Source Map Güvenliği

```bash
# Production'da source map'i ASLA public serve etme
# → Saldırgan kaynak kodu okuyabilir

# nginx — .map dosyalarını engelle
location ~* \.map$ {
  deny all;
  return 404;
}

# Sentry'ye yükle, ardından .map dosyalarını sil
npx @sentry/bundler-plugin-source-maps upload ./dist
rm ./dist/**/*.map
```

---

## Bundle Splitting

### Vendor Splitting

```javascript
// webpack.config.js / vite.config.ts
// vendor bundle: node_modules — nadiren değişir, cache'de uzun kalır
// app bundle: uygulama kodu — sık değişir

// vite — otomatik
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],       // büyük, stabil
          ui: ["@radix-ui/react-dialog", "@radix-ui/react-select"],
          charts: ["recharts", "d3"],           // büyük, nadiren değişir
        },
      },
    },
  },
};
```

### Route-Based Splitting

```typescript
// Next.js — otomatik (her sayfa ayrı chunk)
// SPA — manuel

// React Router + lazy
const HomePage = React.lazy(() => import("./pages/Home"));
const AdminPage = React.lazy(() => import("./pages/Admin")); // admin olmayan kullanıcı yüklemez
const SettingsPage = React.lazy(() => import("./pages/Settings"));

// Prefetch hint — hover'da önceden yükle
function NavLink({ to, children }: NavLinkProps) {
  return (
    <Link
      to={to}
      onMouseEnter={() => {
        // Hover'da prefetch başlat
        if (to === "/admin") import("./pages/Admin");
      }}
    >
      {children}
    </Link>
  );
}
```

### Shared Chunk Extraction

```javascript
// Birden fazla route'da kullanılan kodu ayrı chunk'a çıkar
// vite
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("react")) return "react-vendor";
            if (id.includes("lodash")) return "lodash-vendor";
            return "vendor"; // diğer node_modules
          }
          // Shared utilities → utils chunk
          if (id.includes("/utils/") || id.includes("/helpers/")) {
            return "utils";
          }
        },
      },
    },
  },
};
```

---

## Bundle Analysis

```bash
# webpack-bundle-analyzer
npm install --save-dev webpack-bundle-analyzer
# webpack.config.js:
const { BundleAnalyzerPlugin } = require("webpack-bundle-analyzer");
plugins: [new BundleAnalyzerPlugin()]

# vite — rollup-plugin-visualizer
npm install --save-dev rollup-plugin-visualizer
# vite.config.ts:
import { visualizer } from "rollup-plugin-visualizer";
plugins: [visualizer({ open: true, gzipSize: true })]

# source-map-explorer (framework agnostic)
npx source-map-explorer dist/main.js

# Nelere bak:
# - Duplicate dependencies (aynı paketin iki versiyonu)
# - Yanlış import (moment.js tüm locale'ler)
# - Büyük tek chunk (splitting gerekiyor)
```

---

## HTTP/2 ve Chunk Stratejisi

```
HTTP/1.1:
- Origin başına 6 TCP connection
- Küçük dosyalar: connection overhead büyük
- Concat/bundle → az istek, iyi
- Chunk sayısı minimumda tut

HTTP/2:
- Tek connection, multiplexing
- Header compression (HPACK)
- Küçük chunk'lar OK (parallel yükleme)
- 10-20 chunk ideal — her route/feature için ayrı

HTTP/3:
- UDP + QUIC
- Head-of-line blocking yok
- Daha da fazla küçük chunk kabul edilebilir
```

```typescript
// HTTP/2 için ideal chunk stratejisi
// vite.config.ts
export default {
  build: {
    rollupOptions: {
      output: {
        // Her route kendi chunk'ı
        // vendor stabil chunk'lar
        // Hedef: hiçbir chunk > 250KB (gzip sonrası)
        chunkSizeWarningLimit: 250,
      },
    },
  },
};
```

---

## Claude Kurallari

1. **Library kodunda `sideEffects: false` zorunludur.** Package.json'da belirtilmezse bundler tree shaking yapamaz — her yeni library için ekle.

2. **Production build'de source map `hidden` olmalı.** `inline` veya public `external` production'da güvenlik riski — source map'i Sentry'ye yükle, public serve etme.

3. **Bundle analizi her sprint'te yapılır.** `rollup-plugin-visualizer` CI'da çalıştırılır, 250KB üzeri chunk warning olarak raporlanır.

4. **Vendor bundle ayrılır, app bundle'a karıştırılmaz.** `react`, `react-dom` ve büyük stabil kütüphaneler `manualChunks.vendor`'a alınır — cache busting minimumda tutulur.

5. **CJS `require()` tree shaking'i kırar.** `require()` yerine ESM `import` kullan — özellikle utility code'da dynamic require yasak.

6. **Route-based code splitting zorunludur.** Her top-level route `React.lazy()` veya framework'ün lazy loading mekanizması ile yüklenmeli — initial bundle < 100KB (gzip).

7. **Chunk boyutu uyarısı: 250KB (gzip öncesi).** Bu limitin üzerindeki chunk'lar bölünmeli veya lazy import'a taşınmalı.
