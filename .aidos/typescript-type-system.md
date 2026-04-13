---
id: typescript-type-system
title: TypeScript Advanced Type System
triggers: [typescript, ts, type system, generics, conditional types, mapped types, infer, tsconfig, strict]
domains: [engineering]
taskTypes: [feature, refactor]
weight: 8
---

# TypeScript Advanced Type System

## Temel Prensipler

TypeScript'in type system'i structural typing kullanır (duck typing). `any` kullanımı
type system'i bypass eder — pratikte JavaScript'e dönmek anlamına gelir.

---

## Type Narrowing

Runtime'da tipi daraltmak için control flow analysis kullanılır.

```typescript
// YANLIS — any kullanarak sorundan kaçmak
function process(value: any) {
  return value.toUpperCase(); // runtime error riski
}

// DOGRU — narrowing ile güvenli erişim
function process(value: string | number | null): string {
  if (value === null) return "";
  if (typeof value === "number") return value.toFixed(2);
  return value.toUpperCase(); // burada TypeScript string olduğunu biliyor
}
```

### Narrowing Teknikleri

```typescript
// typeof guard
if (typeof x === "string") { ... }

// instanceof guard
if (x instanceof Date) { ... }

// in operator guard
if ("name" in obj) { ... }

// Truthiness narrowing
if (value) { ... } // null/undefined/0/"" elenir

// Equality narrowing
if (x === null) { ... }
```

---

## Discriminated Unions

`kind` veya `type` field'ı ile tagged union pattern — en güçlü narrowing tekniği.

```typescript
// YANLIS — optional fields ile belirsiz union
interface Shape {
  kind?: string;
  radius?: number;
  width?: number;
  height?: number;
}

// DOGRU — discriminated union
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "rectangle"; width: number; height: number }
  | { kind: "triangle"; base: number; height: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2; // radius güvenli
    case "rectangle":
      return shape.width * shape.height;  // width/height güvenli
    case "triangle":
      return (shape.base * shape.height) / 2;
    // exhaustiveness check: default branch'e gerek yok,
    // TypeScript tüm case'lerin kapsandığını bilir
  }
}
```

### Exhaustiveness Check

```typescript
// never ile tüm case'lerin ele alındığını zorunlu kıl
function assertNever(x: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle": return Math.PI * shape.radius ** 2;
    case "rectangle": return shape.width * shape.height;
    default: return assertNever(shape); // yeni Shape eklenirse compile error
  }
}
```

---

## Utility Types

```typescript
interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  createdAt: Date;
}

// Partial — tüm field'lar optional (update/patch için)
type UserUpdate = Partial<User>;

// Required — tüm field'lar required (DTO validation için)
type UserRequired = Required<User>;

// Pick — belirli field'ları seç (projection için)
type UserSummary = Pick<User, "id" | "name">;

// Omit — belirli field'ları çıkar (response DTO için)
type UserPublic = Omit<User, "role" | "createdAt">;

// Readonly — immutable version
type ImmutableUser = Readonly<User>;

// Record — key-value map tipi
type RolePermissions = Record<User["role"], string[]>;

// Exclude/Extract — union manipulation
type NonAdmin = Exclude<User["role"], "admin">; // "user"
type AdminOnly = Extract<User["role"], "admin">; // "admin"

// ReturnType — fonksiyon dönüş tipini çıkar
async function fetchUser(id: string): Promise<User> { ... }
type FetchResult = Awaited<ReturnType<typeof fetchUser>>; // User
```

---

## Branded Types (Nominal Typing)

Structural typing'in yarattığı "yanlış tip geçme" sorununu çözer.

```typescript
// YANLIS — UserId ve OrderId her ikisi de string,
// yanlışlıkla birbirinin yerine geçebilir
function getOrder(userId: string, orderId: string) { ... }
getOrder(orderId, userId); // HATA: sessizce geçer

// DOGRU — branded types ile nominal typing
declare const __brand: unique symbol;
type Brand<T, B> = T & { readonly [__brand]: B };

type UserId = Brand<string, "UserId">;
type OrderId = Brand<string, "OrderId">;

// Constructor fonksiyonları
const UserId = (id: string): UserId => id as UserId;
const OrderId = (id: string): OrderId => id as OrderId;

function getOrder(userId: UserId, orderId: OrderId) { ... }

const uid = UserId("user-123");
const oid = OrderId("order-456");
getOrder(uid, oid);   // OK
getOrder(oid, uid);   // COMPILE ERROR
```

---

## Const Assertions

```typescript
// YANLIS — string[] çıkarılır, literal tipler kaybolur
const directions = ["north", "south", "east", "west"];
// tip: string[]

// DOGRU — as const ile literal tipler korunur
const directions = ["north", "south", "east", "west"] as const;
// tip: readonly ["north", "south", "east", "west"]

type Direction = typeof directions[number]; // "north" | "south" | "east" | "west"

// Object için as const
const config = {
  endpoint: "https://api.example.com",
  timeout: 5000,
  retries: 3,
} as const;
// tüm değerler literal tip — config.timeout = 4000 → compile error
```

---

## Template Literal Types

```typescript
type EventName = "click" | "focus" | "blur";
type HandlerName = `on${Capitalize<EventName>}`; // "onClick" | "onFocus" | "onBlur"

// Route parametreleri
type Route = "/users/:id" | "/orders/:orderId";
type ExtractParam<T extends string> =
  T extends `${string}/:${infer Param}` ? Param : never;
type RouteParams = ExtractParam<Route>; // "id" | "orderId"
```

---

## Generic Constraints

```typescript
// YANLIS — any kullanarak constraint'ten kaçmak
function getProperty(obj: any, key: any): any {
  return obj[key];
}

// DOGRU — extends ile constraint
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

// Constraint ile generic class
class Repository<T extends { id: string }> {
  findById(id: string): T | undefined { ... }
}
```

---

## any vs unknown vs never

```typescript
// any — type checking'i tamamen devre dışı bırakır (YASAK)
const x: any = "hello";
x.toUpperCase(); // OK
x.nonExistent(); // Compile pass, runtime error

// unknown — tip bilinmiyor ama type-safe (any'nin güvenli alternatifi)
const y: unknown = "hello";
y.toUpperCase();          // COMPILE ERROR — narrowing gerekli
if (typeof y === "string") y.toUpperCase(); // OK

// never — asla oluşmaması gereken tip (exhaustiveness, infinite loop, throw)
function fail(msg: string): never {
  throw new Error(msg); // never döner çünkü hiç bitmez
}
```

---

## Type Predicates (User-Defined Type Guards)

```typescript
// is keyword ile type predicate
function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "name" in value
  );
}

// Kullanım
const data: unknown = await fetchData();
if (isUser(data)) {
  console.log(data.name); // data: User — güvenli erişim
}
```

---

## `noUncheckedIndexedAccess` Tuzaklari

DevOS `tsconfig.json` template'i bu option'i aktive eder — array/object
index erisiminde sonucu `T | undefined` yapar. Guvenli ama bazi siklikla
karsilasilan pattern'lerde kod kirilir.

### Regex `.exec()` destructuring

```typescript
// WRONG — m[1] artik string | undefined
const m = /(\d+)-(\d+)/.exec(input);
if (m) {
  const [, major, minor] = m; // TS: major, minor: string | undefined
  return `${major}.${minor}`;
}
```

```typescript
// RIGHT — explicit fallback (nullish coalescing)
const m = /(\d+)-(\d+)/.exec(input);
if (m) {
  const major = m[1] ?? '';
  const minor = m[2] ?? '';
  return `${major}.${minor}`;
}

// RIGHT (daha modern) — String.prototype.match with groups
const result = input.match(/(?<major>\d+)-(?<minor>\d+)/);
if (result?.groups) {
  return `${result.groups.major}.${result.groups.minor}`;
}
```

### Array ilk eleman erisimi

```typescript
// WRONG
const first = list[0]; // T | undefined
return first.name; // TS error
```

```typescript
// RIGHT
const first = list[0];
if (first === undefined) return null;
return first.name;

// Veya daha kisa
return list[0]?.name ?? null;
```

### `JSON.parse` sonrasi field erisimi

```typescript
// WRONG — parsed is `any`, field erisimi run-time'da bomba
const parsed = JSON.parse(raw);
return parsed.user.email;
```

```typescript
// RIGHT — Zod ile validate et (core/engineering/runtime-validation.md)
import { z } from "zod";
const Schema = z.object({ user: z.object({ email: z.string().email() }) });
const parsed = Schema.parse(JSON.parse(raw));
return parsed.user.email;
```

---

## Claude Kurallari

1. **`any` kullanimi yasaktir.** `unknown` kullan, ardından narrowing veya type predicate ile daralt. Lint rule: `@typescript-eslint/no-explicit-any: error`.

2. **Discriminated union'larda exhaustiveness kontrolü zorunludur.** `default: assertNever(x)` veya tüm case'lerin kapsandığını TypeScript'e kanıtla.

3. **Utility types kullan, aynı type'ı kopyalama.** `UserUpdate` için `Partial<User>` yaz, field'ları tekrar tanımlama.

4. **Branded types'ı ID'ler ve domain primitive'leri için uygula.** `string` olarak bırakılan `UserId`, `OrderId`, `Email` türleri branded olmalı.

5. **`as const` kullan.** Sabit array/object'lerde `as const` ile literal tipler koru — `string[]` değil.

6. **Generic constraint'leri `extends` ile sınırla.** `<T>` yerine `<T extends { id: string }>` — anlamsız generic'ten kaçın.

7. **`ReturnType`, `Awaited`, `Parameters` utility'lerini kullan.** Fonksiyon dönüş tipini tekrar yazmak yerine `ReturnType<typeof fn>` kullan, sync kalma garantisi olur.
