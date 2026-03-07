
## Analysis Summary

**Existing patterns:**
- Account pages: `px-10 py-10` padding, `rounded-2xl shadow-sm` cards, `hsl(var(--gold))` for accent color, `font-serif` for headings, `toast` from `sonner`
- `STATUS_MAP` / `StatusBadge` pattern defined in both `OrderHistory.tsx` and `AccountDashboard.tsx` — will reuse same pattern
- `OrderHistory.tsx` already links to `/account/orders/${order.id}` — need to register that route
- Sidebar has `My Orders` → `/account/orders` — the detail page just needs a nested route
- `App.tsx` has `change-password` path but sidebar uses `/account/change-password` ✓ consistent
- Search page is brand new — needs a new route `/search` + new page file
- Existing `FilterSortBar` uses a Sheet (right side) — Search page needs left sidebar (240px fixed) + mobile Sheet

**Module 6 — Order Detail** (`/account/orders/:orderId`):
- Route: add `<Route path="orders/:orderId" element={<OrderDetail />} />` inside the `/account` block
- File: `src/pages/account/OrderDetail.tsx`
- Mock data: single `MOCK_ORDER` object matching `OrderDetail` interface in the prompt
- Timeline: 5 steps (Order Placed, Confirmed, Packed, Shipped, Delivered) — each step shows gold filled circle if `completedAt` is set, gray otherwise, current active step has a CSS `animate-pulse` ring
- Desktop: horizontal stepper (`flex` row), Mobile: vertical (`flex-col`)
- Items table: standard `<Table>` with 48×48 `rounded` product image
- Right panel (320px): 3 cards stacked (Shipping Address, Payment Method, Order Summary)
- Actions: conditional — cancel button (AlertDialog) for `pending`/`confirmed`, return button (Dialog with textarea) for `delivered` within 7 days. Mock always resolves success.

**Module 7 — Search Results** (`/search?q=`):
- Route: add `<Route path="/search" element={<SearchResults />} />` in `App.tsx` (public, outside account block)
- File: `src/pages/SearchResults.tsx`  
- Uses `useSearchParams()` to read `q` param
- Layout: 240px fixed filter sidebar + flex-1 product grid (mirrors Category page but more feature-rich)
- Mobile: filter sidebar hidden, replaces with a `<Sheet side="left">` triggered by "Filters" button in top bar
- Filter state: `useState<SearchFilters>` with checkboxes and slider
- Price slider: uses existing `@radix-ui/react-slider` (already installed)
- Filter accordion: uses existing `@radix-ui/react-accordion` (already installed)
- Keyword highlight: `highlightKeyword(text, query)` helper wraps match in `<mark className="bg-transparent text-[hsl(var(--gold))] not-italic font-medium">`
- Wishlist heart icon: `Heart` from lucide-react, positioned absolute top-right of image (toggles filled/outline via local `Set<string>` state)
- Loading: 1.2s `useState` skeleton effect (same pattern as AccountDashboard)
- Pagination: 12 per page, `useMemo` for filtered/sorted/paginated slice
- Empty state: search icon + "No products found" + suggestion chips
- Sort: derived during render — no extra state, just re-sort the filtered array

---

## Files to Create/Modify

### 1. `src/pages/account/OrderDetail.tsx` — new
```
MOCK_ORDER: OrderDetail with status='shipping', 4 timeline steps completed
  - timeline steps: Order Placed (completed), Confirmed (completed), Packed (completed), Shipped (completed, pulse), Delivered (pending)
  - 2 items with placeholder images
  - shippingAddress, paymentMethod: 'VNPAY', subtotal/shipping/discount/total

Layout:
  <div px-10 py-10>
    {/* Back link */}
    <Link ← Back to Orders />
    
    {/* Order Header */}
    <div flex items-center gap-3 mt-4 mb-8>
      <h2 font-serif> Order #{orderNumber} </h2>
      <StatusBadge />
    </div>
    <p text-sm muted> Ordered: Jan 15, 2025 · Estimated: Jan 20, 2025 </p>
    
    {/* Delivery Timeline */}
    <Card rounded-2xl mb-8>
      <CardContent>
        <div flex (desktop: row, mobile: col)>
          {steps.map(step => (
            <div flex-1 flex col items-center>
              <div relative>
                {/* connector line left */}
                <div circle gold|gray bg>
                  <icon size=16 white|gray />
                </div>
                {/* pulse ring if current active step */}
              </div>
              <p text-xs label />
              <p text-xs muted date />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
    
    {/* Desktop: 2 col, Mobile: 1 col */}
    <div flex gap-8 flex-col lg:flex-row>
      {/* LEFT: Items table */}
      <div flex-1>
        <Card rounded-2xl>
          <CardHeader> Items Ordered </CardHeader>
          <CardContent>
            <Table>
              <THead> Product | Qty | Unit Price | Subtotal </THead>
              <TBody>
                {items.map(item =>
                  <TR>
                    <TD> <img 48px rounded> name + variant </TD>
                    <TD> qty </TD>
                    <TD> price </TD>
                    <TD> subtotal </TD>
                  </TR>
                )}
              </TBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* Action buttons */}
        {(pending|confirmed) && <AlertDialog cancel button />}
        {delivered && withinReturn && <Dialog return button />}
      </div>
      
      {/* RIGHT: 320px panel */}
      <div w-80 shrink-0 flex flex-col gap-4>
        <Card> Shipping Address </Card>
        <Card> Payment Method </Card>
        <Card> Order Summary (subtotal, shipping, discount, total bold) </Card>
      </div>
    </div>
  </div>
```

### 2. `src/pages/SearchResults.tsx` — new
```
MOCK_PRODUCTS: 24 SearchResult items using existing local asset images
BRANDS = ['Linea', 'Aurelius', 'Lumière', 'Soleil']

State:
  filters: SearchFilters (categories, priceRange [0,5000000], materials, brands, sort)
  wishlist: Set<string> (toggle)
  loading: boolean (1.2s on mount)
  page: number

Derived (useMemo):
  filtered = apply category/price/material/brand filters
  sorted   = apply sort
  paginated = slice(page-1 * 12, page * 12)

Layout:
<div min-h-screen bg-[#FAFAFA]>
  <Header />
  
  {/* Top bar */}
  <div px-6 py-4 border-b flex items-center gap-4>
    <div relative flex-1 max-w-lg>
      <Search icon absolute left />
      <Input value=q focused gold border />
    </div>
    <p muted> {count} results for "{q}" </p>
    <Select sort />
    <Button Filters (mobile only) → opens Sheet />
  </div>
  
  <div flex>
    {/* Filter sidebar — hidden on mobile */}
    <aside w-60 shrink-0 border-r p-6 hidden lg:block>
      <Accordion type=multiple>
        {Category checkboxes}
        {Price Slider 0-5000000}
        {Material checkboxes}
        {Brand checkboxes}
      </Accordion>
      <button Clear All />
    </aside>
    
    {/* Product grid */}
    <main flex-1 px-6 py-6>
      {loading ? <SkeletonGrid /> :
       filtered.length === 0 ? <EmptyState /> :
       <div grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6>
         {paginated.map(product =>
           <ProductCard with keyword highlight, heart icon />
         )}
       </div>
      }
      <Pagination total=filtered.length pageSize=12 />
    </main>
  </div>
  
  <Footer />
</div>

{/* Mobile filter Sheet (left side) */}
<Sheet side="left"> same filter accordion </Sheet>
```

### 3. `src/App.tsx` — add two routes:
```tsx
// Inside ProtectedRoute > /account:
<Route path="orders/:orderId" element={<OrderDetail />} />

// Public:
<Route path="/search" element={<SearchResults />} />
```

---

## Key Implementation Details

**Timeline pulse animation** — current active step (first step without `completedAt`):
```css
/* Tailwind: animate-pulse on the outer ring */
<div className="absolute inset-0 rounded-full animate-pulse ring-2 ring-[hsl(var(--gold)/0.4)]" />
```

**Keyword highlight function:**
```ts
function highlight(text: string, keyword: string) {
  if (!keyword) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(keyword.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>{text.slice(0, idx)}
    <mark className="bg-transparent text-[hsl(var(--gold))] font-medium not-italic">
      {text.slice(idx, idx + keyword.length)}
    </mark>
    {text.slice(idx + keyword.length)}</>
  );
}
```

**Price formatter:** `₫${price.toLocaleString("vi-VN")}`

**Payment method icons:** 
- COD → `Banknote` lucide icon
- VNPAY → `CreditCard` lucide icon
- CARD → `CreditCard` lucide icon

**Return window check:** `const withinReturn = differenceInDays(new Date(), new Date(order.orderedAt)) <= 7`

**Sidebar active state for orders detail:** pathname starts with `/account/orders` — the sidebar item `My Orders` (href `/account/orders`) will correctly highlight since the existing sidebar checks `pathname === href` — need to check `pathname.startsWith(href)` for the nested case. However, since the sidebar already uses exact match and the request says "mock only / no routing logic", I'll just implement the page. The `My Orders` link won't be highlighted on the detail page but that's acceptable since we can't modify the sidebar here (its exact match logic is separate concern). Actually — I should fix the sidebar startsWith check for orders since it improves UX. I'll update `AccountSidebar.tsx` to use `pathname.startsWith(href)` only for the orders route.
