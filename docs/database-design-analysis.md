# Phân Tích Thiết Kế CSDL — LINEA Jewelry E-Commerce

> **Mục đích:** Tài liệu phân tích chi tiết thiết kế cơ sở dữ liệu, trả lời các câu hỏi về quyết định thiết kế, chỉ ra hạn chế, và đề xuất giải pháp cải thiện.
>
> **Nguồn dữ liệu:** `backend/prisma/schema.prisma`, `backend/src/services/orderService.ts`, `backend/src/services/inventoryService.ts`, `backend/src/services/returnService.ts`

---

## Phần 1: Giải Đáp 3 Câu Hỏi Về Thiết Kế

### Câu hỏi 1: Tại sao bảng Order có 2 loại ID (`id` và `orderCode`) thay vì gộp thành 1 `orderId`?

#### Hiện trạng

Bảng `orders` có 2 trường định danh:

| Trường | Kiểu | Ví dụ | Vai trò |
|--------|------|-------|---------|
| `id` | CUID (text) | `clxyz123abc456def` | Primary Key — dùng cho tất cả quan hệ FK trong database |
| `orderCode` | String (unique) | `ORD-20260222-001` | Mã đơn hàng hiển thị — dùng cho khách hàng, nhân viên, hoá đơn |

#### Tại sao cần 2 loại ID?

**Mỗi loại ID phục vụ một mục đích hoàn toàn khác nhau:**

**`id` (CUID) — ID nội bộ của hệ thống:**
- Được tạo tự động bởi Prisma (`@default(cuid())`), đảm bảo **không bao giờ trùng lặp** ngay cả khi có hàng triệu bản ghi
- Dùng làm khóa chính (PK) và khóa ngoại (FK) — tất cả các bảng liên quan (OrderItem, Payment, OrderStatusHistory) đều tham chiếu đến `id` này
- Không có ý nghĩa về mặt nghiệp vụ — chỉ là chuỗi ký tự ngẫu nhiên để database quản lý quan hệ

**`orderCode` ("ORD-YYYYMMDD-NNN") — Mã đơn hàng cho con người:**
- Được tạo bởi logic nghiệp vụ trong `backend/src/utils/orderCode.ts`: đếm số đơn trong ngày rồi +1
- Dễ đọc, dễ nhớ, dễ trao đổi qua điện thoại/email
- Chứa thông tin hữu ích: ngày đặt hàng (20260222) + số thứ tự trong ngày (001)
- Dùng cho: hoá đơn, vận đơn, tra cứu trên giao diện admin, CSKH

#### So sánh với thực tế

| Nền tảng | ID nội bộ (ẩn) | Mã hiển thị (cho người dùng) |
|----------|----------------|------------------------------|
| Shopee | Database ID | `2303150ABCXYZ` |
| Tiki | Database ID | `TK-123456789` |
| Amazon | Database ID | `114-1234567-1234567` |
| **LINEA** | CUID | `ORD-20260222-001` |

→ Đây là **mẫu thiết kế phổ biến (common pattern)** trong mọi hệ thống e-commerce.

#### Nếu chỉ dùng 1 ID thì sao?

- **Chỉ dùng CUID làm mã đơn hàng?** Hãy tưởng tượng gọi CSKH và nói: "Mã đơn hàng của tôi là c-l-x-y-z-một-hai-ba-a-b-c..." — không thực tế.
- **Chỉ dùng orderCode làm PK?** Logic tạo mã trong `orderCode.ts` dùng `count() + 1` (đếm rồi cộng), **không phải atomic operation**. Nếu 2 khách đặt hàng đồng thời, có thể tạo ra 2 đơn cùng mã → lỗi unique constraint. CUID tránh hoàn toàn vấn đề này vì mỗi CUID được tạo ngẫu nhiên.

#### Kết luận

> **`id`** = cho máy (database relationships). **`orderCode`** = cho người (hiển thị, tra cứu). Tách biệt 2 mối quan tâm (separation of concerns) là thiết kế đúng.

---

### Câu hỏi 2: Tại sao bảng Order không có trường Product, mà phải dùng bảng Order-Item?

#### Hiện trạng

```
Order ──1:N──> OrderItem ──N:1──> Product
                         ──N:1──> ProductVariant (tuỳ chọn)
```

Một `Order` chứa nhiều `OrderItem`. Mỗi `OrderItem` tham chiếu đến 1 `Product` (và tuỳ chọn 1 `ProductVariant`).

#### Lý do 1: Một đơn hàng có nhiều sản phẩm (quan hệ many-to-many)

Hãy tưởng tượng 1 đơn hàng trên Shopee:

| STT | Sản phẩm | SL | Đơn giá | Thành tiền |
|-----|----------|----|---------|------------|
| 1 | Nhẫn bạc Linea Classic | 2 | 500.000đ | 1.000.000đ |
| 2 | Dây chuyền Rose Gold | 1 | 300.000đ | 300.000đ |
| 3 | Vòng tay Charm | 1 | 200.000đ | 200.000đ |

**Nếu bảng Order có trường `productId` trực tiếp:** mỗi đơn hàng chỉ chứa được **1 sản phẩm**. Muốn mua 3 sản phẩm thì phải tạo 3 đơn riêng → không đúng nghiệp vụ.

**Giải pháp đúng:** Dùng bảng trung gian `OrderItem` để 1 đơn hàng có thể chứa N sản phẩm, mỗi sản phẩm với số lượng và giá riêng.

Trong lý thuyết CSDL, đây gọi là **quan hệ nhiều-nhiều có thuộc tính (many-to-many with attributes)**:
- 1 Order có nhiều Product
- 1 Product xuất hiện trong nhiều Order
- Mỗi quan hệ có thuộc tính riêng: `quantity`, `unitPrice`, `totalPrice`

#### Lý do 2: Lưu trữ "ảnh chụp" giá tại thời điểm mua (Price Snapshot)

Đây là lý do **quan trọng nhất** và dễ bỏ sót nhất.

Xem các trường của `OrderItem` trong schema:

```prisma
model OrderItem {
  productName       String          // Tên SP tại thời điểm mua
  productImage      String?         // Ảnh SP tại thời điểm mua
  variantAttributes Json?           // {"Size":"7","Material":"Rose Gold"}
  quantity          Int
  unitPrice         Decimal         // Giá bán tại thời điểm mua
  totalPrice        Decimal         // = quantity × unitPrice
}
```

**Vấn đề cần giải quyết:** Hôm nay nhẫn bạc giá 500.000đ, bạn đặt mua. Tuần sau, cửa hàng tăng giá lên 600.000đ. Khi bạn xem lại đơn hàng cũ, giá hiển thị phải là **500.000đ** (giá lúc bạn mua), không phải 600.000đ.

- **Nếu Order tham chiếu trực tiếp đến Product:** Khi product thay đổi giá, tất cả đơn hàng cũ sẽ hiển thị giá mới → **sai dữ liệu lịch sử, sai báo cáo doanh thu**
- **Với OrderItem:** Giá được "đóng băng" (snapshot) tại thời điểm mua trong `unitPrice`, `totalPrice`. Dù Product thay đổi giá 100 lần, đơn hàng cũ vẫn đúng.

Tương tự cho `productName` (tên có thể đổi), `productImage` (ảnh có thể xoá), `variantAttributes` (biến thể có thể bị vô hiệu hoá).

#### Nếu dùng JSON array trong Order thay vì OrderItem thì sao?

Một số người có thể nghĩ: "Tại sao không lưu 1 trường JSON chứa danh sách sản phẩm trong Order?"

```json
// Cách này SAI
{
  "products": [
    {"productId": "abc", "qty": 2, "price": 500000},
    {"productId": "def", "qty": 1, "price": 300000}
  ]
}
```

**Nhược điểm:**
- Không thể dùng SQL JOIN để truy vấn "sản phẩm nào bán chạy nhất?" — phải parse JSON
- Không có ràng buộc FK — `productId` trong JSON có thể trỏ đến sản phẩm không tồn tại
- Không thể đánh index — truy vấn chậm khi dữ liệu lớn
- Vi phạm **Normal Form** trong thiết kế CSDL

#### Kết luận

> Mẫu **Order → OrderItem → Product** là tiêu chuẩn công nghiệp (industry standard). Mọi nền tảng e-commerce (Shopee, Tiki, Shopify, Amazon) đều dùng pattern này. `OrderItem` giải quyết 2 vấn đề: (1) cho phép nhiều sản phẩm trong 1 đơn, (2) "đóng băng" giá/tên/ảnh tại thời điểm mua.

---

### Câu hỏi 3: Tại sao bảng Inventory-Transaction không có quan hệ với Order hoặc Order-Item?

#### Hiện trạng

Xem schema của `InventoryTransaction`:

```prisma
model InventoryTransaction {
  id         String        @id @default(cuid())
  productId  String                           // ✅ FK → Product
  variantId  String?                          // ✅ FK → ProductVariant
  type       InventoryType                    // ORDER_DEDUCT, RETURN_ADD, IMPORT, ...
  quantity   Int                              // +/- số lượng
  reason     String?                          // ⚠️ "Order ORD-20260222-001" (text thuần)
  supplierId String?                          // ✅ FK → Supplier
  staffId    String?                          // ✅ FK → User
  grnId      String?                          // ✅ FK → GoodsReceiptNote
  // ❌ KHÔNG CÓ orderId
  // ❌ KHÔNG CÓ orderItemId
}
```

**Quan sát quan trọng:**
- Khi nhập hàng (IMPORT), có FK `grnId` → `GoodsReceiptNote` → truy vết được "nhập từ phiếu nào"
- Khi xuất hàng theo đơn (ORDER_DEDUCT), **KHÔNG CÓ FK `orderId`** → chỉ truy vết qua trường `reason` (text)

Trong code `backend/src/services/orderService.ts`, khi tạo đơn hàng:
```typescript
// Dòng 201-210: Tạo InventoryTransaction khi đặt hàng
{
  type: 'ORDER_DEDUCT',
  quantity: -item.quantity,
  reason: `Order ${orderCode}`,  // ⚠️ Chỉ lưu text, không có FK
  staffId: userId,
}
```

Khi huỷ đơn (`cancelOrderTransaction`):
```typescript
// Dòng 486-492: Hoàn tồn kho khi huỷ đơn
{
  type: 'RETURN_ADD',
  quantity: item.quantity,
  reason: `Cancelled order ${order.orderCode}`,  // ⚠️ Chỉ lưu text
}
```

#### Đây là hạn chế thiết kế (Design Limitation)

**Đây KHÔNG phải quyết định thiết kế có chủ đích**, mà là một thiếu sót. Bằng chứng:
- FK `grnId` đã được thêm cho giao dịch nhập hàng → nhóm phát triển biết cách thêm FK
- Nhưng `orderId` cho giao dịch xuất hàng theo đơn lại bị bỏ sót

#### Hệ quả thực tế

| Thao tác | Có FK (`grnId`) | Không có FK (`orderId`) |
|----------|-----------------|------------------------|
| Tìm tất cả giao dịch tồn kho của phiếu nhập GRN-001 | `WHERE grnId = 'xxx'` ✅ Nhanh, chính xác | — |
| Tìm tất cả giao dịch tồn kho của đơn ORD-20260222-001 | — | `WHERE reason LIKE '%ORD-20260222-001%'` ⚠️ Tìm kiếm text, chậm, dễ sai |
| JOIN để lập báo cáo | `JOIN goods_receipt_notes ON...` ✅ | **Không thể JOIN** ❌ |
| Đảm bảo tính toàn vẹn dữ liệu | FK constraint tự động kiểm tra | Không có ràng buộc — `reason` có thể chứa mã đơn không tồn tại |

**Rủi ro cụ thể:**
1. Nếu format của `reason` thay đổi (ví dụ: từ "Order ORD-..." sang "Đơn hàng ORD-..."), mọi truy vấn cũ sẽ hỏng
2. Không thể dùng SQL JOIN để tạo báo cáo "Tổng hợp xuất kho theo đơn hàng"
3. Khi bảo vệ đồ án, giám khảo có thể hỏi: "Làm sao truy vết giao dịch tồn kho về đơn hàng gốc?" → Câu trả lời "parse text trong trường reason" là **điểm yếu**

#### Kết luận

> Cần bổ sung FK `orderId` và `orderItemId` (optional) vào bảng `InventoryTransaction`. Giữ lại trường `reason` cho mục đích ghi chú, nhưng **không dùng `reason` làm cơ chế truy vết chính**.

---

## Phần 2: Phân Tích Hạn Chế Toàn Diện

### Nhóm A — Truy Vết Đơn Hàng ↔ Tồn Kho (Mức độ: CAO)

#### A1: InventoryTransaction thiếu FK orderId/orderItemId

- **Đã phân tích chi tiết tại Câu hỏi 3 ở trên**
- **Ảnh hưởng:** Không thể JOIN báo cáo tồn kho với đơn hàng; truy vết qua text `reason` là mong manh
- **Module bị ảnh hưởng:** Báo cáo tồn kho, đối soát đơn hàng, kiểm toán tài chính

#### A2: Tạo mã orderCode có nguy cơ Race Condition

**File:** `backend/src/utils/orderCode.ts`

Logic hiện tại:
```
Bước 1: Đếm số đơn hàng hôm nay → count = 5
Bước 2: Mã mới = "ORD-20260222-006"
```

**Vấn đề:** Nếu 2 khách đặt hàng cùng lúc:
- Request A đếm: count = 5 → mã = "ORD-20260222-006"
- Request B đếm: count = 5 → mã = "ORD-20260222-006" (trùng!)
- Một trong hai request sẽ bị lỗi `Unique constraint violated`

**Ghi chú:** Ràng buộc `@unique` trên `orderCode` ngăn dữ liệu bị trùng, nhưng request bị lỗi sẽ hiển thị lỗi hệ thống cho khách → trải nghiệm xấu.

---

### Nhóm B — Tính Toàn Vẹn Tồn Kho (Mức độ: CAO)

#### B1: Không có ràng buộc CHECK ngăn tồn kho âm

**Hiện trạng:** Tồn kho được kiểm tra bằng code ứng dụng (application-level) trong `orderService.ts` dòng 52-58:
```typescript
if (variant.stockQuantity < item.quantity) {
  throw new Error('Insufficient stock');
}
```

Sau đó trừ tồn kho bằng `decrement`:
```typescript
productVariant.update({ data: { stockQuantity: { decrement: quantity } } })
```

**Vấn đề:** Không có `CHECK constraint` ở cấp database. Nếu 2 request đồng thời đều pass validation (cả hai thấy stock = 1), cả hai đều `decrement 1` → stock = -1. Prisma transaction mặc định dùng isolation level `READ COMMITTED`, **không ngăn được** trường hợp này.

**Ví dụ cụ thể:**
```
Tồn kho nhẫn bạc = 1

Request A: Kiểm tra stock = 1 ✅ → decrement 1 → stock = 0
Request B: Kiểm tra stock = 1 ✅ → decrement 1 → stock = -1 ❌
(Cả hai đều pass vì READ COMMITTED cho phép đọc song song)
```

#### B2: Product.stockQuantity cho sản phẩm có biến thể là giá trị tính toán (computed rollup)

**Hiện trạng:** Với sản phẩm có `hasVariants = true`:
- Tồn kho thực tế nằm ở `ProductVariant.stockQuantity`
- `Product.stockQuantity` = tổng của tất cả variant → được tính lại sau mỗi thay đổi

**Các nơi thực hiện rollup:**
- `orderService.ts` — khi tạo đơn và huỷ đơn
- `returnService.ts` — khi hoàn hàng
- `inventoryService.ts` — khi điều chỉnh thủ công

**Vấn đề:** Nếu bất kỳ code path mới nào thay đổi `variant.stockQuantity` mà **quên gọi rollup**, `product.stockQuantity` sẽ lệch so với tổng variant → báo cáo tồn kho sai, cảnh báo hết hàng sai.

---

### Nhóm C — Phân Tích Tài Chính (Mức độ: TRUNG BÌNH)

#### C1: OrderItem không lưu giá vốn (costPrice)

**Hiện trạng:**
- `Product.costPrice` và `ProductVariant.costPrice` tồn tại trong schema → biết giá vốn **hiện tại**
- `OrderItem` chỉ lưu `unitPrice` (giá bán) → **không biết giá vốn tại thời điểm bán**

**Hệ quả:** Không thể tính **lợi nhuận gộp theo đơn hàng**:
```
Lợi nhuận gộp = Doanh thu (unitPrice × quantity) − Chi phí (costPrice × quantity)
```

Nếu giá vốn thay đổi theo thời gian (nhập lô mới giá khác), dùng `Product.costPrice` hiện tại để tính cho đơn hàng cũ sẽ **sai**.

#### C2: Giảm giá chỉ ở cấp đơn hàng, không ở cấp từng sản phẩm

**Hiện trạng:** `Order.discountAmount` lưu tổng giảm giá cho cả đơn. Không có trường giảm giá trên `OrderItem`.

**Hệ quả:** Khi voucher áp dụng cho danh mục cụ thể (qua `VoucherCategory`), giảm giá được tính tổng hợp nhưng **không phân bổ** cho từng sản phẩm → không thể phân tích lợi nhuận theo từng sản phẩm.

---

### Nhóm D — Đổi Trả / Hoàn Tiền (Mức độ: TRUNG BÌNH)

#### D1: ReturnRequest ở cấp đơn hàng, không ở cấp sản phẩm

**Hiện trạng:** `ReturnRequest` có `orderId` nhưng **không có** `orderItemId` hay bảng chi tiết sản phẩm đổi trả.

**Hệ quả:**
- Không thể đổi trả 1 sản phẩm trong đơn hàng có 3 sản phẩm → phải trả cả đơn
- Logic hoàn tồn kho trong `returnService.ts` hoàn **toàn bộ** sản phẩm trong đơn

**So sánh thực tế:** Shopee, Lazada, Amazon đều cho phép chọn từng sản phẩm muốn trả trong 1 đơn hàng.

#### D2: Payment là 1:1 với Order — không hỗ trợ thanh toán chia nhỏ

**Hiện trạng:** `Payment.orderId` có ràng buộc `@unique` → mỗi đơn chỉ có đúng 1 bản ghi Payment.

**Hệ quả:**
- Không hỗ trợ thanh toán kết hợp (ví dụ: 50% VNPay + 50% COD)
- Không hỗ trợ hoàn tiền một phần (refund 1 trong 3 sản phẩm)
- Không ghi nhận được nhiều lần thử thanh toán (lần 1 thất bại, lần 2 thành công)

---

### Nhóm E — Đánh Giá Sản Phẩm (Mức độ: THẤP)

#### E1: Review không liên kết với OrderItem

**Hiện trạng:** `Review` có `productId` + `userId` nhưng không có `orderItemId`.

**Hệ quả:**
- Trường `isVerifiedPurchase` phải kiểm tra bằng query runtime (tìm xem user có đơn DELIVERED chứa product này không) thay vì ràng buộc schema
- Nếu khách mua cùng 1 sản phẩm 3 lần, không biết review thuộc lần mua nào

---

## Phần 3: Đề Xuất Giải Pháp

### S1 (CAO): Thêm orderId/orderItemId vào InventoryTransaction

**Schema change:**
```prisma
model InventoryTransaction {
  // ... các trường hiện có ...
  orderId     String?
  orderItemId String?
  order       Order?     @relation(fields: [orderId], references: [id])
  orderItem   OrderItem? @relation(fields: [orderItemId], references: [id])

  @@index([orderId])
  @@index([orderItemId])
}
```

**Code changes:**
| File | Thay đổi |
|------|----------|
| `backend/src/services/orderService.ts` dòng 201-210 | Thêm `orderId: order.id, orderItemId: item.id` khi tạo InventoryTransaction |
| `backend/src/services/orderService.ts` dòng 486-492 | Thêm `orderId: order.id` khi huỷ đơn |
| `backend/src/services/returnService.ts` dòng 274-283 | Thêm `orderId: order.id` khi hoàn hàng |

**Rủi ro migration:** THẤP — thêm cột nullable, không ảnh hưởng dữ liệu hiện có.

---

### S2 (CAO): Thêm CHECK constraint ngăn tồn kho âm

Prisma không hỗ trợ CHECK constraint trực tiếp. Dùng raw SQL migration:

```sql
ALTER TABLE products
  ADD CONSTRAINT chk_stock_non_negative
  CHECK ("stockQuantity" >= 0);

ALTER TABLE product_variants
  ADD CONSTRAINT chk_variant_stock_non_negative
  CHECK ("stockQuantity" >= 0);
```

**Code change:** Wrap logic trừ tồn kho trong try-catch để xử lý lỗi constraint violation → trả thông báo "Hết hàng" thay vì lỗi hệ thống.

**Phương án thay thế:** Dùng `SELECT ... FOR UPDATE` (pessimistic locking) khi đọc stock trong transaction → ngăn 2 request đọc cùng giá trị stock.

---

### S3 (TRUNG BÌNH): Thêm costPrice vào OrderItem

**Schema change:**
```prisma
model OrderItem {
  // ... các trường hiện có ...
  costPrice Decimal? @db.Decimal(12, 2)  // Giá vốn tại thời điểm bán
}
```

**Code change:** Trong `orderService.ts` khi tạo OrderItem, thêm:
```typescript
costPrice: variant?.costPrice ?? product.costPrice
```

**Migration:** Thêm cột nullable. Có thể backfill cho đơn hàng cũ từ `Product.costPrice` hiện tại (không chính xác 100% nhưng tốt hơn null).

---

### S4 (TRUNG BÌNH): Đổi trả ở cấp sản phẩm

**Schema change:**
```prisma
model ReturnRequestItem {
  id              String        @id @default(cuid())
  returnRequestId String
  orderItemId     String
  quantity        Int
  reason          String?
  returnRequest   ReturnRequest @relation(fields: [returnRequestId], references: [id], onDelete: Cascade)
  orderItem       OrderItem     @relation(fields: [orderItemId], references: [id])
}
```

**Code change:** Refactor `returnService.ts` — `processRefund` chỉ hoàn tồn kho cho các sản phẩm trong `ReturnRequestItem`, không phải toàn bộ đơn.

**Rủi ro:** TRUNG BÌNH — cần thay đổi cả UI admin và khách hàng.

---

### S5 (THẤP): Liên kết Review với OrderItem

**Schema change:** Thêm `orderItemId String?` vào `Review` với relation tới `OrderItem`.

**Code change:** Khi tạo review, sau khi tìm được đơn hàng DELIVERED, lưu `orderItemId`. Tự động set `isVerifiedPurchase = true` khi `orderItemId` không null.

---

## Phần 4: Ma Trận Ảnh Hưởng

| Giải pháp | Backend files | Frontend pages | Migration | Mức công sức |
|-----------|---------------|----------------|-----------|-------------|
| **S1** — orderId trên InventoryTx | orderService, returnService, inventoryService, reportService | Admin: trang báo cáo tồn kho | 1 migration (thêm cột) | **Nhỏ** |
| **S2** — CHECK constraint | orderService (error handling) | Checkout: hiển thị lỗi hết hàng | 1 raw SQL migration | **Nhỏ** |
| **S3** — costPrice trên OrderItem | orderService, reportService | Admin: dashboard báo cáo | 1 migration (thêm cột) | **Nhỏ** |
| **S4** — Đổi trả cấp sản phẩm | returnService (refactor lớn) | Customer: form đổi trả; Admin: quản lý đổi trả | 2 migrations | **Lớn** |
| **S5** — Review → OrderItem | reviewService | Form viết đánh giá | 1 migration (thêm cột) | **Nhỏ** |

---

## Phần 5: Thứ Tự Ưu Tiên Thực Hiện

```
Ưu tiên 1 (nên làm trước bảo vệ đồ án):
  S1 — Thêm orderId vào InventoryTransaction (khắc phục hạn chế lớn nhất)
  S3 — Thêm costPrice vào OrderItem (cần thiết cho báo cáo lợi nhuận)

Ưu tiên 2 (làm nếu còn thời gian):
  S2 — CHECK constraint (nâng cao tính toàn vẹn dữ liệu)
  S5 — Review liên kết OrderItem (cải thiện tính chính xác)

Ưu tiên 3 (nâng cao — tuỳ thuộc scope đồ án):
  S4 — Đổi trả cấp sản phẩm (refactor lớn, nhiều UI thay đổi)
```

> **Lưu ý:** Đây là tài liệu phân tích. Không có code nào được thay đổi. Vui lòng review và phản hồi trước khi tiến hành implement.
