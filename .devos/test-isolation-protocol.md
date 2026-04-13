---
id: test-isolation-protocol
title: Test Isolation Protocol
triggers: [test isolation, flaky tests, test pollution, shared state, hermetic tests]
domains: [testing]
taskTypes: [test, bugfix]
weight: 6
---

# Test Isolation Protocol

## Temel Prensipler

Test'ler şu özelliklere sahip olmalıdır:

```
ORDER-INDEPENDENT:  Test'ler herhangi bir sırada çalıştırılabilir
STATE-INDEPENDENT:  Bir test diğerinin state'ini etkilemez
RESOURCE-INDEPENDENT: Shared DB, file, port kullanmaz (veya izole kullanır)
DETERMINISTIC:      Her çalıştırmada aynı sonuç
FAST:               Unit < 10ms, integration < 500ms, E2E < 5s
```

---

## Database Isolation Stratejileri

### 1. Transaction Rollback (En Hızlı)

```typescript
// Jest + Prisma — her test kendi transaction'ında çalışır, commit edilmez
import { PrismaClient } from "@prisma/client";

let prisma: PrismaClient;

beforeEach(async () => {
  // Her test için yeni transaction aç
  await prisma.$executeRaw`BEGIN`;
});

afterEach(async () => {
  // Commit etme — tüm değişiklikleri geri al
  await prisma.$executeRaw`ROLLBACK`;
});

test("creates user", async () => {
  const user = await prisma.user.create({ data: { email: "test@example.com" } });
  expect(user.id).toBeDefined();
  // Rollback → DB temiz
});

// Dezavantaj: nested transaction desteği kısıtlı
// Alternatif: SAVEPOINT kullan
```

### 2. Truncate After (Reliable)

```typescript
// afterEach'te tablolar temizlenir
afterEach(async () => {
  // TRUNCATE CASCADE — bağımlı tablolar da temizlenir
  await prisma.$executeRaw`
    TRUNCATE users, orders, payments RESTART IDENTITY CASCADE
  `;
});

// TRUNCATE vs DELETE:
// TRUNCATE: tablo tamamen silinir, IDENTITY counter sıfırlanır (hızlı)
// DELETE: WHERE ile satır bazlı silinir (yavaş ama filtrelenebilir)
```

### 3. Database Per Test (En İzole)

```typescript
// Her test kendi DB instance'ını kullanır — paralel testlerde en güvenli
// Jest worker'ı başlarken yeni DB yarat, biterken yok et

// jest.setup.ts
import { execSync } from "child_process";

const dbName = `test_${process.env.JEST_WORKER_ID ?? "1"}`;

beforeAll(async () => {
  execSync(`createdb ${dbName}`);
  execSync(`DATABASE_URL=postgres://localhost/${dbName} npx prisma migrate deploy`);
  process.env.DATABASE_URL = `postgres://localhost/${dbName}`;
});

afterAll(async () => {
  execSync(`dropdb ${dbName}`);
});
```

### 4. Schema Per Worker (Parallel Safe)

```typescript
// Her Jest worker farklı schema kullanır — tek DB, birden fazla schema
// En dengeli: hız + isolation

// prisma/schema.prisma
// DATABASE_URL=${POSTGRES_URL}?schema=${SCHEMA_NAME}

// jest.globalSetup.ts
for (let i = 1; i <= maxWorkers; i++) {
  await db.execute(`CREATE SCHEMA IF NOT EXISTS test_worker_${i}`);
  await runMigrations(`test_worker_${i}`);
}

// jest.setup.ts (her worker'da)
const workerId = process.env.JEST_WORKER_ID ?? "1";
process.env.DATABASE_URL = `${baseUrl}?schema=test_worker_${workerId}`;
```

---

## File System Isolation

```typescript
import os from "os";
import path from "path";
import fs from "fs/promises";

describe("FileProcessor", () => {
  let tmpDir: string;

  beforeEach(async () => {
    // Her test için benzersiz temp dizin
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "test-"));
  });

  afterEach(async () => {
    // Temizle — başarısız test bile temizlenir
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  test("processes CSV file", async () => {
    const csvPath = path.join(tmpDir, "data.csv");
    await fs.writeFile(csvPath, "name,age\nAlice,30");

    const result = await processCSV(csvPath);
    expect(result).toHaveLength(1);
  });
});
```

---

## Mock Isolation

```typescript
// YANLIS — describe block'lar arası mock paylaşımı
const mockFetch = jest.fn();
global.fetch = mockFetch; // global state

describe("UserService", () => {
  test("fetches user", async () => {
    mockFetch.mockResolvedValueOnce({ json: () => ({ id: 1 }) });
    // ...
  });
});

describe("OrderService", () => {
  // mockFetch önceki testten kalıntı taşıyabilir
  test("fetches order", async () => {
    // SORUN: mockFetch.mock.calls önceki çağrıları içerebilir
  });
});

// DOGRU — her test'te mock sıfırla
beforeEach(() => {
  jest.clearAllMocks();  // mock.calls ve mock.instances temizle
  // veya
  jest.resetAllMocks();  // clearAllMocks + implementation sıfırla
  // veya
  jest.restoreAllMocks(); // resetAllMocks + spy'ları geri yükle
});

// Mock'ları describe block'a scope'la
describe("UserService", () => {
  const mockFetch = jest.fn();

  beforeEach(() => {
    mockFetch.mockReset(); // her test başında sıfırla
  });

  afterEach(() => {
    mockFetch.mockRestore();
  });
});
```

### Mock Factory Pattern

```typescript
// Paylaşılan mock yerine factory kullan
function createMockUserRepository(): jest.Mocked<UserRepository> {
  return {
    findById: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };
}

describe("OrderService", () => {
  let mockUserRepo: jest.Mocked<UserRepository>;

  beforeEach(() => {
    mockUserRepo = createMockUserRepository(); // her test için taze mock
    service = new OrderService(mockUserRepo);
  });

  test("throws when user not found", async () => {
    mockUserRepo.findById.mockResolvedValueOnce(null);
    await expect(service.createOrder("user-1", items)).rejects.toThrow(UserNotFoundError);
  });
});
```

---

## Test Data Isolation

```typescript
// YANLIS — hardcoded ID'ler paralel testlerde çakışır
test("creates order for user 123", async () => {
  await createUser({ id: "user-123" }); // başka test de user-123 yaratırsa conflict
  // ...
});

// DOGRU — unique ID factory
import { randomUUID } from "crypto";

function createTestUser(overrides: Partial<User> = {}): User {
  return {
    id: randomUUID(),           // benzersiz
    email: `user-${Date.now()}-${Math.random()}@test.com`,
    name: "Test User",
    createdAt: new Date(),
    ...overrides,
  };
}

test("creates order", async () => {
  const user = await db.users.create(createTestUser({ role: "admin" }));
  // ID çakışması imkânsız
});
```

---

## Common Pitfalls

### Pitfall 1: Module-Level State

```typescript
// YANLIS — module-level singleton test'ler arasında state taşır
// counter.ts
let count = 0;
export function increment() { count++; }
export function getCount() { return count; }

// test.ts
test("increments to 1", () => {
  increment();
  expect(getCount()).toBe(1); // OK
});
test("increments to 1 again", () => {
  increment();
  expect(getCount()).toBe(1); // FAIL — count = 2 (önceki testten)
});

// DOGRU — her test öncesi reset
beforeEach(() => {
  jest.resetModules(); // module cache temizle
  // veya
  jest.isolateModules(() => { /* test burada */ });
  // veya modülü resetlenebilir yap:
  export function reset() { count = 0; }
});
```

### Pitfall 2: beforeAll Yerine beforeEach

```typescript
// YANLIS — beforeAll ile shared state
let user: User;

beforeAll(async () => {
  user = await db.users.create({ email: "shared@test.com" });
  // Bu user tüm testler tarafından paylaşılıyor
});

test("updates user name", async () => {
  await db.users.update(user.id, { name: "Alice" });
  // user değişti → diğer testler etkilendi
});

// DOGRU — beforeEach ile taze data
beforeEach(async () => {
  user = await db.users.create(createTestUser());
  // Her test kendi taze user'ına sahip
});
```

### Pitfall 3: Shared Global Mock

```typescript
// YANLIS — global mock test dosyaları arasında paylaşılır
// __mocks__/email.ts — her test için aynı mock instance
let sentEmails: Email[] = [];
export const sendEmail = jest.fn((email) => sentEmails.push(email));
export const getSentEmails = () => sentEmails;
// sentEmails bir testten diğerine taşınıyor

// DOGRU — her test kendi mock'unu oluşturur
// Mock global değil, inject edilir
class TestEmailService implements EmailService {
  sentEmails: Email[] = [];
  async send(email: Email): Promise<void> {
    this.sentEmails.push(email);
  }
}

const emailService = new TestEmailService();
const service = new OrderService(emailService);
// Her test kendi emailService'ine sahip
```

---

## Parallel Test Safety

```typescript
// Jest worker'ları paralel çalışır — isolation kritik
// jest.config.ts
export default {
  maxWorkers: "50%",              // CPU core sayısının yarısı
  testTimeout: 10_000,            // 10 saniye timeout
  isolateModules: true,           // module cache izole
  randomize: true,                // test sırası rasgele — order dependency tespit et
};

// --runInBand: tüm test'leri tek process'te çalıştır (debug için)
// npx jest --runInBand --verbose
```

---

## Claude Kurallari

1. **Her test `beforeEach`'te kendi state'ini yaratır.** `beforeAll` ile shared state yasak — test order dependency yaratır.

2. **Test ID'leri her zaman `randomUUID()` veya zaman bazlı unique değer olmalı.** Hardcoded `"user-123"` ID'leri paralel testlerde conflict yaratır.

3. **`afterEach`'te temizlik zorunludur.** Tmp dosyalar, DB kayıtları, event listener'lar cleanup edilmeli — başarısız test bile cleanup çalıştırmalı (`try/finally`).

4. **Mock'lar her test başında `jest.clearAllMocks()` ile sıfırlanmalı.** Önceki testten kalan `mock.calls` sonraki testin assertion'ını bozar.

5. **Test database için transaction rollback veya schema per worker kullan.** Shared DB state'i paralel testleri kararsız yapar — izolasyon stratejisi seçilip dokümante edilmeli.

6. **Module-level mutable state test'lerde `jest.resetModules()` ile temizlenmeli.** Singleton, global cache, counter gibi module-level state'ler test'ler arasında sızdırılmaz.

7. **CI'da `--randomize` flag ile test sırası karıştırılmalı.** Order dependency'yi erken tespit et — rastgele sırada da geçen testler güvenilirdir.
