---
id: test-data-management
title: Test Data Management
triggers: [test data, fixtures, factories, seed data, mock data, test database]
domains: [testing]
taskTypes: [test]
weight: 6
---

# Test Data Management Protocol

## Prensipler

- Test verisi production verisinden tamamen izole
- PII (gerçek kullanıcı adı, email, telefon) test'te yasak
- Deterministik seed: aynı input → aynı veri
- Test verisi sürümlendirilmeli — migration gibi

## Factories

```typescript
// libs/testing/factories/user.factory.ts
import { faker } from '@faker-js/faker';
import type { User } from '@prisma/client';

// Seed ile deterministik veri
faker.seed(12345);

export const UserFactory = {
  build(overrides: Partial<User> = {}): Omit<User, 'id' | 'createdAt'> {
    return {
      email: faker.internet.email(),
      name: faker.person.fullName(),
      role: 'user',
      passwordHash: '$2b$12$test_hash',  // bcrypt hash of "test_password"
      ...overrides,
    };
  },

  async create(overrides: Partial<User> = {}, prisma = defaultPrisma): Promise<User> {
    return prisma.user.create({ data: UserFactory.build(overrides) });
  },

  async createMany(count: number, overrides: Partial<User> = {}): Promise<User[]> {
    return Promise.all(Array.from({ length: count }, () => UserFactory.create(overrides)));
  },
};
```

## Fixture Dosyaları

```typescript
// tests/fixtures/products.ts — statik referans verisi
export const fixtures = {
  categories: [
    { id: 'cat-1', name: 'Electronics', slug: 'electronics' },
    { id: 'cat-2', name: 'Books', slug: 'books' },
  ],
  plans: [
    { id: 'plan-free', name: 'Free', price: 0, limits: { users: 5 } },
    { id: 'plan-pro', name: 'Pro', price: 29, limits: { users: 50 } },
  ],
};

// Seeding
export async function seedReferenceData(prisma: PrismaClient) {
  await prisma.category.createMany({ data: fixtures.categories, skipDuplicates: true });
  await prisma.plan.createMany({ data: fixtures.plans, skipDuplicates: true });
}
```

## Seed Stratejisi

```typescript
// prisma/seed.ts — development seed
async function main() {
  // 1. Referans verisi
  await seedReferenceData(prisma);

  // 2. Test kullanıcıları — bilinen credentials ile
  await prisma.user.upsert({
    where: { email: 'admin@test.local' },
    create: { email: 'admin@test.local', role: 'admin', ...await hashPassword('Admin123!') },
    update: {},
  });

  // 3. Demo verisi — factory ile
  const users = await UserFactory.createMany(20);
  await OrderFactory.createManyForUsers(users);
}
```

## Anonymization

```typescript
// Mevcut production verisini anonymize et — staging refresh için
async function anonymizeUsers(prisma: PrismaClient) {
  const users = await prisma.user.findMany();
  await Promise.all(users.map(user =>
    prisma.user.update({
      where: { id: user.id },
      data: {
        email: `user-${user.id}@test.local`,
        name: faker.person.fullName(),
        phone: faker.phone.number(),
        // Finansal veriler
        stripeCustomerId: null,
        paymentMethodId: null,
      },
    })
  ));
}
```

## Data Refresh

```bash
# Staging DB'yi production'dan yenile (anonymize ederek)
# scripts/refresh-staging-db.sh

pg_dump $PROD_DB_URL | anonymize-stream | psql $STAGING_DB_URL

# Otomasyon: haftalık cron job
# 0 2 * * 0 /scripts/refresh-staging-db.sh
```

## Synthetic PII

```typescript
// Gerçek PII yerine — formatı doğru, değeri sahte
const syntheticUser = {
  email: faker.internet.email(),              // john.doe@example.net
  phone: faker.phone.number('+1##########'), // +15551234567
  ssn: faker.string.numeric({ length: 9 }),  // 9 haneli format
  creditCard: faker.finance.creditCardNumber('visa'), // geçerli format, geçersiz numara
  address: faker.location.streetAddress(),
};
```

## E2E Test Data Isolation

```typescript
// Her E2E test kendi organizasyon/tenant altında çalış
export async function createTestOrg(suffix = faker.string.alphanumeric(6)) {
  return api.post('/api/organizations', {
    name: `Test Org ${suffix}`,
    slug: `test-org-${suffix}`,
    _testData: true,  // cleanup flag
  });
}

// Cleanup: _testData=true olanları test sonrası sil
export async function cleanupTestOrgs() {
  await prisma.organization.deleteMany({ where: { isTestData: true } });
}
```

---

## Claude Kurallari

1. Test'te gerçek email/telefon/SSN kullanma — faker ile syntetik veri üret.
2. Factory'ler `faker.seed()` ile deterministic olmalı — CI'da tutarlı sonuç.
3. Production DB'den staging'e kopyalama yapılacaksa önce anonymize et.
4. Fixture dosyaları kaynak kodla birlikte commit et — runtime'da generate etme.
5. E2E test verisini production ortamında bırakma — cleanup job zorunlu.
6. `createMany` kullanırken `skipDuplicates: true` — idempotent seed.
7. Test kullanıcılarının şifreleri `test.local` domain'ine özel, production'da geçersiz.
