---
id: service-mesh
title: Service Mesh, mTLS, Zero-Trust
triggers: [service mesh, istio, linkerd, mtls, zero trust, envoy, sidecar, networking, consul]
domains: [infrastructure, security]
taskTypes: [infra-setup]
weight: 5
---

# Service Mesh, mTLS, Zero-Trust Networking

> Cross-cutting concerns'i uygulamadan cekip altyapiya koyar. mTLS, retry, tracing free.

## Why Service Mesh

App kodunda her servis yaziyor:
- TLS handshake + cert rotation
- Retry + timeout + circuit breaker
- Metric/trace exporting
- Access control checks

Bu kod her dil/framework'te **farkli** yaziliyor. Service mesh bu worry'leri **sidecar proxy**'ye devreder — app sadece `http://localhost:...` konusur, sidecar gerisi halleder.

## Sidecar Pattern

Her pod'a bir Envoy proxy container inject edilir. Uygulama trafigi sidecar uzerinden gecer:

```
[App container] ↔ [Envoy sidecar] ↔ network ↔ [Envoy sidecar] ↔ [App container]
     localhost          mTLS                        mTLS          localhost
```

## Control Plane vs Data Plane

- **Data plane**: trafigi tasiyan sidecar proxy'ler (Envoy). Her paket buradan gecer.
- **Control plane**: config push eden merkez. Hangi servis, hangi policy, hangi cert.

Populer mesh'ler:
- **Istio** — Envoy + Pilot/Istiod. Feature-rich, ugrastirir.
- **Linkerd** — Rust-based microproxy, lightweight, UX first.
- **Consul Connect** — HashiCorp ekosistemi.
- **Cilium Service Mesh** — eBPF-based, **sidecar-less**.

## mTLS & Workload Identity

Mutual TLS = her iki taraf sertifika ile kendini kanitliyor. Service mesh:
1. Her workload'a otomatik sertifika issue eder (SPIFFE/SPIRE standardi ile).
2. Identity: `spiffe://cluster.local/ns/prod/sa/api`.
3. Cert otomatik rotate olur (24h tipik).

```
WRONG: internal servisler arasi plain HTTP
       (network tap'lanirsa veri cikar, MITM olursa bitti)

RIGHT: mesh tarafindan enforce edilen mTLS
       her baglanti identity dogrulanmis + encrypted
```

## Traffic Management

### Canary deployment

```yaml
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata: { name: api }
spec:
  hosts: [api]
  http:
  - route:
    - destination: { host: api, subset: v1 }
      weight: 95     # eski surum
    - destination: { host: api, subset: v2 }
      weight: 5      # canary
```

### Retry + timeout + circuit breaker

```yaml
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
spec:
  hosts: [payments]
  http:
  - route:
    - destination: { host: payments }
    timeout: 2s
    retries:
      attempts: 3
      perTryTimeout: 500ms
      retryOn: "5xx,reset,connect-failure"
      # jittered backoff otomatik
---
apiVersion: networking.istio.io/v1beta1
kind: DestinationRule
spec:
  host: payments
  trafficPolicy:
    connectionPool:
      http: { http2MaxRequests: 100, maxRequestsPerConnection: 10 }
    outlierDetection:           # circuit breaker
      consecutive5xxErrors: 5
      interval: 30s
      baseEjectionTime: 30s
```

### Mirror (shadow) traffic

```yaml
http:
- route:
  - destination: { host: api, subset: prod }
  mirror: { host: api, subset: canary }
  mirrorPercentage: { value: 10.0 }  # %10 trafigi canary'e de yolla (fire-and-forget)
```

## AuthorizationPolicy — Zero Trust

```yaml
# Sadece "orders" servisi "payments"i cagirsin (namespace + SA kisitli)
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata: { name: payments-allow, namespace: prod }
spec:
  selector: { matchLabels: { app: payments } }
  action: ALLOW
  rules:
  - from:
    - source:
        principals: ["cluster.local/ns/prod/sa/orders"]
    to:
    - operation:
        methods: [POST]
        paths: [/v1/charge]
```

Default-deny + explicit allow. Her servis cagrisi authorize edilir.

## Rate Limiting at Mesh Level

Envoy built-in local rate limit + global (Redis-backed) rate limit. Uygulama kodunda tekrar tekrar yazmak yerine mesh'te policy.

## Observability — Free Distributed Tracing

Sidecar otomatik:
- Metric: request count, latency histogram, error rate (RED metrics).
- Trace: B3/W3C trace context propagation. Uygulama sadece **incoming header'i outgoing'e kopyalamak** zorunda.
- Access log.

## Istio vs Linkerd vs Cilium

| | Istio | Linkerd | Cilium |
|---|---|---|---|
| Proxy | Envoy (C++) | linkerd2-proxy (Rust) | eBPF (kernel) |
| Complexity | High | Low | Medium |
| Memory/pod | ~50-100MB | ~10MB | sidecar-less |
| Features | All-in | Essentials | Network + L7 |
| Best for | Enterprise, feature-heavy | Developer UX, lightweight | Modern eBPF-native |

2026 trend: **Ambient mesh** (Istio Ambient) ve **Cilium** — sidecar-less, per-node shared proxy, daha dusuk overhead.

## When NOT to Use Service Mesh

- < 10-20 servis → overkill. API gateway + library yeterli.
- Team platform/DevOps yok → istio operate etmek is.
- Latency-critical (HFT) → her hop pahali.

Alternatifler: API gateway (Kong, Envoy standalone), library-based (go-kit, gRPC built-ins).

## Performance Cost

Sidecar her hop'a ~1-3ms p99 latency ekler, per-pod 50-100MB bellek. Istio ambient: proxy node-shared → daha az overhead.

## Wrong vs Right

```
WRONG:
service-a (TLS 1.2, custom retry lib v1.2, metrics via statsd)
   → plain HTTP (no mTLS)
   → service-b (no TLS, home-grown retry, different metrics lib)

— her servis kendi cross-cutting code'unu bakiyor, inconsistent
— plain HTTP internal, MITM mumkun
— tracing manual, bozuk async boundaries
```

```
RIGHT:
[service-a] → [Envoy sidecar]
   ↑ localhost HTTP (plain, loopback)
       ↓ mTLS (auto, via SPIFFE identity)
              ↓ retry w/ jitter, timeout, circuit breaker (config-driven)
                 ↓ metric + trace export (auto)
                    → [Envoy sidecar] → [service-b]
```

## Claude Kurallari

- **Asla** prod'da iki microservice arasi plain HTTP oner; mTLS zorunlu.
- **Her zaman** mesh secerken servis sayisini sor: <20 ise mesh **onerme**, gateway + library oner.
- **Her zaman** AuthorizationPolicy default-deny uygula; explicit allow listesiyle ilerle.
- **Her zaman** retry'a **jitter + max attempt + timeout budget** ekle (retry storm engelle).
- **Her zaman** circuit breaker (outlier detection) acik olsun prod destination'larda.
- **Asla** app kodunda manuel B3/W3C trace header parse ettirme — mesh propagate eder, app copy etsin yeter.
- Yeni kurulum icin 2026 default: **Linkerd** (UX) veya **Istio Ambient** (feature + lightweight) veya **Cilium** (eBPF native).
- Canary deployment'i mesh traffic-splitting ile yap, DNS/LB seviyesinde degil.
- Mesh latency'i olc: her hop ~1-3ms p99; budget'a sigar mi sorgula.
