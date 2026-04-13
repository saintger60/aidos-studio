---
id: test-pyramid-tdd
title: Test Pyramid + TDD
triggers: [tdd, test pyramid, test driven, unit integration e2e, testing strategy, red green refactor]
domains: [testing]
taskTypes: [test, discovery]
weight: 8
---

# Test Pyramid + TDD Workflow

> Test yazmak opsiyonel degil. Test piramidini ters cevirmek CI'yi yavaslatan, flaky testler ureten anti-pattern'dir.

---

## Test Piramidi

```
        /\
       /E2E\       ~10% — Yavash, pahali, flaky
      /------\
     / Integr \    ~20% — Orta hiz, gercek bagimliliklar
    /----------\
   /  Unit Tests \  ~70% — Hizli, izole, deterministik
  /--------------\
```

### Unit Tests (~70%)
- Tek bir fonksiyon/metod test eder
- Dis bagimliliklar mock/stub ile izole
- <1ms calisma suresi, yuzlercesi saniyede
- Her logic branch, edge case, happy path

### Integration Tests (~20%)
- Birden fazla component birlikte test edilir
- Gercek DB, gercek HTTP, gercek dosya sistemi
- Repository + DB entegrasyonu, API endpoint

### E2E Tests (~10%)
- Tam kullanici senaryosu, gercek tarayici
- Kritik user journey'ler (odeme, kayit, login)
- Flaky olabilir — retry mekanizmasi zorunlu

---

## Neden Ters Piramit Kotu?

```
# Ice cream cone anti-pattern (ters piramit)
        /------\
       / E2E    \   ~60% — her deploy 20 dakika CI
      /----------\
     / Integration \ ~30%
    /--------------\
   / Unit           \  ~10% — logic bug'lari erken yakalanmiyor
  /------------------\

Sonuclar:
- CI pipeline: 45 dakika (kimse beklemez, skip eder)
- Flaky test orani %30+ (network timeouts, race conditions)
- Bug lokalizasyonu imkansiz (e2e fail = nerede bilmiyorum)
- Mock olmadigi icin her test gercek DB istiyor
```

---

## TDD — Red-Green-Refactor

```typescript
// Adim 1: RED — Once test yaz, fail etmeli
describe('calculateDiscount', () => {
  it('applies 10% discount for premium users', () => {
    const result = calculateDiscount({ price: 100, userTier: 'premium' });
    expect(result).toBe(90); // Test FAIL — fonksiyon henuz yok
  });
});

// Adim 2: GREEN — Testi gecirmek icin MINIMUM kod yaz
function calculateDiscount({ price, userTier }: { price: number; userTier: string }): number {
  if (userTier === 'premium') return price * 0.9;
  return price;
}
// Test PASS

// Adim 3: REFACTOR — Calisan kodu temizle, test bozulmamali
type UserTier = 'standard' | 'premium' | 'enterprise';
const DISCOUNT_RATES: Record<UserTier, number> = {
  standard: 1.0,
  premium: 0.9,
  enterprise: 0.75,
};
function calculateDiscount({ price, userTier }: { price: number; userTier: UserTier }): number {
  return price * (DISCOUNT_RATES[userTier] ?? 1.0);
}
// Test hala PASS
```

---

## TDD Ne Zaman Kullanilir?

### TDD KULLAN:
- Algoritmik logic (hesap, donusum, siralama)
- Business rules (indirim, vergi, validasyon)
- Bug fix — once failing test, sonra fix
- Parser / serializer
- State machine

### TDD KULLANMA:
- UI/visual components (screenshot test daha iyi)
- Exploratory prototyping (ne yaptığını bilmiyorsun)
- DB migration (integration test daha uygun)
- Glue code (baska testler kapsayacak)

---

## Test Double'lari — Ne Zaman Hangisi?

```typescript
// DUMMY: Parametreyi doldurmak icin, kullanilmiyor
const dummyLogger: Logger = {} as Logger;

// STUB: Onceden belirlenmis cevap donuyor, dogrulama yok
const stubUserRepo: UserRepository = {
  findById: async () => ({ id: '1', email: 'test@test.com' }),
  save: async () => {},
};

// MOCK: Hem dogrulama hem de sahte cevap — cagrildi mi, nasil cagirildi?
const mockEmailService = {
  send: jest.fn().mockResolvedValue(undefined),
};
// Sonra: expect(mockEmailService.send).toHaveBeenCalledWith(user.email);

// SPY: Gercek implementasyonu sarar, cagrilari izler
const sendSpy = jest.spyOn(emailService, 'send');
// Gercek send calisir ama kac kez cagirildigini izleyebilirsin

// FAKE: Gercek implementasyona yakin ama basit (InMemory DB)
class InMemoryUserRepository implements UserRepository {
  private users = new Map<string, User>();
  async findById(id: string) { return this.users.get(id) ?? null; }
  async save(user: User) { this.users.set(user.id, user); }
}
// Unit testlerde real DB yerine kullan
```

### Tercih sirasi:
1. Fake (en gercekci, least coupling)
2. Stub (basit, hizli)
3. Mock (sadece "bu cagrildi mi?" onemli oldugunda)
4. Spy (legacy kod, gercek implementasyon lazim)

---

## TDD Tasarimi Degistirir

```typescript
// TDD oncesi (test edilmesi zor tasarim):
class ReportGenerator {
  async generate(reportId: string) {
    const data = await fetch(`https://api.example.com/reports/${reportId}`);
    const json = await data.json();
    const formatted = json.items.map(i => `${i.name}: ${i.value}`).join('\n');
    await fs.writeFile(`/reports/${reportId}.txt`, formatted);
    await sendSlackNotification(`Report ${reportId} ready`);
  }
}
// Test etmek icin: fetch mock, fs mock, slack mock — 3 mock gerekiyor

// TDD sonrasi (bagimliliklari inject et, test edilebilir):
class ReportGenerator {
  constructor(
    private api: ReportApi,
    private storage: ReportStorage,
    private notifier: Notifier,
  ) {}
  async generate(reportId: string) {
    const data = await this.api.fetch(reportId);
    const content = this.format(data);
    await this.storage.save(reportId, content);
    await this.notifier.notify(`Report ${reportId} ready`);
  }
  private format(data: ReportData): string {
    return data.items.map(i => `${i.name}: ${i.value}`).join('\n');
  }
}
// format() pure function — test etmek trivial
// Bagimliliklar inject ediliyor — stub/fake kullanilabilir
```

---

## Property-Based Testing

```typescript
import fc from 'fast-check';

// Ornek tabanlı test: Sadece bilinen case'leri test eder
test('reverse of reverse is identity', () => {
  expect(reverse(reverse([1, 2, 3]))).toEqual([1, 2, 3]);
});

// Property-based: Tum olasi inputlar icin ozellik dogrulanir
test('reverse of reverse is always identity', () => {
  fc.assert(
    fc.property(fc.array(fc.integer()), (arr) => {
      expect(reverse(reverse(arr))).toEqual(arr);
    })
  );
});
// fast-check 100+ random case uretir otomatik
```

**Python'da hypothesis:**
```python
from hypothesis import given, strategies as st

@given(st.lists(st.integers()))
def test_sort_is_idempotent(lst):
    assert sorted(sorted(lst)) == sorted(lst)
```

---

## Mutation Testing

```
Mutation testing: Kaynak kodunda kucuk degisiklikler (mutantlar) yapilir,
testlerin bu degisiklikleri yakalayip yakalamadigi kontrol edilir.

Araci: Stryker (JS/TS), PITest (Java), mutmut (Python)

Ornek mutant:
  Kaynak: if (price > 100) applyDiscount()
  Mutant: if (price >= 100) applyDiscount()  ← Testlerin bunu yakalaması lazım

Mutation Score = Oldurülen Mutant / Toplam Mutant
%80+ → güçlü test suite
%60-  → test coverage yüksek görünse de assertions zayıf
```

---

## Claude Kurallari

1. Test pyramid'ini ters ceviren (E2E > Integration > Unit) PR'lar bloklanmali — unit test coverage'i arttirilmali.
2. Her bug fix icin once failing test yazilmali — "test yok ama fix var" kabul edilmez.
3. `jest.mock()` veya equivalent ile 3+ mock gerektiren unit test tasarim sorununa isaret eder — dependency injection onerisi yap.
4. `console.log` veya debug statement testlerde kalmamali.
5. Test isimleri `it('should...')` veya `it('returns...')` formatinda aciklayici olmali — `it('test1')` kabul edilmez.
6. E2E testlerde retry ve timeout degerlerinin explicit olmasi gerekir.
7. Property-based test: Matematiksel ozellik olan (komutativite, idempotentlik, invertibilite) fonksiyonlarda onerisi yapilmali.
8. InMemory Fake, unit testlerde gercek DB baglantisindan tercih edilmeli — CI'da dis servis gerektirmeyen testler daha stabil.
