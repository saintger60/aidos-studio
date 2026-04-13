---
id: concurrency-primitives
title: Concurrency in Practice
triggers: [concurrency, mutex, semaphore, race condition, deadlock, lock, atomic, thread safe]
domains: [engineering, backend]
taskTypes: [bugfix, feature]
weight: 6
---

# Concurrency in Practice

## Race Conditions

Sonuç, işlemlerin zamanlamasına bağlı olduğunda race condition oluşur.

```typescript
// YANLIS — read-modify-write race condition
let balance = await db.getBalance(userId); // Thread A: 100
// Thread B de aynı anda okur: 100
balance += amount;                          // Thread A: 110
// Thread B de: 100 + 50 = 150
await db.setBalance(userId, balance);       // Thread A yazar: 110
// Thread B yazar: 150 (Thread A'nın yazması kayboldu!)

// DOGRU — atomic update
await db.execute(
  "UPDATE accounts SET balance = balance + $1 WHERE id = $2",
  [amount, userId]
);
// DB atomic → race condition yok

// DOGRU — optimistic locking
const account = await db.accounts.findById(userId);
await db.execute(
  "UPDATE accounts SET balance = $1, version = $2 WHERE id = $3 AND version = $4",
  [account.balance + amount, account.version + 1, userId, account.version]
);
// Eğer başka transaction versiyon değiştirdiyse → 0 rows updated → retry
```

### Go ile Race Detector

```go
// go run -race main.go  veya  go test -race ./...
// TSAN (ThreadSanitizer) ile race condition tespit

var counter int

func increment() {
    counter++ // DATA RACE — atomic veya mutex gerekli
}

// Düzeltme:
import "sync/atomic"
var counter int64
func increment() {
    atomic.AddInt64(&counter, 1) // atomic operation
}
```

---

## Deadlocks

### 4 Koşul (Coffman Conditions)

```
1. Mutual Exclusion: kaynak yalnızca bir thread tarafından tutulabilir
2. Hold and Wait: bir kaynağı tutarken başka kaynak bekler
3. No Preemption: kaynak zorla alınamaz, sahibi bırakmalı
4. Circular Wait: A → B → C → A döngüsü
```

```typescript
// YANLIS — deadlock potansiyeli
async function transferMoney(fromId: string, toId: string, amount: number) {
  const lockFrom = await acquireLock(`account:${fromId}`);
  const lockTo = await acquireLock(`account:${toId}`); // A bekler B'yi, B bekler A'yı
  // Deadlock!
}

// DOGRU — consistent lock order (her zaman aynı sırayla al)
async function transferMoney(fromId: string, toId: string, amount: number) {
  // ID'ye göre sırala — döngüsel beklemeyi kır
  const [firstId, secondId] = [fromId, toId].sort();
  const lockFirst = await acquireLock(`account:${firstId}`);
  const lockSecond = await acquireLock(`account:${secondId}`);
  try {
    // transfer işlemi
  } finally {
    lockSecond.release();
    lockFirst.release();
  }
}
```

### Deadlock Prevention — Timeout

```typescript
async function acquireLockWithTimeout(
  key: string,
  timeout = 5000
): Promise<Lock> {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const lock = await tryAcquireLock(key);
    if (lock) return lock;
    await sleep(50 + Math.random() * 50); // jitter — thundering herd önle
  }
  throw new DeadlockError(`Failed to acquire lock for ${key} within ${timeout}ms`);
}
```

---

## Thread Safety

### Immutability — En İyi Savunma

```typescript
// YANLIS — mutable shared state
class UserCache {
  private users: User[] = []; // shared, mutable

  add(user: User): void {
    this.users.push(user); // thread-unsafe
  }
}

// DOGRU — immutable updates
class UserCache {
  private users: ReadonlyArray<User> = [];

  add(user: User): UserCache {
    return new UserCache([...this.users, user]); // yeni instance, orijinal değişmez
  }
}

// Object.freeze ile runtime immutability
const config = Object.freeze({
  endpoint: "https://api.example.com",
  timeout: 5000,
}); // config.endpoint = "x" → silently ignored (strict mode: TypeError)
```

### Rust — Ownership ile Thread Safety

```rust
// Rust'ta compile time thread safety garantisi
use std::sync::{Arc, Mutex};
use std::thread;

let counter = Arc::new(Mutex::new(0)); // Arc: shared ownership, Mutex: safe mutation

let handles: Vec<_> = (0..10).map(|_| {
    let counter = Arc::clone(&counter);
    thread::spawn(move || {
        let mut num = counter.lock().unwrap(); // lock al
        *num += 1;
        // lock scope sonunda otomatik release
    })
}).collect();

for h in handles { h.join().unwrap(); }
println!("Result: {}", *counter.lock().unwrap()); // 10
```

### Mutex / RWLock

```go
// Go — sync.RWMutex
import "sync"

type SafeCache struct {
    mu    sync.RWMutex
    items map[string]string
}

func (c *SafeCache) Get(key string) (string, bool) {
    c.mu.RLock()         // multiple readers OK
    defer c.mu.RUnlock()
    v, ok := c.items[key]
    return v, ok
}

func (c *SafeCache) Set(key, value string) {
    c.mu.Lock()          // exclusive write lock
    defer c.mu.Unlock()
    c.items[key] = value
}
```

---

## Node.js Concurrency

```typescript
// Node.js single-threaded event loop — I/O concurrent, CPU sequential
// Worker Threads ile CPU-bound parallelism

import { Worker, isMainThread, parentPort, workerData } from "worker_threads";

// CPU-heavy işi worker'a delege et
function runInWorker<T>(workerPath: string, data: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerPath, { workerData: data });
    worker.on("message", resolve);
    worker.on("error", reject);
    worker.on("exit", code => {
      if (code !== 0) reject(new Error(`Worker exited with code ${code}`));
    });
  });
}

// Worker dosyası
if (!isMainThread) {
  const { largeArray } = workerData;
  const result = heavyComputation(largeArray); // ana thread bloklamaz
  parentPort?.postMessage(result);
}
```

### Shared ArrayBuffer + Atomics

```typescript
// Worker'lar arası shared memory — lock-free communication için
const sharedBuffer = new SharedArrayBuffer(4 * Int32Array.BYTES_PER_ELEMENT);
const sharedArray = new Int32Array(sharedBuffer);

// Worker'dan atomic increment
Atomics.add(sharedArray, 0, 1); // index 0'ı atomik olarak +1

// Ana thread'de wait (blocking — dikkatli kullan)
Atomics.wait(sharedArray, 0, 0); // index 0, expected: 0 olana kadar bekle

// Notify
Atomics.notify(sharedArray, 0, 1); // 1 waiter'ı uyandır
```

### Cluster Mode

```typescript
import cluster from "cluster";
import os from "os";

if (cluster.isPrimary) {
  const workers = os.cpus().length;
  for (let i = 0; i < workers; i++) {
    cluster.fork(); // her CPU için bir Node.js process
  }
  cluster.on("exit", (worker, code) => {
    if (code !== 0) cluster.fork(); // crash recovery
  });
} else {
  // Her worker bağımsız HTTP sunucusu
  app.listen(3000);
}
```

---

## Database Deadlocks

```sql
-- Deadlock tespiti: PostgreSQL otomatik deadlock'u tespit eder
-- "deadlock detected" hatası → retry yapılmalı

-- LOCK ORDER: her zaman aynı sırada tablo lock'u al
-- YANLIS:
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
-- Başka transaction aynı anda:
-- UPDATE accounts ... WHERE id = 2; (önce)
-- UPDATE accounts ... WHERE id = 1; (sonra)
-- DEADLOCK!

-- DOGRU: consistent order + explicit lock
BEGIN;
SELECT id FROM accounts WHERE id IN (1, 2) ORDER BY id FOR UPDATE;
-- id = 1 önce lock → id = 2 lock → deadlock imkânsız
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;

-- Serialization failure on retry
-- postgresql.conf: lock_timeout = '3s'
```

```typescript
// TypeScript — serialization failure retry
async function retryOnDeadlock<T>(
  fn: () => Promise<T>,
  maxRetries = 3
): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const isDeadlock =
        error instanceof DatabaseError &&
        (error.code === "40P01" || // PostgreSQL deadlock
         error.code === "40001");  // serialization failure

      if (isDeadlock && attempt < maxRetries) {
        const backoff = Math.min(100 * 2 ** attempt, 2000);
        await sleep(backoff + Math.random() * 100);
        continue;
      }
      throw error;
    }
  }
  throw new Error("Max retries exceeded");
}
```

---

## Claude Kurallari

1. **Read-modify-write işlemleri atomik olmalı.** `SELECT + UPDATE` yerine atomic `UPDATE ... SET x = x + 1` kullan — race condition'ı DB seviyesinde önle.

2. **Lock acquisition sırası her yerde aynı olmalı.** Birden fazla kaynak kilitleniyorsa her zaman deterministik sırada (ID ile sort edilerek) kilitle — deadlock kırılır.

3. **Lock timeout zorunludur.** `acquireLock()` çağrıları timeout parametre ile çalışmalı, `DeadlockError` fırlatmalı — sonsuz bekleme yasak.

4. **DB deadlock hatasında retry yapılmalı.** `40P01` ve `40001` hata kodlarına exponential backoff + jitter ile retry, `maxRetries` sonrası hata fırlat.

5. **CPU-bound işlemler Worker Thread'e taşınmalı.** Event loop'u 10ms üzeri bloke eden işlemler `worker_threads` ile offload edilmeli.

6. **Paylaşımlı mutable state sınıfları `RWLock` pattern ile korunmalı.** In-process cache gibi shared state'lere read/write lock ekle.

7. **`-race` flag ile Go testlerini çalıştır.** CI pipeline'ında `go test -race ./...` zorunlu — data race'ler compile time değil runtime'da tespit edilir.
