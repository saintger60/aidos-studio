---
id: functional-programming
title: Functional Programming Discipline
triggers: [functional, fp, immutable, pure function, higher order, monad, fp-ts]
domains: [engineering]
taskTypes: [refactor, feature]
weight: 5
---

# Functional Programming Discipline

> FP bir akademik egzersiz degil, daha test edilebilir ve tahmin edilebilir kod yazmanin yoludur.

---

## Pure Functions — Saf Fonksiyonlar

Ayni girdi → ayni cikti. Side effect yok.

```typescript
// WRONG: Pure degil — dis duruma bagimli, mutasyon yapiyor
let taxRate = 0.18;
function calculateTotal(price: number): number {
  taxRate += 0.001; // Side effect: dis degiskeni mutate ediyor
  return price * (1 + taxRate); // Dis state'e bagimli — ayni girdi, farkli cikti
}

// RIGHT: Pure function
function calculateTotal(price: number, taxRate: number): number {
  return price * (1 + taxRate); // Sadece parametreler, her zaman ayni cikti
}

// Pure fonksiyon avantajlari:
// - Test etmek trivial: expect(calculateTotal(100, 0.18)).toBe(118)
// - Memoization guvenli (ayni girdi = ayni cikti)
// - Concurrent/parallel calistirma guvenli
// - Hata ayiklama kolay — input/output yeterli
```

---

## Immutability — Degistirmek Yerine Yeni Olustur

```typescript
// WRONG: Mutation — kim ne zaman degistirdi?
function addItemToCart(cart: Cart, item: Item): Cart {
  cart.items.push(item);                // Orijinal nesne degisiyor
  cart.total += item.price;            // Yan etki
  return cart;
}

// RIGHT: Yeni nesne don
function addItemToCart(cart: Cart, item: Item): Cart {
  return {
    ...cart,
    items: [...cart.items, item],      // Yeni dizi
    total: cart.total + item.price,   // Yeni deger
  };
}

// Derin iç içe nesne — immer kullan (mutasyon gibi yaz, immutable uret)
import { produce } from 'immer';

const newState = produce(state, draft => {
  draft.user.profile.address.city = 'Istanbul'; // Immer immutable kopyayi yapar
});
// state degismedi, newState yeni nesne
```

**Python ornegi:**
```python
# WRONG: Mevcut listeyi degistir
def add_tag(article: dict, tag: str) -> dict:
    article['tags'].append(tag)  # Mutation!
    return article

# RIGHT: Yeni dict don
def add_tag(article: dict, tag: str) -> dict:
    return {**article, 'tags': [*article['tags'], tag]}

# Veya frozenset/tuple kullan — mutasyon imkansiz
tags = frozenset(['tech', 'news'])
new_tags = tags | {'ai'}  # Yeni frozenset, orijinal degismez
```

---

## Referential Transparency

```typescript
// Referentially transparent: Her kullanımda ifadeyi sonucuyla degistirilebilir
const double = (n: number) => n * 2;
// double(5) her zaman 10 — istedigimiz zaman 10 ile degistirebiliriz

// NOT referentially transparent:
const randomMultiplier = () => Math.random() * 2; // Her cagriris farkli

// Praktikte: Pure function = referentially transparent
// Side effect: Logging, IO, DB, network — bunlari ayir
```

---

## Higher-Order Functions

```typescript
// map, filter, reduce — temel toolkit
const orders: Order[] = [...];

// WRONG: Imperative loop
const completedOrders: Order[] = [];
for (const order of orders) {
  if (order.status === 'completed') completedOrders.push(order);
}
let totalRevenue = 0;
for (const order of completedOrders) {
  totalRevenue += order.amount;
}

// RIGHT: Declarative pipeline
const totalRevenue = orders
  .filter(order => order.status === 'completed')
  .map(order => order.amount)
  .reduce((sum, amount) => sum + amount, 0);

// Karmasik pipeline — point-free style
const sumCompletedRevenue = (orders: Order[]) =>
  orders
    .filter(isCompleted)       // Reusable predicate
    .map(getAmount)            // Reusable getter
    .reduce(add, 0);           // Reusable reducer

const isCompleted = (order: Order) => order.status === 'completed';
const getAmount = (order: Order) => order.amount;
const add = (a: number, b: number) => a + b;
```

---

## Function Composition

```typescript
// compose: Sagdan sola calisir — f(g(x))
// pipe: Soldan saga calisir — okunmasi daha kolay

const pipe = (...fns: Function[]) => (x: unknown) => fns.reduce((v, f) => f(v), x);

const processOrder = pipe(
  validateOrder,           // Order → ValidatedOrder
  calculateTax,            // ValidatedOrder → PricedOrder
  applyDiscount,           // PricedOrder → DiscountedOrder
  formatForPayment,        // DiscountedOrder → PaymentPayload
);

const payload = processOrder(rawOrder);

// Her adim pure, test edilebilir, birbirinden bagimsiz
it('validateOrder rejects missing email', () => {
  expect(() => validateOrder({ ...order, email: '' })).toThrow();
});
```

---

## Ne Zaman FP Tercih Edilmeli?

```typescript
// BUSINESS LOGIC — HER ZAMAN FP
// Pure fonksiyonlar: Test edilebilir, paralel calistirilabilir, debug kolay

// YANLIS:
class DiscountService {
  private discountRate = 0;
  applyDiscount(price: number): number {
    this.discountRate = this.getRate(); // Hidden state mutation
    return price * (1 - this.discountRate);
  }
}

// DOGRU: Pure, immutable
const applyDiscount = (price: number, rate: number): number => price * (1 - rate);
const premiumDiscount = (price: number) => applyDiscount(price, 0.1);

// DATA TRANSFORMATIONS — HER ZAMAN FP
// YANLIS:
function processUsers(users: User[]): ProcessedUser[] {
  for (let i = 0; i < users.length; i++) {
    users[i].score = calculateScore(users[i]); // Mutation
    users[i].formatted = formatName(users[i]); // Mutation
  }
  return users;
}
// DOGRU:
const processUsers = (users: User[]): ProcessedUser[] =>
  users.map(user => ({
    ...user,
    score: calculateScore(user),
    formatted: formatName(user),
  }));

// UI STATE UPDATES — HER ZAMAN FP (React, Redux)
// React state: Never mutate
// YANLIS:
setState(prev => { prev.count++; return prev; }); // Referans ayni — React re-render etmez
// DOGRU:
setState(prev => ({ ...prev, count: prev.count + 1 }));
```

---

## Ne Zaman Imperative OK?

```typescript
// I/O (file, network, database) — yan etki zorunlu
async function saveUser(user: User): Promise<void> {
  await db.insert(user); // Pure degil ama zorunlu side effect
}

// Performance-critical loops — hot path
// Array.reduce her iterasyonda closure — V8 optimization zorlasiyor
// For loop tercih et (benchmark ile karar ver)
function sumLargeArray(nums: number[]): number {
  let sum = 0;
  for (let i = 0; i < nums.length; i++) sum += nums[i]; // Imperative ama hizli
  return sum;
}

// Sistem programlama — pointer, bellek yonetimi
// Veri yapisi implementasyonu — linked list, tree traversal
```

---

## Side Effect Isolation Pattern

```typescript
// Pure core, impure shell — "functional core, imperative shell"

// PURE CORE: Business logic
function processRefund(order: Order, reason: RefundReason): RefundResult {
  if (differenceInDays(new Date(), order.createdAt) > 30) {
    return { type: 'rejected', message: 'Outside refund window' };
  }
  const amount = reason === 'defective' ? order.total : order.total * 0.5;
  return { type: 'approved', amount, newBalance: order.balance - amount };
}

// IMPURE SHELL: Side effects (DB, email, audit log)
async function handleRefundRequest(orderId: string, reason: RefundReason): Promise<void> {
  const order = await db.orders.findById(orderId); // Impure: IO
  const result = processRefund(order, reason);     // Pure: logic
  if (result.type === 'approved') {
    await db.orders.update(orderId, { balance: result.newBalance }); // Impure: IO
    await emailService.sendRefundConfirmation(order.email, result.amount); // Impure: IO
  }
  await auditLog.record({ orderId, result }); // Impure: IO
}

// Avantaj: processRefund() test edilmesi trivial — DB mock yok
```

---

## Result/Maybe Hell'den Kacis — flatMap

```typescript
// Maybe (Option) chaining — flatMap ile
type Option<T> = { some: true; value: T } | { some: false };
const none: Option<never> = { some: false };
const some = <T>(value: T): Option<T> => ({ some: true, value });

// Zincirleme icin flatMap:
function flatMapOption<T, U>(opt: Option<T>, fn: (val: T) => Option<U>): Option<U> {
  return opt.some ? fn(opt.value) : none;
}

// Kullanim:
const userCity = flatMapOption(
  flatMapOption(
    findUser(userId),
    user => findProfile(user.profileId),
  ),
  profile => profile.city ? some(profile.city) : none,
);

// fp-ts kullanimini tercih et (production):
import { pipe } from 'fp-ts/function';
import * as O from 'fp-ts/Option';

const userCity = pipe(
  findUser(userId),
  O.chain(user => findProfile(user.profileId)),
  O.chain(profile => O.fromNullable(profile.city)),
);
```

---

## TypeScript — fp-ts ve Effect-TS

```typescript
// Effect-TS: Hata yonetimi + async + dependency injection
import { Effect, pipe } from 'effect';

const getUser = (id: string) =>
  Effect.tryPromise({
    try: () => db.findUser(id),
    catch: (err) => new DatabaseError(err),
  });

const program = pipe(
  getUser('user-123'),
  Effect.flatMap(user => sendEmail(user.email)),
  Effect.catchTag('DatabaseError', err =>
    Effect.logError('DB failed').pipe(Effect.zipRight(Effect.fail(err)))
  ),
);

await Effect.runPromise(program);
```

---

## Claude Kurallari

1. Service metodlari `this.state` mutate ediyorsa pure function refactor onerisi yapilmali.
2. Business logic (hesaplama, validasyon, donusum) pure function olmali — IO ile karistirilmamali.
3. `array.push()`, `object.property = value` data pipeline icinde gorulurse immutable alternatif onerilmeli.
4. React state dogrudan mutasyonu (`prev.items.push(...)`) bloklanmali — yeni nesne/dizi zorunlu.
5. Karmasik pipe/compose zinciri yerine her adimi ayri, isimlendirilmis fonksiyona cikarma onerisi yap.
6. "Functional core, imperative shell" pattern'i yeni servis yazilirken onerilen mimari olmali.
7. `for` loop yerine `map/filter/reduce` tercih edilmeli — performans critical durumda benchmark ile geri donulebilir.
8. `fp-ts` veya `Effect` kullanimindan once team'in hazir olup olmadigi sorulmali — ogrenme egrisi yuksek.
