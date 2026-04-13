---
id: recommendation-systems
title: Recommendation Systems
triggers: [recommendation, recommender, collaborative filtering, content based, ml ranking, recsys]
domains: [ml, data]
taskTypes: [feature]
weight: 4
---

# Recommendation Systems Protocol

## Neden ve Türler

Öneri sistemi e-com, medya, eğitim, iş ilanları için temel büyüme motoru.
Yanlış öneri = disengagement, filter bubble, bazen ayrımcılık.

### Ana yaklaşımlar

1. **Content-based filtering** — item feature'larına göre
2. **Collaborative filtering (CF)** — user-item etkileşim matrisinden
   - User-based ("sana benzer kullanıcılar şunu aldı")
   - Item-based ("bu ürüne benzer ürünler")
   - Matrix factorization (SVD, ALS)
3. **Hybrid** — ikisi de birlikte
4. **Deep learning** — Neural CF, Two-Tower, sequence models (SASRec)

## Cold Start Problemi

- **Yeni user** → kişisel veri yok → demographic + popüler fallback
- **Yeni item** → etkileşim yok → content feature'lar
- **Yeni platform** → hiç veri yok → kural-tabanlı başlangıç

```typescript
// WRONG — cold start yok, yeni user'a boş feed
async function getFeed(userId: string) {
  const vec = await embeddings.get(userId); // yoksa null
  return ann.search(vec); // patlar
}

// RIGHT — katmanlı fallback
async function getFeed(userId: string, ctx: Context) {
  const vec = await embeddings.get(userId);
  if (vec) return ann.search(vec, { k: 50 });       // personalized
  const demoVec = await demographicVector(ctx);     // country, device
  if (demoVec) return ann.search(demoVec, { k: 50 });
  return popularityService.topN(50, ctx.locale);    // son çare
}
```

## Evaluation Metrics

### Offline

- **Precision@K** — ilk K öneride kaç isabet
- **Recall@K** — alakalı item'ların kaçı top-K'ya girdi
- **NDCG@K** — sıralama kalitesi (daha üstte olması bonus)
- **MAP** — mean average precision
- **Hit Rate** — en az bir alakalı item var mı

### Online (asıl önemli)

- **CTR** — click-through rate
- **Engagement time** — ne kadar okudu/izledi
- **Conversion rate** — alışveriş, signup
- **Long-term retention** — kısa vadeli clickbait'i filtrele

### Baseline'lar

Her zaman **random** ve **en popüler** baseline'ı karşılaştır.
Model bu iki baseline'ı geçemiyorsa canlıya çıkarma.

## Filter Bubble ve Serendipity

Kullanıcıya sadece sevdiği = echo chamber. Çözüm:

- **Diversity injection** — top-K'ya tür çeşitliliği zorla (MMR algorithm)
- **Exploration vs Exploitation** — ε-greedy, Thompson sampling
- **User control** — "bu tür öneri daha az" butonu

## Fairness

- **Popularity bias** (rich-get-richer) — popüler daha popüler, uzun kuyruk boğulur
- **Demographic fairness** — cinsiyet/yaş bias'ı
- **Item discoverability** — katalog kapsaması metriği

## Latency Mimarisi

```
offline (batch)         → daily job, user embeddings pre-compute
near real-time          → activity event → embedding update (streaming)
real-time serving       → ANN lookup → rerank → cache
```

## Embedding Storage + ANN

- **Redis** (küçük ölçek, hızlı)
- **Pinecone / Weaviate / Milvus** (managed vector DB)
- **FAISS / HNSW** (self-hosted kütüphane)

HNSW (Hierarchical Navigable Small World) = yüksek recall, düşük latency.

## Feature Engineering

```python
# Kullanıcı feature'ları
user_features = {
    "age_bucket": "25-34",
    "locale": "tr-TR",
    "device": "ios",
    "recent_categories": ["electronics", "books"],  # son 7 gün
    "avg_session_min": 12.3,
}

# Item feature'ları
item_features = {
    "category": "electronics/headphones",
    "price_minor": 299900,
    "brand": "Sony",
    "tags": ["wireless", "noise-cancelling"],
    "age_days": 14,  # yeniliği ödüllendir
}

# Context feature'lar
ctx_features = {
    "time_of_day": "evening",
    "day_of_week": "friday",
    "device": "mobile",
}
```

## Negative Sampling

CF training'de sadece pozitif veri var — "kullanıcı tıkladı".
Model "her şey pozitif" öğrenmesin diye rastgele negatif örnekle.

Popülerlik-düzeltilmiş negatif sampling daha iyi sonuç verir.

## Two-Tower Model (Basit TypeScript Gösterimi)

```typescript
// Gerçekte TF/PyTorch kullanılır; burada sadece fikir
type UserVec = number[];
type ItemVec = number[];

function userTower(features: UserFeatures): UserVec { /* MLP */ }
function itemTower(features: ItemFeatures): ItemVec { /* MLP */ }

function score(u: UserVec, i: ItemVec): number {
  return dot(u, i); // ya da cosine
}

// Serving
async function recommend(userId: string) {
  const uVec = userTower(await getUserFeatures(userId));
  const candidates = await ann.search(uVec, { k: 200 });  // retrieval
  const reranked = await rerankModel.score(uVec, candidates); // ranking
  return diversify(reranked, { maxPerCategory: 3 }).slice(0, 20);
}
```

## Model Serving

- **Batch predictions** — gece hesapla, gün içi göster (düşük maliyet, stale)
- **Real-time scoring** — kullanıcı istediğinde hesapla (taze, pahalı)
- **Hybrid** — retrieval batch, ranking real-time (en yaygın)

Cache TTL: 5–15 dk (stale-while-revalidate).

## A/B Test Zorunlu

Yeni model canlıya tek seferde **asla** çıkmaz.
- %1 shadow traffic → metrik karşılaştır
- %10 experiment → sequential test (peeking yok)
- %50 → %100 ramp-up
- Holdout group uzun vadeli etki için

Referans: `core/experiments/ab-testing-rigor.md`

## Ters Örnek

```
WRONG:
  - Herkese "en popüler 50" göster
  - Cold start yok
  - A/B test yok, CTR'ye bakıp deploy
  - Diversity yok, filter bubble
  → Engagement plateau, marka zararı

RIGHT:
  - Two-tower retrieval + rerank + diversity
  - Cold start layered fallback
  - Offline NDCG + online A/B
  - Fairness metric dashboard
```

## Claude Kurallari

- Öneri modelini **her zaman** random + popüler baseline ile karşılaştır
- Cold start için **katmanlı fallback** zorunlu (user → demo → popular)
- Filter bubble'ı engelle — diversity injection (MMR) default
- A/B test olmadan model swap etme — shadow → partial → full
- Offline metric (NDCG) pozitif ≠ online kazanç — ikisini de izle
- Popularity bias metriği dashboard'da olmalı (long-tail coverage)
- Embedding'leri düzenli **rebuild** et (drift engellenir)
- Feature store kullan — training-serving skew'i engelle
- Latency SLO tanımla (< 150ms p95 retrieval+rerank)
- User kontrol mekanizması ekle ("bu öneri tipini azalt")
