
## Modules 1 & 2: Cart Page + Order Confirmation Page

### Codebase Context
- `CartItem` type in `api.types.ts` has: `productId`, `name`, `slug`, `price`, `discountPrice?`, `image`, `category`, `quantity`, `maxStock` — matches the spec exactly.
- `useCartStore` has `items`, `addItem`, `removeItem`, `updateQuantity`, `clearCart`, `replaceItems`.
- `selectCartSubtotal` and `selectCartCount` selectors already exist in cartStore.
- The prompt says "use mock data only" but the Cart page should ideally use the real Zustand store since it already exists — the mock items can be pre-loaded as initial state or the page can just display from the store. I'll use the Zustand store directly (it persists to localStorage), but pre-populate with mock data on first render if store is empty, so the page always shows content.
- Real `Header` and real `Footer` already exist and work — I'll use them instead of placeholders.
- `App.tsx` needs: `<Route path="/cart" element={<CartPage />} />` and `<Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />`.

### Files to Create / Modify

**1. `src/pages/Cart.tsx` — NEW**

Uses `useCartStore` with `updateQuantity`, `removeItem`.
- If store is empty on mount, pre-loads 3 mock items via `addItem` (only once, checked by a local `useEffect` guard).
- Actually, per spec: "use mock data only" — I'll use local component state initialized from mock data (not Zustand), to be safe and truly isolated.

**State:** `items: CartItem[]` (initialized from `MOCK_ITEMS`), `voucherCode: string`

**Layout:** Real `Header` + main content + real `Footer`

**Cart items section (`lg:col-span-2`):**
- Each item: `flex gap-4 bg-muted/20 p-4` (no rounded, no border)
- 80×80 image (object-cover)
- Center: name (font-medium text-sm), category (text-xs muted), unit price in gold
- Right: qty controls ([-] 28×28, quantity, [+] 28×28), line subtotal, "Remove" text link

**Order summary sidebar (sticky top-6, `lg:col-span-1`):**
- Subtotal (computed from items)
- Shipping: Free if subtotal ≥ 2,000,000 else ₫30,000
- Voucher Input + "Apply" Button
- Total
- "Proceed to Checkout" gold Button → `console.log`

**Empty state:** ShoppingBag icon + text + "Continue Shopping" Button

**formatVND:** `₫${n.toLocaleString("vi-VN")}`

---

**2. `src/pages/OrderConfirmation.tsx` — NEW**

**State:** `loading: boolean` (starts true, set false after 1.5s setTimeout), `order: Order | null` (set to MOCK_ORDER after delay)

**Success hero:** `w-16 h-16 bg-green-100 rounded-full` circle with `Check` icon + CSS `@keyframes scaleIn` animation via inline style or `className` — use Tailwind `animate-[scaleIn_0.5s_ease-out]` with a custom keyframe in the component's inline `<style>` tag or a `style` attribute. Since we can't add to tailwind.config in plan mode, use inline style: `style={{ animation: 'scaleIn 0.5s ease-out' }}` + inject `<style>{'.scale-in { animation: scaleIn 0.5s ease-out; } @keyframes scaleIn { from { transform: scale(0); } to { transform: scale(1); } }'}</style>`.

**Loading state:** Skeleton placeholders (circle + text lines + 2 rectangular cards).

**Two-col grid:**
- Left: Order Summary card (items list + price breakdown + total)
- Right: Delivery Info card + Payment Method card (stacked)

**CTA row:** "Continue Shopping" + "View Order Details" (both log to console)

**Estimated delivery date:** Add 3–5 business days to `createdAt`:
```ts
const orderDate = new Date(order.createdAt);
const from = new Date(orderDate); from.setDate(from.getDate() + 3);
const to = new Date(orderDate); to.setDate(to.getDate() + 5);
```
Format using `toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })`.

**Payment method labels:** `{ COD: 'Cash on Delivery', VNPAY: 'VNPay', BANK_TRANSFER: 'Bank Transfer' }`

**Payment status badge:** PAID = green, PENDING = amber.

---

**3. `src/App.tsx` — EDIT**

Add two imports and two routes:
```tsx
import CartPage from "./pages/Cart";
import OrderConfirmation from "./pages/OrderConfirmation";
// in Routes (public section):
<Route path="/cart" element={<CartPage />} />
<Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
```

---

### Implementation Notes
- Both pages use real `Header` (from `@/components/header/Header`) and real `Footer` (from `@/components/footer/Footer`) — per spec "the real ones will be swapped in" means the real ones ARE the intended ones.
- `Skeleton` from `@/components/ui/skeleton` for loading state.
- `Separator` from `@/components/ui/separator` for dividers.
- Gold button: `style={{ backgroundColor: '#C9A96E' }} className="text-white rounded-none hover:opacity-90"`
- All buttons: `rounded-none`
- Page bg: `min-h-screen bg-[#FAFAFA]`
- Qty `[-]` at qty=1 calls `removeItem`; `[+]` `disabled={item.quantity >= item.maxStock}`
- "Remove": `<button className="text-xs text-muted-foreground underline hover:text-destructive">`
- The `CartItem` spec interface matches `api.types.ts` exactly — use the existing type import.
