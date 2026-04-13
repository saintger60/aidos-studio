---
id: unit-testing-protocol
title: Unit Testing Protocol
triggers: [unit test, jest, vitest, mocha, unit testing, test doubles, mock, stub]
domains: [testing]
taskTypes: [test]
weight: 8
---

# Unit Testing Protocol

## AAA Pattern (Arrange-Act-Assert)

Her test üç bölümden oluşur — boş satırla ayrıl:

```typescript
it('should return discounted price when user is premium', () => {
  // Arrange
  const product = { price: 100, category: 'electronics' };
  const user = { tier: 'premium', discountRate: 0.2 };

  // Act
  const result = calculatePrice(product, user);

  // Assert
  expect(result).toBe(80);
});
```

## Test İsimlendirme

Format: `should <expected behavior> when <condition>`

```typescript
// Iyi
it('should throw AuthError when token is expired')
it('should return empty array when no results match')
it('should send welcome email when user registers')

// Kötü
it('test auth')
it('works correctly')
it('test1')
```

## Coverage Thresholds

```json
// jest.config.ts
{
  "coverageThreshold": {
    "global": {
      "branches": 80,
      "functions": 85,
      "lines": 85,
      "statements": 85
    }
  }
}
```

- Business logic: %90+ hedef
- Utility functions: %95+
- UI bileşenleri: %70+ (e2e ile tamamlanır)
- Coverage'ı körce artırma — anlamlı assertion yaz

## Mocking Stratejisi

```typescript
// External dependency mock — jest
jest.mock('../services/emailService', () => ({
  sendEmail: jest.fn().mockResolvedValue({ messageId: 'test-123' }),
}));

// Spy — gerçek implementasyon + çağrı doğrulama
const sendEmailSpy = jest.spyOn(emailService, 'sendEmail');
expect(sendEmailSpy).toHaveBeenCalledWith(expect.objectContaining({
  to: 'user@example.com',
  subject: expect.stringContaining('Welcome'),
}));
```

Mock neyi mock'la:
- External API'lar (HTTP calls)
- Database calls (unit test'te DB açma)
- Time (`jest.useFakeTimers()`)
- File system I/O
- Random number generation

Mock'lama:
- Aynı modül içindeki pure functions
- Business logic (test etmek istediğin şey)

## Test İzolasyonu

```typescript
// Her test kendi state'iyle başlamalı
beforeEach(() => {
  jest.clearAllMocks();
  // DB mock reset
  mockPrisma.user.findUnique.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
});
```

- Test order bağımlılığı yok — her test bağımsız çalışmalı
- Global state mutasyonu yasak
- Shared fixture'lar readonly olmalı

## Hız Kuralları

- Unit test suite: < 30 saniye
- Tek test: < 100ms
- `--runInBand` sadece debug için — paralel çalıştır
- Yavaş test = entegrasyon test'i, yanlış yerde

## Parameterized Tests

```typescript
// vitest / jest parameterized
test.each([
  [0, 'zero'],
  [1, 'one'],
  [-1, 'negative'],
])('formatNumber(%i) returns "%s"', (input, expected) => {
  expect(formatNumber(input)).toBe(expected);
});
```

---

## Claude Kurallari

1. Her test AAA pattern'ini takip etmeli — bölümler boş satırla ayrılmalı.
2. Test ismi `it('test ...')` veya `it('works')` formatında olamaz.
3. Coverage threshold'un altında PR merge etme — CI gate zorunlu.
4. Unit test'te gerçek HTTP/DB çağrısı yasak — mock zorunlu.
5. `describe` bloğu içindeki testler birbirinden bağımsız olmalı.
6. Her mock `beforeEach`'te reset'lenmeli.
7. 100ms'yi aşan unit test sorgulanmalı — belki integration test.
