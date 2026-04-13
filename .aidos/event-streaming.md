---
id: event-streaming
title: Event Streaming Protocol
triggers: [event streaming, kafka, kinesis, pulsar, event driven, streaming, cdc, change data capture]
domains: [data, backend]
taskTypes: [feature, infra-setup]
weight: 6
---

# Event Streaming Protocol

## Kafka Topic Naming

```
{domain}.{entity}.{event-type}.{version}

# Examples:
commerce.orders.placed.v1
commerce.orders.status-changed.v1
payments.transactions.completed.v1
identity.users.registered.v2
```

Rules:
- lowercase, hyphen-separated words
- version suffix on every topic (`v1`, `v2`)
- Breaking schema change = new version topic, not in-place

## Topic Configuration

```yaml
# Per topic config (via Terraform/Kafka admin)
topics:
  commerce.orders.placed.v1:
    partitions: 12            # based on throughput target
    replication_factor: 3     # always 3 in prod
    retention.ms: 604800000   # 7 days default
    cleanup.policy: delete    # compacted only for state topics
    min.insync.replicas: 2    # at-least-once guarantee
```

Compacted topics only for: entity state (user profiles, product catalog, config).

## Schema Registry (Avro / Protobuf)

All events use schema registry. No untyped JSON in production.

```python
# Producer with Avro schema
from confluent_kafka.avro import AvroProducer
from confluent_kafka.avro.serializer import MessageSerializer

schema_str = """
{
  "type": "record",
  "name": "OrderPlaced",
  "namespace": "commerce.orders",
  "fields": [
    {"name": "order_id", "type": "string"},
    {"name": "user_id", "type": "string"},
    {"name": "total_amount", "type": "double"},
    {"name": "placed_at", "type": {"type": "long", "logicalType": "timestamp-millis"}}
  ]
}
"""

producer = AvroProducer(
    {'bootstrap.servers': KAFKA_BROKERS, 'schema.registry.url': SCHEMA_REGISTRY_URL},
    default_value_schema=parse_schema(schema_str)
)
```

Schema compatibility mode: `BACKWARD` (new readers can read old messages).

## Consumer Groups

```python
consumer = Consumer({
    'bootstrap.servers': KAFKA_BROKERS,
    'group.id': 'commerce-order-processor-v1',  # include service version
    'auto.offset.reset': 'earliest',
    'enable.auto.commit': False,         # manual commit always
    'max.poll.interval.ms': 300000,
    'session.timeout.ms': 45000,
})
```

Consumer group naming: `{service}-{function}-v{version}`

Manual offset commit after processing — never auto-commit.

```python
while True:
    msg = consumer.poll(1.0)
    if msg is None:
        continue
    try:
        process(msg)
        consumer.commit(asynchronous=False)  # sync commit after success
    except Exception as e:
        logger.error({'err': e, 'offset': msg.offset()}, 'Processing failed')
        # do NOT commit — message will be redelivered
        send_to_dlq(msg)
        consumer.commit(asynchronous=False)  # commit after DLQ to avoid loop
```

## Partitioning Strategy

```python
# Partition by entity ID for ordering guarantees within entity
producer.produce(
    topic='commerce.orders.placed.v1',
    key=order.user_id,     # same user always same partition
    value=order_event,
)
```

- Use entity ID as key for ordering per entity
- Round-robin (None key) for fully parallel, order-insensitive events
- Never use timestamp as key — uneven partition distribution

## Exactly-Once Semantics

```python
# Producer idempotent config
producer_config = {
    'enable.idempotence': True,
    'acks': 'all',
    'retries': 2147483647,
    'max.in.flight.requests.per.connection': 5,
}

# Transactions for cross-partition atomicity
producer.init_transactions()
producer.begin_transaction()
try:
    producer.produce('topic-a', key=k, value=v)
    producer.produce('topic-b', key=k, value=v)
    producer.commit_transaction()
except Exception:
    producer.abort_transaction()
```

Idempotent producers for at-least-once + dedup at consumer.
Transactions only when writing to multiple topics atomically.

## Dead Letter Queue

```
commerce.orders.placed.v1  →  commerce.orders.placed.v1.dlq
```

DLQ message includes: original topic, partition, offset, error reason, retry count.
DLQ monitored via alert: `kafka_consumer_lag{topic=~".*dlq"} > 0`

## Consumer Lag Monitoring

```yaml
# Alert
- alert: KafkaConsumerLag
  expr: kafka_consumergroup_lag{topic!~".*dlq"} > 10000
  for: 5m
  labels:
    severity: P2
```

Lag SLO per topic tier: critical < 1000, standard < 10000.

## Claude Kurallari

- Topic ismine schema versiyonu ekle (`v1`, `v2`) — versiyonsuz topic yapma
- `enable.auto.commit=true` kullanma — her zaman manual commit
- Schema registry kullanmadan JSON ile produce etme
- DLQ olmadan consumer hata yonetimi yapma
- `replication_factor: 1` ile production topic acma
- Partition key olarak timestamp kullanma
- Breaking schema degisikligi icin yeni topic ver, eski topic'i in-place degistirme
