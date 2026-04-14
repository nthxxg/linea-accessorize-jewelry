# Loveable Prompt: Linea Jewelry — Shopping Cart Interface Redesign

> **Mục đích:** Prompt cho Loveable để redesign toàn bộ giao diện giỏ hàng (ShoppingBag slide-out panel + Cart Page) cho dự án e-commerce trang sức cao cấp "Linea".

---

## 1. Project Context & Tech Stack

**Project:** Linea — luxury women's jewelry e-commerce storefront.  
**Aesthetic:** Minimalist monochrome luxury. Clean lines, no rounded corners, generous whitespace.

**Tech stack (MUST use):**
- React 18 + TypeScript (Vite bundler — NOT Next.js, no server components)
- Tailwind CSS with HSL CSS custom properties for light/dark theming
- shadcn/ui component library (Button, Input, Separator, Sheet are available)
- Zustand for cart state management
- React Router v6 (`<Link to="...">`, not `<a href>`)
- react-i18next for translations (namespace: `'shop'`, keys like `t('cart.heading')`, `t('cart.checkout')`)
- Currency formatter: `formatVND(amount)` — returns formatted VND string (e.g., "1.234.567₫")
- Icon imports: direct from `lucide-react/dist/esm/icons/<icon-name>` (NOT barrel import from `lucide-react`)

**Font:** `"Be Vietnam Pro", sans-serif` (configured in Tailwind as `fontFamily.sans`).  
**Existing animations:** `animate-slide-in-right` (translateX 100%→0, 0.3s ease-out), `animate-fade-in`, `animate-fade-up`. Plugin `tailwindcss-animate` is installed.

---

## 2. Design System Tokens

All colors MUST use Tailwind theme classes that reference CSS custom properties. The dark mode class `.dark` automatically switches values.

### Color Token Table

| Token (CSS Variable) | Light Mode | Dark Mode | Tailwind Class | Usage |
|---|---|---|---|---|
| `--background` | `#FFFFFF` | `#171717` | `bg-background` | Page & panel backgrounds |
| `--foreground` | `#171717` | `#F8F8F8` | `text-foreground` | Primary text, headings |
| `--primary` | `#171717` | `#F8F8F8` | `bg-primary` | CTA button backgrounds |
| `--primary-foreground` | `#FAFAFA` | `#171717` | `text-primary-foreground` | CTA button text |
| `--muted` | `#F5F5F5` | `#262626` | `bg-muted` | Subtle card backgrounds |
| `--muted-foreground` | `#737373` | `#999999` | `text-muted-foreground` | Secondary text, labels, captions |
| `--border` | `#E5E5E5` | `#333333` | `border-border` | All borders, dividers |
| `--card` | `#FFFFFF` | `#171717` | `bg-card` | Card surfaces |
| `--destructive` | `hsl(0 84% 60%)` | `hsl(0 62% 50%)` | `text-destructive` | Remove/delete actions |
| `--accent` | `#F5F5F5` | `#262626` | `bg-accent` | Hover states |

### Typography Scale

| Element | Classes |
|---|---|
| Page heading (h1) | `text-2xl font-light` + `style={{ fontFamily: "serif" }}` |
| Section heading (h2) | `text-lg font-light` + `style={{ fontFamily: "serif" }}` |
| Body text | `text-sm font-light text-foreground` |
| Caption / label | `text-xs text-muted-foreground` |
| Micro text (SKU, variant) | `text-[11px] text-muted-foreground` |
| Price (unit) | `text-sm font-medium text-foreground` |
| Price (total/subtotal) | `text-base font-semibold text-foreground` or `text-lg font-semibold` |

---

## 3. Mandatory Design Constraints

### DO

| Rule | Example |
|---|---|
| Use Tailwind theme classes for ALL colors | `bg-background`, `text-foreground`, `border-border` |
| Use `rounded-none` on ALL buttons, inputs, cards | `<Button className="rounded-none">` |
| Use `font-light` for body text | `className="text-sm font-light"` |
| Minimum 44×44px touch targets for interactive elements | `className="w-11 h-11"` for quantity buttons |
| Use `<Separator />` from shadcn/ui for dividers | `import { Separator } from "@/components/ui/separator"` |
| Use `<Sheet>` from shadcn/ui for the slide-out panel | `import { Sheet, SheetContent } from "@/components/ui/sheet"` |
| Use `env(safe-area-inset-bottom)` for bottom padding on mobile | `pb-[max(1rem,env(safe-area-inset-bottom))]` |
| Import icons directly from path | `import X from "lucide-react/dist/esm/icons/x"` |
| Use `<Link to="...">` from React Router | `import { Link } from "react-router-dom"` |

### DO NOT

| Anti-pattern | Why it's wrong |
|---|---|
| `style={{ color: "#9CBCC9" }}` | Hardcoded color — breaks dark mode |
| `style={{ backgroundColor: "#9CBCC9" }}` | Hardcoded color — breaks dark mode |
| `bg-[#FAFAFA]` | Hardcoded color — use `bg-background` instead |
| `rounded-md`, `rounded-lg`, `rounded-2xl` | Breaks minimalist design language — always `rounded-none` |
| `w-7 h-7` for buttons | Too small for touch — use `w-11 h-11` (44px) minimum |
| `overflow-hidden` on flex parent of footer | **This causes the "Continue Shopping" button to be cut off** |
| `import { Check, X, Menu } from 'lucide-react'` | Barrel import loads 1,500+ modules — import each icon directly |
| `font-bold` | Too heavy for luxury aesthetic — use `font-semibold` max |
| Box shadows, gradients, accent colors | Breaks monochrome minimalist design |
| `<a href="...">` for internal navigation | Use `<Link to="...">` from react-router-dom |

---

## 4. Component 1: ShoppingBag (Slide-out Cart Panel)

### 4.1 Architecture

Rebuild the slide-out cart panel using shadcn/ui `<Sheet>` component instead of manual overlay. Sheet provides: focus trapping, backdrop click-to-close, Escape key close, body scroll lock, accessible animations.

```
<Sheet open={isOpen} onOpenChange={onClose}>
  <SheetContent side="right" className="w-full sm:w-[420px] p-0 flex flex-col">
    ...
  </SheetContent>
</Sheet>
```

### 4.2 Layout Hierarchy (CRITICAL — fixes footer clipping bug)

```
SheetContent (flex flex-col h-full)
│
├── Header (shrink-0)
│   ├── px-6 py-4 border-b border-border
│   ├── "Giỏ Hàng" title (text-lg font-light text-foreground)
│   ├── Item count badge (text-sm text-muted-foreground)
│   └── Close button (already handled by Sheet's X button)
│
├── [Mobile only] Favorites toggle (shrink-0, md:hidden)
│   └── px-6 py-3 border-b border-border
│
├── Scrollable content (flex-1 overflow-y-auto min-h-0)
│   │   ⚠️ DO NOT wrap this in a div with overflow-hidden
│   │
│   └── Item list (divide-y divide-border)
│       └── CartItemRow × N
│
└── Footer (shrink-0 border-t border-border bg-background)
    ├── px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]
    ├── Subtotal row (flex justify-between)
    │   ├── "Tạm tính" (text-sm font-light text-foreground)
    │   └── Amount (text-base font-semibold text-foreground)
    ├── Shipping note (text-xs text-muted-foreground, mt-2)
    ├── Checkout button (mt-3, w-full h-12 rounded-none, default Button variant)
    │   └── <Link to="/thanh-toan">Tiến hành thanh toán</Link>
    └── Continue Shopping button (mt-2, w-full h-11 rounded-none, variant="outline")
        └── <Link to="/danh-muc/cua-hang">Tiếp tục mua sắm</Link>
```

**Key layout rules that fix the clipping bug:**
1. The scrollable area uses `flex-1 overflow-y-auto min-h-0` — the `min-h-0` allows flex children to shrink below their content height
2. **No `overflow-hidden`** on any ancestor of the footer
3. Footer uses `shrink-0` to never compress
4. Footer uses `pb-[max(1rem,env(safe-area-inset-bottom))]` for safe area on notched devices (iPhone X+)

### 4.3 Cart Item Row

```
Row (px-6 py-4, flex gap-4)
│
├── Image link (w-[88px] h-[88px] shrink-0 bg-muted overflow-hidden)
│   └── <Link to={`/san-pham/${item.slug}`}>
│       <img className="w-full h-full object-cover hover:opacity-80 transition-opacity" />
│   </Link>
│
└── Info block (flex-1 min-w-0)
    ├── Top section
    │   ├── Category (text-xs text-muted-foreground)
    │   ├── Name link (text-sm font-medium text-foreground line-clamp-2)
    │   ├── SKU (text-[11px] text-muted-foreground mt-0.5) — conditional
    │   └── Variant attributes (text-[11px] text-muted-foreground mt-0.5) — conditional
    │       Format: "Chất liệu: Vàng 18K · Size: 16"
    │
    └── Bottom row (flex items-center justify-between mt-3)
        ├── Quantity stepper (inline-flex items-center border border-border)
        │   ├── Minus button (w-11 h-11, flex items-center justify-center)
        │   │   └── <Minus size={14} />
        │   ├── Quantity display (w-12 h-11, text-center text-sm font-medium, border-x border-border)
        │   └── Plus button (w-11 h-11, disabled when qty >= maxStock)
        │       └── <Plus size={14} />
        │
        ├── Remove button (p-2 text-muted-foreground hover:text-destructive transition-colors)
        │   └── <Trash2 size={16} />
        │
        └── Line total (text-sm font-semibold text-foreground)
            └── formatVND(unitPrice * quantity)
```

### 4.4 Empty State

```
Empty container (flex-1 flex flex-col items-center justify-center px-6 gap-4)
│
├── Icon: <ShoppingBag size={48} className="text-muted-foreground/40" />
├── Message container (text-center)
│   ├── "Giỏ hàng trống" (text-sm text-foreground font-light)
│   └── "Tiếp tục mua sắm để thêm sản phẩm vào giỏ." (text-xs text-muted-foreground mt-1)
└── <Button variant="outline" className="rounded-none mt-2" asChild>
        <Link to="/danh-muc/cua-hang">Tiếp tục mua sắm</Link>
    </Button>
```

### 4.5 Interactions & Animations

- **Panel open/close**: Use Sheet's built-in slide animation (already smooth)
- **Item removal**: Optional — fade out + height collapse before removing from DOM
- **Quantity change**: Optimistic update via Zustand (instant, no loading state needed)
- **Stock warning**: When `item.quantity >= item.maxStock - 2`, show "Chỉ còn {maxStock} sản phẩm" in `text-destructive text-[11px]` below variant info

---

## 5. Component 2: Cart Page (Full Page — `/gio-hang`)

### 5.1 Page Layout

```
Page container (min-h-screen bg-background)
│
├── <Header />
│
├── <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
│   │
│   ├── Page heading row (flex items-baseline justify-between mb-8)
│   │   ├── h1 "Giỏ Hàng" (text-2xl font-light, fontFamily: "serif")
│   │   └── Item count (text-sm text-muted-foreground) — conditional
│   │
│   ├── [Empty state — shown when items.length === 0]
│   │   └── Same pattern as ShoppingBag empty state but larger (py-24)
│   │
│   └── [Cart content — shown when items.length > 0]
│       └── Grid (grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12)
│           ├── Items column (lg:col-span-2 space-y-4)
│           │   ├── CartItemCard × N
│           │   └── Continue Shopping button (mt-2, variant="outline", rounded-none)
│           │
│           └── Summary column (lg:col-span-1)
│               └── Order Summary (sticky top-24)
│
├── <Footer />
```

**Responsive behavior:**
- `< lg` (mobile/tablet): Single column — items on top, summary below (NOT sticky)
- `>= lg` (desktop): Two columns — items 2/3 left, summary 1/3 right (sticky)

### 5.2 Cart Item Card

```
Card (bg-card border border-border p-4 sm:p-5)
│
├── Flex container (flex gap-4)
│   │
│   ├── Image link (w-20 h-20 sm:w-24 sm:h-24 object-cover shrink-0)
│   │   └── <Link to={`/san-pham/${item.slug}`}>
│   │       <img className="w-full h-full object-cover" />
│   │   </Link>
│   │
│   ├── Center info (flex-1 min-w-0)
│   │   ├── Product name (text-sm font-medium text-foreground leading-snug line-clamp-2)
│   │   ├── SKU (text-xs text-muted-foreground mt-0.5)
│   │   ├── Category (text-xs text-muted-foreground mt-0.5)
│   │   ├── Variant attributes (text-xs text-muted-foreground mt-0.5)
│   │   │   Format: "Vàng 18K · Size 16"
│   │   └── Unit price (text-sm font-medium text-foreground mt-1)
│   │       ⚠️ DO NOT use style={{ color: "#9CBCC9" }} — use text-foreground
│   │
│   └── Right controls (flex flex-col items-end gap-2 shrink-0)
│       ├── Quantity stepper
│       │   ├── Buttons: w-11 h-11 (44px touch targets)
│       │   │   ⚠️ DO NOT use w-7 h-7 — too small for mobile
│       │   └── Display: w-12 text-center text-sm font-medium
│       ├── Line total (font-semibold text-sm text-foreground)
│       └── Remove link (text-xs text-muted-foreground underline hover:text-destructive)
```

### 5.3 Order Summary (Sticky Sidebar)

```
Sticky wrapper (sticky top-24)
│   ⚠️ Use top-24 (96px) to clear sticky header — NOT top-6 which gets covered
│
└── Summary card (bg-card border border-border p-6)
    │
    ├── Heading: "Tóm tắt đơn hàng" (text-lg font-light, fontFamily: "serif", mb-4)
    │
    ├── Line items (space-y-2 text-sm)
    │   ├── Subtotal: label (text-muted-foreground) + amount (text-foreground)
    │   ├── Shipping: label + amount or "Miễn phí" (text-green-600 dark:text-green-400)
    │   └── Discount: label + "−{amount}" (text-green-600 dark:text-green-400) — conditional
    │
    ├── <Separator className="my-4" />
    │
    ├── Voucher section
    │   ├── [Applied state]: code display + remove link
    │   └── [Input state]:
    │       └── Flex row (flex gap-2)
    │           ├── <Input placeholder="Nhập mã giảm giá" className="rounded-none flex-1 h-10" />
    │           └── <Button variant="outline" className="rounded-none h-10 px-4">Áp dụng</Button>
    │
    ├── <Separator className="my-4" />
    │
    ├── Total row (flex justify-between font-semibold)
    │   ├── "Tổng cộng"
    │   └── Amount (text-lg)
    │
    ├── Checkout button (mt-4)
    │   └── <Button size="lg" className="w-full rounded-none h-12">
    │       ⚠️ Use default Button variant (bg-primary text-primary-foreground)
    │       ⚠️ DO NOT use style={{ backgroundColor: "#9CBCC9" }}
    │
    └── Free shipping note (text-xs text-muted-foreground text-center mt-3)
        └── "Miễn phí vận chuyển cho đơn hàng từ 2.000.000₫"
```

### 5.4 Mobile Enhancement: Fixed Bottom Bar

On mobile (`lg:hidden`), add a fixed bottom bar for quick checkout access:

```
Fixed bar (fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border)
│   └── px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]
│       └── Flex row (flex items-center justify-between gap-4)
│           ├── Total: "Tổng: {formatVND(total)}" (font-semibold)
│           └── Checkout button (rounded-none h-11 px-6)
```

When this bar is present, add `pb-20` to the main content to prevent overlap.

---

## 6. TypeScript Interfaces

Loveable MUST use these exact interfaces for type safety:

```typescript
interface CartItem {
  productId: string;
  variantId?: string | null;
  name: string;
  slug: string;
  sku?: string | null;
  price: number;
  discountPrice?: number | null;
  image: string;
  category: string;
  quantity: number;
  maxStock: number;
  variantAttributes?: Record<string, string> | null;
}

// Props for the ShoppingBag slide-out panel
interface ShoppingBagProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  totalItems: number;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  onViewFavorites?: () => void;
}

// Voucher types for the Cart Page
type VoucherType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';

interface Voucher {
  id: string;
  code: string;
  type: VoucherType;
  value: number;
  minOrderValue?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
}
```

### Route Paths

| Route | Page |
|---|---|
| `/gio-hang` | Cart Page |
| `/thanh-toan` | Checkout |
| `/san-pham/:slug` | Product detail |
| `/danh-muc/cua-hang` | Shop catalog (continue shopping destination) |

---

## 7. UX Enhancements

Include these improvements in the redesign:

### 7.1 Stock Warning
When `item.quantity >= item.maxStock - 2`, display below variant info:
```
<p className="text-[11px] text-destructive mt-0.5">
  Chỉ còn {item.maxStock} sản phẩm
</p>
```

### 7.2 Smooth Item Removal
When removing an item, animate it out before updating state:
- Apply `animate-out fade-out-0 slide-out-to-right-full` (from tailwindcss-animate)
- After animation completes (~200ms), call `removeItem()`

### 7.3 Loading Skeleton
When the Cart Page first loads, show skeleton placeholders:
- Item card skeletons: `bg-muted animate-pulse` blocks matching card layout
- Summary skeleton: similar pulse blocks

### 7.4 Accessibility
- All icon-only buttons MUST have `aria-label` (e.g., `aria-label="Giảm số lượng"`, `aria-label="Xóa sản phẩm"`)
- Quantity display: add `aria-live="polite"` so screen readers announce changes
- Sheet panel: focus should move to the panel when opened (Sheet handles this automatically)
- Ensure color contrast ratio meets WCAG AA (4.5:1 for text, 3:1 for large text)

### 7.5 Empty Cart Refinement
- Add a subtle illustration or larger icon (64px instead of 48px on Cart Page)
- Add secondary text: "Khám phá bộ sưu tập mới nhất của chúng tôi"
- The CTA button should be prominent enough to guide the user back to shopping

---

## 8. Verification Checklist

After generating the components, verify:

| # | Check | Expected Result |
|---|---|---|
| 1 | Open ShoppingBag on iPhone SE (375×667) with 5 items | Footer with BOTH buttons fully visible, scrollable item list above |
| 2 | Open ShoppingBag on iPhone SE (320×568) | Same — no button clipped |
| 3 | Toggle dark mode on Cart Page | ALL text and backgrounds change — zero hardcoded hex colors visible |
| 4 | Inspect all `<button>` and clickable elements | Minimum 44×44px touch target |
| 5 | Search generated code for `#9CBCC9`, `#FAFAFA`, `#172D34`, `#e2e2e2` | Zero results — no hardcoded colors |
| 6 | Search generated code for `overflow-hidden` | Not present on any ancestor of the ShoppingBag footer |
| 7 | Search generated code for `rounded-md`, `rounded-lg`, `rounded-xl` | Zero results — all should be `rounded-none` |
| 8 | Cart Page on desktop (1440px) — scroll down with many items | Order summary stays sticky, visible below header |
| 9 | Cart Page on mobile (375px) | Single column layout, fixed bottom checkout bar visible |
| 10 | All icon imports | Direct path imports (`lucide-react/dist/esm/icons/...`), not barrel imports |

---

## Tóm tắt yêu cầu cho Loveable

Hãy tạo 2 React component bằng TypeScript + Tailwind CSS:

1. **`ShoppingBag.tsx`** — Panel giỏ hàng slide từ bên phải, sử dụng `<Sheet>` của shadcn/ui. Phải fix lỗi nút "Tiếp tục mua sắm" bị cắt bằng cách: dùng `flex-1 overflow-y-auto min-h-0` cho phần scroll, `shrink-0` cho footer, và KHÔNG dùng `overflow-hidden` ở bất kỳ div cha nào của footer. Thêm `safe-area-inset-bottom` cho iPhone có notch.

2. **`Cart.tsx`** — Trang giỏ hàng đầy đủ với layout 2 cột (responsive → 1 cột trên mobile). Tất cả màu sắc phải dùng Tailwind theme class (bg-background, text-foreground, etc.) — KHÔNG dùng màu hardcoded. Nút tăng/giảm số lượng phải đạt 44×44px. Order summary sticky ở `top-24` để không bị header che.

Cả hai component phải tuân thủ design system monochrome luxury: `rounded-none`, `font-light`, không shadow, không gradient, tương thích dark mode hoàn toàn.
