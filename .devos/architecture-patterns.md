---
id: architecture-patterns
title: Architecture Patterns Deep
triggers: [architecture patterns, hexagonal, clean architecture, cqrs, event sourcing, layered, ports adapters]
domains: [backend, engineering]
taskTypes: [discovery, refactor]
weight: 8
---

# Architecture Patterns Deep

## Hexagonal Architecture (Ports & Adapters)

Domain logic'i I/O detaylarından ayırır. Test edilebilirlik ve değişime karşı direnç.

```
          ┌─────────────────────────────┐
          │         ADAPTERS            │
          │  ┌───────┐   ┌───────────┐  │
HTTP  ──→ │  │ REST  │   │  GraphQL  │  │
          │  └───┬───┘   └─────┬─────┘  │
          │      └──────┬──────┘        │
          │   ┌──────────▼──────────┐   │
          │   │   PORTS (Interfaces) │   │
          │   └──────────┬──────────┘   │
          │         ┌────▼────┐         │
          │         │ DOMAIN  │         │ ← Hiç dışarıya bağımlı değil
          │         └────┬────┘         │
          │   ┌──────────▼──────────┐   │
          │   │   PORTS (Interfaces) │   │
          │   └──────────┬──────────┘   │
          │  ┌───┴───┐   ┌─────┴─────┐  │
          │  │  DB   │   │   Redis   │  │
          │  └───────┘   └───────────┘  │
          └─────────────────────────────┘
```

```typescript
// YANLIS — domain doğrudan infraya bağımlı
class OrderService {
  async createOrder(dto: CreateOrderDto): Promise<Order> {
    const user = await prisma.user.findById(dto.userId); // infra bağımlılığı
    const order = await prisma.order.create({ ... });    // infra bağımlılığı
    await redis.publish("order.created", order);         // infra bağımlılığı
    return order;
  }
}

// DOGRU — port (interface) tanımla, adapter inject et
// ports/user.repository.ts
interface UserRepository {
  findById(id: string): Promise<User | null>;
}

// ports/order.repository.ts
interface OrderRepository {
  create(order: NewOrder): Promise<Order>;
}

// ports/event.publisher.ts
interface EventPublisher {
  publish(event: string, data: unknown): Promise<void>;
}

// domain/order.service.ts — sadece port'lara bağımlı
class OrderService {
  constructor(
    private users: UserRepository,     // interface
    private orders: OrderRepository,   // interface
    private events: EventPublisher,    // interface
  ) {}

  async createOrder(dto: CreateOrderDto): Promise<Order> {
    const user = await this.users.findById(dto.userId);
    if (!user) throw new UserNotFoundError(dto.userId);
    const order = await this.orders.create({ userId: user.id, ... });
    await this.events.publish("order.created", order);
    return order;
  }
}

// adapters/prisma.user.repository.ts — adapter implements port
class PrismaUserRepository implements UserRepository {
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }
}

// Test'te fake adapter
class FakeUserRepository implements UserRepository {
  constructor(private users: User[] = []) {}
  async findById(id: string): Promise<User | null> {
    return this.users.find(u => u.id === id) ?? null;
  }
}
```

---

## Anti-Corruption Layer (ACL)

Legacy/external sistem entegrasyonunda domain'i kirletmez.

```typescript
// Harici ödeme sistemi — kendi model yapısı var
// PaymentGateway döner: { txn_ref: string, amt_cents: number, stat: "ok" | "fail" }

// YANLIS — dışarının modelini domain'e sızdır
class PaymentService {
  async charge(userId: string, amount: number) {
    const result = await gateway.charge({ uid: userId, amt_cents: amount * 100 });
    if (result.stat !== "ok") throw new Error(result.err_msg); // external model
    await db.payments.create({ txnRef: result.txn_ref }); // external naming
  }
}

// DOGRU — ACL: translate et, domain modelini koru
// acl/payment.gateway.acl.ts
class PaymentGatewayACL {
  constructor(private gateway: ExternalPaymentGateway) {}

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    const response = await this.gateway.charge({
      uid: request.userId,
      amt_cents: Math.round(request.amountCents),
    });

    // External model → Domain model translate et
    if (response.stat !== "ok") {
      throw new PaymentFailedError(response.err_msg ?? "Unknown payment error");
    }

    return {
      transactionId: response.txn_ref,
      status: "succeeded",
      amountCents: response.amt_cents,
    };
  }
}

// Domain service — sadece domain modelini görür
class PaymentService {
  constructor(private paymentGateway: PaymentGatewayACL) {}

  async charge(userId: string, amountCents: number): Promise<Payment> {
    const result = await this.paymentGateway.charge({ userId, amountCents });
    return this.createPaymentRecord(result);
  }
}
```

---

## Strangler Fig Pattern

Legacy sistemi aşamalı olarak değiştirir. Big-bang rewrite riski yok.

```
Mevcut durum:        Geçiş:               Son durum:
                     ┌──────────┐
HTTP → [LEGACY]      │  Router  │          HTTP → [NEW]
                     └────┬─────┘
                     ┌────┴─────┐
                     │          │
                   [NEW]    [LEGACY]
                   (yeni     (eski
                   route'lar) route'lar)
```

```typescript
// Strangler Fig Router — feature flag ile aşamalı migration
class StranglerFigRouter {
  constructor(
    private legacy: LegacyApp,
    private newApp: NewApp,
    private featureFlags: FeatureFlags,
  ) {}

  async handleRequest(req: Request): Promise<Response> {
    const route = parseRoute(req);

    // Migrate edilmiş route'ları yeni sisteme yönlendir
    if (await this.featureFlags.isEnabled(`new-${route.name}`)) {
      return this.newApp.handle(req);
    }

    // Henüz migrate edilmemişleri legacy'e gönder
    return this.legacy.handle(req);
  }
}

// Migration adımları:
// 1. /api/v2/users → new system (feature flag: new-users)
// 2. /api/v2/orders → new system (feature flag: new-orders)
// 3. Tüm route'lar migrate → legacy decommission
```

---

## Event-Driven Architecture

```typescript
// Domain event — ne olduğunu ifade eder (geçmiş zaman)
interface OrderPlacedEvent {
  eventType: "order.placed";
  eventId: string;
  occurredAt: Date;
  payload: {
    orderId: string;
    userId: string;
    items: OrderItem[];
    totalCents: number;
  };
}

// Event-first domain service
class OrderService {
  async placeOrder(command: PlaceOrderCommand): Promise<void> {
    const order = Order.create(command); // domain logic
    await this.orderRepo.save(order);

    // Domain event yayınla
    await this.eventBus.publish<OrderPlacedEvent>({
      eventType: "order.placed",
      eventId: generateId(),
      occurredAt: new Date(),
      payload: {
        orderId: order.id,
        userId: command.userId,
        items: order.items,
        totalCents: order.totalCents,
      },
    });
    // OrderService başka servisleri bilmez — loose coupling
  }
}

// Subscribers bağımsız handle eder
eventBus.subscribe("order.placed", async (event: OrderPlacedEvent) => {
  await inventoryService.reserveItems(event.payload.items);
});

eventBus.subscribe("order.placed", async (event: OrderPlacedEvent) => {
  await emailService.sendConfirmation(event.payload.userId, event.payload.orderId);
});
```

---

## CQRS (Command Query Responsibility Segregation)

```typescript
// Write model (Command side) — normalize, ACID
// Read model (Query side) — denormalize, hızlı read

// Command — write side
interface PlaceOrderCommand {
  readonly type: "PlaceOrder";
  readonly userId: string;
  readonly items: { productId: string; quantity: number }[];
}

class OrderCommandHandler {
  async handle(cmd: PlaceOrderCommand): Promise<void> {
    const order = await Order.create(cmd); // domain logic + validation
    await this.orderRepo.save(order);      // normalized DB write
    await this.eventBus.publish(new OrderPlacedEvent(order));
  }
}

// Query — read side (denormalized view)
interface OrderSummaryQuery {
  readonly type: "GetOrderSummary";
  readonly userId: string;
}

class OrderQueryHandler {
  async handle(query: OrderSummaryQuery): Promise<OrderSummaryView[]> {
    // Denormalized view — JOIN yok, tek tablo read
    return this.readDb.orderSummaries.findByUser(query.userId);
  }
}

// Read model'i event ile güncelle
eventBus.subscribe("order.placed", async (event: OrderPlacedEvent) => {
  await readDb.orderSummaries.upsert({
    orderId: event.payload.orderId,
    userId: event.payload.userId,
    status: "placed",
    totalCents: event.payload.totalCents,
    placedAt: event.occurredAt,
  });
});
```

---

## Event Sourcing

```typescript
// State'i event stream'den türet — mutable state yok
interface OrderEvent {
  type: "OrderPlaced" | "OrderShipped" | "OrderCancelled";
  orderId: string;
  occurredAt: Date;
  data: unknown;
}

class Order {
  private events: OrderEvent[] = [];

  // Tüm event'leri replay ederek state'i yeniden oluştur
  static fromEvents(events: OrderEvent[]): Order {
    const order = new Order();
    events.forEach(e => order.apply(e));
    return order;
  }

  private apply(event: OrderEvent): void {
    switch (event.type) {
      case "OrderPlaced":
        this.status = "placed";
        this.items = (event.data as any).items;
        break;
      case "OrderShipped":
        this.status = "shipped";
        this.shippedAt = event.occurredAt;
        break;
      case "OrderCancelled":
        this.status = "cancelled";
        break;
    }
  }
}
```

---

## Outbox Pattern

Transactional event publishing — event kaybetmeme garantisi.

```typescript
// YANLIS — DB ve event publish ayrı işlem → biri başarılı diğeri fail edebilir
async function createOrder(dto: CreateOrderDto): Promise<void> {
  await db.orders.create(dto);                              // OK
  await eventBus.publish("order.created", dto);             // FAIL → event kayboldu!
}

// DOGRU — Outbox pattern: event'i aynı transaction ile yaz
async function createOrder(dto: CreateOrderDto): Promise<void> {
  await db.transaction(async (trx) => {
    const order = await trx.orders.create(dto);
    await trx.outbox.create({                              // aynı transaction
      eventType: "order.created",
      payload: JSON.stringify(order),
      status: "pending",
      createdAt: new Date(),
    });
  });
  // Transaction commit → hem order hem outbox kaydı atomik
}

// Background worker: outbox'ı tara, event yayınla, sil
async function processOutbox(): Promise<void> {
  const pending = await db.outbox.findMany({ status: "pending", limit: 100 });
  await Promise.all(
    pending.map(async entry => {
      await eventBus.publish(entry.eventType, JSON.parse(entry.payload));
      await db.outbox.markProcessed(entry.id);
    })
  );
}
```

---

## Claude Kurallari

1. **Domain code hiçbir zaman direkt ORM/HTTP client/Redis import etmez.** Tüm I/O erişimi port interface'leri üzerinden geçmeli — `prisma`, `axios`, `redis` domain katmanında görünmez.

2. **External sistem entegrasyonlarında ACL zorunludur.** 3rd party API veya legacy sistem response'ları domain modeline direkt map edilemez — ACL translator class yazılmalı.

3. **Event isimlerinde geçmiş zaman kullanılır.** `order.created`, `user.registered`, `payment.failed` — imperative değil (`create.order` değil).

4. **Event publishing için Outbox pattern kullanılır.** `eventBus.publish()` DB transaction'ının dışında olmaz — atomik outbox kaydı ile event kaybı önlenir.

5. **CQRS uygulandığında read model ayrı tablo/view olmalıdır.** Read handler write tablosuna JOIN yapmamalı — denormalized read model event'ler ile güncellenmelidir.

6. **Strangler Fig migration'larında feature flag zorunludur.** Hard code route değiştirme değil — feature flag ile aşamalı geçiş ve rollback imkânı sağlanmalı.

7. **Hexagonal architecture'da test'ler fake adapter kullanır.** `FakeUserRepository`, `InMemoryEventPublisher` gibi in-memory adapter'larla unit test — DB bağlantısı gerekmez.
