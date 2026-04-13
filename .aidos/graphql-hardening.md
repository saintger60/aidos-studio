---
id: graphql-hardening
title: GraphQL Production Hardening
triggers: [graphql, query depth, query complexity, persisted queries, graphql security, n+1]
domains: [api, backend, security]
taskTypes: [security-review, performance-tuning]
weight: 6
---

# GraphQL Production Hardening Protocol

GraphQL = güçlü ama footgun bol. N+1 sorgu, DoS-able deep nesting, açık introspection, leaked stack trace, field-level auth eksikliği. Ship etmeden önce **7 kapı** kapatılmalı.

## 1) N+1 Sorun ve DataLoader

```js
// WRONG - 100 post = 101 query
Post: { author: (post) => db.user.findById(post.authorId) }

// RIGHT - DataLoader request-scoped batching
import DataLoader from 'dataloader'

function createLoaders() {
  return {
    user: new DataLoader(async (ids) => {
      const users = await db.user.findMany({ where: { id: { in: ids } } })
      const byId = new Map(users.map(u => [u.id, u]))
      return ids.map(id => byId.get(id) ?? null)  // ID sirasini koru
    })
  }
}

// Her request'te yeni loader (cross-request cache YASAK, data stale olur)
app.use('/graphql', (req, _, next) => { req.loaders = createLoaders(); next() })

// Resolver: Post: { author: (post, _, { loaders }) => loaders.user.load(post.authorId) }
// 100 post = 1 query (batch)
```

## 2) Query Complexity + 3) Depth Limit

```graphql
# Kotu niyetli: 100 * 100 * 100 = 1M item
{ posts(first: 100) { comments(first: 100) { author { posts(first: 100) { id } } } } }
```

```js
import { createComplexityRule, simpleEstimator, fieldExtensionsEstimator } from 'graphql-query-complexity'
import depthLimit from 'graphql-depth-limit'

const complexityRule = createComplexityRule({
  maximumComplexity: 1000,
  estimators: [fieldExtensionsEstimator(), simpleEstimator({ defaultComplexity: 1 })],
  createError: (max, actual) => new Error(`Too expensive: ${actual}/${max}`)
})

new ApolloServer({ schema, validationRules: [depthLimit(7), complexityRule] })
// schema: posts(first: Int!): [Post]! @cost(complexity: 5, multipliers: ["first"])
```

## 4) Persisted Queries (Allowlist)

Client arbitrary query yazamasın — sadece bilinen hash çalışır:

```js
// Client (Apollo)
createPersistedQueryLink({ sha256, useGETForHashedQueries: true }).concat(httpLink)
// Server: persistedQueries: { cache: redisCache, ttl: 900 }
```

Build-time query extract → registry → runtime allowlist. Schema değişmese bile saldırı yüzeyi küçülür.

## 5) Introspection — Production Kapat

```js
new ApolloServer({
  introspection: process.env.NODE_ENV !== 'production',
  // veya plugin ile authenticated-only: IntrospectionQuery'yi admin disi reddet
})
```

## 6) Field-Level Auth

Query-level auth yetmez; **her field** kendi iznine sahip:

```graphql
type User {
  id: ID!
  email: String! @auth(requires: [SELF, ADMIN])
  creditCard: String @auth(requires: [SELF])
  role: Role! @auth(requires: [ADMIN])
}
```

```js
// Directive implementation
import { mapSchema, getDirective, MapperKind } from '@graphql-tools/utils'

function authDirective(schema) {
  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig) => {
      const auth = getDirective(schema, fieldConfig, 'auth')?.[0]
      if (!auth) return fieldConfig
      const { resolve = defaultFieldResolver } = fieldConfig
      fieldConfig.resolve = async (src, args, ctx, info) => {
        if (!ctx.user) throw new Error('Unauthenticated')
        const allowed = auth.requires.some(role => checkRole(ctx.user, role, src))
        if (!allowed) throw new Error('Forbidden')
        return resolve(src, args, ctx, info)
      }
      return fieldConfig
    }
  })
}
```

## 7) Error Masking

```js
// WRONG: stack trace client'a sizar ("ECONNREFUSED postgres:5432...")
// RIGHT: formatError ile mask, internal log ayri
new ApolloServer({
  formatError: (err) => {
    logger.error('GraphQL error', { err })
    if (err.extensions?.code === 'INTERNAL_SERVER_ERROR') {
      return { message: 'Internal server error', extensions: { code: 'INTERNAL_SERVER_ERROR', requestId: ctx.requestId } }
    }
    return err
  }
})
```

## Pagination / Rate Limit / Subscriptions / Versioning

**Pagination**: offset DEĞİL, Relay cursor spec — `posts(first, after, last, before): PostConnection` + `edges/pageInfo/cursor`.

**Rate limit**: request sayısı değil, **complexity cost** bazlı bucket:
```js
const cost = await calculateComplexity(query)
if (!await rateLimit.consume(userId, cost)) throw new Error('Rate limited')
```

**Subscriptions**: `onConnect`'te token verify, `withFilter` ile field-level filter:
```js
subscriptions: { onConnect: async (p) => {
  const user = await verifyToken(p.authToken); if (!user) throw new Error('Unauthorized'); return { user }
}}
// withFilter(() => pubsub.asyncIterator(['POST_ADDED']), (payload, _, { user }) => canSee(user, payload))
```

**Schema versioning**: versiyon yok → `@deprecated` ile evolve et, field kaldırma yasak (major outage).

## Yanlış vs Doğru Toplu

```js
// WRONG - acik introspection + no depth limit + no complexity + no auth directive
new ApolloServer({ schema, resolvers })

// RIGHT - tum kapilar kapali
new ApolloServer({
  schema: authDirective(schema),
  introspection: false,
  validationRules: [depthLimit(7), complexityRule({ maximumComplexity: 1000 })],
  persistedQueries: { cache: redisCache },
  formatError,
  plugins: [usageReporting, apolloArmor]
})
```

## Claude Kurallari

- N+1 sorununu DataLoader ile çöz; loader **request-scoped**, cross-request cache yasak
- `graphql-query-complexity` + `graphql-depth-limit` her GraphQL server'da zorunlu (max depth 7, cost 1000)
- Production'da introspection **kapalı** ya da authenticated-only
- Persisted queries / allowlist'i CI'da üret; prod arbitrary query almasın
- Field-level auth directive (`@auth`) her sensitive field'a koy; query-level auth yetmez
- `formatError` ile stack trace maskele; internal log ayrı
- Pagination = Relay cursor connection, offset kullanma
- Rate limit cost bazlı olmalı, request bazlı değil
- Subscription `onConnect`'te auth + `withFilter` ile field-level filter zorunlu
- Schema breaking change yasak; `@deprecated` ile evolve et
- Apollo Armor paketi (`@escape.tech/graphql-armor`) tek satırda 7 kontrolü açar
