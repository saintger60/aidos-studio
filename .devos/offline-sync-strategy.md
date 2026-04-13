---
id: offline-sync-strategy
title: Offline Sync Strategy
triggers: [offline sync, conflict resolution, sync queue, crdt, outbox, replication, offline first]
domains: [infrastructure, backend]
taskTypes: [feature, infra-setup]
weight: 5
---

# Offline Sync Strategy — Queue Design + Conflict Resolution

> Offline-first uygulama: Kullanici baglanti olmadan calisir, baglaninca sync eder. Her adim idempotent olmali.

---

## Queue Tasarimi

### FIFO vs Priority Queue

```typescript
// FIFO — Sira onemli, olculabilirlik kolay
interface FIFOQueue<T> {
  enqueue(item: T): Promise<void>;
  dequeue(): Promise<T | null>;
  peek(): Promise<T | null>;
}

// Priority Queue — Kritik islemler one geciyor
interface PriorityQueue<T> {
  enqueue(item: T, priority: number): Promise<void>;
  dequeueHighest(): Promise<T | null>;
}

// Offline queue item yapisi
interface OfflineQueueItem {
  id: string;               // UUID — idempotency key
  type: 'create' | 'update' | 'delete';
  entity: string;           // 'order', 'message', 'form'
  payload: unknown;
  createdAt: number;        // Timestamp — conflict resolution icin
  retryCount: number;
  maxRetries: number;
  priority: number;         // 0=low, 10=critical
}
```

### Kalici Queue (SQLite / IndexedDB)

```typescript
// React Native / mobil icin SQLite queue
class SQLiteOfflineQueue {
  async enqueue(item: Omit<OfflineQueueItem, 'id'>): Promise<string> {
    const id = crypto.randomUUID();
    await db.executeSql(
      `INSERT INTO offline_queue (id, type, entity, payload, created_at, retry_count, priority)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [id, item.type, item.entity, JSON.stringify(item.payload), Date.now(), item.priority],
    );
    return id;
  }

  async dequeueNext(): Promise<OfflineQueueItem | null> {
    const rows = await db.executeSql(
      `SELECT * FROM offline_queue ORDER BY priority DESC, created_at ASC LIMIT 1`,
    );
    return rows[0] ? this.deserialize(rows[0]) : null;
  }

  async ack(id: string): Promise<void> {
    await db.executeSql('DELETE FROM offline_queue WHERE id = ?', [id]);
  }

  async nack(id: string): Promise<void> {
    await db.executeSql(
      `UPDATE offline_queue SET retry_count = retry_count + 1 WHERE id = ?`, [id],
    );
  }
}
```

---

## Sync Stratejileri

### Immediate Sync
```typescript
// Baglaninca hemen sync — kullanici beklemiyor
async function onConnectivityRestored() {
  const queue = await offlineQueue.getAll();
  for (const item of queue) {
    await processWithRetry(item);
  }
}
```

### Batched Sync
```typescript
// Her 30 saniyede bir veya X item biriktikce sync
const BATCH_SIZE = 50;
const BATCH_INTERVAL_MS = 30_000;

async function batchSync() {
  const items = await offlineQueue.getNext(BATCH_SIZE);
  if (items.length === 0) return;
  const result = await api.batchProcess(items);
  await offlineQueue.ackAll(result.processed);
  await offlineQueue.requeueAll(result.failed);
}

setInterval(batchSync, BATCH_INTERVAL_MS);
```

### Scheduled Sync
```typescript
// Gece yarisi veya dusuk trafik saatinde (analytics, heavy sync)
import BackgroundFetch from 'react-native-background-fetch';

BackgroundFetch.configure({
  minimumFetchInterval: 15, // Minimum 15 dakika (iOS kısıtı)
}, async (taskId) => {
  await fullSync();
  BackgroundFetch.finish(taskId);
});
```

---

## Conflict Resolution Stratejileri

### 1. Last-Write-Wins (LWW)

```typescript
// Basit, analytics / counter icin uygundur
// Sorun: Iki kullanici ayni dokumani editledi — biri kaybolur

interface VersionedEntity {
  id: string;
  updatedAt: number; // Unix timestamp
  version: number;
  data: unknown;
}

async function resolveConflict(
  local: VersionedEntity,
  remote: VersionedEntity,
): Promise<VersionedEntity> {
  // Daha yeni olan kazanir
  return local.updatedAt > remote.updatedAt ? local : remote;
}

// Ne zaman kullanilir:
// - Analytics event'ler (sonuncusu yeterli)
// - Counter guncelleme (yaklasik deger OK)
// - Kullanici tercihleri (font boyutu, tema)
```

### 2. CRDT — Conflict-free Replicated Data Type

```typescript
// Otomatik merge — merge conflict olmaz
// LWW'nin ustun hali: Hicbir veri kaybi yok

// Ornek: G-Counter (increment-only counter)
class GCounter {
  private counts: Map<string, number> = new Map();

  increment(nodeId: string): void {
    this.counts.set(nodeId, (this.counts.get(nodeId) ?? 0) + 1);
  }

  value(): number {
    return Array.from(this.counts.values()).reduce((a, b) => a + b, 0);
  }

  merge(other: GCounter): GCounter {
    const merged = new GCounter();
    const allNodes = new Set([...this.counts.keys(), ...other.counts.keys()]);
    for (const node of allNodes) {
      merged.counts.set(node, Math.max(
        this.counts.get(node) ?? 0,
        other.counts.get(node) ?? 0,
      ));
    }
    return merged;
  }
}

// Ne zaman kullanilir:
// - Collaborative text editing (text listeleri)
// - Shared shopping cart (item ekleme/cikarmak)
// - Presence / activity tracking
```

### 3. Operational Transforms (OT)

```typescript
// Google Docs yaklasimi — islemler transform edilir
// Karmasik ama dogru concurrent editing

interface Operation {
  type: 'insert' | 'delete' | 'retain';
  position: number;
  content?: string;
  length?: number;
}

function transform(op1: Operation, op2: Operation): [Operation, Operation] {
  // Op1 ve Op2 ayni baslangic durumundan geliyor
  // Ikisini siraya koymak icin transform et
  if (op1.type === 'insert' && op2.type === 'insert') {
    if (op1.position <= op2.position) {
      return [op1, { ...op2, position: op2.position + (op1.content?.length ?? 0) }];
    }
    return [{ ...op1, position: op1.position + (op2.content?.length ?? 0) }, op2];
  }
  // ... diger kombinasyonlar
  return [op1, op2];
}

// Ne zaman kullanilir:
// - Google Docs benzeri real-time editing
// - Code editor collaboration (VS Code Live Share)
// - Karmasik dokuman editing
```

### 4. Manual Merge UI

```typescript
// Kullaniciya conflict goster, secim yaptir
// Karmasik veri + is sureci kurallari icin

interface ConflictRecord<T> {
  entityId: string;
  localVersion: T;
  remoteVersion: T;
  conflictedAt: Date;
  resolvedBy?: 'local' | 'remote' | 'manual';
}

// Ne zaman kullanilir:
// - Dokuman / form konflikti
// - Karmasik is verileri (proje plani, takvim)
// - Hukuki anlami olan kayitlar
```

---

## Idempotency Keys

```typescript
// Ayni islem iki kez calisirsa ayni sonuc olmali
// Queue'daki item ID = idempotency key

// WRONG: Idempotency key olmadan retry = duplicate order
async function createOrder(data: OrderData) {
  return api.post('/orders', data);
}

// RIGHT: Her islemin unique key'i var
async function createOrder(data: OrderData, idempotencyKey: string) {
  return api.post('/orders', data, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

// Server tarafinda:
async function handleCreateOrder(req: Request) {
  const key = req.headers['idempotency-key'];
  const cached = await redis.get(`idem:${key}`);
  if (cached) return JSON.parse(cached); // Ayni cevabi don

  const order = await orderService.create(req.body);
  await redis.setex(`idem:${key}`, 86400, JSON.stringify(order)); // 24 saat sakla
  return order;
}
```

---

## Backpressure — Queue Overflow

```typescript
const QUEUE_MAX_SIZE = 1000;
const QUEUE_WARN_THRESHOLD = 800;

async function enqueueWithBackpressure(item: OfflineQueueItem): Promise<void> {
  const size = await offlineQueue.size();

  if (size >= QUEUE_MAX_SIZE) {
    // Queue dolu — en dusuk oncelikliyi at veya hata ver
    const lowest = await offlineQueue.getLowPriority();
    if (lowest && lowest.priority < item.priority) {
      await offlineQueue.remove(lowest.id);
    } else {
      throw new QueueFullError('Offline queue capacity exceeded');
    }
  }

  if (size >= QUEUE_WARN_THRESHOLD) {
    logger.warn('Offline queue approaching capacity', { size, max: QUEUE_MAX_SIZE });
  }

  await offlineQueue.enqueue(item);
}
```

---

## Retry Strategy

```typescript
// Exponential backoff with jitter
function calculateDelay(retryCount: number): number {
  const baseDelay = 1000; // 1 saniye
  const maxDelay = 32_000; // 32 saniye
  const exponential = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
  const jitter = Math.random() * 0.3 * exponential; // +/- 30% jitter
  return exponential + jitter;
}

// 0. deneme: ~1s, 1. deneme: ~2s, 2: ~4s, 3: ~8s, 4: ~16s, 5: ~32s
```

---

## Claude Kurallari

1. Offline queue item'larinin UUID idempotency key'i olmasi zorunlu — duplicate detection icin.
2. Retry mekanizmasi olmayan queue kabul edilmez — exponential backoff zorunlu.
3. Conflict resolution stratejisi mimari belgede aciklanmis olmali — varsayilan LWW degil, bilerek secilmis.
4. Queue overflow (backpressure) senaryosu handle edilmemisse potansiyel veri kaybi olarak isaretlenmeli.
5. CRDT veya OT collaborative feature'larda LWW'ye tercih edilmeli — veri kaybi kabul edilemez.
6. Idempotency key sunucu tarafinda da kontrol edilmeli — client-only yeterli degil.
7. SQLite / IndexedDB queue kalici olmali — memory-only queue uygulama kapaninca kaybolur.
