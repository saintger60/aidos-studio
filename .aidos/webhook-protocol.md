---
id: webhook-protocol
title: Webhook Protocol
triggers: [webhook, callback, webhook signature, hmac, retry, idempotent webhook, event delivery]
domains: [backend, api]
taskTypes: [feature, infra-setup]
weight: 7
---

# Webhook Protocol

## Inbound Webhooks (Dışarıdan Gelen)

### Endpoint Yapısı

```typescript
// POST /api/v1/webhooks/:provider
app.post('/api/v1/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  // 1. ÖNCE signature doğrula — işleme başlama
  const sig = req.headers['stripe-signature'];
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    return res.status(400).json({ error: 'Invalid signature' });
  }

  // 2. Hemen 200 dön — queue'ye at (3 saniye kuralı)
  res.status(200).json({ received: true });

  // 3. Async işle
  await webhookQueue.add(event.type, {
    provider: 'stripe',
    eventId: event.id,
    payload: event,
  }, {
    jobId: `stripe-${event.id}`,  // idempotency
  });
});
```

### HMAC-SHA256 Signature Doğrulama

```typescript
import { createHmac, timingSafeEqual } from 'crypto';

function verifyWebhookSignature(
  payload: Buffer,
  signature: string,
  secret: string,
  timestampHeader?: string,
): boolean {
  // Replay attack önleme — 5 dakika tolerance
  if (timestampHeader) {
    const timestamp = parseInt(timestampHeader, 10);
    const age = Math.abs(Date.now() / 1000 - timestamp);
    if (age > 300) throw new Error('Webhook timestamp too old');
  }

  const expected = createHmac('sha256', secret)
    .update(timestampHeader ? `${timestampHeader}.` : '')
    .update(payload)
    .digest('hex');

  const sigBuffer = Buffer.from(signature.replace('sha256=', ''), 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');

  // Timing-safe comparison — timing attack önle
  return sigBuffer.length === expectedBuffer.length &&
    timingSafeEqual(sigBuffer, expectedBuffer);
}
```

### Idempotent Processing

```typescript
async function processWebhookEvent(event: WebhookEvent) {
  // Duplicate check
  const processed = await redis.set(
    `webhook:processed:${event.eventId}`,
    '1', 'EX', 86400, 'NX'
  );

  if (!processed) {
    logger.info('Duplicate webhook event', { eventId: event.eventId });
    return;
  }

  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentSuccess(event.payload);
      break;
    default:
      logger.info('Unhandled webhook type', { type: event.type });
  }
}
```

## Outbound Webhooks (Dışarıya Gönderilen)

### Event Catalog

```typescript
// Desteklenen eventler — tek kaynakta tanımla
export const WEBHOOK_EVENTS = {
  'order.created':   { version: '1', description: 'New order placed' },
  'order.shipped':   { version: '1', description: 'Order shipped' },
  'payment.failed':  { version: '1', description: 'Payment processing failed' },
} as const;

type WebhookEventType = keyof typeof WEBHOOK_EVENTS;
```

### Delivery

```typescript
async function deliverWebhook(subscription: WebhookSubscription, event: WebhookEvent) {
  const payload = JSON.stringify({ ...event, timestamp: new Date().toISOString() });
  const signature = createHmac('sha256', subscription.secret)
    .update(payload)
    .digest('hex');

  const response = await fetch(subscription.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': `sha256=${signature}`,
      'X-Webhook-Event': event.type,
      'X-Webhook-ID': event.id,
    },
    body: payload,
    signal: AbortSignal.timeout(10_000),  // 10s timeout
  });

  await webhookDeliveryLog.create({
    subscriptionId: subscription.id,
    eventId: event.id,
    statusCode: response.status,
    success: response.ok,
    duration: performance.now() - startTime,
  });

  if (!response.ok) throw new Error(`Delivery failed: ${response.status}`);
}
```

### Retry Stratejisi

```typescript
// BullMQ ile retry
await webhookDeliveryQueue.add('deliver', { subscriptionId, eventId }, {
  attempts: 4,
  backoff: { type: 'fixed', delay: 60_000 },  // 1dk, 10dk, 1saat arayla
  // Delays: 1min, 10min, 1h → disabled
});

// 3 başarısız delivery sonrası subscription'ı disable et
if (consecutiveFailures >= 3) {
  await subscription.update({ active: false });
  await notifySubscriptionOwner(subscription);
}
```

---

## Claude Kurallari

1. Inbound webhook endpoint'i signature verification olmadan oluşturma.
2. Webhook işlemini sync yapma — 3 saniye kuralı: hemen 200 dön, queue'ye at.
3. Signature karşılaştırmasında `===` değil `timingSafeEqual` kullan.
4. Timestamp check olmadan replay attack koruması yok — zorunlu.
5. Outbound webhook'larda her delivery attempt'i logla.
6. 3 ardışık başarısız delivery → subscription deactivate + owner bildirimi.
7. Webhook secret'larını rotation policy'e dahil et — 90 günde bir yenile.
