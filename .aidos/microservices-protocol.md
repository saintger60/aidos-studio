---
id: microservices-protocol
title: Microservices Protocol
triggers: [microservices, monolith, service decomposition, bounded context, distributed, saga]
domains: [backend, infrastructure]
taskTypes: [discovery, infra-setup]
weight: 7
---

# Microservices Protocol

## Servis Ayrıştırma Kriterleri

Bir servisi ne zaman ayır:
- Bağımsız deploy edilebilir olmalı (farklı release cycle)
- Farklı ölçekleme gereksinimi
- Farklı teknoloji stack gerektirir
- Açıkça ayrı bounded context

Erken ayrıştırma: "Distributed monolith" riskini artırır. Önce modüler monolith.

## Bounded Context ve DDD

```
// E-ticaret örneği — bounded context sınırları
Order Context:     OrderId, Product(id, price, name)
Catalog Context:   ProductId, Category, Description, Inventory
Payment Context:   PaymentId, Amount, Currency, OrderId
Shipping Context:  ShipmentId, Address, TrackingNumber, OrderId
```

- Context'ler arası shared entity yok — her context kendi modelini tanımlar
- Bir context diğerinin DB'sine doğrudan erişemez
- Integration event'ler ile context'ler arası sync

## Servisler Arası İletişim

### Sync (HTTP/gRPC)
```typescript
// gRPC tercih — type-safe, binary, bidirectional stream
// HTTP kullanıyorsan OpenAPI spec zorunlu

// İyi: idempotent GET
const user = await userService.getUser({ userId });

// Kotu: kritik akışta sync chain
// order → payment → inventory → shipping (tüm servisler ayakta olmalı)
```

### Async (Event-Driven)
```typescript
// Kritik akışlar için async + saga pattern
// OrderService event publish eder
await eventBus.publish('order.created', {
  orderId: order.id,
  userId: order.userId,
  items: order.items,
  correlationId: requestId,  // distributed tracing için
});

// PaymentService kendi subscribe eder
eventBus.subscribe('order.created', async (event) => {
  await processPayment(event);
});
```

Kural: Bir işlem için 2'den fazla sync servis chain'i → async yap.

## Data Ownership

- Her servis kendi DB'sine sahip — başka servis doğrudan erişemez
- DB per service: ayrı schema veya ayrı instance
- Shared DB: geçici çözüm — migration planı hazırla

```
UserService   → users_db (PostgreSQL)
OrderService  → orders_db (PostgreSQL)
CatalogService → catalog_db (PostgreSQL + Elasticsearch)
SessionService → session_store (Redis)
```

## Saga Pattern (Distributed Transaction)

```typescript
// Choreography-based saga — event chain
// 1. OrderService: order.created
// 2. PaymentService: payment.processed OR payment.failed
// 3a. (success) InventoryService: inventory.reserved
// 3b. (failure) OrderService: order.cancelled (compensating transaction)

// Her adım compensating transaction ile tersine çevrilebilir olmalı
```

## API Gateway Pattern

```yaml
# Dış dünyaya tek giriş noktası
routes:
  - path: /api/users
    service: user-service:3001
  - path: /api/orders
    service: order-service:3002
    middleware: [auth, rate-limit]
  - path: /api/catalog
    service: catalog-service:3003
    middleware: [cache]
```

## Service Discovery

```yaml
# Kubernetes: DNS-based service discovery
# service-name.namespace.svc.cluster.local
env:
  - name: USER_SERVICE_URL
    value: http://user-service.production.svc.cluster.local:3001
```

## Health Check Standartları

```typescript
// Her servis /health endpoint'i sağlamalı
app.get('/health', async (req, res) => {
  const dbOk = await checkDbConnection();
  const cacheOk = await checkRedisConnection();
  const status = dbOk && cacheOk ? 'healthy' : 'degraded';
  res.status(status === 'healthy' ? 200 : 503).json({
    status,
    version: process.env.APP_VERSION,
    checks: { db: dbOk, cache: cacheOk },
  });
});
```

---

## Claude Kurallari

1. Yeni servis oluşturmadan önce modüler monolith'e ekleyip ekleyemeyeceğini sorgula.
2. Servisler arası doğrudan DB erişimi yasak — API veya event kullan.
3. Sync servis chain 2'yi aşarsa async/event-driven mimariye geç.
4. Her servisin bağımsız deploy edilebilir CI/CD pipeline'ı olmalı.
5. Distributed transaction için saga pattern — 2PC kullanma.
6. Service discovery hard-coded IP ile yapma — DNS/service registry kullan.
7. Her servis `/health` ve `/ready` endpoint'lerini expose etmeli.
