# Cart, orders and payment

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
