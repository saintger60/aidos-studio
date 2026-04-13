---
id: database-theory-protocol
title: Database Theory Protocol
triggers: [normalization, isolation levels, cap theorem, acid, base, database theory, consistency]
domains: [database, engineering]
taskTypes: [discovery, refactor]
weight: 7
---

# Database Theory Protocol — Normalizasyon, Isolation, CAP

> Veritabani tasarimi kararlarinin teorik temeli. Her schema PR'inda kontrol edilmeli.

---

## Normalizasyon

### 1NF — First Normal Form
Her sutun atomik (bolunmez) degere sahip olmali. Tekrarlayan grup yok.

```sql
-- WRONG: tags sutunu atomik degil
CREATE TABLE articles (
  id UUID PRIMARY KEY,
  title TEXT,
  tags TEXT  -- "tech,news,ai" — parse edilmesi gerekiyor
);

-- RIGHT: Ayri tablo ile iliski
CREATE TABLE articles (id UUID PRIMARY KEY, title TEXT);
CREATE TABLE article_tags (
  article_id UUID REFERENCES articles(id),
  tag TEXT,
  PRIMARY KEY (article_id, tag)
);
```

### 2NF — Second Normal Form
1NF + Tum non-key attributelar tamamen primary key'e bagimli olmali (partial dependency yok).

```sql
-- WRONG: order_items tablosunda product_name, product_id'ye bagimli (partial dep.)
CREATE TABLE order_items (
  order_id UUID,
  product_id UUID,
  product_name TEXT,  -- product_id'ye bagimli, order_id'ye degil
  quantity INT,
  PRIMARY KEY (order_id, product_id)
);

-- RIGHT: product_name products tablosunda olmali
CREATE TABLE order_items (
  order_id UUID REFERENCES orders(id),
  product_id UUID REFERENCES products(id),
  quantity INT,
  unit_price NUMERIC(10,2),  -- Siparis anindaki fiyat snapshot'i — OK
  PRIMARY KEY (order_id, product_id)
);
```

### 3NF — Third Normal Form
2NF + Transitive dependency yok (non-key attribute, baska non-key attribute'a bagimli olmamali).

```sql
-- WRONG: zip_code -> city -> state zinciri (transitive dep.)
CREATE TABLE employees (
  id UUID PRIMARY KEY,
  name TEXT,
  zip_code TEXT,
  city TEXT,    -- zip_code'a bagimli, dogrudan id'ye degil
  state TEXT    -- city'e bagimli
);

-- RIGHT: Adres ayri tabloda
CREATE TABLE zip_codes (zip TEXT PRIMARY KEY, city TEXT, state TEXT);
CREATE TABLE employees (
  id UUID PRIMARY KEY,
  name TEXT,
  zip_code TEXT REFERENCES zip_codes(zip)
);
```

### BCNF — Boyce-Codd Normal Form
Her determinant bir super key olmali. 3NF'ten daha siki.

```sql
-- BCNF ihlali ornegi nadir ama kritik durumlarda onemli
-- Genellikle 3NF yeterlidir
```

---

## Ne Zaman Denormalize Edilmeli?

| Durum | Cozum |
|-------|-------|
| Read-heavy analytics | Materialized view veya denormalized aggregate table |
| Reporting / BI | Data warehouse schema (star schema) |
| High-frequency read, low write | Denormalized summary table + trigger ile sync |
| Full-text search | Arama icin ayri column/index, normalizasyonu boz |

```sql
-- Raporlama icin denormalize ornek
CREATE MATERIALIZED VIEW monthly_revenue AS
  SELECT
    DATE_TRUNC('month', created_at) AS month,
    SUM(amount) AS total,
    COUNT(*) AS order_count
  FROM orders
  WHERE status = 'completed'
  GROUP BY 1;

REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_revenue;
```

---

## Transaction Isolation Levels

### READ UNCOMMITTED
Dirty read mumkun. Pratik kullanim: neredeyse hicbir zaman.

```sql
SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;
-- Diger transaction commit etmeden yazdigini okuyabilirsin
-- Risk: o transaction rollback ederse yanlis veri okudun
```

### READ COMMITTED (Default — PostgreSQL)
Dirty read yok. Non-repeatable read mumkun.

```sql
-- Ayni transaction icerisinde ayni satiri iki kez okursan farkli deger gorebilirsin
-- Kullanim: Genel CRUD operasyonlar, web uygulamalarinin buyuk cogu
```

### REPEATABLE READ
Non-repeatable read yok. Phantom read hala mumkun.

```sql
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
-- Ayni satiri iki kez okursan ayni degeri gorursun
-- Ama yeni satirlar (phantom) gorunebilir
-- Kullanim: Rapor uretimi, batch islem, sayimlar
```

### SERIALIZABLE
En guclu. Phantom read dahil hicbir anomali yok.

```sql
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
-- Tum transactionlar sanki sirayla calistiymus gibi davranir
-- Maliyet: En dusuk throughput, en yuksek contention
-- Kullanim: Finansal transfer, stok azaltma, kritik sayac guncelleme
```

### Hangi Isolation Nerede?

| Kullanim | Isolation Level | Neden |
|----------|----------------|-------|
| Finansal transfer | SERIALIZABLE | Lost update / phantom riski kabul edilemez |
| Stok guncelleme | REPEATABLE READ veya SERIALIZABLE | Oversell riski |
| Kullanici profil okuma | READ COMMITTED | Yeterli, dusuk maliyet |
| Analytics sorgusu | READ UNCOMMITTED | Hiz oncelikli, biraz stale OK |
| Batch rapor | REPEATABLE READ | Consistent snapshot gerekli |

---

## ACID vs BASE

### ACID (Relational Databases)
- **A**tomicity — Islem ya tamamen gerceklesir ya hic
- **C**onsistency — Her islem DB'yi gecerli bir durumdan gecerli bir duruma getirir
- **I**solation — Eszamanli islemler birbirini etkilemez
- **D**urability — Commit edilen veri kalicidir

### BASE (NoSQL, Distributed)
- **B**asically **A**vailable — Sistem hep cevap verir (stale olabilir)
- **S**oft state — Sistem zamani ilerledikce tutarliga ulasilir
- **E**ventually consistent — Zaman icinde tutarli olunur

```
# Ornek: E-commerce
Orders, Payments, Inventory → ACID (PostgreSQL) — tutarlilik kritik
Product catalogue, Search index → BASE (Elasticsearch) — stale OK
User sessions, Cache → BASE (Redis) — eventual consistency kabul
```

---

## CAP Teoremi

Distributed sistemde ayni anda 3'unu birden elde edemezsin:

- **C**onsistency — Her okuma en son yazilan degeri dondurur
- **A**vailability — Her istek cevap alir (hata olmayabilir)
- **P**artition tolerance — Network bolunmesi durumunda sistem calisir

### Partition her zaman olur — CP veya AP secimi yapmak zorundasin

| Sistem | Secim | Gercek Durum |
|--------|-------|-------------|
| PostgreSQL (single node) | CA | Partition yoksa ACID, partition varsa hata verir |
| MongoDB (replica set) | CP | Partition'da availability feda edilir |
| DynamoDB | AP | Eventually consistent, her zaman cevap verir |
| Cassandra | AP | Write her zaman kabul, eventually consistent |
| ZooKeeper | CP | Leader secimi, partition'da availability kaybedilir |

---

## Sharding Stratejileri

```python
# Range sharding — siralama avantaji, hotspot riski
# user_id 1-1M → Shard 1, 1M-2M → Shard 2
# Sorun: Yeni kayitlar hep son shard'a gider

# Hash sharding — esit dagilim, range query imkansiz
shard_id = hash(user_id) % shard_count
# Avantaj: Esit yukleme
# Sorun: Range query cross-shard olur

# Directory sharding — esnek, lookup servisi gerekli
lookup_service = {"user_id_range": "shard_3"}
# Avantaj: Her shard farkli boyutta olabilir
# Sorun: Lookup servisi SPOF
```

---

## Yaygin Pitfall'lar

**Phantom Read:**
```sql
-- Transaction 1: Stok sayimi yapiyorsun
SELECT COUNT(*) FROM inventory WHERE product_id = 42; -- 5 sonucu

-- Transaction 2 (ayni anda): Yeni stok girildi
INSERT INTO inventory VALUES (42, 'new_batch');

-- Transaction 1: Tekrar sayim (REPEATABLE READ'de bile phantom)
SELECT COUNT(*) FROM inventory WHERE product_id = 42; -- 6 gorursun!
-- SERIALIZABLE bu durumu engeller
```

**Lost Update:**
```sql
-- Transaction 1: SELECT balance = 100
-- Transaction 2: SELECT balance = 100
-- Transaction 1: UPDATE SET balance = 90 (10 harcandi)
-- Transaction 2: UPDATE SET balance = 80 (20 harcandi) — 10'luk guncelleme kayboldu!
-- Cozum: SELECT FOR UPDATE veya optimistic locking
```

---

## Claude Kurallari

1. Yeni schema PR'larinda normalizasyon (en az 3NF) kontrol edilmeli, partial/transitive dependency gorulurse duzeltme istenmeli.
2. Finansal islem icin SERIALIZABLE disinda isolation level kabul edilmemeli.
3. CAP secimi mimari belgede aciklanmis olmali — "neden NoSQL" sorusu cevaplanmali.
4. Sharding kararinda hash vs range trade-off analiz edilmeli.
5. `SELECT *` production sorgularda bloklanmali — sadece gerekli kolonlar.
6. Phantom read riski olan sayim/batch islerde REPEATABLE READ minimum zorunlu.
7. Denormalizasyon kararlari yorum/commit mesajinda gerekce icermeli ("okuma performansi icin").
