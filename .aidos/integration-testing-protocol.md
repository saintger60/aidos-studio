---
id: integration-testing-protocol
title: Integration Testing Protocol
triggers: [integration test, api test, supertest, testcontainers, integration]
domains: [testing]
taskTypes: [test]
weight: 7
---

# Integration Testing Protocol

## Kapsam

Integration test = birden fazla gerçek bileşenin birlikte test edilmesi:
- API endpoint → service → repository → real DB
- Service → message queue → consumer
- HTTP client → external API (mock server)

Unit test gibi her şeyi mock'lama — gerçek entegrasyon test et.

## Test Database

```typescript
// PostgreSQL: testcontainers ile izole DB
import { PostgreSqlContainer } from '@testcontainers/postgresql';

let container: StartedPostgreSqlContainer;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  await runMigrations(container.getConnectionUri());
}, 60_000);

afterAll(async () => {
  await container.stop();
});
```

- Her test suite ayrı DB instance — paralel test güvenliği
- Migration'ları gerçek DB'ye uygula — schema sync
- Test sonrası cleanup: `TRUNCATE` veya transaction rollback

## Transaction Rollback Pattern

```typescript
// Her test transaction içinde çalış, rollback ile temizle
let tx: PrismaTransaction;

beforeEach(async () => {
  tx = await prisma.$transaction(async (txClient) => txClient);
});

afterEach(async () => {
  await tx.$executeRaw`ROLLBACK`;
});
```

## Fixtures ve Factories

```typescript
// Factory pattern — test verisi üret
import { faker } from '@faker-js/faker';

const userFactory = {
  build: (overrides = {}) => ({
    id: faker.string.uuid(),
    email: faker.internet.email(),
    name: faker.person.fullName(),
    createdAt: new Date(),
    ...overrides,
  }),
  create: async (overrides = {}) => {
    return prisma.user.create({ data: userFactory.build(overrides) });
  },
};

// Kullanım
const user = await userFactory.create({ email: 'specific@test.com' });
```

## Contract Testing (Pact)

```typescript
// Consumer tarafı — beklenen contract tanımla
const interaction = {
  state: 'user exists',
  uponReceiving: 'GET /users/123',
  withRequest: { method: 'GET', path: '/users/123' },
  willRespondWith: {
    status: 200,
    body: { id: '123', email: like('user@example.com') },
  },
};

// Provider tarafı — contract'ı doğrula
await provider.verifyProvider({
  pactUrls: ['./pacts/consumer-provider.json'],
  stateHandlers: {
    'user exists': async () => {
      await createTestUser({ id: '123' });
    },
  },
});
```

## Service Integration Test

```typescript
// HTTP mock server (msw veya nock)
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

const server = setupServer(
  http.post('https://api.stripe.com/v1/charges', () => {
    return HttpResponse.json({ id: 'ch_test', status: 'succeeded' });
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

## Cleanup Stratejisi

```typescript
// Seçenekler — en hızlısını tercih et
// 1. Transaction rollback (en hızlı)
// 2. TRUNCATE TABLE (hızlı, FK sırası önemli)
// 3. DELETE (yavaş, cascade işler)

afterEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE orders, order_items, users RESTART IDENTITY CASCADE`;
});
```

## CI Entegrasyonu

```yaml
integration-tests:
  services:
    postgres:
      image: postgres:16-alpine
      env:
        POSTGRES_DB: testdb
        POSTGRES_PASSWORD: test
      options: >-
        --health-cmd pg_isready
        --health-interval 10s
        --health-retries 5
  steps:
    - run: npm run test:integration
      env:
        DATABASE_URL: postgresql://postgres:test@localhost:5432/testdb
```

---

## Claude Kurallari

1. Integration test'te gerçek DB kullan — in-memory SQLite ile production davranışını test etme.
2. Her test suite kendi DB state'iyle başlamalı — önceki test'in verisi kalmamalı.
3. Contract test olmadan servisler arası API değiştirme.
4. External API'ları mock server ile simüle et — gerçek API'ya istek atma.
5. Factory'ler `faker` kullanmalı — hard-coded test verisi minimize et.
6. `beforeAll`'da DB başlat, `afterAll`'da kapat — her test için restart değil.
7. Integration test suite süresi: < 3 dakika CI'da.
