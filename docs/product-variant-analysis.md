# Product Variant System — Analysis & Implementation Plan

## 1. Why Variants Are Needed

This section explains six concrete business problems the current codebase creates by treating every product as a single purchasable unit.

### 1.1 Fulfillment Ambiguity

A customer orders "Luna Ring, qty 1." The warehouse has 20 SKUs (5 sizes × 4 materials). **Which one ships?**

Currently `ProductInfo.tsx:14–26` defines `getSizesForCategory()` with hardcoded size arrays, and `ProductInfo.tsx:65–77` calls `addItem` passing `productId`, `name`, `slug`, `price`, `discountPrice`, `image`, `category`, `maxStock` — but **not** `selectedSize` or `selectedMaterial`. The customer's selection is discarded at the point of add-to-cart. Staff must contact the customer or guess.

### 1.2 Revenue Leakage

`Product.price` (`schema.prisma:234`) is a single decimal. A 14k gold ring costs significantly more to produce than a sterling silver one; a size 9 ring uses more material than a size 3. The business either:
- Sets price to gold (overcharges silver buyers → lost sales), or
- Sets price to silver (undercharges gold buyers → lost margin)

Per-variant pricing is the only way to reflect real cost structures.

### 1.3 False Stock Signals

`Product.stockQuantity` (`schema.prisma:239`) is one integer. If 12 out of 13 ring sizes are sold out but size 7 has 5 units, the storefront shows "5 in stock" on the product listing — misleading. A customer selecting size 5 sees availability, adds to cart, and discovers at checkout (or worse, after payment) that their size is gone.

### 1.4 Cart Collision

`CartItem` has `@@unique([userId, productId])` (`schema.prisma:293`). Backend `cartService.ts:35` upserts on `userId_productId`:

```ts
where: { userId_productId: { userId, productId } },
```

A user **cannot** have the same product in two sizes. Adding "Luna Ring, Size 7" after "Luna Ring, Size 5" just increments the quantity of the first entry. The size information — if it were tracked — would be lost.

### 1.5 Order Blind Spot

`OrderItem` (`schema.prisma:404–419`) snapshots `productName`, `productImage`, `unitPrice`, `quantity` — zero variant info. After purchase, there is no record of which size or material the customer selected. The checkout page (`Checkout.tsx:154–158`) builds the payload as:

```ts
items: cartItems.map((item) => ({
  productId: item.productId,
  quantity: item.quantity,
})),
```

No `variantId`, no attributes. Fulfillment operates blind.

### 1.6 The Codebase Already Assumes Variants Exist

The UI was designed for variants — the data layer wasn't:

- `OrderDetail.tsx:108,116` — Mock order items include `variant: "Size 7 · Rose Gold"` and `variant: "Sterling Silver"`
- `OrderDetail.tsx:369` — Renders `{item.variant}` in the UI
- `ReorderButton.tsx:23` — Accepts `variant?: string` in its `ReorderItem` interface
- `ProductInfo.tsx:14–26` — Has size selectors for rings (3–9), bracelets (6.5"–8"), necklaces (16"–24")
- `ProductInfo.tsx:110–134` — Has material selector buttons parsed from `product.material`

The gap isn't "we need variant UI" — it's "we need the data layer to support the variant UI that already exists."

---

## 2. What Components Comprise the Variant System

This section maps every file in the system that participates in variant data flow, organized by layer.

### 2A: Data Layer (Prisma Schema)

**New models to create:**

| Model | Purpose |
|-------|---------|
| `ProductVariant` | Per-SKU purchasable unit: own price, stock, weight, barcode |
| `ProductVariantAttribute` | Key-value pairs on a variant (e.g., Size=7, Material=Rose Gold) |

**Existing models to modify:**

| Model | Current Location | Changes |
|-------|-----------------|---------|
| `Product` | `schema.prisma:226–264` | Add `hasVariants Boolean @default(false)`, add `variants ProductVariant[]` relation |
| `CartItem` | `schema.prisma:282–295` | Add optional `variantId String?`, add `variant ProductVariant?` relation, change `@@unique([userId, productId])` → `@@unique([userId, productId, variantId])` |
| `OrderItem` | `schema.prisma:404–419` | Add optional `variantId String?`, add `variantAttributes String?` (JSON snapshot of selected options), add `variant ProductVariant?` relation |
| `InventoryTransaction` | `schema.prisma:484–501` | Add optional `variantId String?`, add `variant ProductVariant?` relation |
| `ProductImage` | `schema.prisma:266–278` | Add optional `variantId String?`, add `variant ProductVariant?` relation |

**Constraint change detail:** PostgreSQL treats `NULL` as distinct in unique indexes, so `@@unique([userId, productId, variantId])` allows one `variantId = null` entry per product (preserving existing behavior for non-variant products) while also supporting multiple variant entries for the same product.

### 2B: Backend Services

**`backend/src/services/cartService.ts`** — 5 functions, all keyed by `userId_productId`:

| Function | Lines | Current Key | Required Change |
|----------|-------|-------------|-----------------|
| `getCart` | 4–23 | `where: { userId }` | Include variant relation in response |
| `addToCart` | 25–44 | `userId_productId` (line 35) | Accept `variantId`, upsert on `userId_productId_variantId`, validate variant belongs to product, check `ProductVariant.stockQuantity` |
| `updateCartItem` | 46–64 | `userId_productId` | Accept `variantId`, update by composite key |
| `removeCartItem` | 66–75 | `userId_productId` | Accept `variantId`, delete by composite key |
| `clearCart` | 77–79 | `where: { userId }` | No change (clears all items regardless) |

**`backend/src/services/orderService.ts`** — Two critical loops:

| Operation | Lines | Current Behavior | Required Change |
|-----------|-------|-----------------|-----------------|
| Stock deduction | 143–157 | `tx.product.update({ data: { stockQuantity: { decrement: quantity } } })` | For `hasVariants` products: deduct from `ProductVariant.stockQuantity`, then rollup to `Product.stockQuantity` |
| Cancel/restore | 371–385 | `tx.product.update({ data: { stockQuantity: { increment: item.quantity } } })` | Restore to `ProductVariant.stockQuantity` using `orderItem.variantId`, then rollup |
| `CreateOrderInput.items` | line 8 | `{ productId, quantity }[]` | Add `variantId?: string` |
| OrderItem creation | within tx | Snapshots `productName`, `productImage`, `unitPrice` | Also snapshot `variantId` + `variantAttributes` JSON |

**`backend/src/services/inventoryService.ts`**:

| Operation | Lines | Current Behavior | Required Change |
|-----------|-------|-----------------|-----------------|
| `createTransaction` | line 6 | Accepts `productId` | Add `variantId` param; require it when product `hasVariants=true` |
| `getLowStockAlerts` | 112–122 | Raw SQL: `SELECT ... FROM products WHERE "stockQuantity" <= "minStockLevel"` | JOIN `product_variants`, alert on per-variant stock levels |

**`backend/src/services/productService.ts`**:

| Operation | Lines | Required Change |
|-----------|-------|-----------------|
| `getProductById` | ~171 | Add `include: { variants: { include: { attributes: true } } }` |
| `getProductBySlug` | ~180 | Add `include: { variants: { include: { attributes: true } } }` |

**`backend/src/validations/productValidation.ts`** — `createProductSchema` and `updateProductSchema` (lines 11–34): neither includes `hasVariants`. Must add `hasVariants: z.boolean().optional().default(false)`.

**New backend files:**

| File | Purpose |
|------|---------|
| `backend/src/services/variantService.ts` | CRUD for variants + auto-generate combinations from option axes |
| `backend/src/controllers/variantController.ts` | Request handlers for variant endpoints |
| `backend/src/routes/variantRoute.ts` | Route definitions: `GET/POST /products/:id/variants`, `PUT/DELETE /products/:id/variants/:variantId`, `POST /products/:id/variants/generate` |
| `backend/src/validations/variantValidation.ts` | Zod schemas for variant create/update/generate payloads |

### 2C: Frontend Services & Types

**`src/types/api.types.ts`**:

| Type | Lines | Current Shape | Required Change |
|------|-------|--------------|-----------------|
| `CartItem` | 154–164 | `productId`, `name`, `slug`, `price`, `discountPrice`, `image`, `category`, `quantity`, `maxStock` | Add `variantId?: string`, `variantAttributes?: Record<string, string>` |
| `OrderItem` | 168–176 | `productId`, `productName`, `quantity`, `unitPrice`, `totalPrice` | Add `variantId?: string`, `variantAttributes?: Record<string, string>`, `variant?: string` (display label) |
| `CreateOrderPayload` | 199–200 | `items: { productId: string; quantity: number }[]` | Add `variantId?: string` to items |

**New types to add:** `ProductVariant`, `ProductVariantAttribute`, `CreateVariantPayload`, `GenerateVariantsPayload`

**`src/services/cartService.ts` (frontend)**:

| Function | Lines | Current Signature | Required Change |
|----------|-------|-------------------|-----------------|
| `addToCart` | 41–47 | `addToCart(productId: string, quantity: number)` | Add `variantId?: string` parameter |
| `ServerCartItem` | line 16 | No variant fields | Add `variantId`, `variant` relation |

**`src/services/productService.ts`** — 5 methods (lines 41–90): `getProducts()`, `getProduct()`, `getFeaturedProducts()`, `getRelatedProducts()`, `getCategories()`. None fetch variant data. Must add `getProductVariants(productId)`.

**`src/services/adminService.ts`** — `CreateProductPayload` (lines 75–96): includes `name`, `slug`, `price`, `stockQuantity`, `material`, `categoryId`, `images`. Must add `hasVariants?: boolean`.

### 2D: Frontend State (Cart Store & Sync)

**`src/stores/cartStore.ts`** — All matching logic is `productId`-only:

| Operation | Line | Current Code | Required Change |
|-----------|------|-------------|-----------------|
| `addItem` findIndex | 40 | `items.findIndex((i) => i.productId === item.productId)` | `i.productId === item.productId && i.variantId === item.variantId` |
| `removeItem` filter | 61 | `items.filter((i) => i.productId !== productId)` | Match on composite `productId + variantId` |
| `updateQuantity` map | 75–80 | Maps matching `productId` | Match on composite `productId + variantId` |

**`src/hooks/useCartSync.ts`** — Diff logic (lines 82–91) compares by `productId` only:

```ts
// CURRENT: lines 82-91
const added = state.items.filter(
  (item) => !prevState.items.find((p) => p.productId === item.productId)
);
const removed = prevState.items.filter(
  (item) => !state.items.find((s) => s.productId === item.productId)
);
const updated = state.items.filter((item) => {
  const prev = prevState.items.find((p) => p.productId === item.productId);
  return prev && prev.quantity !== item.quantity;
});
```

With variants, two items sharing the same `productId` but different `variantId` would produce incorrect diffs. All three `find` calls must compare `productId + variantId` tuples.

### 2E: Frontend UI

**Components that touch variant data:**

| Component | Current State | Key Issue | Phase |
|-----------|--------------|-----------|-------|
| `ProductInfo.tsx` | Hardcoded sizes (lines 14–26), cosmetic material selector (lines 110–134), `addItem` without variant (lines 65–77) | Selection is discarded — never sent to cart | Phase 3 (major rewrite) |
| `Cart.tsx` | **MOCK-ONLY** — `MOCK_ITEMS` at line 14, `useState<CartItem[]>(MOCK_ITEMS)` at line 51, checkout button does `console.log` at line 265 | Page does NOT use `useCartStore` at all. Must be connected to real store before variant data can flow through it | **Phase 0** |
| `Checkout.tsx` | Uses `useCartStore` correctly (line 63), but builds payload (lines 154–158) as `{ productId, quantity }` only | No `variantId` in order payload | Phase 3 |
| `OrderDetail.tsx` | **MOCK-ONLY** — `MOCK_ORDER` at line 91. But mock items have `variant: "Size 7 · Rose Gold"` (line 108) and UI renders `{item.variant}` (line 369) | UI is variant-ready; just needs real API data | **Phase 0** |
| `AdminProducts.tsx` | 20+ individual `useState` hooks (does NOT use react-hook-form). "Variants & Pricing" tab has placeholder text | Variant state must follow existing useState pattern | Phase 2 |
| `Compare.tsx` | "Add to Cart" button (lines 357–362) has **no `onClick` handler** at all | Dead button — can't add anything, let alone variant-specific items | **Phase 0** |
| `Wishlist.tsx` | `handleAddToCart` (lines 46–62) calls `addItem` with `productId` only, no variant info | For variant products, should navigate to product page for selection | Phase 3 |
| `SearchResults.tsx` | Material filter (line 46) uses hardcoded `MATERIALS` array, filters at product level | Product-level `material` field should be kept as denormalized for backward-compatible filtering | Phase 3 |

---

## 3. How Variants Actually Function (Runtime Behavior)

### 3A: Product ↔ Variant Relationship

Two modes controlled by `Product.hasVariants`:

| Mode | `hasVariants` | Purchasable Unit | Price Display | Stock Display |
|------|--------------|------------------|---------------|---------------|
| Simple | `false` | Product itself | `Product.price` | `Product.stockQuantity` directly |
| Variant | `true` | `ProductVariant` | `Product.price` → "starting at" on listings; `ProductVariant.price` on detail page | `Product.stockQuantity` = computed `SUM(variants.stockQuantity)` |

For variant products:
- **Product** = display entity (name, description, category, images, SEO)
- **ProductVariant** = purchasable unit (SKU, price, stock, weight, barcode)
- **ProductVariantAttribute** = key-value pairs describing the variant (Size=7, Material=Rose Gold)

### 3B: Variant ↔ Cart Flow (Step-by-Step)

```
1. Customer visits product page
   └─ API returns product + variants (with attributes, stock, prices)
   └─ ProductInfo renders material swatches & size buttons from variant data

2. Customer selects Material + Size
   └─ UI resolves selection to a specific variantId
   └─ Price/stock update to match selected variant
   └─ Out-of-stock combinations are disabled/grayed

3. Customer clicks "Add to Bag"
   └─ addItem({ productId, variantId, name, price, variantAttributes, ... })
   └─ cartStore keys by productId+variantId (same product, different variants = separate entries)

4. useCartSync detects new item
   └─ Diff logic compares productId+variantId tuples
   └─ Calls cartService.addToCart(productId, variantId, quantity)

5. Backend receives add-to-cart request
   └─ Validates variant belongs to product (variantId → productId check)
   └─ Validates variant is active (isActive = true)
   └─ Checks ProductVariant.stockQuantity >= requested quantity
   └─ Upserts CartItem with userId_productId_variantId compound key
```

### 3C: Variant ↔ Order Flow (Step-by-Step)

```
1. Checkout page sends order
   └─ Payload: { items: [{ productId, variantId, quantity }, ...] }

2. Backend validates order
   └─ For each item with variantId:
      ├─ Confirm variant belongs to product
      ├─ Confirm variant is active
      └─ Confirm ProductVariant.stockQuantity >= quantity

3. OrderItem creation (within transaction)
   └─ Create OrderItem with:
      ├─ productId, variantId
      ├─ productName, productImage, unitPrice (from variant)
      └─ variantAttributes: JSON.stringify({ Size: "7", Material: "Rose Gold" })

4. Stock deduction (within same transaction)
   └─ Decrement ProductVariant.stockQuantity by order quantity
   └─ Rollup: Product.stockQuantity = SUM(all active variant quantities)

5. Order cancellation (reverse flow)
   └─ Read variantId from OrderItem
   └─ Increment ProductVariant.stockQuantity by cancelled quantity
   └─ Rollup Product.stockQuantity
```

### 3D: Variant ↔ Inventory Flow (Step-by-Step)

```
1. InventoryTransaction created
   └─ For hasVariants=true products: variantId is REQUIRED
   └─ For hasVariants=false products: variantId is NULL (existing behavior)

2. Stock update
   └─ Update ProductVariant.stockQuantity directly
   └─ Transaction types: IMPORT, EXPORT, ADJUSTMENT, ORDER_DEDUCT, RETURN_ADD

3. Rollup after every variant stock change
   └─ SELECT SUM(stockQuantity) FROM product_variants
      WHERE productId = :id AND isActive = true
   └─ UPDATE products SET stockQuantity = :sum WHERE id = :id

4. Low-stock alerts
   └─ Current: raw SQL on products table only (inventoryService.ts:112-122)
   └─ Target: JOIN product_variants, alert when ANY variant falls below threshold
   └─ Alert includes variant attributes so staff knows WHICH variant to restock
```

---

## 4. Phased Implementation Roadmap

### Phase 0 — Pre-requisites (Fix Mock Pages)

Before variant data can flow end-to-end, these pages must be connected to real state. This is **not variant work** — it's fixing existing gaps that would block variant integration.

#### 0.1 Cart Page (`src/pages/Cart.tsx`)

**Problem:** Page uses `MOCK_ITEMS` (line 14) and `useState` (line 51) instead of `useCartStore`. Checkout button does `console.log("Navigate to /checkout")` (line 265).

**Fix (~50 lines changed):**
1. Remove `MOCK_ITEMS` constant and `useState<CartItem[]>(MOCK_ITEMS)`
2. Import and use `useCartStore` (same pattern as `Checkout.tsx:63`)
3. Replace `console.log` checkout button with `<Link to="/checkout">` or `navigate("/checkout")`
4. Wire up quantity update/remove buttons to `useCartStore.updateQuantity` and `useCartStore.removeItem`

#### 0.2 OrderDetail Page (`src/pages/account/OrderDetail.tsx`)

**Problem:** Page uses `MOCK_ORDER` (line 91) instead of a real API call. The page already receives `orderId` from `useParams()`.

**Fix:**
1. Remove `MOCK_ORDER` constant
2. Add React Query hook to fetch order by ID (follow pattern from other account pages)
3. Wire up loading/error states
4. The `{item.variant}` render (line 369) and `ReorderButton` variant prop already work — they just need real data

#### 0.3 Compare Page (`src/pages/Compare.tsx`)

**Problem:** "Add to Cart" button (lines 357–362) has no `onClick` handler.

**Fix:** For variant products, navigate to product detail page for variant selection. For simple products, add directly to cart via `useCartStore.addItem`.

#### 0.4 Wishlist Page (`src/pages/Wishlist.tsx`)

**Problem:** `handleAddToCart` (lines 46–62) adds to cart without variant info.

**Fix:** Same pattern as Compare — for variant products, navigate to product page. For simple products, add directly.

---

### Phase 1 — Database + Backend API (Foundation)

**Goal:** Establish the data model and CRUD endpoints for variants. No UI changes yet.

#### Database Changes

**New models:**

```prisma
model ProductVariant {
  id            String   @id @default(cuid())
  productId     String
  product       Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  sku           String   @unique
  barcode       String?
  price         Decimal  @db.Decimal(12, 2)
  discountPrice Decimal? @db.Decimal(12, 2)
  costPrice     Decimal? @db.Decimal(12, 2)
  stockQuantity Int      @default(0)
  weight        Decimal? @db.Decimal(8, 2)
  isActive      Boolean  @default(true)
  attributes    ProductVariantAttribute[]
  images        ProductImage[]
  cartItems     CartItem[]
  orderItems    OrderItem[]
  inventoryTransactions InventoryTransaction[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@map("product_variants")
}

model ProductVariantAttribute {
  id        String         @id @default(cuid())
  variantId String
  variant   ProductVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)
  name      String         // e.g., "Size", "Material"
  value     String         // e.g., "5", "Yellow Gold"

  @@unique([variantId, name])
  @@map("product_variant_attributes")
}
```

**Modified models:**

- `Product` (`schema.prisma:226–264`) — Add `hasVariants Boolean @default(false)`, add `variants ProductVariant[]` relation
- `CartItem` (`schema.prisma:282–295`) — Add optional `variantId String?`, add `variant ProductVariant?` relation, change `@@unique([userId, productId])` → `@@unique([userId, productId, variantId])`
- `OrderItem` (`schema.prisma:404–419`) — Add optional `variantId String?`, add `variantAttributes String?` (JSON snapshot), add `variant ProductVariant?` relation
- `InventoryTransaction` (`schema.prisma:484–501`) — Add optional `variantId String?`, add `variant ProductVariant?` relation
- `ProductImage` (`schema.prisma:266–278`) — Add optional `variantId String?`, add `variant ProductVariant?` relation

#### Migration Strategy

1. Create migration adding new models and fields — all new columns optional/defaulted
2. Existing products get `hasVariants = false` — they continue working exactly as before
3. No data migration needed for existing products; they remain flat until admin converts them
4. The `@@unique([userId, productId, variantId])` constraint allows `variantId = null` for non-variant products (PostgreSQL treats nulls as distinct in unique constraints)

#### Backend Validation Changes

`backend/src/validations/productValidation.ts` (lines 11–34) — Add to both `createProductSchema` and `updateProductSchema`:

```ts
hasVariants: z.boolean().optional().default(false),
```

**New file:** `backend/src/validations/variantValidation.ts` — Zod schemas for:
- `createVariantSchema` — SKU, price, attributes[], optional discountPrice/costPrice/weight/barcode
- `updateVariantSchema` — All fields optional
- `generateVariantsSchema` — `{ axes: Record<string, string[]>, basePrice?: number }`

#### Backend Files

| File | Action | Description |
|------|--------|-------------|
| `backend/prisma/schema.prisma` | **Modify** | Add `ProductVariant`, `ProductVariantAttribute` models; modify `Product`, `CartItem`, `OrderItem`, `InventoryTransaction`, `ProductImage` |
| `backend/prisma/migrations/YYYYMMDD_add_product_variants/` | **Create** | Prisma migration |
| `backend/src/services/variantService.ts` | **Create** | CRUD for variants: create, update, delete, list by product, auto-generate combinations |
| `backend/src/controllers/variantController.ts` | **Create** | Request handlers — follow existing controller pattern (e.g., `productController.ts`) |
| `backend/src/routes/variantRoute.ts` | **Create** | Route definitions nested under products |
| `backend/src/validations/variantValidation.ts` | **Create** | Zod validation schemas |
| `backend/src/validations/productValidation.ts` | **Modify** | Add `hasVariants` to create/update schemas |
| `backend/src/app.ts` | **Modify** | Register variant routes |
| `backend/src/services/productService.ts` | **Modify** | `getProductById` (~line 171) and `getProductBySlug` (~line 180): add `include: { variants: { include: { attributes: true } } }` |

#### API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/products/:id/variants` | Public | List all active variants for a product (with attributes) |
| `POST` | `/products/:id/variants` | STAFF/ADMIN | Create a single variant with attributes |
| `PUT` | `/products/:id/variants/:variantId` | STAFF/ADMIN | Update variant (price, stock, SKU, attributes, isActive) |
| `DELETE` | `/products/:id/variants/:variantId` | ADMIN | Delete a variant |
| `POST` | `/products/:id/variants/generate` | STAFF/ADMIN | Auto-generate variant matrix from option axes |

---

### Phase 2 — Admin UI (Variant Management)

**Goal:** Allow staff/admin to create and manage variants from the product form.

**Important pattern note:** `AdminProducts.tsx` uses 20+ individual `useState` hooks, NOT react-hook-form. Variant state integration must follow this same pattern (individual `useState` for `hasVariants`, variant list, etc.) rather than introducing a form library.

#### New Components

| File | Description |
|------|-------------|
| `src/components/admin/VariantManager.tsx` | **Create** — Full variant management UI: toggle `hasVariants`, define option axes, auto-generate combinations, editable grid (SKU, price, stock, weight per row), activate/deactivate individual variants |
| `src/constants/sizes.ts` | **Create** — Category-based size options (extracted from hardcoded `getSizesForCategory` in `ProductInfo.tsx:14–26`). Rings: 3–9 half sizes, Bracelets: 6.5"–8", Necklaces: 16"–24", Earrings: One Size |

#### Modified Files

| File | Changes |
|------|---------|
| `src/pages/admin/AdminProducts.tsx` | Replace placeholder in "Variants & Pricing" tab with `<VariantManager />`. Add `hasVariants` useState + toggle to Basic Info tab. Pass variant state to save handler. |
| `src/services/adminService.ts` | Add `hasVariants` to `CreateProductPayload` (line 75). Add variant API calls: `createVariant`, `updateVariant`, `deleteVariant`, `generateVariants`, `getProductVariants` |
| `src/hooks/useAdminQueries.ts` | Add `useProductVariants(productId)` query and variant mutation hooks. Follow existing React Query invalidation pattern. |
| `src/types/api.types.ts` | Add `ProductVariant`, `ProductVariantAttribute`, `CreateVariantPayload`, `GenerateVariantsPayload` types |
| `src/validations/adminSchemas.ts` | Add variant form Zod schemas (currently only has `categoryFormSchema` and `supplierFormSchema` — 29 lines total, no product schemas) |

#### UX Flow

1. Admin opens product form → Basic Info tab has a **"This product has variants"** toggle
2. When toggled on, the "Variants & Pricing" tab becomes active
3. Admin defines option axes (e.g., Size: select from category presets; Material: select from existing material options)
4. Click **"Generate Combinations"** → system creates the cartesian product as variant rows
5. Admin can edit each row: SKU (auto-suggested), price, stock, weight
6. Admin can deactivate specific combinations (e.g., "Size 9, Silver" not offered)
7. Save persists all variants via the variant API

---

### Phase 3 — Storefront + Cart Integration

**Goal:** Make variant selection functional end-to-end: product page → cart → checkout → order.

#### Frontend State Changes

**`src/stores/cartStore.ts`** — Update all matching logic:

```ts
// BEFORE (line 40):
items.findIndex((i) => i.productId === item.productId)

// AFTER:
items.findIndex((i) => i.productId === item.productId && i.variantId === item.variantId)
```

Same pattern for `removeItem` (line 61) and `updateQuantity` (lines 75–80) — all must match on composite key.

**`src/hooks/useCartSync.ts`** — All three diff comparisons (lines 82–91) must use composite key:

```ts
// Helper for all three comparisons:
const sameItem = (a, b) => a.productId === b.productId && a.variantId === b.variantId;
```

#### Frontend Service Changes

| File | Changes |
|------|---------|
| `src/services/cartService.ts` | `addToCart(productId, quantity)` → `addToCart(productId, quantity, variantId?)`. Update `ServerCartItem` type to include variant fields. |
| `src/services/productService.ts` | Add `getProductVariants(productId)` — currently 5 methods (lines 41–90), none fetch variants |
| `src/hooks/useProductQueries.ts` | Add `useProductVariants(productId)` query hook |

#### Frontend UI Changes

| File | Changes |
|------|---------|
| `src/components/product/ProductInfo.tsx` | **Major rewrite** — Replace hardcoded `getSizesForCategory()` (lines 14–26) and cosmetic material buttons with data-driven variant selector. Fetch variants from API. Material/size selection updates price and stock. Disable out-of-stock combinations. Pass `variantId` to `addItem` (lines 65–77). |
| `src/components/product/ProductDescription.tsx` | Show selected variant attributes in product details section |
| `src/pages/Checkout.tsx` | Update order payload (lines 154–158) to include `variantId` |
| `src/pages/Wishlist.tsx` | `handleAddToCart` (lines 46–62): for variant products, navigate to product page for selection |
| `src/pages/SearchResults.tsx` | Material filter (line 46): keep `Product.material` as denormalized field for backward-compatible filtering; no change needed for basic search |
| `src/types/api.types.ts` | Add `variantId`, `variantAttributes` to `CartItem` (line 154), `OrderItem` (line 168), `CreateOrderPayload` (line 200) |

#### Backend Changes (Cart + Order)

| File | Changes |
|------|---------|
| `backend/src/services/cartService.ts` | All 5 functions: accept `variantId`, validate variant belongs to product, stock check against `ProductVariant.stockQuantity`, upsert on `userId_productId_variantId` |
| `backend/src/services/orderService.ts` | `CreateOrderInput.items` (line 8): add `variantId`. Stock deduction (lines 143–157): deduct from variant, rollup to product. Cancel (lines 371–385): restore to variant using `orderItem.variantId`, rollup. Snapshot `variantAttributes` JSON on OrderItem creation. |

---

### Phase 4 — Inventory System Updates

**Goal:** Track stock at variant level with proper audit trail.

#### Modified Files

| File | Changes |
|------|---------|
| `backend/src/services/inventoryService.ts` | `createTransaction` (line 6): accept optional `variantId`. For `hasVariants=true` products, `variantId` is required. After variant stock change, recalculate `Product.stockQuantity` as `SUM(variants.stockQuantity)`. `getLowStockAlerts` (lines 112–122): rewrite raw SQL to JOIN `product_variants`, alert on per-variant stock levels. |
| Admin inventory UI (future) | Stock list shows per-variant rows with low-stock highlighting. Transaction form includes variant selector. |

#### Stock Sync Logic

```
On variant stock change:
  1. Update ProductVariant.stockQuantity
  2. SELECT SUM(stockQuantity) FROM product_variants WHERE productId = X AND isActive = true
  3. UPDATE products SET stockQuantity = [sum] WHERE id = X
```

This keeps `Product.stockQuantity` accurate as a rollup for listing pages, search filters, and non-variant products.

---

## 5. File Change Inventory

### New Files

| File | Phase | Description |
|------|-------|-------------|
| `backend/prisma/migrations/YYYYMMDD_add_product_variants/migration.sql` | 1 | Database migration |
| `backend/src/services/variantService.ts` | 1 | Variant CRUD + auto-generate logic |
| `backend/src/controllers/variantController.ts` | 1 | Request handlers |
| `backend/src/routes/variantRoute.ts` | 1 | Route definitions |
| `backend/src/validations/variantValidation.ts` | 1 | Zod validation schemas |
| `src/components/admin/VariantManager.tsx` | 2 | Admin variant management component |
| `src/constants/sizes.ts` | 2 | Category-based size options |

### Modified Files

| File | Phase(s) | Changes |
|------|----------|---------|
| **Phase 0 — Pre-requisites** | | |
| `src/pages/Cart.tsx` | 0 | Replace mock data + useState with `useCartStore`; wire checkout button |
| `src/pages/account/OrderDetail.tsx` | 0 | Replace `MOCK_ORDER` with real API call via React Query |
| `src/pages/Compare.tsx` | 0 | Wire dead "Add to Cart" button (navigate to product detail for variant products) |
| **Phase 1 — Database + Backend** | | |
| `backend/prisma/schema.prisma` | 1 | Add `ProductVariant`, `ProductVariantAttribute`; modify `Product`, `CartItem`, `OrderItem`, `InventoryTransaction`, `ProductImage` |
| `backend/src/app.ts` | 1 | Register variant routes |
| `backend/src/services/productService.ts` | 1, 3 | Include variants in responses |
| `backend/src/validations/productValidation.ts` | 1 | Add `hasVariants` to create/update schemas |
| **Phase 2 — Admin UI** | | |
| `src/pages/admin/AdminProducts.tsx` | 2 | Replace placeholder with `VariantManager`, add `hasVariants` toggle |
| `src/services/adminService.ts` | 2 | Add `hasVariants` to payload, add variant API calls |
| `src/hooks/useAdminQueries.ts` | 2 | Add variant query/mutation hooks |
| `src/types/api.types.ts` | 2, 3 | Add variant types, update `CartItem`, `OrderItem`, `CreateOrderPayload` |
| `src/validations/adminSchemas.ts` | 2 | Add variant form schemas |
| **Phase 3 — Storefront + Cart** | | |
| `src/components/product/ProductInfo.tsx` | 3 | Data-driven variant selector (major rewrite) |
| `src/stores/cartStore.ts` | 3 | Key by `productId + variantId` |
| `src/hooks/useCartSync.ts` | 3 | Variant-aware diff logic |
| `src/services/cartService.ts` (frontend) | 3 | Send `variantId` in API calls |
| `src/services/productService.ts` (frontend) | 3 | Add `getProductVariants` |
| `src/hooks/useProductQueries.ts` | 3 | Add `useProductVariants` hook |
| `src/components/product/ProductDescription.tsx` | 3 | Show variant attributes |
| `src/pages/Checkout.tsx` | 3 | Add `variantId` to order payload |
| `src/pages/Wishlist.tsx` | 3 | Variant-aware add-to-cart (navigate to detail page) |
| `src/pages/SearchResults.tsx` | 3 | Material filter remains product-level (no change needed) |
| `backend/src/services/cartService.ts` | 3 | Variant-aware cart operations (all 5 functions) |
| `backend/src/services/orderService.ts` | 3 | Variant in order items + attribute snapshot + variant stock deduction |
| **Phase 4 — Inventory** | | |
| `backend/src/services/inventoryService.ts` | 4 | Variant-level transactions + stock rollup + variant-aware low-stock alerts |

---

## 6. Backward Compatibility Strategy

1. **`hasVariants` flag** — All existing products default to `hasVariants = false`. They continue using flat `Product.price`, `Product.stockQuantity`, and `Product.sku` exactly as today.

2. **Optional `variantId`** — All new `variantId` fields are nullable. Cart, order, and inventory operations check `hasVariants` to decide whether `variantId` is required.

3. **Cart unique constraint** — PostgreSQL treats `NULL` values as distinct in unique indexes, so `@@unique([userId, productId, variantId])` allows one `variantId = null` entry per product (existing behavior) while also supporting multiple variant entries.

4. **Cart localStorage migration** — Existing `linea-cart` localStorage entries (managed by Zustand persist) lack `variantId`. Migration strategy: treat `variantId = undefined` as valid for non-variant products. On store rehydration, existing cart items continue to work. No explicit migration needed — the `undefined` variantId matches the `hasVariants=false` code path.

5. **API response shape** — Product responses gain an optional `variants` array. Existing consumers that don't use it are unaffected.

6. **Storefront** — `ProductInfo.tsx` checks `product.hasVariants`. If false, renders current flat UI (or hides size/material selectors). If true, renders data-driven variant selector.

7. **SearchResults material filter** — Keep `Product.material` as a denormalized field on the Product model. The material filter on SearchResults (line 46) continues to work at the product level. Variant materials are the source of truth; `Product.material` is maintained as a comma-separated rollup for backward-compatible filtering and search indexing.

8. **Wishlist/Compare graceful fallback** — For variant products, "Add to Cart" navigates to the product detail page for variant selection rather than adding directly. For simple products, direct add-to-cart continues to work.

9. **No forced migration** — Admins convert products to variants at their own pace via the `hasVariants` toggle. Converting back (toggle off) is possible by deactivating all variants.

---

## 7. Reference

- **Spec document:** `docs/modules/06-product-variants.md`
- **Prisma schema:** `backend/prisma/schema.prisma`
- **Materials constant:** `src/constants/materials.ts`
