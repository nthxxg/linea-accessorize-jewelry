# 22 — Database Prisma Schema (TỐI QUAN TRỌNG)

> 🎯 **Mục tiêu:** Hiểu **toàn bộ database** của project. 36 model, 13 enum, các quan hệ chính. Khi cố vấn hỏi "model X có những field gì?", bạn trả lời được.
>
> 🔥 **Đây là chủ đề CHẮC CHẮN BỊ HỎI.**

---

## ⏱️ 5 phút hiểu nhanh

**Prisma** là ORM giúp em viết JavaScript thay vì SQL.

```
                    ┌──────────────────────────────┐
                    │   schema.prisma (860 dòng)   │
                    │                              │
                    │   - 13 enums                 │
                    │   - 36 models                │
                    │   - Relations + indexes      │
                    └──────────────┬───────────────┘
                                   │
                                   │ prisma generate
                                   ▼
                    ┌──────────────────────────────┐
                    │  @prisma/client (auto-gen)   │
                    │                              │
                    │   - TypeScript types         │
                    │   - Query builder            │
                    └──────────────┬───────────────┘
                                   │
                                   │ prisma migrate
                                   ▼
                    ┌──────────────────────────────┐
                    │   PostgreSQL Neon Cloud      │
                    │                              │
                    │   - 36 tables                │
                    │   - 18 migrations            │
                    └──────────────────────────────┘
```

**Workflow:**
1. Sửa `schema.prisma`.
2. Chạy `npm run prisma:migrate` → Prisma so diff schema cũ vs mới → sinh SQL migration → apply DB.
3. Tự động chạy `prisma generate` → update TypeScript types.

---

## 📋 Phần 1 — 13 Enums

**📁 `backend/prisma/schema.prisma:34-96`**

### 1. `Role` — Phân quyền user

```prisma
enum Role {
  CUSTOMER  // 👉 Khách hàng (default)
  STAFF     // 👉 Nhân viên (admin panel limited)
  ADMIN     // 👉 Quản trị (full access)
}
```

🔑 Hierarchy: ADMIN > STAFF > CUSTOMER.

### 2. `OrderStatus` — Vòng đời đơn hàng

```prisma
enum OrderStatus {
  PENDING           // Chờ xác nhận
  CONFIRMED         // Đã xác nhận (sau payment hoặc admin confirm COD)
  PACKAGING         // Đang đóng gói
  SHIPPING          // Đang giao
  DELIVERED         // Đã giao
  CANCELLED         // Đã huỷ
  RETURN_REQUESTED  // Khách yêu cầu trả hàng
  RETURNED          // Đã trả hàng xong
}
```

**Sơ đồ state machine:**

```
       ┌─────────┐    confirm     ┌──────────┐   pack    ┌────────────┐
       │ PENDING ├───────────────►│CONFIRMED ├──────────►│ PACKAGING  │
       └────┬────┘                └────┬─────┘           └─────┬──────┘
            │                          │                       │
            │ cancel                   │ cancel                │ ship
            ▼                          ▼                       ▼
       ┌──────────┐              ┌──────────┐           ┌──────────┐
       │CANCELLED │              │CANCELLED │           │ SHIPPING │
       └──────────┘              └──────────┘           └─────┬────┘
                                                              │ deliver
                                                              ▼
                                                        ┌──────────┐
                                                        │DELIVERED │
                                                        └─────┬────┘
                                                              │ user request return
                                                              ▼
                                                       ┌────────────────┐
                                                       │RETURN_REQUESTED│
                                                       └────────┬───────┘
                                                                │ admin approve + refund
                                                                ▼
                                                          ┌──────────┐
                                                          │ RETURNED │
                                                          └──────────┘
```

### 3. `PaymentMethod`

```prisma
enum PaymentMethod {
  COD            // Thanh toán khi nhận hàng
  VNPAY          // Cổng VNPay
  BANK_TRANSFER  // Chuyển khoản trực tiếp
}
```

### 4. `PaymentStatus`

```prisma
enum PaymentStatus {
  PENDING         // Chờ thanh toán
  PAID            // Đã thanh toán
  REFUND_PENDING  // Admin đã approve refund, chờ chuyển tiền
  FAILED          // Thanh toán fail
  REFUNDED        // Đã hoàn tiền
}
```

### 5. `ProductStatus` — Workflow phê duyệt sản phẩm

```prisma
enum ProductStatus {
  DRAFT             // Staff đang soạn thảo
  PENDING_APPROVAL  // Staff gửi, chờ admin duyệt
  ACTIVE            // Đã duyệt, hiện trên storefront
  INACTIVE          // Tạm ẩn (không xoá)
  DELETED           // Soft-delete (ẩn vĩnh viễn)
}
```

🔑 **Workflow:** DRAFT → PENDING_APPROVAL → ACTIVE (admin duyệt) → INACTIVE/DELETED (admin manual).

### 6-13. Các enums khác

```prisma
enum VoucherType {
  PERCENTAGE       // 10% off
  FIXED_AMOUNT     // 50,000 VND off
  FREE_SHIPPING    // Miễn phí ship
}

enum InventoryType {
  IMPORT           // Nhập kho
  EXPORT           // Xuất kho thủ công
  ADJUSTMENT       // Điều chỉnh
  ORDER_DEDUCT     // Trừ khi đặt hàng
  RETURN_ADD       // Hoàn khi return
}

enum NotificationType {
  ORDER_STATUS, NEW_ORDER, LOW_STOCK, PROMOTION, SYSTEM
}

enum VNPayLogEndpoint { IPN, RETURN }

enum VNPayLogAction {
  MARKED_PAID, DUPLICATE, AMOUNT_MISMATCH,
  INVALID_SIGNATURE, ORDER_NOT_FOUND, PAYMENT_FAILED,
  PAID_AFTER_CANCEL, DISPLAY_ONLY
}

enum ReturnStatus {
  PENDING, APPROVED, REJECTED, REFUND_PROCESSING, COMPLETED
}

enum GrnStatus {
  DRAFT, CONFIRMED, REJECTED
}

enum BlogPostStatus { DRAFT, PUBLISHED }
```

---

## 🗺️ Phần 2 — Sơ đồ quan hệ (ERD)

```
                          ┌─────────┐
                          │  User   │
                          └────┬────┘
        ┌──────────┬──────────┼──────────┬──────────┬─────────┐
        │          │          │          │          │         │
        ▼          ▼          ▼          ▼          ▼         ▼
   UserAddress  Order   CartItem  WishlistItem  Review  RefreshToken
        │          │
        │      ┌───┴───┐
        │      ▼       ▼
        │   OrderItem Payment─────┐
        │      │                  ▼
        │      ▼              VNPayLog
        │   Product
        │      │
        │      ├───────────────────┐
        │      ▼                   ▼
        │  ProductImage      ProductVariant
        │      │                   │
        │  Material            Attribute
        │      │
        │      ▼
        │   (linked to images)
        ▼
   Category (self-reference parent/children)
```

🔑 **Các nhóm chính:**

```
┌────────────────────────────────────────────────────────────────────┐
│  GROUP 1: FOUNDATION         GROUP 2: USER & AUTH                  │
│  - Category                  - User                                 │
│  - Material                  - UserAddress                          │
│  - Size                      - RefreshToken                         │
│  - Supplier                  - PasswordResetToken                   │
│                              - EmailVerificationToken               │
├────────────────────────────────────────────────────────────────────┤
│  GROUP 3: PRODUCT                                                  │
│  - Product                                                          │
│  - ProductImage                                                     │
│  - ProductVariant                                                   │
│  - ProductVariantAttribute                                          │
├────────────────────────────────────────────────────────────────────┤
│  GROUP 4: CART          GROUP 5: ORDER & PAYMENT                   │
│  - CartItem             - Voucher, VoucherUsage,                    │
│                           VoucherCategory, VoucherProduct           │
│                         - Order, OrderItem                          │
│                         - Payment, VNPayLog                         │
│                         - OrderStatusHistory                        │
├────────────────────────────────────────────────────────────────────┤
│  GROUP 6: REVIEW & WISHLIST  GROUP 7: INVENTORY                    │
│  - Review                    - InventoryTransaction                 │
│  - WishlistItem              - GoodsReceiptNote                     │
│                              - GoodsReceiptNoteItem                 │
├────────────────────────────────────────────────────────────────────┤
│  GROUP 8: SYSTEM                                                   │
│  - Banner, SystemSetting, AuditLog, Notification                    │
│  - EmailTemplate, ReturnRequest, ReturnStatusHistory, BlogPost     │
└────────────────────────────────────────────────────────────────────┘
```

---

## 📦 Phần 3 — Đọc Models then chốt

### 3.1 — `User` model

**📁 `schema.prisma:175-212`**

```prisma
model User {
  id                         String                   @id @default(cuid())
  email                      String                   @unique
  username                   String                   @unique
  passwordHash               String                   // 🔑 KHÔNG plaintext
  firstName                  String
  lastName                   String
  phone                      String?
  avatarUrl                  String?
  avatarId                   String?                  // 👉 Cloudinary public_id
  role                       Role                     @default(CUSTOMER)
  isActive                   Boolean                  @default(true)
  emailVerifiedAt            DateTime?                // 🔑 NULL = chưa verify

  // Relations
  addresses                  UserAddress[]
  refreshTokens              RefreshToken[]
  passwordResetTokens        PasswordResetToken[]
  emailVerificationTokens    EmailVerificationToken[]
  orders                     Order[]
  reviews                    Review[]
  wishlistItems              WishlistItem[]
  cartItems                  CartItem[]
  inventoryTransactions      InventoryTransaction[]   @relation("StaffTransactions")
  orderStatusHistories       OrderStatusHistory[]
  auditLogs                  AuditLog[]
  voucherUsages              VoucherUsage[]
  notifications              Notification[]
  returnRequests             ReturnRequest[]
  returnStatusHistories      ReturnStatusHistory[]
  goodsReceiptNotes          GoodsReceiptNote[]       @relation("GrnStaff")
  confirmedGoodsReceiptNotes GoodsReceiptNote[]       @relation("GrnConfirmer")
  rejectedGoodsReceiptNotes  GoodsReceiptNote[]       @relation("GrnRejecter")
  blogPosts                  BlogPost[]               @relation("BlogAuthor")

  createdAt                  DateTime                 @default(now())
  updatedAt                  DateTime                 @updatedAt

  @@map("users")  // 🔑 Tên bảng SQL = users (snake_case convention)
}
```

🔑 **Điểm cần lưu ý:**

| Field | Note |
|-------|------|
| `id` | CUID (Collision-resistant Unique ID) — chuỗi `clxxxxxxxxxxxxxxxxxxxxxx` |
| `email`, `username` | `@unique` — duplicate sẽ throw P2002 |
| `passwordHash` | Bao giờ chỉ lưu hash bcrypt, không plaintext |
| `phone?` | `?` = optional (nullable) |
| `emailVerifiedAt?` | NULL → chưa verify → block login |
| Nhiều relation `@relation("Name")` | Khi 1 user có **nhiều quan hệ với cùng 1 bảng** (vd: tạo GRN, duyệt GRN, từ chối GRN), phải đặt tên relation để Prisma phân biệt |

### 3.2 — `Product` model

**📁 `schema.prisma:271-312`**

```prisma
model Product {
  id                    String                 @id @default(cuid())
  name                  String
  slug                  String                 @unique          // 🔑 SEO-friendly URL
  description           String?
  shortDescription      String?
  categoryId            String
  category              Category               @relation(...)
  price                 Decimal                @db.Decimal(12, 2)  // 🔑 Lưu trữ chính xác tiền
  discountPrice         Decimal?               @db.Decimal(12, 2)
  costPrice             Decimal?               @db.Decimal(12, 2)  // 👉 Giá nhập (cho báo cáo lợi nhuận)
  sku                   String?                @unique
  barcode               String?
  stockQuantity         Int                    @default(0)
  minStockLevel         Int                    @default(5)        // 🔑 Cảnh báo low-stock
  weight                Decimal?               @db.Decimal(8, 2)
  status                ProductStatus          @default(DRAFT)
  isFeatured            Boolean                @default(false)
  hasVariants           Boolean                @default(false)    // 🔑 Có variant hay không
  metaTitle             String?
  metaDescription       String?

  // Relations
  materials             Material[]
  sizes                 Size[]
  images                ProductImage[]
  variants              ProductVariant[]
  orderItems            OrderItem[]
  reviews               Review[]
  wishlistItems         WishlistItem[]
  cartItems             CartItem[]
  inventoryTransactions InventoryTransaction[]
  grnItems              GoodsReceiptNoteItem[]
  voucherProducts       VoucherProduct[]

  createdAt             DateTime               @default(now())
  updatedAt             DateTime               @updatedAt

  @@index([categoryId])  // 🔑 Index để query theo category nhanh
  @@index([status])      // 🔑 Index để filter ACTIVE nhanh
  @@index([price])       // 🔑 Index để sort theo giá nhanh
  @@map("products")
}
```

🔑 **2 cấp stock:**

```
┌────────────────────────────────────────────────────────────────┐
│  CASE 1: Sản phẩm KHÔNG variant (hasVariants=false)            │
│                                                                │
│    Product.stockQuantity = 100                                 │
│    User mua → trừ trực tiếp Product.stockQuantity              │
├────────────────────────────────────────────────────────────────┤
│  CASE 2: Sản phẩm CÓ variant (hasVariants=true)                │
│                                                                │
│    Product.stockQuantity = 250 (tổng)                          │
│    ├─ ProductVariant{size:7}.stockQuantity = 80               │
│    ├─ ProductVariant{size:8}.stockQuantity = 100              │
│    └─ ProductVariant{size:9}.stockQuantity = 70               │
│                                                                │
│    User mua size 7 → trừ Variant.stockQuantity                 │
│    + rollup Product.stockQuantity                              │
└────────────────────────────────────────────────────────────────┘
```

🔑 **`@db.Decimal(12, 2)` — Tại sao không dùng Float?**
- Float không chính xác với money (`0.1 + 0.2 = 0.30000000000000004`).
- `Decimal(12, 2)` = số nguyên 12 chữ số, 2 sau dấu phẩy (vd: 1234567890.12).
- Khi Prisma trả về JS, có thể là Decimal object hoặc string — cần convert thành Number cho JSON.

### 3.3 — `Order` model

**📁 `schema.prisma:460-502`**

```prisma
model Order {
  id                    String                 @id @default(cuid())
  orderCode             String                 @unique  // 🔑 ORD-20260518-001
  userId                String?                          // 🔑 NULLABLE → guest checkout
  user                  User?                  @relation(...)
  guestEmail            String?                          // 🔑 Email guest
  
  // Pricing breakdown
  subtotal              Decimal                @db.Decimal(12, 2)
  discountAmount        Decimal                @default(0) @db.Decimal(12, 2)
  shippingFee           Decimal                @default(0) @db.Decimal(12, 2)
  totalAmount           Decimal                @db.Decimal(12, 2)
  
  // Voucher reference
  voucherId             String?
  voucher               Voucher?               @relation(...)
  
  // 🔑 SNAPSHOT shipping info (không link UserAddress)
  recipientName         String
  recipientPhone        String
  shippingProvince      String
  shippingDistrict      String
  shippingWard          String
  shippingAddress       String
  
  // Status & notes
  status                OrderStatus            @default(PENDING)
  notes                 String?
  internalNotes         String?
  trackingNumber        String?
  deliveredAt           DateTime?
  
  // Relations
  items                 OrderItem[]
  payment               Payment?               // 🔑 1-1, optional vì có thể chưa tạo Payment record
  statusHistory         OrderStatusHistory[]
  voucherUsage          VoucherUsage?
  returnRequests        ReturnRequest[]
  inventoryTransactions InventoryTransaction[]
  
  createdAt             DateTime               @default(now())
  updatedAt             DateTime               @updatedAt
  
  @@index([userId])
  @@index([status])
  @@index([createdAt])
  @@index([guestEmail])  // 🔑 Index để query guest order theo email (auto-claim)
  @@map("orders")
}
```

🔑 **Snapshot pattern (cực quan trọng!):**

Tại sao Order có cả `shippingProvince`, `shippingDistrict`, ... thay vì link `addressId` đến `UserAddress`?

**Lý do:**
- User có thể **đổi địa chỉ** hoặc **xoá địa chỉ** sau khi đặt hàng.
- Nếu link `addressId`, đơn cũ hiển thị địa chỉ MỚI hoặc bị null → sai.
- Snapshot = copy giá trị tại thời điểm đặt → đơn cũ luôn hiển thị đúng địa chỉ tại lúc đặt.

**So sánh:** Tiki, Shopee đều snapshot — order có address riêng, không link UserAddress.

### 3.4 — `OrderItem` model

**📁 `schema.prisma:504-525`**

```prisma
model OrderItem {
  id                    String                 @id @default(cuid())
  orderId               String
  order                 Order                  @relation(..., onDelete: Cascade)
  productId             String
  product               Product                @relation(...)
  variantId             String?
  variant               ProductVariant?        @relation(...)
  
  // 🔑 SNAPSHOT — không thay đổi theo product hiện tại
  productName           String                 // Tên SP tại thời điểm đặt
  productSlug           String?                // Slug để link "Mua lại"
  productImage          String?                // URL ảnh thumb tại thời điểm đặt
  variantAttributes     String?                // JSON: {"Size":"7","Material":"Vàng"}
  quantity              Int
  unitPrice             Decimal                @db.Decimal(12, 2)
  costPrice             Decimal?               @db.Decimal(12, 2)  // 🔑 Giá nhập (lợi nhuận)
  totalPrice            Decimal                @db.Decimal(12, 2)
  
  inventoryTransactions InventoryTransaction[]
  createdAt             DateTime               @default(now())
  
  @@map("order_items")
}
```

🔑 **Snapshot pattern (lý do quan trọng):**
- Admin sửa giá Product từ 1tr → 1.2tr.
- Đơn cũ vẫn hiển thị 1tr (giá khách đã trả).
- Nếu không snapshot, đơn cũ tự "update" giá → user khiếu nại.

### 3.5 — `Payment` model

**📁 `schema.prisma:527-542`**

```prisma
model Payment {
  id            String        @id @default(cuid())
  orderId       String        @unique          // 🔑 1-1 với Order
  order         Order         @relation(...)
  method        PaymentMethod
  status        PaymentStatus @default(PENDING)
  amount        Decimal       @db.Decimal(12, 2)
  transactionId String?                         // 🔑 vnp_TxnRef cho VNPay
  paidAt        DateTime?
  refundedAt    DateTime?                       // 🔑 Thời điểm admin xác nhận đã chuyển tiền hoàn
  vnpayLogs     VNPayLog[]
  
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  
  @@map("payments")
}
```

🔑 **`@unique` trên `orderId`** = quan hệ 1-1. Mỗi order có max 1 payment record.

### 3.6 — `VNPayLog` model (đặc biệt)

**📁 `schema.prisma:547-...`**

```prisma
model VNPayLog {
  id               String           @id @default(cuid())
  paymentId        String?                            // 🔑 Nullable: log kể cả khi order không tồn tại
  payment          Payment?         @relation(...)
  vnpTxnRef        String
  vnpTransactionNo String?
  vnpResponseCode  String?
  vnpAmount        Decimal?         @db.Decimal(12, 2)
  rawQuery         String                              // 🔑 Full query string từ VNPay
  signatureValid   Boolean
  endpoint         VNPayLogEndpoint                    // IPN hoặc RETURN
  action           VNPayLogAction                      // MARKED_PAID, DUPLICATE, INVALID_SIGNATURE, ...
  rspCode          String?
  rspMessage       String?
  
  createdAt        DateTime         @default(now())
  
  @@index([vnpTxnRef])
  @@index([paymentId])
  @@index([createdAt])
  @@map("vnpay_logs")
}
```

🔑 **Mục đích VNPayLog:**
- Log MỌI callback từ VNPay, kể cả khi:
  - Chữ ký invalid (attempted fraud).
  - Order không tồn tại (nhầm txnRef).
  - Duplicate (network retry).
  - Amount mismatch (tampering).
- Admin xem `/quan-tri/nhat-ky-vnpay` để debug.

---

## 🔗 Phần 4 — Quan hệ then chốt

### 4.1 — One-to-Many (1-N)

**Ví dụ: User có nhiều Order**

```prisma
model User {
  id     String  @id @default(cuid())
  orders Order[]   // 👉 Array side: 1 user → nhiều order
}

model Order {
  id     String  @id @default(cuid())
  userId String?
  user   User?   @relation(fields: [userId], references: [id])
  //          ▲
  //          Single side: 1 order → 1 user (hoặc null nếu guest)
}
```

🔑 **Pattern:**
- Side "many": `Order[]` — array.
- Side "one": foreign key field + `@relation` directive.

### 4.2 — One-to-One (1-1)

**Ví dụ: Order ↔ Payment**

```prisma
model Order {
  payment Payment?  // 👉 Optional — có thể chưa có Payment record
}

model Payment {
  orderId String @unique  // 🔑 UNIQUE constraint = đảm bảo 1-1
  order   Order  @relation(...)
}
```

### 4.3 — Many-to-Many (N-N)

**Ví dụ: Voucher ↔ Product qua VoucherProduct**

```prisma
model Voucher {
  applicableProducts VoucherProduct[]
}

model Product {
  voucherProducts VoucherProduct[]
}

// 🔑 Junction table
model VoucherProduct {
  voucherId String
  voucher   Voucher @relation(...)
  productId String
  product   Product @relation(...)
  
  @@unique([voucherId, productId])  // 🔑 Chống duplicate
}
```

🔑 **Tại sao tạo junction table thay vì native many-to-many?**
- Prisma có syntax `@@relation("name")` cho native N-N, nhưng:
- Junction table cho phép **thêm field** (vd: `assignedAt`, `assignedBy`).
- Dễ query "voucher A áp dụng cho product nào" qua `prisma.voucherProduct.findMany({ where: { voucherId } })`.

### 4.4 — Self-reference (Tree)

**Ví dụ: Category cha-con**

```prisma
model Category {
  id       String     @id @default(cuid())
  parentId String?
  parent   Category?  @relation("CategoryTree", fields: [parentId], references: [id])
  children Category[] @relation("CategoryTree")
  //                  ▲
  //                  💡 Phải đặt name "CategoryTree" để Prisma biết
  //                     parent + children là CÙNG 1 relation, không phải 2.
}
```

**Cây thực tế:**
```
Nhẫn (parent)
├─ Nhẫn cưới
├─ Nhẫn đính hôn
└─ Nhẫn nam

Vòng tay (parent)
├─ Vòng tay vàng
└─ Vòng tay bạc
```

---

## 📊 Phần 5 — Indexes và Performance

### Indexes em đã đặt

```prisma
model Product {
  @@index([categoryId])    // 🔑 Query theo category nhanh
  @@index([status])        // 🔑 Filter ACTIVE nhanh
  @@index([price])         // 🔑 Sort theo giá nhanh
}

model Order {
  @@index([userId])
  @@index([status])
  @@index([createdAt])
  @@index([guestEmail])    // 🔑 Auto-claim guest order
}

model VNPayLog {
  @@index([vnpTxnRef])
  @@index([paymentId])
  @@index([createdAt])
}
```

🔑 **Quy tắc đặt index:**
- Field xuất hiện trong `WHERE` clause thường xuyên → index.
- Field dùng `ORDER BY` → index.
- KHÔNG index quá nhiều — mỗi index làm `INSERT/UPDATE` chậm hơn.

### Unique constraints

```prisma
model User {
  email    String @unique
  username String @unique
}

model Product {
  slug String @unique
  sku  String? @unique  // 🔑 Nullable + unique = nhiều null cho phép
}

model Order {
  orderCode String @unique  // ORD-YYYYMMDD-XXX
}

// Composite unique
model Material {
  @@unique([productId, value])  // 🔑 1 product không có 2 material cùng value
}

model CartItem {
  @@unique([userId, productId, variantId])  // 🔑 1 cart entry per product+variant
}
```

---

## 🛠️ Phần 6 — Cách dùng Prisma trong code

### Query đơn giản

```typescript
// Tìm 1 user theo email
const user = await prisma.user.findUnique({
  where: { email: 'a@b.com' },
});

// Tìm nhiều (list)
const products = await prisma.product.findMany({
  where: { status: 'ACTIVE', categoryId: 'xxx' },
  orderBy: { createdAt: 'desc' },
  skip: 0,
  take: 10,
});

// Count
const total = await prisma.product.count({ where: { status: 'ACTIVE' } });
```

### Include relation

```typescript
const product = await prisma.product.findUnique({
  where: { slug },
  include: {
    category: true,               // 👉 1-1 hoặc N-1
    materials: true,              // 👉 1-N
    images: { orderBy: { displayOrder: 'asc' } },  // 👉 1-N + sort
    variants: {
      where: { isActive: true },
      include: { attributes: true },  // 👉 nested
    },
  },
});
```

### Create với nested relations

```typescript
const order = await prisma.order.create({
  data: {
    orderCode: 'ORD-20260518-001',
    userId: 'xxx',
    subtotal: 1000000,
    totalAmount: 1050000,
    // ...
    items: {                                  // 🔑 Nested create
      create: [
        { productId: 'p1', quantity: 1, unitPrice: 500000, ... },
        { productId: 'p2', quantity: 1, unitPrice: 500000, ... },
      ],
    },
    payment: {                                // 🔑 1-1 nested
      create: { method: 'VNPAY', amount: 1050000 },
    },
  },
  include: { items: true, payment: true },
});
```

### Transaction (atomic)

```typescript
await prisma.$transaction(async (tx) => {
  await tx.product.update({
    where: { id: 'p1' },
    data: { stockQuantity: { decrement: 1 } },  // 🔑 Atomic decrement
  });
  
  await tx.inventoryTransaction.create({
    data: { productId: 'p1', type: 'ORDER_DEDUCT', quantity: -1 },
  });
});
```

🔑 **Transaction = all-or-nothing.** Nếu bước 2 fail, bước 1 rollback.

### Update

```typescript
await prisma.user.update({
  where: { id: 'xxx' },
  data: { emailVerifiedAt: new Date() },
});

// Atomic increment
await prisma.voucher.update({
  where: { id: 'v1' },
  data: { usedCount: { increment: 1 } },
});
```

### Delete

```typescript
await prisma.refreshToken.delete({ where: { id: 'xxx' } });

await prisma.refreshToken.deleteMany({ where: { userId } });
```

---

## 📅 Phần 7 — Migration Timeline (18 migration)

```
2026-04-01  init                                    ← Khởi tạo schema
2026-04-03  migrate_material_size_to_product_scoped ← Material/Size thuộc Product
2026-04-05  add_order_fk_to_inventory_and_stock_check
2026-04-05  add_cost_price_to_order_item            ← Giá nhập cho profit calc
2026-04-08  add_address_location_codes              ← VN province/district codes
2026-04-09  add_delivered_at_to_order               ← Thời điểm giao hàng
2026-04-13  guest_checkout                          ← guestEmail trên Order
2026-04-23  add_grn_confirmed_by                    ← GRN workflow ADMIN confirm
2026-04-23  add_grn_reject_fields
2026-04-25  add_grn_received_quantity               ← GRN actual qty
2026-04-25  add_material_id_to_product_image        ← Image link to material
2026-05-04  extend_cancel_payment_refund            ← refundedAt
2026-05-05  add_order_item_product_slug             ← Snapshot slug cho reorder link
2026-05-06  add_guest_email_index                   ← Index guest order lookup
2026-05-06  add_voucher_is_public                   ← isPublic flag
2026-05-10  add_vnpay_log                           ← VNPay audit table
2026-05-12  add_return_status_history               ← Return audit log
```

🔑 **Quan sát:**
- 18 migration = lịch sử 6 tuần phát triển.
- Tên migration mô tả rõ thay đổi.
- Không có "init" v2 → migration luôn additive (không reset).

---

## 📌 Tóm tắt 5 ý chính

1. **36 model + 13 enum** chia 8 group (Foundation, User, Product, Cart, Order, Review, Inventory, System).
2. **Snapshot pattern** trong OrderItem + Order shipping fields — giữ data tại thời điểm đặt, không thay đổi.
3. **2 cấp stock**: `Product.stockQuantity` (no variant) hoặc `ProductVariant.stockQuantity` (có variant).
4. **N-N qua junction table** (VoucherProduct, VoucherCategory) — linh hoạt thêm field.
5. **Index trên field thường query** (`categoryId`, `status`, `createdAt`, `guestEmail`).

---

## ❓ Q&A cố vấn (30 câu)

### Nhóm A — Prisma cơ bản (10 câu)

#### 1. "Prisma là gì? Khác TypeORM/Sequelize thế nào?"

> Prisma là ORM (Object-Relational Mapper) thế hệ mới, schema-first:
> - **Schema-first**: định nghĩa schema 1 lần ở `schema.prisma`, code sinh tự động.
> - **Type-safe**: TypeScript types từ schema → autocomplete đầy đủ.
> - **Migration tool tốt**: `prisma migrate dev` so diff schema, sinh SQL.
>
> TypeORM/Sequelize cũ hơn, dùng decorator/class, type-safety yếu hơn.
>
> **So sánh thực tế:** Cal.com, Trigger.dev, Vercel storefront đều dùng Prisma.

#### 2. "Khác giữa `prisma migrate dev` và `prisma migrate deploy`?"

> - `prisma migrate dev` — dev environment. So diff schema, **prompt** đặt tên migration, apply DB, regenerate client. Có thể reset DB nếu cần.
> - `prisma migrate deploy` — production. Apply mọi migration pending lên DB, KHÔNG prompt, KHÔNG reset. Idempotent.

#### 3. "Prisma sinh gì khi `prisma generate`?"

> Sinh `@prisma/client` trong `node_modules/`:
> - TypeScript types cho mọi model + enum.
> - Query builder API: `prisma.user.findMany()`, `prisma.product.create()`.
> - JIT compile query → SQL.
>
> Sau khi sửa schema phải chạy lại để type-check không lỗi.

#### 4. "CUID là gì? Sao không dùng auto-increment ID?"

> CUID (Collision-resistant Unique ID) — chuỗi base36 ~25 ký tự, vd: `clxxxxxxxxxxxxxxxxxxxxxx`.
>
> Ưu điểm:
> - **Distributed-friendly** — sinh không cần coordinator.
> - **Không lộ thứ tự** — attacker không đoán được "đơn hàng tiếp theo có id".
> - **URL-safe** — không có ký tự đặc biệt.
>
> Auto-increment ID lộ thông tin (id=1234 → đoán được tổng số record).

#### 5. "Prisma có hỗ trợ raw SQL không?"

> Có:
> ```typescript
> await prisma.$queryRaw`SELECT * FROM users WHERE email = ${email}`
> ```
>
> Tagged template — Prisma tự escape `${email}` chống SQL injection. KHÔNG được concat string thường (`'SELECT WHERE email = ' + email`).

#### 6. "Em có dùng raw SQL ở chỗ nào không?"

> Hầu hết em dùng Prisma query builder. Chỉ vài chỗ aggregate phức tạp ở `reportService` (revenue by month, top selling) em dùng `$queryRaw` vì query đơn giản hơn.

#### 7. "Prisma chạy chậm — em optimize thế nào?"

> 4 cách:
> 1. **Add index** ở field hay query.
> 2. **Select cụ thể fields** thay vì lấy hết:
>    ```typescript
>    prisma.user.findMany({ select: { id: true, email: true } })
>    ```
> 3. **Pagination** — đừng `findMany()` không limit.
> 4. **Tránh N+1** — dùng `include` thay vì loop query.

#### 8. "Em có connection pooling không?"

> Có, qua `directUrl` trong schema. Neon Cloud có sẵn PgBouncer pooling.
> ```prisma
> datasource db {
>   provider  = "postgresql"
>   url       = env("DATABASE_URL")        // 🔑 Pooled URL
>   directUrl = env("DIRECT_URL")          // 🔑 Direct URL (cho migration)
> }
> ```

#### 9. "Schema 860 dòng — em có cảm thấy quá lớn không?"

> Có, em đã nghĩ tới việc tách. Prisma hỗ trợ multi-file schema (preview feature). Nếu mở rộng, em sẽ tách thành:
> - `schema/user.prisma`
> - `schema/product.prisma`
> - `schema/order.prisma`
>
> Capstone giữ 1 file để demo dễ.

#### 10. "Prisma có giới hạn gì?"

> 3 giới hạn:
> 1. **Window functions** — không hỗ trợ qua query builder (phải raw SQL).
> 2. **JSON path query** — limited.
> 3. **Recursive CTE** — không hỗ trợ.
>
> Project em không cần các tính năng này.

---

### Nhóm B — Schema design (10 câu)

#### 11. "Sao em chia ProductVariant riêng?"

> Product có thể có nhiều variant (kết hợp size + material). Nếu lưu trong Product:
> - Phải JSON array: `variants: [{size:7,material:'gold',stock:10}, ...]`.
> - Khó query: "Product nào còn variant size 7?".
> - Không atomic update stock từng variant.
>
> Tách bảng riêng → quan hệ 1-N rõ ràng, mỗi variant 1 row, query dễ.

#### 12. "Sao có cả Material/Size LẪN ProductVariant?"

> Đây là 2 concept khác nhau:
> - **Material/Size** = thuộc tính UI (swatch chọn màu, dropdown size). User click filter, image gallery change.
> - **ProductVariant** = SKU bán được (gold-size-7 vs gold-size-8 vs silver-size-7). Mỗi SKU có giá + stock riêng.
>
> Product có thể có Material + Size để hiển thị UI, nhưng KHÔNG có ProductVariant (single SKU). Hoặc có cả 3 nếu bán nhiều SKU.

#### 13. "OrderItem sao em snapshot productName? Lấy từ Product không được à?"

> Nếu lấy từ Product:
> - Admin đổi tên sản phẩm "Nhẫn vàng 14K" → "Ring 14K Gold" → đơn cũ hiển thị tên mới → user khiếu nại "tôi đặt Nhẫn vàng 14K mà".
> - Admin xoá sản phẩm → đơn cũ hiển thị NULL → broken.
>
> Snapshot tại thời điểm đặt = đơn cũ luôn đúng.
>
> **So sánh thực tế:** Shopee đơn cũ hiển thị tên product tại lúc mua, không thay đổi.

#### 14. "Soft delete là gì? Lợi ích?"

> Soft delete = đánh dấu `status: DELETED` thay vì `DELETE FROM`. Row vẫn tồn tại DB.
>
> Lợi ích:
> - Đơn cũ tham chiếu Product DELETED vẫn hiển thị được.
> - Có thể "restore" nếu admin nhỡ tay.
> - Audit trail không bị mất.
>
> Nhược: tốn storage. Nhưng disk cheap, data history quý.

#### 15. "Sao em snapshot tên user trong Order? Lấy từ User không được?"

> Em KHÔNG snapshot user info (vì user không thay đổi tên thường xuyên), nhưng em snapshot **address** trong Order. Address user có thể đổi/xoá → phải snapshot.

#### 16. "Voucher applyTo product/category sao em làm junction table?"

> Có 3 lý do:
> 1. **Tách concern** — Voucher table sạch sẽ, không có 50 product IDs.
> 2. **Easy query** — `SELECT * FROM voucher_products WHERE voucher_id = 'v1'`.
> 3. **Có thể thêm field** sau (vd: `assignedBy`, `priority`).
>
> Native N-N của Prisma không cho thêm field junction → em chọn explicit junction.

#### 17. "VoucherUsage có @@unique([orderId]) — sao?"

> Mỗi order chỉ có 1 voucher usage. Nếu user apply voucher A rồi đổi sang B, VoucherUsage cũ phải bị xoá trước khi tạo mới.
>
> Constraint này chống bug duplicate (vd: bug tạo VoucherUsage 2 lần do retry).

#### 18. "Cart sao có @@unique([userId, productId, variantId])?"

> Mỗi user có max 1 cart entry per product+variant.
>
> Vd: nếu thêm 1 nhẫn vàng cỡ 7, rồi thêm 1 nữa → KHÔNG tạo row mới, mà tăng `quantity = 2`.
>
> Lý do unique gồm cả `variantId`: nhẫn vàng cỡ 7 vs nhẫn vàng cỡ 8 là 2 cart entry khác nhau.

#### 19. "Sao có cả `VoucherUsage.usedAt` và `Voucher.usedCount`?"

> `VoucherUsage` là detailed log — mỗi lần dùng 1 row.
> `Voucher.usedCount` là cached counter — đếm nhanh không phải `COUNT(*)`.
>
> Khi tạo VoucherUsage, em đồng thời `usedCount: { increment: 1 }`. Trade-off: 2 chỗ phải đồng bộ. Nhưng query "voucher còn slot không" rất fast.

#### 20. "VNPayLog có nullable paymentId — sao?"

> Trường hợp VNPay gửi callback với `vnp_TxnRef` không khớp order nào (lỗi mạng, hoặc attacker fake):
> - Không tìm thấy Payment → KHÔNG link foreign key.
> - Vẫn cần log lại để debug fraud.
>
> `paymentId?` nullable cho phép log "orphan" callback.

---

### Nhóm C — Performance + Production (10 câu)

#### 21. "Index có ảnh hưởng INSERT/UPDATE không?"

> Có. Mỗi INSERT phải update tất cả index liên quan. Mỗi UPDATE field được index phải update index.
>
> Trade-off: read fast vs write slow. Em chỉ index field hay query (categoryId, status), không index field write-heavy (updatedAt).

#### 22. "Composite index khi nào dùng?"

> Khi query thường có **nhiều WHERE clause**:
> ```typescript
> prisma.product.findMany({
>   where: { categoryId: 'xxx', status: 'ACTIVE' }
> })
> ```
>
> Composite `[categoryId, status]` nhanh hơn 2 single index riêng (DB chỉ scan 1 index).
>
> Em CHƯA dùng composite, có thể optimize tương lai.

#### 23. "Em có pagination kiểu nào?"

> **Offset pagination**:
> ```typescript
> prisma.product.findMany({ skip: 20, take: 10 })
> ```
>
> Đơn giản nhưng SLOW với page sâu (skip 10000 phải scan 10000 row).
>
> Alternative: **Cursor pagination**:
> ```typescript
> prisma.product.findMany({ cursor: { id: lastId }, take: 10 })
> ```
>
> Em dùng offset cho admin (data nhỏ), cursor cho infinite scroll storefront (chưa implement).

#### 24. "N+1 query là gì?"

> Anti-pattern khi query database trong loop:
> ```typescript
> const orders = await prisma.order.findMany();
> for (const order of orders) {
>   const items = await prisma.orderItem.findMany({ where: { orderId: order.id } });
>   // ↑ N+1 query!
> }
> ```
>
> 100 order = 1 + 100 = 101 queries.
>
> **Fix**: dùng `include`:
> ```typescript
> prisma.order.findMany({ include: { items: true } });
> // 1 query với JOIN
> ```

#### 25. "Em có cache query nào không?"

> Backend KHÔNG cache (mỗi request hit DB). Frontend React Query cache 5 phút.
>
> Nếu scale, có thể thêm Redis cho:
> - Product list (cập nhật ít).
> - Category tree.
> - System settings.
>
> Capstone chưa cần.

#### 26. "Race condition stock — em xử lý thế nào?"

> Hiện tại em check stock TRƯỚC khi update:
> ```typescript
> if (product.stockQuantity < quantity) throw error;
> await tx.product.update({ data: { stockQuantity: { decrement: quantity } } });
> ```
>
> Vẫn có race: 2 user cùng đặt sản phẩm cuối, cả 2 đọc stock=1, cả 2 trừ → stock=-1.
>
> Mitigation hiện tại: dùng transaction (atomic update). Best fix: dùng `UPDATE WHERE stockQuantity >= ?` atomic SQL. Em chấp nhận edge case rất hiếm cho capstone.

#### 27. "Decimal vs Float — sao em chọn Decimal?"

> Float 0.1 + 0.2 = 0.30000000000000004 (floating point error). Tiền không thể có error 0.0000004đ.
>
> Decimal lưu chính xác. PostgreSQL `NUMERIC(12,2)` = 12 chữ số, 2 sau dấu phẩy.
>
> Trade-off: Decimal chậm hơn Float khi compute. Project em volume nhỏ, không vấn đề.

#### 28. "Sao em không dùng UUID v4 thay CUID?"

> UUID: `550e8400-e29b-41d4-a716-446655440000` (36 ký tự, có dấu gạch).
> CUID: `clxxxxxxxxxxxxxxxxxxxxxx` (25 ký tự, no dấu gạch).
>
> CUID ngắn hơn, sort được theo thời gian tạo. Cả 2 collision-resistant.
>
> Prisma default CUID, em giữ.

#### 29. "Migration order quan trọng không?"

> CỰC KỲ. Migration apply theo thứ tự timestamp folder. Nếu thay đổi order:
> - DB stuck ở state không-thể-restore.
> - Production lock 1 chỗ chờ migration hoàn.
>
> Em không bao giờ rename hoặc reorder migration đã commit.

#### 30. "Em có backup DB không?"

> Neon Cloud auto backup hằng ngày (free tier giữ 7 ngày).
>
> Capstone không cần custom backup. Production thật sẽ cần:
> - `pg_dump` định kỳ.
> - Lưu S3.
> - Test restore quy trình.

---

## 🔗 Cross-link

- [20 — Backend Express](./20-backend-express-typescript.md) — Express + Prisma client setup
- [21 — Routes Controllers Services](./21-routes-controllers-services.md) — cách Service dùng Prisma
- [51 — Order Transaction](./51-order-transaction.md) — transaction example chi tiết
- [30 — Auth JWT Flow](./30-auth-jwt-flow.md) — RefreshToken, PasswordResetToken models

> **Tiếp theo:** [`51-order-transaction.md`](./51-order-transaction.md) — Đặt hàng transaction chi tiết
