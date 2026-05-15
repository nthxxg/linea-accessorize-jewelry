# 11 — React Router v6 + Pages

> 🎯 **Mục tiêu:** Hiểu cách URL → Component, route guard, nested route.

---

## ⏱️ 5 phút hiểu nhanh

```
URL: /san-pham/abc-123
       │
       ▼ Router match
Component: <ProductDetail />
       │
       ▼ useParams()
{ productId: 'abc-123' }
```

🔑 React Router v6 là **declarative routing** — em khai báo "URL X render Component Y", router lo phần navigate.

---

## 📁 Phần 1 — Cấu trúc Routes trong `App.tsx`

**📁 `src/App.tsx:93-184`**

```tsx
<BrowserRouter>
  <ScrollToTop />
  <Routes>
    {/* Public route */}
    <Route path="/" element={<Index />} />

    {/* Guest-only group */}
    <Route element={<GuestRoute />}>
      <Route path="/dang-nhap" element={<SignInPage />} />
      <Route path="/dang-ky" element={<SignUpPage />} />
      <Route path="/dat-lai-mat-khau" element={<ResetPassWord />} />
    </Route>

    {/* Public routes */}
    <Route path="/danh-muc/:category" element={<Category />} />
    <Route path="/san-pham/:productId" element={<ProductDetail />} />
    {/* ... */}

    {/* Admin group */}
    <Route element={<AdminRoute />}>
      <Route path="/quan-tri" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="san-pham" element={<AdminProducts />} />
        {/* ... 20 admin routes */}
      </Route>
    </Route>

    {/* Protected (customer) group */}
    <Route element={<ProtectedRoute />}>
      <Route path="/tai-khoan" element={<AccountLayout />}>
        <Route index element={<AccountDashboard />} />
        <Route path="ho-so" element={<EditProfile />} />
        {/* ... */}
      </Route>
    </Route>

    {/* 404 catch-all */}
    <Route path="*" element={<NotFound />} />
  </Routes>
</BrowserRouter>
```

---

## 🔐 Phần 2 — 3 Route Guard Components

### `GuestRoute.tsx` — Chặn user đã login

```tsx
const GuestRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  if (!isInitialized) return null;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return <Outlet />;
};
```

### `ProtectedRoute.tsx` — Chặn guest

```tsx
const ProtectedRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  if (!isInitialized) return null;
  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;
  return <Outlet />;
};
```

### `AdminRoute.tsx` — Chặn CUSTOMER role

```tsx
const AdminRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const role = useAuthStore((s) => s.user?.role);

  if (!isInitialized) return null;
  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;
  if (role === "CUSTOMER") return <Navigate to="/" replace />;
  return <Outlet />;
};
```

🔑 **`<Outlet />`** = nơi nested route render.
🔑 **`<Navigate replace />`** — thay history, user back không quay lại trang protected.

---

## 🧭 Phần 3 — Hooks điều hướng

### `useNavigate()` — Đi trang khác

```tsx
import { useNavigate } from 'react-router-dom';

const SignInForm = () => {
  const navigate = useNavigate();
  
  const handleSubmit = async () => {
    await login(...);
    navigate('/tai-khoan');  // 👉 Đi đến trang account
  };
};
```

### `<Link>` — Click để đi

```tsx
import { Link } from 'react-router-dom';

<Link to="/san-pham/abc">Xem chi tiết</Link>
```

🔑 **Tại sao không dùng `<a href>`?**
- `<a href>` reload toàn trang → mất state.
- `<Link>` change URL không reload → SPA behavior.

### `useParams()` — Đọc URL params

```tsx
// Route: /san-pham/:productId
import { useParams } from 'react-router-dom';

const ProductDetail = () => {
  const { productId } = useParams<{ productId: string }>();
  const { data } = useProduct(productId);
  // ...
};
```

### `useSearchParams()` — Query string

```tsx
// URL: /danh-muc/nhan?page=2&sort=newest
import { useSearchParams } from 'react-router-dom';

const Category = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = searchParams.get('page') ?? '1';
  const sort = searchParams.get('sort') ?? 'newest';

  const handleFilter = (newSort: string) => {
    setSearchParams({ ...Object.fromEntries(searchParams), sort: newSort });
  };
};
```

---

## 🌳 Phần 4 — Nested Route

### Layout pattern

```tsx
// AccountLayout.tsx
const AccountLayout = () => (
  <div className="grid grid-cols-12">
    <aside className="col-span-3">
      <nav>
        <NavLink to="/tai-khoan/ho-so">Hồ sơ</NavLink>
        <NavLink to="/tai-khoan/dia-chi">Địa chỉ</NavLink>
      </nav>
    </aside>
    <main className="col-span-9">
      <Outlet />  {/* 🔑 Render child route ở đây */}
    </main>
  </div>
);
```

**Cấu hình route:**

```tsx
<Route path="/tai-khoan" element={<AccountLayout />}>
  <Route index element={<AccountDashboard />} />          {/* /tai-khoan */}
  <Route path="ho-so" element={<EditProfile />} />        {/* /tai-khoan/ho-so */}
  <Route path="dia-chi" element={<ManageAddresses />} />  {/* /tai-khoan/dia-chi */}
</Route>
```

🔑 **`<Route index>`** = match khi URL chính xác bằng parent.

---

## 🌐 Phần 5 — URL Tiếng Việt

Tất cả URL của project em dùng tiếng Việt:
- `/dang-nhap`, `/dang-ky` (auth)
- `/san-pham/:id`, `/danh-muc/:cat` (catalog)
- `/gio-hang`, `/thanh-toan` (checkout)
- `/tai-khoan/ho-so`, `/tai-khoan/dia-chi` (account)
- `/quan-tri/san-pham` (admin)

🔑 **Lý do:**
- **SEO Vietnam** — Google index URL tiếng Việt tốt.
- **UX** — user VN hiểu URL ngay.

**Lưu ý:**
- Source file name vẫn tiếng Anh: `ProductDetail.tsx`, `Category.tsx`.
- Chỉ **route path** tiếng Việt.

---

## 🌀 Phần 6 — `<ScrollToTop>`

```tsx
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};
```

🔑 React Router KHÔNG auto scroll top khi đổi route. Em phải tự component hook.

---

## 📌 Tóm tắt 3 ý chính

1. **React Router v6** = declarative routing — `<Route path element />`.
2. **3 route guard** wrap qua `<Outlet />`: Guest, Protected, Admin.
3. **Nested route** + `<Outlet />` cho layout (header sidebar persistent).

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Sao em không dùng `<a href>` mà phải `<Link>`?"

> `<a href>` reload toàn trang → mất state, tải lại JS bundle, UX chậm.
> `<Link>` change URL không reload → React Router render component tương ứng → SPA behavior nhanh.

### 2. "Route guard hoạt động thế nào? Bypass được không?"

> Frontend guard CHỈ là UX — user không thấy route bị block. Nhưng:
> - Attacker có thể bypass guard ở client (sửa state qua devtool).
> - **Backend middleware mới là security** — verifyToken + authorize check mỗi request.
>
> Frontend guard + Backend middleware = double-layer.

### 3. "Nested route là gì?"

> Route lồng nhau, share UI layout chung. Ví dụ `/tai-khoan/*` — sidebar nav giống nhau, content thay đổi.
>
> `<Outlet />` trong layout = placeholder cho child route.

### 4. "Sao URL em tiếng Việt mà file source tiếng Anh?"

> Hai concern khác nhau:
> - **URL** = public-facing, SEO + UX → tiếng Việt (`/san-pham/`).
> - **File source** = developer-facing, naming consistency → tiếng Anh (`ProductDetail.tsx`).
>
> Em theo memory rule `feedback_english_filenames.md`.

### 5. "URL params vs Query params khác nhau?"

> - **URL params** (`/san-pham/:id`) — phần của path, required, semantic.
> - **Query params** (`?page=2&sort=newest`) — optional, filter/sort.
>
> Em dùng:
> - URL params cho ID/slug.
> - Query params cho filter, page.

### 6. "Em xử lý 404 thế nào?"

> Route catch-all cuối cùng:
> ```tsx
> <Route path="*" element={<NotFound />} />
> ```
>
> React Router thử match top-down, route nào không match → fall qua `*`.

### 7. "Tại sao route guard return null khi !isInitialized?"

> Khi app load, `hydrate()` chưa xong → chưa biết user login hay không.
> - Nếu redirect ngay → có thể sai (user thật sự đã login).
> - Render `null` = chờ → khi `isInitialized = true` mới quyết định.
>
> User thấy trang trắng 50-200ms (nhanh, không thấy được).

### 8. "Em có dynamic import route không?"

> KHÔNG. Em import eager tất cả ở `App.tsx`.
>
> Improve: dùng `React.lazy()` + `<Suspense>` để code-split:
> ```tsx
> const AdminPanel = React.lazy(() => import('./pages/admin/AdminLayout'));
> ```
>
> Capstone bundle size không vấn đề.

### 9. "Em xử lý back button thế nào?"

> React Router tự handle. Browser back/forward → URL change → router match → render component đúng.
>
> Trang `Category.tsx` lưu filter trong URL → back vẫn giữ filter.

### 10. "Sao em không dùng Next.js?"

> Next.js route file-based — folder structure quyết định URL.
> React Router declarative — em tự khai báo trong code.
>
> Em chọn declarative vì:
> - Linh hoạt hơn (route guard nested wrap dễ).
> - Không phụ thuộc framework folder convention.
> - Capstone không cần SSR.

---

> **Tiếp theo:** [`20-backend-express-typescript.md`](./20-backend-express-typescript.md)
