---
id: state-management-protocol
title: State Management Protocol
triggers: [state management, redux, zustand, jotai, mobx, recoil, context, state library, tanstack query]
domains: [frontend]
taskTypes: [feature, refactor]
weight: 8
---

# State Management Protocol

## State Categories
| Type | Tool | Location |
|---|---|---|
| Server / async data | React Query or SWR | `hooks/use*.ts` |
| URL / navigation | Router (Next.js, TanStack Router) | URL params |
| Local UI (open/closed, tab) | `useState` / `useReducer` | Component |
| Shared client state | Zustand | `store/` |
| Form state | React Hook Form | Component |
| Complex with undo/history | Redux Toolkit | `store/` |

## React Query (Server State)
- One query key per resource: `['orders', orderId]`
- Centralize query key factories: `orderKeys.detail(id)`, `orderKeys.list(filters)`
- `staleTime: 5 * 60 * 1000` for data that doesn't change per second
- Mutations: always `onMutate` + `onError` rollback for optimistic updates
- Invalidate after mutation: `queryClient.invalidateQueries({ queryKey: orderKeys.all })`

```ts
// Query key factory pattern
export const orderKeys = {
  all: ['orders'] as const,
  list: (filters: OrderFilters) => [...orderKeys.all, 'list', filters] as const,
  detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
}
```

## Optimistic Updates
```ts
useMutation({
  mutationFn: updateOrder,
  onMutate: async (newData) => {
    await queryClient.cancelQueries({ queryKey: orderKeys.detail(newData.id) })
    const previous = queryClient.getQueryData(orderKeys.detail(newData.id))
    queryClient.setQueryData(orderKeys.detail(newData.id), newData)
    return { previous }
  },
  onError: (_err, _newData, context) => {
    queryClient.setQueryData(orderKeys.detail(context.previous.id), context.previous)
  },
  onSettled: (_data, _err, variables) => {
    queryClient.invalidateQueries({ queryKey: orderKeys.detail(variables.id) })
  },
})
```

## Zustand (Client State)
- One store per domain: `useAuthStore`, `useCartStore`
- Slice pattern for large stores
- Selectors: always select minimal state to prevent unnecessary re-renders
- Persist with `zustand/middleware` `persist` — specify storage key explicitly
- Never store server data in Zustand — that's React Query's job

```ts
const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => set((s) => ({ items: [...s.items, item] })),
      total: () => get().items.reduce((sum, i) => sum + i.price, 0),
    }),
    { name: 'cart-store' }
  )
)
```

## Cache Invalidation Rules
- On mutation success: invalidate related queries
- On focus return: React Query auto-refetches with `refetchOnWindowFocus: true` (default)
- Manual invalidation: `queryClient.invalidateQueries` with specific key scope
- Remove stale queries after logout: `queryClient.clear()`

## Claude Kurallari
- Server datasini Zustand'a koyma — React Query kullan
- Query key'leri inline string olarak yazma — factory kullan
- Optimistic update'siz mutation yazma (user-facing action icin)
- Zustand store'a undefined/null initial state bırakma — type-safe defaults koy
