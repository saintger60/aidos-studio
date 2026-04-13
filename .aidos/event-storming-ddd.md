---
id: event-storming-ddd
title: Event Storming + DDD
triggers: [ddd, domain driven, event storming, aggregate, bounded context, domain model, ubiquitous language]
domains: [engineering, backend]
taskTypes: [discovery, design]
weight: 6
---

# Event Storming + Domain Storytelling + Aggregate Design

## Neden DDD?

Karmaşık domain'i anlamak için **paylaşılan dil** gerekli.
"Order" kelimesi satışta "sipariş", muhasebede "fatura satırı", depoda "pick list"
olabilir. Shared language olmadan her takım kendi modelini kurar → kaos.

Domain-Driven Design (Eric Evans 2003, Vaughn Vernon 2013) bunu çözer.

## Ubiquitous Language

- Domain uzmanlarıyla **birebir** kullanılan terimler
- **Kodda da** aynı kelime geçer (class, method, variable)
- Dokumanda da, toplantıda da, testte de

```typescript
// WRONG — kod "teknik" dil, iş birimi "sipariş"
class OrderRecord {
  processData() { ... }
  flipStatusFlag() { ... }
}

// RIGHT — ubiquitous language: domain uzmanı "kargoya çıkar" diyor
class Order {
  ship(courier: Courier): ShipmentCreated { ... }
  cancel(reason: CancellationReason): OrderCancelled { ... }
}
```

## Bounded Context

Bir modelin geçerli olduğu **açık sınır**.
"Order" kelimesi Sales context'te farklı, Fulfillment context'te farklı olabilir.

### Context Map türleri (Evans)

- **Shared Kernel** — küçük paylaşılan model (tehlikeli, minimize et)
- **Customer / Supplier** — upstream / downstream, supplier öncelik veriyor
- **Conformist** — downstream upstream'i olduğu gibi kabul ediyor
- **Anti-Corruption Layer (ACL)** — dış model çevrilir, içeri bozulmamış girer
- **Open Host Service** — upstream genel API yayınlar
- **Published Language** — ortak format (event schema)

## Event Storming (Alberto Brandolini)

Çok hızlı (big picture 2 saat), düşük maliyetli domain discovery tekniği.

### Notasyon (post-it renkleri)

- Turuncu → **Domain Event** (past tense: "Order Placed")
- Mavi → **Command** ("Place Order")
- Sarı → **Actor** (Customer, Warehouse Clerk)
- Pembe → **External System** (Payment Gateway)
- Mor → **Policy** ("When order placed, reserve stock")
- Açık sarı → **Aggregate** (consistency boundary)
- Kırmızı → **Problem / Hotspot** — sonra konuş

### Seviyeler

1. **Big Picture** — tüm business timeline, hotspot avı
2. **Process Level** — bir subsystem derin
3. **Design Level** — aggregate + command + event kodlamaya hazır

### Timeline

Soldan sağa akar. Domain event'leri sıralanınca missing piece'ler ortaya çıkar.

## Domain Storytelling (Stefan Hofer)

Piktografik notasyon. Domain expert story anlatır, modeler çizer.

```
[Customer] --(places)--> [Order] --(contains)--> [Items]
    |                         |
  email                      [Sales Clerk]
```

- **Actor** (insan figürü)
- **Work object** (nesne)
- **Activity** (ok + fiil)
- **Annotation** (not)

Event Storming'in daha sakin, hikaye-odaklı alternatifi. İkisi tamamlayıcı.

## Aggregate Design (Vaughn Vernon 4 kuralı)

### Kural 1 — Aggregate'leri küçük tasarla

```typescript
// WRONG — god aggregate
class Order {
  items: OrderItem[];
  customer: Customer;       // tüm profil dahil
  warehouse: Warehouse;     // depo bilgisi dahil
  invoices: Invoice[];      // tüm fatura geçmişi
  shippingEvents: ShipEvent[];
  // ... bir kayıt 5MB, opt. locking her değişiklikte çakışıyor
}

// RIGHT — küçük aggregate, ID referansları
class Order {
  orderId: OrderId;
  customerId: CustomerId;   // ref only
  items: OrderItem[];       // value object, aggregate içi
  status: OrderStatus;
  totalMinor: bigint;
  // Warehouse, Invoice, Shipping → ayrı aggregate
}
```

### Kural 2 — Diğer aggregate'e **sadece ID** ile referans ver

```typescript
// WRONG — direkt object reference, transaction spreading
order.customer.incrementLoyalty(); // başka aggregate mutate ediliyor

// RIGHT — ID + event ile eventual consistency
events.publish(new OrderPlaced({
  orderId: order.orderId,
  customerId: order.customerId,
  totalMinor: order.totalMinor,
}));
// CustomerService OrderPlaced'ı dinler, loyalty'yi kendi tx'inde update eder
```

### Kural 3 — Aggregate'ler arası **eventual consistency**

Tek DB transaction'da birden fazla aggregate yazmaya çalışma.
İhtiyaç varsa: aynı aggregate'in parçası olabilirler mi sor.

### Kural 4 — Consistency sınırı **aggregate içinde**

Invariant: "Order'ın toplamı item'ların toplamına eşit" — aggregate içinde
korunur, transactional olarak.

```typescript
class Order {
  private constructor(
    private readonly id: OrderId,
    private items: OrderItem[],
    private totalMinor: bigint,
  ) {}

  addItem(item: OrderItem): void {
    // Invariant: max 100 item per order
    if (this.items.length >= 100) {
      throw new DomainError("Max 100 items per order");
    }
    this.items.push(item);
    this.totalMinor += item.lineTotalMinor;
    // status invariant: draft değilse item eklenmez
    if (this.status !== "draft") throw new DomainError("Order locked");
  }
}
```

## Commands / Events / Queries (CQRS)

- **Command** — istek (side-effect üretir). "PlaceOrder"
- **Event** — olgu (past tense). "OrderPlaced"
- **Query** — veri çekme (side-effect yok). "getOrderById"

Command handler domain logic çalıştırır → event emit eder.

## E-Commerce Bounded Contexts Örneği

```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│   Catalog   │   │     Cart    │   │  Ordering   │
│ Product,SKU │──▶│ Cart,Line   │──▶│ Order,Payment│
└─────────────┘   └─────────────┘   └─────────────┘
                                         │
                                         ▼
                  ┌─────────────┐   ┌─────────────┐
                  │  Shipping   │   │   Billing   │
                  │ Shipment    │   │  Invoice    │
                  └─────────────┘   └─────────────┘
```

Her context kendi DB'si, kendi modeli. Aralarında event ile konuşur.

## Ters Örnek

```
WRONG: tek "Order" class 50 method, 30 field, her servis mutate ediyor
  → Değişiklik korkusu
  → Test imkansız
  → Opt. locking deadlock'ı

RIGHT: Bounded context haritası + küçük aggregate + event-driven sync
  → Takım otonomisi
  → Test edilebilir domain model
  → Ubiquitous language paylaşılıyor
```

## Claude Kurallari

- Kod içinde **ubiquitous language** kullan — domain terimini değiştirme
- Aggregate küçük tasarla — şüphede sen haklı, ayır
- Aggregate'ler arası **sadece ID** referansı — direct object YOK
- Tek transaction'da **bir aggregate** yaz — diğerine event ile ulaş
- Invariant'ları aggregate içinde kod olarak ifade et (exception throw)
- Domain event isimleri **past tense** ("OrderPlaced", "PaymentFailed")
- Command isimleri **imperative** ("PlaceOrder", "CancelShipment")
- Bounded context sınırını çiz — context map dokumante et
- Event Storming workshop sonucunu kod'a **aynen** yansıt
- Anti-Corruption Layer ile dış modelleri iç model'e çevir (doğrudan bağlama)
