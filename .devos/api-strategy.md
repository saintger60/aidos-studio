---
id: api-strategy
title: API Strategy Protocol
triggers: [api strategy, rest, graphql, grpc, api design, versioning, openapi, api gateway]
domains: [api, backend]
taskTypes: [discovery, feature]
weight: 9
---

# API Strategy Protocol

## API Design Standards

### 1. RESTful Conventions
```
GET    /api/v1/users          List users (paginated)
GET    /api/v1/users/:id      Get single user
POST   /api/v1/users          Create user
PUT    /api/v1/users/:id      Full update
PATCH  /api/v1/users/:id      Partial update
DELETE /api/v1/users/:id      Delete user
```

### 2. Response Format (STANDART)
```json
{
  "data": { ... },
  "meta": {
    "page": 1,
    "perPage": 20,
    "total": 150,
    "totalPages": 8
  },
  "error": null
}
```

Error response:
```json
{
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email is required",
    "details": [
      { "field": "email", "message": "This field is required" }
    ]
  }
}
```

### 3. HTTP Status Codes
```
200 OK              — Basarili GET/PUT/PATCH/DELETE
201 Created         — Basarili POST (kaynak olusturuldu)
204 No Content      — Basarili DELETE (body yok)
400 Bad Request     — Validation hatasi
401 Unauthorized    — Auth gerekli
403 Forbidden       — Yetki yok
404 Not Found       — Kaynak bulunamadi
409 Conflict        — Cakisma (duplicate, vb.)
422 Unprocessable   — Is mantigi hatasi
429 Too Many Req    — Rate limit asildi
500 Internal Error  — Sunucu hatasi
```

### 4. Versioning
```
URL-based: /api/v1/users, /api/v2/users
Header-based: Accept: application/vnd.api.v1+json (alternatif)

Kurallar:
- Major version degisikligi = breaking change
- Minor degisiklik = mevcut version icinde (additive)
- Deprecation notice: min 6 ay onceden
- Eski version: min 12 ay destekle
```

### 5. Pagination
```
Cursor-based (tercih):
  GET /api/v1/users?cursor=abc123&limit=20
  Response: { data: [...], meta: { nextCursor: "def456", hasMore: true } }

Offset-based (basit):
  GET /api/v1/users?page=2&perPage=20
  Response: { data: [...], meta: { page: 2, total: 150 } }
```

### 6. Filtering & Sorting
```
GET /api/v1/users?status=active&role=admin     # filter
GET /api/v1/users?sort=createdAt&order=desc    # sort
GET /api/v1/users?search=john                  # search
GET /api/v1/users?fields=id,name,email         # field selection
```

### 7. Rate Limiting
```
Headers (response):
  X-RateLimit-Limit: 100
  X-RateLimit-Remaining: 95
  X-RateLimit-Reset: 1620000000

Limits:
  Public endpoints:    60 req/min
  Authenticated:       300 req/min
  Admin:               1000 req/min
  Webhook:             10 req/min
```

## OpenAPI / Swagger

Her API endpoint icin OpenAPI spec ZORUNLU:

```yaml
openapi: 3.0.0
info:
  title: {{PROJECT_NAME}} API
  version: 1.0.0
paths:
  /api/v1/health:
    get:
      summary: Health check
      responses:
        '200':
          description: Service is healthy
```

Framework-specific:
- **FastAPI**: Otomatik (/docs endpoint)
- **NestJS**: @nestjs/swagger decorator'lari
- **Express**: swagger-jsdoc + swagger-ui-express
- **Spring Boot**: springdoc-openapi
- **Django**: drf-spectacular
- **.NET**: Swashbuckle

## Claude Kurallari

1. Yeni endpoint -> request/response validation ZORUNLU
2. List endpoint -> pagination ZORUNLU
3. Public endpoint -> rate limiting ZORUNLU
4. Tum endpoint'ler -> structured error response
5. Breaking change -> version bump + migration guide
6. Her endpoint -> en az 1 integration test
