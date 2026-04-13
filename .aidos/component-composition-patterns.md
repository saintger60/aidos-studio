---
id: component-composition-patterns
title: Component Composition Patterns
triggers: [component composition, react patterns, vue, svelte, compound components, render props, slots, children]
domains: [frontend]
taskTypes: [feature, refactor]
weight: 7
---

# Component Composition Patterns — React, Vue, Svelte

> Her pattern'in dogru kullanim alani var. HOC kullanarak modern React yazamazsin.

---

## Karar Agaci

```
Logic yeniden kullanmak istiyorum:
  → Custom Hook (React modern varsayilan)

UI sarmalamayi zorla (auth, analytics, theme):
  → HOC (legacy, sparingly)

Flexible render isleme:
  → Render Props (legacy, hooks daha iyi)

Parent-child API (Tabs.Tab, Select.Option):
  → Compound Components

Logic + UI ayri:
  → Headless Components

Dis form library, uncontrolled element:
  → Uncontrolled + ref

Form validation, controlled state:
  → Controlled Component
```

---

## Custom Hooks — Modern Varsayilan

```typescript
// WRONG: Logic component icinde gomulmus
function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchUser(userId)
      .then(setUser)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage error={error} />;
  return <div>{user?.name}</div>;
}

// RIGHT: Logic hook'ta ayri
function useUser(userId: string) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchUser(userId)
      .then(data => { if (!cancelled) setUser(data); })
      .catch(err => { if (!cancelled) setError(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId]);

  return { user, loading, error };
}

// Component sadece rendering
function UserProfile({ userId }: { userId: string }) {
  const { user, loading, error } = useUser(userId);
  if (loading) return <Spinner />;
  if (error) return <ErrorMessage error={error} />;
  return <div>{user?.name}</div>;
}
// Bonus: useUser birden fazla component'ta yeniden kullanilabilir
```

---

## HOC — Higher-Order Component (Legacy, Sparingly)

```typescript
// Hala gecerli kullanim alani: auth guard, analytics wrapper
// Yeni kodda tercih etme, hooks daha temiz

// WRONG: HOC nesting cehennemi
export default withAuth(withAnalytics(withTheme(withPermissions(UserDashboard))));

// HOC'u kabul edilebilir kullanim (tek katman, net amac):
function withAuth<P extends { user: User }>(
  Component: React.ComponentType<P>,
) {
  return function AuthenticatedComponent(props: Omit<P, 'user'>) {
    const user = useAuthStore(s => s.user);
    if (!user) return <Navigate to="/login" />;
    return <Component {...(props as P)} user={user} />;
  };
}

// Tercih: HOC yerine custom hook
function useRequireAuth() {
  const user = useAuthStore(s => s.user);
  const router = useRouter();
  useEffect(() => {
    if (!user) router.push('/login');
  }, [user]);
  return { user };
}
```

---

## Compound Components — Parent-Child API

```typescript
// Select.Option, Tabs.Tab gibi — parent state yonetiyor, child declare ediyor

// Context ile implementation
interface TabsContextValue {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}
const TabsContext = createContext<TabsContextValue | null>(null);

function Tabs({ children, defaultTab }: { children: ReactNode; defaultTab: string }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

Tabs.Tab = function Tab({ id, label }: { id: string; label: string }) {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs.Tab must be inside Tabs');
  return (
    <button
      className={ctx.activeTab === id ? 'active' : ''}
      onClick={() => ctx.setActiveTab(id)}
    >
      {label}
    </button>
  );
};

Tabs.Panel = function Panel({ id, children }: { id: string; children: ReactNode }) {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs.Panel must be inside Tabs');
  return ctx.activeTab === id ? <div>{children}</div> : null;
};

// Kullanim — cok temiz API
<Tabs defaultTab="overview">
  <Tabs.Tab id="overview" label="Overview" />
  <Tabs.Tab id="settings" label="Settings" />
  <Tabs.Panel id="overview"><OverviewContent /></Tabs.Panel>
  <Tabs.Panel id="settings"><SettingsContent /></Tabs.Panel>
</Tabs>
```

---

## Headless Components — Logic Without UI

```typescript
// Headless: Logic + state, UI yok — kullanici kendi UI'ini yazar
// Ornekler: Headless UI, Radix UI, React Aria, TanStack Table

// WRONG: UI ve logic birbirine bagli
function Dropdown({ items, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Item | null>(null);
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)}>{selected?.label ?? 'Select...'}</button>
      {open && (
        <ul style={{ position: 'absolute', background: 'white' }}>
          {items.map(item => <li onClick={() => { setSelected(item); setOpen(false); }}>{item.label}</li>)}
        </ul>
      )}
    </div>
  );
}

// RIGHT: Headless hook, UI serbestinde
function useDropdown<T>(items: T[]) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<T | null>(null);
  return {
    isOpen: open,
    selected,
    toggle: () => setOpen(o => !o),
    select: (item: T) => { setSelected(item); setOpen(false); },
    getButtonProps: () => ({ onClick: () => setOpen(o => !o), 'aria-expanded': open }),
    getItemProps: (item: T) => ({ onClick: () => { setSelected(item); setOpen(false); } }),
  };
}

// Kullanici kendi UI'ini yazar
function MyDropdown({ items }: { items: { id: string; label: string }[] }) {
  const dropdown = useDropdown(items);
  return (
    <div className="my-custom-dropdown">
      <button {...dropdown.getButtonProps()}>{dropdown.selected?.label ?? 'Secin'}</button>
      {dropdown.isOpen && (
        <ul className="my-custom-list">
          {items.map(item => (
            <li key={item.id} {...dropdown.getItemProps(item)}>{item.label}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

---

## Controlled vs Uncontrolled

```typescript
// Controlled: React state'i surdurer — her degisiklik bildirilir
function ControlledInput({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) {
  return <input value={value} onChange={e => onChange(e.target.value)} />;
}

// Uncontrolled: DOM state'i surdurer — sadece submit'te okunur
function UncontrolledForm() {
  const nameRef = useRef<HTMLInputElement>(null);
  const handleSubmit = () => {
    console.log(nameRef.current?.value);
  };
  return (
    <form onSubmit={handleSubmit}>
      <input ref={nameRef} defaultValue="" />
      <button type="submit">Submit</button>
    </form>
  );
}

// Ne zaman controlled:
// - Real-time validation
// - Diger UI elementleri input degerine bagimli
// - Format/mask uygulama

// Ne zaman uncontrolled:
// - Basit form, sadece submit
// - Dis library ile entegrasyon (file input)
// - Performance kritik (bircok input)
```

---

## Vue — Composables (Custom Hook Ekvivalenti)

```typescript
// Vue 3 Composition API ile composable
// useFetch.ts
export function useFetch<T>(url: Ref<string>) {
  const data = ref<T | null>(null);
  const loading = ref(true);
  const error = ref<Error | null>(null);

  watchEffect(async () => {
    loading.value = true;
    try {
      const res = await fetch(url.value);
      data.value = await res.json();
    } catch (e) {
      error.value = e as Error;
    } finally {
      loading.value = false;
    }
  });

  return { data, loading, error };
}

// Component'ta kullanim
const { data: user, loading } = useFetch<User>(computed(() => `/api/users/${userId.value}`));
```

---

## Svelte — Stores

```typescript
// svelte/store ile reactive state
import { writable, derived } from 'svelte/store';

// Writable store
const count = writable(0);
count.update(n => n + 1);
count.set(42);

// Derived store (computed)
const doubled = derived(count, $count => $count * 2);

// Custom store (composable gibi)
function createCart() {
  const { subscribe, update } = writable<CartItem[]>([]);
  return {
    subscribe,
    addItem: (item: CartItem) => update(items => [...items, item]),
    removeItem: (id: string) => update(items => items.filter(i => i.id !== id)),
    total: derived({ subscribe }, $items => $items.reduce((sum, i) => sum + i.price, 0)),
  };
}
export const cart = createCart();
```

---

## Claude Kurallari

1. HOC nesting (2+ katman) goruldugunde custom hook refactor onerisi yap.
2. Component icinde 20+ satir logic varsa custom hook'a cikarma onerilmeli.
3. Yeni React kodu yazarken class component onerilmez — functional + hooks.
4. Compound component pattern: parent context saglamadan child kullanilirsa error firlatmali.
5. Headless UI / Radix kullanilabilecek yerde teker yeniden icat etme — mevcut kutuphaneler tercih edilmeli.
6. Controlled/uncontrolled karistirilmasi (controlled'a gecis warning) React console'da yakalanir — PR'da test edilmeli.
7. Vue composable ve Svelte store isimlendirmesi `use*` / `create*` prefixiyle tutarli olmali.
