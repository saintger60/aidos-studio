---
id: data-contracts
title: Data Contracts + Schema Registry
triggers: [data contracts, schema registry, avro, protobuf, cdc, schema evolution, consumer driven]
domains: [data, api]
taskTypes: [infra-setup, feature]
weight: 5
---

# Data Contracts + Schema Registry + Consumer-Driven Contracts

## Neden Data Contract?

Microservice mimarisinde **contract olmadan** değişiklik = sessiz prodüksiyon breakage.
Bir takım Kafka topic'teki field rename eder, bağımlı 5 servis saatler sonra patlar.

Data contract = producer ile consumer arasındaki yazılı sözleşme.
CI gate'i ile korunur, manuel koordinasyon bitirilir.

## Producer vs Consumer Beklentileri

- **Producer**: "ben şu schema'ya göre event yayınlarım"
- **Consumer**: "ben şu field'lara güvenerek okurum, başkası değişse de kırılmamalıyım"

İki taraf da birbirinden habersiz değişiklik yaparsa → breakage.

## Schema Registry

Merkezi schema deposu. Producer yazmadan önce schema validate eder.

Popüler seçenekler:

- **Confluent Schema Registry** (Kafka ekosistemi, Avro/JSON/Protobuf)
- **Apicurio** (open source, multi-format)
- **AWS Glue Schema Registry**
- **Buf Schema Registry** (Protobuf odaklı)

## Schema Evolution Kuralları

Compatibility modları:

| Mod | Eski consumer yeni data okur? | Yeni consumer eski data okur? |
|---|---|---|
| Backward | Evet | Hayır |
| Forward | Hayır | Evet |
| Full | Evet | Evet |
| None | — | — |

**Varsayılan: BACKWARD** — ekleme OK, silme/rename tehlikeli.

### Backward-compatible değişiklikler

- Optional field ekle
- Yeni enum değeri (tolerans varsa)
- Nullable yap

### Breaking değişiklikler

- Field sil
- Field rename
- Type değiştir
- Required yap

## Avro vs JSON Schema vs Protobuf vs CUE

```
Avro       → Kafka standart, compact binary, schema evolution iyi
Protobuf   → gRPC, güçlü tooling, backward comp rules net
JSON Schema→ REST API, insan-okunur, validation yaygın
CUE        → config + schema hybrid, k8s dünyasında popüler
```

## Consumer-Driven Contracts (Pact)

**Pact** pattern: Consumer kendi ihtiyacını yazılı contract olarak kaydeder,
Producer bunu verify eder. Producer değişirse ve consumer contract'ı kırılırsa
→ CI'da red.

```typescript
// Consumer test (Pact) — ne bekliyorum?
import { PactV3 } from "@pact-foundation/pact";

const provider = new PactV3({
  consumer: "checkout-service",
  provider: "pricing-service",
});

provider
  .given("SKU ABC exists with price 199.90 TRY")
  .uponReceiving("a request for SKU price")
  .withRequest({ method: "GET", path: "/prices/ABC" })
  .willRespondWith({
    status: 200,
    // Ben sadece şu field'lara bakıyorum — fazlası olabilir, eksiği olmaz
    body: {
      sku: "ABC",
      amount_minor: 19990,
      currency: "TRY",
    },
  });
```

```typescript
// Provider verification — contract broker'dan çek
import { Verifier } from "@pact-foundation/pact";
await new Verifier({
  providerBaseUrl: "http://localhost:3000",
  pactBrokerUrl: "https://pactflow.example.com",
  providerVersion: process.env.GIT_SHA,
  publishVerificationResult: true,
}).verifyProvider();
```

Pact broker (Pactflow, Pact Broker) consumer & provider version'larını eşler.
"can-i-deploy" komutu ile "bu version her yerde geçerli mi" sorusu cevaplanır.

## Kafka Topic Contract

```yaml
# contracts/orders-v1.yaml
topic: orders
version: 1
owner: order-service-team
schema:
  type: record
  name: OrderPlaced
  fields:
    - name: orderId
      type: string
    - name: customerId
      type: string
    - name: amountMinor
      type: long
    - name: currency
      type: string
      default: "TRY"
compatibility: BACKWARD
consumers:
  - warehouse-service
  - billing-service
  - analytics-pipeline
sla:
  freshness_seconds: 60
  volume_per_day_min: 10000
```

## dbt Models as Contracts

dbt 1.5+ model contracts destekler — model çıktısı şema olarak dondurulur.

```yaml
# models/marts/fct_orders.yml
models:
  - name: fct_orders
    config:
      contract:
        enforced: true           # contract ihlali = build fail
    columns:
      - name: order_id
        data_type: varchar
        constraints: [{ type: not_null }, { type: primary_key }]
      - name: amount_minor
        data_type: bigint
        constraints: [{ type: not_null }]
      - name: placed_at
        data_type: timestamp
```

## Breaking Change Süreci

Expand / Contract pattern:

1. **Expand**: Yeni field ekle, eski field'ı deprecated işaretle (her ikisi birlikte yaşar)
2. Consumer'lar yeni field'a geçsin (2-4 sprint süre)
3. **Contract**: Eski field'ı sil (tüm consumer geçti mi? — telemetry ile doğrula)

```typescript
// WRONG — tek seferde rename
// v1: { "customer_id": "c-1" }
// v2: { "userId": "c-1" }   // HEPSI KIRILIR

// RIGHT — expand/contract
// v1.5 (expand): { "customer_id": "c-1", "user_id": "c-1" } // ikisi de var
// v2.0 (contract): { "user_id": "c-1" }                     // eski gider
// Ara period'de consumer metrikleri: kim hala customer_id okuyor?
```

## CI Gate

```yaml
# .github/workflows/contract-gate.yml
- name: Schema compatibility check
  run: |
    # Confluent Schema Registry compatibility kontrolü
    sr-cli check --subject orders-value --file schemas/orders.avsc \
      --compatibility BACKWARD
- name: Pact can-i-deploy
  run: pact-broker can-i-deploy --pacticipant checkout-service \
       --version $GIT_SHA --to-environment production
```

## Ters Örnek

WRONG: "Schema değişiyor, Slack'te haber veririm" → prod breakage, 2 saat downtime.
RIGHT: schema registry BACKWARD + Pact consumer tests + CI gate → PR aşamasında red.

## Data Product Ownership

Her data product (topic, table, API) için owner takım, SLA (freshness/volume/schema),
consumer kayıt listesi, deprecation policy zorunlu.

## Claude Kurallari

- Her production event/topic/table için **yazılı schema** olmalı (registry'de)
- Default compatibility mode **BACKWARD** — güvenli değişiklik kültürü
- Breaking change'i **asla tek seferde** yapma — expand/contract pattern
- Field silme/rename öncesi telemetry ile "kimse okuyor mu" doğrula
- Pact consumer test'leri CI gate'ine bağla (can-i-deploy yoksa deploy yok)
- dbt contract'ları `enforced: true` — silent schema drift'i engelle
- Her data product'ın **owner takımı** ve **SLA**'sı dokumante olmalı
- Kafka topic'te "schema registry bypass" pattern'ini reddet
- Consumer listesini güncel tut — kim etkilenir bilinmeden merge yok
- Contract ihlali = deploy engeli, "sonra düzeltiriz" kabul edilmez
