# Linea Jewelry — Consolidated Database Design

> **Authoritative source:** `backend/prisma/schema.prisma` (v1.1)
>
> This document consolidates the database schema from both `SYSTEM_ANALYSIS_EN.md § 4.1` and the Prisma schema into a single reference for ER diagram generation. Where the two sources differ, the Prisma schema wins — it covers all 10 tables from the analysis doc with richer fields and better normalization, plus 14 additional tables.

---

## Section A: Complete Table List

**24 models** organized into 8 domains, plus **8 enums**.

| # | Domain | Table (DB name) | Model |
|---|--------|-----------------|-------|
| 1 | Foundation | `categories` | Category |
| 2 | Foundation | `brands` | Brand |
| 3 | Foundation | `suppliers` | Supplier |
| 4 | User & Auth | `users` | User |
| 5 | User & Auth | `user_addresses` | UserAddress |
| 6 | User & Auth | `refresh_tokens` | RefreshToken |
| 7 | Product | `products` | Product |
| 8 | Product | `product_images` | ProductImage |
| 9 | Cart | `cart_items` | CartItem |
| 10 | Order & Payment | `vouchers` | Voucher |
| 11 | Order & Payment | `voucher_usages` | VoucherUsage |
| 12 | Order & Payment | `voucher_categories` | VoucherCategory |
| 13 | Order & Payment | `voucher_products` | VoucherProduct |
| 14 | Order & Payment | `orders` | Order |
| 15 | Order & Payment | `order_items` | OrderItem |
| 16 | Order & Payment | `payments` | Payment |
| 17 | Order & Payment | `order_status_history` | OrderStatusHistory |
| 18 | Review & Wishlist | `reviews` | Review |
| 19 | Review & Wishlist | `wishlist_items` | WishlistItem |
| 20 | Inventory | `inventory_transactions` | InventoryTransaction |
| 21 | System | `banners` | Banner |
| 22 | System | `system_settings` | SystemSetting |
| 23 | System | `audit_logs` | AuditLog |
| 24 | System | `notifications` | Notification |

---

## Section B: Schema Details

### 1. Category (`categories`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| name | String | No | — | |
| slug | String | No | — | **UNIQUE** |
| description | String | Yes | — | |
| imageUrl | String | Yes | — | |
| parentId | String | Yes | — | **FK → categories.id** |
| displayOrder | Int | No | `0` | |
| isActive | Boolean | No | `true` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 2. Brand (`brands`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| name | String | No | — | |
| slug | String | No | — | **UNIQUE** |
| logoUrl | String | Yes | — | |
| description | String | Yes | — | |
| isActive | Boolean | No | `true` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 3. Supplier (`suppliers`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| name | String | No | — | |
| taxCode | String | Yes | — | |
| address | String | Yes | — | |
| phone | String | Yes | — | |
| email | String | Yes | — | |
| contactPerson | String | Yes | — | |
| paymentTerms | String | Yes | — | |
| isActive | Boolean | No | `true` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 4. User (`users`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| email | String | No | — | **UNIQUE** |
| username | String | No | — | **UNIQUE** |
| passwordHash | String | No | — | |
| firstName | String | No | — | |
| lastName | String | No | — | |
| phone | String | Yes | — | |
| avatarUrl | String | Yes | — | |
| role | Role (enum) | No | `CUSTOMER` | |
| isActive | Boolean | No | `true` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 5. UserAddress (`user_addresses`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| userId | String | No | — | **FK → users.id** (CASCADE) |
| recipientName | String | No | — | |
| phone | String | No | — | |
| province | String | No | — | |
| district | String | No | — | |
| ward | String | No | — | |
| addressDetail | String | No | — | |
| isDefault | Boolean | No | `false` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 6. RefreshToken (`refresh_tokens`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| token | String | No | — | **UNIQUE** |
| userId | String | No | — | **FK → users.id** (CASCADE) |
| expiresAt | DateTime | No | — | |
| createdAt | DateTime | No | `now()` | |

### 7. Product (`products`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| name | String | No | — | |
| slug | String | No | — | **UNIQUE** |
| description | String | Yes | — | |
| shortDescription | String | Yes | — | |
| categoryId | String | No | — | **FK → categories.id** |
| brandId | String | Yes | — | **FK → brands.id** |
| price | Decimal(12,2) | No | — | |
| discountPrice | Decimal(12,2) | Yes | — | |
| costPrice | Decimal(12,2) | Yes | — | |
| sku | String | Yes | — | **UNIQUE** |
| barcode | String | Yes | — | |
| stockQuantity | Int | No | `0` | |
| minStockLevel | Int | No | `5` | |
| weight | Decimal(8,2) | Yes | — | |
| color | String | Yes | — | |
| material | String | Yes | — | |
| status | ProductStatus (enum) | No | `DRAFT` | |
| isFeatured | Boolean | No | `false` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

**Indexes:** `categoryId`, `brandId`, `status`, `price`

### 8. ProductImage (`product_images`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| productId | String | No | — | **FK → products.id** (CASCADE) |
| url | String | No | — | |
| altText | String | Yes | — | |
| isPrimary | Boolean | No | `false` | |
| displayOrder | Int | No | `0` | |
| createdAt | DateTime | No | `now()` | |

### 9. CartItem (`cart_items`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| userId | String | No | — | **FK → users.id** (CASCADE) |
| productId | String | No | — | **FK → products.id** |
| quantity | Int | No | `1` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

**Unique constraint:** `(userId, productId)`

### 10. Voucher (`vouchers`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| code | String | No | — | **UNIQUE** |
| type | VoucherType (enum) | No | — | |
| value | Decimal(12,2) | No | — | |
| minOrderValue | Decimal(12,2) | Yes | — | |
| maxDiscount | Decimal(12,2) | Yes | — | |
| usageLimit | Int | Yes | — | |
| usageLimitPerUser | Int | Yes | — | |
| usedCount | Int | No | `0` | |
| validFrom | DateTime | No | — | |
| validTo | DateTime | No | — | |
| isActive | Boolean | No | `true` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 11. VoucherUsage (`voucher_usages`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| voucherId | String | No | — | **FK → vouchers.id** |
| userId | String | No | — | **FK → users.id** |
| orderId | String | No | — | **FK → orders.id**, **UNIQUE** |
| usedAt | DateTime | No | `now()` | |

**Index:** `(voucherId, userId)`

### 12. VoucherCategory (`voucher_categories`) — Junction Table

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| voucherId | String | No | — | **FK → vouchers.id** (CASCADE) |
| categoryId | String | No | — | **FK → categories.id** |

**Unique constraint:** `(voucherId, categoryId)`

### 13. VoucherProduct (`voucher_products`) — Junction Table

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| voucherId | String | No | — | **FK → vouchers.id** (CASCADE) |
| productId | String | No | — | **FK → products.id** |

**Unique constraint:** `(voucherId, productId)`

### 14. Order (`orders`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| orderCode | String | No | — | **UNIQUE** |
| userId | String | No | — | **FK → users.id** |
| subtotal | Decimal(12,2) | No | — | |
| discountAmount | Decimal(12,2) | No | `0` | |
| shippingFee | Decimal(12,2) | No | `0` | |
| totalAmount | Decimal(12,2) | No | — | |
| voucherId | String | Yes | — | **FK → vouchers.id** |
| recipientName | String | No | — | |
| recipientPhone | String | No | — | |
| shippingProvince | String | No | — | |
| shippingDistrict | String | No | — | |
| shippingWard | String | No | — | |
| shippingAddress | String | No | — | |
| status | OrderStatus (enum) | No | `PENDING` | |
| notes | String | Yes | — | |
| internalNotes | String | Yes | — | |
| trackingNumber | String | Yes | — | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

**Indexes:** `userId`, `status`, `createdAt`

### 15. OrderItem (`order_items`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| orderId | String | No | — | **FK → orders.id** (CASCADE) |
| productId | String | No | — | **FK → products.id** |
| productName | String | No | — | Snapshot |
| productImage | String | Yes | — | Snapshot |
| quantity | Int | No | — | |
| unitPrice | Decimal(12,2) | No | — | Snapshot |
| totalPrice | Decimal(12,2) | No | — | |
| createdAt | DateTime | No | `now()` | |

### 16. Payment (`payments`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| orderId | String | No | — | **FK → orders.id**, **UNIQUE** |
| method | PaymentMethod (enum) | No | — | |
| status | PaymentStatus (enum) | No | `PENDING` | |
| amount | Decimal(12,2) | No | — | |
| transactionId | String | Yes | — | |
| paidAt | DateTime | Yes | — | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 17. OrderStatusHistory (`order_status_history`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| orderId | String | No | — | **FK → orders.id** (CASCADE) |
| fromStatus | OrderStatus (enum) | Yes | — | |
| toStatus | OrderStatus (enum) | No | — | |
| note | String | Yes | — | |
| changedBy | String | Yes | — | **FK → users.id** |
| createdAt | DateTime | No | `now()` | |

### 18. Review (`reviews`) — Junction Table (N:N)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| productId | String | No | — | **FK → products.id** |
| userId | String | No | — | **FK → users.id** |
| rating | Int | No | — | 1–5 stars |
| comment | String | Yes | — | |
| images | String[] | No | — | Array of URLs |
| isVerifiedPurchase | Boolean | No | `false` | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

**Unique constraint:** `(productId, userId)`

### 19. WishlistItem (`wishlist_items`) — Junction Table (N:N)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| userId | String | No | — | **FK → users.id** (CASCADE) |
| productId | String | No | — | **FK → products.id** |
| createdAt | DateTime | No | `now()` | |

**Unique constraint:** `(userId, productId)`

### 20. InventoryTransaction (`inventory_transactions`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| productId | String | No | — | **FK → products.id** |
| type | InventoryType (enum) | No | — | |
| quantity | Int | No | — | +in / −out |
| costPrice | Decimal(12,2) | Yes | — | |
| reason | String | Yes | — | |
| supplierId | String | Yes | — | **FK → suppliers.id** |
| staffId | String | Yes | — | **FK → users.id** |
| createdAt | DateTime | No | `now()` | |

**Indexes:** `productId`, `type`

### 21. Banner (`banners`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| title | String | Yes | — | |
| imageUrl | String | No | — | |
| linkUrl | String | Yes | — | |
| displayOrder | Int | No | `0` | |
| isActive | Boolean | No | `true` | |
| startDate | DateTime | Yes | — | |
| endDate | DateTime | Yes | — | |
| createdAt | DateTime | No | `now()` | |
| updatedAt | DateTime | No | auto | |

### 22. SystemSetting (`system_settings`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| key | String | No | — | **UNIQUE** |
| value | String | No | — | |

### 23. AuditLog (`audit_logs`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| userId | String | Yes | — | **FK → users.id** |
| action | String | No | — | |
| entity | String | No | — | |
| entityId | String | Yes | — | |
| details | String | Yes | — | JSON |
| ipAddress | String | Yes | — | |
| createdAt | DateTime | No | `now()` | |

**Indexes:** `userId`, `entity`, `createdAt`

### 24. Notification (`notifications`)

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|-------------|
| id | String (CUID) | No | `cuid()` | **PK** |
| userId | String | No | — | **FK → users.id** (CASCADE) |
| type | NotificationType (enum) | No | — | |
| title | String | No | — | |
| message | String | No | — | |
| linkUrl | String | Yes | — | |
| isRead | Boolean | No | `false` | |
| createdAt | DateTime | No | `now()` | |

**Indexes:** `(userId, isRead)`, `createdAt`

---

## Section C: All Relationships

### 1-to-1 Relationships (2)

| Parent | Child | FK Column | Constraint |
|--------|-------|-----------|------------|
| Order | Payment | `payments.orderId` | UNIQUE |
| Order | VoucherUsage | `voucher_usages.orderId` | UNIQUE |

### 1-to-N Relationships (24)

| Parent (1) | Child (N) | FK Column |
|------------|-----------|-----------|
| User | UserAddress | `user_addresses.userId` |
| User | RefreshToken | `refresh_tokens.userId` |
| User | Order | `orders.userId` |
| User | Review | `reviews.userId` |
| User | WishlistItem | `wishlist_items.userId` |
| User | CartItem | `cart_items.userId` |
| User | VoucherUsage | `voucher_usages.userId` |
| User | Notification | `notifications.userId` |
| User | AuditLog | `audit_logs.userId` |
| User | InventoryTransaction | `inventory_transactions.staffId` |
| User | OrderStatusHistory | `order_status_history.changedBy` |
| Category | Category (self-ref tree) | `categories.parentId` |
| Category | Product | `products.categoryId` |
| Brand | Product | `products.brandId` |
| Product | ProductImage | `product_images.productId` |
| Product | OrderItem | `order_items.productId` |
| Product | Review | `reviews.productId` |
| Product | WishlistItem | `wishlist_items.productId` |
| Product | CartItem | `cart_items.productId` |
| Product | InventoryTransaction | `inventory_transactions.productId` |
| Order | OrderItem | `order_items.orderId` |
| Order | OrderStatusHistory | `order_status_history.orderId` |
| Voucher | Order | `orders.voucherId` |
| Supplier | InventoryTransaction | `inventory_transactions.supplierId` |

### N-to-N Relationships (5) — Decomposed via Junction Tables

| Entity A | Entity B | Junction Table | Unique Constraint | Extra Columns |
|----------|----------|----------------|-------------------|---------------|
| Voucher | Category | **VoucherCategory** | `(voucherId, categoryId)` | — |
| Voucher | Product | **VoucherProduct** | `(voucherId, productId)` | — |
| User | Product (wishlist) | **WishlistItem** | `(userId, productId)` | `createdAt` |
| User | Product (cart) | **CartItem** | `(userId, productId)` | `quantity`, `createdAt`, `updatedAt` |
| User | Product (reviews) | **Review** | `(productId, userId)` | `rating`, `comment`, `images`, `isVerifiedPurchase`, timestamps |

---

## Section D: Enums Reference (8)

### Role
| Value | Description |
|-------|-------------|
| `CUSTOMER` | Default registered user |
| `STAFF` | Store employee |
| `ADMIN` | Full system access |

### OrderStatus
| Value | Description |
|-------|-------------|
| `PENDING` | Waiting for staff confirmation |
| `CONFIRMED` | Staff confirmed the order |
| `PACKAGING` | Being packaged in warehouse |
| `SHIPPING` | Handed to delivery courier |
| `DELIVERED` | Successfully delivered |
| `CANCELLED` | Cancelled by customer or staff |
| `RETURN_REQUESTED` | Customer requested a return |
| `RETURNED` | Return completed |

### PaymentMethod
| Value | Description |
|-------|-------------|
| `COD` | Cash on Delivery |
| `VNPAY` | VNPay payment gateway |
| `BANK_TRANSFER` | Direct bank transfer |

### PaymentStatus
| Value | Description |
|-------|-------------|
| `PENDING` | Awaiting payment |
| `PAID` | Payment received |
| `FAILED` | Payment failed |
| `REFUNDED` | Payment refunded |

### ProductStatus
| Value | Description |
|-------|-------------|
| `DRAFT` | Staff is still editing |
| `PENDING_APPROVAL` | Submitted, awaiting admin approval |
| `ACTIVE` | Approved and visible on storefront |
| `INACTIVE` | Temporarily hidden |
| `DELETED` | Soft-deleted |

### VoucherType
| Value | Description |
|-------|-------------|
| `PERCENTAGE` | e.g., 10% off |
| `FIXED_AMOUNT` | e.g., 50,000 VND off |
| `FREE_SHIPPING` | Waives shipping fee |

### InventoryType
| Value | Description |
|-------|-------------|
| `IMPORT` | Stock received from supplier |
| `EXPORT` | Manual stock removal |
| `ADJUSTMENT` | Physical inventory correction |
| `ORDER_DEDUCT` | Auto-deducted when order confirmed |
| `RETURN_ADD` | Stock restored from customer return |

### NotificationType
| Value | Description |
|-------|-------------|
| `ORDER_STATUS` | Order status changed (for customer) |
| `NEW_ORDER` | New order received (for staff/admin) |
| `LOW_STOCK` | Low stock alert (for staff/admin) |
| `PROMOTION` | Promotional notification (for customer) |
| `SYSTEM` | System-wide announcements |

---

## Section E: Relationship Constraints Explained

This section describes the business rules, cascade behaviors, optionality, and unique enforcement behind every foreign key relationship. Grouped by domain for readability.

### 1. User Domain

**User → UserAddress** (1:N, required FK, CASCADE delete)
A user may have zero or more saved addresses. Each address belongs to exactly one user (`userId` is required). Deleting a user cascades to all their addresses — addresses have no meaning without the user.

**User → RefreshToken** (1:N, required FK, CASCADE delete)
A user may have multiple active refresh tokens (e.g., logged in on several devices). Tokens are meaningless without the user, so deletion cascades. The `token` column has a UNIQUE constraint to prevent collision.

**User → CartItem** (1:N, required FK, CASCADE delete)
A user's shopping cart is the collection of their CartItem rows. Deleting a user removes their cart. The composite unique `(userId, productId)` ensures a user can only have one cart entry per product — quantity is adjusted instead of duplicating rows.

**User → WishlistItem** (1:N, required FK, CASCADE delete)
Same pattern as cart: one wishlist entry per user per product, enforced by `(userId, productId)` unique constraint. Cascade delete removes wishlisted items when the user is deleted.

**User → Order** (1:N, required FK, NO cascade)
A user may place many orders. `orders.userId` is required — every order has an owner. Orders are **not** cascade-deleted when a user is removed because order records are financial/legal documents that must be preserved for auditing.

**User → Review** (1:N, required FK, NO cascade)
A user may write many reviews. Reviews are preserved even if the user account is deactivated or deleted, to maintain product rating integrity. The composite unique `(productId, userId)` enforces **one review per user per product**.

**User → VoucherUsage** (1:N, required FK, NO cascade)
Tracks which vouchers a user has redeemed. Preserved independently of user deletion for financial audit. The composite index `(voucherId, userId)` supports per-user usage limit queries.

**User → Notification** (1:N, required FK, CASCADE delete)
Notifications are personal to a user. Deleting a user cascades to their notifications since they serve no purpose without the recipient. Indexed on `(userId, isRead)` for efficient "unread count" queries.

**User → AuditLog** (1:N, nullable FK, NO cascade)
`audit_logs.userId` is **nullable** — some system actions (cron jobs, migrations) have no associated user. Audit logs are never cascade-deleted; they are the permanent record of system activity.

**User → InventoryTransaction** (1:N via `staffId`, nullable FK, NO cascade)
`staffId` records which staff member performed the inventory action. Nullable because some transactions are automated (e.g., `ORDER_DEDUCT`). No cascade — inventory history is permanent.

**User → OrderStatusHistory** (1:N via `changedBy`, nullable FK, NO cascade)
`changedBy` records who changed the order status. Nullable for system-initiated transitions (e.g., auto-cancel after timeout). No cascade — status history is an immutable audit trail.

### 2. Product Domain

**Category → Product** (1:N, required FK, NO cascade)
Every product belongs to exactly one category (`categoryId` is required). Products are not cascade-deleted when a category is removed — the application should reassign or prevent deletion of non-empty categories.

**Brand → Product** (1:N, nullable FK, NO cascade)
`products.brandId` is **nullable** — a product *may* belong to a brand, but unbranded products are allowed. No cascade on brand deletion; products should be reassigned first.

**Product → ProductImage** (1:N, required FK, CASCADE delete)
A product can have multiple images with a `displayOrder` and one marked `isPrimary`. Images are meaningless without the product, so deletion cascades.

**Product → CartItem** (1:N, required FK, NO cascade)
`cart_items.productId` is required. Cart items reference the product but do not cascade on product deletion — the application should clear or warn about carts containing discontinued products.

**Product → WishlistItem** (1:N, required FK, NO cascade)
Same pattern as cart. Wishlist entries reference products without cascade.

**Product → OrderItem** (1:N, required FK, NO cascade)
Order items snapshot the product name, image, and price at time of purchase. The `productId` FK is kept for linkage, but order items must survive product deletion since they represent completed transactions.

**Product → Review** (1:N, required FK, NO cascade)
Reviews reference the product. No cascade — reviews are valuable aggregate data even if a product is discontinued.

**Product → InventoryTransaction** (1:N, required FK, NO cascade)
Every inventory transaction targets exactly one product. No cascade — inventory history is a permanent ledger.

### 3. Order Domain

**Order → OrderItem** (1:N, required FK, CASCADE delete)
An order contains one or more line items. If an order is deleted (e.g., admin purge), its items are deleted too since they have no standalone meaning.

**Order → Payment** (1:1, required FK, UNIQUE, NO cascade)
Each order has exactly one payment record, enforced by `payments.orderId` being UNIQUE. Payment records are not cascade-deleted — they are financial records that may need to outlive the order.

**Order → OrderStatusHistory** (1:N, required FK, CASCADE delete)
The status history tracks every transition (PENDING → CONFIRMED → SHIPPING → ...). Cascades with order deletion since history entries are meaningless without the order.

**Order → VoucherUsage** (1:1, required FK, UNIQUE, NO cascade)
Each order uses at most one voucher. `voucher_usages.orderId` is UNIQUE, creating a 1:1 relationship. No cascade — usage records support voucher analytics independently.

**Voucher → Order** (1:N, nullable FK, NO cascade)
`orders.voucherId` is **nullable** — most orders have no voucher. A voucher can be used on many orders (up to `usageLimit`). No cascade in either direction.

### 4. Voucher Domain

**Voucher → VoucherCategory** (1:N, required FK, CASCADE delete)
Junction table scoping a voucher to specific categories. Cascade delete ensures targeting rules are cleaned up when a voucher is removed. Unique `(voucherId, categoryId)` prevents duplicate entries.

**Voucher → VoucherProduct** (1:N, required FK, CASCADE delete)
Same pattern as VoucherCategory but for product-level targeting. Cascade delete with unique `(voucherId, productId)`.

**Voucher → VoucherUsage** (1:N, required FK, NO cascade)
Usage records track redemptions. Not cascade-deleted because they serve as a financial audit trail even after the voucher expires or is removed.

**Category → VoucherCategory** (1:N, required FK, NO cascade)
The category side of the junction. No cascade — removing a category should not silently alter voucher targeting rules; the application should handle this explicitly.

**Product → VoucherProduct** (1:N, required FK, NO cascade)
The product side of the junction. Same reasoning as Category → VoucherCategory.

### 5. Inventory Domain

**Product → InventoryTransaction** (1:N, required FK, NO cascade)
Every transaction adjusts stock for one product. The `type` enum (IMPORT, EXPORT, ADJUSTMENT, ORDER_DEDUCT, RETURN_ADD) determines direction. No cascade — the inventory ledger is permanent.

**Supplier → InventoryTransaction** (1:N, nullable FK, NO cascade)
`supplierId` is **nullable** — only IMPORT transactions reference a supplier. ADJUSTMENT and ORDER_DEDUCT transactions have no supplier. No cascade on supplier deletion.

**User → InventoryTransaction** (1:N via `staffId`, nullable FK, NO cascade)
Already described in the User domain section above. The `staffId` links the staff member who performed the transaction.

### 6. Category Tree (Self-Referential)

**Category → Category** (1:N, nullable FK, NO cascade)
`categories.parentId` is **nullable** — top-level categories have `parentId = NULL`. Child categories reference their parent, forming a tree (e.g., Jewelry → Necklaces → Pendant Necklaces). No cascade on parent deletion — the application must prevent deleting categories that have children, or reassign children first.

### 7. System Domain

**Banner** — Standalone table with no FK relationships. Banners are promotional images displayed on the storefront, managed independently.

**SystemSetting** — Standalone key-value store. No relationships. Used for app configuration (e.g., site name, maintenance mode).

**AuditLog** — Linked to User via nullable FK (described in User domain). Otherwise standalone. Indexed on `entity` and `createdAt` for efficient filtering.

**Notification** — Linked to User via required FK with CASCADE delete (described in User domain). Typed by `NotificationType` enum for filtering (order updates, low stock alerts, promotions, system announcements).

### Cascade Summary Table

| Parent | Child | onDelete |
|--------|-------|----------|
| User | UserAddress | **Cascade** |
| User | RefreshToken | **Cascade** |
| User | CartItem | **Cascade** |
| User | WishlistItem | **Cascade** |
| User | Notification | **Cascade** |
| Product | ProductImage | **Cascade** |
| Order | OrderItem | **Cascade** |
| Order | OrderStatusHistory | **Cascade** |
| Voucher | VoucherCategory | **Cascade** |
| Voucher | VoucherProduct | **Cascade** |
| All other FK relationships | — | **Restrict** (default) |

### Unique Constraint Summary

| Table | Unique Constraint | Business Rule |
|-------|-------------------|---------------|
| CartItem | `(userId, productId)` | One cart entry per product per user |
| WishlistItem | `(userId, productId)` | One wishlist entry per product per user |
| Review | `(productId, userId)` | One review per user per product |
| VoucherCategory | `(voucherId, categoryId)` | A voucher targets a category at most once |
| VoucherProduct | `(voucherId, productId)` | A voucher targets a product at most once |
| Payment | `orderId` (single-column UNIQUE) | One payment per order (1:1) |
| VoucherUsage | `orderId` (single-column UNIQUE) | One voucher redemption per order (1:1) |

---

## Section F: draw.io ER Diagram Guide

Practical guidance for creating a clear, professional ER diagram of this schema using [draw.io](https://app.diagrams.net/).

### Diagram Type & Shape Library

1. Open draw.io → click **+ More Shapes** (bottom-left panel)
2. Enable the **Entity Relation** shape library under "Software"
3. This gives you access to ERD-specific shapes: entity tables, crow's foot connectors, and relationship diamonds

### Table Representation

Use the **"Entity"** shape (or the built-in "ERD Table" from the Entity Relation library):

- **Header row:** Table name in bold (e.g., `users`)
- **Column rows:** List each column with PK/FK markers and data type
- Format: `🔑 id : String (CUID)` for PKs, `FK userId : String` for foreign keys
- Keep only important columns visible; collapse or omit audit fields (`createdAt`, `updatedAt`) for clarity

### Relationship Notation — Crow's Foot (IE)

draw.io supports Crow's Foot notation natively. Select a connector and set its endpoints:

| Symbol | Meaning | draw.io Endpoint |
|--------|---------|------------------|
| `──\|\|──` | Exactly one (mandatory) | ERone |
| `──\|o──` | Zero or one (optional) | ERzeroToOne |
| `──<──` | One or many | ERoneToMany |
| `──o<──` | Zero or many | ERzeroToMany |

**How to set endpoints:**
1. Draw a connector between two entities
2. Right-click the connector → **Edit Connection**
3. Or: select the connector, then in the **Format Panel** → **Style** tab, change `startFill`/`endFill` and line end markers
4. Alternatively, use the **Connection** dropdown on each end to pick ERD symbols

**Common patterns in this schema:**

| Relationship | Notation |
|-------------|----------|
| User `──\|\|──o<──` UserAddress | One user, zero or many addresses |
| Order `──\|\|──\|\|──` Payment | One order, exactly one payment |
| Product `──\|\|──o<──` ProductImage | One product, zero or many images |
| Category `──o\|──o<──` Category (self-ref) | Optional parent, zero or many children |
| User `──\|\|──o<──` Review `──o<──\|\|──` Product | N:N via junction |

### Layout Strategy

Arrange tables by domain cluster for visual clarity:

```
┌─────────────────────────────────────────────────────────┐
│                        TOP                               │
│     Voucher ─── VoucherCategory ─── Category (tree)     │
│        │                                                 │
│     VoucherProduct ─── VoucherUsage                     │
│                                                          │
├──────────────┬──────────────────┬────────────────────────┤
│    LEFT      │     CENTER       │       RIGHT            │
│              │                  │                         │
│  Category    │     User         │   Order                │
│  Brand       │     Product      │   OrderItem            │
│  Supplier    │                  │   Payment              │
│              │                  │   OrderStatusHistory   │
│              │                  │                         │
├──────────────┴──────────────────┴────────────────────────┤
│                       BOTTOM                             │
│   Banner    SystemSetting    AuditLog    Notification    │
│   WishlistItem    CartItem    Review    RefreshToken     │
│   UserAddress    ProductImage    InventoryTransaction    │
└─────────────────────────────────────────────────────────┘
```

- **Center:** `User` and `Product` — the most connected entities
- **Left cluster:** `Category`, `Brand`, `Supplier` — reference/lookup tables
- **Right cluster:** `Order`, `OrderItem`, `Payment`, `OrderStatusHistory` — transactional tables
- **Top:** `Voucher` + junction tables (`VoucherCategory`, `VoucherProduct`, `VoucherUsage`)
- **Bottom:** Standalone/simple tables (`Banner`, `SystemSetting`, `AuditLog`, `Notification`) and junction tables (`WishlistItem`, `CartItem`, `Review`)

### Color Coding by Domain

Apply header background colors to visually group tables by domain:

| Domain | Suggested Color | Tables |
|--------|----------------|--------|
| Foundation | Light blue (`#dae8fc`) | Category, Brand, Supplier |
| User & Auth | Light green (`#d5e8d4`) | User, UserAddress, RefreshToken |
| Product | Light yellow (`#fff2cc`) | Product, ProductImage |
| Cart | Light orange (`#fce5cd`) | CartItem |
| Order & Payment | Light red/pink (`#f8cecc`) | Order, OrderItem, Payment, OrderStatusHistory, Voucher, VoucherUsage, VoucherCategory, VoucherProduct |
| Review & Wishlist | Light purple (`#e1d5e7`) | Review, WishlistItem |
| Inventory | Light teal (`#d4edda`) | InventoryTransaction |
| System | Light gray (`#f5f5f5`) | Banner, SystemSetting, AuditLog, Notification |

### Junction Table Styling

- Make junction tables **visually smaller** than entity tables (fewer visible columns)
- Position them **between** the two entities they connect
- Use a slightly different style (e.g., dashed border or italic header) to distinguish them from full entities
- Junction tables in this schema: `VoucherCategory`, `VoucherProduct`, `WishlistItem`, `CartItem`, `Review`

### Step-by-Step Instructions

1. **Create a new diagram** at [app.diagrams.net](https://app.diagrams.net/)
2. **Enable the Entity Relation library:** Click **+ More Shapes** → check **Entity Relation** under Software → Apply
3. **Create entity tables:**
   - Drag an "Entity" shape onto the canvas for each table
   - Double-click to edit: add table name as header, list key columns
   - Apply domain color to the header (Format → Style → fillColor)
4. **Draw relationships:**
   - Use the connector tool to draw lines between related tables
   - Set crow's foot endpoints: select connector → Format Panel → Connection → choose ERD endpoint style
   - Label the connector with the FK column name if the diagram is not too crowded
5. **Arrange by domain clusters** following the layout strategy above
6. **Add a legend** in a corner explaining the crow's foot symbols and color coding
7. **Export:** File → Export as → PNG (for docs) or SVG (for scalable embedding)

### Tips for Clarity

- **Don't cross lines** — rearrange tables to minimize connector crossings
- **Use straight or orthogonal connectors** — right-click a connector → Style → Orthogonal for clean right-angle routing
- **Keep consistent sizing** — full entities should be the same width; junction tables can be narrower
- **Label ambiguous FKs** — e.g., the two User→InventoryTransaction relationships (`staffId`) and User→OrderStatusHistory (`changedBy`) should have labeled connectors
- **Show cardinality at both ends** — always set both the source and target endpoint symbols
- **Group visually** — use light background rectangles (no border) behind each domain cluster for extra clarity

---

## Verification Checklist

- [x] **24 models** listed (Section A)
- [x] **8 enums** documented (Section D)
- [x] **2 × 1:1** relationships: Order↔Payment, Order↔VoucherUsage
- [x] **24 × 1:N** relationships listed with FK columns
- [x] **5 × N:N** relationships with junction tables: VoucherCategory, VoucherProduct, WishlistItem, CartItem, Review
- [x] All column types, nullability, defaults, and constraints documented (Section B)
- [x] **Every FK relationship** from Section C has a narrative explanation in Section E
- [x] **CASCADE behaviors** match Prisma schema declarations (Section E cascade summary)
- [x] **Unique constraints** documented with business rules (Section E unique constraint summary)
- [x] **draw.io guide** covers notation, layout, color coding, and step-by-step usage (Section F)
