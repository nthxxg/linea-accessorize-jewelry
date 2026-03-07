# Missing UI Modules — Analysis & Loveable Prompts

**Project:** Linea Accessorize Jewelry — Women's Jewelry E-Commerce
**Last Updated:** 2026-03-05
**Purpose:** Track all UI modules not yet built; provide copy-pasteable Loveable prompts for each.

---

## Summary Table

| # | Module | Route | Priority | Status |
|---|---|---|---|---|
| 1 | Account Dashboard | `/account` | P1 | ❌ Missing |
| 2 | Edit Profile | `/account/profile` | P1 | ❌ Missing |
| 3 | Manage Addresses | `/account/addresses` | P1 | ❌ Missing |
| 4 | Change Password | `/account/change-password` | P1 | ❌ Missing |
| 5 | Order History | `/account/orders` | P1 | ❌ Missing |
| 6 | Order Detail & Tracking | `/account/orders/:orderId` | P1 | ❌ Missing |
| 7 | Search Results | `/search?q=` | P2 | ❌ Missing |
| 8 | Wishlist | `/wishlist` | P2 | ❌ Missing |
| 9 | Write Review | modal on `/product/:id` | P2 | ❌ Missing |
| 10 | Notification Center | `/notifications` | P2 | ❌ Missing |
| 11 | Admin Layout | `/admin` wrapper | P3 | ❌ Missing |
| 12 | Admin Dashboard | `/admin` | P3 | ❌ Missing |
| 13 | Admin Products | `/admin/products` | P3 | ❌ Missing |
| 14 | Admin Orders | `/admin/orders` | P3 | ❌ Missing |
| 15 | Admin Categories | `/admin/categories` | P3 | ❌ Missing |
| 16 | Admin Brands | `/admin/brands` | P3 | ❌ Missing |
| 17 | Admin Customers | `/admin/customers` | P3 | ❌ Missing |
| 18 | Admin Inventory | `/admin/inventory` | P4 | ❌ Missing |
| 19 | Admin Vouchers | `/admin/vouchers` | P4 | ❌ Missing |
| 20 | Admin Reports | `/admin/reports` | P4 | ❌ Missing |
| 21 | Admin Suppliers | `/admin/suppliers` | P4 | ❌ Missing |
| 22 | Admin Staff | `/admin/staff` | P4 | ❌ Missing |
| 23 | Admin System Settings | `/admin/settings` | P4 | ❌ Missing |
| 24 | Admin Content Management | `/admin/content` | P4 | ❌ Missing |

---

## PRIORITY 1 — Customer Account

These modules are required for returning customers to manage their account. Without them, users cannot view orders, update their profile, or track deliveries.

---

### Module 1 — Account Dashboard (`/account`)

**What it does:** Central hub for a logged-in customer. Shows a greeting with avatar, quick stats (total orders, wishlist count, unread notifications), and a sidebar navigation linking to all account sub-pages.

**Key components:**
- `Card` — stats widgets (orders, wishlist, loyalty points)
- `Avatar` — customer photo with fallback initials
- `Separator`, `Badge` — sidebar nav active states
- Custom `AccountSidebar` — persistent left nav for all `/account/*` pages

**UI flow:**
1. Customer lands on `/account` after login
2. Sees their name, avatar, and 3 quick-stat cards
3. Sidebar links to Profile, Addresses, Orders, Change Password
4. Recent orders section shows last 3 orders with status badges

**Loveable prompt:**

```
Build an Account Dashboard page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: Two-column layout — fixed left sidebar (240px) + main content area.
The sidebar is shared across all /account/* pages (build it as a reusable component).

Sidebar links (with icons):
- Dashboard (home icon) — active state: gold left border + gold text
- My Profile (user icon)
- My Addresses (map-pin icon)
- My Orders (package icon)
- Change Password (lock icon)
- Sign Out (log-out icon, red hover)

Main content sections:
1. Welcome header — "Welcome back, [Name]" in serif, with Avatar (48px, fallback initials ring in gold)
2. Stats row — 3 Cards side by side: "Total Orders" (count + "orders placed"), "Wishlist" (count + "saved items"), "Member Since" (date)
3. "Recent Orders" section — last 3 orders in a compact list: order number, date, status Badge (color-coded), total price, "View Details" link

Components needed:
- Card, CardContent, CardHeader (ShadcnUI)
- Avatar, AvatarImage, AvatarFallback (ShadcnUI)
- Badge (ShadcnUI) — variant colors: default=pending(yellow), destructive=cancelled(red), outline=delivered(green)
- Separator (ShadcnUI)

Behavior:
- Sidebar highlights current route with gold accent
- Stats cards have subtle hover shadow lift
- Recent orders list shows skeleton loaders while "loading"
- Empty state for recent orders: centered illustration placeholder + "You have no orders yet" + "Shop Now" button

Data shape (mock):
interface AccountUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  memberSince: string; // ISO date
  totalOrders: number;
  wishlistCount: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  date: string;
  status: 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';
  total: number;
  itemCount: number;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 2 — Edit Profile (`/account/profile`)

**What it does:** Allows customers to update their display name, phone number, and profile avatar. Uses a controlled form with validation feedback.

**Key components:**
- `Form`, `FormField`, `FormItem`, `FormLabel`, `FormMessage` — React Hook Form integration
- `Input` — full name, phone fields
- `Avatar` + file input overlay — avatar upload preview
- `Button` — save / cancel

**UI flow:**
1. Form pre-fills with current user data
2. Avatar section shows current photo with a camera icon overlay for upload
3. Clicking camera icon opens file picker; preview updates immediately
4. Submit shows loading state on button, then success toast

**Loveable prompt:**

```
Build an Edit Profile page for a women's jewelry e-commerce app. This page lives inside
an /account layout with a shared sidebar (build a placeholder sidebar).

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury. Background #FAFAFA, gold accents #C9A96E,
dark text #1A1A1A. Serif headings.

Layout: Account layout (sidebar left, content right). Content area has a single
centered form card (max-width 480px).

Form fields:
- Avatar upload: large circular Avatar (80px) with a camera icon button overlay (gold). Clicking opens file input; shows image preview immediately.
- Full Name: text input, required, min 2 chars
- Email: read-only input with lock icon, subtle disabled style
- Phone Number: text input, optional, Vietnamese format hint (+84...)
- Save Changes button (full width, gold bg, white text)
- Cancel link below button

Behavior:
- File input accepts image/*, shows local preview via URL.createObjectURL
- Form validates on submit; shows inline error messages under each field
- Save button shows spinner while "saving" (simulate 1.5s delay)
- On success: show a ShadcnUI Toast "Profile updated successfully" (green)
- On error: show Toast "Something went wrong. Please try again." (red)

Data shape (mock):
interface ProfileFormData {
  fullName: string;
  email: string;    // read-only
  phone?: string;
  avatarUrl?: string;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 3 — Manage Addresses (`/account/addresses`)

**What it does:** Customers can view, add, edit, and delete their shipping addresses. One address can be marked as default.

**Key components:**
- `Card` — each address displayed as a card
- `Dialog` — add/edit address form
- `Badge` — "Default" label
- `Button` — add, edit, delete, set default
- `Form`, `Input`, `Select` — inside dialog

**UI flow:**
1. Page shows a grid of address cards
2. Each card has: recipient name, phone, full address, "Default" badge if applicable
3. Three action buttons per card: Edit (opens dialog), Delete (confirm inline), Set as Default
4. "Add New Address" button top-right opens same dialog (empty form)

**Loveable prompt:**

```
Build a Manage Addresses page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Light background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Layout: Account layout (sidebar + content). Content area header: "My Addresses" + "Add New Address" button (gold, top-right).

Address card grid (2 columns on desktop, 1 on mobile):
Each Card shows:
- Recipient name (bold) + phone
- Full address (street, ward, district, city)
- "Default" Badge (gold bg, white text) if isDefault
- Footer: "Set as Default" link | "Edit" button (outline) | "Delete" button (destructive ghost)

Delete behavior: inline confirmation — clicking Delete changes the button to "Confirm?" for 3s before executing.

Add/Edit Dialog:
- Title: "Add New Address" or "Edit Address"
- Fields: Full Name (text), Phone (text), Street Address (text), Ward (text), District (text), City (Select: pre-fill with 5 Vietnamese cities), Province (text optional), Is Default (Checkbox)
- Footer: Cancel + Save buttons

Empty state: centered illustration placeholder + "No addresses saved yet" + "Add Your First Address" button.

Data shape (mock):
interface Address {
  id: string;
  recipientName: string;
  phone: string;
  street: string;
  ward: string;
  district: string;
  city: string;
  isDefault: boolean;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 4 — Change Password (`/account/change-password`)

**What it does:** Simple, secure form for customers to update their password. Requires current password verification.

**Key components:**
- `Form`, `FormField`, `Input` with `type="password"` + show/hide toggle
- `Button` — submit with loading state
- `Alert` — error feedback
- Password strength indicator (optional visual bar)

**UI flow:**
1. Three fields: Current Password, New Password, Confirm New Password
2. Eye icon toggles visibility per field
3. New password shows strength bar (weak/medium/strong)
4. Submit validates: new !== current, confirm matches new
5. Success resets form and shows toast

**Loveable prompt:**

```
Build a Change Password page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Layout: Account layout (sidebar + content). Content: centered card (max-width 420px).

Form fields (all type="password" with eye-toggle icon button inside input):
1. Current Password — required
2. New Password — required, min 8 chars
3. Confirm New Password — required, must match field 2

Password strength bar (below New Password field):
- < 8 chars: no bar
- 8 chars, only one char type: red bar 33% width, label "Weak"
- Mix of 2 types: yellow bar 66%, label "Medium"
- Mix of letters + numbers + symbols: green bar 100%, label "Strong"

Validation rules:
- New password must differ from current password
- Confirm must match new password
- Show inline FormMessage errors per field

Submit button: full width, gold bg. Shows spinner during "saving" (1.5s simulated delay).
Success: Toast "Password changed successfully". Form resets.
Error: Alert component above form with destructive variant.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 5 — Order History (`/account/orders`)

**What it does:** Paginated, filterable list of all past orders. Customers can search by order number and filter by status. Each row links to order detail.

**Key components:**
- `Table` (or list of Cards on mobile)
- `Badge` — status color-coding
- `Input` + search icon — order number search
- `Tabs` or `Select` — filter by status
- `Pagination` — navigate pages

**UI flow:**
1. Default: all orders, most recent first
2. Status tabs across top: All | Pending | Confirmed | Shipping | Delivered | Cancelled
3. Search input filters by order number in real-time (client-side on mock data)
4. Each row: order #, date, items summary (thumbnail + count), total, status badge, "View" button
5. Empty state per filter

**Loveable prompt:**

```
Build an Order History page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, , lucide react icon.
Design: Background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Layout: Account layout (sidebar + content). Full-width content area.

Header row: "My Orders" heading (serif) + search Input (right-aligned, placeholder "Search by order number...", with Search icon).

Status filter Tabs below header:
All | Pending | Confirmed | Shipping | Delivered | Cancelled | Returned
Active tab: gold underline + gold text.

Order list (responsive):
Desktop: Table with columns — Order #, Date, Items, Total, Status, Action
Mobile: Stack of Cards, each showing same info in vertical layout

Table/Card content per order:
- Order number (monospace, bold): #ORD-2024-001
- Date: "Jan 15, 2025"
- Items: small thumbnail of first product image + "+ X more" if multiple
- Total: formatted currency (₫ or $)
- Status Badge:
  - pending: yellow/amber
  - confirmed: blue
  - shipping: purple
  - delivered: green
  - cancelled: red
  - returned: gray
- Action: "View Details" Button (outline, small)

Pagination: Previous/Next + page numbers. Show 8 orders per page.

Empty state (when no orders match filter): centered placeholder icon + "No orders found" + hint text.

Data shape (mock):
interface Order {
  id: string;
  orderNumber: string;
  date: string;
  status: 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled' | 'returned';
  total: number;
  currency: 'VND';
  items: { productName: string; imageUrl: string; quantity: number }[];
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/account/OrderHistory.tsx`
   - Follows the existing pattern from `AccountDashboard.tsx`, `ManageAddresses.tsx` — a default-exported component that renders inside `AccountLayout`'s `<Outlet />`

2. **Register the route** — add `<Route path="orders" element={<OrderHistory />} />` inside the `/account` route group in `src/App.tsx`
   - Import at top of `App.tsx` alongside other account page imports (lines 27–31), add route inside account group (lines 74–81)

3. **Use existing Order types** — import `Order`, `OrderStatus`, `OrderItem` from `@/types/api.types.ts`
   - The API types already define the full `Order` interface (lines 179–198), `OrderItem` (lines 169–177), and `OrderStatus` enum (lines 18–26) with values like `PENDING`, `CONFIRMED`, `PACKAGING`, `SHIPPING`, `DELIVERED`, `CANCELLED`, `RETURN_REQUESTED`, `RETURNED` — no new types needed

4. **Use existing `orderService.getMyOrders()`** — from `src/services/orderService.ts` (lines 37–46)
   - Accepts `{ page, limit, status }` params, returns `Promise<PaginatedResponse<Order>>` with `data[]` and `pagination` object (`page`, `limit`, `total`, `totalPages`). When ready to connect to the backend, replace mock data with this service call

5. **Reuse UI patterns from AccountDashboard** — `StatusBadge`, skeleton loading, empty state, gold accent styling
   - `AccountDashboard.tsx` already defines a `StatusBadge` component (lines 95–124) with color mappings. Extract or duplicate this pattern
   - `OrderSkeleton` loading component (lines 127–141) provides the skeleton animation pattern
   - Empty state pattern (lines 258–281) uses gold icon circle + serif message + CTA button

6. **Mock data first, API later** — start with hardcoded `MOCK_ORDERS` array matching the `Order` interface, with a `setTimeout` loading simulation (same pattern as `AccountDashboard.tsx` lines 32–68 for mock data, lines 149–155 for setTimeout)

7. **Sidebar already links to `/account/orders`** — `AccountSidebar.tsx` line 19 already has `{ label: "My Orders", href: "/account/orders", icon: Package }` — no sidebar changes needed

#### How to Generate Frontend Code

- **Option A: Loveable** — Copy the Loveable prompt above into Loveable. After generation, manually adjust imports to use `@/` alias, replace the local `Order` interface with imports from `@/types/api.types`, and wire up `orderService.getMyOrders()` when backend is ready.

- **Option B: Manual implementation** — Create `src/pages/account/OrderHistory.tsx` following the pattern of `AccountDashboard.tsx`:
  1. Import shadcn/ui components: `Card`, `Badge`, `Button`, `Input`, `Tabs`/`TabsList`/`TabsTrigger`, `Skeleton`, `Separator`
  2. Import Lucide icons directly (per `CLAUDE.md` barrel-import rule):
     ```tsx
     import Search from 'lucide-react/dist/esm/icons/search'
     import Package from 'lucide-react/dist/esm/icons/package'
     import ChevronLeft from 'lucide-react/dist/esm/icons/chevron-left'
     import ChevronRight from 'lucide-react/dist/esm/icons/chevron-right'
     ```
  3. Define `StatusBadge` with color map for all `OrderStatus` values (`PENDING` → amber, `CONFIRMED` → blue, `PACKAGING` → indigo, `SHIPPING` → purple, `DELIVERED` → green, `CANCELLED` → red, `RETURN_REQUESTED` → orange, `RETURNED` → gray)
  4. Use `useState` for `activeTab`, `searchQuery`, `currentPage`, `loading`
  5. Filter mock orders by status tab and search query (client-side)
  6. Render responsive layout: `Table` on `md:` screens, stacked `Card` list on mobile
  7. Add pagination with Previous/Next buttons using `currentPage` state

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/account/AccountDashboard.tsx` | Pattern reference: StatusBadge (lines 95–124), OrderSkeleton (lines 127–141), empty state (lines 258–281), mock data (lines 32–68) |
| `src/types/api.types.ts` | `OrderStatus` (lines 18–26), `OrderItem` (lines 169–177), `Order` (lines 179–198) — use directly |
| `src/services/orderService.ts` | `getMyOrders({ page, limit, status })` (lines 37–46) — API call when backend ready |
| `src/components/account/AccountSidebar.tsx` | Already has "My Orders" nav item (line 19) |
| `src/App.tsx` | Account imports (lines 27–31), account route group (lines 74–81) — add `orders` route here |
| `src/pages/account/AccountLayout.tsx` | Wrapper with `AccountSidebar` + `<Outlet />` — no changes needed |

---

### Module 6 — Order Detail & Tracking (`/account/orders/:orderId`)

**What it does:** Full detail view for one order: delivery timeline, item list with prices, cost breakdown, and action buttons (cancel if pending, request return if delivered).

**Key components:**
- Custom `OrderTimeline` — horizontal/vertical step indicator
- `Table` or item list — ordered products
- `Card` — shipping address, payment method summary
- `Badge` — order status
- `Button` — Cancel Order / Request Return (conditional)
- `Separator`

**UI flow:**
1. Header: order number + status badge + date
2. Timeline: Placed → Confirmed → Shipped → Out for Delivery → Delivered (steps filled up to current status)
3. Items table: image, name, variant, qty, unit price, subtotal
4. Right sidebar (or below on mobile): Shipping address card, Payment method card, Cost breakdown (subtotal, shipping, discount, total)
5. Action button at bottom: "Cancel Order" (if pending/confirmed), "Request Return" (if delivered within 7 days)

**Loveable prompt:**

```
Build an Order Detail & Tracking page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..
Design: Background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Layout: Account layout (sidebar + content). Two-column content on desktop:
Left column (flex-1): timeline + items table.
Right column (320px): address card + payment card + price breakdown.
Mobile: single column, stacked.

Section 1 — Order Header:
- "Order #ORD-2024-001" in serif h2 + Status Badge inline
- Ordered on: Jan 15, 2025 | Estimated delivery: Jan 20, 2025

Section 2 — Delivery Timeline (horizontal on desktop, vertical on mobile):
Steps: Order Placed → Confirmed → Packed → Shipped → Delivered
Each step: circular icon (filled gold if completed, gray if not) + label + date/time below.
Current step pulses subtly (CSS animation).

Section 3 — Items Ordered:
Table with columns: Product (image + name + variant), Qty, Unit Price, Subtotal.
Product image: 48x48px rounded, object-cover.

Section 4 — Right panel cards:
- "Shipping Address" Card: recipient name, phone, full address
- "Payment Method" Card: icon + method name (e.g., "VNPay", "COD") + last 4 digits if card
- "Order Summary" Card: rows for Subtotal, Shipping fee, Voucher discount, Total (bold, larger)

Section 5 — Action buttons (bottom, conditionally rendered):
- status === 'pending' or 'confirmed': red "Cancel Order" Button (outline destructive)
  → click opens Alert Dialog "Are you sure you want to cancel?"
- status === 'delivered' (and within 7 days): "Request Return" Button (outline)
  → click opens simple Dialog with reason textarea + submit

Data shape (mock):
interface OrderDetail {
  id: string;
  orderNumber: string;
  status: 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';
  orderedAt: string;
  estimatedDelivery?: string;
  timeline: { step: string; completedAt?: string }[];
  items: {
    productId: string;
    productName: string;
    variant: string;
    imageUrl: string;
    quantity: number;
    unitPrice: number;
  }[];
  shippingAddress: { recipientName: string; phone: string; fullAddress: string };
  paymentMethod: 'COD' | 'VNPAY' | 'CARD';
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

## PRIORITY 2 — Customer Discovery & Engagement

---

### Module 7 — Search Results (`/search?q=`)

**What it does:** Displays products matching a search keyword. Includes a filter sidebar (category, price range, material, brand), sort dropdown, and keyword highlighting in product names.

**Key components:**
- `Input` + `Button` — top search bar (re-search)
- `Slider` — price range filter
- `Checkbox` — category/brand/material filters
- `Select` — sort: relevance, price asc/desc, newest
- Product grid cards (reuse existing `ProductCard`)
- `Pagination`

**Loveable prompt:**

```
Build a Search Results page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..
Design: Background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Layout: Two-column — fixed filter sidebar (240px left) + product grid (right). On mobile: filter panel collapses behind a "Filters" Sheet (drawer from left).

Top bar:
- Search Input pre-filled with query keyword (bold text, gold border on focus)
- Results count: '42 results for "gold ring"' in muted text
- Sort Select (right-aligned): Relevance | Price: Low to High | Price: High to Low | Newest

Filter sidebar sections (each collapsible with Accordion):
1. Category — Checkboxes: Rings, Necklaces, Bracelets, Earrings, Anklets
2. Price Range — Slider (0 – 5,000,000 ₫) with min/max labels
3. Material — Checkboxes: Gold, Silver, Rose Gold, Stainless Steel, Pearl
4. Brand — Checkboxes: list of 4 brands
5. "Clear All Filters" link at bottom

Product grid: 3 columns desktop, 2 tablet, 1 mobile.
Each ProductCard:
- Square image with subtle zoom on hover
- Brand name (small, muted)
- Product name — bold keyword highlighted in gold color (wrap the matching substring in a <mark> styled gold)
- Price (gold color)
- Quick-add-to-wishlist icon (heart, top-right of image)

Empty state: "No products found for '[query]'" + suggestions row ("Try: Rings, Necklaces...").

Loading state: skeleton cards (3 columns of 6 gray animated rectangles).

Pagination: 12 products per page.

Data shape (mock):
interface SearchResult {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  imageUrl: string;
  material: string;
}

interface SearchFilters {
  categories: string[];
  priceMin: number;
  priceMax: number;
  materials: string[];
  brands: string[];
  sort: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 8 — Wishlist (`/wishlist`)

**What it does:** Grid of products the customer has saved. Each item can be moved to cart or removed. Shows empty state when no items exist.

**Key components:**
- Product grid cards (similar to category page)
- `Button` — "Add to Cart", "Remove" (heart-filled icon)
- `Badge` — out of stock overlay
- Empty state illustration

**Loveable prompt:**

```
Build a Wishlist page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..
Design: Background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Layout: Full-width page (no sidebar). Header: "My Wishlist" (serif h1) + item count badge ("12 items").

Product grid: 4 columns desktop, 2 mobile.

Each wishlist card:
- Product image (square, object-cover, rounded-xl)
- "Out of Stock" overlay (semi-transparent dark overlay + badge) if stock === 0
- Filled heart icon button (gold, top-right of image) — click removes from wishlist with a subtle scale-out animation
- Product name (bold, 2-line truncate)
- Price
- "Add to Cart" Button — full width, gold bg, white text
  - Disabled + "Out of Stock" text if stock === 0
  - On click: shows brief "Added ✓" state for 2s then resets

Remove animation: card fades out + collapses width when removed (CSS transition).

Empty state (when wishlist is empty):
- Centered heart icon (outline, large, muted)
- "Your wishlist is empty"
- "Start adding items you love"
- "Browse Products" Button (gold)

Data shape (mock):
interface WishlistItem {
  id: string;
  productId: string;
  name: string;
  brand: string;
  price: number;
  imageUrl: string;
  stock: number;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 9 — Write Review (modal on `/product/:id`)

**What it does:** Modal dialog triggered after a verified purchase. Allows customers to rate (1–5 stars), write a review text, and optionally upload photos.

**Key components:**
- `Dialog` — wraps the whole review form
- Custom `StarRating` — interactive 5-star selector (click or hover)
- `Textarea` — review text
- Image upload grid (up to 5 photos, preview thumbnails)
- `Button` — submit with loading state

**Loveable prompt:**

```
Build a Write Review Dialog component for a women's jewelry e-commerce app.
This is a modal (Dialog) that opens when a customer clicks "Write a Review"
on a product page (after a verified purchase).

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..
Design: Background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Dialog layout:
- Header: "Write a Review" (serif h2) + product name in muted text below
- Small product thumbnail (48x48) + product name recap at top of form

Form sections:

1. Star Rating (required):
   - 5 large clickable stars (40px each)
   - Hover: stars fill gold up to hovered star
   - Selected: stars stay gold
   - Below stars: label changes dynamically — 1: "Poor", 2: "Fair", 3: "Good", 4: "Very Good", 5: "Excellent"

2. Review title: Input (optional), placeholder "Summarize your experience"

3. Review text: Textarea (required, min 20 chars), placeholder "Tell others what you think about this product...", 4 rows. Character count: "X / 500" bottom-right.

4. Photo upload (optional):
   - Grid of 5 dashed upload boxes (80x80px each)
   - First box: camera icon + "Add Photo" label
   - Clicking opens file input (image/*, max 5MB each)
   - Filled boxes show image preview + × remove button (top-right)

5. "Verified Purchase" badge display (read-only): green badge "Verified Purchase" shown automatically.

Footer: Cancel Button (ghost) + "Submit Review" Button (gold). Submit shows spinner.

Validation: star rating required, text min 20 chars. Show inline errors.

Success state: Dialog content changes to a centered ✓ icon + "Thank you for your review!" + "Your review is pending approval" in muted text. Auto-closes after 2s.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 10 — Notification Center (`/notifications`)

**What it does:** List of all notifications (order updates, promotions, system messages). Supports mark-as-read individually or all at once. Unread items have a highlighted background.

**Key components:**
- List of notification rows
- `Badge` — unread count (in header/nav)
- `Button` — "Mark All as Read"
- `Tabs` — All | Unread | Orders | Promotions
- Notification icon variants (order, promo, system)

**Loveable prompt:**

```
Build a Notification Center page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..
Design: Background #FAFAFA, gold accents #C9A96E, dark text #1A1A1A. Serif headings.

Layout: Centered page, max-width 680px.

Header row: "Notifications" (serif h1) + "Mark All as Read" Button (ghost, right-aligned, only enabled when unread > 0).

Filter Tabs below header:
All | Unread | Orders | Promotions | System

Notification list:
Each notification row:
- Left: circular icon (48px) — color coded by type:
  - order: gold background, package icon
  - promotion: pink background, tag icon
  - system: gray background, bell icon
- Center:
  - Title (bold if unread, normal if read)
  - Message (2-line truncate, muted text)
  - Time ago: "2 hours ago", "Yesterday", date
- Right:
  - Blue dot (8px, gold color) if unread
  - Click on row marks as read (dot disappears, background changes from light-gold-tinted to white)

Unread rows: subtle gold-tinted background (#FDF8F0).
Read rows: white background.
Hover: light gray background on all rows.

Dividers between rows (Separator).

Empty state (per tab): bell icon + "No notifications" + muted description.

Data shape (mock):
interface Notification {
  id: string;
  type: 'order' | 'promotion' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  linkTo?: string;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

## PRIORITY 3 — Admin Core Operations

---

### Module 11 — Admin Layout (`/admin` wrapper)

**What it does:** Shared shell for all admin pages. Collapsible sidebar navigation, top bar with search, notifications, and user menu. Responsive — collapses to a drawer on mobile.

**Key components:**
- `Sheet` — mobile sidebar drawer
- `Tooltip` — collapsed sidebar icon labels
- `DropdownMenu` — user menu (profile, logout)
- `Separator`, `ScrollArea` — sidebar body
- `Avatar` — admin user avatar in topbar

**Loveable prompt:**

```
Build an Admin Layout shell for a women's jewelry e-commerce app.
This is the wrapper layout for all /admin/* pages.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..
Design: Dark sidebar (#1A1A1A background, white icons/text), white content area.
Gold accent (#C9A96E) for active nav item highlight and hover states.

Layout:
- Fixed sidebar left: 240px (expanded) / 64px (collapsed)
- Top bar: full width, 64px tall, white background, subtle bottom border
- Content area: fills remaining space, scrollable, padding 24px

Sidebar:
- Logo/brand area at top: "Linea Admin" text (expanded) or "L" monogram (collapsed), gold color
- Collapse toggle button (chevron-left / chevron-right) at bottom of logo area
- Nav sections with SectionLabel (muted uppercase small):
  OVERVIEW: Dashboard
  CATALOG: Products, Categories, Brands
  COMMERCE: Orders, Customers, Vouchers
  OPERATIONS: Inventory, Suppliers, Staff
  ANALYTICS: Reports
  SETTINGS: System Settings, Content

Each nav item: icon (lucide) + label. Active: gold left border (4px) + gold text + light gold background.
Hover: subtle gray background.
Collapsed: show only icons (64px width), with Tooltip on hover showing label.

Top bar:
- Hamburger button (mobile only, left): opens Sheet sidebar
- Page title (dynamic, bold): "Dashboard", "Products", etc.
- Right side actions:
  - Search icon button
  - Bell icon button + Badge with unread count (red dot)
  - Avatar + DropdownMenu: "My Profile" / "View Store" / Separator / "Sign Out"

Mobile behavior: sidebar hidden, hamburger opens Sheet (full-height drawer from left).

Render a placeholder <main> area with slot for child page content.

Do NOT: add routing logic, authentication guards, or API calls.
```

---

### Module 12 — Admin Dashboard (`/admin`)

**What it does:** Overview with KPI cards, revenue trend chart, recent orders table, and low-stock product alerts.

**Key components:**
- KPI `Card` components (revenue, orders, customers, conversion)
- Line/Area chart (recharts or Chart.js)
- `Table` — recent orders
- `Badge` — status
- Alert list for low-stock items

**Loveable prompt:**

```
Build an Admin Dashboard page for a women's jewelry e-commerce app.
Use the Admin Layout shell (sidebar + topbar) as the wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, Recharts for charts.
Design: White content area, dark sidebar (#1A1A1A). Gold accents (#C9A96E).

Section 1 — KPI Cards row (4 cards):
1. "Total Revenue" — ₫142,500,000 — +12.5% vs last month (green up arrow)
2. "Total Orders" — 284 — +8.2% (green)
3. "New Customers" — 47 — -3.1% (red down arrow)
4. "Conversion Rate" — 3.4% — +0.8% (green)
Each Card: icon (top-right, muted), large number, label, trend badge.

Section 2 — Revenue Chart (full width):
Area chart using Recharts — last 30 days daily revenue.
Chart header: "Revenue Overview" + period Select (Last 7 days / 30 days / 90 days).
Gold fill color (#C9A96E at 30% opacity), gold stroke line.
Tooltip shows date + revenue on hover.

Section 3 — Two-column row:
Left (60%): "Recent Orders" Table
Columns: Order #, Customer, Date, Total, Status (Badge), Action (View link)
Show last 8 orders. "View All Orders" link below.

Right (40%): "Low Stock Alerts"
List of products with stock < 10:
- Product thumbnail (32x32) + name + current stock
- Stock shown as red Badge if < 5, yellow if 5-9
"View All Inventory" link below.

Data shape (mock):
interface DashboardStats {
  revenue: { total: number; trend: number };
  orders: { total: number; trend: number };
  customers: { total: number; trend: number };
  conversionRate: { value: number; trend: number };
}

interface ChartDataPoint { date: string; revenue: number }

interface RecentOrder {
  id: string; orderNumber: string; customerName: string;
  date: string; total: number;
  status: 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';
}

interface LowStockItem { id: string; name: string; imageUrl: string; stock: number }

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 13 — Admin Products (`/admin/products`)

**What it does:** Full product management: searchable/filterable data table with CRUD operations. Add/Edit product in a large dialog with image upload, variants, pricing, and category assignment.

**Key components:**
- `DataTable` (TanStack Table via shadcn) — sortable, paginated
- `Dialog` — add/edit form (multi-section)
- `Select` — category, brand filters
- `Input`, `Textarea`, `Switch` — form fields
- Image upload grid (main + gallery)

**Loveable prompt:**

```
Build an Admin Products management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Layout: Full-width content area. Top toolbar row + DataTable below.

Toolbar row:
- "Products" heading + count badge
- Search Input (placeholder "Search products...") — left side
- Right: Filter by Category Select + Filter by Status Select (All/Active/Inactive/Out of Stock) + "Add Product" Button (gold)

DataTable columns:
1. Checkbox (row select for bulk actions)
2. Image — 40x40px thumbnail
3. Name — bold, with SKU below in muted text
4. Category — Badge (outline)
5. Price — formatted ₫
6. Stock — number, red if < 5
7. Status — Badge: Active (green) | Inactive (gray) | Out of Stock (red)
8. Actions — DropdownMenu: Edit | Duplicate | Delete

Bulk action bar (appears when rows selected): "X selected" + "Delete Selected" Button (destructive).

Sorting: click column headers to sort asc/desc (show sort icon).
Pagination: 10 per page.

Add/Edit Product Dialog (large, max-width 720px, scrollable):
Tabs inside dialog: Basic Info | Variants & Pricing | Images | SEO

Basic Info tab:
- Product Name (Input), Description (Textarea), Category (Select), Brand (Select), Status (Switch: Active/Inactive)

Variants & Pricing tab:
- Base Price (Input with ₫), Sale Price (Input optional)
- Variants section: add rows dynamically — Size (Input) + Material (Input) + Additional Price (Input) + Stock (Input). "Add Variant" button.

Images tab:
- Main image upload (large drop zone, 200x200px preview)
- Gallery images (up to 8 smaller drop zones, 80x80 each with × remove)
- Drag-and-drop hint text

SEO tab:
- Meta Title (Input), Meta Description (Textarea), URL Slug (Input, auto-generated from name but editable)

Dialog footer: Cancel + Save (gold). Save shows spinner.
Delete: AlertDialog confirmation before deleting.

Data shape (mock):
interface Product {
  id: string; name: string; sku: string; category: string; brand: string;
  price: number; salePrice?: number; stock: number;
  status: 'active' | 'inactive' | 'out_of_stock';
  imageUrl: string; description: string;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 14 — Admin Orders (`/admin/orders`)

**What it does:** All customer orders with status filter tabs, search, and a detail drawer for each order. Staff can update order status from the drawer.

**Key components:**
- Status filter `Tabs`
- `DataTable` — orders list
- `Sheet` (drawer) — order detail, status update
- `Select` — change status
- `Badge` — status colors

**Loveable prompt:**

```
Build an Admin Orders management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Status filter Tabs (top):
All | Pending | Confirmed | Shipping | Delivered | Cancelled | Return Requested
Each tab shows count badge (e.g., "Pending (12)"). Active: gold underline.

Toolbar (below tabs): Search Input ("Search by order # or customer...") + Date Range Picker (from/to) + Export CSV Button (ghost, right).

DataTable columns:
1. Order # (monospace, bold link-styled text)
2. Customer name + email (stacked)
3. Order date
4. Items count + thumbnail of first item
5. Total (₫)
6. Payment method (Badge: COD / VNPay / Card)
7. Status (Badge, color-coded)
8. Actions: "View" Button (opens detail drawer)

Pagination: 15 per page.

Order Detail Sheet (right drawer, 480px width):
Header: "Order #ORD-2024-001" + current status Badge + close X.

Drawer sections:
1. Customer info: name, email, phone
2. Shipping address block
3. Items list: thumbnail + name + variant + qty + price per item
4. Price breakdown: subtotal, shipping, discount, total
5. Payment method
6. Status Update section:
   - Current status shown
   - "Update Status" Select dropdown (only valid next states: pending→confirmed, confirmed→shipping, etc.)
   - "Update" Button (gold, confirms action)
   - Status change log list (timestamp + previous status → new status)

Data shape (mock):
interface AdminOrder {
  id: string; orderNumber: string; customerName: string; customerEmail: string;
  phone: string; date: string;
  status: 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled' | 'return_requested';
  paymentMethod: 'COD' | 'VNPAY' | 'CARD';
  items: { name: string; variant: string; qty: number; price: number; imageUrl: string }[];
  shippingAddress: string; subtotal: number; shippingFee: number; discount: number; total: number;
  statusHistory: { status: string; updatedAt: string; updatedBy: string }[];
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 15 — Admin Categories (`/admin/categories`)

**What it does:** Manage product categories in a tree/list view. Support create, edit, delete, and icon/banner upload.

**Key components:**
- Tree list (collapsible parent/child rows) or flat table
- `Dialog` — add/edit form
- Image upload — icon and banner
- `Switch` — active/inactive

**Loveable prompt:**

```
Build an Admin Categories management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Layout: Full-width content. Toolbar: "Categories" heading + "Add Category" Button (gold, top-right).

Category list (flat table with indentation for subcategories):
Columns:
1. Drag handle icon (for reordering — visual only)
2. Icon — 32x32 thumbnail or placeholder
3. Name — bold. If subcategory, indented 24px with a └ indicator
4. Parent Category — muted text (or "–" if top-level)
5. Products count — badge
6. Status — Toggle Switch (Active/Inactive)
7. Actions — DropdownMenu: Edit | Add Subcategory | Delete

Rows: alternating subtle white/gray-50 backgrounds.
Delete: AlertDialog confirmation.

Add/Edit Category Dialog:
- Category Name (Input, required)
- Parent Category (Select — lists top-level categories + "None / Top Level" option)
- Description (Textarea, optional)
- Category Icon upload (square drop zone, 80x80 preview)
- Banner Image upload (wide drop zone, 160x60 preview)
- Status Switch (Active default)
- Display Order (number Input)
Footer: Cancel + Save.

Data shape (mock):
interface Category {
  id: string; name: string; parentId?: string; parentName?: string;
  iconUrl?: string; bannerUrl?: string; description?: string;
  productCount: number; isActive: boolean; displayOrder: number;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 16 — Admin Brands (`/admin/brands`)

**What it does:** Simple CRUD for jewelry brands. Table with logo upload in add/edit dialog.

**Loveable prompt:**

```
Build an Admin Brands management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Layout: Toolbar: "Brands" heading + Search Input + "Add Brand" Button (gold).

Brands Table columns:
1. Logo — 40x40 rounded thumbnail (or placeholder initials circle in gold)
2. Brand Name — bold
3. Country of Origin — muted text
4. Products — count badge
5. Status — Badge: Active (green) / Inactive (gray)
6. Actions — Edit | Delete (DropdownMenu)

Pagination: 10 per page.

Add/Edit Brand Dialog (max-width 480px):
- Brand Name (Input, required)
- Country of Origin (Input, optional)
- Website URL (Input, optional)
- Description (Textarea, optional)
- Logo upload (square drop zone, 80x80 preview, accepts image/*)
- Status Switch (Active/Inactive)
Footer: Cancel + Save.

Delete: AlertDialog "This will remove the brand from all associated products. Continue?"

Data shape (mock):
interface Brand {
  id: string; name: string; country?: string; websiteUrl?: string;
  logoUrl?: string; description?: string;
  productCount: number; isActive: boolean;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 17 — Admin Customers (`/admin/customers`)

**What it does:** Customer list with search, filter, and a detail modal. Admins can lock/unlock customer accounts.

**Key components:**
- `DataTable`
- `Dialog` — customer detail modal
- `Switch` / `Button` — lock/unlock
- `Avatar` — customer photo

**Loveable prompt:**

```
Build an Admin Customers management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Toolbar: "Customers" heading + Search Input ("Search by name or email...") + Filter by Status Select (All / Active / Locked) + Export Button.

DataTable columns:
1. Avatar (32x32) + Full Name (bold) + Email (muted, below name)
2. Phone
3. Registration Date
4. Total Orders — count
5. Total Spent — ₫ formatted
6. Status — Badge: Active (green) | Locked (red)
7. Actions — "View" Button (opens detail modal) + lock/unlock icon Button

Customer Detail Dialog (max-width 600px):
Header: Avatar (64px) + name + email + registration date + status Badge.

Tabs inside dialog:
- Overview: phone, address list, member since, last login
- Orders: compact table of last 5 orders (order#, date, total, status)
- Reviews: list of reviews left by this customer (product name, rating stars, snippet)

Footer:
- If status === 'active': "Lock Account" Button (destructive outline) with AlertDialog "This will prevent the customer from logging in."
- If status === 'locked': "Unlock Account" Button (outline)

Data shape (mock):
interface Customer {
  id: string; fullName: string; email: string; phone?: string;
  avatarUrl?: string; status: 'active' | 'locked';
  registeredAt: string; lastLoginAt?: string;
  totalOrders: number; totalSpent: number;
  addresses: { fullAddress: string; isDefault: boolean }[];
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

## PRIORITY 4 — Admin Advanced Operations

---

### Module 18 — Admin Inventory (`/admin/inventory`)

**What it does:** Stock overview dashboard, Goods Receipt Note (GRN) creation form, and import/export history. Includes low-stock alert list.

**Key components:**
- KPI cards — total SKUs, low stock, out of stock
- `DataTable` — products with current stock levels
- Multi-step form — GRN creation
- `Table` — GRN history

**Loveable prompt:**

```
Build an Admin Inventory management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Page Tabs: Stock Overview | Goods Receipt (GRN) | GRN History

Tab 1 — Stock Overview:
KPI cards row: Total SKUs (248) | Low Stock <10 (12, yellow) | Out of Stock (3, red) | Total Inventory Value (₫)
Stock DataTable: Product Name | SKU | Category | Current Stock | Min Stock Threshold | Status (In Stock/Low/Out) | Last Updated | Adjust button (opens inline +/- input)
Filter: by category, by status. Search by name/SKU.

Tab 2 — Create Goods Receipt (GRN):
Form sections:
- Supplier Select (dropdown of suppliers)
- Receipt Date (DatePicker)
- Reference # (Input, optional)
- Items table (dynamic rows):
  Each row: Product Select + Variant Select + Quantity (number Input) + Unit Cost (₫ Input) + Subtotal (auto-calc)
  "Add Item" button below table. Remove row button per row.
- Notes (Textarea)
- Total Cost (auto-calculated, bold)
- Submit "Create GRN" Button (gold)

Tab 3 — GRN History:
Table: GRN #, Date, Supplier, Items Count, Total Cost, Created By, Status (Draft/Confirmed)
View button opens detail Dialog showing full GRN.

Data shape (mock):
interface StockItem { id: string; name: string; sku: string; category: string; stock: number; minThreshold: number }
interface GRN { id: string; supplierId: string; date: string; items: { productId: string; qty: number; unitCost: number }[]; totalCost: number; notes?: string; status: 'draft' | 'confirmed' }

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 19 — Admin Vouchers (`/admin/vouchers`)

**What it does:** Voucher/coupon management. Table of all vouchers with CRUD. Create/edit dialog with type selection (percentage/fixed amount), conditions, validity dates, and usage limits.

**Loveable prompt:**

```
Build an Admin Vouchers management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Toolbar: "Vouchers" heading + Search Input + Filter by Type Select + Filter by Status Select + "Add Voucher" Button (gold).

Vouchers DataTable columns:
1. Code — monospace bold (e.g., "GOLD20OFF")
2. Type — Badge: Percentage | Fixed Amount | Free Shipping
3. Discount Value — "20%" or "₫50,000"
4. Min Order Value — ₫
5. Valid From – Valid To — date range
6. Usage — "45 / 100" (used / max limit)
7. Status — Active (green) | Inactive (gray) | Expired (red)
8. Actions — Edit | Delete | Copy Code

Add/Edit Voucher Dialog (max-width 560px):
Fields:
- Voucher Code (Input + "Generate" button that creates random uppercase code)
- Discount Type (RadioGroup or Select): Percentage / Fixed Amount / Free Shipping
  - If Percentage: Discount % Input (1-100) + Max Discount Cap (₫, optional)
  - If Fixed: Discount Amount (₫ Input)
  - If Free Shipping: no extra field
- Minimum Order Value (₫ Input)
- Valid From (DatePicker) + Valid To (DatePicker)
- Usage Limit (number Input, 0 = unlimited)
- Per User Limit (number Input)
- Applicable Categories (multi-select Combobox, optional — empty = all)
- Status Switch (Active/Inactive)
- Description/Note (Textarea, optional)
Footer: Cancel + Save.

Data shape (mock):
interface Voucher {
  id: string; code: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number; maxCap?: number; minOrderValue: number;
  validFrom: string; validTo: string;
  usageLimit: number; usedCount: number; perUserLimit: number;
  categoryIds?: string[]; isActive: boolean;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 20 — Admin Reports (`/admin/reports`)

**What it does:** Analytics hub with tabbed sections: Revenue, Products, Orders, Customers. Each tab has charts and a data export button.

**Key components:**
- `Tabs` — section navigation
- Multiple Recharts chart types (Line, Bar, Pie, Area)
- Date range filter
- Export `Button`
- Summary `Card` per tab

**Loveable prompt:**

```
Build an Admin Reports analytics page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, Recharts.

Global filter row (top): Date Range Picker (from/to) + Compare to previous period Checkbox + Export Report Button (ghost).

Page Tabs: Revenue | Products | Orders | Customers

Tab 1 — Revenue:
- KPIs: Total Revenue, Average Order Value, Revenue Growth %
- Area chart: daily revenue for selected period (gold fill)
- Bar chart: revenue by category (5 categories, different gold shades)
- Table: top 5 revenue days

Tab 2 — Products:
- KPIs: Total Products Sold, Units Sold, Average Rating
- Bar chart: top 10 best-selling products (horizontal bars)
- Pie chart: sales by category (gold color palette)
- Table: product performance (name, sold, revenue, avg rating, return rate)

Tab 3 — Orders:
- KPIs: Total Orders, Completion Rate %, Cancellation Rate %
- Line chart: orders per day
- Stacked bar: orders by status per week
- Table: orders by day with breakdown

Tab 4 — Customers:
- KPIs: New Customers, Returning Customers, Churn Rate
- Line chart: new customers acquired per day
- Bar chart: orders per customer segment (1 order / 2-5 / 5+ orders)
- Table: top 10 customers by spend

Design: Charts use gold (#C9A96E) as primary color with 70% opacity fill for areas. Secondary bars in lighter gold tones. Grid lines in #F0F0F0.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 21 — Admin Suppliers (`/admin/suppliers`)

**What it does:** Supplier directory with CRUD. Detail view includes contact info and transaction history tab (GRNs received from this supplier).

**Loveable prompt:**

```
Build an Admin Suppliers management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Toolbar: "Suppliers" heading + Search Input + "Add Supplier" Button (gold).

Suppliers DataTable columns:
1. Company Name (bold) + Contact Person (muted below)
2. Phone
3. Email
4. City/Country
5. Total Purchases — ₫ formatted
6. GRN Count — badge
7. Status — Active / Inactive Switch
8. Actions — View | Edit | Delete

Add/Edit Supplier Dialog (max-width 560px):
Fields:
- Company Name (Input, required)
- Contact Person Name (Input)
- Phone (Input)
- Email (Input)
- Address (Textarea)
- City (Input) + Country (Input)
- Tax ID (Input, optional)
- Notes (Textarea, optional)
- Status Switch
Footer: Cancel + Save.

Supplier Detail Dialog (opens on "View"):
Header: company name + status badge.
Tabs:
- Info: all supplier details in a 2-column grid
- Transaction History: Table of GRNs (GRN #, Date, Items, Total, Status)
Footer: "Edit Supplier" Button.

Delete: AlertDialog with warning "This supplier has X linked GRNs. Deleting will not remove the GRNs."

Data shape (mock):
interface Supplier {
  id: string; companyName: string; contactPerson?: string;
  phone?: string; email?: string; address?: string; city?: string; country?: string;
  taxId?: string; notes?: string; isActive: boolean;
  totalPurchases: number; grnCount: number;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 22 — Admin Staff (`/admin/staff`)

**What it does:** Staff account management. List of staff members, role assignment, add new staff, and deactivate. Shows roles: Admin, Staff.

**Loveable prompt:**

```
Build an Admin Staff management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Toolbar: "Staff Management" heading + Search Input + Filter by Role Select + "Add Staff" Button (gold).

Staff DataTable columns:
1. Avatar (32x32) + Full Name (bold) + Email (muted below)
2. Role — Badge: Admin (gold) | Staff (blue)
3. Department (optional text, e.g., "Warehouse", "Sales")
4. Last Active — relative time
5. Status — Active (green) | Inactive (gray)
6. Actions — Edit | Deactivate / Reactivate

Add/Edit Staff Dialog (max-width 480px):
Fields:
- Full Name (Input)
- Email (Input) — read-only on edit
- Password (Input, type=password) — only on add new. Shows strength indicator.
- Role (Select): Admin | Staff
- Department (Input, optional)
- Status Switch (Active/Inactive)
Footer: Cancel + Save.

Deactivate: AlertDialog "Deactivating this account will prevent [name] from logging in. Continue?"

Permissions note (below role select in dialog):
Small collapsible section showing what each role can do:
- Admin: full access to all modules
- Staff: orders, inventory, customers (read-only)

Data shape (mock):
interface StaffMember {
  id: string; fullName: string; email: string;
  role: 'admin' | 'staff'; department?: string;
  isActive: boolean; lastActiveAt?: string; avatarUrl?: string;
}

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 23 — Admin System Settings (`/admin/settings`)

**What it does:** Tabbed settings panel for store-wide configuration: General info, Payment methods, Shipping rules, Email templates, SEO defaults, and Policy pages.

**Loveable prompt:**

```
Build an Admin System Settings page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Layout: Vertical Tabs on left (200px) + settings form content on right.

Tabs:
1. General
2. Payment
3. Shipping
4. Email
5. SEO
6. Policy

Tab 1 — General:
Form fields: Store Name (Input), Store Description (Textarea), Store Logo (image upload, 120x40 preview), Favicon (upload, 32x32 preview), Store Email (Input), Support Phone (Input), Store Address (Textarea), Currency (Select: VND/USD), Timezone (Select). Save button.

Tab 2 — Payment:
Toggle Switches for: COD (Cash on Delivery) | VNPay | Stripe Card.
Each method has sub-settings revealed when enabled:
- COD: additional fee (₫ Input)
- VNPay: Merchant ID (Input) + Secret Key (Input, password type)
- Stripe: Publishable Key + Secret Key
Save button per section.

Tab 3 — Shipping:
Flat rate shipping: base fee (₫ Input) + free shipping threshold (₫ Input).
Shipping zones table (simple): Zone Name | Rate | Estimated Days.
"Add Zone" button opens inline row.

Tab 4 — Email:
Read-only list of email trigger events with their status and "Customize" button per row:
- Order Confirmation | Shipping Notification | Delivery Confirmed | Password Reset | Welcome Email
Clicking "Customize" opens a Dialog with subject line Input + rich text preview area (mock, not actual editor).

Tab 5 — SEO:
Default Meta Title (Input), Default Meta Description (Textarea), OG Image upload, Google Analytics ID (Input), Google Search Console verification code (Input). Save button.

Tab 6 — Policy:
Two Textarea fields (large, 12 rows each): Privacy Policy content + Terms of Service content. Markdown hint. Save button.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

### Module 24 — Admin Content Management (`/admin/content`)

**What it does:** Manage homepage banners/sliders and featured product picks. Admins can reorder banners, upload images, set links, and choose which products appear in featured sections.

**Loveable prompt:**

```
Build an Admin Content Management page for a women's jewelry e-commerce app.
Use the Admin Layout shell as wrapper.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon..

Page Tabs: Banners & Sliders | Featured Products | Announcements

Tab 1 — Banners & Sliders:
Header: "Homepage Banners" + "Add Banner" Button (gold).

Banner list (sortable — drag handle icon per row):
Each banner card (horizontal layout):
- Thumbnail (120x60, object-cover, rounded)
- Title + Subtitle (bold/muted)
- Link URL (muted, truncated)
- Display Order (editable number Input inline)
- Active Toggle Switch
- Actions: Edit | Delete

Add/Edit Banner Dialog:
Fields:
- Banner Title (Input)
- Subtitle (Input, optional)
- Desktop Image upload (drop zone, 16:5 aspect ratio hint, preview)
- Mobile Image upload (drop zone, 4:3 aspect ratio hint, preview)
- Link URL (Input, optional)
- Button Label (Input, e.g., "Shop Now")
- Display Order (number Input)
- Active Switch
- Start Date / End Date (DatePickers, optional — for time-limited banners)
Footer: Cancel + Save.

Tab 2 — Featured Products:
"Homepage Featured Section" section:
- Searchable Combobox to find and add products (shows name + thumbnail in dropdown)
- Selected products shown as a draggable grid (4 columns, 80x80 thumbnails with × remove)
- Max 8 products. Count shown: "6 / 8 products selected".
- Save button.

"New Arrivals Section": same pattern, max 12 products.
"Best Sellers Section": same pattern, max 12 products.

Tab 3 — Announcements:
Announcement bar settings (the top-of-site banner strip):
- Message text (Input, e.g., "Free shipping on orders over ₫500,000")
- Background Color picker (5 preset swatches: gold, black, green, red, blue)
- Text Color (2 options: white/black)
- Show/Hide Toggle Switch
- Save Changes Button

Data shape (mock):
interface Banner { id: string; title: string; subtitle?: string; desktopImageUrl: string; mobileImageUrl?: string; linkUrl?: string; buttonLabel?: string; displayOrder: number; isActive: boolean; startDate?: string; endDate?: string }
interface FeaturedSection { sectionId: string; productIds: string[] }

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

---

## Usage Notes

- All prompts are self-contained and copy-pasteable into [Loveable](https://lovable.dev)
- Start with **Priority 1** modules as they unblock returning customers
- Build **Module 11 (Admin Layout)** before any other admin module — all others depend on it
- For Recharts (used in Modules 12, 20): Loveable includes it by default; no extra install needed
- Each prompt specifies mock data only — wire up real API calls after the UI shell is approved
