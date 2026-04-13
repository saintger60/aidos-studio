---
id: state-theory-protocol
title: State Theory + URL as State
triggers: [state, url state, query params, state theory, derived state, server state, url as state]
domains: [frontend]
taskTypes: [feature, refactor]
weight: 7
---

# State Theory + URL as State

## State Kategorileri

```typescript
// 8 state kategorisi — her biri için doğru tool

// 1. LOCAL COMPONENT STATE — useState
function Counter() {
  const [count, setCount] = useState(0); // sadece bu component'ta
  return <button onClick={() => setCount(c => c + 1)}>{count}</button>;
}

// 2. LIFTED STATE — parent component'ta
function FilteredList() {
  const [filter, setFilter] = useState(""); // parent'ta — child'lar paylaşıyor
  return (
    <>
      <SearchInput value={filter} onChange={setFilter} />
      <ItemList filter={filter} />
    </>
  );
}

// 3. CONTEXT STATE — theme, auth, locale (seyrek değişen global)
const ThemeContext = createContext<Theme>("light");
function App() {
  const [theme, setTheme] = useState<Theme>("light");
  return (
    <ThemeContext.Provider value={theme}>
      <AppContent />
    </ThemeContext.Provider>
  );
}

// 4. GLOBAL APP STATE — Zustand/Redux (cross-component, sık değişen)
const useCartStore = create<CartState>(set => ({
  items: [],
  addItem: (item) => set(state => ({ items: [...state.items, item] })),
  removeItem: (id) => set(state => ({ items: state.items.filter(i => i.id !== id) })),
}));

// 5. SERVER STATE — React Query/SWR (async, cache, refetch)
function UserProfile({ userId }: { userId: string }) {
  const { data: user, isLoading } = useQuery({
    queryKey: ["user", userId],
    queryFn: () => fetchUser(userId),
    staleTime: 5 * 60 * 1000, // 5 dakika fresh
  });
  if (isLoading) return <Skeleton />;
  return <div>{user?.name}</div>;
}

// 6. URL STATE — router params, query strings (bookmarkable, shareable)
function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = searchParams.get("filter") ?? "all";
  const page = Number(searchParams.get("page") ?? "1");
  // URL: /products?filter=electronics&page=2
}

// 7. FORM STATE — React Hook Form / Formik (form lifecycle)
function LoginForm() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<LoginDto>();
  // ...
}

// 8. BROWSER STATE — cookies, localStorage, sessionStorage
const savedTheme = localStorage.getItem("theme") as Theme | null;
// Persist: tarayıcı kapanınca bile korunur (localStorage)
// Session: tarayıcı kapanınca silinir (sessionStorage)
```

---

## Karar Ağacı: Hangi State Nerede?

```typescript
function decideStateLocation(question: string): string {
  /*
  1. Yalnızca bir component kullanıyor mu?
     → useState (local)

  2. Birkaç yakın component paylaşıyor mu?
     → useState + prop drilling (veya lifted state)

  3. Asenkron/server verisi mi?
     → React Query / SWR (server state)

  4. URL'de olmalı mı? (bookmarkable, shareable, back/forward?)
     → useSearchParams / router params (URL state)

  5. Form lifecycle'ı mı?
     → React Hook Form / Formik (form state)

  6. Tüm uygulama genelinde sık değişiyor mu?
     → Zustand / Redux (global state)

  7. Tema, auth, locale — seyrek değişiyor mu?
     → Context API (context state)

  8. Browser restart'tan sonra da kalsın mı?
     → localStorage / cookie (browser state)
  */
}
```

---

## URL as State — Detay

### Neden URL'de Tutmalı?

```typescript
// URL state'nin avantajları:
// ✓ Bookmarkable: /products?filter=shoes&sort=price&page=3
// ✓ Shareable: URL'yi paylaş → aynı görünüm
// ✓ Back/forward çalışır: browser history entegrasyonu
// ✓ Refresh'te korunur: sayfa yenilense de state kaybolmaz
// ✓ SSR/hydration uyumu: server aynı state'i görür

// YANLIS — useState ile filter (kaybolur, paylaşılamaz)
function ProductList() {
  const [filter, setFilter] = useState("electronics"); // refresh'te sıfırlanır
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("price");
  // URL: /products — hiçbir state görünmüyor
}

// DOGRU — URL state
function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filter = searchParams.get("category") ?? "all";
  const page = Number(searchParams.get("page") ?? "1");
  const sortBy = searchParams.get("sort") ?? "relevance";

  const updateFilter = (category: string) => {
    setSearchParams(prev => {
      prev.set("category", category);
      prev.set("page", "1"); // filter değişince sayfa sıfırla
      return prev;
    });
  };
  // URL: /products?category=electronics&sort=price&page=3
}
```

### URL'e Taşınması Gereken State Örnekleri

```typescript
// Tab selection → URL path veya query param
// YANLIS:
const [activeTab, setActiveTab] = useState("overview");
// DOGRU:
// /dashboard/overview, /dashboard/analytics, /dashboard/settings
// veya: /dashboard?tab=overview

// Pagination → URL
// ?page=3&pageSize=20

// Filter/sort → URL
// ?category=shoes&brand=nike&sort=price-asc&minPrice=50

// Search query → URL
// ?q=typescript+generics

// Modal state (bazı durumlarda) → URL
// /users/123?view=edit — URL ile modal açılıp kapanabilir
// Ama geçici UI modal'ı → useState yeterli
```

---

## URL State Tip Güvenliği

```typescript
// YANLIS — raw searchParams (type-unsafe)
const page = searchParams.get("page"); // string | null
const data = await fetchPage(page); // TypeError: number bekliyor

// DOGRU — validated URL state
import { z } from "zod";

const ProductListParams = z.object({
  category: z.string().default("all"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(20),
  sort: z.enum(["relevance", "price-asc", "price-desc"]).default("relevance"),
});

type ProductListParams = z.infer<typeof ProductListParams>;

function useProductListParams(): ProductListParams {
  const [searchParams] = useSearchParams();
  const raw = Object.fromEntries(searchParams);
  const parsed = ProductListParams.safeParse(raw);
  return parsed.success ? parsed.data : ProductListParams.parse({});
}
```

---

## Server State vs Client State

```typescript
// YANLIS — server state'i global store'da yönet
const useUserStore = create(set => ({
  user: null,
  loading: false,
  fetchUser: async (id: string) => {
    set({ loading: true });
    const user = await fetchUser(id);
    set({ user, loading: false }); // manual cache yönetimi
  },
}));
// Sorunlar: stale data, race condition, refetch logic, error handling manual

// DOGRU — React Query ile server state
// Client store: ephemeral UI state
// React Query: server cache, sync, refetch

// Zustand — sadece CLIENT state (cart, UI preferences)
const useUIStore = create(set => ({
  sidebarOpen: false,
  toggleSidebar: () => set(state => ({ sidebarOpen: !state.sidebarOpen })),
  cartItems: [] as CartItem[],
  addToCart: (item: CartItem) => set(state => ({
    cartItems: [...state.cartItems, item],
  })),
}));

// React Query — SERVER state (user, orders, products)
const useUser = (userId: string) =>
  useQuery({ queryKey: ["user", userId], queryFn: () => fetchUser(userId) });

// Server ve client state ASLA aynı store'da karışmaz
```

---

## Form State Lifecycle

```typescript
type FormStatus =
  | "pristine"    // hiç dokunulmadı
  | "dirty"       // değişti, submit edilmedi
  | "validating"  // async validation çalışıyor
  | "valid"       // validation geçti
  | "invalid"     // validation hatası var
  | "submitting"  // submit çalışıyor
  | "success"     // başarılı submit
  | "error";      // submit hatası

// React Hook Form ile form lifecycle
function OrderForm() {
  const {
    register,
    handleSubmit,
    reset,
    formState: {
      isDirty,       // pristine vs dirty
      isValid,       // valid vs invalid
      isSubmitting,  // submitting durumu
      isSubmitSuccessful, // success durumu
      errors,        // validation errors
    },
  } = useForm<OrderDto>({
    mode: "onChange", // her değişiklikte validate
    defaultValues: { quantity: 1, note: "" },
  });

  const onSubmit = async (data: OrderDto) => {
    // isSubmitting = true (otomatik)
    await placeOrder(data);
    reset(); // success → pristine
    // isSubmitting = false, isSubmitSuccessful = true
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register("quantity", { min: 1, max: 100 })} />
      {errors.quantity && <ErrorMessage>{errors.quantity.message}</ErrorMessage>}
      <button type="submit" disabled={isSubmitting || !isValid}>
        {isSubmitting ? "Placing order..." : "Place Order"}
      </button>
    </form>
  );
}
```

### Optimistic Submission

```typescript
// Optimistic update — hemen UI güncelle, background'da sync et
const queryClient = useQueryClient();

const mutation = useMutation({
  mutationFn: toggleLike,
  onMutate: async (postId) => {
    await queryClient.cancelQueries({ queryKey: ["post", postId] });

    const previousPost = queryClient.getQueryData<Post>(["post", postId]);

    // Optimistik güncelle
    queryClient.setQueryData<Post>(["post", postId], old => ({
      ...old!,
      liked: !old!.liked,
      likeCount: old!.liked ? old!.likeCount - 1 : old!.likeCount + 1,
    }));

    return { previousPost }; // rollback için sakla
  },
  onError: (err, postId, context) => {
    // Hata → rollback
    queryClient.setQueryData(["post", postId], context?.previousPost);
  },
  onSettled: (_, __, postId) => {
    queryClient.invalidateQueries({ queryKey: ["post", postId] });
  },
});
```

---

## Claude Kurallari

1. **Filter, pagination, sort, tab seçimi URL state olmalı.** `useState` ile tutulan ve kullanıcının paylaşmak isteyebileceği her UI state `useSearchParams`'a taşınmalı.

2. **URL state Zod ile validate edilmeli.** `searchParams.get("page")` raw string'i direkt kullanma — `z.coerce.number()` ile parse et ve fallback sağla.

3. **Server state React Query/SWR'da, client state Zustand'da tutulmalı.** Bu ikisi aynı store'da karışmaz — server data'sını global store'a kopyalama.

4. **Form state için React Hook Form kullanılmalı.** `useState` ile manual form yönetimi yasak — validation, dirty tracking, submitting state RHF ile yönetilmeli.

5. **Optimistic update'lerde rollback mekanizması zorunludur.** `useMutation.onMutate` önceki state'i saklayıp `onError`'da geri yüklemeli.

6. **`useContext` performance'a dikkat et.** Sık değişen state Context'e konulmamalı — her consumer re-render olur. Sık değişen global state → Zustand.

7. **Modal/dialog açık state'i URL'e koyma.** Geçici UI state (toast, modal, tooltip) `useState` ile yönetilmeli — URL'i kirletme. Sadece "derin link" gerekiyorsa URL'e al.
