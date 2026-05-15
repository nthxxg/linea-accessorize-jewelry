# 10 — Frontend React + Vite + TypeScript

> 🎯 **Mục tiêu:** Hiểu nền tảng React/Vite/TS để đọc được mọi file `.tsx` trong project.

---

## ⏱️ 5 phút hiểu nhanh

- **React 18** — UI library — chia UI thành component có thể tái dùng.
- **Vite** — build tool thay CRA — start dev server cực nhanh.
- **TypeScript** — JavaScript + type — bắt lỗi compile-time.

```
┌────────────────────────────────────────────────────────────────┐
│   Source code .tsx                                             │
│       │                                                        │
│       ▼  Vite (dev) / esbuild + SWC (build)                   │
│   Browser-ready JS + CSS                                       │
│       │                                                        │
│       ▼                                                        │
│   index.html ← main.tsx ← App.tsx ← Pages ← Components        │
└────────────────────────────────────────────────────────────────┘
```

---

## 📁 Phần 1 — Entry point

### `index.html` (Vite chuẩn)

```html
<!doctype html>
<html lang="vi">
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

🔑 Vite inject `<script>` tự động. `id="root"` là nơi React mount.

### `src/main.tsx`

```typescript
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById("root")!).render(<App />);
```

🔑 **3 dòng quan trọng:**
1. `createRoot()` — React 18 API thay cho `ReactDOM.render`.
2. `<App />` — root component.
3. `import './index.css'` — Tailwind layers.

---

## ⚛️ Phần 2 — React cơ bản

### Component = Function trả về JSX

```tsx
function Header() {
  return <header>Linea Jewelry</header>;
}

// Hoặc arrow function:
const Header = () => <header>Linea Jewelry</header>;
```

🔑 **JSX = JavaScript XML.** Không phải HTML — là syntactic sugar của `React.createElement()`.

### Props (input)

```tsx
interface ProductCardProps {
  name: string;
  price: number;
  imageUrl?: string;  // 👉 ? = optional
}

const ProductCard = ({ name, price, imageUrl }: ProductCardProps) => (
  <div>
    <img src={imageUrl ?? '/placeholder.svg'} alt={name} />
    <h3>{name}</h3>
    <p>{price.toLocaleString('vi-VN')}đ</p>
  </div>
);
```

🔑 **Destructuring**: `({ name, price })` = `(props) => props.name, props.price`.

### State (data thay đổi)

```tsx
import { useState } from 'react';

const Counter = () => {
  const [count, setCount] = useState(0);
  //      ▲       ▲             ▲
  //      get     set           initial value
  
  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
};
```

🔑 Khi `setCount` được gọi → React **re-render** component.

### Effect (side effects)

```tsx
import { useEffect } from 'react';

const ProductList = () => {
  useEffect(() => {
    console.log('Component mounted');
    return () => console.log('Component unmounted');
  }, []);
  //   ▲
  //   Dependency array:
  //   []        = chạy 1 lần khi mount
  //   [count]   = chạy lại khi count đổi
  //   không có  = chạy mỗi render (DANGEROUS)
};
```

---

## 🔧 Phần 3 — Hook cơ bản (5 hook hay dùng)

### 1. `useState` — local state

```tsx
const [value, setValue] = useState('');
```

### 2. `useEffect` — side effects

```tsx
useEffect(() => { fetchData(); }, []);
```

### 3. `useMemo` — cache value đắt

```tsx
const sortedProducts = useMemo(() => {
  return products.sort((a, b) => a.price - b.price);
}, [products]);  // 👉 Chỉ re-sort khi products thay đổi
```

### 4. `useCallback` — cache function

```tsx
const handleClick = useCallback(() => {
  setCount(c => c + 1);
}, []);  // 👉 Function không tạo mới mỗi render
```

### 5. `useRef` — ref DOM hoặc giá trị mutable

```tsx
const inputRef = useRef<HTMLInputElement>(null);

useEffect(() => {
  inputRef.current?.focus();
}, []);

return <input ref={inputRef} />;
```

---

## 🎨 Phần 4 — TypeScript cơ bản

### Type vs Interface

```typescript
// Interface (cho object)
interface User {
  id: string;
  email: string;
  age?: number;  // optional
}

// Type (linh hoạt hơn)
type Role = 'CUSTOMER' | 'STAFF' | 'ADMIN';  // Union
type UserWithRole = User & { role: Role };    // Intersection
```

### Generic

```typescript
function getFirst<T>(arr: T[]): T | undefined {
  return arr[0];
}

const first = getFirst<string>(['a', 'b', 'c']);  // string | undefined
```

🔑 Generic = "type parameter" — như function với type làm tham số.

### Type guard

```typescript
if (typeof value === 'string') {
  // value là string ở đây
}

if (Array.isArray(value)) {
  // value là array
}
```

### Optional chaining + Nullish coalescing

```typescript
const name = user?.profile?.name ?? 'Anonymous';
//                ▲             ▲
//                ?. = if null/undefined, return undefined
//                ?? = if null/undefined, fallback right side
```

---

## ⚡ Phần 5 — Vite

### `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  server: {
    host: '::',     // 👉 IPv6 all
    port: 8080,
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),  // 🔑 @ → ./src
    },
  },
});
```

🔑 **3 điều quan trọng:**
- **Port 8080** cho dev server.
- **Plugin React SWC** — compiler nhanh hơn Babel.
- **Alias `@`** map `./src` — import gọn.

### Vite vs CRA

| | Vite | CRA (deprecated) |
|--|------|------------------|
| Dev start | ~300ms | ~10s |
| HMR | Instant | Vài giây |
| Build | esbuild + Rollup | Webpack |
| Status | Active | Deprecated 2023 |

---

## 📌 Tóm tắt 3 ý chính

1. **React component = function trả về JSX**, state qua `useState`, side effect qua `useEffect`.
2. **TypeScript = JavaScript + types** — `interface`, generic, optional `?:`, `?.`, `??`.
3. **Vite + SWC** build cực nhanh, alias `@` map `./src`.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "JSX khác HTML thế nào?"

> JSX là JavaScript XML — `<div>` thực ra là `React.createElement('div')`. Khác HTML:
> - `class` → `className`.
> - `for` → `htmlFor`.
> - `style` là object `{{ color: 'red' }}` không phải string.
> - Có thể nhúng JS: `{value}`, `{count + 1}`.

### 2. "Tại sao dùng TypeScript?"

> 3 lý do:
> - **Compile-time error** thay vì runtime.
> - **Autocomplete tốt** trong IDE.
> - **Refactor an toàn** — đổi tên field, IDE báo nơi bị ảnh hưởng.

### 3. "Vite làm gì khi chạy `npm run dev`?"

> 1. Khởi tạo dev server port 8080.
> 2. Serve `index.html`.
> 3. Khi browser request `.tsx`, Vite **transform on-demand** (không bundle).
> 4. WebSocket gửi HMR update khi file thay đổi.

### 4. "Hot Module Replacement (HMR) là gì?"

> Khi em sửa file `.tsx`, Vite không reload toàn trang — chỉ update component bị thay đổi, giữ nguyên state.
>
> Ví dụ: đang ở step 3 checkout, sửa code → state form còn nguyên.

### 5. "`React.StrictMode` để làm gì?"

> Mode dev của React — gọi useEffect/setState 2 lần để phát hiện side effects sai.
>
> Chỉ ảnh hưởng dev mode, production không double-invoke.
>
> Em **không** dùng StrictMode trong `main.tsx` để tránh complications với `verifyEmail()` double-call.

### 6. "useState vs useReducer khi nào?"

> - **useState** cho state đơn giản (boolean, string, number).
> - **useReducer** cho state phức tạp với nhiều action (form wizard).
>
> Em chỉ dùng useState. State phức tạp em đẩy vào Zustand.

### 7. "Dependency array của useEffect quan trọng thế nào?"

> Quyết định khi nào effect chạy:
> - `[]` — chạy 1 lần khi mount.
> - `[a, b]` — chạy lại khi a hoặc b đổi.
> - Không có — chạy mỗi render (RẤT NGUY HIỂM, có thể infinite loop).

### 8. "useMemo có nên dùng nhiều không?"

> KHÔNG. useMemo có overhead — so sánh dependencies, lưu cache. Chỉ dùng khi:
> - Compute thật sự đắt (sort 10k items).
> - Pass vào child component memoized.
>
> Most code KHÔNG cần useMemo.

### 9. "TypeScript có làm bundle to hơn không?"

> KHÔNG. TS chỉ tồn tại ở compile time. Build production = pure JS, types bị strip.

### 10. "Sao em không dùng class component?"

> React 16.8+ recommend function component + hook. Class component verbose hơn:
> - `this.state` + `this.setState`.
> - `componentDidMount`, `componentWillUnmount` lifecycle.
> - `this.bind(...)` trong constructor.
>
> Function + hook gọn, dễ test.

---

> **Tiếp theo:** [`11-routing-va-pages.md`](./11-routing-va-pages.md)
