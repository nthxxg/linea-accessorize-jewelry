# Database

PostgreSQL, accessed through Prisma. The source of truth is [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma). This page explains its 36 tables in six groups.

How to read the diagrams: `PK` is the primary key, `FK` a foreign key, `UK` a unique value. Tables drawn without columns belong to another group. `createdAt` and `updatedAt` are left out.

## Accounts and activity

Customers, staff and admins share one table. The role decides what they can do.

| Model | Table | Purpose |
|---|---|---|
| `User` | `users` | Customer, staff or admin account. `passwordChangedAt` makes older access tokens invalid |
| `UserAddress` | `user_addresses` | Saved delivery addresses, at most 10 for each user |
| `RefreshToken` | `refresh_tokens` | Current sign-in session. A new sign-in deletes the old one |
| `PasswordResetToken` | `password_reset_tokens` | One-time link to reset a password. Only the hash of the token is saved (`tokenHash`); the old column `token` is no longer filled |
| `EmailVerificationToken` | `email_verification_tokens` | One-time link to verify an email address. Also saved as `tokenHash` |
| `Notification` | `notifications` | Message inside the account, for example a new order or low stock |
| `AuditLog` | `audit_logs` | Who changed what, and sign-in events |

```mermaid
erDiagram
    User ||--o{ UserAddress : "userId"
    User ||--o{ RefreshToken : "userId"
    User ||--o{ PasswordResetToken : "userId"
    User ||--o{ EmailVerificationToken : "userId"
    User ||--o{ Notification : "userId"
    User |o--o{ AuditLog : "userId"
    User {
        String id PK
        String email UK
        String username UK
        String passwordHash
        String firstName
        String lastName
        String phone
        String avatarUrl
        String avatarId
        Role role
        Boolean isActive
        DateTime emailVerifiedAt
        DateTime passwordChangedAt
    }
    UserAddress {
        String id PK
        String userId FK
        String recipientName
        String phone
        String province
        Int provinceCode
        String district
        Int districtCode
        String ward
        Int wardCode
        String addressDetail
        Boolean isDefault
    }
    RefreshToken {
        String id PK
        String token UK
        String userId FK
        DateTime expiresAt
    }
    PasswordResetToken {
        String id PK
        String token UK
        String tokenHash UK
        String userId FK
        DateTime expiresAt
        DateTime usedAt
    }
    EmailVerificationToken {
        String id PK
        String token UK
        String tokenHash UK
        String userId FK
        DateTime expiresAt
        DateTime usedAt
    }
    Notification {
        String id PK
        String userId FK
        NotificationType type
        String title
        String message
        String linkUrl
        Boolean isRead
    }
    AuditLog {
        String id PK
        String userId FK
        String action
        String entity
        String entityId
        String details
        String ipAddress
    }
```

## Catalogue

A product has its own materials and sizes. A variant is one combination of them, with its own SKU, price and stock.

| Model | Table | Purpose |
|---|---|---|
| `Category` | `categories` | Product category. Can have a parent. An inactive category hides its products |
| `Product` | `products` | Product with price, sale price, cost price, stock and status |
| `ProductImage` | `product_images` | Image of a product, and optionally of one variant or one material |
| `ProductVariant` | `product_variants` | Combination of material and size that can be sold |
| `ProductVariantAttribute` | `product_variant_attributes` | Name and value pairs that describe a variant |
| `Material` | `materials` | Materials offered for one product, with a colour for the swatch |
| `Size` | `sizes` | Sizes offered for one product |
| `Review` | `reviews` | Rating from 1 to 5 with a comment, once for each user and product |
| `WishlistItem` | `wishlist_items` | Product saved by a customer |

```mermaid
erDiagram
    Category |o--o{ Category : "parentId"
    Category ||--o{ Product : "categoryId"
    Product ||--o{ ProductImage : "productId"
    ProductVariant |o--o{ ProductImage : "variantId"
    Material |o--o{ ProductImage : "materialId"
    Product ||--o{ ProductVariant : "productId"
    ProductVariant ||--o{ ProductVariantAttribute : "variantId"
    Product ||--o{ Material : "productId"
    Product ||--o{ Size : "productId"
    Product ||--o{ Review : "productId"
    User ||--o{ Review : "userId"
    User ||--o{ WishlistItem : "userId"
    Product ||--o{ WishlistItem : "productId"
    Category {
        String id PK
        String name
        String slug UK
        String description
        String imageUrl
        String parentId FK
        Int displayOrder
        Boolean isActive
    }
    Product {
        String id PK
        String name
        String slug UK
        String description
        String shortDescription
        String categoryId FK
        Decimal price
        Decimal discountPrice
        Decimal costPrice
        String sku UK
        String barcode
        Int stockQuantity
        Int minStockLevel
        Decimal weight
        ProductStatus status
        Boolean isFeatured
        Boolean hasVariants
        String metaTitle
        String metaDescription
    }
    ProductImage {
        String id PK
        String productId FK
        String variantId FK
        String materialId FK
        String url
        String publicId
        String altText
        Boolean isPrimary
        Int displayOrder
    }
    ProductVariant {
        String id PK
        String productId FK
        String sku UK
        String barcode
        Decimal price
        Decimal discountPrice
        Decimal costPrice
        Int stockQuantity
        Decimal weight
        Boolean isActive
    }
    ProductVariantAttribute {
        String id PK
        String variantId FK
        String name
        String value
    }
    Material {
        String id PK
        String productId FK
        String value
        String label
        String colorHex
        Int displayOrder
        Boolean isActive
    }
    Size {
        String id PK
        String productId FK
        String value
        String unit
        Int displayOrder
        Boolean isActive
    }
    Review {
        String id PK
        String productId FK
        String userId FK
        Int rating
        String comment
        String_list images
        Boolean isVerifiedPurchase
        Boolean isReported
        String reportReason
        String reportDetails
        DateTime reportedAt
        Boolean reportDismissed
    }
    WishlistItem {
        String id PK
        String userId FK
        String productId FK
    }
```

## Cart, orders and payment

An order keeps a copy of names, prices and address, so later changes to a product do not change past orders.

| Model | Table | Purpose |
|---|---|---|
| `CartItem` | `cart_items` | Cart of a signed-in customer. The cart of a guest stays in the browser |
| `Order` | `orders` | Order with address, totals and status. A guest order has `guestEmail` and no user |
| `OrderItem` | `order_items` | Product, options and price at the time of purchase |
| `OrderStatusHistory` | `order_status_history` | Every status change: from, to, by whom, and a note |
| `Payment` | `payments` | One payment for each order. `refundedAt` is set when an admin confirms the refund of a cancelled order |
| `VNPayLog` | `vnpay_logs` | Every message received from VNPay, also the invalid ones |
| `Voucher` | `vouchers` | Discount code with type, value, dates and limits |
| `VoucherUsage` | `voucher_usages` | Which customer used a voucher on which order |
| `VoucherCategory` | `voucher_categories` | Categories that a voucher is limited to. Not checked yet (LQ-64) |
| `VoucherProduct` | `voucher_products` | Products that a voucher is limited to. Not checked yet (LQ-64) |

```mermaid
erDiagram
    User ||--o{ CartItem : "userId"
    Product ||--o{ CartItem : "productId"
    ProductVariant |o--o{ CartItem : "variantId"
    User |o--o{ Order : "userId"
    Voucher |o--o{ Order : "voucherId"
    Order ||--o{ OrderItem : "orderId"
    Product ||--o{ OrderItem : "productId"
    ProductVariant |o--o{ OrderItem : "variantId"
    Order ||--o{ OrderStatusHistory : "orderId"
    User |o--o{ OrderStatusHistory : "changedBy"
    Order ||--o| Payment : "orderId"
    Payment |o--o{ VNPayLog : "paymentId"
    Voucher ||--o{ VoucherUsage : "voucherId"
    User ||--o{ VoucherUsage : "userId"
    Order ||--o| VoucherUsage : "orderId"
    Voucher ||--o{ VoucherCategory : "voucherId"
    Category ||--o{ VoucherCategory : "categoryId"
    Voucher ||--o{ VoucherProduct : "voucherId"
    Product ||--o{ VoucherProduct : "productId"
    CartItem {
        String id PK
        String userId FK
        String productId FK
        String variantId FK
        Int quantity
    }
    Order {
        String id PK
        String orderCode UK
        String userId FK
        String guestEmail
        Decimal subtotal
        Decimal discountAmount
        Decimal shippingFee
        Decimal totalAmount
        String voucherId FK
        String recipientName
        String recipientPhone
        String shippingProvince
        String shippingDistrict
        String shippingWard
        String shippingAddress
        OrderStatus status
        String notes
        String internalNotes
        String trackingNumber
        DateTime deliveredAt
    }
    OrderItem {
        String id PK
        String orderId FK
        String productId FK
        String variantId FK
        String productName
        String productSlug
        String productImage
        String variantAttributes
        Int quantity
        Decimal unitPrice
        Decimal costPrice
        Decimal totalPrice
    }
    OrderStatusHistory {
        String id PK
        String orderId FK
        OrderStatus fromStatus
        OrderStatus toStatus
        String note
        String changedBy FK
    }
    Payment {
        String id PK
        String orderId FK, UK
        PaymentMethod method
        PaymentStatus status
        Decimal amount
        String transactionId
        DateTime paidAt
        DateTime refundedAt
    }
    VNPayLog {
        String id PK
        String paymentId FK
        String vnpTxnRef
        String vnpTransactionNo
        String vnpResponseCode
        String vnpAmount
        Json rawQuery
        Boolean signatureValid
        VNPayLogEndpoint endpoint
        VNPayLogAction action
        String rspCode
        String rspMessage
    }
    Voucher {
        String id PK
        String code UK
        VoucherType type
        Decimal value
        Decimal minOrderValue
        Decimal maxDiscount
        Int usageLimit
        Int usageLimitPerUser
        Int usedCount
        DateTime validFrom
        DateTime validTo
        Boolean isActive
        Boolean isPublic
    }
    VoucherUsage {
        String id PK
        String voucherId FK
        String userId FK
        String orderId FK, UK
        DateTime usedAt
    }
    VoucherCategory {
        String id PK
        String voucherId FK
        String categoryId FK
    }
    VoucherProduct {
        String id PK
        String voucherId FK
        String productId FK
    }
```

## Returns

| Model | Table | Purpose |
|---|---|---|
| `ReturnRequest` | `return_requests` | Request to return an order: reason, evidence, refund amount and status |
| `ReturnStatusHistory` | `return_status_history` | Every status change of a return request |

```mermaid
erDiagram
    Order ||--o{ ReturnRequest : "orderId"
    User ||--o{ ReturnRequest : "userId"
    ReturnRequest ||--o{ ReturnStatusHistory : "returnRequestId"
    User |o--o{ ReturnStatusHistory : "changedBy"
    ReturnRequest {
        String id PK
        String orderId FK
        String userId FK
        String reason
        String_list evidence
        ReturnStatus status
        String adminNotes
        Decimal refundAmount
        String refundMethod
        String processedBy
        DateTime processedAt
    }
    ReturnStatusHistory {
        String id PK
        String returnRequestId FK
        ReturnStatus fromStatus
        ReturnStatus toStatus
        String note
        String changedBy FK
    }
```

## Stock and purchasing

`InventoryTransaction` is the history of all stock changes: goods received, orders, returns and manual corrections.

| Model | Table | Purpose |
|---|---|---|
| `Supplier` | `suppliers` | Company that delivers goods |
| `GoodsReceiptNote` | `goods_receipt_notes` | Goods receipt: draft, confirmed or rejected |
| `GoodsReceiptNoteItem` | `goods_receipt_note_items` | Line of a goods receipt: quantity ordered, quantity received and unit cost |
| `InventoryTransaction` | `inventory_transactions` | One stock change, with its type and its source |

```mermaid
erDiagram
    Supplier ||--o{ GoodsReceiptNote : "supplierId"
    User ||--o{ GoodsReceiptNote : "staffId"
    User |o--o{ GoodsReceiptNote : "confirmedById"
    User |o--o{ GoodsReceiptNote : "rejectedById"
    GoodsReceiptNote ||--o{ GoodsReceiptNoteItem : "grnId"
    Product ||--o{ GoodsReceiptNoteItem : "productId"
    ProductVariant |o--o{ GoodsReceiptNoteItem : "variantId"
    Product ||--o{ InventoryTransaction : "productId"
    ProductVariant |o--o{ InventoryTransaction : "variantId"
    Supplier |o--o{ InventoryTransaction : "supplierId"
    User |o--o{ InventoryTransaction : "staffId"
    GoodsReceiptNote |o--o{ InventoryTransaction : "grnId"
    Order |o--o{ InventoryTransaction : "orderId"
    OrderItem |o--o{ InventoryTransaction : "orderItemId"
    Supplier {
        String id PK
        String name
        String taxCode
        String address
        String phone
        String email
        String contactPerson
        String paymentTerms
        Boolean isActive
    }
    GoodsReceiptNote {
        String id PK
        String grnCode UK
        String supplierId FK
        String staffId FK
        GrnStatus status
        DateTime receiptDate
        String referenceNumber
        String notes
        Decimal totalCost
        DateTime confirmedAt
        String confirmedById FK
        DateTime rejectedAt
        String rejectedById FK
        String rejectedReason
    }
    GoodsReceiptNoteItem {
        String id PK
        String grnId FK
        String productId FK
        String variantId FK
        Int quantity
        Int receivedQuantity
        Decimal unitCost
    }
    InventoryTransaction {
        String id PK
        String productId FK
        String variantId FK
        InventoryType type
        Int quantity
        Decimal costPrice
        String reason
        String supplierId FK
        String staffId FK
        String grnId FK
        String orderId FK
        String orderItemId FK
    }
```

## Content and settings

These tables have no foreign keys, except the author of a blog post.

| Model | Table | Purpose |
|---|---|---|
| `Banner` | `banners` | Home page banner. Managed by admins but not shown in the shop yet |
| `BlogPost` | `blog_posts` | Blog post. The API exists, but the blog pages show fixed sample posts |
| `EmailTemplate` | `email_templates` | Subject and text of the emails that the system sends |
| `SystemSetting` | `system_settings` | Settings saved as key and value |

```mermaid
erDiagram
    User ||--o{ BlogPost : "authorId"
    Banner {
        String id PK
        String title
        String imageUrl
        String linkUrl
        Int displayOrder
        Boolean isActive
        DateTime startDate
        DateTime endDate
    }
    BlogPost {
        String id PK
        String title
        String slug UK
        String excerpt
        String content
        String coverImage
        String category
        String authorId FK
        BlogPostStatus status
        DateTime publishedAt
    }
    EmailTemplate {
        String id PK
        String name
        String slug UK
        String triggerEvent
        String subject
        String body
        Boolean isActive
    }
    SystemSetting {
        String id PK
        String key UK
        String value
    }
```

## Rules enforced by the database

| Rule | How |
|---|---|
| Stock never goes below 0 | Check constraints on `products` and `product_variants` |
| One review for each user and product | Unique (`productId`, `userId`) |
| A product is in a wishlist once | Unique (`userId`, `productId`) |
| A voucher is used at most once on an order | `VoucherUsage.orderId` is unique |
| One payment for each order | `Payment.orderId` is unique |

## Values that are not deleted

| What | How it is hidden |
|---|---|
| Product | Status `DELETED`, so past orders and reports still work |
| User | `isActive` is false |

## Changing the schema

Create a migration and keep the existing data. Run in `backend/`:

```bash
npx prisma migrate dev --name short_description
```

`npm run prisma:migrate:reset` deletes all data. Use it only on a local test database.
