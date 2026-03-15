# Missing UI Modules — Lovable Spec File

**Audit date:** 2026-03-12
**Source:** Cross-referenced `docs/SYSTEM_ANALYSIS_EN.md` against the full frontend codebase.
**Result:** 15 of 17 previously-missing modules are now implemented. The 3 remaining modules are specified below for Lovable generation.

---

## Status of Previously-Missing Modules

All other modules identified in the system analysis have been implemented, including: admin dashboard, product management (CRUD), order management with status transitions, customer management, inventory tracking, voucher system, brand/category management, reports & analytics, system settings, content management, marketing/banners, supplier management, audit logs, staff management, and blog system.

---

## Module 1: Standalone Cart Page

### Purpose

Provide a full-page cart view at `/cart` as an alternative to the existing off-canvas drawer (`ShoppingBag.tsx`). Gives users a better overview of their cart on all screen sizes, especially mobile, and enables direct-link sharing (e.g. "review your cart" email links).

### Route

```
/cart → <CartPage />
```

Add to `src/App.tsx` as a public route (no auth required — cart is client-side via Zustand):

```tsx
<Route path="/cart" element={<CartPage />} />
```

### Page Layout

```
┌──────────────────────────────────────────────────────────┐
│  <Header />                                              │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  Shopping Bag (h1, font-light)              [X items]    │
│                                                          │
│  ┌─────────────────────────────┐  ┌────────────────────┐ │
│  │  CART ITEMS LIST            │  │  ORDER SUMMARY     │ │
│  │  (lg:col-span-2)           │  │  (lg:col-span-1)   │ │
│  │                             │  │  sticky top-6      │ │
│  │  ┌─────────────────────┐   │  │                    │ │
│  │  │ Product image 80x80 │   │  │  Subtotal    ₫xxx  │ │
│  │  │ Name                │   │  │  Shipping  estimate │ │
│  │  │ Category (muted)    │   │  │  ──────────────     │ │
│  │  │ Price               │   │  │  [Voucher input]   │ │
│  │  │ Qty [-] n [+]       │   │  │  ──────────────     │ │
│  │  │ Subtotal            │   │  │  Total       ₫xxx  │ │
│  │  │ [Remove] link       │   │  │                    │ │
│  │  └─────────────────────┘   │  │  [Proceed to       │ │
│  │  ... repeat per item ...   │  │   Checkout] btn     │ │
│  │                             │  │                    │ │
│  │  [Continue Shopping] link   │  │  Free shipping     │ │
│  │                             │  │  on orders > ₫X    │ │
│  └─────────────────────────────┘  └────────────────────┘ │
│                                                          │
├──────────────────────────────────────────────────────────┤
│  <Footer />                                              │
└──────────────────────────────────────────────────────────┘
```

### Component Breakdown

**File:** `src/pages/CartPage.tsx`

| Component / Section | Description |
|---|---|
| Page wrapper | `<Header />`, `<main>` with `max-w-7xl mx-auto px-6`, `<Footer />` |
| Page heading | `"Shopping Bag"` (h1, `text-2xl font-light`) with item count badge |
| Empty state | Centered message: "Your shopping bag is empty." with illustration/icon and `<Link to="/category/shop">Continue Shopping</Link>` button |
| Cart item row | Responsive card per item: product image (80x80, `object-cover`), product name, category label (muted), unit price, quantity controls (Minus/Plus buttons matching `ShoppingBag.tsx` pattern), line subtotal, remove button (text link or X icon) |
| Quantity controls | Reuse the `[-] qty [+]` pattern from `ShoppingBag.tsx` (lines 91-111). Calls `updateQuantity(productId, newQty)`. Minus at qty=1 removes item. Max capped by `item.maxStock`. |
| Remove button | Calls `removeItem(productId)` from cart store. Show as subtle text link "Remove" or small X icon. |
| Order summary sidebar | Sticky card (`sticky top-6`) with: subtotal (`selectCartSubtotal`), shipping estimate ("Free" for standard, or cost hint), voucher/discount code input (text input + "Apply" button — can validate via `orderService.validateVoucher`), divider, total, "Proceed to Checkout" primary button (`<Link to="/checkout">`), shipping note text. |
| Continue Shopping link | Below cart items: `<Link to="/category/shop">Continue Shopping</Link>` as outline button. |

### Data Sources

- **Cart state:** `useCartStore()` from `src/stores/cartStore.ts`
  - `items: CartItem[]` — array of `{ productId, name, slug, price, discountPrice, image, category, quantity, maxStock }`
  - `addItem()`, `removeItem(productId)`, `updateQuantity(productId, qty)`, `clearCart()`
  - `selectCartCount(state)` — total item count
  - `selectCartSubtotal(state)` — subtotal using `discountPrice ?? price`
- **Voucher validation (optional):** `orderService.validateVoucher(code)` from `src/services/orderService.ts`
- **Price formatting:** Use `formatVND()` helper — `₫${n.toLocaleString("vi-VN")}`

### Styling Notes

- Follow the existing Checkout page styling: `bg-muted/20` cards, `rounded-none` borders, `font-light` headings.
- Use `grid grid-cols-1 lg:grid-cols-3 gap-8` layout (2 cols items, 1 col summary) matching `Checkout.tsx`.
- Quantity controls: border `border-border`, hover `hover:bg-muted/50`, same as `ShoppingBag.tsx`.
- Primary CTA button: full-width, `rounded-none`, `size="lg"`.
- Currency: Vietnamese Dong (₫), formatted with `toLocaleString("vi-VN")`.

### Reference Files

- `src/stores/cartStore.ts` — Zustand store with all cart actions and selectors
- `src/components/header/ShoppingBag.tsx` — existing drawer UI (reuse item card layout and quantity controls)
- `src/pages/Checkout.tsx` — order summary sidebar pattern, voucher input pattern, grid layout

---

## Module 2: Order Confirmation / Thank-You Page

### Purpose

Provide a standalone, shareable order confirmation page at `/order-confirmation/:orderId`. Currently checkout shows an inline success state (green checkmark + order code in `Checkout.tsx` lines 711-731) but there's no dedicated page with a permanent URL. This page serves as a post-purchase landing that can be bookmarked, linked from confirmation emails, and shared.

### Route

```
/order-confirmation/:orderId → <OrderConfirmation />
```

Add to `src/App.tsx` inside the `<ProtectedRoute>` wrapper (user must be logged in to view their order):

```tsx
<Route element={<ProtectedRoute />}>
  <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
  {/* ... existing account routes ... */}
</Route>
```

### Page Layout

```
┌──────────────────────────────────────────────────────────┐
│  <Header />                                              │
├──────────────────────────────────────────────────────────┤
│                                                          │
│         ┌──────────────────────────────┐                 │
│         │                              │                 │
│         │    ✓  (success animation)    │                 │
│         │                              │                 │
│         │    Thank You for Your Order! │                 │
│         │    Order #ORD-2026-XXX       │                 │
│         │                              │                 │
│         │    Confirmation sent to      │                 │
│         │    user@email.com            │                 │
│         │                              │                 │
│         └──────────────────────────────┘                 │
│                                                          │
│  ┌──────────────────────┐  ┌───────────────────────────┐ │
│  │  ORDER SUMMARY       │  │  DELIVERY INFO            │ │
│  │                      │  │                           │ │
│  │  Item list:          │  │  Recipient: Name          │ │
│  │  - img, name, qty,   │  │  Phone: +84 xxx           │ │
│  │    unit price, line   │  │  Address: full address    │ │
│  │    total             │  │                           │ │
│  │  ─────────────       │  │  Estimated Delivery:      │ │
│  │  Subtotal     ₫xxx   │  │  Mar 17 – Mar 20, 2026   │ │
│  │  Shipping     ₫xxx   │  │                           │ │
│  │  Discount    -₫xxx   │  ├───────────────────────────┤ │
│  │  ─────────────       │  │  PAYMENT METHOD           │ │
│  │  Total        ₫xxx   │  │                           │ │
│  │                      │  │  💳 VNPay / COD / Bank    │ │
│  │                      │  │  Status: Paid / Pending   │ │
│  └──────────────────────┘  └───────────────────────────┘ │
│                                                          │
│         [Continue Shopping]    [View Order Details]       │
│                                                          │
├──────────────────────────────────────────────────────────┤
│  <Footer />                                              │
└──────────────────────────────────────────────────────────┘
```

### Component Breakdown

**File:** `src/pages/OrderConfirmation.tsx`

| Component / Section | Description |
|---|---|
| Page wrapper | `<Header />`, centered `<main>` with `max-w-4xl mx-auto px-6 py-12`, `<Footer />` |
| Success hero | Centered block: animated green checkmark in circle (reuse pattern from `Checkout.tsx` line 712-714: `w-16 h-16 bg-green-100 rounded-full` with `Check` icon), "Thank You for Your Order!" heading (`text-2xl font-light`), order code in `font-mono font-semibold`, confirmation email note. Consider a subtle entrance animation (fade-in + scale). |
| Order summary card | Card with item list: product image (48x48 or 64x64), product name, quantity, unit price, line total. Below items: subtotal, shipping fee, discount (if any, in green), separator, total (bold). Matches the price breakdown pattern in `AdminOrders.tsx` `OrderDetailSheet` (lines 217-242). |
| Delivery info card | Recipient name, phone, full shipping address. Estimated delivery date range (computed as order date + 3-5 business days for standard shipping). Uses `MapPin` icon header like `OrderDetail.tsx` (line 497). |
| Payment method card | Payment method badge (COD / VNPay / Bank Transfer), payment status (Pending / Paid). Uses `CreditCard` or `Banknote` icon like `OrderDetail.tsx` (lines 524-534). |
| CTA buttons | Two buttons side-by-side: "Continue Shopping" (outline, links to `/category/shop`), "View Order Details" (primary, links to `/account/orders/:orderId`). |
| Loading state | Skeleton placeholders while order data loads. |
| Error state | If order not found or fetch fails: friendly message with "Go to My Orders" link. |

### Data Sources

- **Order fetch:** `orderService.getOrder(orderId)` from `src/services/orderService.ts` — returns `Order` type
- **Order type fields used:**
  - `orderCode` — display as "Order #ORD-2026-XXX"
  - `items: OrderItem[]` — each has `productName`, `productImage`, `quantity`, `unitPrice`, `totalPrice`
  - `totalAmount` (subtotal), `shippingFee`, `discountAmount`, `finalAmount` (total)
  - `recipientName`, `recipientPhone`, `shippingAddress`
  - `paymentMethod` (COD | VNPAY | BANK_TRANSFER), `paymentStatus` (PENDING | PAID | FAILED | REFUNDED)
  - `createdAt` — used to compute estimated delivery
- **User email:** `useAuthStore((s) => s.user?.email)` for the "confirmation sent to" message
- **React Query:** Wrap `orderService.getOrder` in a `useQuery` hook (pattern exists in `useAccountQueries`)

### Post-Checkout Redirect

Update `Checkout.tsx` `handleCompleteOrder` to navigate to the confirmation page after success instead of showing inline state:

```tsx
// After order creation succeeds:
navigate(`/order-confirmation/${order.id}`);
```

This replaces the current inline `paymentComplete` state (lines 59, 174, 711-731).

### Styling Notes

- Success hero: centered, generous padding (`py-12`), subtle background (`bg-muted/10` or transparent).
- Cards: use `bg-muted/20 p-8 rounded-none` pattern from Checkout page, or `Card` + `rounded-2xl shadow-sm` from OrderDetail page.
- Two-column layout on desktop for summary + delivery info: `grid grid-cols-1 lg:grid-cols-2 gap-6`.
- Currency: Vietnamese Dong (₫), `formatVND()` helper.

### Reference Files

- `src/pages/Checkout.tsx` — inline confirmation state to replace (lines 711-731), order summary layout
- `src/pages/account/OrderDetail.tsx` — order detail card patterns, price breakdown, shipping/payment display
- `src/services/orderService.ts` — `getOrder(orderId)` API call
- `src/types/api.types.ts` — `Order`, `OrderItem`, `PaymentMethod`, `PaymentStatus` types

---

## Module 3: Refund Processing Form (Admin)

### Purpose

Add a refund processing dialog to the admin order detail sheet. Currently, orders can transition to `RETURNED` status (via `NEXT_STATES` in `AdminOrders.tsx` line 84: `RETURN_REQUESTED → RETURNED`) but there's no form to capture refund details like amount, method, or reason. This module adds a structured refund flow triggered when an admin moves an order to `RETURNED` status.

### Location

Integrated into the existing `OrderDetailSheet` component in `src/pages/admin/AdminOrders.tsx`. Not a new route — it's a dialog/sheet that opens from the order detail panel.

### Trigger

When the admin selects "Returned" from the status dropdown and clicks "Update", instead of immediately updating the status, open the refund dialog first. The status update to `RETURNED` only happens after the refund form is confirmed.

### UI Layout

```
┌─────────────────────────────────────────┐
│  Process Refund                     [X] │
│                                         │
│  Order #ORD-2026-XXX                    │
│  Original Total: ₫5,000,000            │
│                                         │
│  ── Refund Type ───────────────────     │
│  ○ Full Refund (₫5,000,000)            │
│  ○ Partial Refund                       │
│                                         │
│  ── Line Item Selection ───────────     │
│  (shown only for partial refund)        │
│                                         │
│  ☑ Halo Diamond Ring    x1   ₫2,850,000│
│  ☐ Eclipse Earrings     x2   ₫2,400,000│
│                                         │
│  ── Refund Amount ─────────────────     │
│  [₫ 2,850,000        ] (editable)      │
│  Max refundable: ₫5,000,000            │
│                                         │
│  ── Refund Method ─────────────────     │
│  ○ Original Payment Method (VNPay)      │
│  ○ Store Credit                         │
│  ○ Bank Transfer                        │
│                                         │
│  ── Reason ────────────────────────     │
│  ┌─────────────────────────────────┐    │
│  │ Customer returned items due to  │    │
│  │ sizing issue...                 │    │
│  └─────────────────────────────────┘    │
│                                         │
│  ── Confirmation ──────────────────     │
│  ⚠ You are about to refund ₫2,850,000  │
│     to the customer via VNPay.          │
│                                         │
│       [Cancel]    [Process Refund]      │
│                                         │
└─────────────────────────────────────────┘
```

### Component Breakdown

**File:** New component `src/components/admin/RefundDialog.tsx`, integrated into `AdminOrders.tsx`

| Component / Section | Description |
|---|---|
| Dialog container | Use shadcn `Dialog` (or `Sheet`) component. Title: "Process Refund". Max width ~480px. |
| Order header | Display `orderCode` and `finalAmount` as context. |
| Refund type selector | `RadioGroup` with two options: "Full Refund" (pre-fills amount with `finalAmount`), "Partial Refund" (enables line-item selection and editable amount). |
| Line-item checkboxes | Shown when "Partial Refund" selected. List of `order.items` with `Checkbox` per item. Shows product name, quantity, and `totalPrice`. Checking/unchecking recalculates the refund amount. |
| Refund amount field | `Input` type="number", pre-filled based on selection. Editable for manual override. Validation: must be > 0 and <= `finalAmount`. Show "Max refundable: ₫X" helper text. |
| Refund method selector | `RadioGroup`: "Original Payment Method" (show the order's `paymentMethod` label), "Store Credit", "Bank Transfer". Default to original payment method. |
| Reason textarea | `Textarea` with placeholder "Enter refund reason...". Required field. Min 10 characters. |
| Confirmation step | Warning banner (`bg-amber-50 border-amber-200`) summarizing: refund amount, refund method, number of items. Appears after all fields are filled. |
| Action buttons | "Cancel" (outline) closes dialog. "Process Refund" (primary, gold-styled) submits. Disabled until all required fields are valid. Shows loading spinner while processing. |
| Success feedback | On success: close dialog, update order status to `RETURNED`, show `toast.success("Refund of ₫X processed successfully")`. |

### Data Flow

```
1. Admin clicks "Update" with "Returned" selected
   → Instead of immediate status update, open RefundDialog

2. RefundDialog receives:
   - order: Order (full order object)
   - onConfirm: (refundData) => void
   - onCancel: () => void

3. On "Process Refund" click:
   a. Call admin API to process refund (new endpoint, or extend updateOrderStatus)
   b. Call updateOrderStatus(order.id, "RETURNED", staffNote)
   c. On success → toast + close dialog + refresh order list

4. RefundData shape:
   {
     orderId: string;
     refundAmount: number;
     refundMethod: 'ORIGINAL' | 'STORE_CREDIT' | 'BANK_TRANSFER';
     reason: string;
     isFullRefund: boolean;
     refundedItemIds?: string[];  // OrderItem IDs for partial refund
   }
```

### Integration with AdminOrders.tsx

Modify the `handleUpdate` function in `OrderDetailSheet` (line 132-136):

```tsx
const handleUpdate = () => {
  if (!nextStatus) return;

  // Intercept RETURNED status to show refund dialog first
  if (nextStatus === "RETURNED") {
    setShowRefundDialog(true);
    return;
  }

  onStatusUpdate(order.id, nextStatus as ApiOrderStatus);
  setNextStatus("");
};
```

Add state and render the dialog:

```tsx
const [showRefundDialog, setShowRefundDialog] = useState(false);

// In JSX, after the status update section:
<RefundDialog
  open={showRefundDialog}
  onOpenChange={setShowRefundDialog}
  order={order}
  onConfirm={(refundData) => {
    // Process refund, then update status
    onStatusUpdate(order.id, "RETURNED");
    setShowRefundDialog(false);
    setNextStatus("");
  }}
/>
```

### Backend Consideration

The refund form is frontend-only for now. The `refundData` payload can be:
1. Sent as part of the `staffNote` field on `updateOrderStatus` (quickest — serialize as JSON in the note).
2. Sent to a new `POST /api/orders/:id/refund` endpoint when backend support is added.

For Lovable generation, implement option 1 (encode in `staffNote`) and add a `TODO` comment for the dedicated endpoint.

### Data Sources

- **Order object:** Passed from `OrderDetailSheet` — `Order` type with `items`, `finalAmount`, `paymentMethod`
- **Status update:** `useUpdateOrderStatus()` hook from `src/hooks/useAdminQueries.ts`
- **Admin service:** `adminService.updateOrderStatus(id, status, staffNote)` from `src/services/adminService.ts`
- **UI components:** `Dialog`, `RadioGroup`, `Checkbox`, `Input`, `Textarea`, `Button` from `src/components/ui/`
- **Toast:** `toast` from `sonner`

### Styling Notes

- Dialog: use shadcn `Dialog` with `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogFooter`.
- Form sections: use `<section>` with `h4` headings matching the `OrderDetailSheet` pattern (`text-xs font-semibold uppercase tracking-wider text-muted-foreground`).
- Confirmation banner: `bg-amber-50 border border-amber-200 rounded-lg p-4` with warning icon.
- Process Refund button: gold-styled like other admin CTAs: `style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}`.
- Inputs: `rounded-none` to match admin theme.

### Reference Files

- `src/pages/admin/AdminOrders.tsx` — `OrderDetailSheet` component (lines 110-329), `NEXT_STATES` config, status update flow
- `src/services/adminService.ts` — `updateOrderStatus(id, status, staffNote)` method
- `src/types/api.types.ts` — `Order`, `OrderItem`, `OrderStatus`, `PaymentMethod` types
- `src/components/ui/dialog.tsx`, `radio-group.tsx`, `checkbox.tsx` — shadcn primitives

---

## Lovable Prompts

Copy-pasteable Lovable prompts for the 3 remaining modules above. Each prompt is self-contained with mock data, design tokens, and component structure.

---

### Module 1 — Standalone Cart Page (`/cart`)

**What it does:** Provides a full-page cart view as an alternative to the off-canvas drawer. Shows all cart items with quantity controls, an order summary sidebar with voucher input, and empty state. Reads from the client-side Zustand cart store.

**Key components:**
- Page layout with `grid-cols-1 lg:grid-cols-3 gap-8` (2 cols items, 1 col summary)
- Cart item cards: 80×80 product image, name, category, price, `[-] n [+]` quantity controls, Remove link
- Order summary sidebar: sticky, subtotal, shipping estimate, voucher input, total, gold CTA
- Empty state: ShoppingBag icon + "Continue Shopping" link

**UI flow:**
1. User navigates to `/cart` (or clicks "View Bag" from the header drawer)
2. If cart is empty, centered empty state with ShoppingBag icon and "Continue Shopping" button
3. If cart has items, left section shows item cards with quantity controls and remove links
4. Right sidebar shows order summary with subtotal, shipping note, voucher input, and total
5. Clicking "Proceed to Checkout" navigates to `/checkout`
6. "Continue Shopping" link below items navigates to `/category/shop`

**Loveable prompt:**

```
Build a Standalone Cart Page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Rounded-none buttons and inputs (matching admin/checkout style).

Layout: Header + main content + Footer (build Header and Footer as simple
placeholder bars — the real ones will be swapped in).

Page structure:
1. Page heading: "Shopping Bag" (h1, text-2xl font-light) with item count
   badge on the right (muted text, e.g. "3 items")

2. Main grid: `grid grid-cols-1 lg:grid-cols-3 gap-8`, max-w-7xl mx-auto px-6 py-12

   Left section (lg:col-span-2) — Cart item cards:
   Each item is a card (bg-muted/20 p-4 rounded-none border-none) with:
   - Left: product image (80x80, object-cover, rounded-none)
   - Center column:
     - Product name (font-medium, text-sm)
     - Category label (text-xs text-muted-foreground)
     - Unit price in gold (#C9A96E): ₫ formatted (Vietnamese Dong)
   - Right column:
     - Quantity controls row: [-] button (border, 28x28) + quantity text + [+] button (border, 28x28)
       Minus at qty=1 removes item. Plus capped at maxStock.
       Buttons hover: bg-muted/50
     - Line subtotal below qty controls (font-semibold, text-sm)
     - "Remove" text link (text-xs text-muted-foreground underline, hover text-destructive)

   Below all items: "Continue Shopping" outline button linking to /category/shop

   Right section (lg:col-span-1) — Order summary:
   Sticky sidebar (sticky top-6) card (bg-muted/20 p-6 rounded-none):
   - "Order Summary" heading (text-lg font-light)
   - Subtotal row: label left, ₫ value right
   - Shipping row: "Standard Shipping" left, "Free" or "₫30,000" right
   - Separator (border-t my-4)
   - Voucher input row: text Input (rounded-none, placeholder "Discount code")
     + "Apply" Button (outline, rounded-none) side by side
   - Separator (border-t my-4)
   - Total row: "Total" left (font-semibold), ₫ value right (font-semibold text-lg)
   - "Proceed to Checkout" Button: full width, rounded-none, size="lg",
     gold background (#C9A96E), white text. Hover: darker gold.
   - Below button: muted small text "Free shipping on orders over ₫2,000,000"

3. Empty state (when cart has 0 items):
   Centered container (py-24 text-center):
   - ShoppingBag icon (lucide, 48px, muted)
   - "Your shopping bag is empty" (text-xl font-light mt-4)
   - "Continue Shopping" Button (outline, rounded-none, mt-6) linking to /category/shop

Behavior:
- Quantity [-] at qty=1 removes the item from the cart
- Quantity [+] is disabled when qty === maxStock
- "Remove" link removes the item immediately (no confirmation)
- "Apply" voucher button logs `console.log('Apply voucher', code)`
- "Proceed to Checkout" logs `console.log('Navigate to /checkout')`
- Subtotal recalculates on every qty change using discountPrice ?? price
- Currency formatted as ₫ with Vietnamese locale (toLocaleString("vi-VN"))

Data shape:
interface CartItem {
  productId: string;
  name: string;
  slug: string;
  price: number;
  discountPrice?: number | null;
  image: string;
  category: string;
  quantity: number;
  maxStock: number;
}

Mock data (3 items):
[
  { productId: "p1", name: "Nhẫn Kim Cương Halo", slug: "nhan-kim-cuong-halo", price: 4500000, discountPrice: 3850000, image: "/placeholder.svg", category: "Nhẫn", quantity: 1, maxStock: 5 },
  { productId: "p2", name: "Bông Tai Ngọc Trai Biển", slug: "bong-tai-ngoc-trai-bien", price: 1200000, discountPrice: null, image: "/placeholder.svg", category: "Bông Tai", quantity: 2, maxStock: 10 },
  { productId: "p3", name: "Vòng Tay Vàng Hồng Eclipse", slug: "vong-tay-vang-hong-eclipse", price: 2800000, discountPrice: 2400000, image: "/placeholder.svg", category: "Vòng Tay", quantity: 1, maxStock: 3 }
]

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/CartPage.tsx`
   - Imports `useCartStore` from `src/stores/cartStore.ts` for items, `removeItem`, `updateQuantity`, `selectCartCount`, `selectCartSubtotal`

2. **Register the route** — `src/App.tsx`
   - Add `<Route path="/cart" element={<CartPage />} />` as a public route (no auth wrapper)

3. **Link from ShoppingBag drawer** — `src/components/header/ShoppingBag.tsx`
   - Add a "View Full Cart" link at the bottom of the drawer that navigates to `/cart`

4. **Wire voucher validation** — replace console.log with `orderService.validateVoucher(code)` from `src/services/orderService.ts` when backend support is ready

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/stores/cartStore.ts` | Zustand store with `items`, `addItem`, `removeItem`, `updateQuantity`, `selectCartCount`, `selectCartSubtotal` |
| `src/components/header/ShoppingBag.tsx` | Existing off-canvas cart drawer — reuse item card layout and quantity control pattern |
| `src/pages/Checkout.tsx` | Order summary sidebar pattern, voucher input pattern, `bg-muted/20` card styling |
| `src/types/api.types.ts` | `CartItem` interface (lines 162–172) |

---

### Module 2 — Order Confirmation / Thank-You Page (`/order-confirmation/:orderId`)

**What it does:** A dedicated post-purchase landing page showing order success confirmation, item summary, delivery info, and payment method. Replaces the inline success state in Checkout.tsx with a permanent, bookmarkable URL.

**Key components:**
- Success hero: animated green checkmark, order code, email confirmation note
- Order summary card: item list with images, quantities, prices, and totals breakdown
- Delivery info card: recipient, phone, address, estimated delivery date
- Payment method card: method badge and payment status
- CTA buttons: "Continue Shopping" (outline) + "View Order Details" (primary)
- Loading skeletons and error state

**UI flow:**
1. After successful checkout, user is redirected to `/order-confirmation/:orderId`
2. Page fetches order data and shows loading skeletons while loading
3. Success hero displays with animated checkmark, order code, and email note
4. Two-column grid shows order summary card and delivery/payment cards
5. Two CTA buttons at the bottom: "Continue Shopping" and "View Order Details"
6. If order fetch fails, error state with "Go to My Orders" link

**Loveable prompt:**

```
Build an Order Confirmation / Thank-You page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Rounded-none cards and buttons (matching checkout style).

Layout: Header + main content + Footer (build Header and Footer as simple
placeholder bars — the real ones will be swapped in).

Page structure (max-w-4xl mx-auto px-6 py-12):

1. Success Hero (centered, py-12):
   - Green checkmark circle: w-16 h-16 bg-green-100 rounded-full, flex items-center
     justify-center, with Check icon (lucide, 32px, text-green-600)
   - Add a subtle scale-in animation (CSS keyframe: scale 0→1 over 0.5s ease-out)
   - "Thank You for Your Order!" heading (text-2xl font-light, mt-6)
   - Order code: "Order #ORD-2026-0312" (font-mono font-semibold text-lg, mt-2)
   - "A confirmation has been sent to nguyenlinh@email.com" (text-muted-foreground, mt-2)

2. Two-column grid (grid grid-cols-1 lg:grid-cols-2 gap-6, mt-10):

   Left card — Order Summary (bg-muted/20 p-8 rounded-none):
   - "Order Summary" heading (text-lg font-light mb-6)
   - Item list: each item row has:
     - Product image (48x48, object-cover, rounded-none)
     - Product name (font-medium text-sm)
     - "Qty: N" (text-xs text-muted-foreground)
     - Unit price (text-sm) + line total right-aligned (font-medium)
   - Separator (border-t my-4)
   - Price breakdown rows (flex justify-between text-sm):
     - Subtotal: ₫ value
     - Shipping: ₫ value
     - Discount: -₫ value (text-green-600, shown only if > 0)
   - Separator (border-t my-4)
   - Total row: "Total" (font-semibold) + ₫ value (font-semibold text-lg)

   Right column — two stacked cards:

   Card A — Delivery Information (bg-muted/20 p-6 rounded-none):
   - "Delivery Information" heading (text-lg font-light mb-4)
   - MapPin icon (lucide, 16px, muted) inline with heading
   - Rows (text-sm, gap-2):
     - "Recipient:" + name (font-medium)
     - "Phone:" + phone number
     - "Address:" + full address
   - Separator (border-t my-3)
   - "Estimated Delivery:" + date range (font-medium)
     (computed as order date + 3–5 business days, e.g. "Mar 15 – Mar 18, 2026")

   Card B — Payment Method (bg-muted/20 p-6 rounded-none, mt-6):
   - "Payment Method" heading (text-lg font-light mb-4)
   - CreditCard icon (lucide, 16px, muted) inline with heading
   - Payment method label: "VNPay" / "Cash on Delivery" / "Bank Transfer"
   - Payment status Badge:
     - "Paid" → green (bg-green-100 text-green-700)
     - "Pending" → amber (bg-amber-100 text-amber-700)

3. CTA buttons (flex justify-center gap-4 mt-10):
   - "Continue Shopping" — outline Button, rounded-none, size="lg"
   - "View Order Details" — gold Button (#C9A96E bg, white text), rounded-none, size="lg"

4. Loading state:
   Replace hero + cards with Skeleton placeholders:
   - Hero: circle skeleton (w-16 h-16 rounded-full) + 3 text skeletons
   - Cards: 2 rectangular skeletons (h-64)

5. Error state:
   Centered message (py-24 text-center):
   - AlertCircle icon (lucide, 48px, text-destructive)
   - "Order not found" (text-xl font-light mt-4)
   - "Go to My Orders" Button (outline, rounded-none, mt-6)

Behavior:
- On mount, simulate fetching order data with a 1.5s delay, then show mock data
- Success checkmark has a CSS scale animation on mount
- "Continue Shopping" logs `console.log('Navigate to /category/shop')`
- "View Order Details" logs `console.log('Navigate to /account/orders/:orderId')`
- Currency formatted as ₫ with Vietnamese locale (toLocaleString("vi-VN"))

Data shape:
interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

interface Order {
  id: string;
  orderCode: string;
  totalAmount: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  paymentMethod: 'COD' | 'VNPAY' | 'BANK_TRANSFER';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  orderStatus: 'CONFIRMED';
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  createdAt: string;
  items: OrderItem[];
}

Mock data (1 order with 3 items):
{
  id: "ord-001",
  orderCode: "ORD-2026-0312",
  totalAmount: 7450000,
  discountAmount: 500000,
  shippingFee: 30000,
  finalAmount: 6980000,
  paymentMethod: "VNPAY",
  paymentStatus: "PAID",
  orderStatus: "CONFIRMED",
  recipientName: "Nguyễn Thị Linh",
  recipientPhone: "+84 901 234 567",
  shippingAddress: "42 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
  createdAt: "2026-03-12T10:30:00Z",
  items: [
    { id: "oi-1", productId: "p1", productName: "Nhẫn Kim Cương Halo", productImage: "/placeholder.svg", quantity: 1, unitPrice: 3850000, totalPrice: 3850000 },
    { id: "oi-2", productId: "p2", productName: "Bông Tai Ngọc Trai Biển", productImage: "/placeholder.svg", quantity: 2, unitPrice: 1200000, totalPrice: 2400000 },
    { id: "oi-3", productId: "p3", productName: "Vòng Tay Vàng Hồng Eclipse", productImage: "/placeholder.svg", quantity: 1, unitPrice: 1200000, totalPrice: 1200000 }
  ]
}

User email for confirmation message: "nguyenlinh@email.com"

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/OrderConfirmation.tsx`
   - Uses `useParams()` to extract `orderId`, fetches order via `useQuery` wrapping `orderService.getOrder(orderId)`

2. **Register the route** — `src/App.tsx`
   - Add inside `<ProtectedRoute>`: `<Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />`

3. **Redirect from Checkout** — `src/pages/Checkout.tsx`
   - In `handleCompleteOrder`, after order creation succeeds, call `navigate(`/order-confirmation/${order.id}`)` instead of setting inline `paymentComplete` state

4. **Wire user email** — use `useAuthStore((s) => s.user?.email)` for the "confirmation sent to" message

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/Checkout.tsx` | Inline success state to replace (lines 711–731), order summary layout reference |
| `src/pages/account/OrderDetail.tsx` | Order detail card patterns, price breakdown, shipping/payment display |
| `src/services/orderService.ts` | `getOrder(orderId)` API call |
| `src/types/api.types.ts` | `Order`, `OrderItem`, `PaymentMethod`, `PaymentStatus` types |

---

### Module 3 — Refund Processing Form (`AdminOrders` dialog)

**What it does:** An admin dialog for processing refunds when transitioning an order to "Returned" status. Supports full and partial refunds with line-item selection, editable amount, refund method choice, reason textarea, and a confirmation banner.

**Key components:**
- `Dialog` — modal container (max-w 480px)
- `RadioGroup` — refund type (Full/Partial) and refund method (Original/Store Credit/Bank Transfer)
- `Checkbox` — line-item selection for partial refunds
- `Input` — editable refund amount with validation
- `Textarea` — refund reason (required, min 10 chars, char counter)
- Amber confirmation banner summarizing the refund
- Gold-styled "Process Refund" button

**UI flow:**
1. Admin selects "Returned" status in OrderDetailSheet and clicks "Update"
2. Instead of immediate status update, the Refund Dialog opens
3. Admin selects Full or Partial refund type
4. For partial: checkboxes appear for each line item, checking/unchecking recalculates amount
5. Refund amount is editable with validation (> 0, ≤ finalAmount)
6. Admin selects refund method (defaults to original payment method)
7. Admin enters reason (required, min 10 chars, live char count)
8. Amber confirmation banner shows summary of refund details
9. "Process Refund" button submits; shows loading spinner while processing
10. On success: dialog closes, order status updates to RETURNED, success toast

**Loveable prompt:**

```
Build a Refund Processing Dialog component for the admin panel of a women's
jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin panel aesthetic — clean, functional. Light background, warm gold
accents (#C9A96E) for primary actions. Dark text (#1A1A1A). Rounded-none inputs
and buttons. Section headings: text-xs font-semibold uppercase tracking-wider
text-muted-foreground.

Layout: This is a standalone Dialog component (not a page). Max width ~480px.
Uses ShadcnUI Dialog with DialogContent, DialogHeader, DialogTitle, DialogFooter.

Component structure:

1. Dialog Header:
   - Title: "Process Refund" (font-semibold)
   - Subtitle: "Order #ORD-2026-0312 · Original Total: ₫8,250,000"
     (text-sm text-muted-foreground)

2. Refund Type section (section heading "Refund Type"):
   - RadioGroup with two options:
     a. "Full Refund" — label shows (₫8,250,000) in muted text beside it
     b. "Partial Refund"
   - Default: Full Refund selected

3. Line Item Selection section (section heading "Select Items to Refund"):
   - Shown ONLY when "Partial Refund" is selected (animated slide-down)
   - Each order item as a row with:
     - Checkbox on the left
     - Product name (text-sm font-medium)
     - "×N" quantity (text-xs muted)
     - Line total right-aligned (text-sm): ₫ formatted
   - Checking/unchecking recalculates the refund amount field automatically

4. Refund Amount section (section heading "Refund Amount"):
   - Input type="number", rounded-none, prefixed with "₫" label
   - Pre-filled: finalAmount for full refund, sum of checked items for partial
   - Editable for manual override
   - Validation: must be > 0 and ≤ 8,250,000 (finalAmount)
   - Helper text below: "Max refundable: ₫8,250,000" (text-xs muted)
   - Show red error text if invalid

5. Refund Method section (section heading "Refund Method"):
   - RadioGroup with three options:
     a. "Original Payment Method (VNPay)" — shows the order's payment method
     b. "Store Credit"
     c. "Bank Transfer"
   - Default: Original Payment Method

6. Reason section (section heading "Reason"):
   - Textarea, rounded-none, placeholder "Enter refund reason..."
   - Required, min 10 characters
   - Character count below: "12/10 characters minimum" (text-xs muted)
   - Show red validation message if < 10 chars on blur

7. Confirmation Banner (shown when all fields are valid):
   - bg-amber-50 border border-amber-200 rounded-lg p-4
   - AlertTriangle icon (lucide, amber-600) on the left
   - Text: "You are about to refund ₫X,XXX,XXX to the customer via [method]."
   - Text-sm text-amber-800

8. Dialog Footer:
   - "Cancel" Button (outline, rounded-none) — closes dialog
   - "Process Refund" Button:
     - Gold styled: background #C9A96E, white text, rounded-none
     - Disabled until all required fields are valid
     - Shows Loader2 spinner (lucide, animate-spin) while processing
   - Buttons are right-aligned with gap-3

Behavior:
- Switching from Partial to Full clears item selection and resets amount to finalAmount
- Switching from Full to Partial clears amount to 0 until items are checked
- Refund amount input updates live as checkboxes toggle (partial mode)
- Manual amount edit overrides the checkbox-calculated amount
- "Process Refund" click shows spinner for 2s, then logs
  `console.log('Refund processed', refundData)` and closes dialog
- On success, show a toast: "Refund of ₫X,XXX,XXX processed successfully"

Data shape:
interface RefundDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: {
    id: string;
    orderCode: string;
    finalAmount: number;
    paymentMethod: 'COD' | 'VNPAY' | 'BANK_TRANSFER';
    items: {
      id: string;
      productName: string;
      quantity: number;
      totalPrice: number;
    }[];
  };
  onConfirm: (refundData: RefundData) => void;
}

interface RefundData {
  orderId: string;
  refundAmount: number;
  refundMethod: 'ORIGINAL' | 'STORE_CREDIT' | 'BANK_TRANSFER';
  reason: string;
  isFullRefund: boolean;
  refundedItemIds?: string[];
}

Mock data (1 order with 3 items):
{
  id: "ord-001",
  orderCode: "ORD-2026-0312",
  finalAmount: 8250000,
  paymentMethod: "VNPAY",
  items: [
    { id: "oi-1", productName: "Nhẫn Kim Cương Halo", quantity: 1, totalPrice: 3850000 },
    { id: "oi-2", productName: "Bông Tai Ngọc Trai Biển", quantity: 2, totalPrice: 2400000 },
    { id: "oi-3", productName: "Lắc Tay Vàng 18K Infinity", quantity: 1, totalPrice: 2000000 }
  ]
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/admin/RefundDialog.tsx`
   - Self-contained Dialog component accepting `RefundDialogProps`

2. **Integrate into OrderDetailSheet** — `src/pages/admin/AdminOrders.tsx`
   - Add `const [showRefundDialog, setShowRefundDialog] = useState(false)` state
   - In `handleUpdate`, intercept `nextStatus === "RETURNED"` to open the refund dialog instead of immediate status update
   - Render `<RefundDialog>` with `onConfirm` callback that calls `onStatusUpdate(order.id, "RETURNED")` and closes the dialog

3. **Wire to backend** — for now, encode `refundData` as JSON in the `staffNote` field via `adminService.updateOrderStatus(id, "RETURNED", JSON.stringify(refundData))`. Add a `TODO` comment for a dedicated `POST /api/orders/:id/refund` endpoint.

4. **Toast notification** — use `toast.success()` from `sonner` on successful refund processing

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/admin/AdminOrders.tsx` | `OrderDetailSheet` component — `handleUpdate` intercept point, `NEXT_STATES` config |
| `src/services/adminService.ts` | `updateOrderStatus(id, status, staffNote)` — encode refund data in staffNote |
| `src/types/api.types.ts` | `Order`, `OrderItem`, `OrderStatus`, `PaymentMethod` types |
| `src/components/ui/dialog.tsx` | ShadcnUI Dialog primitive |
| `src/components/ui/radio-group.tsx` | ShadcnUI RadioGroup primitive |
| `src/components/ui/checkbox.tsx` | ShadcnUI Checkbox primitive |
