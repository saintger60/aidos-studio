---
id: search-protocol
title: Search Protocol
triggers: [search, elasticsearch, opensearch, algolia, meilisearch, typesense, full text search, arama]
domains: [infrastructure, backend]
taskTypes: [feature, infra-setup]
weight: 7
---

# Search Protocol

## Arama Seviyeleri

### Level 1: Basic (SQL LIKE)
```
Kucuk veri seti (<10K kayit) icin yeterli:
WHERE name ILIKE '%query%'
+ Index: pg_trgm extension (PostgreSQL)
```

### Level 2: Full-Text Search (FTS)
```
Orta veri seti (10K-1M kayit):
PostgreSQL: tsvector + tsquery + GIN index
MySQL: FULLTEXT index
SQLite: FTS5
```

### Level 3: Dedicated Search Engine
```
Buyuk veri seti (>1M kayit) veya gelismis ozellikler:
- Meilisearch (basit, hizli, self-hosted)
- Algolia (managed, en hizli, pahali)
- Elasticsearch (en guclu, karmasik)
- Typesense (Algolia alternatifi, acik kaynak)
```

## Arama UX

```
1. Instant search: 300ms debounce ile tusleme sirasinda sonuc
2. Autocomplete: max 5 oneri
3. Fuzzy matching: yazim hatasi toleransi ("iphne" -> "iPhone")
4. Highlighting: eslesen kelimeleri vurgula
5. Filters: kategori, fiyat aralik, tarih, vb.
6. Sort: relevance (default), tarih, fiyat, populerlik
7. Empty results: "Sonuc bulunamadi" + oneri ("Bunu mu demek istediniz?")
8. Recent searches: son 5 arama (localStorage)
```

## API Endpoint
```
GET /api/v1/search?q=query&category=X&page=1&limit=20

Response:
{
  "data": [{ "id": "...", "title": "...", "highlight": "..." }],
  "meta": { "total": 150, "took": 12 },
  "facets": { "category": [{ "name": "Electronics", "count": 45 }] }
}
```
