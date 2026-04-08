# Module Nhập Kho (Inventory Import) — Tài liệu Quy trình

> **Mục đích tài liệu:** Giải thích toàn bộ quy trình nhập kho trong hệ thống Linea Jewelry — từ cơ sở dữ liệu, backend API, đến giao diện quản trị. Tài liệu được viết dành cho sinh viên đồ án tốt nghiệp, giải thích chi tiết **tại sao** thiết kế như vậy và **mỗi bước hoạt động ra sao**.

---

## 1. Tổng quan — Nhập kho là gì và tại sao phải làm trước?

### 1.1 Nhập kho là gì?

**Nhập kho (Inventory Import)** là quy trình ghi nhận hàng hóa từ nhà cung cấp vào hệ thống. Khi cửa hàng mua trang sức từ xưởng sản xuất hoặc đối tác, nhân viên kho phải tạo **Phiếu nhập hàng (GRN — Goods Receipt Note)** để:

- Ghi nhận số lượng hàng nhận được
- Ghi nhận giá nhập (giá vốn) của từng sản phẩm
- Cập nhật tồn kho trong hệ thống
- Lưu lại lịch sử để đối chiếu, kiểm kê sau này

### 1.2 Tại sao phải nhập kho trước khi bán hàng?

Theo quy trình kinh doanh chuẩn:

```
Tạo Nhà cung cấp → Tạo Sản phẩm → Nhập kho (GRN) → Sản phẩm có tồn kho → Khách hàng đặt hàng
```

**Lý do:**
- Nếu chưa nhập kho, `stockQuantity = 0` → sản phẩm hiển thị "Hết hàng" trên website
- Hệ thống sẽ **từ chối đơn hàng** nếu tồn kho không đủ (kiểm tra trong `orderService.ts`)
- Giá vốn (`costPrice`) chỉ được ghi nhận chính xác khi nhập kho → cần cho báo cáo lợi nhuận

> **So sánh thực tế:** Shopee, Tiki, Shopify đều yêu cầu seller nhập tồn kho trước khi sản phẩm "lên kệ". Không có hàng = không bán được.

---

## 2. Các bảng cơ sở dữ liệu liên quan

Quy trình nhập kho liên quan đến **6 bảng chính** trong database. Dưới đây là chi tiết từng bảng:

### 2.1 Sơ đồ quan hệ tổng quát

```
┌──────────────┐      ┌─────────────────────┐      ┌──────────────────────────┐
│  suppliers   │──1:N─│  goods_receipt_notes │──1:N─│  goods_receipt_note_items │
│ (Nhà cung    │      │  (Phiếu nhập hàng)  │      │  (Chi tiết phiếu nhập)   │
│  cấp)        │      └─────────┬───────────┘      └──────┬───────────────────┘
└──────────────┘                │                         │
                                │ 1:N                     │ N:1        N:1
                                ▼                         ▼            ▼
                    ┌───────────────────────┐      ┌──────────┐  ┌────────────────┐
                    │ inventory_transactions│      │ products │  │product_variants│
                    │ (Lịch sử giao dịch   │──N:1─│(Sản phẩm)│  │(Biến thể SP)   │
                    │  tồn kho)            │      └──────────┘  └────────────────┘
                    └───────────────────────┘
```

### 2.2 Bảng `suppliers` — Nhà cung cấp

| Cột | Kiểu dữ liệu | Mô tả |
|-----|--------------|-------|
| `id` | TEXT (PK) | Mã nhà cung cấp (tự sinh) |
| `name` | TEXT | Tên công ty nhà cung cấp |
| `taxCode` | TEXT? | Mã số thuế |
| `address` | TEXT? | Địa chỉ |
| `phone` | TEXT? | Số điện thoại liên hệ |
| `email` | TEXT? | Email liên hệ |
| `contactPerson` | TEXT? | Tên người liên hệ chính |
| `paymentTerms` | TEXT? | Điều khoản thanh toán (VD: "Thanh toán sau 30 ngày") |
| `isActive` | BOOLEAN | Nhà cung cấp còn hoạt động không? |
| `createdAt` | TIMESTAMP | Ngày tạo |
| `updatedAt` | TIMESTAMP | Ngày cập nhật cuối |

**Vai trò trong nhập kho:** Mỗi phiếu nhập hàng (GRN) bắt buộc phải gắn với 1 nhà cung cấp → biết hàng nhập từ đâu.

### 2.3 Bảng `goods_receipt_notes` — Phiếu nhập hàng (GRN)

| Cột | Kiểu dữ liệu | Mô tả |
|-----|--------------|-------|
| `id` | TEXT (PK) | Mã phiếu (tự sinh) |
| `grnCode` | TEXT (UNIQUE) | Mã phiếu đọc được, VD: `GRN-2026-0001` |
| `supplierId` | TEXT (FK) | Liên kết đến nhà cung cấp |
| `staffId` | TEXT (FK) | Nhân viên tạo phiếu |
| `status` | ENUM | `DRAFT` (nháp) hoặc `CONFIRMED` (đã xác nhận) |
| `receiptDate` | TIMESTAMP | Ngày nhận hàng thực tế |
| `referenceNumber` | TEXT? | Số hóa đơn/tham chiếu của nhà cung cấp |
| `notes` | TEXT? | Ghi chú nội bộ |
| `totalCost` | DECIMAL(12,2) | Tổng giá trị phiếu nhập |
| `confirmedAt` | TIMESTAMP? | Thời điểm xác nhận (null nếu còn DRAFT) |
| `createdAt` | TIMESTAMP | Ngày tạo phiếu |
| `updatedAt` | TIMESTAMP | Ngày cập nhật cuối |

**Vai trò:** Đây là "chứng từ chính" của quy trình nhập kho. Mỗi lần nhận hàng từ nhà cung cấp → tạo 1 GRN.

### 2.4 Bảng `goods_receipt_note_items` — Chi tiết phiếu nhập

| Cột | Kiểu dữ liệu | Mô tả |
|-----|--------------|-------|
| `id` | TEXT (PK) | Mã dòng (tự sinh) |
| `grnId` | TEXT (FK) | Liên kết đến phiếu GRN |
| `productId` | TEXT (FK) | Sản phẩm nào được nhập |
| `variantId` | TEXT? (FK) | Biến thể nào (nếu SP có biến thể) |
| `quantity` | INT | Số lượng nhập |
| `unitCost` | DECIMAL(12,2) | Giá nhập mỗi đơn vị |

**Vai trò:** Liệt kê từng dòng hàng trong phiếu nhập. Một GRN có thể nhập nhiều sản phẩm khác nhau.

> **Ví dụ:** GRN-2026-0001 nhập từ "VN Jewelry Supply Co.":
> | Sản phẩm | Biến thể | Số lượng | Giá nhập/cái |
> |----------|---------|---------|-------------|
> | Nhẫn Pantheon | Vàng hồng - Size 7 | 20 | 1.140.000₫ |
> | Vòng tay Eclipse | Vàng trắng - Size M | 15 | 1.280.000₫ |
> | Dây chuyền Halo | (không có biến thể) | 30 | 780.000₫ |

### 2.5 Bảng `inventory_transactions` — Lịch sử giao dịch tồn kho

| Cột | Kiểu dữ liệu | Mô tả |
|-----|--------------|-------|
| `id` | TEXT (PK) | Mã giao dịch (tự sinh) |
| `productId` | TEXT (FK) | Sản phẩm liên quan |
| `variantId` | TEXT? (FK) | Biến thể liên quan (nếu có) |
| `type` | ENUM | Loại giao dịch (xem bảng bên dưới) |
| `quantity` | INT | Số lượng thay đổi (+ là nhập, − là xuất) |
| `costPrice` | DECIMAL? | Giá vốn tại thời điểm giao dịch |
| `reason` | TEXT? | Lý do giao dịch, VD: "GRN GRN-2026-0001" |
| `supplierId` | TEXT? (FK) | Nhà cung cấp (nếu là giao dịch nhập) |
| `staffId` | TEXT? (FK) | Nhân viên thực hiện |
| `grnId` | TEXT? (FK) | Liên kết đến phiếu GRN (nếu là nhập hàng) |
| `createdAt` | TIMESTAMP | Thời điểm giao dịch |

**Các loại giao dịch (InventoryType):**

| Giá trị | Ý nghĩa | Ảnh hưởng tồn kho | Khi nào xảy ra? |
|---------|---------|-------------------|----------------|
| `IMPORT` | Nhập hàng từ NCC | **+** (tăng) | Khi xác nhận GRN |
| `EXPORT` | Xuất kho thủ công | **−** (giảm) | Nhân viên xuất hàng bị lỗi, trả NCC... |
| `ADJUSTMENT` | Điều chỉnh kiểm kê | **+** hoặc **−** | Kiểm kê thực tế khác với hệ thống |
| `ORDER_DEDUCT` | Trừ kho khi đặt hàng | **−** (giảm) | Khách hàng đặt hàng thành công |
| `RETURN_ADD` | Hoàn kho khi trả hàng | **+** (tăng) | Đơn trả hàng được duyệt |

**Vai trò:** Đây là **sổ cái tồn kho** — ghi lại MỌI thay đổi tồn kho, để luôn truy vết được "tại sao tồn kho thay đổi".

### 2.6 Các trường tồn kho trong bảng `products` và `product_variants`

**Bảng `products` (các trường liên quan):**

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `stockQuantity` | INT (mặc định 0) | Tồn kho hiện tại |
| `minStockLevel` | INT (mặc định 5) | Ngưỡng cảnh báo "sắp hết hàng" |
| `costPrice` | DECIMAL? | Giá vốn (giá nhập gần nhất) |
| `sku` | TEXT (UNIQUE) | Mã SKU để quản lý kho |
| `hasVariants` | BOOLEAN | SP có biến thể không? |

**Bảng `product_variants` (các trường liên quan):**

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `stockQuantity` | INT (mặc định 0) | Tồn kho của biến thể này |
| `costPrice` | DECIMAL? | Giá vốn biến thể |
| `sku` | TEXT (UNIQUE) | Mã SKU riêng của biến thể |

**Quy tắc quan trọng:**
- Sản phẩm **không có biến thể** (`hasVariants = false`): `stockQuantity` nằm trực tiếp trên bảng `products`
- Sản phẩm **có biến thể** (`hasVariants = true`): `stockQuantity` nằm trên từng `product_variants`, và `products.stockQuantity` = **tổng của tất cả biến thể** (được tính tự động bằng hàm `rollupProductStock`)

---

## 3. Quy trình nhập kho — Từng bước chi tiết

### Bước 1: Tạo nhà cung cấp (1 lần duy nhất cho mỗi NCC)

```
Admin/Staff → Trang "Nhà cung cấp" → Nhấn "Thêm mới"
→ Nhập: Tên, Người liên hệ, SĐT, Email, Địa chỉ
→ Backend: POST /api/suppliers → Lưu vào bảng `suppliers`
```

**Tại sao cần bước này?** Mỗi phiếu nhập hàng bắt buộc phải chọn nhà cung cấp → phải tạo NCC trước. Điều này giúp:
- Biết hàng nhập từ đâu
- Thống kê mua hàng theo từng NCC
- Liên hệ NCC khi có vấn đề chất lượng

### Bước 2: Tạo phiếu nhập hàng (GRN) — Trạng thái DRAFT

```
Admin/Staff → Trang "Kho hàng" → Tab "Phiếu nhập hàng (GRN)"
→ Chọn Nhà cung cấp (bắt buộc)
→ Chọn Ngày nhận hàng (bắt buộc)
→ Nhập Số tham chiếu (tùy chọn — số hóa đơn của NCC)
→ Nhập Ghi chú (tùy chọn)
→ Thêm từng dòng sản phẩm:
   • Chọn Sản phẩm
   • Chọn Biến thể (nếu SP có biến thể)
   • Nhập Số lượng
   • Nhập Giá nhập/đơn vị
→ Hệ thống tự tính tổng giá trị
→ Nhấn "Tạo phiếu" → Backend: POST /api/grn
```

**Điều gì xảy ra ở backend?**

1. Kiểm tra nhà cung cấp tồn tại
2. Kiểm tra tất cả sản phẩm trong danh sách tồn tại
3. Nếu sản phẩm có biến thể (`hasVariants = true`) → bắt buộc phải chọn `variantId`
4. Tạo mã phiếu tự động: `GRN-{NĂM}-{SỐ THỨ TỰ}` (VD: `GRN-2026-0001`)
5. Tính tổng giá trị = Σ(số lượng × giá nhập) cho mỗi dòng
6. Lưu vào DB với trạng thái **DRAFT**

> **Lưu ý:** Ở bước này, **tồn kho CHƯA thay đổi**. Phiếu chỉ được lưu dưới dạng nháp.

### Bước 3: Xác nhận phiếu GRN — Trạng thái CONFIRMED

```
Admin/Staff → Trang "Kho hàng" → Tab "Lịch sử nhập hàng"
→ Tìm phiếu có trạng thái "Nháp"
→ Nhấn nút "Xác nhận"
→ Backend: PUT /api/grn/{id}/confirm
```

**Điều gì xảy ra ở backend? (Quan trọng nhất!)**

Toàn bộ logic sau được thực hiện trong **1 database transaction** (tất cả thành công hoặc tất cả rollback):

```
Với MỖI dòng sản phẩm trong phiếu:
│
├─ Nếu có variantId (sản phẩm có biến thể):
│   ├─ 1. Tăng product_variants.stockQuantity += quantity
│   └─ 2. Gọi rollupProductStock() → cập nhật products.stockQuantity = Σ(tất cả biến thể)
│
├─ Nếu KHÔNG có variantId (sản phẩm đơn giản):
│   └─ 1. Tăng products.stockQuantity += quantity
│
└─ 3. Tạo 1 bản ghi inventory_transactions:
       type = 'IMPORT'
       quantity = số lượng nhập
       costPrice = giá nhập
       supplierId = NCC từ phiếu GRN
       staffId = nhân viên xác nhận
       grnId = mã phiếu GRN
       reason = "GRN {mã phiếu}"

Cuối cùng: Cập nhật GRN.status = 'CONFIRMED', ghi nhận confirmedAt
```

> **Ví dụ cụ thể:**
>
> Phiếu GRN-2026-0001 có 2 dòng:
> 1. Nhẫn Pantheon (biến thể "Vàng hồng - Size 7") — 20 cái × 1.140.000₫
> 2. Dây chuyền Halo (không biến thể) — 30 cái × 780.000₫
>
> Khi xác nhận:
> - `product_variants` (Vàng hồng - Size 7): stockQuantity **0 → 20**
> - `products` (Pantheon): stockQuantity được rollup = tổng các biến thể
> - `products` (Halo): stockQuantity **0 → 30**
> - 2 bản ghi `inventory_transactions` được tạo (type = IMPORT)
> - GRN status: **DRAFT → CONFIRMED**

### Bước 4: Kiểm tra tồn kho sau nhập

```
Admin/Staff → Trang "Kho hàng" → Tab "Tổng quan tồn kho"
→ Xem danh sách sản phẩm với tồn kho đã được cập nhật
→ Các thẻ KPI hiển thị: Tổng SKU, Sắp hết hàng, Hết hàng, Giá trị tồn kho
```

---

## 4. Tại sao thiết kế như vậy?

### 4.1 Tại sao GRN có 2 trạng thái (DRAFT → CONFIRMED)?

**Vấn đề nếu không có DRAFT:**
- Nhân viên nhập sai số lượng → tồn kho đã thay đổi → phải tạo giao dịch điều chỉnh ngược lại
- Không thể kiểm tra lại trước khi hàng thực sự vào kho

**Giải pháp DRAFT → CONFIRMED:**
- **DRAFT**: Nhân viên có thể kiểm tra, sửa lỗi trước khi xác nhận
- **CONFIRMED**: Khi đã chắc chắn, xác nhận 1 lần → tồn kho cập nhật chính xác

> **So sánh thực tế:**
> - **Shopify**: Cho phép tạo "Transfer" (phiếu chuyển hàng) ở trạng thái "Pending" → "Received"
> - **SAP**: Có workflow phức tạp hơn: Purchase Order → Goods Receipt → Invoice Verification
> - **Hệ thống Linea**: Đơn giản hóa chỉ 2 bước (DRAFT → CONFIRMED) — phù hợp cho quy mô cửa hàng trang sức nhỏ-vừa

### 4.2 Tại sao tách riêng bảng `inventory_transactions`?

**Vấn đề nếu chỉ lưu `stockQuantity` trên sản phẩm:**
- Không biết tại sao tồn kho thay đổi (nhập hàng? bán hàng? điều chỉnh?)
- Không truy vết được ai làm, khi nào
- Không đối chiếu được khi kiểm kê

**Giải pháp — Sổ cái giao dịch (Transaction Log):**
- Mọi thay đổi tồn kho đều tạo 1 bản ghi trong `inventory_transactions`
- Luôn biết: ai, khi nào, tại sao, thay đổi bao nhiêu
- `stockQuantity` trên sản phẩm = **kết quả tính toán** từ tất cả giao dịch

> **So sánh thực tế:**
> - Đây là nguyên tắc **"Audit Trail"** (dấu vết kiểm toán) — bắt buộc trong mọi hệ thống quản lý kho chuyên nghiệp
> - Giống như sao kê ngân hàng: số dư hiện tại + lịch sử mọi giao dịch

### 4.3 Tại sao biến thể có tồn kho riêng?

**Ví dụ thực tế:** Nhẫn Pantheon có 3 chất liệu (Vàng, Vàng trắng, Vàng hồng) × 5 size (5, 6, 7, 8, 9) = **15 biến thể**.

- Khách hàng A mua "Vàng hồng - Size 7" → chỉ trừ tồn kho của biến thể đó
- Khách hàng B muốn mua "Vàng trắng - Size 7" → vẫn còn hàng (tồn kho riêng)
- Nếu chỉ quản lý tồn kho ở cấp sản phẩm → không biết biến thể nào hết hàng

**Cơ chế rollup:**
```
products.stockQuantity = Σ(product_variants.stockQuantity) của tất cả biến thể active
```
→ Dùng để hiển thị tổng quan, còn quản lý chi tiết ở cấp biến thể.

### 4.4 Tại sao dùng Database Transaction?

Trong `confirmGrn()`, toàn bộ logic nằm trong `prisma.$transaction()`:

```typescript
return prisma.$transaction(async (tx) => {
  // Cập nhật tồn kho + tạo inventory_transactions
  // Nếu BẤT KỲ bước nào lỗi → tất cả rollback
});
```

**Tại sao?** Nếu phiếu GRN có 5 dòng sản phẩm:
- Dòng 1, 2, 3 cập nhật thành công
- Dòng 4 lỗi (VD: sản phẩm bị xóa)
- **Không có transaction:** Dòng 1-3 đã cập nhật → tồn kho sai
- **Có transaction:** Tất cả rollback → tồn kho không thay đổi → thông báo lỗi cho nhân viên sửa

> **Nguyên tắc ACID:** Atomicity (tất cả hoặc không gì cả) — đảm bảo dữ liệu luôn nhất quán.

---

## 5. Ưu điểm và nhược điểm của thiết kế hiện tại

### Ưu điểm

| # | Ưu điểm | Giải thích |
|---|---------|-----------|
| 1 | **Audit trail đầy đủ** | Mọi thay đổi tồn kho đều có lịch sử (ai, khi nào, tại sao) |
| 2 | **Workflow 2 bước an toàn** | DRAFT cho phép kiểm tra trước khi xác nhận |
| 3 | **Hỗ trợ biến thể** | Quản lý tồn kho chi tiết đến từng size/chất liệu |
| 4 | **Transaction an toàn** | Dùng DB transaction đảm bảo tính nhất quán |
| 5 | **Cảnh báo tồn kho thấp** | Tự động phát hiện SP/biến thể dưới ngưỡng `minStockLevel` |
| 6 | **Bulk import** | Hỗ trợ nhập hàng loạt theo SKU qua API |
| 7 | **Liên kết NCC rõ ràng** | Biết hàng nhập từ đâu, đối chiếu hóa đơn |

### Nhược điểm

| # | Nhược điểm | Giải thích | So sánh thực tế |
|---|-----------|-----------|-----------------|
| 1 | **Không thể sửa/hủy GRN đã xác nhận** | Nếu xác nhận sai, phải tạo giao dịch ADJUSTMENT để điều chỉnh thủ công | Shopify cho phép hủy phiếu nhận hàng |
| 2 | **Không có tính năng đặt hàng NCC (Purchase Order)** | Chỉ ghi nhận hàng đã nhận, không quản lý đơn đặt hàng gửi NCC | SAP có module Purchase Order riêng |
| 3 | **Trừ kho ngay khi đặt hàng** | Nếu khách đặt nhưng không thanh toán → tồn kho bị "khóa" | Tiki giữ hàng 30 phút rồi tự hủy đơn |
| 4 | **Chưa có multi-warehouse** | Chỉ quản lý 1 kho duy nhất | Các hệ thống lớn (Shopify Plus, SAP) hỗ trợ nhiều kho |

---

## 6. Ảnh hưởng cross-module — Module nào bị tác động?

### 6.1 Checklist ảnh hưởng

- [x] **Product (Sản phẩm):** Nhập kho cập nhật `stockQuantity` và `costPrice` trên bảng `products` và `product_variants`. Sản phẩm phải tồn tại trước khi nhập kho.

- [x] **ProductVariant (Biến thể):** Nếu sản phẩm có `hasVariants = true`, GRN bắt buộc phải chọn `variantId`. Sau khi nhập, hàm `rollupProductStock()` tự động tính lại tổng tồn kho ở cấp sản phẩm.

- [x] **Supplier (Nhà cung cấp):** Nhà cung cấp phải tồn tại trước khi tạo GRN. Không thể xóa NCC nếu đã có giao dịch nhập kho liên quan.

- [x] **Order (Đơn hàng):** Khi khách đặt hàng, hệ thống kiểm tra `stockQuantity`. Nếu đủ → trừ kho (tạo `inventory_transactions` type `ORDER_DEDUCT`). Nếu chưa nhập kho → đơn hàng bị từ chối.

- [x] **Return (Trả hàng):** Khi đơn trả hàng được duyệt, hệ thống tạo `inventory_transactions` type `RETURN_ADD` → hoàn lại tồn kho.

- [ ] **Report (Báo cáo):** `costPrice` từ GRN giúp tính lợi nhuận (Giá bán − Giá vốn). Nếu nhập kho với giá vốn sai → báo cáo lợi nhuận sai.

### 6.2 Sơ đồ luồng tồn kho toàn hệ thống

```
                    ┌─────────────┐
                    │  Nhà cung   │
                    │   cấp       │
                    └──────┬──────┘
                           │ cung cấp hàng
                           ▼
               ┌───────────────────────┐
               │  Phiếu nhập hàng     │
               │  (GRN - CONFIRMED)   │
               │  type: IMPORT (+)    │
               └───────────┬──────────┘
                           │ tăng tồn kho
                           ▼
              ┌────────────────────────┐
              │     TỒN KHO SẢN PHẨM  │
              │   products.stock       │◄──────────────┐
              │   variants.stock       │               │
              └─────┬──────────┬───────┘               │
                    │          │                        │
        đặt hàng   │          │ điều chỉnh     hoàn kho│
                    ▼          ▼                        │
           ┌────────────┐  ┌──────────────┐   ┌────────┴───────┐
           │ Đơn hàng   │  │ Điều chỉnh   │   │  Trả hàng      │
           │ORDER_DEDUCT│  │ ADJUSTMENT   │   │  RETURN_ADD (+) │
           │    (−)     │  │  (+/−)       │   │                 │
           └────────────┘  └──────────────┘   └─────────────────┘
```

---

## 7. Tổng kết các API Endpoint

| Method | Endpoint | Mô tả | Quyền |
|--------|---------|-------|-------|
| `GET` | `/api/suppliers` | Danh sách NCC (phân trang, tìm kiếm) | ADMIN/STAFF |
| `POST` | `/api/suppliers` | Tạo NCC mới | ADMIN/STAFF |
| `PUT` | `/api/suppliers/:id` | Cập nhật NCC | ADMIN/STAFF |
| `DELETE` | `/api/suppliers/:id` | Xóa NCC (nếu chưa có giao dịch) | ADMIN/STAFF |
| `GET` | `/api/grn` | Danh sách phiếu GRN (lọc status, NCC, tìm kiếm) | ADMIN/STAFF |
| `GET` | `/api/grn/:id` | Chi tiết 1 phiếu GRN | ADMIN/STAFF |
| `POST` | `/api/grn` | Tạo phiếu GRN mới (DRAFT) | ADMIN/STAFF |
| `PUT` | `/api/grn/:id/confirm` | Xác nhận phiếu GRN → cập nhật tồn kho | ADMIN/STAFF |
| `POST` | `/api/grn/bulk-import` | Nhập hàng loạt theo SKU | ADMIN/STAFF |
| `GET` | `/api/inventory` | Danh sách giao dịch tồn kho (phân trang, lọc) | ADMIN/STAFF |
| `GET` | `/api/inventory/low-stock` | Cảnh báo sản phẩm sắp/hết hàng | ADMIN/STAFF |
| `POST` | `/api/inventory` | Tạo giao dịch điều chỉnh thủ công | ADMIN/STAFF |

---

## 8. Giao diện quản trị (Frontend)

### 8.1 Trang Kho hàng (`/quan-tri/kho-hang`) — 3 tab

**Tab 1 — Tổng quan tồn kho:**
- 4 thẻ KPI: Tổng SKU, Sắp hết hàng (vàng), Hết hàng (đỏ), Giá trị tồn kho
- Bảng danh sách sản phẩm: Tên/SKU, Tồn kho, Tồn kho tối thiểu, Trạng thái, Điều chỉnh (+/−)
- Tìm kiếm theo tên hoặc SKU
- Lọc theo trạng thái: Tất cả, Còn hàng, Sắp hết, Hết hàng

**Tab 2 — Phiếu nhập hàng (GRN):**
- Form tạo phiếu: Chọn NCC, ngày nhận, số tham chiếu, ghi chú
- Bảng thêm dòng sản phẩm (động, thêm/xóa dòng)
- Tự động tính tổng giá trị
- Nút "Tạo phiếu" → gọi `POST /api/grn`

**Tab 3 — Lịch sử nhập hàng:**
- Bảng phân trang: Mã phiếu, Ngày, NCC, Số dòng, Tổng chi phí, Người tạo, Trạng thái
- Nút "Xem chi tiết" → dialog hiển thị toàn bộ thông tin
- Nút "Xác nhận" (chỉ hiện với phiếu DRAFT) → gọi `PUT /api/grn/:id/confirm`

### 8.2 Trang Nhà cung cấp (`/quan-tri/nha-cung-cap`)

- Bảng phân trang với tìm kiếm
- CRUD đầy đủ: Thêm, Sửa, Xem, Xóa (có xác nhận)
- Toggle trạng thái hoạt động

---

## 9. File quan trọng — Tham khảo khi cần đọc code

| Tầng | File | Nội dung |
|------|------|---------|
| Database | `backend/prisma/schema.prisma` | Toàn bộ schema, models, enums |
| Backend | `backend/src/services/grnService.ts` | Logic tạo/xác nhận GRN, bulk import |
| Backend | `backend/src/services/inventoryService.ts` | Logic giao dịch tồn kho, cảnh báo low-stock |
| Backend | `backend/src/services/supplierService.ts` | CRUD nhà cung cấp |
| Backend | `backend/src/services/variantService.ts` | Hàm `rollupProductStock()` |
| Backend | `backend/src/routes/grnRoute.ts` | Định nghĩa route GRN |
| Backend | `backend/src/routes/inventoryRoute.ts` | Định nghĩa route inventory |
| Backend | `backend/src/routes/supplierRoute.ts` | Định nghĩa route supplier |
| Frontend | `src/pages/admin/AdminInventory.tsx` | Giao diện 3-tab kho hàng |
| Frontend | `src/pages/admin/AdminSuppliers.tsx` | Giao diện quản lý NCC |
| Frontend | `src/services/adminService.ts` | Các hàm gọi API (dòng 580-623) |
| Frontend | `src/hooks/useAdminQueries.ts` | React Query hooks (dòng 318-530) |
