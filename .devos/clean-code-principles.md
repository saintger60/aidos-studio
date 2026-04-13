---
id: clean-code-principles
title: Clean Code Principles
triggers: [clean code, dry, kiss, yagni, boy scout, demeter, refactoring, code smell]
domains: [engineering]
taskTypes: [refactor, feature]
weight: 8
---

# Clean Code Principles — DRY, KISS, YAGNI, Boy Scout, Demeter

> AI-generated kod bu ilkeleri en cok ihlal eder. Her review'da kontrol et.

---

## DRY — Don't Repeat Yourself

Ayni bilgi sistemde tek yerde temsil edilmeli. Ancak yanlis DRY = kotu coupling.

```typescript
// WRONG: Ayni validasyon 3 farkli yerde
class UserController {
  createUser(data: unknown) {
    if (!data.email || !data.email.includes('@')) throw new Error('Invalid email');
    // ...
  }
}
class AdminController {
  inviteUser(data: unknown) {
    if (!data.email || !data.email.includes('@')) throw new Error('Invalid email'); // kopya
  }
}

// RIGHT: Tek kaynak
const validateEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
// Her iki controller da bunu cagiriyor
```

**DRY'yi yanlis uygulamak — coupling tuzagi:**
```typescript
// WRONG: Kullanici profili ve fatura adresi "ayni alanlara sahip" diye birlestirme
// Bu iki farkli KAVRAM — birinin degismesi digerini etkilememeli
type Address = UserProfileAddress & InvoiceAddress; // Yanlis DRY

// RIGHT: Her domain kendi tipine sahip, tesadufen ayni alanlar olsa bile
type UserProfileAddress = { city: string; country: string };
type InvoiceAddress = { city: string; country: string; vatNumber?: string };
```

**Kural:** Rule of Three — ilk kez yaz, ikinci kez kopyala, UCUCUNDE extract et.

---

## KISS — Keep It Simple, Stupid

Cozum ne kadar sade olursa o kadar iyi. Premature abstraction en buyuk dusmandir.

```typescript
// WRONG: Basit bir list filter icin 40 satirlik "generic query engine"
class QueryEngine<T> {
  private filters: FilterFn<T>[] = [];
  addFilter(fn: FilterFn<T>) { this.filters.push(fn); return this; }
  execute(data: T[]) { return data.filter(item => this.filters.every(f => f(item))); }
}
const result = new QueryEngine<User>()
  .addFilter(u => u.active)
  .execute(users);

// RIGHT: Array.filter yeterli
const result = users.filter(u => u.active);
```

**Python ornegi:**
```python
# WRONG: Sadece 2 deger dondurecek fonksiyon icin visitor pattern
class ResultVisitor:
    def visit_success(self, value): ...
    def visit_failure(self, error): ...

# RIGHT: Python tuple veya dataclass yeterli
def divide(a, b) -> tuple[float | None, str | None]:
    if b == 0: return None, "Division by zero"
    return a / b, None
```

**KISS ihlali isaretleri:**
- 5 satir kod icin yeni bir abstract class
- "Gelecekte lazim olur" diye eklenen interface katmani
- Factory of factories

---

## YAGNI — You Aren't Gonna Need It

Su an gerekmeyen kodu yazma. Gelecek icin tahmin programlama yapma.

```typescript
// WRONG: "Belki multi-tenant oluruz" diye tum modellere tenantId eklendi
interface User {
  id: string;
  email: string;
  tenantId: string;     // YAGNI — simdilik single-tenant
  tenantTier: string;   // YAGNI
  tenantConfig: object; // YAGNI
}

// RIGHT: Simdi ne gerekiyorsa o kadar
interface User {
  id: string;
  email: string;
}
// Multi-tenant gerektiginde migration yaz
```

**Go ornegi:**
```go
// WRONG: Tek implementation oldugu halde interface yazilmis
type UserFetcher interface {
    FetchUser(id string) (*User, error)
}
// "Test icin lazim olur" denemez — test yazildiginda ekle

// RIGHT: Somut tipi kullan, test gerekince interface cikar
func GetUser(db *sql.DB, id string) (*User, error) { /* ... */ }
```

---

## Boy Scout Rule — Buldugundan Daha Temiz Birak

Her dokundugun kodda kucuk bir iyilestirme yap. Technical debt birikimini onler.

```typescript
// Mevcut kod (berbat ama calisir):
function calc(x, y, t) {
  if (t == 'add') return x + y;
  if (t == 'sub') return x - y;
  if (t == 'mul') return x * y;
}

// PR'dan gecerken — tam refactor degil, kucuk iyilestirme:
type OperationType = 'add' | 'sub' | 'mul';
function calculate(a: number, b: number, operation: OperationType): number {
  const ops = { add: a + b, sub: a - b, mul: a * b };
  return ops[operation];
}
// Daha iyi isimler + tip guvenligi — buyuk refactor degil
```

**Kural:** Boy Scout PR'lari kucuk tutulmali. "Buyuk refactor" ayri PR olmali.

---

## Law of Demeter — Yakin Arkadaslarla Konus

Bir metod sadece: kendi fieldlari, parametreleri, lokaller, dogrudan bagimliliklari ile konusabilir.

```typescript
// WRONG: Zincir cagri = Demeter ihlali (her . bir halkaya bagimlilik)
class OrderController {
  processOrder(order: Order) {
    const tax = order.getCustomer().getAddress().getRegion().getTaxRate();
    // OrderController, Customer, Address, Region'u biliyor — fazla bilgi
  }
}

// RIGHT: Order kendi tax rate'ini hesaplasin
class Order {
  getTaxRate(): number {
    return this.customer.getTaxRate(); // Customer hesaplar, icleri gizli
  }
}
class OrderController {
  processOrder(order: Order) {
    const tax = order.getTaxRate(); // Tek adim
  }
}
```

**Demeter'in pratik testi:** `a.b.c.d` — 3+ zincir gorursen sor: "Arayi kim kapsamali?"

---

## AI-Generated Kod'da Tipik Ihlaller

```typescript
// AI sikligi YAGNI + KISS ihlali: gereksiz abstraction
// AI ciktisi (YANLIS):
abstract class BaseValidator<T> {
  abstract validate(value: T): ValidationResult;
  protected formatError(msg: string): ValidationResult { return { valid: false, error: msg }; }
  protected formatSuccess(): ValidationResult { return { valid: true }; }
}
class EmailValidator extends BaseValidator<string> {
  validate(email: string) {
    if (!email.includes('@')) return this.formatError('Invalid email');
    return this.formatSuccess();
  }
}

// Dogru (KISS):
const validateEmail = (email: string) => ({
  valid: email.includes('@'),
  error: email.includes('@') ? undefined : 'Invalid email',
});
```

---

## Over-Engineering Isaretleri

- Factory uretmek icin Factory olan bir Factory
- "Adapter of Adapter" pattern zinciri
- 3 metodlu service icin abstract base class
- Tek implementation oldugu halde dependency injection container
- Her entity icin ayri Repository + Service + Controller + DTO + Mapper (5 katman)

---

## Claude Kurallari

1. Ayni kod blogu 3+ yerde gorulurse DRY ihlali — ortak fonksiyon/util cikar.
2. "Belki lazim olur", "gelecekte ekleriz" gerekceleri kabul edilmez — YAGNI uygulanir, simdi gerekmeyen yazilmaz.
3. `a.b.c.d` zinciri goruldugunde Law of Demeter ihlali olarak isaretlenir, delegation onerilir.
4. 5 satirlik is icin abstract class / factory / strategy pattern onerilmez — KISS onceliklidir.
5. AI tarafindan uretilen kod YAGNI ve KISS acisinda ozellikle incelenmeli — gereksiz abstraction sikligi yuksektir.
6. Boy Scout Rule: Her PR'da dokunulan scope'da en az bir kucuk iyilestirme beklenir (isimlendirme, tip, yorum).
7. Rule of Three uygulanir: ilk tekrar tolere edilir, ikinci not edilir, ucucunde extract edilir.
