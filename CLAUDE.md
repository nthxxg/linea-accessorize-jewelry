# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Linea Jewelry — an e-commerce storefront built with React 18, TypeScript, and Vite. Uses shadcn/ui components, Tailwind CSS, and React Router v6. Originally scaffolded via [Lovable](https://lovable.dev/projects/a8e59680-e4fc-4735-a797-36af2f7e2875).

## Commands

```bash
npm run dev        # Dev server on port 8080
npm run build      # Production build
npm run build:dev  # Development mode build
npm run lint       # ESLint
npm run preview    # Preview production build
```

## Architecture

**Routing:** React Router v6 defined in `src/App.tsx`. Pages live in `src/pages/`. About section pages use a shared sidebar layout.

**Key routes:** `/` (home), `/category/:category`, `/product/:productId`, `/checkout`, `/about/*` (our-story, sustainability, size-guide, customer-care, store-locator).

**Page composition pattern:** Each page renders `<Header />`, main content sections, and `<Footer />`. Content sections are composable blocks (e.g., `LargeHero`, `FiftyFiftySection`, `ProductCarousel`).

**Component organization:**
- `src/components/ui/` — shadcn/ui primitives (do not edit directly; regenerate via shadcn CLI)
- `src/components/header/`, `footer/`, `content/`, `category/`, `product/`, `about/` — feature-grouped components

**Import alias:** `@/` resolves to `src/` (configured in vite.config.ts and tsconfig).

**Styling:** Tailwind CSS with CSS custom properties (HSL) for theming. Light/dark mode via `next-themes` with a pill-shaped toggle. Theme variables defined in `src/index.css`.

**State:** Zustand for global state (`src/stores/authStore.ts`, `src/stores/cartStore.ts`). React Query for server state. React Hook Form + Zod for form validation (checkout). Local React state for UI.

**API Layer:** `src/services/apiClient.ts` (Axios instance), `src/services/authService.ts`, `src/services/productService.ts`, `src/services/orderService.ts`, `src/services/healthService.ts`. Config in `src/config/env.ts`.

**Backend:** Express + Prisma in `backend/`. Deployed separately. Schema in `backend/prisma/schema.prisma`.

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
