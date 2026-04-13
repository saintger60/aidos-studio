---
id: graphql-protocol
title: GraphQL Protocol
triggers: [graphql, apollo, relay, schema, resolver, mutation, query, subscription, federation]
domains: [backend, api]
taskTypes: [feature, infra-setup]
weight: 7
---

# GraphQL Protocol

## Schema Tasarımı

```graphql
# Naming conventions
type Order {
  id: ID!
  status: OrderStatus!           # Enum — nullable değil
  createdAt: DateTime!
  items: [OrderItem!]!           # Non-null list of non-null items
  customer: User!                # Relation — zorunlu
  totalAmount: Money!            # Custom scalar — float değil
}

# Mutation naming: verb + Noun
type Mutation {
  createOrder(input: CreateOrderInput!): CreateOrderPayload!
  cancelOrder(id: ID!, reason: String): CancelOrderPayload!
}

# Payload pattern — union ile hata yönetimi
union CreateOrderPayload = Order | ValidationError | InsufficientStockError
```

## Cursor-Based Pagination

```graphql
# Relay-spec pagination
type OrderConnection {
  edges: [OrderEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type OrderEdge {
  node: Order!
  cursor: String!
}

type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
}

type Query {
  orders(first: Int, after: String, last: Int, before: String): OrderConnection!
}
```

```typescript
// Cursor = base64(id) — opaque, implementation detail
const cursor = Buffer.from(item.id).toString('base64');
const id = Buffer.from(cursor, 'base64').toString();
```

## DataLoader — N+1 Önleme

```typescript
// Her resolver için DataLoader — batch + cache
import DataLoader from 'dataloader';

// Context'e dataloader ekle — her request yeni instance
export function createLoaders(prisma: PrismaClient) {
  return {
    userById: new DataLoader<string, User>(async (ids) => {
      const users = await prisma.user.findMany({ where: { id: { in: [...ids] } } });
      const map = new Map(users.map(u => [u.id, u]));
      return ids.map(id => map.get(id) ?? new Error(`User ${id} not found`));
    }),

    ordersByUserId: new DataLoader<string, Order[]>(async (userIds) => {
      const orders = await prisma.order.findMany({ where: { userId: { in: [...userIds] } } });
      const map = new Map<string, Order[]>();
      orders.forEach(o => { map.set(o.userId, [...(map.get(o.userId) ?? []), o]); });
      return userIds.map(id => map.get(id) ?? []);
    }),
  };
}

// Resolver
const resolvers = {
  Order: {
    customer: (order, _, ctx) => ctx.loaders.userById.load(order.userId),
  },
};
```

## Resolver Yapısı

```typescript
// Auth middleware
function authenticated<T>(resolver: Resolver<T>): Resolver<T> {
  return (parent, args, ctx, info) => {
    if (!ctx.user) throw new GraphQLError('Unauthorized', { extensions: { code: 'UNAUTHENTICATED' } });
    return resolver(parent, args, ctx, info);
  };
}

const resolvers = {
  Query: {
    order: authenticated(async (_, { id }, ctx) => {
      const order = await ctx.dataSources.orders.findById(id);
      if (!order) throw new GraphQLError('Not Found', { extensions: { code: 'NOT_FOUND' } });
      if (order.userId !== ctx.user.id) throw new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } });
      return order;
    }),
  },
};
```

## Hata Yönetimi

```typescript
// Structured error — extensions ile code
throw new GraphQLError('Validation failed', {
  extensions: {
    code: 'VALIDATION_ERROR',
    fields: [{ field: 'email', message: 'Invalid email format' }],
  },
});

// Stack trace production'da gizle
formatError: (error) => ({
  message: error.message,
  extensions: {
    code: error.extensions?.code ?? 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  },
}),
```

## Federation (Apollo)

```typescript
// Subgraph tanımı
const typeDefs = gql`
  extend schema @link(url: "https://specs.apollo.dev/federation/v2.3")

  type Order @key(fields: "id") {
    id: ID!
    userId: ID! @external
    user: User @requires(fields: "userId")
  }
`;
```

## Query Complexity ve Depth Limit

```typescript
import depthLimit from 'graphql-depth-limit';
import { createComplexityLimitRule } from 'graphql-validation-complexity';

const server = new ApolloServer({
  validationRules: [
    depthLimit(7),
    createComplexityLimitRule(1000),
  ],
  introspection: process.env.NODE_ENV !== 'production',
});
```

---

## Claude Kurallari

1. N+1 sorunu olan her resolver DataLoader kullanmalı — test et.
2. Pagination cursor-based olmalı — offset pagination büyük dataset'lerde yasak.
3. Mutation'lar input type kullanmalı — scalar argüman listesi değil.
4. Stack trace production response'unda olmayacak.
5. Auth kontrolü resolver seviyesinde — her query/mutation'da zorunlu.
6. Introspection production'da disable et (sadece internal tooling için whitelist).
7. Query depth ve complexity limit olmadan schema expose etme.
