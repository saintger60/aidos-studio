---
id: naming-conventions
title: Naming Conventions
triggers: [naming, naming conventions, variable names, function names, camelcase, snake_case, kebab-case, isim]
domains: [engineering]
taskTypes: [refactor, feature]
weight: 10
---

# Naming Conventions — Evrensel Standartlar

> Iyi isim, yorum gerektirmeyen isimdir. Kod okunurken "neden bu isim?" sorusu soruluyorsa isim yanlistir.

---

## Dil Bazli Temel Kurallar

| Yapisal Unsur | TypeScript/JS | Python | Go | Swift | Rust |
|--------------|---------------|--------|----|-------|------|
| Variable | `camelCase` | `snake_case` | `camelCase` | `camelCase` | `snake_case` |
| Function | `camelCase` | `snake_case` | `camelCase` | `camelCase` | `snake_case` |
| Class/Struct | `PascalCase` | `PascalCase` | `PascalCase` | `PascalCase` | `PascalCase` |
| Interface | `PascalCase` | `Protocol` | `PascalCase` | `Protocol` | `Trait` |
| Constant | `UPPER_SNAKE` | `UPPER_SNAKE` | `PascalCase` | `camelCase` | `UPPER_SNAKE` |
| File | `kebab-case` | `snake_case` | `snake_case` | `PascalCase` | `snake_case` |

---

## Fonksiyonlar — Verb-First Kurali

```typescript
// WRONG: isim-fiil sirasi, eylem belirsiz
function userById(id: string) { ... }
function emailValidation(email: string) { ... }
function dataProcessor(items: Item[]) { ... }

// RIGHT: fiil-nesne sirasi
function getUserById(id: string) { ... }
function validateEmail(email: string) { ... }
function processItems(items: Item[]) { ... }

// Standart fiil sozlugu:
// get*      — async/sync veri alma (getUser, getConfig)
// fetch*    — network/remote cagri (fetchOrders, fetchProfile)
// find*     — arama, null donebilir (findUserByEmail)
// create*   — yeni nesne/kayit olustur (createOrder, createSession)
// update*   — mevcut nesneyi guncelle (updateUserProfile)
// delete/remove* — sil (deleteAccount, removeItem)
// handle*   — event/request isleyici (handleSubmit, handleError)
// is/has/can/should* — boolean don (isLoading, hasPermission)
// validate* — gecerlilik kontrol (validateInput, validateSchema)
// parse*    — string/raw -> typed (parseDate, parseConfig)
// format*   — display icin bicimlendir (formatCurrency, formatDate)
// build*    — complex nesne olustur (buildQuery, buildUrl)
// calculate/compute* — matematik/hesap (calculateTax, computeHash)
```

---

## Boolean Degiskenler — Prefix Kurali

```typescript
// WRONG: Durumu anlamak icin okumak gerekiyor
const loading = true;
const error = false;
const admin = user.role === 'admin';
const subscription = plan !== null;

// RIGHT: Okununca anlam acik
const isLoading = true;
const hasError = false;
const isAdmin = user.role === 'admin';
const hasActiveSubscription = plan !== null;

// Prefix rehberi:
// is*     — mevcut durum (isLoading, isVisible, isDisabled)
// has*    — sahiplik/varlik (hasError, hasChildren, hasPermission)
// can*    — izin/yetenek (canEdit, canDelete, canSubmit)
// should* — karar/politika (shouldRetry, shouldRedirect)
// was*    — gecmis durum (wasModified, wasSent)
// will*   — gelecek durum (willExpire, willRedirect)
```

---

## Magic Numbers — Named Constant Kuralı

```typescript
// WRONG: Magic number — neden 86400? neden 3?
setTimeout(callback, 86400 * 1000);
if (retryCount > 3) throw new Error('Too many retries');
const hash = md5(password).substring(0, 8);

// RIGHT: Anlamli isimler
const ONE_DAY_MS = 86_400_000; // _ separator okunurluğu arttirir
const MAX_RETRY_COUNT = 3;
const HASH_PREVIEW_LENGTH = 8;

setTimeout(callback, ONE_DAY_MS);
if (retryCount > MAX_RETRY_COUNT) throw new MaxRetriesExceeded(retryCount);
const hash = md5(password).substring(0, HASH_PREVIEW_LENGTH);
```

---

## Kisaltma Kurallari

```typescript
// TypeScript/JavaScript kisaltma kurali:
// Bilinen kisaltmalar tamamen buyuk harf — ama YALNIZCA tek basina dururken

// WRONG
class UrlParser { ... }    // URL -> Url yanlis
const userId = req.params.Id; // Id -> ID olmali
function parseHtmlContent() { ... } // Html -> HTML olmali

// RIGHT
class URLParser { ... }
const userID = req.params.id;
function parseHTMLContent() { ... }

// Kabul edilen kisaltmalar (buyuk harf):
// ID, URL, URI, HTTP, HTTPS, API, SQL, HTML, CSS, XML, JSON, UUID, AWS, SDK

// Composite isimler — kisaltma iceride kucuk harf (JavaScript convention'i)
// getUserByID → kabul (bazen gorulur)
// getUserById → tercih edilen (camelCase daha akici)

// Python icin: PEP8 — kisaltmalar ayri tutulmaz, hepsi snake_case
# user_id, parse_html, create_api_client — tamami kucuk
```

---

## Yasak Isimler Katalogu

```typescript
// ASLA kullanilmayacak isimler:

// Cok genel — hicbir anlam tasimaz
const data = await fetchData();     // data ne? user? order? config?
const info = user.getInfo();        // info ne?
const temp = calculate();           // temp ne? neden gecici?
const result = processItems();      // result yerine ne?

// Sifatli ama belirsiz
const newUser = { ... };    // yeni kullanici ne demek? createdUser
const oldData = cache.get();  // eskiData ne? cachedData
const updatedItem = save();   // savedItem

// Tek harf (loop disinda)
const x = getUser();    // YASAK — sadece math.ts, koordinat, index icin
const d = new Date();   // YASAK — date veya today

// Kisaltma sopu
const usrSvc = new UserService();  // userService
const mgr = new Manager();         // manager
const cfg = loadConfig();           // config

// RIGHT cozumler:
const currentUser = await fetchCurrentUser();
const cachedUserList = await cache.get('users');
const createdOrder = await orderService.create(data);
const savedDraft = await draftRepository.save(draft);
```

---

## Sinif ve Interface Isimleri

```typescript
// Siniflar: PascalCase isim (fiil degil)
// WRONG
class UserServiceClass { ... }   // Service zaten service, Class ekleme
class HandlePayment { ... }      // Fiil degil isim olmali
class IUserRepository { ... }    // I prefix Java kalintisi, TypeScript'te kullanma

// RIGHT
class UserService { ... }
class PaymentProcessor { ... }
class UserRepository { ... }     // Interface de User + Repository

// Interface vs Class ayirt etme: TypeScript'te I prefix kullanma
// Type annotation'dan anlasilir:
// interface UserRepository { ... } — interface
// class PostgresUserRepository implements UserRepository { ... } — implementation

// Suffix rehberi:
// *Service    — business logic
// *Repository — data access
// *Controller — HTTP handler
// *Handler    — event/message handler
// *Provider   — React context / dependency
// *Factory    — nesne uretici
// *Builder    — fluent builder
// *Adapter    — dis sistemi sarmala
// *Mapper     — tip donusumu (DTO <-> Domain)
```

---

## Dosya Isimlendirmesi

```
// TypeScript — kebab-case
user-service.ts
user-repository.ts
create-user.dto.ts
user.controller.test.ts

// Python — snake_case
user_service.py
user_repository.py
create_user_dto.py
test_user_controller.py

// Go — snake_case
user_service.go
user_repository.go
user_service_test.go

// Swift — PascalCase
UserService.swift
UserRepository.swift
UserServiceTests.swift
```

---

## Claude Kurallari

1. `data`, `info`, `temp`, `result`, `helper`, `util`, `misc`, `common` degisken/sinif ismi olarak kullanilmasin — spesifik isim talep edilsin.
2. Boolean degiskenler `is/has/can/should` prefixsiz kullanilamaz.
3. Fonksiyonlar verb-first olmali — `userById` degil `getUserById`.
4. Magic number gorulurse named constant tanimlanmasi zorunlu — PR comment olarak belirtilmeli.
5. Kisaltmalar dile gore kurala uygun olmali: TS'de `URL/ID` buyuk, Python'da `url/id` kucuk.
6. `I` prefix (IUserService gibi) TypeScript kodunda kabul edilmez — Java aliskanligi.
7. Tek harfli degisken isimleri (loop ve math disinda) bloklanir.
8. Sinif isimlerinde `Class`, `Manager`, `Handler` suffixleri dikkatli kullanilmali — cok genel oldugunda daha spesifik isim onerilmeli.
