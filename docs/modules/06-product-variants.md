# Module 06: Product Variants

## 1. Overview & Business Purpose

Transforms the product catalog from single-option items to true variant-based products. A jewelry piece (e.g., "Luna Bracelet") can have multiple variants by size, color, and material — each with its own SKU, price, stock quantity, and images.

## 2. Current State

**Existing code:**
- `backend/prisma/schema.prisma` — `Product` model has `color` (String?), `material` (String?), `sku` (String? @unique), `stockQuantity` (Int), `price` (Decimal)
- `src/pages/ProductDetail.tsx` — Product detail page (no variant selector)
- `src/pages/admin/AdminProducts.tsx` — Product CRUD (single color/material fields)
- `backend/src/services/productService.ts` — Product service (no variant logic)
- `src/stores/cartStore.ts` — Cart stores productId + quantity (no variant awareness)

**What's missing:**
- No `ProductVariant` model — color/material are simple strings
- No variant selection UI on storefront
- Cart and order items not variant-aware
- Inventory tracked at product level, not variant level

## 3. Workflow

```
Admin creates product
  └─> Defines variant options (e.g., Color: Gold/Silver, Size: S/M/L)
      └─> System generates variant combinations
          └─> Admin sets price, SKU, stock per variant
              └─> Customer selects variant on product page
                  └─> Cart stores variantId
                      └─> Order captures variant snapshot
```

## 4. Data Model

### New Models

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
  // Variant attributes stored as key-value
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
  name      String         // e.g., "Color", "Size", "Material"
  value     String         // e.g., "Gold", "M", "Sterling Silver"

  @@unique([variantId, name])
  @@map("product_variant_attributes")
}
```

### Modified Models
- `CartItem` — Add optional `variantId` field
- `OrderItem` — Add optional `variantId` field, snapshot variant attributes
- `InventoryTransaction` — Add optional `variantId` field
- `Product` — Keep `color`/`material` for backward compatibility; add `hasVariants` Boolean

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/products/:id/variants` | Public | List variants for a product |
| POST | `/products/:id/variants` | STAFF / ADMIN | Create variant |
| PUT | `/products/:id/variants/:variantId` | STAFF / ADMIN | Update variant |
| DELETE | `/products/:id/variants/:variantId` | ADMIN | Delete variant |
| POST | `/products/:id/variants/generate` | STAFF / ADMIN | Auto-generate combinations |

## 6. Frontend Components

- `src/components/product/VariantSelector.tsx` — Storefront variant picker (color swatches, size buttons)
- `src/components/admin/VariantManager.tsx` — Admin variant CRUD table within product form
- Update `src/pages/ProductDetail.tsx` — Integrate variant selector, update price/stock display
- Update `src/pages/admin/AdminProducts.tsx` — Add variant management tab
- Update `src/stores/cartStore.ts` — Track `variantId` alongside `productId`

## 7. Dependencies

- Migration strategy for existing products (keep working without variants)
- Inventory system updates to track stock at variant level

## 8. Priority

**Tier 2 — Core Commerce Gap.** Jewelry inherently has variants (sizes, metals, finishes). Critical for realistic product catalog. High complexity — impacts cart, orders, inventory, and product detail page.
