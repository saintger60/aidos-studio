---
id: streaming-protocols
title: Streaming Protocols
triggers: [sse, websocket, grpc, mqtt, streaming, server sent events, realtime, long polling]
domains: [api, backend]
taskTypes: [feature, discovery]
weight: 7
---

# Streaming Protocols: SSE vs WebSocket vs gRPC vs MQTT

## Communication Pattern Needs

| Pattern | Example |
|---------|---------|
| Request-response | REST GET /users |
| Server push | Notifications, stock ticker |
| Bidirectional | Chat, collaborative editing |
| Broadcast / pub-sub | Fan-out updates to many subscribers |

Picking the wrong protocol wastes bandwidth, battery, or engineering time.

## Protocol Comparison

| Protocol | Direction | Transport | Binary | Auto-reconnect | Best for |
|----------|-----------|-----------|--------|----------------|----------|
| HTTP polling | req/resp | HTTP/1.1 | No | N/A | Legacy, very low freq |
| HTTP long-poll | pseudo-push | HTTP/1.1 | No | Manual | Fallback |
| SSE | server->client | HTTP/1.1 | No (text) | Yes (native) | Server push, notifications |
| WebSocket | bidi | TCP (upgrade) | Yes | No (manual) | Chat, realtime UI |
| gRPC streaming | bidi | HTTP/2 | Yes (Protobuf) | Via retry | Service-to-service |
| MQTT | pub/sub | TCP | Yes | Yes | IoT, mobile push |
| WebRTC | P2P | UDP/DTLS | Yes | No | Voice/video |
| CoAP | req/resp | UDP | Yes | N/A | Constrained IoT |

## Decision Matrix

| Use case | Winner | Why |
|----------|--------|-----|
| Browser chat | WebSocket | Bidi, low latency |
| Browser notifications | SSE | Simpler than WS, HTTP-native |
| Mobile realtime | MQTT | Battery-efficient, pub/sub |
| Microservice streams | gRPC | Typed, multiplexed, Protobuf |
| IoT telemetry | MQTT / CoAP | Tiny footprint |
| Video call | WebRTC | P2P, low latency media |
| Admin dashboard metrics | SSE | Simple, works through proxies |

## SSE (Server-Sent Events) Details

- `Content-Type: text/event-stream`
- Fields: `event:`, `data:`, `id:`, `retry:`
- Browser `EventSource` API auto-reconnects with `Last-Event-ID` header
- **Simpler than WebSocket** — no protocol upgrade, no frame parsing
- Limitation: one direction only (server -> client)
- Scaling: sticky sessions or SSE-aware load balancer (Cloudflare, NGINX)

```js
// client
const es = new EventSource('/api/notifications')
es.addEventListener('new-order', (e) => {
  const order = JSON.parse(e.data)
  // yeni siparis bildirimi
})
```

```js
// server — Express SSE handler
app.get('/api/notifications', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  })
  const send = (event, data) => {
    res.write(`event: ${event}\n`)
    res.write(`data: ${JSON.stringify(data)}\n\n`)
  }
  const sub = bus.on('order.created', (o) => send('new-order', o))
  req.on('close', () => bus.off('order.created', sub))
})
```

## gRPC Streaming Types

1. **Server streaming** — client sends one request, server streams many responses
2. **Client streaming** — client streams many, server replies once
3. **Bidirectional** — both sides stream freely

```proto
// chat.proto
service Chat {
  rpc Subscribe(SubReq) returns (stream Message);      // server stream
  rpc Upload(stream Chunk) returns (UploadResult);     // client stream
  rpc Conversation(stream Message) returns (stream Message); // bidi
}
```

## MQTT Details

- Broker-based: Mosquitto, EMQX, HiveMQ, AWS IoT Core
- **QoS 0** — fire & forget (at most once)
- **QoS 1** — at least once (dupe possible)
- **QoS 2** — exactly once (4-step handshake)
- **Retained messages** — broker remembers last message on a topic
- **Last Will & Testament (LWT)** — broker publishes your death message if you drop

```python
# MQTT publisher — IoT cihazi sicaklik gonderiyor
import paho.mqtt.client as mqtt
c = mqtt.Client("sensor-42")
c.connect("broker.local", 1883)
c.publish("sensors/kitchen/temp", "23.4", qos=1, retain=True)
```

## WebSocket Scaling

- **Sticky sessions** — same user always routed to same instance
- **Redis pub/sub** — cross-instance message fanout
- **Graceful reconnection** — client stores last seen event id, server replays

```js
// WebSocket reconnect with resume token
let ws, lastSeen = 0
function connect() {
  ws = new WebSocket(`wss://api/stream?since=${lastSeen}`)
  ws.onmessage = (e) => { const m = JSON.parse(e.data); lastSeen = m.id }
  ws.onclose = () => setTimeout(connect, 1000) // manuel yeniden baglan
}
connect()
```

## Wrong: Polling for a chat feature

```js
// KOTU — 1 saniyede bir GET, battery drain + latency + server yuku
setInterval(async () => {
  const msgs = await fetch('/api/messages?since=' + lastId).then(r => r.json())
  render(msgs)
}, 1000)
```

## Right: Protocol matched to use case

```js
// IYI — browser chat icin WebSocket
const ws = new WebSocket('wss://api/chat')
ws.onmessage = (e) => render(JSON.parse(e.data))
ws.onopen = () => ws.send(JSON.stringify({ type: 'join', room: 'general' }))
```

## Claude Kurallari

- Kullanim senaryosuna gore protokol sec — polling son care olmali
- Sadece server push gerekliyse SSE kullan (WebSocket'ten daha basit)
- Bidi gerekli ise ve browser client'i varsa WebSocket
- Microservice arasi streaming icin gRPC (Protobuf + HTTP/2 multiplexing)
- IoT/mobile icin MQTT — battery verimli, broker-based
- WebSocket kurarken reconnection logic'i ve resume token'i bastan planla
- SSE'de sticky session veya SSE-aware LB kullan — yoksa mesaj kaybi olur
- MQTT QoS seviyesini bilincli sec — QoS 2 pahali, cogu zaman QoS 1 yeterli
- Video/voice icin her zaman WebRTC — SFU (mediasoup, LiveKit) ile olceklendir
- Chat gibi bidi feature icin polling yazma — kullaniciyi ve sunucuyu yakarsin
