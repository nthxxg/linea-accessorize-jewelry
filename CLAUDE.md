# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Linea Jewelry — an e-commerce storefront built with React 18, TypeScript, and Vite. Uses shadcn/ui components, Tailwind CSS, and React Router v6. Originally scaffolded via [Lovable](https://lovable.dev/projects/a8e59680-e4fc-4735-a797-36af2f7e2875).

## Commands

```bash
cd frontend        # all frontend commands run from frontend/
npm run dev        # Dev server on port 8080
npm run build      # Production build
npm run build:dev  # Development mode build
npm run lint       # ESLint
npm run preview    # Preview production build
```

## Architecture

**Routing:** React Router v6 defined in `frontend/src/App.tsx`. Pages live in `frontend/src/pages/`. About section pages use a shared sidebar layout.

**Key routes:** `/` (home), `/category/:category`, `/product/:productId`, `/checkout`, `/about/*` (our-story, sustainability, size-guide, customer-care, store-locator).

**Page composition pattern:** Each page renders `<Header />`, main content sections, and `<Footer />`. Content sections are composable blocks (e.g., `LargeHero`, `FiftyFiftySection`, `ProductCarousel`).

**Component organization:**
- `frontend/src/components/ui/` — shadcn/ui primitives (do not edit directly; regenerate via shadcn CLI)
- `frontend/src/components/header/`, `footer/`, `content/`, `category/`, `product/`, `about/` — feature-grouped components

**Import alias:** `@/` resolves to `frontend/src/` (configured in vite.config.ts and tsconfig).

**Styling:** Tailwind CSS with CSS custom properties (HSL) for theming. Light/dark mode via `next-themes` with a pill-shaped toggle. Theme variables defined in `frontend/src/index.css`.

**State:** Zustand for global state (`frontend/src/stores/authStore.ts`, `frontend/src/stores/cartStore.ts`). React Query for server state. React Hook Form + Zod for form validation (checkout). Local React state for UI.

**API Layer:** `frontend/src/services/apiClient.ts` (Axios instance), `frontend/src/services/authService.ts`, `frontend/src/services/productService.ts`, `frontend/src/services/orderService.ts`, `frontend/src/services/healthService.ts`. Config in `frontend/src/config/env.ts`.

**Backend:** Express + Prisma in `backend/`. Deployed separately. Schema in `backend/prisma/schema.prisma`.

## New Module Workflow

**MANDATORY:** When the user requests a **new module** to be implemented in this project, Claude MUST follow this workflow before writing any implementation code. The user is a student working on a capstone project for the first time, so all explanations must be clear, detailed, and beginner-friendly — avoid jargon without explanation, and include concrete examples wherever possible.

**EXCEPTION — Minor tasks do NOT require a workflow document.** Small, low-complexity tasks can be implemented directly without creating a `.md` file. Examples of minor tasks:
- Styling changes (Tailwind CSS adjustments, spacing, colors, responsive tweaks)
- Route adjustments (adding/renaming a route in `App.tsx`)
- UI fixes (button text, label changes, icon swaps)
- Adding `maxLength`, validation counters, or similar small UX improvements
- Bug fixes with a clear, isolated scope

**Rule of thumb:** If the task doesn't introduce new business logic, new database models, or new API endpoints, skip the workflow document and implement directly.

### Step 1 — Deep Codebase Scan
Perform a thorough scan across the entire stack (frontend, backend, database schema) to understand the current architecture, existing modules, data models, and inter-module dependencies.

### Step 2 — Create a Workflow Document
Before any implementation, generate a `.md` file in `docs/` that documents the proposed module workflow. The document must be written in a way that a student with limited system design experience can fully understand. It must cover:

1. **How the workflow operates** — Describe the full flow step by step: what the user sees and does on the screen, what API calls are made, what happens in the backend, and how data is stored/updated in the database. Use numbered steps and include illustrative examples.

   *Example format:*
   > **Ví dụ: Module "Đơn hàng" (Order)**
   > 1. Khách hàng nhấn "Đặt hàng" trên trang Checkout
   > 2. Frontend gửi POST `/api/orders` với thông tin giỏ hàng + địa chỉ giao
   > 3. Backend nhận request → kiểm tra tồn kho từng sản phẩm → nếu đủ hàng, tạo bản ghi Order với trạng thái `PENDING` trong database
   > 4. Backend trừ số lượng tồn kho (stockQuantity) của từng sản phẩm
   > 5. Backend gửi email xác nhận đơn hàng cho khách
   > 6. Frontend chuyển hướng sang trang "Đặt hàng thành công"

2. **Why this approach, and pros/cons** — Explain the reasoning behind the chosen design in plain language. Compare it against how real-world e-commerce systems (like Shopee, Tiki, or Shopify) handle the same concern. List concrete pros and cons so the user can evaluate.

   *Example format:*
   > **Tại sao chọn cách này?**
   > - Trừ tồn kho ngay khi đặt hàng (không đợi thanh toán) — giống cách Shopee hoạt động
   > - **Ưu điểm:** Đơn giản, tránh trường hợp 2 khách đặt cùng 1 sản phẩm cuối cùng
   > - **Nhược điểm:** Nếu khách đặt nhưng không thanh toán, tồn kho bị "khoá" → cần có cơ chế tự động huỷ đơn sau X phút (hiện tại chưa có)
   > - **So sánh thực tế:** Tiki giữ hàng 30 phút rồi tự huỷ. Shopify để tuỳ chọn merchant cấu hình

3. **Trade-offs and cross-module impact** — Identify potential logical errors or side effects that could affect other existing modules. List every module that this new module references or depends on. Clearly flag whether those modules need supplemental changes after implementation. Use a checklist format so nothing is missed.

   *Example format:*
   > **Module liên quan và ảnh hưởng:**
   > - [ ] **Product (Sản phẩm):** Cần trừ `stockQuantity` khi đặt hàng → nếu huỷ đơn phải hoàn lại tồn kho. Hiện tại chưa có logic hoàn tồn kho khi huỷ.
   > - [ ] **Payment (Thanh toán):** Đơn hàng tạo với trạng thái `PENDING` → module Payment cần cập nhật thành `PAID` khi thanh toán thành công. Nếu module Payment chưa tồn tại, đơn hàng sẽ mãi ở trạng thái `PENDING`.
   > - [ ] **Email (Thông báo):** Cần gửi email xác nhận → module Email phải có template `order-confirmation`. Nếu chưa có, phải tạo thêm.
   > - **Rủi ro logic:** Nếu 2 request đặt hàng cùng lúc cho sản phẩm chỉ còn 1, có thể xảy ra race condition → cần dùng database transaction.

### Step 3 — User Review
Present the workflow document to the user and **wait for explicit approval** before proceeding with implementation. Do not begin coding until the user has reviewed and confirmed. If the user has questions or wants changes, update the document accordingly.

### Why This Rule Exists
Claude's code generation can deviate from actual business logic if it doesn't first align with the user on the intended workflow. This is especially important for a student capstone project where understanding the "why" behind each design decision is just as valuable as the code itself. This process ensures:
- The user fully understands what will be built and why
- Misalignments with real business logic are caught early, before code is written
- Cross-module side effects are identified upfront, not discovered as bugs later

## Troubleshooting & Debugging Workflow

**MANDATORY:** When the user asks Claude to troubleshoot, debug, or fix a specific function, module, or flow that involves **backend logic or database operations**, Claude MUST **never guess the cause of the error**. Instead, follow this collaborative workflow:

### Step 1 — Understand the User's Intent
Before looking at code, **ask the user how the flow should operate** to meet their requirements. Do not assume what the correct behavior is. Ask questions like:
- "What should happen when a user does X?"
- "What is the expected result at step Y?"
- "What data should be stored/updated in the database after this action?"

### Step 2 — Analyze the Current Flow
Once the expected behavior is clear, trace through the current implementation (frontend → API → backend → database) and generate a `.md` file in `docs/` documenting:

1. **How the function/module currently works** — Step-by-step trace of the actual flow: what the frontend sends, what the backend does, what the database receives. Include relevant file paths and line numbers.

2. **Does the current flow match the user's requirements?** — Compare the actual behavior against the expected behavior from Step 1. Highlight every point of divergence.

3. **Are the user's requirements reasonable?** — Evaluate whether the requested behavior makes sense from a business logic perspective. If something seems off (e.g., would cause data inconsistency, race conditions, or conflicts with other modules), flag it and explain why in plain language.

4. **Is the proposed fix appropriate?** — If a fix is obvious, describe it but also evaluate whether it's the right approach. Consider:
   - Does it solve the root cause or just the symptom?
   - Could it introduce side effects in other modules?
   - Are there trade-offs the user should know about?

### Step 3 — Collaborate Before Implementing
Present the analysis document to the user and **discuss the findings together**. Do not implement a fix until both parties agree on:
- What the root cause is
- What the correct behavior should be
- What the fix approach will be

### EXCEPTION — UI/Style-only Issues
For issues that are purely **visual or UI/UX** (CSS bugs, layout problems, responsive breakpoints, animation glitches, component styling), Claude may diagnose and fix directly without the full collaborative workflow above. These do not carry risk of breaking business logic or data integrity.

### Why This Rule Exists
Guessing the cause of a bug and immediately "fixing" it often leads to:
- Fixing symptoms instead of root causes
- Introducing new bugs in interconnected modules
- Implementing a solution that doesn't match the user's actual business requirements
- The user not understanding what was wrong or why the fix works

**The core principle: Communication and collaboration are the key.** For any operation involving backend logic or the database, Claude must always consult with the user so that both parties can collaboratively arrive at the best solution — rather than Claude relying solely on its own judgment.

## React Performance Rules

Source: Vercel React Best Practices skill (`.agents/skills/vercel-react-best-practices`). Applied and adapted for this Vite SPA (no Next.js/RSC).

### CRITICAL — Bundle Size

**Avoid barrel imports** for icon/component libraries. Import directly from source:
```tsx
// Bad — loads 1,500+ modules
import { Check, X, Menu } from 'lucide-react'

// Good — loads only what you use
import Check from 'lucide-react/dist/esm/icons/check'
import X from 'lucide-react/dist/esm/icons/x'
```
Affected libraries in this project: `lucide-react`, `@radix-ui/react-*`.

**Lazy-load heavy components** not needed on initial render (use React.lazy + Suspense, not next/dynamic):
```tsx
const HeavyChart = React.lazy(() => import('./HeavyChart'))
// Wrap usage: <Suspense fallback={<Skeleton />}><HeavyChart /></Suspense>
```

### CRITICAL — Eliminating Waterfalls

**Parallel async operations** — use `Promise.all()` for independent fetches:
```tsx
// Bad: 3 sequential round trips
const user = await fetchUser()
const products = await fetchProducts()

// Good: 1 parallel round trip
const [user, products] = await Promise.all([fetchUser(), fetchProducts()])
```

### MEDIUM — Re-render Optimization

**Derive state during render** — never sync derived values through useEffect:
```tsx
// Bad: redundant state + effect
const [fullName, setFullName] = useState('')
useEffect(() => { setFullName(first + ' ' + last) }, [first, last])

// Good: derive inline
const fullName = first + ' ' + last
```

**Functional setState** — use updater form when new state depends on previous:
```tsx
// Bad: stale closure risk, forces dependency on `items`
const addItem = useCallback((item) => setItems([...items, item]), [items])

// Good: stable reference, no stale closure
const addItem = useCallback((item) => setItems(curr => [...curr, item]), [])
```

**Lazy state initialization** — pass a function for expensive initial values:
```tsx
// Bad: runs JSON.parse on every render
const [settings, set] = useState(JSON.parse(localStorage.getItem('settings') || '{}'))

// Good: runs only once
const [settings, set] = useState(() => JSON.parse(localStorage.getItem('settings') || '{}'))
```

**Narrow effect dependencies** — use primitives, not objects:
```tsx
// Bad: re-runs on any user field change
useEffect(() => { track(user.id) }, [user])

// Good: re-runs only when id changes
useEffect(() => { track(user.id) }, [user.id])
```

**Hoist default non-primitive props** in memoized components:
```tsx
const NOOP = () => {}
const Card = memo(function Card({ onClick = NOOP }: { onClick?: () => void }) { ... })
```

**Extract expensive work** into memoized child components to enable early returns:
```tsx
// Good: UserAvatar skips computation when parent shows <Skeleton />
const UserAvatar = memo(({ user }) => { ... })
function Profile({ user, loading }) {
  if (loading) return <Skeleton />
  return <UserAvatar user={user} />
}
```

### MEDIUM — Rendering Performance

**Conditional rendering** — use ternary, not `&&`, when condition can be `0` or `NaN`:
```tsx
// Bad: renders "0" when count is 0
{count && <Badge count={count} />}

// Good
{count > 0 ? <Badge count={count} /> : null}
```

**Hoist static JSX** outside components to avoid re-creation:
```tsx
// Defined once at module level
const skeleton = <div className="animate-pulse h-20 bg-gray-200" />

function Container() {
  return <div>{loading && skeleton}</div>
}
```

**content-visibility for long lists** — defer off-screen rendering:
```css
.product-card { content-visibility: auto; contain-intrinsic-size: 0 320px; }
```

## Data Consistency Rules

**MANDATORY:** Mọi query thống kê/báo cáo liên quan đến sản phẩm phải áp dụng cùng bộ lọc status như trang quản lý sản phẩm tương ứng. Vi phạm quy tắc này dẫn đến dữ liệu không nhất quán giữa các module.

### Quy tắc bộ lọc theo ngữ cảnh

| Ngữ cảnh | Bộ lọc status bắt buộc | Lý do |
|----------|------------------------|-------|
| Báo cáo / thống kê admin | `status: { not: 'DELETED' }` | Nhất quán với trang quản lý sản phẩm "Tất cả trạng thái" |
| Storefront / khách hàng | `status: 'ACTIVE'` | Chỉ hiện sản phẩm đang bán |
| Phân tích phân bổ theo trạng thái | Không lọc (cố ý) | Cần thấy tất cả kể cả DELETED để phân tích |
| Export/import tồn kho | `status: { not: 'DELETED' }` | Không xuất sản phẩm đã xoá mềm |

### Quy tắc bộ lọc `Category.isActive` cho storefront

**MANDATORY:** Bất kỳ query public-facing nào trả về sản phẩm cho khách hàng phải lọc thêm `category: { isActive: true }` song song với `status: 'ACTIVE'`. Khi admin tắt một danh mục, toàn bộ sản phẩm thuộc danh mục đó phải biến mất khỏi mọi listing/search/detail page (trừ giỏ hàng/wishlist/đơn hàng cũ — dùng endpoint by-id riêng).

| Ngữ cảnh | Lọc `Category.isActive` | Ghi chú |
|----------|-------------------------|---------|
| Listing/search/featured/related public | **Có (`category: { isActive: true }`)** | Khách không thấy sản phẩm của danh mục bị ẩn |
| Trang chi tiết sản phẩm public (theo slug) | **Có (404 nếu category inactive)** | Chặn truy cập URL trực tiếp |
| `getActiveProductById` (cart/reorder/wishlist) | **Không** (cố ý) | Giữ trải nghiệm khách — cart không tự rỗng khi admin tắt category |
| Trang category storefront (`/danh-muc/:slug`) | Frontend 404 nếu slug khớp category inactive | Nhất quán với product detail; virtual slug (`cua-hang`, `hang-moi-trong-tuan`) vẫn fall-through "show all" |
| Admin product/category list | **Không** (cố ý) | Admin cần quản lý cả Active + Inactive |

### Checklist khi viết query sản phẩm public mới

- [ ] Đã lọc `status: 'ACTIVE'`?
- [ ] Đã lọc `category: { isActive: true }` chưa? (Bug điển hình: sản phẩm của danh mục Inactive vẫn rò rỉ ra search/homepage.)
- [ ] Query relation count (Prisma `_count`) — đã truyền `where` vào relation filter?
- [ ] Kết quả có nhất quán với navigation menu (chỉ thấy category Active) không?

**Ví dụ đúng (public product query):**
```typescript
where: {
  status: 'ACTIVE',
  category: { isActive: true },
  // ... các filter khác
}
```

**Ví dụ đúng (Prisma relation count với filter):**
```typescript
_count: {
  select: {
    products: {
      where: { status: { not: 'DELETED' } },
    },
  },
}
```

## Testing Learning Workflow

**MANDATORY for any testing/QC task.** The user is learning software testing on this project (30-day plan, goal: Intern Tester/QC).
- Source of truth: `docs/testing/TESTING-COMPASS.md`. Read it before any testing task and follow its §9 rules.
- One roadmap item (D1–D30) per session. State which ISTQB CTFL v4.0 chapter the task maps to; write terms as English (Tiếng Việt).
- Tasks marked ✋: do NOT do the work for the user — explain, give one example, then review against the Definition of Done (§7).
- Never run automation/performance/security tests against the production database — use the test DB (`.env.test`).
- Reference books live in `docs/references/` (gitignored). Read only the relevant chapter, never the whole file.
