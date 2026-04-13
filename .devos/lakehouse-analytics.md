---
id: lakehouse-analytics
title: Data Lakehouse & Analytics
triggers: [lakehouse, databricks, iceberg, delta lake, parquet, analytics stack, dbt, snowflake]
domains: [data, infrastructure]
taskTypes: [infra-setup]
weight: 5
---

# Data Lakehouse & Modern Analytics Stack

> OLTP'de analytics calistiran ekipler kendini vurur. Lakehouse + dbt ile dogru mimari.

## OLTP vs OLAP — neden ayir?

- **OLTP** (Postgres, MySQL): row-store, index'li point reads/writes, low-latency transactional. Sorgu: "user 42'nin son 10 siparisi".
- **OLAP** (Snowflake, BigQuery, ClickHouse, DuckDB): column-store, sequential scan + aggregation, high-throughput. Sorgu: "son 90 gunun kategori bazinda trend analizi".

Prod OLTP'de `SELECT SUM(...) GROUP BY ...` calistirirsan row lock, buffer pool flush, replication lag patlatirsin. Her zaman ayri store.

## Data Lake vs Warehouse vs Lakehouse

| | Lake | Warehouse | Lakehouse |
|---|---|---|---|
| Storage | Object (S3) | Proprietary | Object + table format |
| Schema | On read | On write | On write (enforced) |
| Cost | Cheap | Expensive | Cheap |
| ACID | No | Yes | Yes (via format) |
| Engine | Spark, Presto | Native | Spark, Trino, DuckDB |

Lakehouse = lake'in ucuzlugu + warehouse'un ACID/schema garantileri. **Delta Lake**, **Apache Iceberg**, **Apache Hudi** bu katmani saglar.

## File Formats

```
Parquet  — columnar, compression (snappy/zstd), predicate pushdown, schema evolution. DEFAULT.
ORC      — Hive ekosistemi, Parquet ile benzer. Yeni projede Parquet sec.
Avro     — row-based, schema-in-file. Kafka / streaming ingest icin.
CSV/JSON — hic bir prod lake'de olmamali.
```

**Neden Parquet**: `SELECT user_id, revenue FROM table WHERE date > '2026-01-01'` sorgusunda sadece 2 kolonu okur + date'e gore file skipping yapar. 100x hizlanma tipik.

## Table Formats

- **Delta Lake** (Databricks-backed): Spark-first, en yaygin, time travel, MERGE support.
- **Apache Iceberg** (Netflix + AWS + Snowflake): vendor-neutral en yaygin, hidden partitioning, branch/tag.
- **Apache Hudi** (Uber): upsert-heavy streaming icin guclu.

2026 default: **Iceberg** (AWS Athena, Snowflake, BigQuery native support var).

## Iceberg Table Create

```sql
CREATE TABLE analytics.fact_orders (
  order_id      BIGINT,
  user_id       BIGINT,
  revenue_usd   DECIMAL(12,2),
  created_at    TIMESTAMP,
  country_code  STRING
)
USING iceberg
PARTITIONED BY (days(created_at), country_code)
TBLPROPERTIES (
  'write.format.default' = 'parquet',
  'write.parquet.compression-codec' = 'zstd',
  'format-version' = '2'
);
```

Iceberg hidden partitioning sayesinde `WHERE created_at > '2026-04-01'` sorgusu otomatik partition pruning yapar — kullanici partition kolonu yazmak zorunda degil.

## dbt — Transformation Layer

dbt = SQL'i version-controlled, test edilebilir, dokumante transformations'a donusturur. **T** in ELT.

```sql
-- models/marts/fact_orders.sql
{{ config(
    materialized='incremental',
    unique_key='order_id',
    on_schema_change='append_new_columns'
) }}

SELECT
    o.order_id,
    o.user_id,
    o.total_usd         AS revenue_usd,
    o.created_at,
    u.country_code
FROM {{ source('raw', 'orders') }} o
LEFT JOIN {{ ref('dim_users') }} u USING (user_id)

{% if is_incremental() %}
    -- sadece yeni kayitlari isle (cost guard)
    WHERE o.created_at > (SELECT MAX(created_at) FROM {{ this }})
{% endif %}
```

```yaml
# models/schema.yml — tests + docs
version: 2
models:
  - name: fact_orders
    description: "One row per order, revenue in USD"
    columns:
      - name: order_id
        tests: [unique, not_null]
      - name: revenue_usd
        tests:
          - not_null
          - dbt_utils.expression_is_true:
              expression: ">= 0"
```

## DuckDB — Embedded OLAP

DuckDB = SQLite-for-analytics. Parquet/Iceberg native. Laptop'ta 100GB Parquet tarayabilir.

```sql
-- install + Iceberg extension
INSTALL iceberg; LOAD iceberg;

-- lake'ten direkt oku
SELECT country_code, SUM(revenue_usd)
FROM iceberg_scan('s3://lake/analytics/fact_orders')
WHERE created_at > '2026-01-01'
GROUP BY 1
ORDER BY 2 DESC;
```

Dev loop icin esaci: lokal'de ayni sorgu, zero infrastructure.

## BI Layer

| Tool | Best for |
|---|---|
| **Looker** | Enterprise, LookML modeling, expensive |
| **Metabase** | Startup, SQL/GUI, self-host |
| **Superset** | OSS, customizable |
| **Hex** | Notebook + BI hybrid, data science overlap |

## SCD (Slowly Changing Dimensions)

- **Type 1**: overwrite (history kaybolur). Kullanici adi.
- **Type 2**: yeni row + `valid_from`/`valid_to` (full history). Adres, fiyat.
- **Type 3**: eski deger ayri kolonda. Nadir.

```sql
-- Type 2 ornek
CREATE TABLE dim_users_scd2 (
  user_key      BIGINT,      -- surrogate key
  user_id       BIGINT,      -- natural key
  country_code  STRING,
  valid_from    TIMESTAMP,
  valid_to      TIMESTAMP,   -- NULL = current
  is_current    BOOLEAN
);
```

## Star vs Snowflake Schema

- **Star**: fact + denormalized dimensions. OLAP default, query simpler, storage more.
- **Snowflake**: dimensions normalized further. Save space, JOIN hell.

Default: **star**. Storage ucuz, query speed pahali.

## Semantic / Metrics Layer

"Revenue" herkes icin ayni formul olmali. Cube, dbt Semantic Layer, LookML bu katmani saglar.

```yaml
# dbt semantic layer
metrics:
  - name: revenue
    label: Revenue (USD)
    model: ref('fact_orders')
    calculation_method: sum
    expression: revenue_usd
    timestamp: created_at
    time_grains: [day, week, month, quarter, year]
```

## Wrong vs Right

```
WRONG:
[App] → [Postgres prod] → BI tool connects direct
         (locks, lag, $$$$ outages)

RIGHT:
[App] → [Postgres prod] → [CDC: Debezium/Fivetran]
                           ↓
                          [S3 raw Iceberg]
                           ↓ (dbt)
                          [Iceberg marts]
                           ↓
                          [BI / DuckDB / Trino]
```

## Claude Kurallari

- **Asla** prod OLTP veritabaninda analytics sorgusu calistirma; CDC → lake yonlendir.
- **Asla** CSV/JSON'u prod data lake formati olarak onerme; **Parquet** default.
- **Her zaman** yeni lakehouse projesinde **Iceberg** (veya gerekceliyse Delta) oner.
- **Her zaman** dbt model'inde `tests` tanimla (unique, not_null minimum).
- **Her zaman** incremental dbt model'de `unique_key` belirt; full refresh maliyetini dusur.
- Lokal data exploration icin **DuckDB** oner (zero infra).
- Dimension modelling'de default **star schema**, SCD Type 2 history onemliyken.
- Metric definition'i tek yerde tanimla (semantic layer) — "revenue" 10 dashboard'da 10 formul olmasin.
- BI tool'u secerken baglam sor: enterprise → Looker, startup → Metabase.
