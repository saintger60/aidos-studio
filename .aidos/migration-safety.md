---
id: migration-safety
title: Zero-Downtime Migration Pattern
triggers: [migration, schema change, alter table, zero downtime, expand contract, backfill, rollback, ddl, postgres migration, migrasyon]
domains: [database, devops]
taskTypes: [migration, infra-setup]
weight: 9
---

# Zero-Downtime Migration Pattern (Expand/Contract)

## Neden Kritik?

Rolling deploy sırasında eski ve yeni kod aynı anda çalışır. Eğer DB şeması
değişirse ve eski kod yeni şemayı anlamazsa (veya tam tersi), production kesintisi
kaçınılmazdır. Expand/Contract pattern bu riski ortadan kaldırır.

---

## 5 Adımlı Expand/Contract

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. EXPAND   → Yeni kolon nullable ekle (eski kod görmezden gelir)│
│ 2. DEPLOY   → Hem eski hem yeni kolona yaz                       │
│ 3. BACKFILL → Eski kayıtları yeni kolona doldur                  │
│ 4. SWITCH   → Sadece yeni kolondan oku                           │
│ 5. CONTRACT → Eski kolonu sil (artık kullanan yok)               │
└─────────────────────────────────────────────────────────────────┘
```

---

## Kolon Yeniden Adlandırma (Örnek)

`users.full_name` → `users.display_name`

```sql
-- ADIM 1: EXPAND — nullable yeni kolon ekle (breaking change yok)
ALTER TABLE users ADD COLUMN display_name TEXT;
-- Migration v1: up sadece bu

-- ADIM 2: DEPLOY CODE — her ikisine yaz
-- (Uygulama kodu: v1 deploy)
```

```typescript
// v1 kod — her iki kolona da yaz
async function updateUser(id: string, name: string) {
  await db.execute(
    `UPDATE users SET full_name = $1, display_name = $1 WHERE id = $2`,
    [name, id]
  );
}

// Okuma: hala eski kolondan oku (güvenli)
async function getUser(id: string) {
  const row = await db.queryOne(
    `SELECT full_name as name FROM users WHERE id = $1`, [id]
  );
  return row;
}
```

```sql
-- ADIM 3: BACKFILL — eski kayıtları doldur (background job, yavaş batch)
UPDATE users
SET display_name = full_name
WHERE display_name IS NULL
  AND full_name IS NOT NULL;
-- Büyük tablolar için batch'le: LIMIT 1000, cron ile tekrarla
```

```typescript
// ADIM 4: SWITCH READS — yeni kolondan oku (v2 deploy)
async function getUser(id: string) {
  const row = await db.queryOne(
    `SELECT display_name as name FROM users WHERE id = $1`, [id]
  );
  return row;
}
// Yazma: hala her ikisine de yaz (güvenlik amacıyla bir süre daha)
```

```sql
-- ADIM 5: CONTRACT — eski kolonu sil (v3 deploy, tüm trafik yeni kodda)
ALTER TABLE users DROP COLUMN full_name;
-- Migration v5: down için: ADD COLUMN full_name TEXT
```

---

## Specific Pattern'lar

### NOT NULL Kısıtlaması Ekleme

```sql
-- YANLIS: direkt NOT NULL (eski kayıtlar NULL ise fail eder)
ALTER TABLE users ALTER COLUMN email SET NOT NULL; -- production'ı kırar

-- DOGRU: adımlı
-- Adım 1: DEFAULT ekle + backfill
ALTER TABLE users ALTER COLUMN email SET DEFAULT 'unknown@placeholder.com';
UPDATE users SET email = 'unknown@placeholder.com' WHERE email IS NULL;
-- Adım 2: Check constraint (validate deferred — tablo kilitleme olmadan)
ALTER TABLE users ADD CONSTRAINT email_not_null CHECK (email IS NOT NULL) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT email_not_null; -- concurrently validates
-- Adım 3: NOT NULL kısıtı (artık güvenli)
ALTER TABLE users ALTER COLUMN email SET NOT NULL;
ALTER TABLE users DROP CONSTRAINT email_not_null;
```

### Tablo Yeniden Adlandırma (VIEW Deseni)

```sql
-- YANLIS: direkt rename (eski kod kırılır)
ALTER TABLE orders RENAME TO purchase_orders; -- eski kod "orders" arar

-- DOGRU: view ile geçiş
-- Adım 1: Yeni tablo oluştur
CREATE TABLE purchase_orders AS SELECT * FROM orders; -- veya yeni yapıyla
-- Adım 2: Eski adla view oluştur (eski kod çalışmaya devam eder)
CREATE VIEW orders AS SELECT * FROM purchase_orders;
-- Adım 3: Eski kodu migrate et
-- Adım 4: View'i kaldır
DROP VIEW orders;
```

### Kolon Tipi Değiştirme

```sql
-- YANLIS: ALTER TYPE (tablo kilitledi, eski kod kırıldı)
ALTER TABLE products ALTER COLUMN price TYPE NUMERIC(15,2); -- downtime!

-- DOGRU: yeni kolon yöntemi
ALTER TABLE products ADD COLUMN price_new NUMERIC(15,2);
UPDATE products SET price_new = price::NUMERIC(15,2);
-- Kod geçişi: yeni kolondan yaz/oku
ALTER TABLE products DROP COLUMN price;
ALTER TABLE products RENAME COLUMN price_new TO price;
```

---

## Güvenli vs Tehlikeli DDL

```sql
-- GUVENLI (downtime yok):
ALTER TABLE t ADD COLUMN c TEXT;                    -- nullable, default olmadan
ALTER TABLE t ADD COLUMN c TEXT DEFAULT 'x';        -- Postgres 11+: instant
CREATE INDEX CONCURRENTLY idx_name ON t(col);       -- tablo kilitlemez
CREATE TABLE new_table (...);
DROP INDEX CONCURRENTLY idx_name;

-- TEHLIKELI (downtime riski):
ALTER TABLE t DROP COLUMN c;                        -- eski kod crash
ALTER TABLE t RENAME COLUMN old TO new;             -- eski kod crash
ALTER TABLE t ALTER COLUMN c TYPE new_type;         -- tablo kilidi
ALTER TABLE t ADD COLUMN c TEXT NOT NULL;           -- mevcut row'lar fail
DROP TABLE t;                                       -- açık
CREATE INDEX (non-concurrent);                      -- tablo kilidi
```

---

## Migration Araçları

```typescript
// Drizzle (TypeScript) — schema-first, tip-güvenli
// drizzle.config.ts
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
});
// npx drizzle-kit generate -- yeni migration üretir
// npx drizzle-kit migrate  -- uygular

// Reverse migration (down) her zaman yaz
// drizzle/0001_add_display_name.sql
-- +goose Up
ALTER TABLE users ADD COLUMN display_name TEXT;
-- +goose Down
ALTER TABLE users DROP COLUMN display_name;
```

---

## Backfill Best Practice

```typescript
// Büyük tablolar için batch backfill — tablo kilitlemez
async function backfillDisplayName(db: Database) {
  const batchSize = 1000;
  let lastId = 0;

  while (true) {
    const result = await db.execute(`
      UPDATE users
      SET display_name = full_name
      WHERE id > $1
        AND display_name IS NULL
        AND full_name IS NOT NULL
      ORDER BY id
      LIMIT $2
      RETURNING id
    `, [lastId, batchSize]);

    if (result.rowCount === 0) break;
    lastId = result.rows[result.rows.length - 1].id;
    await sleep(100); // DB'ye nefes aldır
  }
}
```

---

## Ne Zaman Migration Yerine Kod Workaround Kullan

- Kolon adı değişikliği çok maliyetliyse → kod katmanında alias yap
- Tip değişikliği kısa vadede risk taşıyorsa → uygulama katmanında cast
- Hız kritikse ve şema esnekse → JSON column ile başla, sonra normalize

---

## Claude Kurallari

- Her migration için `down()` / rollback yaz — tek yönlü migration kabul edilmez
- NOT NULL constraint eklerken direkt `SET NOT NULL` yasak — `NOT VALID` + `VALIDATE` kullan
- `DROP COLUMN` veya `RENAME COLUMN` tek adımda yapma — expand/contract uygula
- `CREATE INDEX` her zaman `CONCURRENTLY` ile — tablo kilidi yasak production'da
- Büyük tablo backfill'i batch'le yap, tek UPDATE ile değil
- Kolon rename: view deseni veya 5 adım — direkt rename yasak
- Migration dosyaları immutable — merge sonrası düzenleme yasak, yeni migration yaz
