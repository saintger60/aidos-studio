---
id: http-versions
title: HTTP Version Selection
triggers: [http, http/1.1, http/2, http/3, quic, http versions, h2, h3]
domains: [api, backend]
taskTypes: [infra-setup, performance-tuning]
weight: 5
---

# HTTP Version Selection

## HTTP/1.1

1997'den beri. Hâlâ yaygın. Ciddi performans limitleri var.

```
Özellikler:
- Tek request/response per TCP connection (pipelining çoğu implementasyonda broken)
- Headers plain text, sıkıştırılmamış
- Origin başına 6 parallel TCP connection (browser limiti)
- Head-of-line blocking: bir response gecikirde hepsi bekler
- Keep-alive ile connection yeniden kullanımı mümkün (ama yavaş)

Sonuç:
- 6 parallel resource
- Her TCP connection: 3-way handshake overhead
- Asset concatenation / sprite sheets / domain sharding gerekli
```

```nginx
# HTTP/1.1 için optimizasyon (eski yaklaşım — HTTP/2'de gereksiz)
# CSS/JS concat: az dosya, büyük bundle
# Image sprites: tek request, çok icon
# Domain sharding: cdn1.example.com, cdn2.example.com (6 connection başına domain)
# NOT: HTTP/2'ye geçince bu optimizasyonlar ters etki yapar
```

---

## HTTP/2

2015. Modern web için standart. Multiplexing ile HTTP/1.1 bottleneck'ini çözer.

```
Özellikler:
- Multiplexing: tek TCP connection üzerinde paralel request/response
- Header compression (HPACK): tekrar eden header'lar ~85% küçülür
- Binary protocol: text değil binary frame'ler
- Stream prioritization: kritik resource önce
- Server Push: deprecated (Chrome 2022'de kaldırdı, alt-svc ile yapılıyor)
- TLS zorunlu değil ama pratikte her browser TLS ister
```

```typescript
// HTTP/2 Node.js server
import http2 from "http2";
import fs from "fs";

const server = http2.createSecureServer({
  key: fs.readFileSync("server.key"),
  cert: fs.readFileSync("server.crt"),
});

server.on("stream", (stream, headers) => {
  const path = headers[":path"] ?? "/";

  // HTTP/2 header format: pseudo headers ile
  stream.respond({
    ":status": 200,
    "content-type": "application/json",
  });

  stream.end(JSON.stringify({ path }));
});

server.listen(443);
```

### HTTP/2 ile Bundle Stratejisi Değişir

```
HTTP/1.1: az bundle, büyük dosya (connection sayısı kısıtlı)
HTTP/2:   çok küçük bundle OK (multiplexing, her request = aynı connection)

HTTP/2 ile ideal:
- 10-20 chunk (route + vendor + utils)
- Her chunk < 50KB (gzip)
- Cache granularity daha iyi
```

---

## HTTP/3 (QUIC)

2022 RFC. UDP tabanlı. Özellikle mobil ve yüksek latency ağlarda avantajlı.

```
Özellikler:
- UDP tabanlı (TCP değil) — OS kernel bypass'sız QUIC implementasyonu
- 0-RTT connection resumption: önceki bağlantıdan session ticket ile anında başla
- Per-stream flow control: bir stream yavaşlayınca diğerleri etkilenmez
- Connection migration: IP değişince (WiFi → 4G) bağlantı kopmaz
- Dahili TLS 1.3: ayrı TLS handshake yok
- Head-of-line blocking yok (TCP'de paket kaybı tüm stream'i durdurur)
```

```
HTTP/2 sorun: TCP packet loss → tüm stream'ler bekler (TCP HOL blocking)
HTTP/3 çözüm: Her stream bağımsız → bir stream'in paketi kaybolsa diğerleri devam eder
```

```bash
# Cloudflare/nginx ile HTTP/3 enable
# nginx.conf
server {
    listen 443 quic reuseport;
    listen 443 ssl;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # QUIC alt-svc header — tarayıcıya HTTP/3 desteğini bildir
    add_header Alt-Svc 'h3=":443"; ma=86400';
}
```

---

## TCP vs UDP

```
TCP (Transmission Control Protocol):
- 3-way handshake (SYN, SYN-ACK, ACK)
- Guaranteed delivery: paket kaybolursa tekrar gönderir
- Ordered: paketler sırayla ulaşır
- Flow control: receiver buffer'ını taşırmaz
- Congestion control: ağ dolunca yavaşlar
- Kullanım: HTTP, HTTPS, SSH, SMTP, FTP, database

UDP (User Datagram Protocol):
- Handshake yok — anında gönder
- Best-effort: paket kaybolabilir, tekrar gönderilmez
- Unordered: sıra garantisi yok
- Düşük latency — overhead minimal
- Kullanım: DNS, DHCP, video streaming, gaming, VoIP, QUIC
```

```typescript
// UDP örneği — Node.js
import dgram from "dgram";

// UDP server — DNS benzeri
const server = dgram.createSocket("udp4");
server.on("message", (msg, rinfo) => {
  const response = processQuery(msg);
  server.send(response, rinfo.port, rinfo.address); // fire and forget
});
server.bind(53);

// gRPC + HTTP/2 — microservice için
// gRPC: HTTP/2 üzerinde Protocol Buffers
// Avantaj: binary (JSON'dan küçük), streaming, bidirectional
```

---

## Karar Matrisi

```typescript
// Hangi HTTP versiyonu için ne zaman kullanılır?

type UseCase =
  | "static-cdn"           // Statik dosya CDN
  | "spa-assets"           // SPA CSS/JS
  | "rest-api"             // REST API
  | "grpc-microservice"    // İç servis iletişimi
  | "mobile-api"           // Mobil uygulama API
  | "realtime-streaming"   // WebSocket / SSE
  | "legacy-browser";      // IE11, eski Android

const httpVersionMatrix: Record<UseCase, { version: string; reason: string }> = {
  "static-cdn": {
    version: "HTTP/2 (CDN otomatik)",
    reason: "CDN (Cloudflare, Fastly) HTTP/2 ve HTTP/3 otomatik sunar. Yapılandırma gerekmez.",
  },
  "spa-assets": {
    version: "HTTP/2",
    reason: "Çok sayıda küçük chunk multiplexing ile paralel yüklenir. HTTP/1.1'de 6 connection limiti sorun yaratır.",
  },
  "rest-api": {
    version: "HTTP/2",
    reason: "Header compression tekrar eden Authorization/Content-Type header'larını küçültür. gRPC değilse HTTP/2 JSON de iyi.",
  },
  "grpc-microservice": {
    version: "HTTP/2 (gRPC protokolü)",
    reason: "gRPC HTTP/2 üzerinde çalışır. Bidirectional streaming, binary Protocol Buffers, strong typing.",
  },
  "mobile-api": {
    version: "HTTP/3 (destekleniyorsa) fallback HTTP/2",
    reason: "Mobil ağlarda paket kaybı yaygın. HTTP/3 per-stream flow control ile daha iyi. WiFi↔4G geçişinde bağlantı kopmaz.",
  },
  "realtime-streaming": {
    version: "WebSocket over HTTP/1.1 upgrade veya HTTP/2 Server-Sent Events",
    reason: "WebSocket HTTP/2 üzerinde de çalışır. SSE HTTP/2 multiplexing ile çok client'a verimli.",
  },
  "legacy-browser": {
    version: "HTTP/1.1 fallback",
    reason: "IE11 HTTP/2 desteklemez. Nginx/Cloudflare protokol negotiation ile otomatik fallback sağlar.",
  },
};
```

---

## Protocol Negotiation (ALPN)

```
TLS handshake sırasında client → server: "HTTP/1.1, HTTP/2 destekliyorum"
Server → client: "HTTP/2 kullanalım"
ALPN (Application-Layer Protocol Negotiation): TLS extension

Otomatik negotiation:
- Browser: HTTP/2 ve HTTP/3 ALPN ile negotiate eder
- Alt-Svc header ile HTTP/3 discovery
- curl --http2 veya --http3 ile manuel belirt
```

```bash
# HTTP/2 test
curl -I --http2 https://api.example.com/health
# HTTP/2 200

# Kullanılan protokolü göster
curl -w "%{http_version}\n" -o /dev/null -s https://api.example.com

# HTTP/3 test
curl -I --http3 https://api.example.com/health
# HTTP/3 200 (destekleniyorsa)
```

---

## gRPC vs REST

```typescript
// REST: JSON over HTTP/2
// Avantaj: evrensel, browser native, tooling zengin
// Dezavantaj: JSON overhead, no streaming (SSE ile kısıtlı)

// gRPC: Protocol Buffers over HTTP/2
// Avantaj: binary (JSON'dan 5-7x küçük), bidirectional streaming,
//          strong typing, code generation, multiplexed
// Dezavantaj: browser native değil (grpc-web proxy gerekli),
//             human-readable değil

// Kullanım:
// gRPC → internal microservice, high-throughput, mobile backend
// REST → public API, browser frontend, 3rd party consumer
// GraphQL → flexible query, BFF (Backend for Frontend)
```

---

## Claude Kurallari

1. **Yeni API'ler HTTP/2 ile deploy edilir.** HTTP/1.1 sadece legacy browser gereksinimi varsa kullanılır — Nginx/Caddy/Cloudflare HTTP/2 default açık olmalı.

2. **Internal microservice iletişimi için gRPC tercih edilir.** JSON REST yerine Protocol Buffers + HTTP/2 — binary payload, strong typing, streaming.

3. **Mobil API'lerde HTTP/3 desteği sağlanır.** Alt-Svc header ile HTTP/3 discovery — Cloudflare veya nginx QUIC konfigürasyonu yapılmalı.

4. **HTTP/2'ye geçildiğinde HTTP/1.1 optimizasyonları kaldırılır.** Domain sharding, asset concatenation, sprite sheets HTTP/2'de ters etki yapar.

5. **WebSocket ve SSE için protokol seçimini dokümante et.** Neden WebSocket/SSE/gRPC streaming seçildiği ADR'da belirtilmeli.

6. **ALPN ile protokol negotiation otomatik olmalı.** TLS sertifikası ile HTTP/2 ALPN konfigürasyonu — client'ın versiyonu manuel belirtmesi gerekmemeli.
