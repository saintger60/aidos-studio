---
id: index-strategy
title: Database Index Strategy
triggers: [index, indexing, explain analyze, query plan, slow query, btree, gin, composite index, performance, postgres index]
domains: [database, performance]
taskTypes: [performance-tuning, bugfix]
weight: 8
---

# Database Index Strategy + EXPLAIN ANALYZE

## Index Tipleri (PostgreSQL)

### B-tree (Default)

Sıralı veriler, range query, equality için. Varsayılan index tipi.

```sql
-- Equality ve range query için (default B-tree)
CREATE INDEX idx_orders_created_at ON orders (created_at);
CREATE INDEX idx_users_email ON users (email);

-- Range sorgusu B-tree ile hızlı
SELECT * FROM orders
WHERE created_at BETWEEN '2026-01-01' AND '2026-03-31';
-- → Index Scan (hızlı)
```

### Hash

Yalnızca equality sorguları için — B-tree'den daha hızlı equality.

```sql
-- Sadece = operatörü için kullanılacaksa
CREATE INDEX idx_sessions_token ON sessions USING HASH (token);

-- Hash index şunları DESTEKLEMEZ:
-- Range: token > 'abc'
-- LIKE: token LIKE 'abc%'
-- IS NULL
```

### GIN (Generalized Inverted Index)

Array, JSONB, full-text search için.

```sql
-- JSONB sorguları için
CREATE INDEX idx_products_attrs ON products USING GIN (attributes);
SELECT * FROM products WHERE attributes @> '{"color": "red"}';

-- Array içerik sorgusu
CREATE INDEX idx_tags ON articles USING GIN (tags);
SELECT * FROM articles WHERE tags @> ARRAY['typescript'];

-- Full-text search
CREATE INDEX idx_content_fts ON articles USING GIN (to_tsvector('english', content));
SELECT * FROM articles WHERE to_tsvector('english', content) @@ to_tsquery('postgresql');
```

### GiST (Generalized Search Tree)

Geometric, range type, full-text alternatifi.

```sql
-- Range type sorguları
CREATE INDEX idx_reservations ON reservations USING GIST (period);
SELECT * FROM reservations WHERE period && '[2026-01-01, 2026-01-07]'::daterange;

-- PostGIS geometric
CREATE INDEX idx_locations ON places USING GIST (coordinates);
SELECT * FROM places WHERE coordinates <-> ST_Point(-74, 40) < 1000; -- 1km içinde
```

### BRIN (Block Range INdex)

Çok büyük tablolar, time-series, fiziksel olarak sıralı veriler. Küçük boyut.

```sql
-- Milyarlarca satırlı log tablosu için — B-tree çok büyük olur
CREATE INDEX idx_logs_timestamp ON logs USING BRIN (created_at);
-- Log'lar zaten created_at sırasıyla eklenir → BRIN çok verimli
-- Dezavantaj: rastgele erişim B-tree kadar hızlı değil
```

### Partial Index

Bir WHERE koşulunu karşılayan satırlar için index.

```sql
-- Yalnızca active kullanıcılar için index
CREATE INDEX idx_active_users ON users (email) WHERE is_active = true;
-- users tablosunun %5'i active → index %95 küçük

-- Yalnızca pending orders için
CREATE INDEX idx_pending_orders ON orders (created_at) WHERE status = 'pending';
```

### Composite Index

Birden fazla sütun — sütun sırası kritik.

```sql
-- (a, b) composite index şunları karşılar:
-- WHERE a = ?
-- WHERE a = ? AND b = ?
-- ORDER BY a, b
-- Ama şunları KARŞILAMAZ:
-- WHERE b = ? (sadece b — leading column eksik)

-- YANLIS: sık birlikte kullanılan ama yanlış sıralanmış
CREATE INDEX idx_wrong ON orders (status, user_id);
-- WHERE user_id = 123 → index kullanılamaz

-- DOGRU: en selective (az unique değer) önce değil, sorguda en çok kullanılan önce
CREATE INDEX idx_orders_user_status ON orders (user_id, status);
-- WHERE user_id = 123 → kullanılır
-- WHERE user_id = 123 AND status = 'active' → kullanılır
```

### Covering Index (INCLUDE)

Index'in tüm gerekli sütunları içermesi → table fetch'i ortadan kaldırır.

```sql
-- INCLUDE ile covering index — table heap'e hiç gitmez
CREATE INDEX idx_users_email_covering
  ON users (email)
  INCLUDE (id, name, role);

-- Bu sorgu tamamen index'ten karşılanır:
SELECT id, name, role FROM users WHERE email = 'user@example.com';
-- → Index Only Scan (çok hızlı, heap read yok)
```

---

## Ne Zaman Index YAZMA

```sql
-- Küçük tablo (< 10K satır) — sequential scan daha hızlı
-- Write-heavy tablo — her INSERT/UPDATE/DELETE index günceller
-- Düşük cardinality — boolean, status gibi (sadece 2-5 unique değer)

-- Örnek: is_deleted boolean sütunu için index DİKKATLİ OL
-- Tablo: 1M satır, 990K is_deleted = false, 10K is_deleted = true
-- WHERE is_deleted = false → %99 satır — full scan daha hızlı!
-- WHERE is_deleted = true → partial index mantıklı
CREATE INDEX idx_soft_deleted ON records (created_at) WHERE is_deleted = true;
```

---

## EXPLAIN ANALYZE Okuma

```sql
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT u.name, COUNT(o.id) as order_count
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE u.created_at > '2026-01-01'
GROUP BY u.id, u.name;
```

```
-- EXPLAIN çıktısı yorumu:
Hash Join  (cost=245.00..891.50 rows=1000 width=36)
           (actual time=12.345..89.234 rows=987 loops=1)
  -- cost: planner tahmini (startup..total)
  -- actual time: gerçek süre ms
  -- rows: gerçek satır sayısı
  -- loops: kaç kez çalıştırıldı

  Buffers: shared hit=245 read=12
  -- hit: cache'den okundu (hızlı)
  -- read: diskten okundu (yavaş) — yüksekse problem

  -> Seq Scan on users u  (cost=0..450.00 rows=5000)
     Filter: (created_at > '2026-01-01'::date)
     Rows Removed by Filter: 4013
  -- SEQ SCAN BÜYÜK TABLO İÇİN KÖTÜ IŞARET
  -- 5000 satırdan 4013'ü atıldı → index eksik

  -> Hash  (cost=200..200 rows=10000)
     -> Seq Scan on orders o
  -- Index Scan beklerdik — orders.user_id index'i yok?
```

```sql
-- Sorun tespiti sonrası:
CREATE INDEX idx_users_created_at ON users (created_at);
CREATE INDEX idx_orders_user_id ON orders (user_id);

-- Tekrar çalıştır → Index Scan görünmeli
-- "Index Scan using idx_users_created_at on users"
```

### Önemli Node Tipleri

```
Seq Scan          → tüm tablo okunuyor (büyük tabloda kötü)
Index Scan        → index + heap fetch (iyi)
Index Only Scan   → sadece index, heap fetch yok (en iyi)
Bitmap Index Scan → multiple index combination (orta)
Hash Join         → büyük tablo join (genellikle iyi)
Nested Loop       → küçük inner table join (küçük n'de iyi)
Merge Join        → sıralı join (sorted data)
Sort              → in-memory sort (memory grant önemli)
```

---

## Connection Pool Boyutu

```
Formül: pool_size = core_count * 2 + effective_spindle_count

SSD disk için spindle_count = 1
HDD için spindle_count = disk sayısı

Örnek: 4 core + SSD → pool = 4 * 2 + 1 = 9
Örnek: 8 core + 2 HDD → pool = 8 * 2 + 2 = 18

Dikkat: Bu max bağlantı başına UYGULAMA örneği
3 pod × 9 = 27 → PostgreSQL max_connections > 27

PgBouncer ile connection multiplexing:
- Uygulama → PgBouncer (1000 bağlantı)
- PgBouncer → PostgreSQL (20 bağlantı)
```

---

## Slow Query Log

```sql
-- postgresql.conf
log_min_duration_statement = 200  -- 200ms üzeri sorgular log'a yaz
log_statement = 'none'            -- tüm sorguları değil, sadece yavaşları

-- pg_stat_statements ile aggregate analiz
SELECT
  query,
  calls,
  total_exec_time / calls AS avg_ms,
  rows / calls AS avg_rows,
  stddev_exec_time AS stddev_ms
FROM pg_stat_statements
WHERE calls > 100
ORDER BY avg_ms DESC
LIMIT 20;
```

---

## Index Bakımı

```sql
-- Bloated index kontrolü
SELECT
  schemaname,
  tablename,
  indexname,
  pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes
ORDER BY pg_relation_size(indexrelid) DESC;

-- Kullanılmayan index'leri tespit et
SELECT indexrelid::regclass AS index, idx_scan AS scans
FROM pg_stat_user_indexes
WHERE idx_scan = 0
  AND schemaname NOT IN ('pg_catalog')
ORDER BY pg_relation_size(indexrelid) DESC;

-- Kullanılmayan index'leri DROP et — write overhead'ı azalt
DROP INDEX CONCURRENTLY idx_unused; -- CONCURRENTLY ile kilitsiz

-- Index rebuild (bloat sonrası)
REINDEX INDEX CONCURRENTLY idx_orders_created_at;
```

---

## Claude Kurallari

1. **Her foreign key için index zorunludur.** `user_id`, `order_id` gibi FK sütunlarında index yoksa JOIN'ler Seq Scan yapar — migration'da FK + index birlikte ekle.

2. **`EXPLAIN (ANALYZE, BUFFERS)` ile query plan doğrula.** Yeni sorgu yazmadan önce plan'ı görmelisin — "Seq Scan on large table" olan her sorgu için index ekle.

3. **Composite index sütun sırasını sorgudaki kullanıma göre belirle.** Leading column `WHERE` clause'da kullanılan sütun olmalı — yoksa index kullanılamaz.

4. **Düşük cardinality boolean sütunlara index ekleme.** `is_active`, `is_deleted` için partial index yaz: `WHERE is_active = false`.

5. **Covering index (INCLUDE) ile Index Only Scan hedefle.** Sık çalışan sorgularda tüm SELECT edilen sütunları `INCLUDE`'a ekle — heap fetch ortadan kalkar.

6. **Unused index'leri aylık review et.** `pg_stat_user_indexes.idx_scan = 0` olan index'leri DROP et — gereksiz write overhead'ı kaldır.

7. **`DROP INDEX CONCURRENTLY` kullan.** Production'da index silmek için `CONCURRENTLY` — tablo kilitlenmez.
