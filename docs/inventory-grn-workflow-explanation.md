# Giải thích chi tiết Module Quản lý Kho hàng & Quy trình Phiếu nhập hàng (GRN)

> Tài liệu này giải thích toàn bộ nghiệp vụ module Kho hàng trong hệ thống Linea Jewelry, tập trung vào quy trình tạo Phiếu nhập hàng (GRN — Goods Receipt Note) và các bảng cơ sở dữ liệu tham gia. Mục tiêu: giúp sinh viên hiểu rõ logic để trình bày với giảng viên hướng dẫn và tự kiểm tra tính đúng đắn của dữ liệu.

---

## 1. Tổng quan module Kho hàng

### 1.1 Mục tiêu của module

Module Kho hàng giải quyết 3 bài toán cốt lõi trong quản lý cửa hàng trang sức:

| Bài toán | Giải pháp |
|----------|-----------|
| **Biết hiện tại còn bao nhiêu hàng?** | Trang "Tổng quan tồn kho" — hiển thị tồn kho từng sản phẩm/SKU, phân loại theo trạng thái (Còn hàng / Sắp hết / Hết hàng) |
| **Nhập hàng từ nhà cung cấp vào kho như thế nào?** | Phiếu nhập hàng (GRN) — ghi nhận nguồn hàng, số lượng, giá nhập, nhà cung cấp |
| **Ai đã thay đổi tồn kho, khi nào, vì lý do gì?** | Lịch sử giao dịch kho (Inventory Transactions) — nhật ký kiểm toán tự động |

### 1.2 Giao diện 3 tab trên trang Kho hàng

Trang admin `/quan-tri/kho-hang` chia thành 3 tab:

```
┌─────────────────────┬──────────────────────┬─────────────────────┐
│ Tổng quan tồn kho   │ Phiếu nhập hàng (GRN)│ Lịch sử nhập hàng  │
└─────────────────────┴──────────────────────┴─────────────────────┘
```

- **Tab 1 — Tổng quan tồn kho:** Hiển thị danh sách sản phẩm với số lượng tồn kho, tồn kho tối thiểu, trạng thái. Có 4 thẻ thống kê (Tổng SKU, Sắp hết hàng, Hết hàng, Giá trị tồn kho). Hỗ trợ lọc theo danh mục, trạng thái tồn kho, tìm kiếm theo tên/SKU. Có nút "Điều chỉnh" để thay đổi tồn kho nhanh.
- **Tab 2 — Phiếu nhập hàng (GRN):** Form tạo phiếu nhập mới — chọn nhà cung cấp, ngày nhập, thêm sản phẩm, nhập số lượng và giá nhập.
- **Tab 3 — Lịch sử nhập hàng:** Danh sách tất cả phiếu nhập đã tạo, có thể xem chi tiết, xác nhận (DRAFT → CONFIRMED), hoặc xoá (chỉ DRAFT).

### 1.3 Sơ đồ dòng chảy tồn kho

```
                    ╔══════════════════════════════════╗
                    ║     NGUỒN VÀO (Tăng tồn kho)    ║
                    ╠══════════════════════════════════╣
                    ║ 1. Xác nhận Phiếu nhập (GRN)    ║──── type: IMPORT
                    ║ 2. Huỷ đơn hàng                 ║──── type: RETURN_ADD
                    ║ 3. Xử lý hoàn trả / hoàn tiền   ║──── type: RETURN_ADD
                    ║ 4. Điều chỉnh tay (tăng)         ║──── type: ADJUSTMENT
                    ╚═══════════════╤══════════════════╝
                                    │
                                    ▼
                    ┌───────────────────────────────────┐
                    │   products.stockQuantity           │
                    │   product_variants.stockQuantity   │
                    └───────────────────────────────────┘
                                    │
                                    ▼
                    ╔══════════════════════════════════╗
                    ║     NGUỒN RA (Giảm tồn kho)     ║
                    ╠══════════════════════════════════╣
                    ║ 1. Đặt đơn hàng                 ║──── type: ORDER_DEDUCT
                    ║ 2. Xuất kho thủ công             ║──── type: EXPORT
                    ║ 3. Điều chỉnh tay (giảm)         ║──── type: ADJUSTMENT
                    ╚══════════════════════════════════╝

    Mọi thay đổi đều được ghi vào bảng: inventory_transactions
```

---

## 2. Các bảng cơ sở dữ liệu đóng vai trò chính

### 2.1 Sơ đồ quan hệ giữa các bảng

```
suppliers ──────────┐
                    │ supplierId
                    ▼
              goods_receipt_notes ◄──── users (staffId)
                    │
                    │ grnId
                    ▼
          goods_receipt_note_items
                │           │
     productId │           │ variantId (tuỳ chọn)
                ▼           ▼
            products ◄── product_variants
                │           │
                └─────┬─────┘
                      │
                      ▼
          inventory_transactions ◄──── goods_receipt_notes (grnId)
                                 ◄──── suppliers (supplierId)
                                 ◄──── users (staffId)
```

### 2.2 Bảng `suppliers` (Nhà cung cấp)

> **Vai trò:** Lưu thông tin nhà cung cấp hàng hoá. Mỗi Phiếu nhập hàng bắt buộc phải liên kết với 1 nhà cung cấp.

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `id` | String (CUID) | Khoá chính |
| `name` | String | Tên nhà cung cấp (bắt buộc) |
| `taxCode` | String? | Mã số thuế |
| `address` | String? | Địa chỉ |
| `phone` | String? | Số điện thoại |
| `email` | String? | Email liên hệ |
| `contactPerson` | String? | Người liên hệ |
| `paymentTerms` | String? | Điều khoản thanh toán |
| `isActive` | Boolean | Đang hoạt động hay không (mặc định: true) |

**Tham gia trong GRN:** Khi tạo phiếu nhập, admin chọn nhà cung cấp từ danh sách dropdown → `supplierId` được lưu vào bảng `goods_receipt_notes`.

---

### 2.3 Bảng `products` (Sản phẩm) — Các cột liên quan đến tồn kho

> **Vai trò:** Chứa thông tin sản phẩm. Các cột quan trọng cho tồn kho:

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `id` | String (CUID) | Khoá chính |
| `name` | String | Tên sản phẩm |
| `sku` | String? (unique) | Mã SKU — dùng để tra cứu nhanh |
| `costPrice` | Decimal(12,2)? | Giá nhập — dùng tính giá trị tồn kho |
| `stockQuantity` | Int | **Số lượng tồn kho hiện tại** (mặc định: 0) |
| `minStockLevel` | Int | **Ngưỡng cảnh báo sắp hết hàng** (mặc định: 5) |
| `hasVariants` | Boolean | **Sản phẩm có biến thể không?** (mặc định: false) |
| `status` | ProductStatus | DRAFT / ACTIVE / INACTIVE / DELETED |

**Quy tắc quan trọng:**
- Nếu `hasVariants = false` → `stockQuantity` được cập nhật **trực tiếp** khi nhập/xuất kho
- Nếu `hasVariants = true` → `stockQuantity` **không được cập nhật trực tiếp**, mà được **tự động tính** = tổng `stockQuantity` của tất cả biến thể đang hoạt động (cơ chế Rollup — xem mục 5)

---

### 2.4 Bảng `product_variants` (Biến thể sản phẩm) — Các cột liên quan đến tồn kho

> **Vai trò:** Mỗi sản phẩm có thể có nhiều biến thể (ví dụ: kích thước 6, 7, 8 hoặc chất liệu Vàng, Bạc). Mỗi biến thể quản lý tồn kho riêng.

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `id` | String (CUID) | Khoá chính |
| `productId` | String | FK → `products.id` |
| `sku` | String (unique) | Mã SKU riêng của biến thể |
| `costPrice` | Decimal(12,2)? | Giá nhập riêng của biến thể |
| `stockQuantity` | Int | **Tồn kho riêng của biến thể** (mặc định: 0) |
| `isActive` | Boolean | Biến thể đang hoạt động? (mặc định: true) |

**Ví dụ:** Sản phẩm "Nhẫn bạc" có 3 biến thể:

| Biến thể | SKU | stockQuantity |
|----------|-----|---------------|
| Size 6 | NB-S6 | 10 |
| Size 7 | NB-S7 | 5 |
| Size 8 | NB-S8 | 3 |

→ `products.stockQuantity` tự động = 10 + 5 + 3 = **18** (nhờ cơ chế Rollup)

---

### 2.5 Bảng `goods_receipt_notes` (Phiếu nhập hàng — GRN)

> **Vai trò:** Đây là bảng trung tâm của quy trình nhập hàng. Mỗi bản ghi đại diện cho 1 lần nhập hàng từ nhà cung cấp.

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `id` | String (CUID) | Khoá chính |
| `grnCode` | String (unique) | **Mã phiếu nhập** — tự sinh theo định dạng `GRN-YYYY-NNNN` (VD: `GRN-2026-0001`) |
| `supplierId` | String | FK → `suppliers.id` — nhà cung cấp nào |
| `staffId` | String | FK → `users.id` — nhân viên nào tạo phiếu |
| `status` | GrnStatus | **DRAFT** (nháp) hoặc **CONFIRMED** (đã xác nhận) |
| `receiptDate` | DateTime | Ngày nhận hàng |
| `referenceNumber` | String? | Số tham chiếu (hoá đơn nhà cung cấp, v.v.) |
| `notes` | String? | Ghi chú |
| `totalCost` | Decimal(12,2) | **Tổng giá trị phiếu nhập** = Σ(quantity × unitCost) |
| `confirmedAt` | DateTime? | Thời điểm xác nhận (null nếu còn DRAFT) |
| `createdAt` | DateTime | Thời điểm tạo |
| `updatedAt` | DateTime | Thời điểm cập nhật lần cuối |

**Hai trạng thái của GRN:**

```
     ┌──────────┐                          ┌─────────────┐
     │  DRAFT   │ ── Nhấn "Xác nhận" ──▶  │  CONFIRMED  │
     │ (Nháp)   │                          │ (Đã duyệt)  │
     └──────────┘                          └─────────────┘
      Có thể:                               KHÔNG thể:
      ✅ Sửa                                ❌ Sửa
      ✅ Xoá                                ❌ Xoá
      ❌ Chưa cộng tồn kho                  ✅ Tồn kho ĐÃ được cộng
```

**Tại sao lại tách DRAFT / CONFIRMED?**
- **Lý do thực tế:** Khi nhân viên nhập liệu, có thể nhập sai số lượng hoặc chọn sai sản phẩm. Trạng thái DRAFT cho phép chỉnh sửa thoải mái trước khi "chốt".
- **Lý do kỹ thuật:** Nếu cộng tồn kho ngay khi tạo, sau đó sửa lại phiếu → phải trừ ra rồi cộng lại, rất phức tạp và dễ sai. Tách 2 bước giúp logic đơn giản và an toàn hơn.
- **So sánh thực tế:** Các hệ thống ERP lớn (SAP, Odoo) đều dùng cơ chế tương tự — Purchase Receipt ở trạng thái Draft sẽ không ảnh hưởng đến Stock Ledger cho đến khi Submit/Confirm.

---

### 2.6 Bảng `goods_receipt_note_items` (Chi tiết từng dòng sản phẩm trong phiếu nhập)

> **Vai trò:** Mỗi Phiếu nhập có thể chứa nhiều sản phẩm. Bảng này lưu từng dòng sản phẩm.

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `id` | String (CUID) | Khoá chính |
| `grnId` | String | FK → `goods_receipt_notes.id` (xoá cascade khi xoá GRN) |
| `productId` | String | FK → `products.id` — sản phẩm nào |
| `variantId` | String? | FK → `product_variants.id` — biến thể nào (null nếu sản phẩm không có biến thể) |
| `quantity` | Int | **Số lượng nhập** |
| `unitCost` | Decimal(12,2) | **Giá nhập đơn vị** (VNĐ) |

**Lưu ý:** Bảng này **chỉ lưu trữ thông tin** — nó KHÔNG tự động thay đổi tồn kho. Tồn kho chỉ thay đổi khi GRN được xác nhận (CONFIRMED).

---

### 2.7 Bảng `inventory_transactions` (Nhật ký giao dịch kho)

> **Vai trò:** Đây là "sổ kế toán" của kho hàng. Mỗi khi tồn kho thay đổi (tăng hoặc giảm), 1 bản ghi được tạo ở đây. Dùng để kiểm toán (audit trail) — trả lời câu hỏi "ai đã thay đổi tồn kho, khi nào, vì sao?"

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `id` | String (CUID) | Khoá chính |
| `productId` | String | FK → `products.id` — sản phẩm bị ảnh hưởng |
| `variantId` | String? | FK → `product_variants.id` — biến thể bị ảnh hưởng |
| `type` | InventoryType | **Loại giao dịch** (xem bảng dưới) |
| `quantity` | Int | **Số lượng thay đổi** (dương = nhập vào, âm = xuất ra) |
| `costPrice` | Decimal(12,2)? | Giá nhập tại thời điểm giao dịch |
| `reason` | String? | Lý do (VD: "GRN GRN-2026-0001") |
| `supplierId` | String? | FK → `suppliers.id` (chỉ có khi type = IMPORT) |
| `staffId` | String? | FK → `users.id` — nhân viên thực hiện |
| `grnId` | String? | FK → `goods_receipt_notes.id` — liên kết đến phiếu nhập |
| `orderId` | String? | FK → `orders.id` — liên kết đến đơn hàng (khi type = ORDER_DEDUCT) |
| `orderItemId` | String? | FK → `order_items.id` — chi tiết đơn hàng |
| `createdAt` | DateTime | Thời điểm giao dịch |

**Các loại giao dịch (InventoryType):**

| Giá trị | Ý nghĩa | Khi nào xảy ra | quantity |
|---------|---------|----------------|----------|
| `IMPORT` | Nhập hàng từ nhà cung cấp | Xác nhận Phiếu nhập (GRN) | **Dương** (+) |
| `EXPORT` | Xuất kho thủ công | Nhân viên điều chỉnh giảm | **Âm** (−) |
| `ADJUSTMENT` | Kiểm kê / điều chỉnh | Chênh lệch kiểm kho thực tế | Dương hoặc Âm |
| `ORDER_DEDUCT` | Trừ kho khi đặt hàng | Khách đặt đơn hàng thành công | **Âm** (−) |
| `RETURN_ADD` | Hoàn kho khi trả hàng/huỷ đơn | Huỷ đơn hoặc duyệt hoàn trả | **Dương** (+) |

---

## 3. Quy trình tạo Phiếu nhập hàng (GRN) — Từng bước chi tiết

### Bước 1: Tạo GRN (trạng thái DRAFT)

**Người dùng thao tác trên giao diện:**
1. Vào tab "Phiếu nhập hàng (GRN)"
2. Chọn **Nhà cung cấp** từ dropdown
3. Chọn **Ngày nhận hàng** (mặc định là hôm nay)
4. (Tuỳ chọn) Nhập **Số tham chiếu**
5. Thêm sản phẩm bằng 1 trong 3 cách:
   - **Tìm & chọn từng sản phẩm** (combobox tìm kiếm)
   - **Chọn hàng loạt** (dialog checkbox nhiều sản phẩm)
   - **Tạo sản phẩm mới nhanh** (dialog tạo sản phẩm DRAFT rồi thêm vào phiếu)
6. Với mỗi dòng sản phẩm:
   - Nếu sản phẩm có biến thể → chọn biến thể từ dropdown
   - Nhập **Số lượng nhập**
   - Nhập **Giá nhập đơn vị**
7. (Tuỳ chọn) Nhập **Ghi chú**
8. Nhấn nút **"Tạo phiếu nhập hàng"**

**Hệ thống xử lý khi nhấn "Tạo phiếu nhập hàng":**

```
Frontend (POST /api/grn)
    │
    ▼
Backend: grnService.createGrn(staffId, input)
    │
    ├── 1. Kiểm tra nhà cung cấp có tồn tại?
    │      → Truy vấn bảng: suppliers (WHERE id = supplierId)
    │      → Nếu không tồn tại: lỗi "Supplier not found"
    │
    ├── 2. Kiểm tra danh sách sản phẩm có hợp lệ?
    │      → Truy vấn bảng: products (WHERE id IN [...productIds])
    │      → Với mỗi sản phẩm: nếu hasVariants = true mà không có variantId → lỗi
    │
    ├── 3. Tính tổng giá trị phiếu
    │      → totalCost = Σ (quantity × unitCost) cho mỗi dòng
    │
    ├── 4. Tạo mã phiếu tự động (trong Transaction)
    │      → Tìm GRN mới nhất cùng năm: "GRN-2026-XXXX"
    │      → Lấy số thứ tự + 1, đệm 0 đến 4 chữ số
    │      → VD: GRN-2026-0001, GRN-2026-0002, ...
    │
    └── 5. GHI DỮ LIỆU (trong cùng Transaction):
           │
           ├── Ghi vào bảng: goods_receipt_notes
           │   → grnCode, supplierId, staffId, status='DRAFT',
           │     receiptDate, referenceNumber, notes, totalCost
           │
           └── Ghi vào bảng: goods_receipt_note_items (nhiều dòng)
               → grnId, productId, variantId, quantity, unitCost
```

**⚠️ QUAN TRỌNG: Ở bước này, KHÔNG có thay đổi nào xảy ra với:**
- ❌ Bảng `products` (stockQuantity không đổi)
- ❌ Bảng `product_variants` (stockQuantity không đổi)
- ❌ Bảng `inventory_transactions` (không có bản ghi mới)

**Lý do:** Phiếu nhập vẫn ở trạng thái DRAFT — chỉ là "bản nháp" ghi nhận ý định nhập hàng, chưa chính thức.

---

### Bước 2: Xác nhận GRN (DRAFT → CONFIRMED)

**Người dùng thao tác:**
1. Vào tab "Lịch sử nhập hàng"
2. Tìm phiếu DRAFT cần xác nhận
3. Nhấn nút **"Xác nhận"** (nút xanh lá)

**Hệ thống xử lý khi nhấn "Xác nhận" — ĐÂY LÀ BƯỚC QUAN TRỌNG NHẤT:**

```
Frontend (PUT /api/grn/:id/confirm)
    │
    ▼
Backend: grnService.confirmGrn(id, staffId)
    │
    ├── 1. Lấy GRN và danh sách items
    │      → Truy vấn: goods_receipt_notes + goods_receipt_note_items
    │      → Kiểm tra status ≠ 'CONFIRMED' (tránh xác nhận trùng)
    │
    └── 2. TRONG MỘT TRANSACTION DUY NHẤT, xử lý TỪNG dòng sản phẩm:
           │
           │  ┌─────────── Với mỗi item trong GRN ───────────┐
           │  │                                                │
           │  │  Nếu item.variantId CÓ giá trị (sản phẩm có biến thể):
           │  │  ├── Cập nhật bảng: product_variants             │
           │  │  │   SET stockQuantity = stockQuantity + quantity │
           │  │  │   WHERE id = item.variantId                   │
           │  │  │                                                │
           │  │  └── Chạy ROLLUP (xem mục 5):                   │
           │  │      → Tính tổng stockQuantity tất cả biến thể  │
           │  │        đang hoạt động của sản phẩm               │
           │  │      → Cập nhật bảng: products                   │
           │  │        SET stockQuantity = tổng đó               │
           │  │                                                │
           │  │  Nếu item.variantId KHÔNG CÓ (sản phẩm đơn giản):
           │  │  └── Cập nhật bảng: products                     │
           │  │      SET stockQuantity = stockQuantity + quantity │
           │  │      WHERE id = item.productId                   │
           │  │                                                │
           │  │  Sau đó (cho cả 2 trường hợp):                  │
           │  │  └── Tạo bản ghi mới trong: inventory_transactions
           │  │      → productId, variantId, type='IMPORT',      │
           │  │        quantity (dương), costPrice = unitCost,    │
           │  │        supplierId, staffId, grnId,               │
           │  │        reason = "GRN GRN-2026-XXXX"              │
           │  │                                                │
           │  └────────────────────────────────────────────────┘
           │
           └── 3. Cập nhật bảng: goods_receipt_notes
                  SET status = 'CONFIRMED', confirmedAt = now()
```

**Tóm tắt các bảng bị thay đổi khi xác nhận GRN:**

| Bảng | Thay đổi | Số bản ghi ảnh hưởng |
|------|----------|---------------------|
| `product_variants` | `stockQuantity` += quantity | 1 bản ghi cho mỗi item có variantId |
| `products` | `stockQuantity` += quantity (hoặc = tổng rollup) | 1 bản ghi cho mỗi sản phẩm trong GRN |
| `inventory_transactions` | Tạo bản ghi MỚI (type = IMPORT) | 1 bản ghi cho MỖI item trong GRN |
| `goods_receipt_notes` | `status` = CONFIRMED, `confirmedAt` = now | 1 bản ghi (chính phiếu đó) |

---

## 4. Ví dụ cụ thể với dữ liệu mẫu

### Kịch bản: Nhập 2 sản phẩm từ nhà cung cấp "PNJ"

**Sản phẩm trong phiếu nhập:**

| # | Sản phẩm | SKU | Có biến thể? | Biến thể chọn | Số lượng | Giá nhập |
|---|----------|-----|-------------|----------------|----------|----------|
| 1 | Bông tai Bạc đính đá | BTB-001 | Không | — | 10 | 150,000đ |
| 2 | Nhẫn vàng 14K | NV-001 | Có | Size 7 (NV-S7) | 5 | 3,200,000đ |

---

#### TRƯỚC KHI TẠO GRN

**Bảng `products`:**

| id | name | sku | stockQuantity | hasVariants |
|----|------|-----|---------------|-------------|
| prod_A | Bông tai Bạc đính đá | BTB-001 | **6** | false |
| prod_B | Nhẫn vàng 14K | NV-001 | **12** | true |

**Bảng `product_variants` (cho prod_B):**

| id | productId | sku | stockQuantity | isActive |
|----|-----------|-----|---------------|----------|
| var_1 | prod_B | NV-S6 | 4 | true |
| var_2 | prod_B | NV-S7 | **5** | true |
| var_3 | prod_B | NV-S8 | 3 | true |

> prod_B.stockQuantity = 4 + 5 + 3 = 12 ✓ (đúng với rollup)

---

#### SAU BƯỚC 1: Tạo GRN (DRAFT)

**Bảng `goods_receipt_notes` — Thêm 1 bản ghi:**

| id | grnCode | supplierId | staffId | status | receiptDate | totalCost | confirmedAt |
|----|---------|-----------|---------|--------|-------------|-----------|-------------|
| grn_1 | GRN-2026-0003 | sup_PNJ | staff_01 | **DRAFT** | 2026-04-17 | 17,500,000 | **null** |

> totalCost = (10 × 150,000) + (5 × 3,200,000) = 1,500,000 + 16,000,000 = 17,500,000đ

**Bảng `goods_receipt_note_items` — Thêm 2 bản ghi:**

| id | grnId | productId | variantId | quantity | unitCost |
|----|-------|-----------|-----------|----------|----------|
| item_1 | grn_1 | prod_A | null | 10 | 150,000 |
| item_2 | grn_1 | prod_B | var_2 | 5 | 3,200,000 |

**⚠️ Bảng `products`, `product_variants`, `inventory_transactions` → KHÔNG THAY ĐỔI GÌ**

---

#### SAU BƯỚC 2: Xác nhận GRN (CONFIRMED)

**Bảng `products` — Cập nhật stockQuantity:**

| id | name | sku | stockQuantity | hasVariants | Thay đổi |
|----|------|-----|---------------|-------------|----------|
| prod_A | Bông tai Bạc đính đá | BTB-001 | **16** | false | 6 + 10 = 16 (cộng trực tiếp) |
| prod_B | Nhẫn vàng 14K | NV-001 | **17** | true | Rollup: 4 + 10 + 3 = 17 |

**Bảng `product_variants` — Cập nhật stockQuantity:**

| id | productId | sku | stockQuantity | Thay đổi |
|----|-----------|-----|---------------|----------|
| var_1 | prod_B | NV-S6 | 4 | Không đổi |
| var_2 | prod_B | NV-S7 | **10** | 5 + 5 = 10 ✅ |
| var_3 | prod_B | NV-S8 | 3 | Không đổi |

> prod_B.stockQuantity = 4 + **10** + 3 = **17** (tính lại bằng rollup)

**Bảng `inventory_transactions` — Thêm 2 bản ghi:**

| id | productId | variantId | type | quantity | costPrice | reason | supplierId | grnId |
|----|-----------|-----------|------|----------|-----------|--------|-----------|-------|
| txn_1 | prod_A | null | IMPORT | **+10** | 150,000 | GRN GRN-2026-0003 | sup_PNJ | grn_1 |
| txn_2 | prod_B | var_2 | IMPORT | **+5** | 3,200,000 | GRN GRN-2026-0003 | sup_PNJ | grn_1 |

**Bảng `goods_receipt_notes` — Cập nhật trạng thái:**

| id | grnCode | status | confirmedAt |
|----|---------|--------|-------------|
| grn_1 | GRN-2026-0003 | **CONFIRMED** | **2026-04-17T10:30:00Z** |

---

## 5. Cơ chế Rollup — Tổng hợp tồn kho từ biến thể lên sản phẩm

### Vấn đề cần giải quyết

Sản phẩm có biến thể (ví dụ: 1 nhẫn có 3 size) → tồn kho được quản lý ở cấp biến thể. Nhưng trang tổng quan cần hiển thị tổng tồn kho ở cấp sản phẩm. Làm sao đồng bộ?

### Giải pháp: Hàm `rollupProductStock()`

**File:** `backend/src/services/variantService.ts` (dòng 26-38)

```typescript
async function rollupProductStock(tx, productId) {
  // Bước 1: Tính tổng stockQuantity của tất cả biến thể ĐANG HOẠT ĐỘNG
  const result = await tx.productVariant.aggregate({
    where: { productId, isActive: true },
    _sum: { stockQuantity: true },
  });
  
  // Bước 2: Ghi đè products.stockQuantity bằng tổng đó
  await tx.product.update({
    where: { id: productId },
    data: { stockQuantity: result._sum.stockQuantity ?? 0 },
  });
}
```

### Khi nào rollup được gọi?

| Sự kiện | File gọi |
|---------|----------|
| Xác nhận GRN (nhập hàng cho biến thể) | `grnService.ts` dòng 207 |
| Đặt đơn hàng (trừ kho biến thể) | `orderService.ts` |
| Huỷ đơn hàng (hoàn kho biến thể) | `orderService.ts` |
| Hoàn trả / hoàn tiền | `returnService.ts` |
| Điều chỉnh tồn kho thủ công | `inventoryService.ts` |
| Tạo / cập nhật / xoá biến thể | `variantService.ts` |

### Tại sao chọn rollup thay vì tính tổng mỗi lần hiển thị?

| Phương án | Ưu điểm | Nhược điểm |
|-----------|---------|------------|
| **Rollup (đang dùng)** | Truy vấn sản phẩm nhanh (không cần JOIN), stockQuantity luôn sẵn sàng | Cần gọi rollup sau mỗi thay đổi biến thể |
| **Tính tổng khi hiển thị** | Luôn chính xác, không cần rollup | Mỗi lần lấy danh sách sản phẩm phải JOIN + SUM, chậm hơn khi có nhiều sản phẩm |

→ Rollup phù hợp hơn vì: tồn kho thay đổi ít (chỉ khi nhập/xuất), nhưng hiển thị nhiều (mỗi lần load trang). Đánh đổi chút xử lý khi thay đổi để tối ưu hiệu năng đọc.

---

## 6. Cơ chế bảo vệ dữ liệu

### 6.1 Database Transaction (Giao dịch CSDL)

Tất cả các thao tác ghi dữ liệu trong quy trình GRN đều được bọc trong `prisma.$transaction()`. Điều này đảm bảo tính **nguyên tử (atomicity)**:

> **Nếu bất kỳ bước nào trong transaction thất bại → TẤT CẢ các thay đổi đều bị rollback (huỷ bỏ), dữ liệu quay về trạng thái ban đầu.**

**Ví dụ:** Khi xác nhận GRN có 3 items:
- Item 1: cập nhật stock thành công ✅
- Item 2: cập nhật stock thành công ✅
- Item 3: lỗi (ví dụ: variant không tồn tại) ❌
- → **Cả item 1 và item 2 cũng bị rollback**, stock không thay đổi gì

### 6.2 Database Constraint (Ràng buộc CSDL)

Hệ thống có 2 ràng buộc CHECK ở cấp database:

```sql
-- Tồn kho sản phẩm không được âm
ALTER TABLE "products" ADD CONSTRAINT "products_stock_non_negative" 
    CHECK ("stockQuantity" >= 0);

-- Tồn kho biến thể không được âm
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_stock_non_negative" 
    CHECK ("stockQuantity" >= 0);
```

**Ý nghĩa:** Ngay cả khi code ứng dụng có bug, database sẽ **từ chối** bất kỳ thao tác nào khiến stockQuantity < 0. Đây là tuyến phòng thủ cuối cùng.

### 6.3 Idempotency (Tính bất biến)

Hàm `confirmGrn()` kiểm tra `if (grn.status === 'CONFIRMED')` trước khi xử lý → **nếu nhấn "Xác nhận" 2 lần liên tiếp, lần thứ 2 sẽ bị từ chối**. Tồn kho không bị cộng gấp đôi.

### 6.4 Cascade Delete

`goods_receipt_note_items` có `onDelete: Cascade` → khi xoá GRN (DRAFT), tất cả items tự động bị xoá theo, không bị rác dữ liệu.

---

## 7. Hướng dẫn kiểm tra thủ công bằng SQL

Bạn có thể dùng các câu SQL sau để kiểm tra dữ liệu trước và sau mỗi thao tác. Chạy trong terminal hoặc công cụ quản lý CSDL (pgAdmin, DBeaver, v.v.).

### 7.1 Kiểm tra tồn kho sản phẩm hiện tại

```sql
-- Xem tồn kho tất cả sản phẩm (không bao gồm DELETED)
SELECT id, name, sku, "stockQuantity", "minStockLevel", "hasVariants", status
FROM products
WHERE status != 'DELETED'
ORDER BY name;
```

### 7.2 Kiểm tra tồn kho biến thể

```sql
-- Xem tồn kho biến thể của 1 sản phẩm cụ thể
SELECT pv.id, pv.sku, pv."stockQuantity", pv."isActive",
       p.name AS product_name, p."stockQuantity" AS product_total
FROM product_variants pv
JOIN products p ON pv."productId" = p.id
WHERE p.sku = 'NV-001'   -- Thay bằng SKU sản phẩm cần kiểm tra
ORDER BY pv.sku;
```

### 7.3 Kiểm tra rollup có đúng không

```sql
-- So sánh stockQuantity của sản phẩm với tổng biến thể
SELECT p.id, p.name, p."stockQuantity" AS product_stock,
       COALESCE(SUM(pv."stockQuantity") FILTER (WHERE pv."isActive" = true), 0) AS variant_total,
       CASE 
         WHEN p."hasVariants" = true 
              AND p."stockQuantity" != COALESCE(SUM(pv."stockQuantity") FILTER (WHERE pv."isActive" = true), 0)
         THEN '❌ SAI — Cần rollup lại!'
         ELSE '✅ Đúng'
       END AS check_result
FROM products p
LEFT JOIN product_variants pv ON pv."productId" = p.id
WHERE p."hasVariants" = true AND p.status != 'DELETED'
GROUP BY p.id, p.name, p."stockQuantity", p."hasVariants"
ORDER BY p.name;
```

### 7.4 Xem danh sách Phiếu nhập hàng

```sql
-- Xem tất cả GRN với nhà cung cấp và nhân viên tạo
SELECT g."grnCode", g.status, g."receiptDate", g."totalCost", g."confirmedAt",
       s.name AS supplier_name,
       u."firstName" || ' ' || u."lastName" AS staff_name
FROM goods_receipt_notes g
JOIN suppliers s ON g."supplierId" = s.id
JOIN users u ON g."staffId" = u.id
ORDER BY g."createdAt" DESC;
```

### 7.5 Xem chi tiết 1 Phiếu nhập cụ thể

```sql
-- Xem items trong 1 GRN
SELECT gi.quantity, gi."unitCost", 
       gi.quantity * gi."unitCost" AS total,
       p.name AS product_name, p.sku AS product_sku,
       pv.sku AS variant_sku
FROM goods_receipt_note_items gi
JOIN products p ON gi."productId" = p.id
LEFT JOIN product_variants pv ON gi."variantId" = pv.id
JOIN goods_receipt_notes g ON gi."grnId" = g.id
WHERE g."grnCode" = 'GRN-2026-0003'   -- Thay bằng mã GRN cần xem
ORDER BY p.name;
```

### 7.6 Xem lịch sử giao dịch kho

```sql
-- Xem tất cả giao dịch kho liên quan đến 1 GRN
SELECT it.type, it.quantity, it."costPrice", it.reason, it."createdAt",
       p.name AS product_name, p.sku AS product_sku,
       pv.sku AS variant_sku,
       s.name AS supplier_name
FROM inventory_transactions it
JOIN products p ON it."productId" = p.id
LEFT JOIN product_variants pv ON it."variantId" = pv.id
LEFT JOIN suppliers s ON it."supplierId" = s.id
WHERE it."grnId" = 'grn_1'   -- Thay bằng ID của GRN cần xem
ORDER BY it."createdAt";
```

### 7.7 Kiểm tra trước và sau khi xác nhận GRN

**Quy trình kiểm tra:**

```
1. Chạy SQL 7.1 + 7.2 → Ghi lại tồn kho TRƯỚC
2. Xác nhận GRN trên giao diện
3. Chạy SQL 7.1 + 7.2 → Ghi lại tồn kho SAU
4. Kiểm tra:
   • Sản phẩm không có biến thể: stockQuantity SAU = stockQuantity TRƯỚC + quantity trong GRN
   • Sản phẩm có biến thể: variant.stockQuantity SAU = variant.stockQuantity TRƯỚC + quantity
   • Rollup: product.stockQuantity SAU = tổng tất cả variant.stockQuantity (chạy SQL 7.3)
5. Chạy SQL 7.6 → Kiểm tra có đúng 1 bản ghi inventory_transaction mới cho mỗi item
```

---

## 8. Tóm tắt: Bảng nào tham gia ở mỗi bước?

| Bước | Bảng ghi (INSERT) | Bảng cập nhật (UPDATE) | Bảng đọc (SELECT) |
|------|-------------------|----------------------|-------------------|
| **Tạo GRN (DRAFT)** | `goods_receipt_notes` ✅ | — | `suppliers` |
| | `goods_receipt_note_items` ✅ | — | `products` |
| **Xác nhận GRN** | `inventory_transactions` ✅ | `products` (stockQuantity) ✅ | `goods_receipt_notes` |
| | — | `product_variants` (stockQuantity) ✅ | `goods_receipt_note_items` |
| | — | `goods_receipt_notes` (status, confirmedAt) ✅ | — |
| **Sửa GRN (DRAFT)** | `goods_receipt_note_items` (tạo mới) ✅ | `goods_receipt_notes` ✅ | `goods_receipt_notes` |
| | — | — | `products` |
| **Xoá GRN (DRAFT)** | — | — | `goods_receipt_notes` |
| | (Cascade xoá `goods_receipt_note_items`) | — | — |

---

## 9. Các file mã nguồn liên quan

| Chức năng | File | Dòng quan trọng |
|----------|------|-----------------|
| Schema CSDL | `backend/prisma/schema.prisma` | Dòng 153-169 (Supplier), 266-307 (Product), 327-350 (ProductVariant), 584-610 (InventoryTransaction), 612-645 (GRN + Items) |
| Service tạo/xác nhận GRN | `backend/src/services/grnService.ts` | Dòng 32-100 (createGrn), 191-246 (confirmGrn) |
| Hàm Rollup | `backend/src/services/variantService.ts` | Dòng 26-38 (rollupProductStock) |
| Service tồn kho | `backend/src/services/inventoryService.ts` | Dòng 186-268 (createTransaction), 327-352 (getInventoryStats) |
| Controller GRN | `backend/src/controllers/grnController.ts` | Điều phối request/response |
| Routes GRN | `backend/src/routes/grnRoute.ts` | Định nghĩa endpoints API |
| Trang admin Kho hàng | `src/pages/admin/AdminInventory.tsx` | Giao diện 3 tab |
| API client | `src/services/adminService.ts` | Gọi API từ frontend |
| React Query hooks | `src/hooks/useAdminQueries.ts` | useCreateGrn, useConfirmGrn, v.v. |
