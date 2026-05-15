# 12 — State: Zustand + React Query

> 🎯 **Mục tiêu:** Hiểu khi nào dùng Zustand, khi nào dùng React Query, khi nào dùng `useState` thường. Đọc kỹ `authStore.ts` và `cartStore.ts` — 2 file core.

---

## ⏱️ 5 phút hiểu nhanh

State trong React được chia làm 3 loại:

```
┌─────────────────────────────────────────────────────────────────┐
│  3 LOẠI STATE — DÙNG CÔNG CỤ NÀO?                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. CLIENT STATE (dữ liệu user kiểm soát)                       │
│     Ví dụ: user đăng nhập, giỏ hàng, theme dark/light           │
│     → Dùng ZUSTAND                                              │
│     → Persist qua localStorage nếu cần                          │
│                                                                 │
│  2. SERVER STATE (dữ liệu từ API)                               │
│     Ví dụ: list sản phẩm, chi tiết đơn hàng                     │
│     → Dùng REACT QUERY                                          │
│     → Tự cache, retry, refetch                                  │
│                                                                 │
│  3. UI STATE (state tạm thời 1 component)                       │
│     Ví dụ: modal mở/đóng, input value                           │
│     → Dùng useState THƯỜNG                                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

🔑 **Quy tắc vàng:** Nếu state phải sync giữa 2 component không có quan hệ cha-con → dùng Zustand. Nếu data từ API → dùng React Query. Còn lại → `useState`.

---

## 📦 Phần 1 — Zustand cơ bản

### Zustand là gì?

Zustand là **state management library** cho React — đối thủ Redux, MobX. Tại sao em chọn Zustand?

| Tiêu chí | Zustand | Redux Toolkit | Context API |
|----------|---------|---------------|-------------|
| Bundle size | **1 KB** | 20 KB+ | Built-in |
| Provider wrap | **KHÔNG cần** | Cần `<Provider>` | Cần `<Provider>` |
| Boilerplate | **Tối thiểu** | Action, Reducer, Slice | Nhiều |
| Re-render | **Tự động optimize** (per-selector) | Cần `useSelector` cẩn thận | Tất cả consumers |
| TypeScript | **Native** | Native | Manual |
| DevTools | Có (qua middleware) | Có sẵn | Không |

**Kết luận:** Zustand đơn giản nhất, đủ dùng cho app vừa. Redux quá phức tạp cho project capstone.

### Tạo store cơ bản

```typescript
import { create } from 'zustand';

interface CounterState {
  count: number;
  increment: () => void;
  reset: () => void;
}

const useCounter = create<CounterState>((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
  reset: () => set({ count: 0 }),
}));

// Dùng trong component:
const count = useCounter((s) => s.count);
const increment = useCounter((s) => s.increment);
```

🔑 **Hai pattern set state:**
- `set({ count: 5 })` — replace state mới.
- `set((state) => ({ count: state.count + 1 }))` — dùng previous state (an toàn với async).

---

## 🔐 Phần 2 — Đọc authStore.ts từng dòng

**📁 `src/stores/authStore.ts` (167 dòng)**

### Phần State Type (line 24-38)

```typescript
interface AuthState {
  // State
  user: User | null;             // 👉 null = chưa đăng nhập
  isAuthenticated: boolean;       // 👉 boolean tiện cho route guard
  isLoading: boolean;             // 👉 true khi đang call /login, /signup
  isInitialized: boolean;         // 🔑 true sau khi hydrate xong

  // Actions (functions)
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => void;
  hydrate: () => Promise<void>;
  setUser: (user: User | null) => void;
}
```

🔑 **Tại sao có cả `user` lẫn `isAuthenticated`?**
- `user: null` đủ để biết chưa login (`!user`).
- Nhưng có 1 trường hợp: `user` chưa load xong (`isLoading`), không có nghĩa là chưa login.
- `isAuthenticated` flag rõ ràng hơn cho route guard kiểm tra.

🔑 **Tại sao có `isInitialized`?**
- Khi app load lần đầu, app chưa biết user có login hay không (cần check localStorage + call `/auth/me`).
- Trong khoảng thời gian này (~50-200ms), route guard không nên redirect vội.
- `isInitialized = false` → guard render `null`, chờ.
- `isInitialized = true` → guard quyết định.

### Phần Initial State (line 41-49)

```typescript
export const useAuthStore = create<AuthState>((set, get) => ({
  // ─── Initial State ──────────────────────────────────────
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,  // 👉 Chỉ TRUE sau khi hydrate() chạy xong

  setUser: (user: User | null) => {
    set({ user, isAuthenticated: !!user });
    //                            ▲
    //                            !! convert User|null thành boolean
  },
  // ...
}));
```

### Action `login` (line 56-66)

```typescript
login: async (payload: LoginPayload) => {
  set({ isLoading: true });  // 👉 1. Báo UI đang loading
  try {
    // 🔑 2. Gọi service (Axios POST /api/auth/signin)
    const { accessToken, user } = await authService.login(payload);

    // 🔑 3. Lưu access token vào localStorage
    localStorage.setItem('accessToken', accessToken);
    //         ▲
    //         💡 Persist qua reload. Refresh token đã ở HTTP-only cookie.

    // 🔑 4. Update state
    set({ user, isAuthenticated: true, isLoading: false });
  } catch (error) {
    set({ isLoading: false });  // 👉 5. Tắt loading khi error
    throw error;  // 🔑 Re-throw để component bắt
    //   ▲
    //   💡 Tại sao re-throw? Store chỉ quản state, không show toast.
    //   Component (signin-form.tsx) bắt error → show toast/inline message.
  }
},
```

### Action `register` (line 78-87)

```typescript
register: async (payload: RegisterPayload) => {
  set({ isLoading: true });
  try {
    await authService.register(payload);
    set({ isLoading: false });
    // ⚠️ KHÔNG set user/isAuthenticated!
    //   Register chỉ tạo account, chưa có session.
    //   User phải verify email + login lại.
  } catch (error) {
    set({ isLoading: false });
    throw error;
  }
},
```

### Action `clearSession` (line 98-101)

```typescript
clearSession: () => {
  localStorage.removeItem('accessToken');
  set({ user: null, isAuthenticated: false, isInitialized: true });
  //                                        ▲
  //                                        👉 Vẫn TRUE để route guard biết
  //                                        không phải đang loading.
},
```

🔑 **Khác `logout`:**
- `logout()` gọi backend `/auth/logout` để xoá refresh token DB.
- `clearSession()` chỉ client-side — dùng khi backend đã reject session (vd: refresh token đã hết hạn).

### Action `logout` (line 113-127)

```typescript
logout: async () => {
  try {
    await authService.logout();
    //          ▲
    //          POST /api/auth/logout
    //          Backend: prisma.refreshToken.deleteMany()
  } catch {
    // 💡 Ignore lỗi — vẫn clear state ngay cả khi backend lỗi
    //   (offline mode chẳng hạn).
  } finally {
    localStorage.removeItem('accessToken');

    // 🔑 Pattern đặc biệt: reset isInitialized về false rồi true ngay
    set({ user: null, isAuthenticated: false, isInitialized: false });
    set({ isInitialized: true });
    //   ▲
    //   💡 Vì sao 2 lần set? Tránh flash UI giữa state transition.
    //   Khi `isAuthenticated` flip từ true→false, route guard có thể
    //   render <Navigate /> trước khi URL navigate xong. Set null tạm
    //   thời (isInitialized=false → render null) làm bridge.
  }
},
```

### Action `hydrate` (line 133-165) — Quan trọng nhất

```typescript
hydrate: async () => {
  const token = localStorage.getItem('accessToken');

  // 👉 1. Không có token → guest, dừng luôn
  if (!token) {
    set({ isInitialized: true });
    return;
  }

  // 🔑 2. Token có sẵn nhưng đã hết hạn → thử refresh
  if (isJwtExpired(token)) {
    try {
      const newToken = await authService.refreshToken();
      // ▲ POST /api/auth/refresh-token
      //   (refresh cookie tự gửi)
      localStorage.setItem('accessToken', newToken);
    } catch {
      // 💡 Cả refresh cookie cũng hết hạn → user thực sự là guest
      localStorage.removeItem('accessToken');
      set({ user: null, isAuthenticated: false, isInitialized: true });
      return;
    }
  }

  // 👉 3. Token hợp lệ → lấy profile user
  set({ isLoading: true });
  try {
    const user = await authService.getProfile();
    // ▲ GET /api/auth/me (với token mới)
    set({ user, isAuthenticated: true, isLoading: false, isInitialized: true });
  } catch {
    // 💡 Backend reject token → clear hết
    localStorage.removeItem('accessToken');
    set({ user: null, isAuthenticated: false, isLoading: false, isInitialized: true });
  }
},
```

### Hydrate được gọi từ đâu?

**📁 `src/App.tsx:86-87`**

```typescript
const hydrate = useAuthStore((s) => s.hydrate);
useEffect(() => { hydrate(); }, [hydrate]);
//        ▲
//        💡 Chạy 1 lần khi App mount.
//        Sau đó isInitialized = true, route guard quyết định được.
```

---

## 🛒 Phần 3 — Đọc cartStore.ts từng dòng

**📁 `src/stores/cartStore.ts` (118 dòng)**

### Helper `sameItem` (line 17-19)

```typescript
function sameItem(
  a: CartItem,
  b: { productId: string; variantId?: string | null }
): boolean {
  return a.productId === b.productId &&
         (a.variantId ?? null) === (b.variantId ?? null);
}
```

🔑 **Tại sao cần helper này?**
- 1 product có nhiều variant (Vàng cỡ 7, Vàng cỡ 8, Bạc cỡ 7...).
- Cart phải treat các variant khác nhau như item riêng biệt.
- So sánh phải đủ cả `productId` + `variantId`.

`?? null` ép `undefined` thành `null` để compare nhất quán.

### Persist middleware (line 33-104)

```typescript
export const useCartStore = create<CartState>()(
  persist(                       // 🔑 Middleware persist
    (set, get) => ({             // 👉 Store factory
      items: [],
      addItem: ...,
      removeItem: ...,
      // ...
    }),
    {
      name: 'linea-cart',        // 🔑 localStorage key
    },
  ),
);
```

🔑 **Cách `persist` hoạt động:**
1. Khi state thay đổi → tự `localStorage.setItem('linea-cart', JSON.stringify(state))`.
2. Khi app load → tự `JSON.parse(localStorage.getItem('linea-cart'))` rồi `set(parsed)`.
3. Survive page refresh!

### Action `addItem` (line 41-58)

```typescript
addItem: (item, quantity = 1) => {
  const { items } = get();  // 👉 1. Đọc state hiện tại
  const existingIndex = items.findIndex((i) => sameItem(i, item));

  if (existingIndex >= 0) {
    // 🔑 2a. Product+variant đã có → tăng quantity
    const updated = [...items];
    const newQty = Math.min(
      updated[existingIndex].quantity + quantity,
      item.maxStock,  // ⚠️ Cap tại maxStock — không cho add quá tồn
    );
    updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
    set({ items: updated });
  } else {
    // 🔑 2b. Item mới → thêm vào cuối array
    set({ items: [...items, { ...item, quantity }] });
  }
},
```

### Action `updateQuantity` (line 75-88)

```typescript
updateQuantity: (productId, quantity, variantId) => {
  if (quantity <= 0) {
    get().removeItem(productId, variantId);  // 👉 quantity 0 → remove luôn
    return;
  }

  set({
    items: get().items.map((item) =>
      sameItem(item, { productId, variantId })
        ? { ...item, quantity: Math.min(quantity, item.maxStock) }
        : item,
    ),
  });
},
```

### Selector helpers (line 109-117)

```typescript
export const selectCartCount = (state: CartState) =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);

export const selectCartSubtotal = (state: CartState) =>
  state.items.reduce((sum, item) => {
    const price = item.discountPrice ?? item.price;  // 👉 Ưu tiên giá KM
    return sum + price * item.quantity;
  }, 0);
```

**Dùng trong component:**
```typescript
const count = useCartStore(selectCartCount);
const subtotal = useCartStore(selectCartSubtotal);
```

🔑 **Tại sao tách selector ra ngoài?**
- Tái sử dụng được.
- Test dễ (pure function).
- Memoize được với `useShallow` nếu cần.

---

## 🔄 Phần 4 — Cart Sync với Server (useCartSync)

**📁 `src/hooks/useCartSync.ts` (123 dòng)**

### Flow đầy đủ

```
┌────────────────────────────────────────────────────────────────────┐
│   GUEST USER                                                       │
│   - Cart chỉ ở localStorage (key linea-cart)                       │
│   - Không sync server                                              │
└────────────────────────────────────────────────────────────────────┘
                              │
                              ▼ Login
┌────────────────────────────────────────────────────────────────────┐
│   useCartSync triggers (isAuthenticated changes false → true)      │
│                                                                    │
│   1. Đọc cart local từ Zustand                                     │
│   2. For each item: POST /api/cart (push lên server)               │
│      - Nếu product không tồn tại → remove khỏi local cart          │
│   3. GET /api/cart (lấy merged cart từ server)                     │
│   4. useCartStore.replaceItems(serverCart)                         │
│                                                                    │
│   Sau bước này: local cart = server cart                           │
└────────────────────────────────────────────────────────────────────┘
                              │
                              ▼ User add/remove/update cart
┌────────────────────────────────────────────────────────────────────┐
│   Subscribe to Zustand changes                                     │
│                                                                    │
│   useCartStore.subscribe((state, prevState) => {                   │
│     - Diff items (added/removed/updated)                            │
│     - Fire-and-forget POST/DELETE/PUT /api/cart                     │
│     - Lỗi → silent (cart local là source of truth)                  │
│   })                                                                │
└────────────────────────────────────────────────────────────────────┘
                              │
                              ▼ Logout
┌────────────────────────────────────────────────────────────────────┐
│   hasSynced = false                                                 │
│   Subscribe unsubscribe                                             │
│   Local cart vẫn còn (UX tốt, user quay lại vẫn thấy cart cũ)      │
└────────────────────────────────────────────────────────────────────┘
```

### Code đọc chi tiết

```typescript
export function useCartSync() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasSynced = useRef(false);  // 🔑 Tránh sync nhiều lần

  // EFFECT 1: Initial sync khi login
  useEffect(() => {
    if (!isAuthenticated) {
      hasSynced.current = false;
      return;
    }

    if (hasSynced.current) return;  // ⚠️ Đã sync rồi, không làm lại
    hasSynced.current = true;

    const syncCart = async () => {
      try {
        const localItems = useCartStore.getState().items;

        // 1. Push từng item lên server
        for (const item of localItems) {
          try {
            await cartService.addToCart(item.productId, item.quantity, item.variantId);
          } catch {
            // Product không còn → remove khỏi local
            useCartStore.getState().removeItem(item.productId, item.variantId);
          }
        }

        // 2. Fetch merged cart
        const serverCart = await cartService.getCart();
        const merged = serverCart.items.map(serverItemToCartItem);
        useCartStore.getState().replaceItems(merged);
      } catch {
        // 💡 Server lỗi → giữ local cart, không break UX
      }
    };

    syncCart();
  }, [isAuthenticated]);

  // EFFECT 2: Mirror changes ra server
  useEffect(() => {
    if (!isAuthenticated) return;

    // 🔑 Subscribe to Zustand store changes
    const unsubscribe = useCartStore.subscribe((state, prevState) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      if (state.items === prevState.items) return;

      // Diff added/removed/updated
      const added = state.items.filter(
        (item) => !prevState.items.find((p) => sameItem(p, item)),
      );
      // ... (removed, updated tương tự)

      // Fire-and-forget API calls
      for (const item of added) {
        cartService.addToCart(...).catch(() => {});
      }
      // ...
    });

    return unsubscribe;  // 🔑 Cleanup khi logout
  }, [isAuthenticated]);
}
```

🔑 **Pattern đặc biệt:**
- **Local cart = source of truth** cho UX (instant).
- **Server cart = persistence** (cross-device sync).
- Nếu server fail, UX không break.

---

## 📡 Phần 5 — React Query

### React Query là gì?

**Vấn đề:** Mọi component fetch API đều phải viết:
```typescript
const [data, setData] = useState(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

useEffect(() => {
  setLoading(true);
  fetch('/api/products')
    .then((res) => res.json())
    .then(setData)
    .catch(setError)
    .finally(() => setLoading(false));
}, []);
```

Code lặp lại 100 lần ở 100 component → nightmare.

**React Query giải quyết:**
```typescript
const { data, isLoading, error } = useQuery({
  queryKey: ['products'],
  queryFn: () => fetch('/api/products').then((r) => r.json()),
});
```

Bonus tự động:
- **Cache** — call lần 2 nhanh hơn.
- **Dedupe** — 5 component cùng gọi `useProducts` chỉ ra 1 request.
- **Refetch** — refocus tab → refetch tự động (optional).
- **Stale-while-revalidate** — return data cũ ngay, refetch ngầm.
- **Retry** — fail thì retry N lần.

### Cấu hình QueryClient

**📁 `src/App.tsx:73-81`**

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,     // 🔑 Data tươi trong 5 phút
      retry: 1,                       // 🔑 Retry 1 lần nếu fail
      refetchOnWindowFocus: false,    // 🔑 Không refetch khi focus tab
    },
  },
});
```

**3 option quan trọng:**

| Option | Ý nghĩa | Em chọn |
|--------|---------|---------|
| `staleTime` | Data được coi là "tươi" trong khoảng thời gian này, không refetch | **5 phút** — đủ giảm tải server |
| `retry` | Số lần retry khi query fail | **1** — fail 1 lần ok, fail 2 lần là real issue |
| `refetchOnWindowFocus` | Tự refetch khi user quay lại tab | **false** — annoying cho UX |

### Đọc useProductQueries.ts

**📁 `src/hooks/useProductQueries.ts`**

```typescript
export function useProducts(params?: ProductQueryParams) {
  return useQuery({
    queryKey: ['products', params],
    //         ▲
    //         🔑 Key có params → mỗi filter là 1 cache riêng
    //         Vd: useProducts({category:'nhan'}) ≠ useProducts({category:'vong'})
    queryFn: () => productService.getProducts(params),
    enabled: !!params,
    //       ▲
    //       🔑 Nếu params undefined → KHÔNG fetch.
    //       Dùng khi data của param đến muộn (vd: chờ user select).
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => productService.getProduct(slug!),
    enabled: !!slug,
    //       ▲
    //       URL hợp lệ mới fetch — tránh slug=undefined.
  });
}

export function useFeaturedProducts(limit = 8) {
  return useQuery({
    queryKey: ['products', 'featured', limit],
    queryFn: () => productService.getFeaturedProducts(limit),
  });
}

export function useCategoryTree() {
  return useQuery({
    queryKey: ['categories', 'tree'],
    queryFn: productService.getCategoryTree,
    staleTime: 5 * 60 * 1000,  // 🔑 Override staleTime global
  });
}
```

### Mutation (POST/PUT/DELETE)

```typescript
const { mutate, isPending } = useMutation({
  mutationFn: (data) => productService.create(data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    // 🔑 Sau khi create thành công, invalidate cache list products
    //   → list sẽ refetch tự động.
    toast.success('Đã tạo sản phẩm');
  },
  onError: (error) => {
    toast.error(getErrorMessage(error));
  },
});

// Gọi:
mutate({ name: 'Nhẫn vàng', price: 1000000 });
```

### Cache key strategy

```
┌─────────────────────────────────────────────────────────────────┐
│  QUERY KEY = ARRAY (như string array)                           │
│                                                                 │
│  ['products']                       → All products list         │
│  ['products', 'featured']           → Featured                  │
│  ['products', 'featured', 8]        → Featured top 8            │
│  ['products', {category:'nhan'}]    → Products in category nhan │
│  ['product', 'abc']                 → Single product slug=abc   │
│                                                                 │
│  💡 Hierarchy: invalidate ['products'] = invalidate cả          │
│     ['products', 'featured'], ['products', {...}], etc.         │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📊 Phần 6 — Tổng kết: Khi nào dùng cái nào?

### Bảng quyết định nhanh

```
┌───────────────────────────────────────────────────────────────────────┐
│  CÂU HỎI                                  → CÔNG CỤ                   │
├───────────────────────────────────────────────────────────────────────┤
│  Data từ /api/...?                        → React Query               │
│  Data persist qua refresh (theme, cart)?  → Zustand + persist          │
│  Data persist qua session (auth)?         → Zustand (manual storage)   │
│  Data tạm trong 1 component (modal)?      → useState                   │
│  Data cần share 2 component cha-con?      → Props hoặc Context         │
│  Data cần share 2 component không liên quan? → Zustand                 │
│  Form input?                              → React Hook Form            │
│  URL params (filter, page)?               → useSearchParams (router)   │
└───────────────────────────────────────────────────────────────────────┘
```

### Bảng so sánh chi tiết

| | useState | Zustand | React Query |
|--|----------|---------|-------------|
| **Scope** | Component | Global | Cache server data |
| **Source** | User input | User state | API |
| **Persist** | Không | Optional | Cache memory + optional persist |
| **Re-render** | All consumers | Per-selector | Per-query |
| **Async** | Manual useEffect | Manual | Built-in |
| **Use case** | Modal open, input value | Auth, cart | Products list, orders |

---

## 📌 Tóm tắt 5 ý chính

1. **3 loại state cần 3 công cụ khác nhau**: Server (React Query), Client persistent (Zustand), UI tạm thời (useState).
2. **Zustand không cần Provider, không cần action/reducer** — chỉ `create()` là xong.
3. **`isInitialized` flag** trong authStore để tránh flash UI giữa lúc hydrate.
4. **Cart pattern hybrid**: Local Zustand + persist localStorage + sync server khi login.
5. **React Query queryKey là array** — hierarchical, invalidate parent invalidate luôn children.

---

## ❓ Q&A cố vấn (20 câu)

### 1. "Tại sao em dùng Zustand thay vì Redux?"

> Dạ:
> - Zustand chỉ **1KB**, Redux Toolkit ~20KB+ → bundle size nhỏ hơn.
> - **Không cần Provider** wrap component, không cần action creator, không cần reducer/slice → ít boilerplate hơn nhiều.
> - Project em chỉ có 3 store (auth, cart, user) → Redux quá overkill.
>
> **So sánh thực tế:** Vercel dashboard, Linear, Excalidraw đều dùng Zustand. Redux phù hợp với app rất lớn có complex state machine.

### 2. "React Query khác Zustand thế nào? Sao phải có cả hai?"

> - **Zustand** quản lý **client state** — user controls (auth, cart, theme).
> - **React Query** quản lý **server state** — API data với cache, refetch, retry.
>
> Nếu chỉ dùng Zustand: phải tự code cache, loading, error, refetch cho mỗi API call → repetitive, dễ bug.
> Nếu chỉ dùng React Query: không có chỗ lưu auth/cart (chưa phải server data tự nhiên).
>
> Hai thư viện complementary, không competing.

### 3. "Cart lưu ở đâu? Refresh browser còn không?"

> Dạ cart lưu **client-side** ở 2 chỗ:
> - **Zustand state** (memory) — fast access.
> - **localStorage** (qua `persist` middleware) — survive page refresh.
>
> Key localStorage là `linea-cart`. F5 → Zustand tự rehydrate từ localStorage.
>
> Khi user login, em sync với server qua `useCartSync` hook → cross-device sync.

### 4. "Khi user login lại, cart cũ có bị mất không?"

> KHÔNG mất. Em merge:
> 1. Đọc cart **local** (Zustand).
> 2. Push từng item lên server (`POST /api/cart`).
> 3. Server merge với cart **server cũ** (nếu user đã login từ thiết bị khác).
> 4. GET cart đã merged.
> 5. `useCartStore.replaceItems(merged)`.
>
> User vừa mua A ở guest, login xong vẫn thấy A + thêm B đã có sẵn ở server.

### 5. "Tại sao access token lưu localStorage chứ không cookie?"

> Trade-off security vs convenience:
> - **localStorage**: JS đọc được → có thể bị XSS đọc trộm. Nhưng access token chỉ sống 15m → thiệt hại giới hạn.
> - **HTTP-only cookie**: XSS không đọc được. Nhưng phải xử lý CSRF (token, double-submit), phức tạp hơn.
>
> Refresh token dài hạn 7d → em lưu HTTP-only cookie (an toàn cao). Access ngắn → localStorage chấp nhận rủi ro thấp.

### 6. "Nếu attacker đọc localStorage ăn cắp token thì sao?"

> Đó là XSS attack. Em mitigate:
> 1. React tự escape JSX → input user không inject HTML.
> 2. `helmet()` set Content-Security-Policy.
> 3. KHÔNG dùng `dangerouslySetInnerHTML`.
> 4. Access token chỉ 15m → attacker chỉ có 15m window.
>
> Vẫn còn risk: thư viện third-party có XSS. Đây là lý do em không dùng quá nhiều lib.

### 7. "`hydrate()` chạy khi nào? Sao cần `isInitialized`?"

> `hydrate()` chạy **1 lần khi App mount** (App.tsx line 87: `useEffect(hydrate, [])`):
> 1. Check localStorage có accessToken không.
> 2. Nếu có và còn hạn → call /auth/me lấy user info.
> 3. Nếu có nhưng hết hạn → call /refresh-token rồi /auth/me.
> 4. Nếu không có hoặc fail → guest.
>
> `isInitialized` là flag báo hiệu bước 1-4 xong chưa. Trong khi false, route guard render `null` (chờ). True rồi mới redirect (login/home).
>
> Nếu không có flag này: user F5 trang `/tai-khoan` → flash redirect về `/dang-nhap` trước khi `/auth/me` xong → UX rối.

### 8. "`persist` middleware làm gì? Có lưu cả password không?"

> `persist` middleware tự động:
> - Lắng nghe state change → `localStorage.setItem(key, JSON.stringify(state))`.
> - Khi store init → `JSON.parse(localStorage.getItem(key))` rồi merge vào state.
>
> Project em chỉ `cartStore` dùng `persist`. `authStore` em KHÔNG dùng `persist` vì:
> - User object có thể chứa email — không nên lưu full vào localStorage.
> - Em chỉ lưu **accessToken** manual qua `localStorage.setItem('accessToken', xxx)`.
> - User object được fetch lại qua /auth/me khi hydrate.
>
> **Password TUYỆT ĐỐI KHÔNG** lưu localStorage (hoặc bất kỳ đâu phía client).

### 9. "Subscribe vs useSelector — Zustand có gì khác Redux?"

> Zustand cho phép 2 cách dùng:
> 1. **Hook selector** (trong component):
>    ```typescript
>    const user = useAuthStore((s) => s.user);
>    ```
>    Tự re-render khi `user` change.
>
> 2. **`subscribe()` (ngoài component)** trong `useCartSync.ts`:
>    ```typescript
>    useCartStore.subscribe((state, prevState) => {
>      // Diff và call API
>    });
>    ```
>    Subscribe vẫn fire kể cả component không re-render.
>
> Redux phải dùng `store.subscribe()` ngoài component hoặc `useSelector` trong component. Zustand đơn giản hơn.

### 10. "QueryKey hierarchy là gì?"

> QueryKey là array, React Query treat như **prefix tree**:
> - `['products']`
> - `['products', 'featured']`
> - `['products', { category: 'nhan' }]`
>
> Khi gọi `queryClient.invalidateQueries({ queryKey: ['products'] })`, **TẤT CẢ query bắt đầu bằng `['products']`** sẽ bị invalidate.
>
> Dùng để: tạo sản phẩm mới → invalidate `['products']` → mọi danh sách products tự refetch.

### 11. "Stale-while-revalidate là gì?"

> Pattern này: React Query trả data **cũ (cached)** ngay lập tức cho component (không loading state), đồng thời call API **ngầm** để fetch mới. Khi data mới về, component re-render.
>
> UX: User cảm thấy app **instant**, không bao giờ thấy spinner.
>
> Khi nào trigger refetch?
> - Khi component mount.
> - Khi `staleTime` qua (data hết tươi).
> - Khi window focus (nếu enable).

### 12. "`refetchOnWindowFocus: false` — sao em tắt?"

> Default React Query refetch khi user quay lại tab. Em tắt vì:
> - Storefront page (homepage, danh mục) refetch mỗi lần focus → spam server.
> - User UX không cảm thấy cần (data sản phẩm không đổi giây-giây).
>
> Nếu cần realtime (admin notification, order status), có thể bật cho query đó.

### 13. "Cache eviction — khi nào React Query xoá cache?"

> Default `gcTime: 5 phút`. Sau khi **không có component nào dùng query** trong 5 phút, cache bị xoá.
>
> Em không override, dùng default. Nếu cần keep cache lâu (offline-first), có thể tăng lên.

### 14. "Selector trong Zustand re-render thế nào?"

> ```typescript
> // ✅ Tốt: chỉ re-render khi user change
> const user = useAuthStore((s) => s.user);
>
> // ❌ Xấu: re-render khi BẤT KỲ field nào trong store change
> const state = useAuthStore();
> ```
>
> Zustand dùng `Object.is()` so sánh giá trị return của selector. Nếu giống cũ → không re-render.

### 15. "Subscribe leak — em có lo memory leak không?"

> Trong `useCartSync.ts`:
> ```typescript
> useEffect(() => {
>   const unsubscribe = useCartStore.subscribe(...);
>   return unsubscribe;  // 🔑 Cleanup khi unmount
> }, [isAuthenticated]);
> ```
>
> `return unsubscribe` quan trọng — React tự gọi khi component unmount hoặc dependency change. Không có dòng này → leak.

### 16. "Em dùng Context API ở đâu không?"

> Có 1 chỗ: `ThemeProvider` (từ `next-themes`) wrap App để theme dark/light. Dùng Context vì next-themes đã tích hợp sẵn.
>
> Còn auth, cart em dùng Zustand vì Context có 2 nhược điểm:
> - Re-render mọi consumer khi value thay đổi.
> - Phải wrap component trong Provider.

### 17. "Multi-tab — 2 tab thay đổi cart, có sync không?"

> KHÔNG sync giữa 2 tab cùng browser. Mỗi tab có Zustand state riêng. Khi tab 1 add cart, localStorage update, nhưng tab 2 không tự reload.
>
> Để sync, cần `BroadcastChannel API` hoặc storage event listener:
> ```typescript
> window.addEventListener('storage', (e) => {
>   if (e.key === 'linea-cart') useCartStore.persist.rehydrate();
> });
> ```
>
> Em chưa làm. Edge case ít gặp (user thường mua hàng ở 1 tab).

### 18. "Sao em không dùng SWR thay React Query?"

> SWR cũng tốt — Vercel maintain. Khác biệt:
> - **React Query** features rich hơn (mutation, infinite query, query cancellation).
> - **SWR** đơn giản hơn (chỉ fetch + cache).
>
> Em cần mutation cho admin CRUD → React Query phù hợp hơn.

### 19. "Có chỗ nào em dùng `useReducer` không?"

> Em không dùng `useReducer`. Tất cả complex state em dùng Zustand. `useReducer` chỉ tốt cho state machine phức tạp trong **1 component** (ví dụ wizard form).
>
> Nếu cần state machine cross-component, dùng XState (overkill cho project em).

### 20. "Đo lường performance state — em có dùng tool gì?"

> Dev tool:
> - **React DevTools** — xem component tree, re-render highlight.
> - **React Query DevTools** — xem cache, query state (tab riêng trong app).
> - Có thể thêm **Zustand DevTools** (Redux DevTools-compatible) nếu cần.
>
> Em chưa lo performance vì project quy mô nhỏ, render < 16ms.

---

## 🔗 Cross-link

- [13 — API Service Axios](./13-api-service-axios.md) — apiClient được Zustand và React Query dùng chung
- [30 — Auth JWT Flow](./30-auth-jwt-flow.md) — authStore + hydrate chi tiết
- [50 — Cart Checkout](./50-cart-checkout.md) — Cart UI

> **Tiếp theo:** [`13-api-service-axios.md`](./13-api-service-axios.md)
