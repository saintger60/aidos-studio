---
id: data-architecture
title: Data Architecture Protocol
triggers: [data architecture, data platform, data warehouse, olap, oltp, data lake]
domains: [data, database]
taskTypes: [discovery, infra-setup]
weight: 7
---

# Data Architecture Protocol

## Storage Tier Selection

| Pattern         | When to Use                                      | Technology            |
|-----------------|--------------------------------------------------|-----------------------|
| Data Warehouse  | Structured, analytics, BI queries                | BigQuery, Snowflake   |
| Data Lake       | Raw, unstructured, ML training data              | S3 + Delta Lake       |
| Lakehouse       | Both analytics + ML, single platform             | Databricks, Iceberg   |
| Operational DB  | Transactional workloads, OLTP                    | PostgreSQL, MySQL     |
| Streaming store | Event sourcing, real-time                        | Kafka + Flink         |

Default: Lakehouse (Iceberg on S3 + Trino/Spark) unless cost or simplicity favors warehouse.

## Ingestion Patterns

```
Batch ingestion:
  Source → Extract (Airbyte/Fivetran) → Raw zone → Transform (dbt) → Serving zone

Streaming ingestion:
  Source → Kafka → Flink/Spark Streaming → Raw zone → Micro-batch transform → Serving zone

CDC (Change Data Capture):
  PostgreSQL → Debezium → Kafka → Raw zone → dbt incremental model
```

## Zone Architecture

```
bronze/   — Raw, immutable, partitioned by ingestion date
  s3://datalake/bronze/{source}/{table}/year=2026/month=04/day=11/

silver/   — Cleaned, deduplicated, schema-enforced
  s3://datalake/silver/{domain}/{table}/

gold/     — Business aggregates, serving layer, optimized for queries
  s3://datalake/gold/{use_case}/{table}/
```

Data flows bronze → silver → gold. No skipping zones.

## Schema Evolution

Allowed without migration:
- Add nullable column
- Widen column type (int → bigint)
- Add new partition

Requires migration:
- Rename column (use alias + deprecation window)
- Change column type (non-compatible)
- Remove column (deprecation period: 30 days)

```python
# Iceberg schema evolution
table.update_schema() \
    .add_column("new_field", StringType(), "Description") \
    .commit()
```

## Data Mesh Principles

- Domain teams own their data products
- Each domain publishes to a contract: schema + SLA + quality metrics
- Central platform team owns infrastructure, not data
- Discoverability via catalog (DataHub / Amundsen)

```yaml
# data-product-contract.yaml
name: orders-events
owner: commerce-team
domain: commerce
sla:
  freshness: 1h
  availability: 99.5%
  completeness: 99.9%
schema_registry: https://schema-registry.org/subjects/orders-events
docs: https://datahub.org/datasets/orders-events
```

## Partitioning Strategy

```sql
-- Partition by ingestion date for time-series data
CREATE TABLE events (
    event_id STRING,
    user_id STRING,
    event_type STRING,
    event_at TIMESTAMP,
    ingested_at DATE  -- partition key
)
PARTITIONED BY (ingested_at);

-- Always filter on partition key in queries
SELECT * FROM events
WHERE ingested_at >= '2026-04-01'  -- partition pruning
  AND event_type = 'purchase';
```

Never use high-cardinality columns (user_id, UUID) as partition keys.

## Data Quality Checks

```python
# Great Expectations suite per dataset
expect_column_values_to_not_be_null("user_id")
expect_column_values_to_be_unique("event_id")
expect_column_values_to_be_between("amount", min_value=0)
expect_table_row_count_to_be_between(min_value=1000, max_value=10_000_000)
```

Quality gate blocks downstream processing on failure.

## Claude Kurallari

- Bronze zone'daki veriyi dogrudan transform etme — silver zone uzerinden calis
- Partition key'i high-cardinality alan olarak secme (UUID, user_id yasak)
- Schema'yi backward-incompatible sekilde degistirme — migration protokolune uy
- Data product contract'ini owner onaylamadan degistirme
- CDC pipeline'i Debezium olmadan kurmak icin custom polling yazma
- Gold zone'a raw veri yazma — aggregate ve serve edilmis veri gitmeli
