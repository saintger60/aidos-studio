---
id: realtime-protocol
title: Real-time Features Protocol
triggers: [realtime, websocket, sse, pusher, ably, socket.io, live, presence]
domains: [infrastructure, backend]
taskTypes: [feature, infra-setup]
weight: 7
---

# Real-time Features Protocol

## Teknoloji Secimi

| Use Case | Technology | Neden |
|----------|-----------|-------|
| Chat / messaging | WebSocket | Bi-directional, low latency |
| Live notifications | SSE (Server-Sent Events) | Simpler, one-directional |
| Live dashboard | WebSocket or SSE | Depends on interactivity |
| Collaborative editing | WebSocket + CRDT | Conflict-free sync |
| Live search/typeahead | Debounced HTTP | Simple, no persistent conn |

## WebSocket Standartlari

```
1. Connection lifecycle: connect -> auth -> subscribe -> messages -> disconnect
2. Heartbeat: 30s ping/pong (connection alive check)
3. Reconnect: exponential backoff (1s, 2s, 4s, 8s, max 30s)
4. Auth: JWT token in connection handshake
5. Room/channel based subscription
6. Message format: JSON { type, payload, timestamp }
```

## Supabase Realtime (tavsiye)
```
- Supabase kullanan projeler icin native realtime
- PostgreSQL LISTEN/NOTIFY uzerinde
- Row-level security ile guvenli
- Client: supabase.channel('room').on('broadcast', callback)
```

## Claude Kurallari
1. Chat/messaging -> WebSocket + reconnect + offline queue
2. Notification -> SSE (daha basit, yeterli)
3. Her WebSocket -> heartbeat + reconnect ZORUNLU
4. Realtime data -> optimistic UI update + server confirm
