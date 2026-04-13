---
id: data-governance
title: Data Governance Protocol
triggers: [data governance, data catalog, data stewardship, data classification, lineage, governance]
domains: [data, compliance]
taskTypes: [audit, docs]
weight: 5
---

# Data Governance Protocol

## Data Catalog

All datasets registered in DataHub / Amundsen before use in production.

Required metadata per dataset:
```yaml
name: orders_silver
domain: commerce
owner: commerce-team@org.com
steward: john.doe@org.com
description: "Cleaned and deduplicated orders from bronze layer"
schema_version: "2.1.0"
sla:
  freshness: 1h
  availability: 99.5%
tags: [pii:low, domain:commerce, layer:silver]
lineage:
  upstream: [raw.orders, raw.order_items]
  downstream: [gold.revenue_daily, ml.churn_features]
```

Undocumented datasets blocked from gold layer promotion.

## Data Ownership

```
Domain Team   → owns data in their domain (schema, quality, freshness)
Platform Team → owns infrastructure (storage, compute, catalog tooling)
Data Steward  → named individual, accountable for compliance
```

Ownership enforced via CODEOWNERS equivalent in data catalog. Schema changes require owner approval.

## PII Classification

| Class     | Examples                              | Controls Required                     |
|-----------|---------------------------------------|---------------------------------------|
| PII-High  | SSN, passport, health data            | Encryption, access audit, masking     |
| PII-Med   | Email, phone, name, address           | Masking in non-prod, access log       |
| PII-Low   | Country, age bucket, cohort           | No masking required                   |
| Non-PII   | Aggregated metrics, anonymous events  | Standard controls                     |

Classification stored in catalog. Re-classified annually.

## Data Masking

```sql
-- Dynamic masking for non-prod access
CREATE MASKING POLICY mask_email AS (val STRING) RETURNS STRING ->
  CASE
    WHEN CURRENT_ROLE() IN ('ANALYST_PROD') THEN val
    ELSE REGEXP_REPLACE(val, '(.).*(@.*)', '\\1***\\2')
  END;

ALTER TABLE users MODIFY COLUMN email
  SET MASKING POLICY mask_email;
```

PII-Med and PII-High masked in staging/dev automatically. Production access requires role + justification.

## Retention and Deletion Policies

| Data Type         | Retention | Deletion Method                |
|-------------------|-----------|--------------------------------|
| Transactional     | 7 years   | Archive to cold storage at 2y  |
| User events       | 2 years   | Hard delete after expiry       |
| PII (inactive)    | 90 days   | Crypto shredding               |
| Audit logs        | 5 years   | Tamper-evident archive         |
| ML training data  | 3 years   | Anonymized after 1y            |

Deletion requests (GDPR right-to-erasure) fulfilled within 30 days. Tracked in compliance ticket system.

## Right-to-Erasure Workflow

```python
# gdpr_deletion.py
def process_deletion_request(user_id: str, ticket_id: str):
    """
    1. Identify all datasets containing user_id
    2. For compacted Kafka topics: produce tombstone (null value, user_id key)
    3. For data warehouse: DELETE or crypto-shred
    4. For ML models: flag for retraining if user was in training set
    5. Log completion to audit trail
    """
    datasets = catalog.find_datasets_by_pii_entity('user_id', user_id)
    for dataset in datasets:
        dataset.delete_entity(user_id)
        audit.log(ticket_id, dataset.name, 'deleted', user_id)
    compliance.close_ticket(ticket_id, evidence=audit.get_evidence(ticket_id))
```

## Quality SLAs

```yaml
# Per dataset quality contract
quality:
  completeness: 99.5%        # non-null rate for required fields
  accuracy: 99.0%            # passes validation rules
  freshness: 1h              # max age of data
  uniqueness: 100%           # no duplicates on primary key
  consistency: 99.9%         # referential integrity
```

Quality measured by Great Expectations, reported to catalog. Breach triggers alert to owner.

## Access Control

```yaml
# Column-level access policy
policies:
  - resource: orders_silver.user_id
    roles: [ANALYST_PROD, ML_ENGINEER]
    environments: [prod]
    audit: true

  - resource: orders_silver.user_id
    roles: [ANALYST_STAGING]
    environments: [staging]
    transform: mask
    audit: false
```

Access to PII-High requires:
1. Role-based access (approved by data steward)
2. Purpose limitation documented
3. Access logged and reviewed quarterly

## Data Lineage Requirements

Every pipeline must emit lineage events:

```python
# OpenLineage facet (auto-emitted by Airflow + dbt integrations)
# For custom pipelines:
from openlineage.client import OpenLineageClient
from openlineage.client.run import RunEvent, RunState, Job, Run, Dataset

client = OpenLineageClient.from_environment()
client.emit(RunEvent(
    eventType=RunState.COMPLETE,
    job=Job(namespace="commerce", name="orders-silver-transform"),
    run=Run(runId=run_id),
    inputs=[Dataset(namespace="s3://bronze", name="orders")],
    outputs=[Dataset(namespace="s3://silver", name="orders")],
))
```

## Claude Kurallari

- PII iceren kolonu catalog'a kaydetmeden ve masking policy uygulamadan kullanma
- Veriyi sahipsiz (owner atamasiz) birakmak yasak
- GDPR silme talebini 30 gun icinde kapat — traceability icin audit log zorunlu
- Prod PII datasete staging/dev rolunden dogrudan erisim verme
- Retention politikasi gecmis veriyi silme sorgusunu onay almadan calistirma
- ML model egitiminde PII-High verisi kullanma — anonymize et
- Lineage event emit etmeyen yeni pipeline deploy etme
