---
id: async-patterns
title: Async JavaScript Patterns
triggers: [async, await, promise, concurrent, parallel, async patterns, promise.all, race condition]
domains: [engineering, backend]
taskTypes: [feature, refactor]
weight: 7
---

# Async JavaScript Patterns

## Event Loop Temelleri

JavaScript single-threaded'dir. Asenkron işlemler event loop üzerinden yönetilir.

```
Call Stack → Microtask Queue → Macrotask Queue
             (Promise.then)   (setTimeout, setInterval, I/O)
```

**Öncelik sırası:** Call stack boşaldığında önce microtask queue tamamen temizlenir,
sonra bir macrotask çalıştırılır, sonra tekrar microtask queue boşaltılır.

```typescript
// Yürütme sırası
console.log("1"); // sync

setTimeout(() => console.log("4"), 0); // macrotask

Promise.resolve()
  .then(() => console.log("2")) // microtask
  .then(() => console.log("3")); // microtask

// Çıktı: 1, 2, 3, 4
```

---

## Promise Combinators

### Promise.all — Fail Fast

```typescript
// Tüm promise'ler başarılı olmalı, biri fail ederse hepsi fail eder
// Ne zaman kullan: birbirinden bağımsız, hepsi başarılı olmalı

// YANLIS — sequential await (toplam süre = p1 + p2 + p3)
const user = await fetchUser(id);
const orders = await fetchOrders(id);
const reviews = await fetchReviews(id);

// DOGRU — concurrent (toplam süre = max(p1, p2, p3))
const [user, orders, reviews] = await Promise.all([
  fetchUser(id),
  fetchOrders(id),
  fetchReviews(id),
]);
```

### Promise.allSettled — Tüm Sonuçlar

```typescript
// Bazıları fail etse de tüm sonuçları topla
// Ne zaman kullan: optional veriler, partial failure kabul edilebilir

const results = await Promise.allSettled([
  fetchPrimaryData(),
  fetchOptionalMetrics(),
  fetchRecommendations(),
]);

results.forEach(result => {
  if (result.status === "fulfilled") {
    process(result.value);
  } else {
    logger.warn("Optional fetch failed", result.reason);
  }
});
```

### Promise.race — İlk Biten

```typescript
// İlk resolve/reject eden promise sonucu döner
// Ne zaman kullan: timeout implementasyonu

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
  );
  return Promise.race([promise, timeout]);
}

const data = await withTimeout(fetchData(), 5000);
```

### Promise.any — İlk Başarılı

```typescript
// İlk fulfilled olan promise döner, hepsi reject ederse AggregateError
// Ne zaman kullan: fallback/redundancy, en hızlı yanıt ver

const data = await Promise.any([
  fetchFromPrimaryRegion(),
  fetchFromSecondaryRegion(),
  fetchFromTertiaryRegion(),
]); // hangisi önce yanıt verirse onu kullan
```

---

## Cancellation ile AbortController

```typescript
// YANLIS — cancel edilemeyen fetch
async function loadUserData(userId: string) {
  const data = await fetch(`/api/users/${userId}`);
  return data.json();
}
// Component unmount olduğunda fetch hâlâ devam eder → memory leak / state update

// DOGRU — AbortController ile cancellable fetch
function createUserDataLoader(userId: string) {
  const controller = new AbortController();

  const promise = fetch(`/api/users/${userId}`, {
    signal: controller.signal,
  }).then(r => r.json());

  return {
    promise,
    cancel: () => controller.abort(),
  };
}

// React hook örneği
function useUserData(userId: string) {
  const [data, setData] = useState<User | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/users/${userId}`, { signal: controller.signal })
      .then(r => r.json())
      .then(setData)
      .catch(err => {
        if (err.name !== "AbortError") throw err; // cancel'ı ignore et
      });

    return () => controller.abort(); // cleanup — cancel on unmount
  }, [userId]);

  return data;
}
```

---

## Async Iterators

```typescript
// Büyük veri stream'lerini memory'e yüklemeden işle

// YANLIS — tüm veriyi memory'e yükle
async function processAll(): Promise<void> {
  const allItems = await fetchAllItems(); // 100K satır memory'de
  allItems.forEach(process);
}

// DOGRU — async iterator ile streaming
async function* paginatedFetch(url: string): AsyncGenerator<Item[]> {
  let cursor: string | null = null;
  do {
    const response: PageResponse = await fetch(
      `${url}?cursor=${cursor ?? ""}`
    ).then(r => r.json());
    yield response.items;
    cursor = response.nextCursor;
  } while (cursor);
}

async function processAll(): Promise<void> {
  for await (const page of paginatedFetch("/api/items")) {
    page.forEach(process); // sayfa sayfa işle, önceki sayfa GC edilebilir
  }
}
```

---

## Event Loop Blocking — Kaçınılacaklar

```typescript
// YANLIS — büyük JSON parse ana thread'i bloklayabilir
app.post("/upload", async (req, res) => {
  const data = JSON.parse(req.body); // 10MB JSON → ~50ms block
  await saveToDb(data);
  res.json({ ok: true });
});

// DOGRU — Worker thread veya streaming parser
import { Worker } from "worker_threads";

// Alternatif: küçük parçalara böl
async function parseInChunks(rawData: string): Promise<Data> {
  // setImmediate ile event loop'a nefes ver
  return new Promise(resolve => {
    setImmediate(() => resolve(JSON.parse(rawData)));
  });
}

// YANLIS — synchronous heavy computation
function fibonacci(n: number): number {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2); // n=45 → ~8 saniye block
}

// DOGRU — iterative veya worker thread
function fibonacci(n: number): number {
  let [a, b] = [0, 1];
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
}
```

---

## async/await vs Promise.then

```typescript
// async/await — okunabilirlik için tercih et
async function getUserWithOrders(userId: string): Promise<UserWithOrders> {
  try {
    const user = await fetchUser(userId);
    const orders = await fetchOrders(userId); // HATA: sequential, paralel olmalı
    return { ...user, orders };
  } catch (error) {
    throw new AppError("Failed to load user data", { cause: error });
  }
}

// Promise chaining — pipeline/compose pattern için uygun
const result = await fetchUser(userId)
  .then(user => fetchOrders(user.id).then(orders => ({ ...user, orders })))
  .catch(handleError);

// En iyi pratik: async/await + Promise.all kombinasyonu
async function getUserWithOrders(userId: string): Promise<UserWithOrders> {
  const [user, orders] = await Promise.all([
    fetchUser(userId),
    fetchOrders(userId),
  ]);
  return { ...user, orders };
}
```

---

## Top-Level Await

```typescript
// ESM modüllerde top-level await kullanılabilir
// CJS'de kullanılamaz

// config.ts (ESM)
export const config = await loadConfig(); // module load sırasında çalışır

// DIKKAT: top-level await tüm import eden modülleri bekletir
// Circular dependency varsa deadlock riski var
// Sadece gerçekten gerekli olduğunda kullan (app bootstrap, config load)
```

---

## Concurrent vs Sequential Awaits

```typescript
// YANLIS — sequential await (bağımsız işlemler için)
async function loadDashboard(userId: string) {
  const profile = await getProfile(userId);    // 100ms
  const stats = await getStats(userId);        // 150ms
  const notifications = await getNotifications(userId); // 80ms
  // Toplam: 330ms
  return { profile, stats, notifications };
}

// DOGRU — concurrent (toplam: ~150ms)
async function loadDashboard(userId: string) {
  const [profile, stats, notifications] = await Promise.all([
    getProfile(userId),
    getStats(userId),
    getNotifications(userId),
  ]);
  return { profile, stats, notifications };
}

// DIKKAT: concurrent await'de error handling
// Promise.all'da bir tanesi fail ederse hepsi fail eder
// Partial failure OK ise Promise.allSettled kullan
```

---

## Claude Kurallari

1. **Bağımsız async işlemler için `await` art arda kullanılamaz.** Birden fazla bağımsız promise varsa `Promise.all` veya `Promise.allSettled` ile concurrent çalıştır.

2. **`fetch` çağrıları için `AbortController` zorunludur.** React hook'larda cleanup fonksiyonu `controller.abort()` çağırmalı — cancel edilemeyen fetch yasaktır.

3. **Event loop'u bloklar büyüklükte sync işlem yasaktır.** 1ms üzeri sürebilecek CPU-bound işlem Worker thread'e taşınmalı veya iterative/incremental yapılmalı.

4. **`Promise.race` ile timeout pattern'i uygula.** External API call'ları `withTimeout()` wrapper'ı ile sarılmalı — süresiz beklemek yasak.

5. **Async iterator kullan, tüm veriyi memory'e alma.** 1000+ kayıt dönen veritabanı sorgusu `AsyncGenerator` ile paginated stream olarak işlenmeli.

6. **Microtask/macrotask sırasını test'te doğrula.** `await Promise.resolve()` ile microtask flush, `await new Promise(r => setTimeout(r))` ile macrotask flush yap — test sırası deterministik olmalı.

7. **`Promise.any` ile fallback chain yaz.** Birden fazla data source varsa (primary/secondary/cache) `Promise.any` ile en hızlı yanıt al.
