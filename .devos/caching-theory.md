---
id: caching-theory
title: Caching Theory
triggers: [cache, caching, ttl, lru, lfu, cache invalidation, cache strategy, memoize, cdn cache]
domains: [performance, backend]
taskTypes: [performance-tuning, feature]
weight: 8
---

# Caching Theory

## Cache Stratejileri

### Cache-Aside (Lazy Loading)

Uygulama cache'i yönetir. Miss olduğunda DB'den okur, cache'e yazar.

```typescript
// En yaygın pattern — uygulama cache'den haberdardır
async function getUser(id: string): Promise<User> {
  // 1. Cache'e bak
  const cached = await redis.get(`user:${id}`);
  if (cached) return JSON.parse(cached); // cache hit

  // 2. Cache miss — DB'den oku
  const user = await db.users.findById(id);
  if (!user) throw new NotFoundError(`User ${id}`);

  // 3. Cache'e yaz (TTL ile)
  await redis.setex(`user:${id}`, 3600, JSON.stringify(user));
  return user;
}

// Avantaj: sadece kullanılan veri cache'e girer
// Dezavantaj: cold start'ta cache miss fırtınası (stampede)
```

### Write-Through

Her write hem cache'e hem DB'ye gider.

```typescript
async function updateUser(id: string, data: Partial<User>): Promise<User> {
  const updated = await db.users.update(id, data); // önce DB

  // Cache'i hemen güncelle — okuyucular hep fresh veri görür
  await redis.setex(`user:${id}`, 3600, JSON.stringify(updated));

  return updated;
}
// Avantaj: cache hep güncel, read-through ile kombinlenir
// Dezavantaj: yazılan ama hiç okunmayan veri cache'i doldurur
```

### Write-Back (Write-Behind)

Cache'e yaz, DB yazması sonra (async) gerçekleşir.

```typescript
// Yüksek write throughput için (analytics, counter)
// Veri kaybı riski var — kritik veriler için kullanma

class WriteBackCache {
  private dirty = new Map<string, { data: unknown; updatedAt: number }>();

  async write(key: string, data: unknown): Promise<void> {
    await redis.set(key, JSON.stringify(data)); // anında cache
    this.dirty.set(key, { data, updatedAt: Date.now() });
  }

  // Background process — her 5 saniyede dirty key'leri flush et
  async flush(): Promise<void> {
    const entries = [...this.dirty.entries()];
    this.dirty.clear();
    await Promise.all(entries.map(([key, { data }]) => db.set(key, data)));
  }
}
```

### Read-Through

Cache library miss'i otomatik handle eder.

```typescript
// Uygulama sadece cache ile konuşur, miss handling abstracted away
// Örnek: nestjs-cache-manager, stale-while-revalidate

const data = await cacheManager.wrap(
  `user:${id}`,           // key
  () => db.users.findById(id), // miss durumunda çalışır
  { ttl: 3600 }           // TTL
);
```

### Refresh-Ahead (Proactive Warm)

Expire olmadan önce arka planda yenile.

```typescript
async function getWithRefreshAhead<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number,
  refreshThreshold = 0.8 // TTL'nin %80'inde refresh başlat
): Promise<T> {
  const entry = await redis.get(key);
  if (entry) {
    const remaining = await redis.ttl(key);
    const shouldRefresh = remaining < ttl * (1 - refreshThreshold);

    if (shouldRefresh) {
      // Background'da yenile — caller'ı bekleme
      fetcher()
        .then(fresh => redis.setex(key, ttl, JSON.stringify(fresh)))
        .catch(err => logger.error("Refresh-ahead failed", err));
    }

    return JSON.parse(entry);
  }

  const fresh = await fetcher();
  await redis.setex(key, ttl, JSON.stringify(fresh));
  return fresh;
}
```

---

## TTL Stratejileri

```typescript
// Fixed TTL — basit, ama synchronized expiry → stampede riski
await redis.setex(key, 3600, value); // hepsi aynı anda expire

// Jittered TTL — stampede'i dağıt
function jitteredTTL(base: number, jitterPercent = 0.1): number {
  const jitter = base * jitterPercent;
  return base + Math.random() * jitter * 2 - jitter;
}
await redis.setex(key, jitteredTTL(3600), value); // 3240-3960 arası

// Sliding TTL — her erişimde sıfırla (session için)
await redis.expire(key, 1800); // erişim sonrası TTL yenile
```

---

## Cache Stampede / Thundering Herd

Aynı cache key'i aynı anda binlerce istek miss eder → DB çöker.

```typescript
// Mutex ile (Lock during regen)
class StampedeProtectedCache {
  private locks = new Map<string, Promise<unknown>>();

  async get<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    const cached = await redis.get(key);
    if (cached) return JSON.parse(cached);

    // Aynı key için lock var mı?
    if (this.locks.has(key)) {
      await this.locks.get(key); // bekle
      return this.get(key, fetcher); // tekrar dene
    }

    // Lock al
    const fetchPromise = fetcher().then(async data => {
      await redis.setex(key, 3600, JSON.stringify(data));
      this.locks.delete(key);
      return data;
    });

    this.locks.set(key, fetchPromise);
    return fetchPromise as Promise<T>;
  }
}

// Probabilistic Early Expiration (PER) — dağıtık sistemlerde mutex'siz
function shouldEarlyExpire(ttl: number, delta: number, beta = 1): boolean {
  // delta: ortalama regen süresi (saniye)
  // beta: agresiflik (1 = standart)
  return -delta * beta * Math.log(Math.random()) >= ttl;
}
```

---

## Hot Key Problemi

Tek bir cache key'i tüm trafiği bir shard'a yönlendirir.

```typescript
// Örnek: viral post'un like count'u → tek Redis node
// Çözüm: key sharding / local replica

class HotKeyCache {
  private shards = 10;

  private getShardKey(key: string): string {
    const shard = Math.floor(Math.random() * this.shards);
    return `${key}:shard:${shard}`;
  }

  async get(key: string): Promise<string | null> {
    // Random shard'dan oku — load dağıt
    return redis.get(this.getShardKey(key));
  }

  async set(key: string, value: string, ttl: number): Promise<void> {
    // Tüm shard'lara yaz
    await Promise.all(
      Array.from({ length: this.shards }, (_, i) =>
        redis.setex(`${key}:shard:${i}`, ttl, value)
      )
    );
  }
}

// Alternatif: local in-memory L1 cache ile hot key'leri filtrele
```

---

## Cache Invalidation

```typescript
// TTL tabanlı — basit, ama stale data riski
await redis.setex(`post:${id}`, 300, JSON.stringify(post)); // 5 dakika eski olabilir

// Event tabanlı (pub/sub) — güvenilir, biraz karmaşık
eventBus.on("user.updated", async ({ userId }) => {
  await redis.del(`user:${userId}`);
  await redis.del(`user:${userId}:profile`);
  // İlgili tüm key'leri invalidate et
});

// Version tabanlı — en güvenilir
// Cache key'e version ekle, write'ta version artır
async function getUserV2(id: string): Promise<User> {
  const version = await redis.get(`user:${id}:version`) ?? "0";
  const key = `user:${id}:v${version}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
  // ...
}

async function invalidateUser(id: string): Promise<void> {
  await redis.incr(`user:${id}:version`); // version artır, eski key otomatik stale
}
```

---

## Cache Penetration (Negatif Cache)

Var olmayan key'ler için her seferinde DB'ye gidilir → DB flood.

```typescript
// YANLIS — null için cache yok, bot sürekli bombalar
async function getUser(id: string): Promise<User | null> {
  const cached = await redis.get(`user:${id}`);
  if (cached) return JSON.parse(cached);

  const user = await db.users.findById(id); // her istekte DB hit
  if (user) await redis.setex(`user:${id}`, 3600, JSON.stringify(user));
  return user; // null için cache yok
}

// DOGRU — null'ı da cache'le
async function getUser(id: string): Promise<User | null> {
  const cached = await redis.get(`user:${id}`);
  if (cached === "__NULL__") return null; // negatif cache hit
  if (cached) return JSON.parse(cached);

  const user = await db.users.findById(id);

  if (user) {
    await redis.setex(`user:${id}`, 3600, JSON.stringify(user));
  } else {
    await redis.setex(`user:${id}`, 60, "__NULL__"); // kısa TTL ile null cache
  }

  return user;
}

// Gelişmiş: Bloom filter ile DB'yi tamamen koru
// Var olmayan ID'ler Bloom filter'da tutulur, DB'ye ulaşmaz
```

---

## Multi-Level Caching

```typescript
// L1 (in-memory) → L2 (Redis) → L3 (CDN) → DB

class MultiLevelCache<T> {
  private l1 = new Map<string, { value: T; expiresAt: number }>();

  async get(key: string, fetcher: () => Promise<T>): Promise<T> {
    // L1 kontrol (en hızlı — sub-ms)
    const l1Entry = this.l1.get(key);
    if (l1Entry && Date.now() < l1Entry.expiresAt) {
      return l1Entry.value;
    }

    // L2 kontrol (Redis — ~1ms)
    const l2Raw = await redis.get(key);
    if (l2Raw) {
      const value = JSON.parse(l2Raw) as T;
      // L1'e de yaz (30 saniyelik L1 TTL)
      this.l1.set(key, { value, expiresAt: Date.now() + 30_000 });
      return value;
    }

    // L3 / DB — en yavaş
    const value = await fetcher();
    await redis.setex(key, 3600, JSON.stringify(value));
    this.l1.set(key, { value, expiresAt: Date.now() + 30_000 });
    return value;
  }
}
```

---

## Claude Kurallari

1. **Cache key'leri her zaman namespace'li yaz.** `user:${id}` formatı — prefix olmadan key collision riski var. Namespace: `{entity}:{id}:{variant}`.

2. **Jittered TTL kullan, fixed TTL kullanma.** Aynı anda expire olacak N key için stampede riski var — `jitteredTTL(base, 0.1)` ile TTL'yi dağıt.

3. **Negatif caching zorunludur.** `null` veya `not-found` sonuçları kısa TTL ile cache'lenmeli (60s) — cache penetration saldırılarını önler.

4. **Cache invalidation event-driven olmalı.** Write operasyonları sonrasında ilgili key'leri `eventBus.on("entity.updated")` ile invalidate et — manual invalidation unutulur.

5. **Hot key'leri shard'la.** Bir cache key dakikada 1000+ hit alıyorsa shard replica pattern uygula.

6. **Multi-level cache'de L1 boyutunu sınırla.** In-memory L1 cache için max item sayısı veya LRU eviction policy zorunlu — sınırsız L1 memory leak'e yol açar.

7. **Write-back sadece non-critical data için kullanılabilir.** Finansal, kullanıcı kritik veriler write-through olmalı — write-back kayıp riski taşır.
