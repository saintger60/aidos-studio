---
id: etl-pipeline
title: ETL Pipeline Protocol
triggers: [etl, elt, data pipeline, airflow, dagster, prefect, data ingestion, batch processing]
domains: [data, backend]
taskTypes: [feature, infra-setup]
weight: 6
---

# ETL Pipeline Protocol

## Tooling

| Layer           | Tool                        |
|-----------------|-----------------------------|
| Orchestration   | Apache Airflow / Prefect     |
| Transformation  | dbt (SQL) / Spark (scale)   |
| Ingestion       | Airbyte / Fivetran / Debezium|
| Quality         | Great Expectations / dbt tests |
| Lineage         | OpenLineage / dbt docs       |

## Airflow DAG Standards

```python
from airflow.decorators import dag, task
from datetime import datetime, timedelta

@dag(
    schedule='@daily',
    start_date=datetime(2026, 1, 1),
    catchup=False,
    max_active_runs=1,
    default_args={
        'retries': 3,
        'retry_delay': timedelta(minutes=5),
        'retry_exponential_backoff': True,
        'execution_timeout': timedelta(hours=2),
        'on_failure_callback': notify_slack,
    },
    tags=['domain:commerce', 'layer:silver'],
)
def orders_silver_pipeline():

    @task
    def extract():
        # ...

    @task
    def validate_raw(data):
        # Great Expectations check
        # ...

    @task
    def transform(data):
        # dbt run --select orders_silver
        # ...

    @task
    def validate_output(data):
        # ...

    raw = extract()
    valid_raw = validate_raw(raw)
    transformed = transform(valid_raw)
    validate_output(transformed)
```

Rules:
- `catchup=False` always (avoid backfill storms)
- `max_active_runs=1` for idempotency-sensitive pipelines
- `execution_timeout` on every DAG
- `on_failure_callback` for P2+ pipelines

## dbt Project Structure

```
dbt/
  models/
    staging/      — raw source cleanup, 1:1 with source tables
      stg_orders.sql
      stg_users.sql
    intermediate/ — joins, business logic
      int_order_items_enriched.sql
    marts/        — final serving models
      commerce/
        orders.sql
        revenue_daily.sql
  tests/
    generic/
    singular/
  macros/
  seeds/
  snapshots/      — SCD Type 2 tracking
  dbt_project.yml
```

## dbt Model Standards

```sql
-- models/staging/stg_orders.sql
{{ config(
    materialized='incremental',
    unique_key='order_id',
    incremental_strategy='merge',
    on_schema_change='append_new_columns',
    tags=['staging', 'commerce'],
) }}

SELECT
    order_id,
    user_id,
    status,
    total_amount,
    created_at,
    _ingested_at
FROM {{ source('raw', 'orders') }}

{% if is_incremental() %}
WHERE _ingested_at > (SELECT MAX(_ingested_at) FROM {{ this }})
{% endif %}
```

Every model has:
- `materialized` explicitly set
- `unique_key` for incremental models
- `tags` for lineage grouping
- Column-level docs in `schema.yml`

## Incremental Loading

```sql
-- Full refresh: dbt run --full-refresh --select stg_orders
-- Incremental: dbt run --select stg_orders (uses WHERE clause above)
```

Incremental watermark: `_ingested_at` column, not `updated_at` (source systems lie).

## Data Quality Checks (dbt tests)

```yaml
# schema.yml
models:
  - name: stg_orders
    columns:
      - name: order_id
        tests:
          - unique
          - not_null
      - name: status
        tests:
          - accepted_values:
              values: ['pending', 'confirmed', 'shipped', 'cancelled']
      - name: total_amount
        tests:
          - not_null
          - dbt_utils.accepted_range:
              min_value: 0
```

`dbt test` runs after every `dbt run`. Failure blocks downstream models.

## Lineage Tracking

```python
# OpenLineage facet on every Airflow task
from openlineage.airflow import OpenLineagePlugin
# Auto-instruments Airflow operators
# Emits START, COMPLETE, FAIL events to Marquez/DataHub
```

Lineage must be queryable: "what broke downstream of table X?"

## Transformation Standards

- No raw SQL outside dbt models (except emergency hotfixes with PR)
- All business logic in dbt, not Python (auditable, version-controlled)
- Python models allowed for: ML feature engineering, complex aggregations
- Idempotent transforms: running twice = same result

## Claude Kurallari

- `catchup=True` ile Airflow DAG olusturma — backfill storm riski
- dbt modelini `materialized='table'` olarak birakma — incremental dusun
- `unique_key` olmadan incremental model yazma — duplicate veri olusur
- Transformation logic'i Airflow operator'una yazma — dbt'de olmali
- `dbt run` sonrasi `dbt test` calistirmayi atlama
- Watermark olarak `updated_at` kullanma — `_ingested_at` kullan
- Lineage annotation olmadan yeni pipeline deploy etme
