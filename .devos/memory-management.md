---
id: memory-management
title: Memory Management
triggers: [memory, memory leak, gc, garbage collection, heap, weakref, finalizer, memory profiling]
domains: [engineering, performance]
taskTypes: [performance-tuning, bugfix]
weight: 5
---

# Memory Management — Leaks, GC, Profiling

## Yaygın Memory Leak Kaynakları

### 1. Closure'lar Referans Tuttuğunda

```typescript
// YANLIS — closure büyük nesneyi tutar
function createProcessor() {
  const hugeData = new Array(1_000_000).fill("data"); // ~8MB
  const metadata = { count: hugeData.length };

  return {
    // bu closure hugeData'yı canlı tutar — asla GC edilmez
    getCount: () => metadata.count,
  };
}

// DOGRU — yalnızca gerekli değeri koru
function createProcessor() {
  const hugeData = new Array(1_000_000).fill("data");
  const count = hugeData.length; // extract
  // hugeData bu scope'ta başka referans yok — GC edilebilir

  return {
    getCount: () => count, // sadece primitive tutar
  };
}
```

### 2. Unutulan Event Listener'lar

```typescript
// YANLIS — listener hiç temizlenmez
class DataPoller {
  start() {
    window.addEventListener("focus", this.fetchData.bind(this));
    // component destroy → listener hâlâ canlı → DataPoller GC edilemez
  }
}

// DOGRU — bound reference sakla, temizle
class DataPoller {
  private boundFetch = this.fetchData.bind(this);

  start() {
    window.addEventListener("focus", this.boundFetch);
  }

  stop() {
    window.removeEventListener("focus", this.boundFetch); // aynı referans
  }
}

// React'ta — useEffect cleanup
useEffect(() => {
  const handler = () => refetch();
  window.addEventListener("focus", handler);
  return () => window.removeEventListener("focus", handler); // cleanup
}, []);
```

### 3. Temizlenmeyen Subscription'lar

```typescript
// YANLIS — Zustand/RxJS subscription temizlenmez
function ProfilePage() {
  useEffect(() => {
    const unsub = userStore.subscribe(state => {
      setName(state.user.name); // component unmount sonrası çalışabilir
    });
    // return yok — memory leak
  }, []);
}

// DOGRU
useEffect(() => {
  const unsub = userStore.subscribe(state => setName(state.user.name));
  return unsub; // cleanup: unsubscribe
}, []);

// RxJS
useEffect(() => {
  const sub = observable$.subscribe(handler);
  return () => sub.unsubscribe();
}, []);
```

### 4. Detached DOM Nodes

```typescript
// YANLIS — DOM'dan kaldırılan node'a referans tutulur
let detachedTree: HTMLElement | null = null;

function createHeavyList() {
  detachedTree = document.createElement("ul");
  for (let i = 0; i < 10_000; i++) {
    detachedTree.appendChild(document.createElement("li"));
  }
  document.body.appendChild(detachedTree);
}

function cleanup() {
  document.body.removeChild(detachedTree!);
  // detachedTree hâlâ referans tutuyor → 10K node GC edilemez
}

// DOGRU
function cleanup() {
  document.body.removeChild(detachedTree!);
  detachedTree = null; // referansı bırak
}
```

### 5. Module-Level State'te Büyük Objeler

```typescript
// YANLIS — module singleton olarak yaşar, GC edilmez
const cache = new Map<string, LargeObject>(); // sınırsız büyüyebilir

export function storeResult(key: string, value: LargeObject) {
  cache.set(key, value); // max size yok
}

// DOGRU — LRU eviction ile sınırla
import { LRUCache } from "lru-cache";

const cache = new LRUCache<string, LargeObject>({
  max: 500,         // en fazla 500 entry
  maxSize: 50_000,  // byte cinsinden max
  sizeCalculation: (v) => JSON.stringify(v).length,
  ttl: 1000 * 60 * 5, // 5 dakika
});
```

### 6. Temizlenmeyen Timer'lar

```typescript
// YANLIS — setInterval never cleared
class LiveUpdater {
  start() {
    setInterval(() => this.update(), 1000);
    // component destroy → interval devam eder → this tutulur
  }
}

// DOGRU
class LiveUpdater {
  private intervalId: ReturnType<typeof setInterval> | null = null;

  start() {
    this.intervalId = setInterval(() => this.update(), 1000);
  }

  stop() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
```

---

## Cleanup Patterns

```typescript
// WeakMap — owner olmayan referanslar için
// WeakMap key'i GC edilince value da otomatik temizlenir
const metadata = new WeakMap<object, Metadata>();

function attachMetadata(obj: object, data: Metadata): void {
  metadata.set(obj, data); // obj GC edilirse metadata da gider
}

// WeakRef — soft reference
let cache: WeakRef<ExpensiveObject> | null = null;

function getExpensive(): ExpensiveObject {
  const cached = cache?.deref();
  if (cached) return cached;

  const obj = new ExpensiveObject();
  cache = new WeakRef(obj);
  return obj; // referans düşerse GC edebilir
}

// FinalizationRegistry — cleanup callback (best-effort, GC sırası garantisiz)
const registry = new FinalizationRegistry((key: string) => {
  externalResource.release(key); // nesne GC edilince
});
registry.register(myObject, "resource-key");
```

---

## GC Teorisi

```
V8 Generational GC:
┌─────────────────────────────────────────────┐
│  Young Generation (nursery) — küçük, hızlı  │
│  ├─ Minor GC: ~1ms, sık (her birkaç MB)      │
│  └─ Survivor'lar → Old Generation'a geçer   │
├─────────────────────────────────────────────┤
│  Old Generation — büyük, yavaş              │
│  └─ Major GC: ~10-100ms, seyrek             │
└─────────────────────────────────────────────┘

Mark-and-Sweep:
1. Root'lardan (global, stack) başla
2. Erişilebilir tüm nesneleri işaretle
3. İşaretlenmemiş nesneleri temizle
→ Circular reference sorun değil (reference counting'in aksine)

Reference Counting (Python):
- Her nesnenin ref count'u var
- 0 olunca anında GC edilir
- Circular reference sorun (weakref ile çöz)
```

---

## Memory Profiling

### Chrome DevTools Heap Snapshot

```bash
# 1. DevTools → Memory → Take Heap Snapshot
# 2. Aksiyon yap (route değiştir, component mount/unmount)
# 3. İkinci snapshot al
# 4. Comparison view → "Objects created between Snapshot 1 and 2"
# 5. Retained size yüksek olan nesneleri incele

# Detached DOM arama:
# Heap snapshot → filter: "Detached"
```

### Node.js Profiling

```bash
# --inspect flag ile Node.js başlat
node --inspect server.js

# Chrome DevTools: chrome://inspect → Remote Target → inspect
# Memory tab → Heap snapshot

# clinic.js ile memory leak tespit
npm install -g clinic
clinic heapdump -- node server.js
# Sonra: clinic heapdump --open
```

### Memory Leak Detection in Tests

```typescript
// Jest + heapdump ile test isolation kontrolü
import { getHeapStatistics } from "v8";

describe("Memory leak detection", () => {
  it("should not leak memory after 100 iterations", async () => {
    // Warm up — GC stabilize et
    for (let i = 0; i < 10; i++) {
      await createAndDestroyComponent();
    }

    const before = getHeapStatistics().used_heap_size;

    for (let i = 0; i < 100; i++) {
      await createAndDestroyComponent();
    }

    // Force GC (test ortamında --expose-gc gerekir)
    if (global.gc) global.gc();

    const after = getHeapStatistics().used_heap_size;
    const leaked = after - before;

    // 10MB üzeri leak → fail
    expect(leaked).toBeLessThan(10 * 1024 * 1024);
  });
});
```

---

## OOM Handling

```typescript
// Node.js process memory limiti ayarla
// node --max-old-space-size=4096 server.js (4GB)

// Memory basıncı altında graceful degradation
import { getHeapStatistics } from "v8";

function isMemoryPressure(): boolean {
  const stats = getHeapStatistics();
  const usageRatio = stats.used_heap_size / stats.heap_size_limit;
  return usageRatio > 0.85; // %85 üzeri → basınç var
}

// Request handler'da kontrol
app.use((req, res, next) => {
  if (isMemoryPressure()) {
    // Cache'i temizle, non-critical işleri ertele
    lruCache.clear();
    res.setHeader("Retry-After", "5");
    return res.status(503).json({ error: "Service temporarily overloaded" });
  }
  next();
});

// process.on ile OOM öncesi uyarı
process.on("uncaughtException", (err) => {
  if (err.message.includes("heap out of memory")) {
    logger.fatal("OOM detected, graceful shutdown");
    process.exit(1);
  }
});
```

---

## Claude Kurallari

1. **Her `addEventListener` için bir `removeEventListener` zorunludur.** Bound referans kaydedilmeli, cleanup'ta aynı referans kullanılmalı.

2. **React `useEffect` cleanup return'ü zorunludur.** Subscription, interval, fetch, event listener içeren her `useEffect`'in `return () => cleanup()` satırı olmalı.

3. **Module-level cache için LRU + max size zorunludur.** Sınırsız büyüyebilecek module-level `Map` yasak — `lru-cache` ile max item veya size sınırı koy.

4. **`setInterval` referansı saklanmalı.** `clearInterval` çağrılabilmesi için `intervalId` class field veya ref'te tutulmalı.

5. **WeakMap/WeakRef — ownership olmayan referanslarda kullan.** Nesneye metadata eklerken `Map` değil `WeakMap` kullan — nesne GC edilince metadata da gider.

6. **Memory profiling CI'a dahil edilmeli.** Kritik path'lerde `getHeapStatistics()` ile before/after karşılaştır, N iterasyondan sonra 10MB üzeri artış fail etmeli.
