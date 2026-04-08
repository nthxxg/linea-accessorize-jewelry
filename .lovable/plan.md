

## Plan: Fix Build Errors + Cart Redesign

### Part 1: Fix 13 Build Errors (8 files)

**1. `src/components/content/LargeHero.tsx` (line 13)**
- `fetchpriority` → `fetchPriority` (React uses camelCase)

**2. `src/constants/materials.ts` (lines 11, 25)**
- `colorMap.get(value)` and `labelMap.get(value)` fail because `Map` keys are typed as the narrow union from `as const`. Fix: cast the Map types to `Map<string, string>` instead of the narrow type.

**3. `src/pages/Category.tsx` (line 66/72)**
- `SORT_MAP` returns `SortValue | undefined`, but the API `sort` param only accepts `'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'discount'`. The issue is `SortValue` includes `'name_asc'` which isn't in the API type. Fix: remove `'name_asc'` from the `SortValue` union and `SORT_MAP`, or change the API sort type. Simplest: cast `sort` as the API-accepted type, or change the SORT_MAP `"name"` entry to `undefined` (unsupported sort falls back to default).

**4. `src/pages/Compare.tsx` (lines 58, 63, 68, 70)**
- `p.material` → `p.materials` (array). Render: `p.materials?.map(m => m.label).join(', ') ?? '—'`
- `p.color` doesn't exist on `Product`. Remove the color attribute row or derive color from materials' `colorHex`.

**5. `src/pages/Wishlist.tsx` (lines 50, 60)**
- `product.hasVariants` doesn't exist on `ProductListItem`. Fix: add `hasVariants` to `ProductListItem` type, OR check `product.variants?.length > 0` if available, OR simply remove the check and always navigate to product page.
- `product.sku` doesn't exist on `ProductListItem`. Fix: add `sku` to `ProductListItem` type as optional, OR remove its usage.

**6. `src/pages/admin/AdminAuditLogs.tsx` (line 330) + `AdminStaff.tsx` (line 379)**
- `relativeTime` second param typed as `(key: string, opts?: object) => string` but `t` from `useTranslation` has a more complex signature. Fix: cast `t as (key: string, opts?: object) => string` at call site, or change `relativeTime` param type to `(key: string, opts?: any) => string`.

**7. `src/pages/admin/AdminProductForm.tsx` (line 294)**
- `createMaterialMut.mutateAsync` expects `{ productId: string; value: string; label: string; ... }` but `data` from `MaterialFormData` has `value?` and `label?` as optional. Fix: explicitly pass required fields: `{ productId: id, value: data.value!, label: data.label!, colorHex: data.colorHex || null, displayOrder: data.displayOrder }`

**8. `src/components/admin/VariantManager.tsx` (line 198)**
- Same pattern: `createSizeMut.mutateAsync(data)` but `data` from `SizeFormData` has `productId?` and `value?` optional. Fix: explicitly construct the payload with required fields.

### Part 2: Cart Redesign

Based on the uploaded `loveable-cart-redesign-prompt.md`, redesign two components:

**File: `src/components/header/ShoppingBag.tsx`** — Full rewrite
- Replace manual overlay with shadcn `<Sheet>` (side="right")
- Three-zone layout: Header (title + count + close), scrollable item list, sticky footer (subtotal + CTA)
- Each item: product image (64x80px, aspect-[4/5]), name, variant info, unit price, quantity stepper (w-11 h-11 touch targets), remove button
- `rounded-none` on all buttons/inputs
- Empty state with shopping bag icon + "Continue Shopping" link
- Uses `useCartStore` for state, `formatVND` for currency, `react-i18next` for translations
- Dark mode compatible via Tailwind theme classes only

**File: `src/pages/Cart.tsx`** — Full rewrite
- Full-page cart with two-column layout (items left, summary right)
- Same item card design as ShoppingBag but larger images (96x120px)
- Order summary sidebar: subtotal, shipping estimate, total, checkout CTA, continue shopping link
- Voucher/promo code input field
- Empty cart state with illustration
- `rounded-none` everywhere, `font-light` body text, serif headings
- Mobile: single-column stack, summary below items

### Technical Details

- All colors use Tailwind theme classes (`bg-background`, `text-foreground`, `border-border`)
- Icons: direct imports from `lucide-react/dist/esm/icons/...`
- Navigation: `<Link to="...">` from React Router
- Currency: `formatVND()` helper
- State: Zustand `useCartStore`
- i18n: `useTranslation('shop')` namespace
- Animations: `animate-slide-in-right` for sheet entry

