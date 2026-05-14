# Cập nhật cơ sở dữ liệu cho Báo cáo DACN — v1.1

> **Mục đích:** Tài liệu này liệt kê **những phần cần sửa** trong file Word `Bao-cao-DACN_2.docx` (Mục **4.2.2 Danh sách các bảng** và **4.2.3 Chi tiết cơ sở dữ liệu**) để khớp với schema Prisma hiện tại (`backend/prisma/schema.prisma`).
>
> Ngày cập nhật: **2026-05-02**
> File Word: `my-word-report/Bao-cao-DACN_2.docx`
> Schema: `backend/prisma/schema.prisma` (795 dòng — 34 bảng)
> Phiên bản trước: `my-word-report/Chapter4_Database_Changes.md` (v1.0 — 2026-04-05)

---

## 0. Lịch sử phiên bản

| Phiên bản | Ngày | Thay đổi |
|:---------:|------|----------|
| v1.0 | 2026-04-05 | Đã ghi nhận 5 thay đổi: `materials` (thêm productId), `sizes` (categoryId→productId), `products` (xoá color/material), `order_items` (thêm costPrice), `inventory_transactions` (thêm orderId/orderItemId). |
| **v1.1** | **2026-05-02** | **Bổ sung 6 thay đổi mới (xem mục 1): `sizes` (xác nhận chưa apply trong Word), `user_addresses` (mã code địa giới), `product_images` (materialId), `orders` (guest checkout & deliveredAt), `goods_receipt_notes` (xác nhận/từ chối phiếu), `goods_receipt_note_items` (số nhận thực tế).** |

---

## 1. Tóm tắt thay đổi cần áp dụng vào báo cáo

| # | Bảng (số bảng trong báo cáo) | Loại sửa | Migration nguồn | Mức độ |
|:-:|------------------------------|----------|-----------------|:------:|
| 1 | **sizes** (Bảng 4.4) | Trường `categoryId` → đổi thành `productId` | `20260403_migrate_material_size_to_product_scoped` | ⚠️ **Quan trọng** |
| 2 | **user_addresses** (Bảng 4.7) | Thêm 3 trường: `provinceCode`, `districtCode`, `wardCode` | `20260408_add_address_location_codes` | Thêm 3 trường |
| 3 | **product_images** (Bảng 4.12) | Thêm trường `materialId` | `20260425_add_material_id_to_product_image` | Thêm 1 trường |
| 4 | **orders** (Bảng 4.20) | Thêm `guestEmail`, `deliveredAt`; `userId` đổi sang **NULL** (cho phép guest) | `20260409_add_delivered_at_to_order`, `20260413_guest_checkout` | Thêm 2 trường + đổi NULL |
| 5 | **goods_receipt_notes** (Bảng 4.27) | Thêm 4 trường (`confirmedById`, `rejectedAt`, `rejectedById`, `rejectedReason`); enum `GrnStatus` thêm giá trị `REJECTED` | `20260423_add_grn_confirmed_by`, `20260423_add_grn_reject_fields` | Thêm 4 trường + 1 enum |
| 6 | **goods_receipt_note_items** (Bảng 4.28) | Thêm trường `receivedQuantity` | `20260425_add_grn_received_quantity` | Thêm 1 trường |

> **Lưu ý:** Ngoài 6 bảng trên, **28 bảng còn lại đã KHỚP với schema** — không cần sửa. Chi tiết các bảng đã khớp xem mục Phụ lục.

---

## 2. Cập nhật Mục 4.2.2 — Danh sách bảng (Bảng 4.1)

**Tổng số bảng: 34** (không thay đổi). Chỉ cần **sửa lại mô tả của 2 dòng** sau:

| STT | Tên bảng | Mô tả (cập nhật) |
|:---:|----------|------------------|
| 2 | materials | Chất liệu sản phẩm — gắn theo từng sản phẩm (quan hệ 1:N với products). |
| 3 | sizes | Kích thước sản phẩm — gắn theo từng sản phẩm (quan hệ 1:N với products). |

> **Vì sao đổi mô tả?** Trước đây trong thiết kế cũ, `materials` và `sizes` là 2 bảng "danh mục dùng chung toàn hệ thống" (giống như bảng tra cứu). Sau khi refactor (2026-04-03), mỗi sản phẩm có danh sách `materials`/`sizes` riêng — vì jewelry mỗi sản phẩm có chất liệu/kích thước rất khác nhau (nhẫn có size 5–12 mm, vòng tay có size 16–22 cm — không thể gộp chung).

---

## 3. Cập nhật Mục 4.2.3 — Chi tiết cơ sở dữ liệu

Phần dưới đây liệt kê **6 bảng cần thay thế** trong báo cáo. Mỗi bảng gồm:
- **Lý do thay đổi** — vì sao thiết kế đổi.
- **Bảng đầy đủ** — định dạng giống file Word, **đánh đậm trường mới/đã sửa**. Có thể copy-paste trực tiếp vào Word.
- **Ràng buộc / Index** liên quan (nếu có).

---

### 3.1. Bảng sizes (Kích thước) — Bảng 4.4 ⚠️

**Lý do thay đổi (rất quan trọng):**
Trước đây bảng `sizes` được thiết kế "thuộc về danh mục" — VD: tất cả nhẫn dùng chung danh sách size, tất cả vòng tay dùng chung danh sách size. Tuy nhiên thực tế kinh doanh trang sức cho thấy **mỗi sản phẩm có size riêng** (cùng là "nhẫn nữ" nhưng mẫu A có size 5–8, mẫu B chỉ có size 6–7). Do đó schema đã refactor: `sizes` giờ liên kết trực tiếp với `products`, không còn liên kết với `categories` nữa.

**Bảng đầy đủ (thay thế Bảng 4.4 trong báo cáo):**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|:---:|-----------|------------------------|:----:|-------|
| 1 | id | text | PK | Mã định danh kích thước (CUID) |
| 2 | **productId** | **text** | **FK** | **Mã sản phẩm (→ products.id, CASCADE)** — *thay cho `categoryId` cũ* |
| 3 | value | text | Not Null | Giá trị kích thước (VD: "7", "18cm") |
| 4 | unit | text | Default("mm") | Đơn vị đo lường |
| 5 | displayOrder | integer | Default(0) | Thứ tự hiển thị |
| 6 | isActive | boolean | Default(true) | Trạng thái hoạt động |
| 7 | createdAt | timestamp | Default(now) | Ngày tạo |
| 8 | updatedAt | timestamp | Auto | Ngày cập nhật |

**Ràng buộc:** `UNIQUE(productId, value)` — mỗi sản phẩm không được trùng size.
**Index:** `productId`.

*Bảng 4.4 (cập nhật): Bảng sizes (Kích thước)*

---

### 3.2. Bảng user_addresses (Địa chỉ giao hàng) — Bảng 4.7

**Lý do thay đổi:**
Để tích hợp với API địa giới hành chính Việt Nam của **provinces.open-api.vn**, hệ thống phải lưu thêm **mã code** (số nguyên) của tỉnh/quận/phường — bên cạnh **tên** đã có sẵn. Mã code dùng để gọi API tìm kiếm địa giới con (VD: biết `provinceCode = 79` thì lấy được danh sách quận/huyện thuộc TP.HCM).

**Bảng đầy đủ (thay thế Bảng 4.7 trong báo cáo):**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|:---:|-----------|------------------------|:----:|-------|
| 1 | id | text | PK | Mã định danh địa chỉ (CUID) |
| 2 | userId | text | FK | Mã người dùng (→ users.id, CASCADE) |
| 3 | recipientName | text | Not Null | Tên người nhận |
| 4 | phone | text | Not Null | Số điện thoại người nhận |
| 5 | province | text | Not Null | Tỉnh/Thành phố (tên) |
| 6 | **provinceCode** | **integer** | **Null** | **Mã code tỉnh/thành (từ provinces.open-api.vn)** |
| 7 | district | text | Not Null | Quận/Huyện (tên) |
| 8 | **districtCode** | **integer** | **Null** | **Mã code quận/huyện (từ provinces.open-api.vn)** |
| 9 | ward | text | Not Null | Phường/Xã (tên) |
| 10 | **wardCode** | **integer** | **Null** | **Mã code phường/xã (từ provinces.open-api.vn)** |
| 11 | addressDetail | text | Not Null | Số nhà, tên đường |
| 12 | isDefault | boolean | Default(false) | Địa chỉ mặc định |
| 13 | createdAt | timestamp | Default(now) | Ngày tạo |
| 14 | updatedAt | timestamp | Auto | Ngày cập nhật |

> **Vì sao 3 trường code đều là `Null`?** Để **tương thích ngược** — các địa chỉ cũ (đã có trước migration) chỉ có tên không có code. Với địa chỉ mới, frontend luôn gửi đầy đủ cả tên + code.

*Bảng 4.7 (cập nhật): Bảng user_addresses (Địa chỉ giao hàng) — từ 11 trường lên 14 trường.*

---

### 3.3. Bảng product_images (Hình ảnh sản phẩm) — Bảng 4.12

**Lý do thay đổi:**
Một sản phẩm trang sức thường có nhiều **chất liệu** khác nhau (vàng vàng, vàng hồng, vàng trắng…) — và **mỗi chất liệu có ảnh khác nhau**. Trước đây, ảnh chỉ gắn với "sản phẩm" hoặc "biến thể (variant)". Sau khi thêm `materialId`, frontend có thể hiển thị đúng ảnh khi khách chọn chất liệu — VD: chọn "Vàng hồng" → chỉ hiện ảnh có `materialId` của vàng hồng.

**Bảng đầy đủ (thay thế Bảng 4.12 trong báo cáo):**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|:---:|-----------|------------------------|:----:|-------|
| 1 | id | text | PK | Mã định danh hình ảnh (CUID) |
| 2 | productId | text | FK | Mã sản phẩm (→ products.id, CASCADE) |
| 3 | variantId | text | FK, Null | Mã biến thể (→ product_variants.id, SET NULL) |
| 4 | **materialId** | **text** | **FK, Null** | **Mã chất liệu (→ materials.id, SET NULL) — gắn ảnh với chất liệu cụ thể; NULL = ảnh dùng chung cho mọi chất liệu** |
| 5 | url | text | Not Null | Đường dẫn hình ảnh |
| 6 | publicId | text | Null | Mã công khai trên cloud storage |
| 7 | altText | text | Null | Văn bản thay thế (cho SEO/accessibility) |
| 8 | isPrimary | boolean | Default(false) | Hình ảnh chính (thumbnail) |
| 9 | displayOrder | integer | Default(0) | Thứ tự hiển thị |
| 10 | createdAt | timestamp | Default(now) | Ngày tạo |

> **Giải thích "FK, Null, SET NULL":**
> - **FK** = Foreign Key (khoá ngoại) — chỉ tới bảng `materials`.
> - **Null** = cho phép trường này rỗng (ảnh dùng chung).
> - **SET NULL** = nếu chất liệu (materials) bị xoá thì ảnh **không bị xoá theo**, chỉ tự động đặt `materialId = NULL` (trở thành ảnh dùng chung).

**Index:** `(productId, materialId)` — giúp frontend truy vấn nhanh "lấy ảnh của sản phẩm X theo chất liệu Y".

*Bảng 4.12 (cập nhật): Bảng product_images (Hình ảnh sản phẩm) — từ 9 trường lên 10 trường.*

---

### 3.4. Bảng orders (Đơn hàng) — Bảng 4.20

**Lý do thay đổi:**
Có 2 thay đổi nghiệp vụ trong module Đơn hàng:

1. **Cho phép khách chưa đăng ký đặt hàng (guest checkout):** Theo nghiên cứu UX, nhiều khách hàng "ngại đăng ký", chỉ muốn đặt nhanh rồi nhận đơn. Vì vậy schema cho phép `userId = NULL` và lưu thêm `guestEmail` để gửi xác nhận đơn cho khách.
2. **Theo dõi thời điểm giao hàng thành công:** Trường `deliveredAt` lưu mốc thời gian khi đơn chuyển sang trạng thái `DELIVERED` — phục vụ báo cáo "thời gian giao trung bình", và xác định khoảng thời gian khách được phép yêu cầu đổi trả (VD: 7 ngày kể từ `deliveredAt`).

**Bảng đầy đủ (thay thế Bảng 4.20 trong báo cáo):**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|:---:|-----------|------------------------|:----:|-------|
| 1 | id | text | PK | Mã định danh đơn hàng (CUID) |
| 2 | orderCode | text | Unique | Mã đơn hàng (VD: ORD-20260222-001) |
| 3 | **userId** | **text** | **FK, ~~Not Null~~ → Null** | **Mã khách hàng (→ users.id) — NULL khi đặt hàng dạng guest (không đăng ký)** |
| 4 | **guestEmail** | **text** | **Null** | **Email khách hàng đặt dạng guest (dùng để gửi email xác nhận đơn)** |
| 5 | subtotal | decimal(12,2) | Not Null | Tổng tiền hàng trước giảm giá |
| 6 | discountAmount | decimal(12,2) | Default(0) | Số tiền được giảm |
| 7 | shippingFee | decimal(12,2) | Default(0) | Phí vận chuyển |
| 8 | totalAmount | decimal(12,2) | Not Null | Tổng thanh toán |
| 9 | voucherId | text | FK, Null | Mã voucher đã áp dụng (→ vouchers.id) |
| 10 | recipientName | text | Not Null | Tên người nhận (snapshot) |
| 11 | recipientPhone | text | Not Null | Số điện thoại người nhận (snapshot) |
| 12 | shippingProvince | text | Not Null | Tỉnh/Thành phố giao hàng |
| 13 | shippingDistrict | text | Not Null | Quận/Huyện giao hàng |
| 14 | shippingWard | text | Not Null | Phường/Xã giao hàng |
| 15 | shippingAddress | text | Not Null | Địa chỉ chi tiết giao hàng |
| 16 | status | enum OrderStatus | Default(PENDING) | Trạng thái: PENDING, CONFIRMED, PACKAGING, SHIPPING, DELIVERED, CANCELLED, RETURN_REQUESTED, RETURNED |
| 17 | notes | text | Null | Ghi chú của khách hàng |
| 18 | internalNotes | text | Null | Ghi chú nội bộ (nhân viên/giám đốc) |
| 19 | trackingNumber | text | Null | Mã vận đơn |
| 20 | **deliveredAt** | **timestamp** | **Null** | **Thời điểm giao hàng thành công (set khi status đổi sang DELIVERED)** |
| 21 | createdAt | timestamp | Default(now) | Ngày tạo đơn |
| 22 | updatedAt | timestamp | Auto | Ngày cập nhật |

> **Quy tắc nghiệp vụ:** Mỗi đơn hàng phải có **userId hoặc guestEmail** — không được cả hai đều rỗng. Logic này được kiểm tra ở backend (không phải ràng buộc database) để cho phép đặt hàng linh hoạt.

*Bảng 4.20 (cập nhật): Bảng orders (Đơn hàng) — từ 20 trường lên 22 trường.*

---

### 3.5. Bảng goods_receipt_notes (Phiếu nhập kho) — Bảng 4.27

**Lý do thay đổi:**
Quy trình **Nhập kho** đã được nâng cấp để có **2 cấp duyệt**:
1. **Nhân viên (STAFF)** tạo phiếu nhập kho ở trạng thái `DRAFT`.
2. **Giám đốc (ADMIN)** xem phiếu, sau đó **xác nhận** (`CONFIRMED`) — kích hoạt cộng tồn kho — hoặc **từ chối** (`REJECTED`) kèm lý do.

Để lưu vết quá trình duyệt này, schema thêm 4 trường: ai xác nhận, ai từ chối, khi nào, và lý do từ chối. Ngoài ra enum `GrnStatus` thêm giá trị mới `REJECTED`.

**Bảng đầy đủ (thay thế Bảng 4.27 trong báo cáo):**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|:---:|-----------|------------------------|:----:|-------|
| 1 | id | text | PK | Mã định danh phiếu nhập (CUID) |
| 2 | grnCode | text | Unique | Mã phiếu nhập kho (VD: GRN-20260301-001) |
| 3 | supplierId | text | FK | Mã nhà cung cấp (→ suppliers.id) |
| 4 | staffId | text | FK | Mã nhân viên tạo phiếu (→ users.id) |
| 5 | **status** | **enum GrnStatus** | **Default(DRAFT)** | **Trạng thái: DRAFT, CONFIRMED, REJECTED** *(thêm REJECTED)* |
| 6 | receiptDate | timestamp | Not Null | Ngày nhập kho |
| 7 | referenceNumber | text | Null | Số tham chiếu (hoá đơn nhà cung cấp) |
| 8 | notes | text | Null | Ghi chú |
| 9 | totalCost | decimal(12,2) | Default(0) | Tổng chi phí nhập |
| 10 | confirmedAt | timestamp | Null | Thời điểm xác nhận phiếu |
| 11 | **confirmedById** | **text** | **FK, Null** | **Mã giám đốc xác nhận phiếu (→ users.id)** |
| 12 | **rejectedAt** | **timestamp** | **Null** | **Thời điểm từ chối phiếu** |
| 13 | **rejectedById** | **text** | **FK, Null** | **Mã giám đốc từ chối phiếu (→ users.id)** |
| 14 | **rejectedReason** | **text** | **Null** | **Lý do từ chối phiếu** |
| 15 | createdAt | timestamp | Default(now) | Ngày tạo |
| 16 | updatedAt | timestamp | Auto | Ngày cập nhật |

> **Vì sao 4 trường mới đều là Null?**
> - Khi mới tạo phiếu (DRAFT): chưa ai duyệt → tất cả NULL.
> - Khi CONFIRMED: `confirmedAt` + `confirmedById` có giá trị; 3 trường reject vẫn NULL.
> - Khi REJECTED: `rejectedAt` + `rejectedById` + `rejectedReason` có giá trị; 2 trường confirm vẫn NULL.

*Bảng 4.27 (cập nhật): Bảng goods_receipt_notes (Phiếu nhập kho) — từ 12 trường lên 16 trường.*

---

### 3.6. Bảng goods_receipt_note_items (Chi tiết phiếu nhập kho) — Bảng 4.28

**Lý do thay đổi:**
Trên thực tế, **số lượng nhân viên đặt** với nhà cung cấp và **số lượng nhà cung cấp giao thực tế** thường **không khớp** — VD: đặt 100 chiếc nhẫn nhưng nhà cung cấp chỉ giao 95. Để phản ánh tình huống này, schema tách thành 2 trường:
- `quantity` — số dự kiến (do **STAFF** nhập khi tạo phiếu).
- `receivedQuantity` — số nhận thực tế (do **ADMIN** nhập khi xác nhận phiếu).

**Bảng đầy đủ (thay thế Bảng 4.28 trong báo cáo):**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|:---:|-----------|------------------------|:----:|-------|
| 1 | id | text | PK | Mã định danh chi tiết (CUID) |
| 2 | grnId | text | FK | Mã phiếu nhập (→ goods_receipt_notes.id, CASCADE) |
| 3 | productId | text | FK | Mã sản phẩm (→ products.id) |
| 4 | variantId | text | FK, Null | Mã biến thể (→ product_variants.id) |
| 5 | quantity | integer | Not Null | Số lượng dự kiến / đặt hàng (do STAFF nhập khi tạo phiếu) |
| 6 | **receivedQuantity** | **integer** | **Null** | **Số lượng nhận thực tế (do ADMIN nhập khi xác nhận phiếu); NULL khi phiếu đang DRAFT hoặc REJECTED** |
| 7 | unitCost | decimal(12,2) | Not Null | Đơn giá nhập |

> **Quy tắc cộng tồn kho:** Khi phiếu được CONFIRMED, hệ thống cộng vào tồn kho theo `receivedQuantity` (số thực nhận), **không phải `quantity`** (số đặt). Nếu nhà cung cấp giao thiếu, tồn kho phản ánh đúng số đã nhận.

*Bảng 4.28 (cập nhật): Bảng goods_receipt_note_items (Chi tiết phiếu nhập kho) — từ 6 trường lên 7 trường.*

---

## 4. Phụ lục — Các bảng đã KHỚP (không cần sửa)

28 bảng còn lại đã đồng bộ giữa schema và báo cáo:

| STT báo cáo | Tên bảng | Trạng thái |
|:----:|----------|:----------:|
| 4.2 | categories | ✓ Khớp |
| 4.3 | materials | ✓ Khớp (đã apply v1.0) |
| 4.5 | suppliers | ✓ Khớp |
| 4.6 | users | ✓ Khớp |
| 4.8 | refresh_tokens | ✓ Khớp |
| 4.9 | password_reset_tokens | ✓ Khớp |
| 4.10 | email_verification_tokens | ✓ Khớp |
| 4.11 | products | ✓ Khớp (đã apply v1.0) |
| 4.13 | product_variants | ✓ Khớp |
| 4.14 | product_variant_attributes | ✓ Khớp |
| 4.15 | cart_items | ✓ Khớp |
| 4.16 | vouchers | ✓ Khớp |
| 4.17 | voucher_usages | ✓ Khớp |
| 4.18 | voucher_categories | ✓ Khớp |
| 4.19 | voucher_products | ✓ Khớp |
| 4.21 | order_items | ✓ Khớp (đã apply v1.0) |
| 4.22 | payments | ✓ Khớp |
| 4.23 | order_status_history | ✓ Khớp |
| 4.24 | reviews | ✓ Khớp |
| 4.25 | wishlist_items | ✓ Khớp |
| 4.26 | inventory_transactions | ✓ Khớp (đã apply v1.0) |
| 4.29 | banners | ✓ Khớp |
| 4.30 | system_settings | ✓ Khớp |
| 4.31 | audit_logs | ✓ Khớp |
| 4.32 | notifications | ✓ Khớp |
| 4.33 | email_templates | ✓ Khớp |
| 4.34 | return_requests | ✓ Khớp |
| 4.35 | blog_posts | ✓ Khớp |

---

## 5. Phụ lục — Các migration tham khảo

Danh sách migration đã ảnh hưởng đến schema sau bản v1.0 (2026-04-05):

| Ngày | Tên migration | Bảng bị ảnh hưởng |
|------|---------------|-------------------|
| 2026-04-08 | `20260408231434_add_address_location_codes` | user_addresses (+3 trường code) |
| 2026-04-09 | `20260409083340_add_delivered_at_to_order` | orders (+deliveredAt) |
| 2026-04-13 | `20260413072343_guest_checkout` | orders (userId NULL, +guestEmail) |
| 2026-04-23 | `20260423013958_add_grn_confirmed_by` | goods_receipt_notes (+confirmedById) |
| 2026-04-23 | `20260423065711_add_grn_reject_fields` | goods_receipt_notes (+rejectedAt/By/Reason, GrnStatus thêm REJECTED) |
| 2026-04-25 | `20260425073519_add_grn_received_quantity` | goods_receipt_note_items (+receivedQuantity) |
| 2026-04-25 | `20260425133848_add_material_id_to_product_image` | product_images (+materialId) |
| 2026-05-10 | `20260510021852_add_vnpay_log` | vnpay_logs (bảng mới — audit IPN VNPay) |

---

## 6. Bổ sung tích hợp VNPay (2026-05-10) — Bảng `vnpay_logs`

> **Lý do:** Tích hợp cổng thanh toán VNPay theo quy tắc *IPN-first* (xem `docs/VNPay-Integration-Workflow.md`). Cần một bảng audit ghi nhận **mọi callback** từ VNPay (IPN server-to-server và Return URL) — kể cả khi chữ ký sai — để debug và phục vụ Q&A defense.

### 6.1. Bổ sung vào Bảng 4.1 (Danh sách bảng)

Thêm 1 dòng mới:

| STT | Tên bảng | Mô tả |
|-----|----------|-------|
| ... | `vnpay_logs` | Lưu lịch sử callback (IPN/Return) từ VNPay; phục vụ audit, idempotency, và phát hiện gian lận chữ ký |

### 6.2. Chi tiết Bảng `vnpay_logs` (Bảng 4.X — đánh số tiếp theo bảng cuối hiện có)

| Tên trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| `id` | TEXT (cuid) | PK | Khoá chính |
| `paymentId` | TEXT | FK → `payments.id` (NULL được, ON DELETE SET NULL) | Liên kết tới Payment khi đã tra cứu được; NULL nếu txnRef không khớp đơn nào |
| `vnpTxnRef` | TEXT | NOT NULL | Mã giao dịch (`vnp_TxnRef`) VNPay gửi về — format `${orderCode}-${nonce6}` |
| `vnpTransactionNo` | TEXT | NULL | Mã giao dịch nội bộ của VNPay (nếu có) |
| `vnpResponseCode` | TEXT | NULL | Mã kết quả `"00"` thành công, các mã khác là lỗi/huỷ |
| `vnpAmount` | TEXT | NULL | Số tiền raw VNPay gửi (đơn vị ×100 VND) |
| `rawQuery` | JSONB | NOT NULL | Toàn bộ query params nhận được — dùng để debug |
| `signatureValid` | BOOLEAN | NOT NULL | `true` nếu HMAC-SHA512 verify pass; `false` nếu chữ ký sai |
| `endpoint` | ENUM (`VNPayLogEndpoint`) | NOT NULL | `IPN` (server-to-server) hoặc `RETURN` (browser callback) |
| `action` | ENUM (`VNPayLogAction`) | NOT NULL | Quyết định đã thực hiện — xem §6.3 |
| `rspCode` | TEXT | NULL | Mã ta phản hồi cho VNPay (chỉ với IPN): `00`, `01`, `02`, `04`, `97`, `99` |
| `rspMessage` | TEXT | NULL | Thông điệp ta phản hồi |
| `createdAt` | TIMESTAMP | NOT NULL DEFAULT NOW() | Thời điểm callback đến |

**Indexes:** `(vnpTxnRef)`, `(paymentId)`, `(createdAt)` — tối ưu query reconciliation.

### 6.3. Enum `VNPayLogAction` — các kết quả xử lý

| Giá trị | Ý nghĩa | Khi nào xảy ra |
|---------|---------|----------------|
| `MARKED_PAID` | Đã đánh dấu Payment thành PAID, Order chuyển CONFIRMED | IPN thành công, chữ ký hợp lệ, số tiền khớp, đơn chưa bị xử lý |
| `DUPLICATE` | IPN trùng lặp cho đơn đã PAID | VNPay retry IPN sau khi thành công, hoặc replay attack |
| `AMOUNT_MISMATCH` | Số tiền IPN khác số tiền trong DB (cảnh báo gian lận) | Hiếm — chỉ xảy ra nếu DB bị tamper hoặc race với order modification |
| `INVALID_SIGNATURE` | Chữ ký HMAC-SHA512 sai | Kẻ tấn công thay đổi tham số mà không có hash secret |
| `ORDER_NOT_FOUND` | Không tìm thấy Payment với `vnp_TxnRef` này | URL retry cũ + đã có URL retry mới (xem case A3 trong test plan) |
| `PAYMENT_FAILED` | VNPay báo lỗi (mã ≠ `00`) — đã đánh dấu Payment FAILED | Khách huỷ, hết tiền, sai OTP, etc. |
| `PAID_AFTER_CANCEL` | Khách thanh toán SAU KHI đơn đã bị huỷ — cần hoàn tiền | Race rare nhưng có thật; đã set `Payment.status = REFUND_PENDING` và ghi internalNotes |
| `DISPLAY_ONLY` | Là Return URL, chỉ verify để hiển thị, không động DB | Mọi lần khách quay về `/ket-qua-thanh-toan` |

### 6.4. Enum `VNPayLogEndpoint`

| Giá trị | Ý nghĩa |
|---------|---------|
| `IPN` | Callback server-to-server từ VNPay (nguồn sự thật, có thể cập nhật DB) |
| `RETURN` | Callback browser-redirect từ VNPay (chỉ hiển thị, không cập nhật DB) |

### 6.5. Quan hệ với bảng `payments`

`vnpay_logs.paymentId` → `payments.id` (Many-to-One, optional).

Thêm relation ngược trên `payments`:
```prisma
model Payment {
  // ... các field cũ ...
  vnpayLogs    VNPayLog[]
}
```

---

## 7. Hướng dẫn áp dụng vào file Word

1. Mở `my-word-report/Bao-cao-DACN_2.docx`.
2. **Mục 4.2.2 (trang 87):** Trong **Bảng 4.1 — Danh sách bảng**, sửa lại mô tả của 2 dòng `materials` và `sizes` theo mục **2** ở trên.
3. **Mục 4.2.3:** Lần lượt vào **Bảng 4.4, 4.7, 4.12, 4.20, 4.27, 4.28** và **xoá nội dung cũ, dán nội dung mới** từ các bảng tương ứng ở mục **3.1 → 3.6**. Chú ý:
   - Giữ định dạng tiêu đề màu xanh, viền bảng, font chữ giống các bảng khác trong báo cáo.
   - Trường mới đã được **đánh đậm** trong markdown — khi copy vào Word có thể bỏ in đậm để giữ thẩm mỹ thống nhất, hoặc giữ in đậm 1 thời gian để phân biệt.
4. **Cập nhật ghi chú sau bảng (Mục lục bảng):** Mục lục bảng tự động trong Word sẽ cập nhật khi bấm chuột phải vào mục lục → "Update Field" → "Update entire table".
5. Đối chiếu lại bằng lệnh:
   ```bash
   grep -A 30 "model Size " backend/prisma/schema.prisma
   grep -A 30 "model UserAddress" backend/prisma/schema.prisma
   grep -A 30 "model ProductImage" backend/prisma/schema.prisma
   grep -A 40 "model Order " backend/prisma/schema.prisma
   grep -A 30 "model GoodsReceiptNote " backend/prisma/schema.prisma
   grep -A 15 "model GoodsReceiptNoteItem" backend/prisma/schema.prisma
   ```

---

> Tài liệu tạo bởi Claude (Opus 4.7) — 2026-05-02. Nguồn dữ liệu: `backend/prisma/schema.prisma` + `backend/prisma/migrations/` + `my-word-report/Bao-cao-DACN_2.docx`.
