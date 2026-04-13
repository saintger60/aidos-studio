---
id: data-quality
title: Data Quality
triggers: [data quality, great expectations, dbt tests, freshness, data sla, validation, data contracts]
domains: [data, testing]
taskTypes: [test, audit]
weight: 6
---

# Data Quality (Great Expectations, dbt tests, Freshness SLOs)

## Veri Kalitesi Boyutları

1. **Completeness** — beklenen yerde null yok
2. **Accuracy** — gerçeğe uyuyor
3. **Consistency** — sistemler arası aynı değer
4. **Timeliness** — yeterince taze
5. **Uniqueness** — istenmeyen duplicate yok
6. **Validity** — schema/kurallara uygun

Tek bir sayı ile özetlenmez — boyut bazında ölçülür.

## Data Contracts İlişkisi

Schema contract = validity. Ama data quality contract'tan **geniştir**:
schema doğru olsa bile değerler anlamsız olabilir (örn. amount=0 hepsi).

Referans: `core/data/data-contracts.md`

## Great Expectations

Python tabanlı data validation framework. Pipeline sınırlarında kullan.

```python
import great_expectations as gx

context = gx.get_context()
suite = context.add_expectation_suite("orders_suite")

# Expectation'lar — iş kurallarını yansıtır
suite.add_expectation(gx.expectations.ExpectColumnValuesToNotBeNull(column="order_id"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeUnique(column="order_id"))
suite.add_expectation(
    gx.expectations.ExpectColumnValuesToBeBetween(
        column="amount_minor", min_value=1, max_value=10_000_000,  # 100k TRY
    )
)
suite.add_expectation(
    gx.expectations.ExpectColumnValuesToMatchRegex(
        column="currency", regex=r"^[A-Z]{3}$",
    )
)

# Checkpoint — otomatik koşu
checkpoint = context.add_checkpoint(
    name="daily_orders_check",
    validations=[{"batch_request": batch_request, "expectation_suite_name": "orders_suite"}],
)
result = checkpoint.run()
if not result.success:
    alert_slack(result)  # veri incident
```

Data Docs: GE otomatik HTML rapor üretir → paydaş görür.

## dbt Tests

SQL-tabanlı, dbt modelleri için built-in validation.

```yaml
# models/marts/fct_orders.yml
version: 2
models:
  - name: fct_orders
    description: "Tamamlanmış sipariş fact tablosu"
    columns:
      - name: order_id
        description: "Unique order identifier"
        tests:
          - not_null
          - unique
      - name: customer_id
        tests:
          - not_null
          - relationships:
              to: ref('dim_customers')
              field: customer_id
      - name: status
        tests:
          - accepted_values:
              values: ['placed', 'paid', 'shipped', 'cancelled', 'refunded']
      - name: amount_minor
        tests:
          - dbt_utils.expression_is_true:
              expression: ">= 0"
```

### Custom singular test

```sql
-- tests/amount_matches_lines.sql
-- Her order'ın toplam tutarı item'ların toplamına eşit olmalı
SELECT
  o.order_id,
  o.amount_minor,
  SUM(i.line_total_minor) AS items_total
FROM {{ ref('fct_orders') }} o
JOIN {{ ref('fct_order_items') }} i USING (order_id)
GROUP BY o.order_id, o.amount_minor
HAVING o.amount_minor <> SUM(i.line_total_minor)
-- Sonuç dönerse test FAIL
```

CI'da `dbt test` zorunlu gate. Schedule job'da da çalışmalı.

## Freshness SLO

```yaml
# models/sources.yml
version: 2
sources:
  - name: raw
    database: prod
    tables:
      - name: orders_stream
        loaded_at_field: ingested_at
        freshness:
          warn_after: { count: 30, period: minute }
          error_after: { count: 2, period: hour }
```

```
Çalıştır: dbt source freshness
→ WARN → Slack
→ ERROR → PagerDuty
```

Her kritik tabloya SLO ver. SLO yoksa kimse fark etmez.

## Schema Drift Detection

Upstream'de yeni kolon, silinen kolon, type değişikliği → downstream breakage.

Tools:
- **Monte Carlo** — anomaly + lineage
- **Bigeye** — automated thresholds
- **Soda Core** — open source, YAML config
- **Datafold** — diff based

```yaml
# soda checks
checks for orders:
  - row_count > 0
  - missing_count(order_id) = 0
  - duplicate_count(order_id) = 0
  - freshness(placed_at) < 1h
  - schema:
      warn:
        when required column missing:
          - order_id
          - amount_minor
      fail:
        when forbidden column present:
          - credit_card_number  # data leak guard
```

## Data Observability — 5 Pillar

1. **Freshness** — ne kadar taze?
2. **Volume** — beklenen row count geldi mi?
3. **Schema** — kolonlar değişti mi?
4. **Distribution** — null rate, min/max, mean kaydı
5. **Lineage** — upstream/downstream bağımlılıklar

Bir boyut fail → otomatik ticket + owner Slack ping.

## Anomaly Detection

Basit threshold: bugünkü row count son 30 gün ortalamasının 0.5x–2x aralığında mı?
Değilse alert. Daha gelişmiş: ARIMA, Prophet, isolation forest.

## Data Incidents

Severity: SEV1 (exec dashboard yanlış) / SEV2 (kritik report) / SEV3 (internal).
Blast radius ölç: kaç dashboard, kaç downstream model, kaç kullanıcı etkilendi?
Rollback yolları: `dbt run --full-refresh`, snapshot restore, warehouse time travel.
Her incident postmortem: data + code + process düzeltmesi.

## Ters Örnek

```
WRONG:
  - Raw data'ya doğrudan güven
  - Test yok, schema drift unnoticed
  - Dashboard saatlerce yanlış
  - CFO toplantıda yanlış sayı ile karar aldı
  → Trust kaybı, "data yalan söylüyor"

RIGHT:
  - Ingest'te GE validation
  - Transform'da dbt tests
  - Serving'de freshness SLO
  - Observability araç + incident süreci
  → Veri güvenilirliği + hızlı iyileştirme
```

## Validation Noktaları

```
[source] → GE ingestion check → [raw]
       → dbt tests          → [staging]
       → dbt contracts      → [marts]
       → freshness SLO      → [BI / app]
```

Her sınırda kontrol — "hep downstream'de yakalarız" geç kalır.

## Claude Kurallari

- Veri pipeline'ının **her sınırında** validation zorunlu (ingestion, transform, serving)
- `dbt test` CI gate'ine bağlı — kırmızı = deploy yok
- Kritik her tablo için **freshness SLO** tanımlı + alert rule
- Schema drift **sessizce** kabul edilmez — forbidden column list ekle (secret/PII)
- Row count / null rate / distribution anomaly alert'leri aktif
- Data incident'leri severity + blast radius ile ticket'lanır
- Primary key `not_null` + `unique` test'i **zorunlu** (default)
- Referential integrity için `relationships` test'leri yaz
- Data owner takım data product için SLA yayınlar
- "Trust but verify" — raw upstream data'ya direkt güvenme, validate et
