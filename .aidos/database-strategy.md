---
id: database-strategy
title: Database Strategy Protocol
triggers: [database, db, postgres, mysql, mongodb, sql, nosql, schema, strategy, data store, veritabani]
domains: [database, backend]
taskTypes: [feature, infra-setup, discovery]
weight: 9
---

# Database Strategy Protocol

## Migration Yonetimi

### Kurallar
```
1. Her schema degisikligi = migration dosyasi (ASLA manual DB edit)
2. Migration'lar geri alinabilir olmali (up + down)
3. Data migration != schema migration (ayri dosyalar)
4. Production'da destructive migration YASAK (drop column, drop table)
5. Buyuk tablo migration -> batch isleme (lock onleme)
```

### Framework Mapping
| Adapter | Migration Tool | Komut |
|---------|---------------|-------|
| nextjs | Drizzle / Prisma | drizzle-kit push / prisma migrate |
| fastapi | Alembic | alembic upgrade head |
| django | Django migrations | python manage.py migrate |
| express | Drizzle / Knex | drizzle-kit push / knex migrate |
| nestjs | TypeORM / Prisma | typeorm migration:run |
| go | golang-migrate | migrate up |
| spring-boot | Flyway / Liquibase | gradle flywayMigrate |
| dotnet | EF Core | dotnet ef database update |
| rails | ActiveRecord | rails db:migrate |
| laravel | Artisan | php artisan migrate |

### Seed Data
```
Her proje icin:
- seeds/ klasoru (test data)
- Admin user seed (ilk calistirmada)
- Demo data seed (development icin)
- ASLA production data seed'de hardcoded secret
```

## Connection Pooling

```
Development:  pool_size = 5
Staging:      pool_size = 10
Production:   pool_size = 20 (per instance)

Kurallar:
- ASLA connection leak (finally/defer ile kapat)
- Health check: pool status monitoring
- Idle timeout: 30s
- Max lifetime: 300s
```

## Query Performance

### N+1 Onleme
```
YANLIS: for user in users: user.posts  (N+1 query)
DOGRU:  User.include(:posts).all        (eager load)
DOGRU:  select_related / prefetch_related (Django)
DOGRU:  .Include(u => u.Posts)           (.NET)
```

### Index Strategy
```
1. Primary key: otomatik index
2. Foreign key: DAIMA index ekle
3. Sik filtrelenen kolonlar: index ekle
4. Composite index: sik birlikte sorgulanan kolonlar
5. Full-text search: dedicated search index (pg_trgm, Elasticsearch)
```

### Query Limits
```
- Max query time: 500ms (development'ta WARN)
- Max rows returned: 1000 (pagination ZORUNLU)
- No SELECT * (sadece gerekli kolonlar)
- Explain analyze: slow query'lerde ZORUNLU
```

## Backup & Recovery

```
Automated backups:
  - Full backup: gunluk (02:00 UTC)
  - Incremental: saatlik
  - Retention: 30 gun
  - Test restore: haftalik (otomatik)

Point-in-time recovery:
  - WAL archiving (PostgreSQL)
  - Binary log (MySQL)
  - Replay capability: son 30 gun
```

## Caching Strategy

### Cache Layers
```
L1: Application memory (in-process, <1ms)
    - Config, feature flags, static data
    - TTL: app lifetime veya 5min

L2: Redis / Memcached (<5ms)
    - Session data, API responses, computed values
    - TTL: 5min - 1hour

L3: CDN (<50ms)
    - Static assets, images, public API responses
    - TTL: 1hour - 1day

L4: Browser cache
    - Static assets: Cache-Control: max-age=31536000
    - API responses: Cache-Control: no-cache (ETag ile)
```

### Cache Invalidation
```
Stratejiler:
1. TTL-based: en basit, eventual consistency
2. Event-based: data degisince cache temizle
3. Version-based: cache key'e version ekle

Kural: "There are only two hard things in CS:
        cache invalidation and naming things."
        -> Suphede TTL kullan, overthink etme
```

## .env.example
```
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname
DATABASE_POOL_SIZE=10
REDIS_URL=redis://localhost:6379
CACHE_TTL=300
```
