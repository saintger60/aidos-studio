---
id: module-system
title: Module System
triggers: [esm, cjs, commonjs, module, import, export, barrel, circular deps, tree shaking]
domains: [engineering, frontend]
taskTypes: [refactor, infra-setup]
weight: 6
---

# Module System — ESM, CJS, Barrel Files, Circular Deps

## ESM vs CommonJS

```
ESM (ECMAScript Modules):        CJS (CommonJS):
─────────────────────────        ─────────────────
import/export syntax             require/module.exports
Static analysis at parse time    Dynamic at runtime
Async loading                    Sync loading
Tree-shakeable                   Not tree-shakeable
.mjs or "type":"module"          .cjs or default Node.js
```

```typescript
// ESM — tercih edilen
import { readFile } from "fs/promises";
export function parse(data: string) { ... }
export default class Parser { ... }

// CJS — legacy, yeni kodda kullanma
const { readFile } = require("fs");
module.exports = { parse };
module.exports.default = Parser;
```

### package.json Konfigürasyonu

```json
// ESM-first paket
{
  "type": "module",
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "require": "./dist/index.cjs",
      "types": "./dist/index.d.ts"
    }
  }
}
```

---

## Dosya Uzantıları

```
.js   → "type":"module" varsa ESM, yoksa CJS
.mjs  → her zaman ESM
.cjs  → her zaman CJS
.ts   → tsc/tsx ile belirlenir
.mts  → ESM TypeScript
.cts  → CJS TypeScript

# Yeni projelerde:
# - "type": "module" + .ts uzantısı kullan
# - .mts/.cts sadece interop gerektiğinde
```

---

## ESM/CJS Interop

```typescript
// CJS → ESM import (default import'a dikkat)
// CJS modülleri ESM'de default olarak import edilir
import cjsModule from "some-cjs-package";
const { method } = cjsModule; // named exports böyle alınır

// __esModule flag: CJS paketi ESM-aware ise
// module.exports = { __esModule: true, default: ..., named: ... }

// Dynamic import (her iki sistemde çalışır)
const module = await import("./module.js");

// createRequire — ESM içinde require() kullanmak gerektiğinde
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const legacyModule = require("legacy-cjs-package");
```

---

## Circular Dependencies

### Nasıl Oluşur?

```typescript
// a.ts → b.ts'i import eder
// b.ts → a.ts'i import eder → CIRCULAR DEP

// a.ts
import { helperB } from "./b"; // b.ts'e bağımlı
export function serviceA() {
  return helperB() + " from A";
}

// b.ts
import { serviceA } from "./a"; // a.ts'e bağımlı — CIRCULAR!
export function helperB() {
  return serviceA() + " from B";
}
// Sonuç: runtime'da undefined referanslar, belirsiz davranış
```

### Tespit

```bash
# madge — circular dependency detector
npx madge --circular --extensions ts src/

# dependency-cruiser
npx depcruise --include-only "^src" --output-type err src/
# .dependency-cruiser.js config:
# forbidden: [{ name: "no-circular", severity: "error", from: {}, to: { circular: true } }]
```

### Çözüm: Shared Interface / Type Extraction

```typescript
// YANLIS — a ve b birbirini import eder

// DOGRU — ortak interface'i ayrı modüle çıkar
// types/user.types.ts — paylaşılan tipler
export interface UserData {
  id: string;
  name: string;
}

// a.ts — sadece types'a bağımlı
import { UserData } from "./types/user.types";
export function processUser(user: UserData): string { ... }

// b.ts — sadece types'a bağımlı
import { UserData } from "./types/user.types";
export function formatUser(user: UserData): string { ... }
// a.ts ve b.ts artık birbirini import etmiyor
```

---

## Barrel Files (index.ts Re-exports)

```typescript
// Barrel file — tüm export'ları tek yerden topla
// src/utils/index.ts
export { formatDate } from "./date";
export { formatCurrency } from "./currency";
export { validateEmail } from "./validation";
export type { FormatOptions } from "./types";

// Tüketici
import { formatDate, validateEmail } from "@/utils"; // temiz import
```

### Barrel Files — Pros & Cons

```
AVANTAJLAR:
+ Public API açıkça belirtilir
+ Import path'ler kısalır
+ Refactoring'de tek nokta değişir

DEZAVANTAJLAR:
- Tree shaking bozulabilir (bundler tüm barrel'ı analyze etmeli)
- Circular dependency riski artar
- Cold start yavaşlar (tüm exports load edilir)
- IDE auto-import karışır
```

### Ne Zaman Barrel, Ne Zaman Direkt?

```typescript
// KULLAN — küçük utility kütüphanesi, code splitting yok
// src/lib/index.ts → tüm utility'ler

// KULLANMA — Next.js sayfa/app directory, code splitting önemli
// YANLIS:
import { HeavyChart } from "@/components"; // barrel → tüm components yüklenir

// DOGRU: direkt import — tree shaking çalışır
import { HeavyChart } from "@/components/charts/HeavyChart";

// KULLANMA — shared state / circular dep riski yüksek domain code
// KULLANMA — Node.js CLI (startup time önemli)
```

### sideEffects Konfigürasyonu

```json
// package.json
{
  "sideEffects": false
}
// Bundler: "bu paketin hiçbir dosyasının side effect'i yok, tree shake et"

// Spesifik side effect dosyalar varsa:
{
  "sideEffects": [
    "**/*.css",
    "src/polyfills.ts",
    "src/setup.ts"
  ]
}
```

---

## Side-Effect Imports

```typescript
// Side-effect import — yürütme için import edilir, export alınmaz
import "reflect-metadata";      // TypeScript decorators için
import "dotenv/config";         // env load için
import "./styles/global.css";   // CSS injection

// SORUN: side-effect import'lar tree shaking'i bozar
// Bundle her zaman dahil edilir, kullanılmasa da

// SORUN: barrel file içinde side-effect import varsa,
// barrel'dan herhangi bir şey import edince side effect çalışır
// src/index.ts
export { Component } from "./Component";
import "./setup"; // TEHLIKE: tüketiciler bunu bilmez

// ÇÖZÜM: side-effect import'ları açıkça entry point'te yap
// main.ts
import "reflect-metadata"; // açıkça burada
import { App } from "./App";
```

---

## Dynamic Imports (Code Splitting)

```typescript
// Static import — bundle time'da dahil edilir
import { HeavyLibrary } from "heavy-library"; // her zaman yüklenir

// Dynamic import — runtime'da yüklenir (code splitting)
async function loadChart() {
  const { Chart } = await import("chart.js"); // sadece gerektiğinde
  return new Chart(canvas, config);
}

// React ile lazy loading
const HeavyChart = React.lazy(() => import("./HeavyChart"));

function Dashboard() {
  return (
    <Suspense fallback={<Skeleton />}>
      <HeavyChart /> {/* yalnızca render edilince yüklenir */}
    </Suspense>
  );
}

// Route-based code splitting (Next.js otomatik yapar)
// Manual: webpack magic comment
const AdminPanel = () => import(/* webpackChunkName: "admin" */ "./AdminPanel");
```

---

## Claude Kurallari

1. **Yeni kod her zaman ESM (`import`/`export`) kullanır.** `require()` yasak — `"type": "module"` ile package.json yapılandır.

2. **Circular dependency CI'da hata olarak yakalanır.** `dependency-cruiser` veya `madge` ile pre-commit veya CI check — circular dep'ler merge edilemez.

3. **App code'da barrel files yazmadan önce code splitting etkisini değerlendir.** Next.js `app/` veya `pages/` altındaki component barrel'ları tree shaking'i bozar — direkt import kullan.

4. **`sideEffects: false` veya explicit liste package.json'da zorunludur.** Library yayınlarken bundler'a side effect yokluğunu bildir.

5. **Side-effect import'lar yalnızca entry point'te olabilir.** `index.ts` barrel içinde `import "setup"` yasak — entry point'te (`main.ts`) yap.

6. **Circular dep çözümü: ortak tipi/interface'i üçüncü dosyaya çıkar.** A → B ve B → A varsa `types.ts` dosyası yarat, her ikisi ona bağımlı olsun.

7. **Dynamic import için `webpackChunkName` comment kullan.** Chunk ismini belirt — anonim chunk'lar debug'u zorlaştırır.
