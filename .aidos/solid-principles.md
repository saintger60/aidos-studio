---
id: solid-principles
title: SOLID Principles
triggers: [solid, srp, ocp, lsp, isp, dip, single responsibility, dependency inversion, principles]
domains: [engineering]
taskTypes: [refactor, feature]
weight: 10
---

# SOLID Principles — Enforcement Protocol

> Her PR review'da kontrol edilecek 5 temel tasarim ilkesi.

---

## S — Single Responsibility Principle

Bir sinifin degistirilmesi icin yalnizca bir sebep olmalidir.

```typescript
// WRONG: UserService hem auth hem de email isini yapiyor
class UserService {
  async register(email: string, password: string) {
    const user = await this.db.create({ email, password });
    await this.sendWelcomeEmail(user);   // email logic burada ne ariyor?
    await this.logAudit('user_created'); // audit logic burada ne ariyor?
    return user;
  }
  private async sendWelcomeEmail(user: User) { /* ... */ }
  private async logAudit(event: string) { /* ... */ }
}

// RIGHT: Her sorumluluk ayri sinifta
class UserService {
  constructor(
    private emailService: EmailService,
    private auditService: AuditService,
  ) {}
  async register(email: string, password: string) {
    const user = await this.db.create({ email, password });
    await this.emailService.sendWelcome(user);
    await this.auditService.log('user_created', user.id);
    return user;
  }
}
```

**PR'da nasil tespit edilir:** Bir sinif 2+ farkli katmana (persistence, email, business logic, logging) dokunuyorsa SRP ihlali.

---

## O — Open/Closed Principle

Siniflar genisletmeye acik, degistirmeye kapali olmalidir.

```typescript
// WRONG: Yeni odeme turu eklemek icin switch'i degistirmek gerekiyor
class PaymentProcessor {
  process(payment: Payment) {
    if (payment.type === 'credit_card') { /* ... */ }
    else if (payment.type === 'paypal') { /* ... */ }
    // Yeni tur = bu dosyayi degistir = risk
  }
}

// RIGHT: Her tur kendi handler'ini uygular
interface PaymentHandler {
  process(payment: Payment): Promise<void>;
}
class CreditCardHandler implements PaymentHandler { /* ... */ }
class PayPalHandler implements PaymentHandler { /* ... */ }

class PaymentProcessor {
  constructor(private handlers: Map<string, PaymentHandler>) {}
  process(payment: Payment) {
    return this.handlers.get(payment.type)?.process(payment);
  }
}
// Yeni tur = yeni sinif, mevcut kod dokunulmaz
```

**Python ornegi:**
```python
# WRONG
def calculate_area(shape):
    if shape['type'] == 'circle': return math.pi * shape['radius'] ** 2
    if shape['type'] == 'rect': return shape['w'] * shape['h']

# RIGHT
from abc import ABC, abstractmethod
class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

class Circle(Shape):
    def area(self): return math.pi * self.radius ** 2
```

---

## L — Liskov Substitution Principle

Alt sinif, ust sinifin yerini alabilmeli. Alt sinif kontrati genisletmemeli, daraltmamalidir.

```typescript
// WRONG: ReadOnlyCollection, Collection'in yerini alamiyor
class Collection {
  add(item: Item): void { this.items.push(item); }
}
class ReadOnlyCollection extends Collection {
  add(item: Item): void {
    throw new Error('Read only!'); // LSP ihlali — caller bunu beklemez
  }
}

// RIGHT: Ortak base, farkli kontratlar
interface ReadableCollection { get(id: string): Item; }
interface MutableCollection extends ReadableCollection {
  add(item: Item): void;
}
class Collection implements MutableCollection { /* ... */ }
class ReadOnlyCollection implements ReadableCollection { /* ... */ }
```

**Go ornegi:**
```go
// WRONG: Writer interface'ini implemente edip hata firlatan Writer
type NullWriter struct{}
func (w NullWriter) Write(p []byte) (int, error) {
    return 0, errors.New("writes not allowed") // Kontrat ihlali
}

// RIGHT: io.Discard kullan — sessizce yutuyor, hata yok
```

---

## I — Interface Segregation Principle

Buyuk interface'ler yerine kucuk, odakli interface'ler tercih et.

```typescript
// WRONG: Her worker turn off/on/pause/resume'u desteklemek zorunda degil
interface Worker {
  work(): void;
  eat(): void;
  sleep(): void;
  receiveBonus(): void; // Robot worker icin anlamsiz
}

// RIGHT: Kucuk interface'ler
interface Workable { work(): void; }
interface Eatable { eat(): void; }
interface Sleepable { sleep(): void; }
interface BonusReceiver { receiveBonus(): void; }

class HumanWorker implements Workable, Eatable, Sleepable, BonusReceiver { /* ... */ }
class RobotWorker implements Workable { /* ... */ } // Sadece gerekeni implemente eder
```

**Swift ornegi:**
```swift
// WRONG: UITableViewDataSource'un 20+ metodu var, cogu optional — ama ISP ihlali
// RIGHT: Kucuk protocol'ler tanimla
protocol ItemProvider { var items: [Item] { get } }
protocol ItemSelectable { func didSelect(item: Item) }
```

---

## D — Dependency Inversion Principle

Yuksek seviyeli modul, dusuk seviyeli modulden bagimli olmamali. Ikisi de soyutlamaya bagimli olmalidir.

```typescript
// WRONG: UserService, MySQLDatabase'e dogrudan bagimli
class UserService {
  private db = new MySQLDatabase(); // Somut bagimlilik
  async findUser(id: string) { return this.db.query(`SELECT * FROM users WHERE id = ?`, id); }
}

// RIGHT: Abstraction'a bagimli
interface UserRepository {
  findById(id: string): Promise<User | null>;
}
class MySQLUserRepository implements UserRepository { /* ... */ }
class InMemoryUserRepository implements UserRepository { /* ... */ } // Test icin

class UserService {
  constructor(private users: UserRepository) {} // Abstraction'a bagimli
  async findUser(id: string) { return this.users.findById(id); }
}
```

---

## PR Review Checklist

```
[ ] Bir sinif 3+ farkli sorumlulugu yoktur (SRP)
[ ] Yeni feature eklemek icin mevcut sinif degistirilmiyor (OCP)
[ ] Alt siniflar ust sinifin metodlarinda exception firlatmiyor (LSP)
[ ] Interface'ler 5 metoddan kucuk veya odakli (ISP)
[ ] Somut implementasyonlar constructor'da new'lenmek yerine inject edilmis (DIP)
```

---

## Claude Kurallari

1. Bir sinif ayni PR'da hem persistence hem business logic hem de notification iceriyorsa SRP ihlali olarak isaretlenmeli ve refactor onerilmeli.
2. `switch(type)` veya `if(type === '...')` bloklari goruldugunde OCP ihlali sorulmali — polymorphism uygulanabilir mi?
3. Alt sinifin bir parent metodunu `throw new Error('Not supported')` ile override ettigi gorulurse LSP ihlali olarak blokla.
4. 7+ metotlu interface'ler goruldugunde ISP icin bolunme onerisi yapilmali.
5. Constructor icinde `new ConcreteClass()` goruldugunde DIP ihlali — DI container veya factory onerisi yap.
6. Test yazarken mock/stub kullanilabilmesi DIP'in dogru uygulanip uygulanmadiginin testidir — mock yazilmiyorsa somut bagimlilik var demektir.
7. SOLID ihlallerini PR comment olarak yaz, blokla — "nice to have" degil zorunlu duzeltme.
8. Framework-agnostic olmaya calis: SOLID TypeScript, Python, Go, Swift icin de gecerlidir.
