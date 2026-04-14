# Bảng Dữ Liệu Liên Quan Đến Mua Hàng — Linea Jewelry

## 1. Tổng Quan: Bảng Nào Bị Ảnh Hưởng Khi Khách Đặt Hàng?

Khi khách nhấn "Đặt Hàng" trên trang Checkout, backend thực hiện 1 Prisma transaction tác động tới **9 bảng** trong database:

```
                        TẠO MỚI                              CẬP NHẬT               XOÁ
                        =======                              ========               ===

                    +-- orders                          products                 cart_items
                    |     |                             (stockQuantity)          (SP đã mua)
                    +-- order_items                     product_variants
                    |                                   (stockQuantity)
                    +-- payments                        vouchers
                    |                                   (usedCount)
                    +-- order_status_history
                    |
                    +-- inventory_transactions
                    |
                    +-- voucher_usages (nếu dùng mã giảm giá)
```

**Thông tin quan trọng:**
- Tất cả thao tác diễn ra trong **1 transaction duy nhất** (all-or-nothing)
- Nếu bất kỳ bước nào fail (VD: hết hàng) → toàn bộ thao tác bị rollback, không có gì thay đổi
- File xử lý: `backend/src/services/orderService.ts` (dòng 25-257)

---

## 2. Chi Tiết Từng Bảng

### 2.1. Bảng `orders` — Đơn Hàng Chính

**Mục đích:** Lưu thông tin đơn hàng của khách. Mỗi lần khách nhấn "Đặt Hàng", 1 record mới được tạo.

**Các trường quan trọng:**

| Trường | Kiểu | Mô tả | Ví dụ |
|--------|------|-------|-------|
| `id` | String (cuid) | ID duy nhất | `cm5abc123def456` |
| `orderCode` | String (unique) | Mã đơn hàng hiển thị cho khách | `ORD-20260408-001` |
| `userId` | String? (FK → users) | ID khách đã có tài khoản (null nếu guest) | `cm5user789` hoặc `null` |
| `guestEmail` | String? | Email khách vãng lai (null nếu đã đăng nhập) | `guest@gmail.com` hoặc `null` |
| `subtotal` | Decimal(12,2) | Tạm tính (tổng giá SP trước ship + giảm giá) | `1200000.00` |
| `discountAmount` | Decimal(12,2) | Số tiền giảm giá (từ voucher) | `50000.00` |
| `shippingFee` | Decimal(12,2) | Phí vận chuyển | `30000.00` |
| `totalAmount` | Decimal(12,2) | Tổng cộng = subtotal + ship - discount | `1180000.00` |
| `voucherId` | String? (FK → vouchers) | Mã giảm giá đã áp dụng (nếu có) | `cm5voucher123` |
| `recipientName` | String | Tên người nhận | `Nguyễn Văn A` |
| `recipientPhone` | String | SĐT người nhận | `0912345678` |
| `shippingProvince` | String | Tỉnh/TP | `TP. Hồ Chí Minh` |
| `shippingDistrict` | String | Quận/Huyện | `Quận 1` |
| `shippingWard` | String | Phường/Xã | `Phường Bến Nghé` |
| `shippingAddress` | String | Địa chỉ cụ thể | `123 Lê Lợi` |
| `status` | Enum (OrderStatus) | Trạng thái hiện tại | `PENDING` |
| `notes` | String? | Ghi chú của khách | `Giao buổi sáng` |
| `trackingNumber` | String? | Mã vận đơn (staff điền sau) | `GHN123456` |
| `createdAt` | DateTime | Ngày tạo đơn | `2026-04-08T10:30:00Z` |

**Quan hệ:**
- 1 Order → nhiều OrderItem (1:N)
- 1 Order → 1 Payment (1:1)
- 1 Order → nhiều OrderStatusHistory (1:N)
- 1 Order → nhiều InventoryTransaction (1:N)
- 1 Order → 0 hoặc 1 VoucherUsage (1:1, optional)

**Ví dụ data thực tế (khách đã đăng nhập):**
```
{
  id: "cm5order001",
  orderCode: "ORD-20260408-001",
  userId: "cm5customer001",
  guestEmail: null,
  subtotal: 1200000.00,
  discountAmount: 50000.00,
  shippingFee: 30000.00,
  totalAmount: 1180000.00,
  status: "PENDING",
  recipientName: "Nguyễn Văn A",
  recipientPhone: "0912345678",
  shippingProvince: "TP. Hồ Chí Minh",
  shippingDistrict: "Quận 1",
  shippingWard: "Phường Bến Nghé",
  shippingAddress: "123 Lê Lợi",
  notes: "Giao buổi sáng",
  createdAt: "2026-04-08T10:30:00Z"
}
```

---

### 2.2. Bảng `order_items` — Chi Tiết Sản Phẩm Trong Đơn

**Mục đích:** Lưu thông tin từng sản phẩm trong đơn hàng. Mỗi SP = 1 record. Đơn có 3 SP = 3 records.

**Tại sao cần bảng riêng?**
- 1 đơn hàng có thể có nhiều SP → cần bảng 1:N
- Lưu giá tại thời điểm mua (snapshot) → dù giá SP thay đổi sau, đơn hàng vẫn giữ giá cũ
- Giống Shopee: khi bạn xem đơn hàng cũ, giá hiển thị là giá lúc mua, không phải giá hiện tại

**Các trường quan trọng:**

| Trường | Kiểu | Mô tả | Ví dụ |
|--------|------|-------|-------|
| `id` | String (cuid) | ID duy nhất | `cm5oi001` |
| `orderId` | String (FK → orders) | Đơn hàng cha | `cm5order001` |
| `productId` | String (FK → products) | SP gốc | `cm5product001` |
| `variantId` | String? (FK → product_variants) | Variant (nếu có) | `cm5variant001` |
| `productName` | String | **Snapshot** tên SP lúc mua | `Nhẫn Bạc Rose Gold` |
| `productImage` | String? | **Snapshot** ảnh SP | `https://res.cloudinary.com/...` |
| `variantAttributes` | String? (JSON) | **Snapshot** thuộc tính variant | `{"Size":"7","Material":"Rose Gold"}` |
| `quantity` | Int | Số lượng mua | `2` |
| `unitPrice` | Decimal(12,2) | Giá 1 SP (snapshot) | `600000.00` |
| `totalPrice` | Decimal(12,2) | = unitPrice × quantity | `1200000.00` |

**Tại sao lưu snapshot (productName, productImage, variantAttributes)?**
- Nếu admin đổi tên SP sau khi khách mua → đơn hàng vẫn hiện tên cũ
- Nếu admin xoá SP → đơn hàng vẫn hiện được thông tin
- Đây là best practice trong e-commerce: **dữ liệu đơn hàng không bao giờ bị ảnh hưởng bởi thay đổi SP sau này**

**Ví dụ data:**
```
{
  id: "cm5oi001",
  orderId: "cm5order001",
  productId: "cm5product001",
  variantId: "cm5variant001",
  productName: "Nhẫn Bạc Rose Gold",
  productImage: "https://res.cloudinary.com/abc/ring.jpg",
  variantAttributes: '{"Size":"7","Material":"Rose Gold"}',
  quantity: 2,
  unitPrice: 600000.00,
  totalPrice: 1200000.00
}
```

---

### 2.3. Bảng `payments` — Thông Tin Thanh Toán

**Mục đích:** Lưu thông tin thanh toán cho mỗi đơn hàng. Mỗi đơn có đúng 1 payment record (1:1).

**Các trường quan trọng:**

| Trường | Kiểu | Mô tả | Ví dụ (COD) |
|--------|------|-------|-------------|
| `id` | String (cuid) | ID | `cm5pay001` |
| `orderId` | String (unique, FK → orders) | Đơn hàng | `cm5order001` |
| `method` | Enum (PaymentMethod) | Phương thức | `COD` |
| `status` | Enum (PaymentStatus) | Trạng thái | `PENDING` |
| `amount` | Decimal(12,2) | Số tiền | `1180000.00` |
| `transactionId` | String? | Mã giao dịch (VNPay) | `null` (COD không có) |
| `paidAt` | DateTime? | Thời điểm thanh toán | `null` (chưa trả) |

**Giải thích trạng thái Payment cho COD:**
- Khi tạo đơn: `status = PENDING` (chưa trả tiền, vì là COD — trả khi nhận hàng)
- Khi admin xác nhận đã thu tiền: `status = PAID`, `paidAt = timestamp`
- Hoặc tự động khi đơn DELIVERED: cũng chuyển sang PAID

> Chi tiết vòng đời COD: xem file `docs/cod-payment-lifecycle.md`

---

### 2.4. Bảng `order_status_history` — Lịch Sử Thay Đổi Trạng Thái

**Mục đích:** Ghi lại mỗi lần trạng thái đơn hàng thay đổi. Giống "Activity Log" — ai đổi, lúc nào, từ trạng thái nào sang trạng thái nào.

**Tại sao cần bảng này?**
- Để admin biết đơn hàng đã trải qua những trạng thái nào
- Để khách hàng theo dõi tiến trình đơn hàng
- Để giải quyết tranh chấp: "Đơn của tôi được xác nhận lúc nào?"

**Các trường:**

| Trường | Kiểu | Mô tả | Ví dụ |
|--------|------|-------|-------|
| `id` | String | ID | `cm5osh001` |
| `orderId` | String (FK → orders) | Đơn hàng | `cm5order001` |
| `fromStatus` | Enum? | Trạng thái trước | `null` (ban đầu) |
| `toStatus` | Enum | Trạng thái sau | `PENDING` |
| `note` | String? | Ghi chú | `null` |
| `changedBy` | String? (FK → users) | Người thay đổi | `cm5customer001` |
| `createdAt` | DateTime | Thời điểm | `2026-04-08T10:30:00Z` |

**Ví dụ: Đơn hàng vừa tạo sẽ có 1 record:**
```
{
  fromStatus: null,
  toStatus: "PENDING",
  changedBy: "cm5customer001",   // Khách hàng tạo đơn
  createdAt: "2026-04-08T10:30:00Z"
}
```

---

### 2.5. Bảng `products` — Sản Phẩm (trường `stockQuantity`)

**Mục đích:** Lưu thông tin sản phẩm. Trường quan trọng nhất cho mua hàng: `stockQuantity`.

**Trường liên quan đến tồn kho:**

| Trường | Kiểu | Mô tả |
|--------|------|-------|
| `stockQuantity` | Int | Tổng tồn kho hiện tại |
| `minStockLevel` | Int (default: 5) | Ngưỡng cảnh báo hết hàng |
| `hasVariants` | Boolean | Có variant không? |

**Cách `stockQuantity` bị thay đổi khi đặt hàng:**

**Trường hợp 1: SP KHÔNG có variant (`hasVariants = false`)**
```
TRƯỚC: product.stockQuantity = 10
KHÁCH MUA 2 CÁI
SAU:   product.stockQuantity = 8    ← trừ trực tiếp
```
Code: `backend/src/services/orderService.ts` dòng 201-205

**Trường hợp 2: SP CÓ variant (`hasVariants = true`)**
```
TRƯỚC: product.stockQuantity = 15 (tổng của tất cả variant)
       variant_A.stockQuantity = 10
       variant_B.stockQuantity = 5

KHÁCH MUA 2 CÁI variant_A

SAU:   variant_A.stockQuantity = 8   ← trừ variant trước
       variant_B.stockQuantity = 5   ← không đổi
       product.stockQuantity = 13    ← ROLLUP = 8 + 5 = 13
```
Code: `backend/src/services/orderService.ts` dòng 186-200

**Rollup là gì?**
- `product.stockQuantity` = SUM của tất cả `variant.stockQuantity` (chỉ các variant active)
- Mỗi khi variant thay đổi → tính lại tổng và cập nhật product
- **Source of truth** (nguồn sự thật) là `variant.stockQuantity`, không phải `product.stockQuantity`

---

### 2.6. Bảng `product_variants` — Biến Thể Sản Phẩm

**Mục đích:** Mỗi variant là 1 phiên bản cụ thể của SP (VD: Nhẫn Bạc - Size 7 - Rose Gold).

**Trường liên quan đến tồn kho:**

| Trường | Kiểu | Mô tả | Ví dụ |
|--------|------|-------|-------|
| `id` | String | ID variant | `cm5var001` |
| `productId` | String (FK → products) | SP cha | `cm5product001` |
| `sku` | String (unique) | Mã kho | `RING-S7-RG` |
| `price` | Decimal | Giá gốc | `650000.00` |
| `discountPrice` | Decimal? | Giá khuyến mãi | `600000.00` |
| `stockQuantity` | Int | **Tồn kho của variant này** | `10` |
| `isActive` | Boolean | Đang bán? | `true` |

**Đây là bảng giữ SOURCE OF TRUTH về tồn kho** khi SP có variant. Khi khách mua 1 variant cụ thể, `stockQuantity` của variant ĐÓ bị trừ, sau đó rollup lên product.

---

### 2.7. Bảng `inventory_transactions` — Bản Ghi Xuất/Nhập Kho (AUDIT TRAIL)

**Mục đích:** Ghi lại MỌI thay đổi tồn kho. Đây là **bằng chứng** (audit trail) cho mỗi lần xuất/nhập kho.

**Tại sao cần bảng này? Tại sao không chỉ trừ stockQuantity thôi?**
- `stockQuantity` chỉ cho biết "hiện tại còn bao nhiêu" — không cho biết "tại sao"
- `inventory_transactions` trả lời: "Ai làm? Lúc nào? Vì lý do gì? Liên quan đơn hàng nào?"
- **Ví dụ thực tế:** Admin hỏi "Tại sao SP này chỉ còn 3 cái?" → Query inventory_transactions → Thấy: 10 nhập kho, 5 bán, 2 hoàn trả = còn 3

**Các trường:**

| Trường | Kiểu | Mô tả | Ví dụ |
|--------|------|-------|-------|
| `id` | String | ID | `cm5invtx001` |
| `productId` | String (FK → products) | SP | `cm5product001` |
| `variantId` | String? (FK → product_variants) | Variant (nếu có) | `cm5var001` |
| `type` | Enum (InventoryType) | Loại giao dịch | `ORDER_DEDUCT` |
| `quantity` | Int | Số lượng (âm = xuất, dương = nhập) | `-2` |
| `reason` | String? | Lý do | `Order ORD-20260408-001` |
| `orderId` | String? (FK → orders) | Đơn hàng liên quan | `cm5order001` |
| `orderItemId` | String? (FK → order_items) | OrderItem liên quan | `cm5oi001` |
| `staffId` | String? (FK → users) | Người thực hiện | `cm5customer001` |
| `createdAt` | DateTime | Thời điểm | `2026-04-08T10:30:00Z` |

**Các loại InventoryType:**
| Loại | Mô tả | Quantity |
|------|-------|----------|
| `IMPORT` | Nhập hàng từ nhà cung cấp | Dương (+) |
| `EXPORT` | Xuất hàng thủ công | Âm (-) |
| `ADJUSTMENT` | Điều chỉnh thủ công | Dương hoặc Âm |
| `ORDER_DEDUCT` | **Trừ kho khi khách mua** | Âm (-) |
| `RETURN_ADD` | Hoàn kho khi trả hàng | Dương (+) |

**Ví dụ khi khách mua 2 cái variant:**
```
{
  productId: "cm5product001",
  variantId: "cm5var001",
  type: "ORDER_DEDUCT",
  quantity: -2,                       ← SỐ ÂM = XUẤT KHO
  reason: "Order ORD-20260408-001",
  orderId: "cm5order001",
  orderItemId: "cm5oi001",
  staffId: "cm5customer001",
  createdAt: "2026-04-08T10:30:00Z"
}
```

---

### 2.8. Bảng `cart_items` — Giỏ Hàng (BỊ XOÁ SAU KHI MUA)

**Mục đích:** Lưu giỏ hàng của khách trên server (cho người đã đăng nhập).

**Các trường:**

| Trường | Kiểu | Mô tả |
|--------|------|-------|
| `id` | String | ID |
| `userId` | String (FK → users) | Khách hàng |
| `productId` | String (FK → products) | SP |
| `variantId` | String? (FK → product_variants) | Variant |
| `quantity` | Int | Số lượng |

**Unique constraint:** `[userId, productId, variantId]` — 1 khách chỉ có 1 record cho mỗi SP+variant.

**Khi đặt hàng (khách đã đăng nhập):** Các cart_items chứa SP đã mua bị **XOÁ** (`orderService.ts`):
```typescript
if (userId) {
  await tx.cartItem.deleteMany({
    where: { userId, OR: input.items.map(i => ({ productId: i.productId, variantId: i.variantId ?? null })) }
  });
}
```

**Khi đặt hàng (khách vãng lai / guest):** Bước xoá cart_items **bỏ qua hoàn toàn** — guest không có DB cart, giỏ hàng của họ chỉ nằm trong `localStorage` trình duyệt và sẽ bị frontend tự clear sau khi order thành công.

**Lưu ý:** Chỉ xoá SP đã mua. Nếu khách có 5 SP trong giỏ nhưng chỉ mua 3, 2 SP còn lại vẫn giữ.

---

### 2.9. Bảng `vouchers` + `voucher_usages` — Mã Giảm Giá

**Mục đích:** Lưu mã giảm giá và theo dõi ai đã dùng mã nào.

**Bảng `vouchers`:**

| Trường | Kiểu | Mô tả | Ví dụ |
|--------|------|-------|-------|
| `code` | String (unique) | Mã giảm giá | `WELCOME10` |
| `type` | Enum | Loại giảm | `PERCENTAGE` |
| `value` | Decimal | Giá trị | `10` (= 10%) |
| `minOrderValue` | Decimal? | Đơn tối thiểu | `500000.00` |
| `maxDiscount` | Decimal? | Giảm tối đa | `100000.00` |
| `usageLimit` | Int? | Giới hạn tổng | `100` |
| `usageLimitPerUser` | Int? | Giới hạn mỗi khách | `1` |
| `usedCount` | Int | Đã dùng bao nhiêu lần | `15` |

**Khi đặt hàng với voucher:**
1. `voucher.usedCount` tăng lên 1 (VD: 15 → 16)
2. Tạo record mới trong `voucher_usages`

**Bảng `voucher_usages`:**
```
{
  voucherId: "cm5voucher001",
  userId: "cm5customer001",
  orderId: "cm5order001",        ← 1:1 với đơn hàng
  usedAt: "2026-04-08T10:30:00Z"
}
```

---

## 3. Trọng Tâm: Cách Xác Định Sản Phẩm Đã Bị Trừ Tồn Kho

### Ví dụ cụ thể: Khách mua 2 chiếc "Nhẫn Bạc Rose Gold Size 7"

**TRƯỚC KHI MUA:**

```
Bảng products:
+------------------+-------------------+----------------+
| id               | name              | stockQuantity  |
+------------------+-------------------+----------------+
| cm5product001    | Nhẫn Bạc          | 15             |
+------------------+-------------------+----------------+

Bảng product_variants:
+------------------+----------------+------------+----------------+
| id               | productId      | sku        | stockQuantity  |
+------------------+----------------+------------+----------------+
| cm5var001        | cm5product001  | RING-S7-RG | 10             |  ← Size 7 Rose Gold
| cm5var002        | cm5product001  | RING-S8-SV | 5              |  ← Size 8 Silver
+------------------+----------------+------------+----------------+

Bảng inventory_transactions: (chưa có record mới)
```

**KHÁCH MUA 2 CÁI variant cm5var001 (Size 7 Rose Gold):**

Backend chạy trong transaction (`orderService.ts` dòng 186-219):
1. Trừ `cm5var001.stockQuantity`: 10 → **8** (trừ 2)
2. Rollup: `cm5product001.stockQuantity` = SUM(active variants) = 8 + 5 = **13**
3. Tạo InventoryTransaction record

**SAU KHI MUA:**

```
Bảng products:
+------------------+-------------------+----------------+
| id               | name              | stockQuantity  |
+------------------+-------------------+----------------+
| cm5product001    | Nhẫn Bạc          | 13             |  ← từ 15 giảm xuống 13
+------------------+-------------------+----------------+

Bảng product_variants:
+------------------+----------------+------------+----------------+
| id               | productId      | sku        | stockQuantity  |
+------------------+----------------+------------+----------------+
| cm5var001        | cm5product001  | RING-S7-RG | 8              |  ← từ 10 giảm xuống 8
| cm5var002        | cm5product001  | RING-S8-SV | 5              |  ← KHÔNG ĐỔI
+------------------+----------------+------------+----------------+

Bảng inventory_transactions: (1 record mới)
+------------------+----------------+----------------+--------------+------------------------+--------------+
| productId        | variantId      | type           | quantity     | reason                 | orderId      |
+------------------+----------------+----------------+--------------+------------------------+--------------+
| cm5product001    | cm5var001      | ORDER_DEDUCT   | -2           | Order ORD-20260408-001 | cm5order001  |
+------------------+----------------+----------------+--------------+------------------------+--------------+
```

### Cách đọc dữ liệu để xác nhận trừ kho:

**Cách 1:** So sánh `stockQuantity` trước và sau
- `product_variants.stockQuantity` giảm từ 10 → 8 ✓
- `products.stockQuantity` giảm từ 15 → 13 ✓

**Cách 2:** Query `inventory_transactions`
```sql
SELECT * FROM inventory_transactions 
WHERE productId = 'cm5product001' 
  AND type = 'ORDER_DEDUCT';
```
→ Trả về record với `quantity = -2`, `reason = "Order ORD-20260408-001"` ✓

**Cách 3:** Query ngược từ đơn hàng
```sql
SELECT it.* FROM inventory_transactions it
JOIN orders o ON it.orderId = o.id
WHERE o.orderCode = 'ORD-20260408-001';
```
→ Cho biết đơn hàng này đã trừ những SP nào, bao nhiêu ✓

---

## 4. Mối Quan Hệ Giữa Các Bảng (ER Diagram)

```
users
  |
  |---(1:N)--- orders
  |              |---(1:N)--- order_items -----------(N:1)--- products
  |              |              |                               |---(1:N)--- product_variants
  |              |              +---(N:1)--- product_variants
  |              |
  |              |---(1:1)--- payments
  |              |
  |              |---(1:N)--- order_status_history
  |              |
  |              |---(1:N)--- inventory_transactions ---(N:1)--- products
  |              |                                     ---(N:1)--- product_variants
  |              |
  |              +---(1:1)--- voucher_usages ----------(N:1)--- vouchers
  |
  +---(1:N)--- cart_items ---(N:1)--- products
                           ---(N:1)--- product_variants
```

**Đọc:**
- `users` → `orders`: 1 khách có nhiều đơn hàng
- `orders` → `order_items`: 1 đơn có nhiều SP
- `orders` → `payments`: 1 đơn có đúng 1 thanh toán (1:1)
- `orders` → `order_status_history`: 1 đơn có nhiều lần đổi trạng thái
- `orders` → `inventory_transactions`: 1 đơn có nhiều record trừ kho (mỗi SP = 1 record)
- `cart_items`: bị XOÁ sau khi đặt hàng thành công

---

## 5. Tại Sao Cần Từng Bảng? Giải Thích Mục Đích

| Bảng | Tại sao cần? | Nếu không có thì sao? |
|------|-------------|----------------------|
| `orders` | Lưu đơn hàng với tổng tiền, địa chỉ, trạng thái | Không biết khách đặt gì, giao đi đâu |
| `order_items` | Tách biệt từng SP trong đơn, lưu snapshot giá | Không biết đơn có những SP nào, giá bao nhiêu lúc mua |
| `payments` | Theo dõi thanh toán riêng biệt (method, status, paidAt) | Không biết khách đã trả tiền chưa, trả bằng cách nào |
| `order_status_history` | Ghi lại quá trình xử lý đơn | Không biết ai thay đổi trạng thái, lúc nào, tại sao |
| `inventory_transactions` | **Audit trail** — bằng chứng mọi thay đổi tồn kho | Không thể giải thích tại sao tồn kho thay đổi, không thể đối soát |
| `cart_items` | Lưu giỏ hàng trên server (sync giữa các thiết bị) | Giỏ hàng mất khi đổi máy, không đồng bộ |
| `vouchers` | Quản lý mã giảm giá | Không có khuyến mãi |
| `voucher_usages` | Giới hạn số lần dùng voucher mỗi khách | Khách dùng voucher vô hạn |

**So sánh thực tế:**
- **Shopee/Tiki** cũng tách riêng `orders`, `order_items`, `payments` — đây là **chuẩn ngành e-commerce**
- Tách `order_items` khỏi `orders` là **normalization** (chuẩn hoá dữ liệu) — tránh trùng lặp, dễ query
- `inventory_transactions` giống **sổ sách kế toán** — mỗi dòng là 1 bút toán, tổng cộng phải khớp với tồn kho hiện tại

---

## 6. Trả Lời Câu Hỏi Giảng Viên: "Trường Nào, Bảng Nào Xác Nhận Khách Đã Đặt Hàng?"

> **Câu hỏi:** *"Nhìn vào database, trường nào trong bảng nào mô tả thuộc tính chứng tỏ một khách hàng đã đặt hàng?"*

### Câu trả lời ngắn gọn

| Bảng | Trường | Ý nghĩa |
|------|--------|---------|
| `orders` | `id` | **Bản thân sự tồn tại của 1 row = 1 đơn hàng đã được tạo** |
| `orders` | `status` | Trạng thái đơn hàng. `PENDING` = vừa đặt, chưa xử lý |
| `orders` | `userId` | Khách đã đăng nhập (null nếu là guest) |
| `orders` | `guestEmail` | Email khách vãng lai (null nếu đã đăng nhập) |
| `orders` | `orderCode` | Mã đơn hiển thị với khách (`ORD-20260414-001`) |
| `orders` | `createdAt` | Thời điểm đơn được tạo |

### Giải thích chi tiết

**Câu hỏi "khách đã đặt hàng chưa?" được trả lời bằng cách đếm row trong bảng `orders`:**

```sql
-- Cách 1: Khách đã đăng nhập — tìm theo userId
SELECT COUNT(*) FROM orders WHERE userId = 'cm5customer001';
-- Kết quả: 3 → khách này đã đặt 3 đơn hàng

-- Cách 2: Khách vãng lai — tìm theo guestEmail  
SELECT COUNT(*) FROM orders WHERE guestEmail = 'guest@gmail.com';
-- Kết quả: 1 → khách này đã đặt 1 đơn hàng (không cần tài khoản)

-- Cách 3: Lấy danh sách đơn hàng của 1 khách đăng nhập
SELECT orderCode, status, totalAmount, createdAt
FROM orders
WHERE userId = 'cm5customer001'
ORDER BY createdAt DESC;
```

**Trường `status` trong bảng `orders` — vòng đời đơn hàng:**

```
PENDING          ← Vừa đặt hàng. Đây là trạng thái ban đầu, luôn là trạng thái
   ↓                đầu tiên khi row được tạo trong transaction
CONFIRMED        ← Admin/Staff xác nhận đơn
   ↓
PACKAGING        ← Đang đóng gói
   ↓
SHIPPING         ← Đang giao hàng
   ↓
DELIVERED        ← Đã giao thành công
```

Các trường hợp đặc biệt:
- `CANCELLED` — đơn bị huỷ (từ PENDING hoặc CONFIRMED)
- `RETURN_REQUESTED` — khách yêu cầu trả hàng (từ DELIVERED)
- `RETURNED` — đã hoàn hàng xong

**Khi đặt hàng, trường `status` luôn bắt đầu ở `PENDING`** — được ghi rõ trong code:
```typescript
// backend/src/services/orderService.ts
const order = await tx.order.create({
  data: {
    status: 'PENDING',  // ← luôn là PENDING khi mới tạo
    ...
  }
});
```

### Phân biệt khách đăng nhập và khách vãng lai (Guest)

Sau khi triển khai tính năng **"Đặt hàng không cần đăng nhập"**, bảng `orders` có thể chứa cả 2 loại:

```
Bảng orders — ví dụ dữ liệu thực:

+------------------+--------------------+------------------+-------------------+---------+
| orderCode        | userId             | guestEmail       | recipientName     | status  |
+------------------+--------------------+------------------+-------------------+---------+
| ORD-20260414-001 | cm5user001         | null             | Nguyễn Văn A      | PENDING | ← khách đăng nhập
| ORD-20260414-002 | null               | guest@gmail.com  | Trần Thị B        | PENDING | ← khách vãng lai
| ORD-20260414-003 | cm5user002         | null             | Lê Văn C          | SHIPPED |
+------------------+--------------------+------------------+-------------------+---------+

Quy tắc:
  userId ≠ null  AND  guestEmail = null  →  khách đã đăng nhập
  userId = null  AND  guestEmail ≠ null  →  khách vãng lai (guest checkout)
```

**Trả lời tóm gọn cho giảng viên:**
> *"Trong bảng `orders`, sự xuất hiện của 1 record mới = 1 đơn hàng đã được đặt. Trường `status = 'PENDING'` xác nhận đơn vừa được tạo. Trường `userId` (khi ≠ null) hoặc `guestEmail` (khi ≠ null) xác định ai đã đặt. Trường `createdAt` ghi lại thời điểm đặt hàng."*

---

## 7. Toàn Bộ Business Logic Khi Khách Nhấn "Đặt Hàng" — Step by Step

**File xử lý:** `backend/src/services/orderService.ts`, hàm `createOrder()`

**Tất cả 8 bước dưới đây xảy ra trong 1 Prisma transaction duy nhất (all-or-nothing):**

```
Khách bấm [Đặt hàng]
     │
     ▼
Frontend → POST /api/orders  (có hoặc không có Authorization header)
     │
     ▼
Backend: optionalAuth middleware
     ├── Có token hợp lệ → req.user = { userId, email, role }
     └── Không có token  → req.user = undefined (guest)
     │
     ▼
orderController.createOrder()
     │  userId = req.user?.userId ?? null
     │
     ▼
orderService.createOrder(userId, input) ─── BẮT ĐẦU TRANSACTION ───
```

### Bước 1 — Validate sản phẩm và kiểm tra tồn kho

```typescript
// Với MỖI sản phẩm trong đơn:
const product = await tx.product.findUnique({ where: { id: item.productId } });
if (!product || product.status !== 'ACTIVE') → throw lỗi "SP không khả dụng"

if (product.hasVariants) {
  variant = await tx.productVariant.findFirst({ where: { id: item.variantId, isActive: true } });
  if (variant.stockQuantity < item.quantity) → throw lỗi "Không đủ hàng"
} else {
  if (product.stockQuantity < item.quantity) → throw lỗi "Không đủ hàng"
}
```

**Bảng liên quan:** `products`, `product_variants`
**Hành động:** Chỉ đọc (SELECT), chưa ghi gì

---

### Bước 2 — Tạo mã đơn hàng (orderCode)

```typescript
const orderCode = await generateOrderCode();
// Kết quả: "ORD-20260414-001" (ngày hôm nay + số thứ tự)
```

**Logic tạo mã:** Đọc đơn hàng cuối cùng trong ngày → tăng số thứ tự lên 1. Ví dụ nếu đã có `ORD-20260414-005` → tạo `ORD-20260414-006`.

---

### Bước 3 — Tính tiền

```typescript
// Với mỗi SP:
const unitPrice = variant?.discountPrice ?? variant?.price ?? product.discountPrice ?? product.price;
const totalPrice = unitPrice * quantity;
subtotal += totalPrice;

shippingFee = input.shippingFee ?? 0;
discountAmount = 0;  // sẽ tính ở bước 4 nếu có voucher
totalAmount = subtotal + shippingFee - discountAmount;
```

**Không có bảng nào bị ghi ở bước này — chỉ tính toán trong memory.**

---

### Bước 4 — Kiểm tra và áp dụng voucher (nếu có)

```typescript
if (input.voucherCode) {
  const voucher = await tx.voucher.findUnique({ where: { code: input.voucherCode } });
  // Kiểm tra: isActive, ngày hết hạn, usageLimit (tổng), usageLimitPerUser (chỉ với user đã đăng nhập)
  
  if (voucher.type === 'PERCENTAGE') discountAmount = subtotal * voucher.value / 100;
  if (voucher.type === 'FIXED_AMOUNT') discountAmount = voucher.value;
  if (voucher.type === 'FREE_SHIPPING') discountAmount = shippingFee;
  
  totalAmount = subtotal + shippingFee - discountAmount;
  voucherId = voucher.id;
}
```

**Bảng đọc:** `vouchers`, `voucher_usages`
**Chưa ghi bảng nào ở bước này**

---

### Bước 5 — Tạo order record, order items, payment, status history (1 lần ghi duy nhất)

Đây là bước quan trọng nhất — **4 bảng được ghi đồng thời** trong 1 câu lệnh Prisma nested create:

```typescript
const order = await tx.order.create({
  data: {
    // orders table
    orderCode: "ORD-20260414-001",
    userId: userId ?? undefined,      // null nếu guest
    guestEmail: userId ? undefined : input.guestEmail,  // email nếu guest
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    voucherId,
    recipientName, recipientPhone,
    shippingProvince, shippingDistrict, shippingWard, shippingAddress,
    notes: input.notes,
    status: 'PENDING',     // ← LUÔN BẮT ĐẦU Ở PENDING

    // order_items table — tạo N rows cùng lúc
    items: {
      create: orderItems  // mảng [{productId, variantId, productName, productImage, quantity, unitPrice, totalPrice}]
    },

    // payments table — tạo 1 row
    payment: {
      create: {
        method: input.paymentMethod,  // "COD" hoặc "VNPAY"
        status: 'PENDING',            // ← thanh toán cũng bắt đầu PENDING
        amount: totalAmount
      }
    },

    // order_status_history table — tạo 1 row (bản ghi đầu tiên)
    statusHistory: {
      create: {
        fromStatus: null,             // null = trạng thái ban đầu, chưa có trạng thái trước đó
        toStatus: 'PENDING',
        changedBy: userId ?? undefined
      }
    }
  }
});
```

**Sau bước 5:** Database có ngay 4 record mới:
```
orders:               1 row  (status=PENDING)
order_items:          N rows (1 per product)
payments:             1 row  (status=PENDING)
order_status_history: 1 row  (toStatus=PENDING)
```

---

### Bước 6 — Trừ tồn kho + tạo Inventory Transaction

Với **mỗi sản phẩm** trong đơn:

```typescript
// Nếu SP có variant:
await tx.productVariant.update({
  where: { id: variantId },
  data: { stockQuantity: { decrement: quantity } }  // Trừ variant
});
// Sau đó rollup lên product:
const agg = await tx.productVariant.aggregate({ _sum: { stockQuantity: true }, where: { productId } });
await tx.product.update({ where: { id: productId }, data: { stockQuantity: agg._sum.stockQuantity } });

// Nếu SP không có variant:
await tx.product.update({
  where: { id: productId },
  data: { stockQuantity: { decrement: quantity } }  // Trừ trực tiếp
});

// Ghi audit trail:
await tx.inventoryTransaction.create({
  data: {
    productId, variantId,
    type: 'ORDER_DEDUCT',        // loại giao dịch: trừ kho do đặt hàng
    quantity: -quantity,          // SỐ ÂM (ví dụ: -2)
    reason: `Order ${orderCode}`, // "Order ORD-20260414-001"
    staffId: userId ?? undefined,
    orderId: order.id,
    orderItemId: orderItemMap.get(...)
  }
});
```

**Bảng bị ghi:** `product_variants`, `products`, `inventory_transactions`

---

### Bước 7 — Xoá giỏ hàng (chỉ khách đăng nhập)

```typescript
if (userId) {
  await tx.cartItem.deleteMany({
    where: {
      userId,
      OR: input.items.map(item => ({ productId: item.productId, variantId: item.variantId ?? null }))
    }
  });
}
// Guest: bỏ qua bước này (giỏ hàng guest nằm trong localStorage trình duyệt)
```

**Bảng bị xoá row:** `cart_items` (chỉ khi có userId)

---

### Bước 8 — Ghi nhận voucher (nếu có)

```typescript
if (voucherId) {
  // Chỉ tạo VoucherUsage cho khách đăng nhập (để track per-user limit)
  if (userId) {
    await tx.voucherUsage.create({
      data: { voucherId, userId, orderId: order.id }
    });
  }
  // Global usedCount tăng cho cả guest và user
  await tx.voucher.update({
    where: { id: voucherId },
    data: { usedCount: { increment: 1 } }  // VD: 15 → 16
  });
}
```

**Bảng bị ghi:** `voucher_usages` (chỉ khi có userId), `vouchers` (usedCount)

---

```
─── KẾT THÚC TRANSACTION ────────────────────────────────────────────────────
   Nếu bất kỳ bước nào ở trên fail → ROLLBACK toàn bộ, database như chưa có gì
   Nếu tất cả OK → COMMIT, mọi thay đổi được lưu vĩnh viễn
─────────────────────────────────────────────────────────────────────────────
```

---

### Sau transaction — Các việc xảy ra bên ngoài (fire-and-forget)

Những việc này KHÔNG ảnh hưởng đến transaction — dù có fail cũng không rollback đơn hàng:

```typescript
// 1. Gửi email xác nhận đơn hàng
const email = userId
  ? (await prisma.user.findUnique({ where: { id: userId } }))?.email
  : input.guestEmail;
sendOrderConfirmationEmail(email, order);

// 2. Tạo thông báo cho tất cả Admin và Staff
createBulkNotifications(adminUserIds, {
  type: 'NEW_ORDER',
  title: `Đơn hàng mới #${orderCode}`,
  message: `${recipientName} đặt ${itemCount} sản phẩm, tổng ${totalAmount}đ`
});
```

**Bảng bị ghi (bên ngoài transaction):** `notifications`

---

### Tổng Kết: Snapshot Trạng Thái Database Sau Khi Đặt Hàng

| Bảng | Thay đổi | Chi tiết |
|------|---------|---------|
| `orders` | ➕ 1 row mới | `status=PENDING`, `userId` hoặc `guestEmail` để xác định khách |
| `order_items` | ➕ N rows mới | 1 row cho mỗi sản phẩm trong đơn |
| `payments` | ➕ 1 row mới | `method=COD/VNPAY`, `status=PENDING` |
| `order_status_history` | ➕ 1 row mới | `fromStatus=null`, `toStatus=PENDING` |
| `inventory_transactions` | ➕ N rows mới | `type=ORDER_DEDUCT`, `quantity=-N` (số âm) |
| `product_variants` | 🔄 stockQuantity giảm | Trừ đúng số lượng mua |
| `products` | 🔄 stockQuantity giảm | Rollup từ tất cả variant active |
| `cart_items` | ❌ Một số rows bị xoá | Chỉ xoá SP đã mua, chỉ với khách đăng nhập |
| `voucher_usages` | ➕ 1 row mới (nếu có voucher + đăng nhập) | Track ai dùng voucher nào |
| `vouchers` | 🔄 usedCount tăng thêm 1 | Nếu có dùng voucher |
| `notifications` | ➕ N rows mới | Thông báo cho từng admin/staff (ngoài transaction) |
