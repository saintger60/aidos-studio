---
id: message-queue-protocol
title: Message Queue Protocol
triggers: [message queue, rabbitmq, sqs, kafka, nats, pubsub, pub/sub, amqp, broker]
domains: [backend, infrastructure]
taskTypes: [feature, infra-setup]
weight: 7
---

# Message Queue Protocol

## Araç Seçimi

| Araç | Kullanım |
|------|---------|
| **Kafka** | High-throughput, event sourcing, log compaction, replay |
| **RabbitMQ** | Complex routing, task queue, RPC pattern |
| **SQS/SNS** | AWS-native, serverless, managed, fan-out |
| **Redis Streams** | Low-latency, simple queue, single-region |

## Pub/Sub Pattern

```typescript
// Kafka producer (kafkajs)
import { Kafka } from 'kafkajs';

const kafka = new Kafka({ clientId: 'order-service', brokers: ['kafka:9092'] });
const producer = kafka.producer({ idempotent: true });  // exactly-once semantics

await producer.send({
  topic: 'order.created',
  messages: [{
    key: order.id,         // partition key — aynı order aynı partition'a
    value: JSON.stringify({
      eventType: 'order.created',
      eventId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: order,
    }),
    headers: { correlationId: requestContext.correlationId },
  }],
});
```

## Idempotent Consumer

```typescript
// Her consumer idempotent olmalı — aynı event birden fazla işlenebilir
async function handleOrderCreated(event: OrderCreatedEvent) {
  // Idempotency key ile duplicate check
  const processed = await redis.set(
    `event:processed:${event.eventId}`,
    '1',
    'EX', 86400,  // 24 saat TTL
    'NX'          // sadece yoksa set et
  );

  if (!processed) {
    logger.info('Duplicate event, skipping', { eventId: event.eventId });
    return;
  }

  await processOrder(event.payload);
}
```

## Dead Letter Queue (DLQ)

```typescript
// SQS DLQ konfigürasyonu
const queue = new sqs.Queue(this, 'OrderQueue', {
  deadLetterQueue: {
    queue: new sqs.Queue(this, 'OrderDLQ', {
      retentionPeriod: Duration.days(14),
    }),
    maxReceiveCount: 3,  // 3 başarısız deneme → DLQ
  },
  visibilityTimeout: Duration.seconds(30),
});
```

```typescript
// DLQ processor — alert + replay
async function processDLQ() {
  const messages = await sqs.receiveMessage({ QueueUrl: DLQ_URL, MaxNumberOfMessages: 10 });
  for (const msg of messages.Messages || []) {
    logger.error('DLQ message', { body: msg.Body, messageId: msg.MessageId });
    await alerting.notify('DLQ_MESSAGE', msg);
    // Manuel inceleme sonrası: replay veya discard
  }
}
```

## Event Schema ve Versioning

```typescript
// CloudEvents spec uyumlu envelope
interface CloudEvent<T> {
  specversion: '1.0';
  id: string;           // UUID — idempotency key
  type: string;         // 'com.example.order.created'
  source: string;       // '/order-service'
  time: string;         // ISO 8601
  datacontenttype: 'application/json';
  dataschema?: string;  // schema registry URL
  data: T;
}

// Schema evolution: additive-only değişiklik backwards-compatible
// Breaking change → yeni event type: 'order.created.v2'
```

## Event Sourcing

```typescript
// Event store — append-only
interface OrderEvent {
  aggregateId: string;
  sequenceNumber: number;  // optimistic concurrency
  eventType: string;
  payload: unknown;
  timestamp: Date;
}

// State reconstruction from events
async function getOrderState(orderId: string): Promise<Order> {
  const events = await eventStore.getEvents(orderId);
  return events.reduce(applyEvent, initialOrderState);
}
```

## Retry ve Backoff

```typescript
// Exponential backoff ile retry
const retryPolicy = {
  maxAttempts: 5,
  backoff: {
    type: 'exponential',
    initialDelay: 1000,   // 1s
    maxDelay: 30000,      // 30s
    multiplier: 2,
  },
};
// Delays: 1s, 2s, 4s, 8s, 16s → DLQ
```

## Monitoring

- Consumer lag: Kafka → `kafka_consumergroup_lag` Prometheus metric
- DLQ depth: alert threshold = 0 (her DLQ mesajı alert)
- Message processing rate: RPS + error rate
- End-to-end latency: producer timestamp → consumer processed timestamp

---

## Claude Kurallari

1. Consumer mutlaka idempotent olmalı — aynı mesajı iki kez işlemek zararsız olmalı.
2. Event schema değişikliğinde additive-only → breaking change için yeni topic/type.
3. DLQ'ya düşen mesaj = actionable alert — sessizce yutma.
4. Kafka producer `idempotent: true` zorunlu — duplicate mesaj gönderimi önle.
5. Event envelope'da `eventId` zorunlu — idempotency ve tracing için.
6. Consumer group rebalance sırasında at-least-once garantisi — consumer idempotent olmalı.
7. Message payload 1MB'ı aşarsa reference pattern kullan (ID gönder, S3'ten al).
