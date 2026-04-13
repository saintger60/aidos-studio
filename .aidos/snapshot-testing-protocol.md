---
id: snapshot-testing-protocol
title: Snapshot Testing Protocol
triggers: [snapshot test, jest snapshot, snapshot, inline snapshot, vitest snapshot]
domains: [testing]
taskTypes: [test]
weight: 5
---

# Snapshot Testing Protocol

## Snapshot Testing Nedir?

İlk çalıştırmada çıktıyı kaydeder. Sonraki çalıştırmalarda değişiklik olursa test fail eder.

```typescript
test("renders UserCard", () => {
  const { container } = render(<UserCard user={mockUser} />);
  expect(container).toMatchSnapshot();
  // İlk çalıştırma → __snapshots__/UserCard.test.tsx.snap oluşturulur
  // Sonraki çalıştırma → karşılaştırır, değişiklik varsa fail
});
```

---

## Snapshot Testing Ne Zaman KULLANILIR

### 1. UI Component Visual Regression

```typescript
// Bileşenin render çıktısının değişip değişmediğini yakala
test("Button renders correctly in all variants", () => {
  const { container: primaryBtn } = render(<Button variant="primary">Save</Button>);
  const { container: secondaryBtn } = render(<Button variant="secondary">Cancel</Button>);
  const { container: disabledBtn } = render(<Button disabled>Loading</Button>);

  expect(primaryBtn).toMatchSnapshot();
  expect(secondaryBtn).toMatchSnapshot();
  expect(disabledBtn).toMatchSnapshot();
});
// Snapshot değişirse → kasıtlı değişiklik mi, bug mı?
// PR'da snapshot diff review edilir
```

### 2. Büyük Stabil API Response Yapıları

```typescript
// API response şemasının değişmediğini garanti et
test("GET /api/orders/:id response shape", async () => {
  const response = await request(app).get("/api/orders/test-order-id");

  // Dinamik değerleri strip et (tarih, ID)
  const normalized = normalizeResponse(response.body);
  expect(normalized).toMatchSnapshot();
});

function normalizeResponse(data: unknown): unknown {
  return JSON.parse(
    JSON.stringify(data, (key, value) => {
      if (key === "id" || key === "createdAt" || key === "updatedAt") {
        return "[DYNAMIC]"; // snapshot'ta sabit değer
      }
      return value;
    })
  );
}
```

### 3. Compiler/Transformer Çıktıları

```typescript
// Code generator, compiler, AST transformer çıktıları
test("generates correct SQL from query builder", () => {
  const query = new QueryBuilder()
    .from("users")
    .where("is_active", true)
    .orderBy("name")
    .limit(10)
    .build();

  expect(query).toMatchSnapshot();
  // SQL string stabil — her değişiklik kasıtlı olmalı
});
```

---

## Snapshot Testing Ne Zaman KULLANILMAZ

### 1. Sık Değişen Veriler

```typescript
// YANLIS — her test çalıştırmada değişen değerler
test("returns current user stats", async () => {
  const stats = await getUserStats("user-123");
  expect(stats).toMatchSnapshot();
  // stats.loginCount, stats.lastActive her zaman farklı → her test fail
});

// DOGRU — spesifik assertion
test("returns user stats with required fields", async () => {
  const stats = await getUserStats("user-123");
  expect(stats).toHaveProperty("loginCount");
  expect(typeof stats.loginCount).toBe("number");
  expect(stats.userId).toBe("user-123");
});
```

### 2. İş Mantığı Doğrulama

```typescript
// YANLIS — business logic için snapshot (anlamsız)
test("calculates discount correctly", () => {
  const result = calculateDiscount(100, "SUMMER20");
  expect(result).toMatchSnapshot();
  // Snapshot: { discountedPrice: 80 }
  // Ama neden 80? Snapshot bunu açıklamıyor

// DOGRU — explicit assertion
test("applies 20% discount for SUMMER20 code", () => {
  const result = calculateDiscount(100, "SUMMER20");
  expect(result.discountedPrice).toBe(80);
  expect(result.discountPercent).toBe(20);
  expect(result.appliedCode).toBe("SUMMER20");
});
```

### 3. Error Message Snapshot'ı

```typescript
// YANLIS — error message snapshot (mesaj değişince test fail)
test("throws on invalid input", () => {
  expect(() => processData(null)).toThrowErrorMatchingSnapshot();
  // Snapshot: "Cannot process null data at line 42"
  // Satır numarası değişti → snapshot güncelle → dikkat dağıtır

// DOGRU — error tipi ve mesaj özü kontrol et
test("throws on invalid input", () => {
  expect(() => processData(null)).toThrow(ValidationError);
  expect(() => processData(null)).toThrow("Cannot process null");
});
```

---

## Best Practices

### Inline Snapshot — Kısa Çıktılar İçin

```typescript
// Ayrı .snap dosyası yerine test dosyasının içinde
test("formats currency", () => {
  expect(formatCurrency(1234.56, "USD")).toMatchInlineSnapshot(
    `"$1,234.56"`
  );
  // Kısa, okunabilir, tek dosyada — review kolay
});

test("serializes address", () => {
  expect(serializeAddress({
    street: "Main St",
    city: "New York",
    zip: "10001",
  })).toMatchInlineSnapshot(`
    {
      "city": "New York",
      "street": "Main St",
      "zip": "10001",
    }
  `);
});
```

### Property-Based Snapshot

```typescript
// Tüm çıktı yerine belirli alanları snapshot'la
test("API response has correct shape", async () => {
  const response = await fetchUser("user-1");

  // Sadece shape snapshot'la, değerleri değil
  expect({
    hasId: typeof response.id === "string",
    hasName: typeof response.name === "string",
    hasEmail: typeof response.email === "string",
    roleIsValid: ["admin", "user"].includes(response.role),
  }).toMatchSnapshot();
});
```

### Dinamik Değerleri Strip Et

```typescript
import { expect } from "@jest/globals";

// Custom serializer — snapshot'tan dinamik değerleri çıkar
expect.addSnapshotSerializer({
  test: (val) => val && typeof val === "object" && "createdAt" in val,
  print: (val: Record<string, unknown>, serialize) => {
    const stripped = { ...val, createdAt: "[DATE]", id: "[ID]" };
    return serialize(stripped);
  },
});

// veya jest-snapshot-serializer-raw / jest-serializer-html
```

---

## Anti-Patterns

### Tüm DOM'u Snapshot'lama

```typescript
// YANLIS — tüm DOM brittle ve büyük
test("Dashboard renders", () => {
  const { container } = render(<Dashboard user={user} orders={orders} />);
  expect(container).toMatchSnapshot();
  // 500 satır HTML snapshot — herhangi bir value değişince fail
  // CSS class değişti mi? fail. Data attribute eklendi mi? fail.
});

// DOGRU — kritik elementi snapshot'la
test("Dashboard header shows user name", () => {
  const { getByTestId } = render(<Dashboard user={user} />);
  expect(getByTestId("dashboard-header")).toMatchSnapshot();
  // Sadece header — focused, maintainable
});
```

### CI'da Otomatik Snapshot Güncelleme

```yaml
# YANLIS — CI'da --updateSnapshot çalıştırma
# .github/workflows/test.yml
- run: jest --updateSnapshot
# → Tüm snapshot değişiklikleri otomatik kabul edildi
# → Regression'ları gözden kaçırırsın

# DOGRU — CI sadece test çalıştırır, update yapmaz
- run: jest
# Developer manuel: jest --updateSnapshot → diff incele → commit
```

### Snapshot'ı Review Etmeden Güncellemek

```typescript
// Snapshot fail edince:
// jest --updateSnapshot → "updated 5 snapshots" → commit

// DOGRU süreç:
// 1. Snapshot diff'i oku — değişiklik kasıtlı mı?
// 2. Kasıtlı değişiklikse: --updateSnapshot + diff incele + commit
// 3. Kasıtsız değişiklikse: KOD'u düzelt, snapshot'ı güncelleme
```

---

## Snapshot Maintenance

```bash
# Artık kullanılmayan snapshot'ları temizle
jest --ci --verbose 2>&1 | grep "obsolete"
# veya
jest --updateSnapshot # obsolete'leri de temizler

# Tüm snapshot'ları silip yeniden oluştur (major refactor sonrası)
find . -name "*.snap" -not -path "*/node_modules/*" -delete
jest # yeniden oluşturur
```

```typescript
// jest.config.ts — snapshot format ayarı
export default {
  snapshotSerializers: [
    "jest-snapshot-serializer-raw", // styled-components
    "@emotion/jest/serializer",      // emotion CSS-in-JS
  ],
  // snapshotFormat: {
  //   escapeString: false,   // okunabilir string
  //   printBasicPrototype: false,
  // },
};
```

---

## Claude Kurallari

1. **Snapshot'ta dinamik değerler (Date, UUID, timestamp) bulunmamalı.** `normalizeResponse()` veya custom serializer ile `[DATE]`, `[ID]` placeholder'a dönüştür — her test çalışmasında farklı sonuç verme.

2. **Business logic assertion için snapshot kullanılmaz.** `expect(result).toBe(80)` yerine `expect(result).toMatchSnapshot()` yazan test — refactor edilmeli.

3. **Snapshot dosyaları PR review'da kod gibi incelenir.** `.snap` dosya değişikliği "snapshot güncellendi, bakıyorum" yorumu ile onaylanmalı — körü körüne güncelleme yasak.

4. **CI pipeline'ında `--updateSnapshot` çalıştırılamaz.** CI sadece `jest` komutu ile test eder — update sadece developer lokalinde yapılır.

5. **300 satırı aşan snapshot'lar refactor edilmeli.** Çok büyük snapshot brittle'dır — focused component test'leri veya property-based assertion kullan.

6. **Inline snapshot kısa çıktılar için tercih edilir.** 10 satırın altındaki stabil çıktılar için `toMatchInlineSnapshot()` — ayrı `.snap` dosyası açmadan okunabilirlik sağla.

7. **Snapshot test coverage'ı UI katmanıyla sınırlı tutulur.** API handler, service, util fonksiyonları için explicit assertion — snapshot sadece render çıktısı ve response şeması için.
