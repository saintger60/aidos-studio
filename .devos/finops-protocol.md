---
id: finops-protocol
title: FinOps — Cloud Cost Engineering
triggers: [finops, cloud cost, cost optimization, aws cost, gcp cost, cost management, unit economics, reserved instances]
domains: [finance, devops, infrastructure]
taskTypes: [performance-tuning, audit]
weight: 7
---

# FinOps — Cloud Cost Engineering

> Cloud bill'in %40'i heba. Visibility → Optimization → Operation dongusu.

## FinOps Principles (FinOps Foundation)

1. **Visibility** — kim neyi tukettigini gor (tag/label, cost report).
2. **Optimization** — right-size, commit, spot, auto-scale.
3. **Operation** — surekli review, accountable team, cadence.

Mindset: **"cost is a shared responsibility"** — sadece finance'in degil, engineering'in de.

## Cost Attribution — Tagging Discipline

Her kaynak su etiketlerle dogmali:

```yaml
tags:
  env: prod              # prod | staging | dev
  team: checkout         # owning team
  service: payments-api  # logical service
  cost_center: CC-1234   # finance code
  product: marketplace   # business line
  created_by: terraform  # iac tool
```

**Untagged resources = kimsenin sorumlu olmadigi maliyet**. AWS Cost Allocation Tags'i acik tut, SCP ile tag zorunlu kil.

**Showback** = "sunu harciyorsun" (bilgi). **Chargeback** = "sunu odeyeceksin" (gercek internal faturalandirma). Showback ile basla.

## Instance Strategy

| Tip | Discount | Commitment | Use for |
|---|---|---|---|
| **On-demand** | 0% | None | Bursty, bilinmeyen workload |
| **Savings Plans** | 40-72% | 1 or 3 yr | Predictable baseline |
| **Reserved** | ~40-60% | 1 or 3 yr | Eski model, Savings Plans > |
| **Spot / Preemptible** | 60-90% | None, interrupted anytime | Stateless, batch, fault-tolerant |

**Target**: baseline load'un %80'i Savings Plan / RI, burst on-demand, batch spot.

## Hidden Costs — Tuzaklar

### 1. Egress bandwidth
AWS egress $0.09/GB (internet), $0.02/GB (cross-AZ). 100TB/ay = $9000. **Scale'de bill'in en buyuk kalemi olabilir**. CloudFront cacheleme, peering, VPC endpoint kullan.

### 2. NAT Gateway
- $0.045/saat (~$33/ay per AZ)
- **$0.045/GB data processing** — 10TB/ay = $450, kimse fark etmez
- Fix: VPC endpoints (S3/DynamoDB free), private subnet'te NAT'a ihtiyaci azalt

### 3. EBS snapshots
Eski snapshot'lar kimsenin sorumlulugunda degil. 500 snapshot x 100GB = gizli $2500/ay. Lifecycle policy zorunlu.

### 4. CloudWatch logs
- Ingestion: $0.50/GB
- Storage: $0.03/GB-ay
Bir `console.log` loop'u bir gecede $500'luk log yazar. Drop at agent, retention kisa tut, S3'e archive.

### 5. S3 requests
PUT: $0.005/1000, GET: $0.0004/1000. Milyar istek'te onemli. Intelligent-Tiering + prefix design + multipart dikkat.

### 6. Cross-AZ traffic
`$0.01/GB` her yon. Microservice AZ'ler arasi chatty ise 10ler bin. Topology-aware routing (k8s `topologyKeys`) kullan.

## Right-sizing

1. **CloudWatch / Prometheus** ile p95 CPU/memory 14 gun.
2. Eger p95 < 40% ise kucult.
3. Tools: AWS Compute Optimizer, Google Recommender, Kubecost (k8s), Cast.ai.

## Auto-Scaling Policy

```
Scale UP   — conservative: yavas scale, spike'i emmek icin ek buffer
Scale DOWN — aggressive: p95 dustukten sonra hizlica kucul
```

Wrong: 5dk hot, 1 saat soguk. Sonuc: gecenin %80'i kullanilmayan capacity. Oguz KEDA / HPA / Cluster Autoscaler ile reactive.

## Unit Economics

Cost'u **business metric**'e bolerek bak:

```
Cost per request      = monthly infra cost / monthly requests
Cost per DAU          = monthly infra cost / DAU
Infra cost as % rev   = monthly infra / monthly revenue
Gross margin          = (revenue - COGS) / revenue
```

**Target**: infra < %10 revenue (SaaS healthy), < %25 marketplace.

Bu metric **trend'i** takip et. Absolute cost $100K/ay'dan $120K/ay'a cikmis olabilir ama revenue 10x ise harika.

## Cost Anomaly Detection

- **AWS Cost Anomaly Detection** — free, alert on delta
- **Cloudability / Vantage / Infracost** — multi-cloud
- **Kubecost** — k8s per-namespace/workload

Daily slack alert: "dun bugun $X sapti, sebep: `ec2-instance-family-c7i` up 40%".

## Commitment Cadence

**Quarterly review**:
- Coverage %: SP/RI ile kapsanan compute % (target 80%).
- Utilization %: alinmis commitment'in kullanimi (target 95%+).
- Expiring soon: 3 ay icinde biten commitment'lari yenile karari.

**Asla** overcommit yapma (reddedilemez 3-yr). Stair-step yaklasim: 1-yr conservative → performance gore 3-yr.

## Multi-cloud Cost Visibility

- **Vantage** — multi-cloud dashboard
- **Infracost** — PR time "this change will cost $X/month"
- **OpenCost** — k8s OSS standard

```yaml
# Infracost in CI — PR guard
- name: Infracost comment
  uses: infracost/actions/comment@v4
  with:
    path: /tmp/infracost.json
    behavior: update
```

PR sahibi daha merge'den once cost delta'yi gorur.

## Wrong vs Right

```
WRONG mindset:
- "cloud snirsiz, gerekirse buyuyeun"
- 100% on-demand, hic review yok
- 50+ untagged resource, "bu neydi?" bilinmiyor
- $50K/ay CloudWatch log ingestion (unutulmus debug flag)
- Cross-AZ chatty microservice trafigi
```

```
RIGHT mindset:
- Monthly FinOps review (eng + finance)
- 80% Savings Plan coverage, 95% utilization
- Tagging policy enforced (SCP)
- Log sampling + retention + S3 archive
- Cost per request SLI dashboard'da
- PR'da Infracost comment
```

## Monthly FinOps Review Template

```
1. Total spend (absolute + vs budget + vs MoM)
2. Top 10 cost drivers (service bazli)
3. Unit economics trend (cost/req, cost/DAU)
4. Savings Plans coverage % & utilization %
5. Anomalies investigated
6. Right-sizing recommendations (top 5)
7. Unused resources (idle EBS, unattached EIPs, old snapshots)
8. Action items + owners + due date
```

## Claude Kurallari

- **Her zaman** yeni resource'a tag/label zorunlu kil (env, team, service, cost_center).
- **Asla** prod'u %100 on-demand birak; 3 ay icinde baseline'a Savings Plan oner.
- **Her zaman** egress, NAT processing, cross-AZ, CloudWatch log maliyetini hesapla (gizli tuzaklar).
- **Her zaman** PR'da Infracost (veya equivalent) comment ekle IaC'li repoda.
- **Her zaman** cost'u unit economics (cost/req, cost/DAU, % revenue) ile raporla, absolute degil.
- **Asla** overcommit (3-yr'lik) oner ilk review'da — 1-yr stair-step.
- **Her zaman** k8s cluster'da Kubecost / OpenCost kur, per-namespace showback.
- Loglarda `console.log` loop / debug flag production'a kacmasin; CI check koy.
- Auto-scale: up conservative, down aggressive.
- Monthly FinOps review cadence kur; eng + finance + product.
