
## Modules 6 & 7: Reorder Button + FAQ Page

### Context
- **CartStore** `addItem` takes `Omit<CartItem, 'quantity'>` + optional qty — `CartItem` needs to be checked for required fields
- **OrderDetail** has mock items with `productId, productName, variant, imageUrl, quantity, unitPrice` — need to map these to `ReorderItem` shape for the component
- **AboutSidebar** currently has 5 pages — needs 2 new links: "FAQ" (`/about/faq`) and optionally "Shopping Guide"
- **App.tsx** needs 1 new route: `/about/faq`
- **OrderHistory.tsx** uses `sonner` toast (not `useToast`); **OrderDetail.tsx** also uses `sonner` — ReorderButton should follow the same pattern (`toast` from `sonner`)
- The `CartItem` type in `api.types.ts` needs to be checked for the `maxStock` field

### Files to check
Need to verify `CartItem` interface shape — the `addItem` call from `ReorderButton` must pass the right shape.

---

### Files to Create / Modify

**1. `src/components/account/ReorderButton.tsx` — NEW**

Interfaces (local to this file):
```ts
interface ReorderItem {
  productId: string; productName: string; variant?: string;
  imageUrl: string; quantity: number; price: number;
  discountPrice?: number; maxStock: number; // 0 = out of stock
}
interface ReorderButtonProps {
  orderId: string; orderNumber: string;
  items: ReorderItem[];
  onReorder?: (items: ReorderItem[]) => void;
}
```

State: `open`, `loading`

Derived:
```ts
const availableItems = items.filter(i => i.maxStock > 0);
const unavailableItems = items.filter(i => i.maxStock === 0);
const allUnavailable = availableItems.length === 0;
```

**Trigger button:**
```tsx
<Button
  variant="outline" size="sm"
  className="gap-1.5 border-[#C9A96E] text-[#C9A96E] hover:bg-[#C9A96E] hover:text-white transition-colors"
  onClick={() => setOpen(true)}
>
  <RefreshCw size={14} />
  Reorder
</Button>
```

**AlertDialog (`max-w-[480px]`):**
- Title: "Reorder Items" (font-serif, font-normal)
- Description: "The following items will be added to your cart:"
- `ScrollArea` `max-h-[300px]`: list of items
  - Available item: `flex gap-3 py-2 border-b items-center`
    - `img` 48×48 rounded object-cover
    - name bold truncated + variant muted small
    - right: `× qty` text
  - Unavailable item: same row but `opacity-50`, name `line-through`, right: `<Badge variant="outline" className="text-red-500 border-red-300 text-xs">Unavailable</Badge>`
- Summary line below ScrollArea:
  - `{availableItems.length} of {items.length} items available`
  - If some unavailable: amber muted text "Unavailable items will be skipped"
- Footer:
  - Cancel: `<AlertDialogCancel>` (outline)
  - "Add to Cart" or "All items unavailable":
    ```tsx
    <Button
      disabled={allUnavailable || loading}
      onClick={handleReorder}
      style={{ background: 'hsl(var(--gold))', color: 'hsl(var(--gold-foreground))' }}
    >
      {loading ? <><Loader2 size={14} className="animate-spin mr-1" />Adding…</> : allUnavailable ? 'All items unavailable' : 'Add to Cart'}
    </Button>
    ```

**handleReorder:**
```ts
async function handleReorder() {
  setLoading(true);
  await new Promise(r => setTimeout(r, 1000));
  availableItems.forEach(item => {
    addItem({
      productId: item.productId,
      name: item.productName,
      imageUrl: item.imageUrl,
      price: item.price,
      discountPrice: item.discountPrice,
      maxStock: item.maxStock,
    }, item.quantity);
  });
  toast.success(`${availableItems.length} item${availableItems.length > 1 ? 's' : ''} added to your cart`, {
    icon: <ShoppingCart size={16} />,
  });
  setLoading(false);
  setOpen(false);
  onReorder?.(availableItems);
}
```

---

**2. Integration into `src/pages/account/OrderDetail.tsx` — EDIT**

- Import `ReorderButton` at top
- In the `// ── Conditional Actions ──` flex div (line 394), add `<ReorderButton>` alongside Cancel/Return buttons:
```tsx
<ReorderButton
  orderId={order.id}
  orderNumber={order.orderNumber}
  items={order.items.map(item => ({
    productId: item.productId,
    productName: item.productName,
    variant: item.variant,
    imageUrl: item.imageUrl,
    quantity: item.quantity,
    price: item.unitPrice,
    maxStock: item.productId === 'p1' ? 0 : 5, // mock: p1 is out of stock
  }))}
/>
```

**3. Integration into `src/pages/account/OrderHistory.tsx` — EDIT**

- Import `ReorderButton`
- In the desktop table `Action` column (line 263), add `ReorderButton` next to "View Details":
```tsx
<TableCell className="text-right">
  <div className="flex justify-end gap-2">
    <ReorderButton
      orderId={order.id}
      orderNumber={order.orderCode}
      items={order.items.map(item => ({
        productId: item.productId ?? item.id,
        productName: item.productName,
        imageUrl: item.imageUrl ?? '/placeholder.svg',
        quantity: item.quantity,
        price: item.unitPrice ?? item.price,
        maxStock: 5, // mock: all in stock for list view
      }))}
    />
    <Button variant="outline" size="sm" asChild className="text-xs">
      <Link to={`/account/orders/${order.id}`}>View Details</Link>
    </Button>
  </div>
</TableCell>
```
- Also add it to the mobile card view (after the total amount line).

---

**4. `src/pages/about/FAQ.tsx` — NEW**

Layout follows `CustomerCare.tsx` exactly:
```tsx
<div className="min-h-screen bg-background">
  <Header />
  <div className="flex">
    <div className="hidden lg:block"><AboutSidebar /></div>
    <main className="w-full lg:w-[70vw] lg:ml-auto px-6">
      {/* Page header */}
      {/* Search bar */}
      {/* Category tabs */}
      {/* Accordion sections */}
    </main>
  </div>
  <Footer />
</div>
```

**State:**
- `searchQuery: string`
- `activeCategory: 'all' | 'orders' | 'products' | 'payments' | 'account'`

**FAQ data (static module-level):**
```ts
const FAQ_CATEGORIES = [
  { id: 'orders', label: 'Orders & Shipping', icon: Truck, items: [...] },
  { id: 'products', label: 'Products & Materials', icon: Gem, items: [...] },
  { id: 'payments', label: 'Payments', icon: CreditCard, items: [...] },
  { id: 'account', label: 'Account & Returns', icon: User, items: [...] },
]
```

Each `item` has `{ id, question, answer }`.

**Filtering logic:**
```ts
const filtered = useMemo(() => {
  return FAQ_CATEGORIES
    .filter(cat => activeCategory === 'all' || cat.id === activeCategory)
    .map(cat => ({
      ...cat,
      items: cat.items.filter(item =>
        !searchQuery ||
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }))
    .filter(cat => cat.items.length > 0);
}, [searchQuery, activeCategory]);
```

**Search bar:**
```tsx
<div className="relative">
  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
  <Input
    value={searchQuery}
    onChange={e => setSearchQuery(e.target.value)}
    placeholder="Search questions..."
    className="pl-9 pr-9 rounded-xl focus-visible:ring-[#C9A96E] h-11"
  />
  {searchQuery && (
    <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2">
      <X size={14} className="text-muted-foreground hover:text-foreground" />
    </button>
  )}
</div>
```

**Category Tabs (custom styled, not shadcn Tabs):**
```tsx
<div className="flex gap-1 flex-wrap mt-4 mb-6">
  {['all', 'orders', 'products', 'payments', 'account'].map(id => (
    <button
      key={id}
      onClick={() => setActiveCategory(id)}
      className={cn(
        "px-3 py-1.5 text-sm rounded-full transition-colors",
        activeCategory === id
          ? "text-[#C9A96E] border-b-2 border-[#C9A96E] font-medium rounded-none"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
    </button>
  ))}
</div>
```

**Accordion sections:**
```tsx
{filtered.map(cat => (
  <div key={cat.id} className="mb-8">
    <div className="flex items-center gap-2 mb-4">
      <cat.icon size={18} className="text-[#C9A96E]" />
      <h3 className="font-serif text-xl">{cat.label}</h3>
    </div>
    <Accordion type="multiple">
      {cat.items.map(item => (
        <AccordionItem
          key={item.id}
          value={item.id}
          className="border-b data-[state=open]:border-l-4 data-[state=open]:border-l-[#C9A96E] data-[state=open]:pl-4 transition-all"
        >
          <AccordionTrigger className="text-left font-medium hover:no-underline">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="text-muted-foreground leading-relaxed">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </div>
))}
```

**Empty state (when filtered is empty):**
```tsx
<div className="text-center py-12">
  <p className="text-foreground font-medium">No questions match "{searchQuery}"</p>
  <p className="text-sm text-muted-foreground mt-1">Try different keywords or browse categories above</p>
</div>
```

---

**5. `src/components/about/AboutSidebar.tsx` — EDIT**

Add "FAQ" to `aboutPages` array:
```ts
const aboutPages = [
  { name: 'Our Story', path: '/about/our-story' },
  { name: 'Sustainability', path: '/about/sustainability' },
  { name: 'Size Guide', path: '/about/size-guide' },
  { name: 'Customer Care', path: '/about/customer-care' },
  { name: 'FAQ', path: '/about/faq' },
  { name: 'Store Locator', path: '/about/store-locator' },
];
```

---

**6. `src/App.tsx` — EDIT**

Add:
```tsx
import FAQ from "./pages/about/FAQ";
// ...
<Route path="/about/faq" element={<FAQ />} />
```

---

### CartItem shape note
The `addItem` in cartStore takes `Omit<CartItem, 'quantity'>`. Need to verify `CartItem`'s required fields — but based on the store code the minimal shape is `{ productId, name, imageUrl, price, maxStock }` with optional `discountPrice`. The `ReorderButton` will map `ReorderItem` fields to match this interface.

### Implementation notes
- `ReorderButton` uses `toast` from `sonner` (matches existing pattern in OrderHistory/OrderDetail)
- The `AlertDialog` pattern used here mirrors the existing Cancel Order dialog in `OrderDetail.tsx`
- FAQ uses `Accordion type="multiple"` so multiple questions can be open simultaneously
- The active left gold border on open accordion items uses `data-[state=open]` Tailwind attribute selectors
- `useMemo` for FAQ filtering keeps re-renders minimal
- No new routes needed beyond `/about/faq` — everything else is a component integration

