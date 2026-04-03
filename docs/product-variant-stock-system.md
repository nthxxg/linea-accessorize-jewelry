# Product & Variant Stock Management System

> **Linea Jewelry** — Complete technical documentation of how Quantity and Stock work across the entire product module.

---

## Table of Contents

1. [Executive Summary (5W1H)](#1-executive-summary-5w1h)
2. [Database Schema](#2-database-schema)
3. [Data Flow with Real Example](#3-data-flow-with-real-example)
4. [Backend Business Logic](#4-backend-business-logic)
5. [Frontend Stock Flow](#5-frontend-stock-flow)
6. [Industry Comparison](#6-industry-comparison)
7. [System Diagrams](#7-system-diagrams)

---

## 1. Executive Summary (5W1H)

### What?
A **variant-level inventory management system** that tracks stock per size/material combination. Each variant (e.g., "Size 16" + Yellow Gold") has its own independent stock quantity. The parent product's stock is automatically calculated as the **sum of all active variant stocks** — a pattern called **rollup aggregation**.

### Who?
| Role | What they do with stock |
|------|------------------------|
| **Admin** | Full CRUD on products and variants. Can generate variant combinations, set stock per variant, approve/reject staff submissions. |
| **Staff** | Can create/edit products and variants, set stock per variant. Cannot publish directly — must submit for approval (DRAFT → PENDING_APPROVAL). |
| **Customer** | Sees real-time availability per size. Cannot add out-of-stock variants to cart. Quantity limited to current stock. |

### Where?
Stock flows through **3 layers**:

| Layer | Technology | Key Files |
|-------|-----------|-----------|
| **Database** | PostgreSQL + Prisma ORM | `backend/prisma/schema.prisma` |
| **Backend** | Express.js + TypeScript | `backend/src/services/variantService.ts`, `productService.ts` |
| **Frontend** | React + TypeScript | `src/pages/admin/AdminProducts.tsx`, `src/components/product/ProductInfo.tsx` |

### When does stock change?
| Event | What happens to stock |
|-------|----------------------|
| Variant created | Variant gets stock (default 0). Product stock = sum of active variants. |
| Variant stock updated | Product stock recalculated via rollup. |
| Variant deleted | Product stock recalculated (decreases). |
| Variant deactivated (`isActive: false`) | Excluded from rollup — product stock decreases. |
| Order placed | `InventoryTransaction` with type `ORDER_DEDUCT` records the change. |
| Return processed | `InventoryTransaction` with type `RETURN_ADD` restores stock. |
| Manual adjustment | `InventoryTransaction` with type `ADJUSTMENT` for physical inventory corrections. |

### Why this design?
Jewelry products come in **multiple size and material combinations**. A single "Linea Eclipse Necklace" might exist in 16 variations (4 sizes × 4 materials). Each combination has different stock levels — you might have 10 units of 16" Yellow Gold but only 3 units of 24" Rose Gold. Tracking stock at the variant level allows:
- Precise inventory per combination
- Accurate availability display per size on the storefront
- Independent pricing per variant (gold costs more than silver)
- SKU-level tracking for warehouse operations

### How?
The core mechanism is a function called **`rollupProductStock()`** in `backend/src/services/variantService.ts`:

```typescript
async function rollupProductStock(tx, productId) {
  const result = await tx.productVariant.aggregate({
    where: { productId, isActive: true },
    _sum: { stockQuantity: true },
  });
  await tx.product.update({
    where: { id: productId },
    data: { stockQuantity: result._sum.stockQuantity ?? 0 },
  });
}
```

This function runs inside a **database transaction** after every variant create, update, delete, or bulk operation. It:
1. Sums the `stockQuantity` of all **active** variants for the product
2. Overwrites the product's `stockQuantity` with that sum

This means `Product.stockQuantity` is **always a derived value** when variants exist — it's never set manually by the admin.

---

## 2. Database Schema

### 2.1 Product Model

```
┌─────────────────────────────────────────────────────────────┐
│ Product                                                     │
├─────────────────────────────────────────────────────────────┤
│ id              String    @id @default(cuid())              │
│ name            String                                      │
│ slug            String    @unique                           │
│ description     String?                                     │
│ shortDescription String?                                    │
│ categoryId      String    → Category                        │
│ price           Decimal(12,2)      ← base price             │
│ discountPrice   Decimal(12,2)?     ← sale price             │
│ costPrice       Decimal(12,2)?     ← purchase/import price  │
│ sku             String?   @unique                           │
│ barcode         String?                                     │
│ ─── STOCK FIELDS ───────────────────────────────────────── │
│ stockQuantity   Int       @default(0)  ← ROLLUP from       │
│                                          variants OR        │
│                                          manual entry       │
│ minStockLevel   Int       @default(5)  ← low-stock alert   │
│ hasVariants     Boolean   @default(false)                   │
│ ─── OTHER FIELDS ───────────────────────────────────────── │
│ weight          Decimal(8,2)?                               │
│ color           String?                                     │
│ material        String?                                     │
│ status          ProductStatus  @default(DRAFT)              │
│ isFeatured      Boolean   @default(false)                   │
│ metaTitle       String?                                     │
│ metaDescription String?                                     │
│ createdAt       DateTime  @default(now())                   │
│ updatedAt       DateTime  @updatedAt                        │
├─────────────────────────────────────────────────────────────┤
│ Relations: images[], variants[], cartItems[], orderItems[], │
│            reviews[], inventoryTransactions[]                │
│ Indexes: categoryId, status, price                          │
└─────────────────────────────────────────────────────────────┘
```

**Key stock fields:**
- `stockQuantity` — For non-variant products: manually set by admin. For variant products: **automatically calculated** as sum of active variant stocks.
- `minStockLevel` — Threshold for low-stock warnings (default: 5).
- `hasVariants` — Boolean flag. When `true`, stock is managed at the variant level.

### 2.2 ProductVariant Model

```
┌─────────────────────────────────────────────────────────────┐
│ ProductVariant                                              │
├─────────────────────────────────────────────────────────────┤
│ id              String    @id @default(cuid())              │
│ productId       String    → Product (onDelete: Cascade)     │
│ sku             String    @unique                           │
│ barcode         String?                                     │
│ price           Decimal(12,2)      ← can differ from base   │
│ discountPrice   Decimal(12,2)?                              │
│ costPrice       Decimal(12,2)?                              │
│ ─── STOCK FIELD ────────────────────────────────────────── │
│ stockQuantity   Int       @default(0)  ← PER-VARIANT stock │
│ ─── OTHER FIELDS ───────────────────────────────────────── │
│ weight          Decimal(8,2)?                               │
│ isActive        Boolean   @default(true)                    │
│ createdAt       DateTime  @default(now())                   │
│ updatedAt       DateTime  @updatedAt                        │
├─────────────────────────────────────────────────────────────┤
│ Relations: attributes[], images[], cartItems[],             │
│            orderItems[], inventoryTransactions[]             │
│ Index: productId                                            │
└─────────────────────────────────────────────────────────────┘
```

**Key:** Each variant has its own `stockQuantity`. This is the **source of truth** for inventory when `hasVariants = true`.

### 2.3 ProductVariantAttribute Model

```
┌─────────────────────────────────────────────────────────────┐
│ ProductVariantAttribute                                     │
├─────────────────────────────────────────────────────────────┤
│ id        String   @id @default(cuid())                     │
│ variantId String   → ProductVariant (onDelete: Cascade)     │
│ name      String        ← e.g. "Size", "Material"          │
│ value     String        ← e.g. "16\"", "Yellow Gold"       │
├─────────────────────────────────────────────────────────────┤
│ Unique constraint: [variantId, name]                        │
│ (one value per attribute name per variant)                  │
└─────────────────────────────────────────────────────────────┘
```

### 2.4 CartItem Model (Stock Enforcement)

```
┌─────────────────────────────────────────────────────────────┐
│ CartItem                                                    │
├─────────────────────────────────────────────────────────────┤
│ id        String   @id @default(cuid())                     │
│ userId    String   → User                                   │
│ productId String   → Product                                │
│ variantId String?  → ProductVariant (nullable)              │
│ quantity  Int      @default(1)                              │
├─────────────────────────────────────────────────────────────┤
│ Unique constraint: [userId, productId, variantId]           │
│ (one cart entry per user/product/variant combination)       │
└─────────────────────────────────────────────────────────────┘
```

**Key:** `variantId` is `null` for non-variant products. The unique constraint ensures a customer can't have duplicate entries for the same product+variant.

### 2.5 OrderItem Model (Snapshot at Purchase)

```
┌─────────────────────────────────────────────────────────────┐
│ OrderItem                                                   │
├─────────────────────────────────────────────────────────────┤
│ id                String   @id @default(cuid())             │
│ orderId           String   → Order                          │
│ productId         String   → Product                        │
│ variantId         String?  → ProductVariant                 │
│ productName       String        ← snapshot                  │
│ productImage      String?       ← snapshot                  │
│ variantAttributes String?       ← JSON snapshot             │
│                                   e.g. {"Size":"16\"",      │
│                                    "Material":"Yellow Gold"} │
│ quantity          Int                                        │
│ unitPrice         Decimal(12,2) ← snapshot                  │
│ totalPrice        Decimal(12,2) ← snapshot                  │
└─────────────────────────────────────────────────────────────┘
```

**Why snapshots?** Product names, prices, and images can change after purchase. The order item preserves exactly what the customer bought at the time of purchase.

### 2.6 InventoryTransaction Model (Audit Trail)

```
┌─────────────────────────────────────────────────────────────┐
│ InventoryTransaction                                        │
├─────────────────────────────────────────────────────────────┤
│ id          String   @id @default(cuid())                   │
│ productId   String   → Product                              │
│ variantId   String?  → ProductVariant                       │
│ type        InventoryType                                   │
│ quantity    Int          ← positive=in, negative=out        │
│ costPrice   Decimal?                                        │
│ reason      String?                                         │
│ supplierId  String?  → Supplier                             │
│ staffId     String?  → User                                 │
│ createdAt   DateTime @default(now())                        │
├─────────────────────────────────────────────────────────────┤
│ InventoryType enum:                                         │
│   IMPORT       — stock received from supplier               │
│   EXPORT       — manual stock removal                       │
│   ADJUSTMENT   — physical inventory correction              │
│   ORDER_DEDUCT — auto-deducted when order confirmed         │
│   RETURN_ADD   — stock restored from customer return        │
└─────────────────────────────────────────────────────────────┘
```

### 2.7 ProductStatus Enum (Product Lifecycle)

```
DRAFT              → Staff is editing (default)
PENDING_APPROVAL   → Staff submitted, waiting for admin
ACTIVE             → Approved, visible on storefront
INACTIVE           → Temporarily hidden
DELETED            → Soft-deleted (never hard-deleted)
```

**Status transition rules:**
```
DRAFT ──────────→ PENDING_APPROVAL  (Staff submits)
DRAFT ──────────→ ACTIVE            (Admin only — skip approval)
PENDING_APPROVAL → ACTIVE           (Admin approves)
PENDING_APPROVAL → DRAFT            (Admin rejects / sends back)
ACTIVE ─────────→ INACTIVE          (Admin/Staff hides)
INACTIVE ───────→ ACTIVE            (Admin re-activates)
INACTIVE ───────→ DRAFT             (Send back to draft)
DELETED ────────→ (no transitions)  (Terminal state)
```

---

## 3. Data Flow with Real Example

### Scenario: Creating a "Linea Eclipse Necklace" with 4 Materials × 4 Sizes

#### Step 1: Create the Product (no variants yet)

**Admin fills in the form:**
- Name: "Linea Eclipse Necklace"
- Category: Necklaces
- Base Price: 9,390,000 VND
- SKU: LAN-NEC-001
- Stock Quantity: 0 (forced to 0 when hasVariants is toggled ON)
- Has Variants: YES

**Database after save:**

```
┌── Product ──────────────────────────────────────────────┐
│ id: "clx7abc..."                                        │
│ name: "Linea Eclipse Necklace"                          │
│ slug: "linea-eclipse-necklace"                          │
│ price: 9390000.00                                       │
│ sku: "LAN-NEC-001"                                      │
│ stockQuantity: 0          ← forced to 0 on creation     │
│ hasVariants: true                                       │
│ status: DRAFT                                           │
└─────────────────────────────────────────────────────────┘

ProductVariant table: (empty — no variants yet)
```

#### Step 2: Generate Variant Combinations

**Admin selects:**
- Materials: Yellow Gold, White Gold, Rose Gold, Silver
- Sizes: 16", 18", 20", 24"
- Clicks "Generate Combinations (16)"

**Backend `generateVariants()` logic:**
1. Computes cartesian product: 4 materials × 4 sizes = 16 combinations
2. For each combination, generates a unique SKU:
   - `LAN-NEC-001-16-YELL` (Size 16", Yellow Gold)
   - `LAN-NEC-001-16-WHIT` (Size 16", White Gold)
   - `LAN-NEC-001-18-ROSE` (Size 18", Rose Gold)
   - ... and so on
3. All variants created with `stockQuantity: 0` and `isActive: true`
4. Calls `rollupProductStock()` → Product.stockQuantity = 0 (sum of sixteen 0s)

**Database after generation:**

```
┌── ProductVariant (16 rows) ─────────────────────────────┐
│ id          │ sku                  │ stock │ price       │
│─────────────│──────────────────────│───────│─────────────│
│ "clx8a..."  │ LAN-NEC-001-16-YELL │  0    │ 9390000.00  │
│ "clx8b..."  │ LAN-NEC-001-16-WHIT │  0    │ 9390000.00  │
│ "clx8c..."  │ LAN-NEC-001-16-ROSE │  0    │ 9390000.00  │
│ "clx8d..."  │ LAN-NEC-001-16-SILV │  0    │ 9390000.00  │
│ "clx8e..."  │ LAN-NEC-001-18-YELL │  0    │ 9390000.00  │
│ "clx8f..."  │ LAN-NEC-001-18-WHIT │  0    │ 9390000.00  │
│ "clx8g..."  │ LAN-NEC-001-18-ROSE │  0    │ 9390000.00  │
│ "clx8h..."  │ LAN-NEC-001-18-SILV │  0    │ 9390000.00  │
│ "clx8i..."  │ LAN-NEC-001-20-YELL │  0    │ 9390000.00  │
│ "clx8j..."  │ LAN-NEC-001-20-WHIT │  0    │ 9390000.00  │
│ "clx8k..."  │ LAN-NEC-001-20-ROSE │  0    │ 9390000.00  │
│ "clx8l..."  │ LAN-NEC-001-20-SILV │  0    │ 9390000.00  │
│ "clx8m..."  │ LAN-NEC-001-24-YELL │  0    │ 9390000.00  │
│ "clx8n..."  │ LAN-NEC-001-24-WHIT │  0    │ 9390000.00  │
│ "clx8o..."  │ LAN-NEC-001-24-ROSE │  0    │ 9390000.00  │
│ "clx8p..."  │ LAN-NEC-001-24-SILV │  0    │ 9390000.00  │
└─────────────────────────────────────────────────────────┘

Product.stockQuantity = 0 (rollup: sum of 16 zeros)

┌── ProductVariantAttribute (32 rows — 2 per variant) ───┐
│ variantId   │ name       │ value                        │
│─────────────│────────────│──────────────────────────────│
│ "clx8a..."  │ Size       │ 16"                          │
│ "clx8a..."  │ Material   │ Yellow Gold                  │
│ "clx8b..."  │ Size       │ 16"                          │
│ "clx8b..."  │ Material   │ White Gold                   │
│ ...         │ ...        │ ...                          │
└─────────────────────────────────────────────────────────┘
```

#### Step 3: Admin Sets Stock Per Variant

**Admin updates each variant's stock to 10:**

After each update, `rollupProductStock()` runs. After all 16 are set:

```
Product.stockQuantity = 160   (sum: 16 variants × 10 = 160)
```

**Important:** The product's `stockQuantity` field is now **160**, not the original 0. This happens automatically via rollup — the admin never directly edits the product-level stock.

#### Step 4: What the Customer Sees on the Storefront

**Frontend logic in `ProductInfo.tsx` (lines 87-112):**

```
Storefront: "Linea Eclipse Necklace"

Size selector:
  [16"] ← available (variant stock > 0)
  [18"] ← available
  [20"] ← available
  [24"] ← available

Material selector:
  Yellow Gold | White Gold | Rose Gold | Silver

Stock display:
  "In Stock" (currentStock = selectedVariant.stockQuantity = 10)

Quantity selector:
  [−] 1 [+]     ← max is 10 (limited to variant stock)
```

When the customer selects a specific size + material, the frontend:
1. Finds the matching variant from `product.variants[]`
2. Reads `selectedVariant.stockQuantity` (e.g., 10)
3. If stock ≤ 0: disables "Add to Cart", shows "Out of Stock"
4. If stock > 0: enables quantity controls, caps max at stock

#### Step 5: Cart Stock Enforcement

**CartStore (`src/stores/cartStore.ts`):**

```
Customer adds to cart:
  Product: "Linea Eclipse Necklace"
  Variant: Size 16" / Yellow Gold
  Quantity: 3
  maxStock: 10 (from variant.stockQuantity)

Cart entry:
  { productId: "clx7abc", variantId: "clx8a", quantity: 3, maxStock: 10 }

Customer tries to add 9 more of the same variant:
  Requested: 3 (existing) + 9 (new) = 12
  Capped to: Math.min(12, 10) = 10
  Final quantity: 10
```

Same product, different variant = separate cart entry:
```
  { productId: "clx7abc", variantId: "clx8a", quantity: 10, maxStock: 10 }  ← 16" Yellow Gold
  { productId: "clx7abc", variantId: "clx8e", quantity: 5,  maxStock: 10 }  ← 18" Yellow Gold
```

---

## 4. Backend Business Logic

### 4.1 The Core: `rollupProductStock()`

**File:** `backend/src/services/variantService.ts` (lines 18-30)

```typescript
async function rollupProductStock(tx: Prisma.TransactionClient, productId: string) {
  // 1. Sum all ACTIVE variant stocks
  const result = await tx.productVariant.aggregate({
    where: { productId, isActive: true },
    _sum: { stockQuantity: true },
  });
  // 2. Overwrite product's stockQuantity
  await tx.product.update({
    where: { id: productId },
    data: { stockQuantity: result._sum.stockQuantity ?? 0 },
  });
}
```

**Called after:** every `createVariant`, `updateVariant`, `deleteVariant`, `bulkDeleteVariants`, and `generateVariants` operation.

**Critical behavior:** Only `isActive: true` variants are included. Deactivating a variant effectively removes its stock from the product total.

### 4.2 Variant CRUD Operations

| Operation | Stock Behavior | Rollup? |
|-----------|---------------|---------|
| `createVariant()` | `stockQuantity` defaults to 0 if not provided. Sets `hasVariants: true` on product. | Yes |
| `updateVariant()` | Can update `stockQuantity` to any value ≥ 0. | Yes |
| `deleteVariant()` | Removes variant. If last variant deleted, sets `hasVariants: false`. | Yes |
| `bulkDeleteVariants()` | Deletes multiple variants + their attributes. Cleans up `hasVariants` flag. | Yes |
| `generateVariants()` | Creates cartesian product of axes. All new variants start at `stockQuantity: 0`. Skips if SKU already exists. | Yes |

### 4.3 Validation Schemas

**Variant creation (`variantValidation.ts`):**
```
sku:            required, non-empty string
price:          required, positive number
stockQuantity:  optional, integer >= 0 (defaults to 0)
attributes:     required, at least 1 entry with name + value
isActive:       optional boolean (defaults to true)
```

**What is NOT validated:**
- No check: `sum(variant.stockQuantity) <= any limit`
- No check: variant stock against product-level stock
- No maximum stock value per variant

**This is intentional:** Since product stock is derived (rollup), there is no "limit" to validate against.

**Product creation (`productValidation.ts`):**
```
name:           required
slug:           required, unique
categoryId:     required
price:          required, positive
stockQuantity:  optional, integer >= 0
hasVariants:    optional boolean
```

### 4.4 Product Status Transition Rules

**File:** `backend/src/services/productService.ts`

```
Allowed transitions:
  DRAFT             → PENDING_APPROVAL, ACTIVE*
  PENDING_APPROVAL  → ACTIVE, DRAFT
  ACTIVE            → INACTIVE
  INACTIVE          → ACTIVE, DRAFT
  DELETED           → (none — terminal)

* DRAFT → ACTIVE is restricted to ADMIN role only.
  STAFF must go DRAFT → PENDING_APPROVAL → ACTIVE.
```

---

## 5. Frontend Stock Flow

### 5.1 Admin Product Form

**File:** `src/pages/admin/AdminProducts.tsx`

**Two modes for the Stock Quantity field:**

| `hasVariants` | Field behavior | Value sent to backend |
|---------------|----------------|----------------------|
| `false` | Fully editable — admin types stock manually | `parseInt(stockQuantity)` from form |
| `true` | **Disabled/read-only** with helper text: "Stock is managed per variant in the Variants tab." | New product: `0`. Existing product: current rollup value. |

**Why disabled?** Because any value the admin types would be immediately overwritten by `rollupProductStock()` the next time a variant is created or updated. Making it read-only prevents confusion.

### 5.2 Variant Manager (Admin)

**File:** `src/components/admin/VariantManager.tsx`

**Two ways to create variants:**

1. **Generate Combinations** — Select materials + sizes, click "Generate Combinations (N)". All created with stock = 0.
2. **Add Manually** — Fill in SKU, price, stock, and attributes one by one.

**Inline editing:** Click any variant row to edit SKU, price, and stock directly in the table. Changes saved via `updateVariant` API call, which triggers rollup.

### 5.3 Storefront Product Page

**File:** `src/components/product/ProductInfo.tsx`

**Stock resolution logic (lines 110-112):**
```typescript
const currentStock = hasVariants && selectedVariant
  ? selectedVariant.stockQuantity   // ← variant-level stock
  : product.stockQuantity;          // ← product-level stock (non-variant)
const outOfStock = currentStock <= 0;
```

**Size availability map (lines 87-100):**
- For each available size, checks if a variant with that size exists AND has `stockQuantity > 0`
- Sizes with stock ≤ 0 are **visually disabled** (struck-through, not clickable)

**Quantity controls (lines 154-157):**
- Increment button disabled when `quantity >= currentStock`
- Decrement button disabled when `quantity <= 1` or out of stock

### 5.4 Cart Store

**File:** `src/stores/cartStore.ts`

**Stock enforcement:**
- `addItem()`: If item already in cart, new quantity = `Math.min(existing + added, maxStock)`
- `updateQuantity()`: `quantity = Math.min(requested, maxStock)`
- `maxStock` is set from `variant.stockQuantity` (or `product.stockQuantity` for non-variant products)

**Cart item identity:** Items are identified by `{ productId, variantId }`. Same product with different variants = separate cart entries.

---

## 6. Industry Comparison

### How Does Linea Compare to Shopify and WooCommerce?

| Feature | Linea Jewelry | Shopify | WooCommerce |
|---------|--------------|---------|-------------|
| **Stock tracking level** | Per variant | Per variant | Per variation OR per parent (configurable) |
| **Parent product stock** | Auto-calculated rollup (sum of active variants) | Not aggregated at parent level — each variant is independent | Optional — can share parent stock OR track per variation |
| **Stock on generation** | Defaults to 0 | Admin sets during creation | Admin sets during creation |
| **Shared stock across variants** | Not supported (each variant independent) | Not native — requires third-party apps (e.g., "VSI") | Supported via plugins (e.g., "Variation Shared Inventory") |
| **Multi-location inventory** | Single location | Multi-location (warehouses, retail stores) | Plugin-dependent |
| **Inventory audit trail** | `InventoryTransaction` model with typed events | Built-in inventory history | Plugin-dependent |
| **Variant attributes** | Flexible key-value pairs (any name/value) | Fixed option slots (Option1, Option2, Option3 — max 3) | Flexible attributes (unlimited) |

### Key Design Alignment

Linea's variant-level stock tracking **matches Shopify's core pattern** — the industry standard for e-commerce. Both systems:
- Track inventory at the variant (SKU) level
- Treat each size/material combination as an independent inventory unit
- Allow independent pricing per variant

**Linea's rollup addition** is a convenience feature that Shopify does not provide natively. Having the product-level `stockQuantity` automatically reflect the sum of variants makes it easy to display total stock in admin product lists without querying variants.

**WooCommerce differs** by offering a choice: stock can be managed at the parent product level (all variations share one pool) or at the variation level (each has its own stock). Linea chose the Shopify-style approach — variant-level only when variants exist.

### Sources
- [Shopify Product Variant API Documentation](https://shopify.dev/docs/api/admin-rest/latest/resources/product-variant)
- [Shopify Inventory Management Guide 2026](https://www.ringly.io/blog/shopify-inventory-management)
- [WooCommerce Variable Products Documentation](https://woocommerce.com/document/variable-product/)
- [WooCommerce: Variable Product Cumulative Stock Quantity](https://www.businessbloomer.com/woocommerce-variable-product-cumulative-stock-quantity/)

---

## 7. System Diagrams

### 7.1 Database Relationship Diagram

```mermaid
erDiagram
    Category ||--o{ Product : "has many"
    Product ||--o{ ProductVariant : "has many"
    Product ||--o{ ProductImage : "has many"
    Product ||--o{ CartItem : "has many"
    Product ||--o{ OrderItem : "has many"
    Product ||--o{ InventoryTransaction : "has many"
    ProductVariant ||--o{ ProductVariantAttribute : "has many"
    ProductVariant ||--o{ CartItem : "has many"
    ProductVariant ||--o{ OrderItem : "has many"
    ProductVariant ||--o{ InventoryTransaction : "has many"
    ProductVariant ||--o{ ProductImage : "has many"
    Order ||--o{ OrderItem : "has many"
    User ||--o{ CartItem : "has many"

    Product {
        string id PK
        string name
        string slug UK
        string categoryId FK
        decimal price
        int stockQuantity "rollup OR manual"
        int minStockLevel
        boolean hasVariants
        enum status "DRAFT|PENDING|ACTIVE|INACTIVE|DELETED"
    }

    ProductVariant {
        string id PK
        string productId FK
        string sku UK
        decimal price
        int stockQuantity "per-variant stock"
        boolean isActive
    }

    ProductVariantAttribute {
        string id PK
        string variantId FK
        string name "Size | Material"
        string value "16in | Yellow Gold"
    }

    CartItem {
        string id PK
        string userId FK
        string productId FK
        string variantId FK "nullable"
        int quantity
    }

    OrderItem {
        string id PK
        string orderId FK
        string productId FK
        string variantId FK "nullable"
        string productName "snapshot"
        string variantAttributes "JSON snapshot"
        int quantity
        decimal unitPrice "snapshot"
    }

    InventoryTransaction {
        string id PK
        string productId FK
        string variantId FK "nullable"
        enum type "IMPORT|EXPORT|ADJUST|DEDUCT|RETURN"
        int quantity "positive=in negative=out"
    }
```

### 7.2 Stock Lifecycle Flow

```mermaid
flowchart TD
    A[Admin creates product] --> B{Has variants?}
    B -->|No| C[Admin sets stockQuantity manually]
    C --> D[Product.stockQuantity = admin input]
    D --> E[Customer sees product.stockQuantity]

    B -->|Yes| F[Product.stockQuantity forced to 0]
    F --> G[Admin generates variant combinations]
    G --> H[16 variants created, each stock = 0]
    H --> I[Admin edits stock per variant]
    I --> J["rollupProductStock() runs"]
    J --> K["Product.stockQuantity = SUM(active variant stocks)"]
    K --> L[Customer sees selectedVariant.stockQuantity]

    L --> M{Customer adds to cart}
    M --> N["Cart enforces: quantity ≤ variant.stockQuantity"]

    E --> O{Customer adds to cart}
    O --> P["Cart enforces: quantity ≤ product.stockQuantity"]

    style J fill:#ffd700,stroke:#333,color:#000
    style K fill:#ffd700,stroke:#333,color:#000
```

### 7.3 Variant Generation Flow

```mermaid
flowchart LR
    A["Materials: [YG, WG, RG, S]"] --> C[Cartesian Product]
    B["Sizes: [16, 18, 20, 24]"] --> C
    C --> D["16 combinations"]
    D --> E["Generate SKUs:<br/>LAN-NEC-001-16-YELL<br/>LAN-NEC-001-16-WHIT<br/>..."]
    E --> F["Create variants<br/>stock = 0 each"]
    F --> G["rollupProductStock()<br/>Product.stock = 0"]
    G --> H["Admin sets stock<br/>per variant"]
    H --> I["rollupProductStock()<br/>Product.stock = 160"]
```

### 7.4 Cart Stock Validation Flow

```mermaid
flowchart TD
    A[Customer clicks Add to Cart] --> B{Product has variants?}
    B -->|Yes| C["maxStock = selectedVariant.stockQuantity"]
    B -->|No| D["maxStock = product.stockQuantity"]
    C --> E{Item already in cart?}
    D --> E
    E -->|Yes| F["newQty = Math.min(existing + added, maxStock)"]
    E -->|No| G["newQty = Math.min(requested, maxStock)"]
    F --> H[Update cart entry]
    G --> I[Create cart entry]
```

### 7.5 Product Status Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Product created

    DRAFT --> PENDING_APPROVAL : Staff submits
    DRAFT --> ACTIVE : Admin publishes (skip approval)

    PENDING_APPROVAL --> ACTIVE : Admin approves
    PENDING_APPROVAL --> DRAFT : Admin rejects

    ACTIVE --> INACTIVE : Hide from storefront

    INACTIVE --> ACTIVE : Re-activate
    INACTIVE --> DRAFT : Send back to draft

    ACTIVE --> DELETED : Soft delete
    INACTIVE --> DELETED : Soft delete
    DRAFT --> DELETED : Soft delete

    DELETED --> [*] : Terminal (no recovery)
```

---

## Quick Reference: Stock Rules Summary

| Rule | Description |
|------|-------------|
| **Non-variant product** | `Product.stockQuantity` is set directly by admin. This is the source of truth. |
| **Variant product** | `Product.stockQuantity` = SUM of all active variant `stockQuantity` values. Automatically maintained by `rollupProductStock()`. |
| **Variant generation** | All new variants start with `stockQuantity: 0`. Admin must set stock individually. |
| **Deactivated variant** | `isActive: false` variants are excluded from the rollup sum. Their stock doesn't count. |
| **Cart enforcement** | Quantity capped at `Math.min(requested, maxStock)`. `maxStock` comes from variant stock (variant products) or product stock (simple products). |
| **Order snapshot** | `OrderItem` stores `productName`, `unitPrice`, `variantAttributes` as frozen values at purchase time. |
| **Soft delete** | Products are never hard-deleted. `status: DELETED` is terminal. |
| **SKU uniqueness** | Enforced globally — no two products or variants can share a SKU. |
| **Admin UI** | Stock Quantity field is **disabled** when variants are enabled, with helper text: "Stock is managed per variant." |
