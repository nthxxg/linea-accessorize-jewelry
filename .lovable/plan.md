
## Plan

### Build Error Fix
`src/test/setup.ts` imports `@testing-library/jest-dom` which is not installed. Fix: replace the side-effect import with a type-only comment or remove it, since `vitest` is configured with `globals: true` and doesn't need jest-dom for the existing example test.

### Account Dashboard — Files to Create

1. **`src/pages/account/AccountDashboard.tsx`** — main dashboard page with mock data, welcome header, stats cards, recent orders list with skeleton loader + empty state

2. **`src/components/account/AccountSidebar.tsx`** — reusable fixed 240px sidebar with gold accent active state, sign out in red hover

3. **`src/pages/account/AccountLayout.tsx`** — two-column layout wrapper (sidebar + `<Outlet />`) used for all `/account/*` routes

4. **Add routes in `src/App.tsx`** — `/account`, `/account/dashboard` pointing to the new pages

### Design Tokens (inline Tailwind)
- Background: `bg-[#FAFAFA]`
- Gold accent: `text-[#C9A96E]`, `border-[#C9A96E]`, `bg-[#C9A96E]`
- Dark text: `text-[#1A1A1A]`
- Heading font: `font-serif`
- Cards: `rounded-2xl` + `shadow-sm hover:shadow-md transition-shadow`

### Mock Data Shape
```ts
// AccountUser
{ id, fullName: "Sophia Laurent", email, avatarUrl: undefined, memberSince: "2023-03-15", totalOrders: 12, wishlistCount: 5 }

// RecentOrder[] (3 items)
status: 'delivered' | 'shipping' | 'pending' | 'cancelled'
```

### Badge Color Mapping
- `pending` → yellow bg/text (custom inline classes)
- `confirmed` / `shipping` → blue
- `delivered` → green (outline variant with green text)
- `cancelled` → destructive (red)

### Sidebar Active State
Use `useLocation()` to compare `pathname` — active link gets `border-l-2 border-[#C9A96E] text-[#C9A96E] bg-[#C9A96E]/5`

### Skeleton Loader
Show 3 skeleton rows (ShadcnUI `<Skeleton />`) for 1.5s via `useState` + `useEffect` timeout, then reveal real orders or empty state.

### Files Modified
- `src/test/setup.ts` — remove `@testing-library/jest-dom` import (fix build error)
- `src/App.tsx` — add `/account/*` routes
