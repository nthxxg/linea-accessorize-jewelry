# Phân tích toàn diện: Module Quản lý Kho (Inventory Management)

> **Mục đích:** Phân tích chi tiết toàn bộ business logic của module Quản lý Kho trong hệ thống Linea Jewelry — bao gồm quy trình nhập kho (inbound), xuất kho (outbound), điều chỉnh tồn kho, và các vấn đề hiện tại cần khắc phục.
>
> **Đối tượng:** Sinh viên đồ án tốt nghiệp — tài liệu được viết dễ hiểu, có ví dụ minh hoạ cụ thể, và so sánh với các nền tảng TMĐT thực tế.
>
> **Tech stack:** React 18 + TypeScript + Vite (Frontend) | Express + Prisma + PostgreSQL (Backend)
>
> **Ngày phân tích:** 14/04/2026

---

## Mục lục

1. [Tổng quan Module Quản lý Kho](#1-tổng-quan-module-quản-lý-kho)
2. [Quy trình Nhập kho — GRN (Goods Receipt Note)](#2-quy-trình-nhập-kho--grn-goods-receipt-note)
3. [Quy trình Xuất kho — Đặt hàng (Order Deduction)](#3-quy-trình-xuất-kho--đặt-hàng-order-deduction)
4. [Quy trình Huỷ đơn & Hoàn kho](#4-quy-trình-huỷ-đơn--hoàn-kho)
5. [Điều chỉnh tồn kho thủ công (Manual Adjustment)](#5-điều-chỉnh-tồn-kho-thủ-công-manual-adjustment)
6. [Cơ chế theo dõi tồn kho (Stock Tracking Architecture)](#6-cơ-chế-theo-dõi-tồn-kho-stock-tracking-architecture)
7. [Lỗi đã xác định & Gap Analysis](#7-lỗi-đã-xác-định--gap-analysis)
8. [So sánh với TMĐT thực tế](#8-so-sánh-với-tmđt-thực-tế)
9. [Đề xuất cải tiến](#9-đề-xuất-cải-tiến)
10. [Ảnh hưởng liên module (Cross-Module Impact)](#10-ảnh-hưởng-liên-module-cross-module-impact)

---

## 1. Tổng quan Module Quản lý Kho

### 1.1 Module này làm gì?

Trong bất kỳ hệ thống TMĐT nào, **quản lý kho** (inventory management) là phần cốt lõi đảm bảo:
- Biết chính xác **còn bao nhiêu hàng** tại mỗi thời điểm
- **Nhập kho** khi hàng về từ nhà cung cấp
- **Trừ kho** khi khách đặt hàng
- **Hoàn kho** khi đơn bị huỷ hoặc khách trả hàng
- **Ghi lại lịch sử** mọi thay đổi tồn kho (ai thay đổi, khi nào, lý do gì)

### 1.2 Các bảng dữ liệu liên quan

```
┌─────────────────────┐       ┌──────────────────────┐
│     suppliers        │       │      products         │
│ (Nhà cung cấp)      │       │ (Sản phẩm)           │
│                      │       │                      │
│ • stockQuantity      │◄──────│ • stockQuantity      │
│ • name, phone...     │       │ • minStockLevel      │
└──────────┬───────────┘       │ • costPrice          │
           │                   │ • hasVariants         │
           │                   └──────────┬───────────┘
           │                              │ 1:N (nếu hasVariants=true)
           │                   ┌──────────▼───────────┐
           │                   │  product_variants     │
           │                   │ (Biến thể sản phẩm)  │
           │                   │                      │
           │                   │ • stockQuantity      │
           │                   │ • price, costPrice   │
           │                   │ • isActive           │
           │                   └──────────┬───────────┘
           │                              │
     ┌─────▼──────────────────────────────▼───────────┐
     │          inventory_transactions                 │
     │ (Nhật ký tồn kho — audit log)                  │
     │                                                │
     │ • type: IMPORT | EXPORT | ADJUSTMENT           │
     │         | ORDER_DEDUCT | RETURN_ADD             │
     │ • quantity (số lượng thay đổi, có dấu ±)       │
     │ • reason (lý do)                               │
     │ • staffId, supplierId, orderId, grnId          │
     └────────────────────────────────────────────────┘

     ┌────────────────────────────────────────────────┐
     │          goods_receipt_notes (GRN)              │
     │ (Phiếu nhập kho)                              │
     │                                                │
     │ • status: DRAFT | CONFIRMED                    │
     │ • grnCode: GRN-2026-0001                       │
     │ • supplierId, staffId                          │
     │ • totalCost, receiptDate                       │
     │                                                │
     │   └── goods_receipt_note_items                 │
     │       (Dòng sản phẩm trong phiếu)             │
     │       • productId, variantId                   │
     │       • quantity, unitCost                     │
     └────────────────────────────────────────────────┘

     ┌────────────────────────────────────────────────┐
     │              orders                            │
     │ (Đơn hàng — trigger xuất kho)                  │
     │                                                │
     │ • status: PENDING → CONFIRMED → PACKAGING      │
     │           → SHIPPING → DELIVERED               │
     │ • deliveredAt (mốc tính thời hạn đổi trả)     │
     │                                                │
     │   └── order_items                              │
     │       • productId, variantId                   │
     │       • quantity, unitPrice                    │
     │                                                │
     │   └── return_requests                          │
     │       • status: PENDING → APPROVED → COMPLETED │
     │       • refundAmount, refundMethod             │
     └────────────────────────────────────────────────┘
```

### 1.3 Danh sách file liên quan

| File | Dòng | Vai trò |
|------|------|---------|
| `backend/prisma/schema.prisma` | full | Định nghĩa schema: InventoryType enum, GrnStatus enum, CHECK constraints |
| `backend/src/services/inventoryService.ts` | 179 | Logic tạo giao dịch tồn kho thủ công, cảnh báo hết hàng |
| `backend/src/services/grnService.ts` | 297 | Tạo/xác nhận GRN, nhập hàng hàng loạt (bulk import) |
| `backend/src/services/orderService.ts` | 593 | Đặt hàng (trừ kho), huỷ đơn (hoàn kho) |
| `backend/src/services/returnService.ts` | 478 | Đổi trả/hoàn tiền, hoàn kho khi refund |
| `backend/src/services/variantService.ts` | 339 | `rollupProductStock()` — tính lại tồn kho product từ variants |
| `backend/src/controllers/inventoryController.ts` | 33 | HTTP endpoints cho inventory |
| `backend/src/controllers/grnController.ts` | 54 | HTTP endpoints cho GRN |
| `backend/src/routes/inventoryRoute.ts` | 14 | Route definitions: GET/POST `/inventory` |
| `backend/src/routes/grnRoute.ts` | 16 | Route definitions: GET/POST/PUT `/grn` |
| `src/pages/admin/AdminInventory.tsx` | 628 | Trang quản lý kho (3 tab: Tổng quan, GRN, Lịch sử) |
| `src/services/adminService.ts` | 828 | API client — chứa type definitions cho InventoryItem, GRN |
| `src/hooks/useAdminQueries.ts` | 616 | React Query hooks cho inventory/GRN |

---

## 2. Quy trình Nhập kho — GRN (Goods Receipt Note)

### 2.1 GRN là gì?

**Phiếu nhập kho (Goods Receipt Note)** là chứng từ ghi nhận việc nhận hàng từ nhà cung cấp vào kho. Mỗi phiếu có:
- Nhà cung cấp nào giao
- Ngày nhận
- Danh sách sản phẩm + số lượng + đơn giá nhập
- Trạng thái: **Nháp (DRAFT)** hoặc **Đã xác nhận (CONFIRMED)**

### 2.2 Quy trình hoạt động — Tạo GRN thủ công

> **Ví dụ:** Nhà cung cấp "Hoàng Phúc Jewelry" giao 20 chiếc nhẫn bạc mẫu "Eternal Ring" với giá nhập 150.000đ/chiếc.

```
Bước 1: Staff mở trang Kho hàng → Tab "Phiếu nhập hàng (GRN)"
         ┌──────────────────────────────────────────────────┐
         │  Nhà cung cấp: [Hoàng Phúc Jewelry      ▾]     │
         │  Ngày nhận:     [14/04/2026             📅]     │
         │  Mã tham chiếu: [PO-2026-042               ]   │
         │                                                  │
         │  Sản phẩm       │ Số lượng │ Đơn giá  │ Tổng   │
         │  ────────────────┼──────────┼──────────┼──────  │
         │  Eternal Ring    │    20    │ 150.000  │ 3.000k │
         │                                                  │
         │  [+ Thêm sản phẩm]          Tổng: 3.000.000đ   │
         │                              [Tạo phiếu nhập]   │
         └──────────────────────────────────────────────────┘
```

```
Bước 2: Frontend gửi POST /api/grn
         Payload: {
           supplierId: "id-nha-cung-cap",
           receiptDate: "2026-04-14T00:00:00Z",
           referenceNumber: "PO-2026-042",
           items: [{ productId: "id-eternal-ring", quantity: 20, unitCost: 150000 }]
         }
```

```
Bước 3: Backend — grnService.createGrn() (grnService.ts:32-92)
         a. Kiểm tra nhà cung cấp tồn tại
         b. Kiểm tra tất cả productId tồn tại
         c. Nếu product.hasVariants = true → yêu cầu variantId
         d. Tạo mã GRN tự động: GRN-2026-0005 (dựa trên count + 1)
         e. Tính totalCost = Σ(quantity × unitCost)
         f. Tạo GoodsReceiptNote (status=DRAFT) + GoodsReceiptNoteItem

         ⚠️ QUAN TRỌNG: Ở bước này CHƯA thay đổi tồn kho.
            GRN ở trạng thái DRAFT = chỉ ghi nhận, chưa có hiệu lực.
```

```
Bước 4: Staff xem GRN trong tab "Lịch sử nhập hàng" → nhấn "Xác nhận"
```

```
Bước 5: Frontend gửi PUT /api/grn/:id/confirm
```

```
Bước 6: Backend — grnService.confirmGrn() (grnService.ts:96-151)
         Thực hiện TRONG MỘT TRANSACTION duy nhất:

         Với MỖI sản phẩm trong GRN:
         ┌─────────────────────────────────────────────────────────┐
         │ Nếu có variantId:                                       │
         │   ProductVariant.stockQuantity += quantity               │
         │   → Gọi rollupProductStock() để tính lại Product level  │
         │                                                         │
         │ Nếu không có variant:                                   │
         │   Product.stockQuantity += quantity                     │
         │                                                         │
         │ Tạo InventoryTransaction:                               │
         │   type = 'IMPORT'                                       │
         │   quantity = +20 (số dương)                             │
         │   reason = "GRN GRN-2026-0005"                          │
         │   staffId, supplierId, grnId                            │
         └─────────────────────────────────────────────────────────┘

         Cuối cùng: GRN.status = 'CONFIRMED', confirmedAt = now()
```

```
Bước 7: Kết quả
         ✅ Tồn kho Eternal Ring: tăng từ 10 → 30
         ✅ InventoryTransaction ghi nhận: IMPORT +20, GRN-2026-0005
         ✅ GRN status = CONFIRMED (không thể sửa/xóa nữa)
```

### 2.3 Quy trình nhập hàng hàng loạt (Bulk Import)

Hệ thống hỗ trợ nhập hàng qua dữ liệu CSV:

```
POST /api/grn/bulk-import
Payload: {
  supplierId: "id-nha-cung-cap",
  rows: [
    { sku: "ER-001", quantity: 20, costPrice: 150000 },
    { sku: "NB-003", quantity: 15, costPrice: 200000 },
    { sku: "INVALID-SKU", quantity: 5 }
  ]
}
```

**Logic xử lý** (`grnService.ts:216-297`):
1. Tìm SKU trong bảng `products` trước
2. SKU nào không tìm thấy → tìm tiếp trong bảng `product_variants`
3. SKU nào vẫn không tìm thấy → ghi vào danh sách lỗi
4. Nếu product có variants nhưng SKU là product-level → báo lỗi "dùng variant SKU"
5. Tạo GRN **và tự động xác nhận** (auto-confirm) trong cùng một lần gọi

**Kết quả trả về:**
```json
{
  "grn": { ... },
  "imported": 2,
  "errors": ["SKU \"INVALID-SKU\" not found"],
  "total": 3
}
```

### 2.4 Tại sao dùng quy trình 2 bước (DRAFT → CONFIRMED)?

| Ưu điểm | Nhược điểm |
|----------|------------|
| Staff có thể kiểm tra lại trước khi xác nhận | Tốn thêm 1 bước so với nhập trực tiếp |
| Tránh nhập sai số lượng/giá ảnh hưởng tồn kho | GRN DRAFT hiện tại **không thể sửa** sau khi tạo (bug — xem mục 7) |
| Phù hợp quy trình nghiệp vụ: nhận hàng → kiểm đếm → xác nhận | GRN DRAFT hiện tại **không thể xoá** (thiếu tính năng) |
| Shopee/Tiki cũng dùng quy trình tương tự cho seller | |

---

## 3. Quy trình Xuất kho — Đặt hàng (Order Deduction)

### 3.1 Khi nào trừ tồn kho?

Hệ thống **trừ kho ngay lập tức** khi đơn hàng được tạo (trạng thái `PENDING`), không đợi thanh toán hoặc xác nhận.

> **Ví dụ:** Khách hàng đặt mua 2 chiếc nhẫn "Eternal Ring" (size 7, bạc).

### 3.2 Quy trình chi tiết

```
Bước 1: Khách nhấn "Đặt hàng" trên trang Checkout
         Frontend gửi POST /api/orders với:
         {
           items: [{ productId: "id-ring", variantId: "id-size7-silver", quantity: 2 }],
           paymentMethod: "COD",
           recipientName: "Nguyễn Văn A",
           shippingAddress: "123 Nguyễn Huệ, Q1, HCM",
           ...
         }
```

```
Bước 2: Backend — orderService.createOrder() (orderService.ts:28-289)
         Tất cả thực hiện trong MỘT TRANSACTION:

         ┌─────────────────────────────────────────────────────┐
         │ 2a. KIỂM TRA TỒN KHO                               │
         │     Product phải status = ACTIVE                    │
         │     Nếu hasVariants: variant phải active,           │
         │       variant.stockQuantity >= 2                    │
         │     Nếu không variant:                              │
         │       product.stockQuantity >= 2                    │
         │                                                     │
         │ 2b. TÍNH GIÁ                                        │
         │     unitPrice = variant.discountPrice ?? variant.price│
         │     totalPrice = unitPrice × 2                      │
         │     Áp dụng voucher nếu có                          │
         │                                                     │
         │ 2c. TẠO ĐƠN HÀNG                                   │
         │     Order (status=PENDING)                          │
         │     OrderItem (snapshot giá + thuộc tính tại thời   │
         │       điểm mua — immutable)                         │
         │     Payment (status=PENDING)                        │
         │     OrderStatusHistory (PENDING)                    │
         │                                                     │
         │ 2d. TRỪ KHO ← Bước quan trọng nhất                │
         │     Nếu variant:                                    │
         │       ProductVariant.stockQuantity -= 2             │
         │       → Tính lại Product.stockQuantity              │
         │         = SUM(active variant stocks)                │
         │     Nếu không variant:                              │
         │       Product.stockQuantity -= 2                    │
         │                                                     │
         │     Tạo InventoryTransaction:                       │
         │       type = 'ORDER_DEDUCT'                         │
         │       quantity = -2 (số âm)                         │
         │       reason = "Order ORD-240414-001"               │
         │       orderId, orderItemId                          │
         │                                                     │
         │ 2e. XỬ LÝ GIỎ HÀNG & VOUCHER                      │
         │     Xoá CartItem đã đặt (cho user đăng nhập)       │
         │     Ghi VoucherUsage + tăng usedCount               │
         └─────────────────────────────────────────────────────┘
```

```
Bước 3: Sau transaction thành công (fire-and-forget):
         → Gửi email xác nhận cho khách
         → Thông báo cho ADMIN/STAFF về đơn mới
```

### 3.3 Bảo vệ chống race condition

> **Tình huống:** 2 khách đặt hàng cùng lúc, sản phẩm chỉ còn 1 cái.

**Cơ chế bảo vệ 2 lớp:**

| Lớp | Cách hoạt động | File |
|-----|----------------|------|
| **Lớp 1: Validation** | Kiểm tra `stockQuantity >= quantity` ở đầu transaction | `orderService.ts:55-62` |
| **Lớp 2: CHECK constraint** | Database-level: `stockQuantity >= 0` — nếu trừ xuống âm → Prisma throw error | Migration `20260405121328` |

Nếu lớp 1 pass (vì 2 request đọc cùng lúc thấy còn 1), lớp 2 sẽ chặn: request thứ 2 cố trừ stock xuống -1 → vi phạm CHECK → throw `"Insufficient stock — please refresh and try again"`.

---

## 4. Quy trình Huỷ đơn & Hoàn kho

### 4.1 Huỷ đơn hàng

**Ai có thể huỷ?**

| Vai trò | Điều kiện | File |
|---------|-----------|------|
| Khách hàng | Chỉ khi order status = `PENDING` | `orderService.ts:333-357` |
| Admin | Khi status = `PENDING` hoặc `CONFIRMED` | `orderService.ts:503-527` |

**Logic hoàn kho** — hàm chung `cancelOrderTransaction()` (`orderService.ts:530-592`):

```
Ví dụ: Đơn hàng ORD-240414-001 có 2 chiếc Eternal Ring (variant size 7)

TRONG TRANSACTION:
  Với MỖI item trong đơn:
  ┌──────────────────────────────────────────────────┐
  │ Nếu variantId:                                    │
  │   ProductVariant.stockQuantity += 2               │
  │   → Tính lại Product.stockQuantity (rollup)       │
  │ Nếu không variant:                                │
  │   Product.stockQuantity += 2                      │
  │                                                    │
  │ Tạo InventoryTransaction:                          │
  │   type = 'RETURN_ADD'                              │
  │   quantity = +2 (số dương)                         │
  │   reason = "Cancelled order ORD-240414-001"        │
  └──────────────────────────────────────────────────┘

  Order.status = 'CANCELLED'
  Tạo OrderStatusHistory

SAU TRANSACTION:
  → Gửi email thông báo huỷ cho khách
```

### 4.2 Đổi trả & Hoàn tiền (Return/Refund)

Quy trình phức tạp hơn, gồm 3 giai đoạn:

```
Giai đoạn 1: Khách yêu cầu đổi trả (returnService.ts:20-104)
  ┌──────────────────────────────────────────────────┐
  │ Điều kiện:                                        │
  │ • Order status phải = DELIVERED                   │
  │ • Phải có deliveredAt (ghi nhận ngày giao)        │
  │ • Trong thời hạn đổi trả (RETURN_WINDOW_DAYS)    │
  │ • Chưa có yêu cầu đổi trả nào đang xử lý        │
  │                                                    │
  │ Kết quả:                                          │
  │ → ReturnRequest (status=PENDING)                  │
  │ → Order.status = RETURN_REQUESTED                 │
  │ → ⚠️ CHƯA hoàn kho                               │
  │ → Thông báo cho Admin/Staff                       │
  └──────────────────────────────────────────────────┘

Giai đoạn 2: Admin duyệt yêu cầu (returnService.ts:176-223)
  ┌──────────────────────────────────────────────────┐
  │ ReturnRequest.status = APPROVED                   │
  │ Ghi nhận refundAmount (số tiền hoàn)              │
  │ → ⚠️ VẪN CHƯA hoàn kho                           │
  │ → Gửi email hướng dẫn khách gửi trả sản phẩm    │
  └──────────────────────────────────────────────────┘

Giai đoạn 3: Admin xử lý hoàn tiền (returnService.ts:294-410)
  Khi Admin đã nhận được sản phẩm trả về:
  ┌──────────────────────────────────────────────────┐
  │ TRONG TRANSACTION:                                │
  │                                                    │
  │ Với MỖI item trong đơn hàng gốc:                 │
  │   ProductVariant/Product.stockQuantity += quantity │
  │   Tạo InventoryTransaction (type=RETURN_ADD)      │
  │                                                    │
  │ Payment.status = REFUNDED                         │
  │ Order.status = RETURNED                           │
  │ ReturnRequest.status = COMPLETED                  │
  │                                                    │
  │ ✅ HOÀN KHO Ở BƯỚC NÀY                           │
  └──────────────────────────────────────────────────┘
```

**Tại sao chỉ hoàn kho khi refund, không phải khi approve?**

> Vì khi approve, khách mới bắt đầu gửi trả hàng. Nếu hoàn kho ngay → hàng bán cho người khác → khách không gửi trả (thay đổi ý) → hệ thống mất hàng trên giấy tờ.
>
> **So sánh:** Shopee cũng chỉ hoàn kho sau khi nhận được hàng trả và xác nhận tình trạng.

**Lưu ý quan trọng:** Hệ thống hiện tại chỉ hỗ trợ **đổi trả toàn bộ đơn hàng** (full order return), không hỗ trợ đổi trả từng sản phẩm riêng lẻ (partial return). Model `ReturnRequest` liên kết với `Order`, không phải `OrderItem`.

---

## 5. Điều chỉnh tồn kho thủ công (Manual Adjustment)

### 5.1 Dùng khi nào?

Khi cần sửa tồn kho mà không thông qua đặt hàng hay nhập kho:
- Kiểm kho thực tế phát hiện sai lệch
- Hàng hư hỏng/mất mát
- Tặng mẫu thử, hàng trưng bày

### 5.2 Quy trình hiện tại

```
Staff nhấn "Điều chỉnh" trên bảng tồn kho
  → Nhập số lượng thay đổi (+5 hoặc -3)
  → Nhấn xác nhận
  → Frontend gửi POST /api/inventory với:
     { productId, type: "IN"/"OUT"/"ADJUSTMENT", quantity, reason }
  → Backend inventoryService.createTransaction() xử lý
```

### 5.3 Logic backend (`inventoryService.ts:7-89`)

```
Tính stockChange dựa trên type:
  IMPORT hoặc RETURN_ADD  → +|quantity| (luôn dương)
  EXPORT hoặc ORDER_DEDUCT → -|quantity| (luôn âm)
  ADJUSTMENT              → quantity (giữ nguyên dấu)

Nếu có variantId → update variant stock → rollupProductStock()
Nếu không → update product stock trực tiếp

Tạo InventoryTransaction ghi nhận thay đổi
```

### 5.4 Lỗi nghiêm trọng được phát hiện

> ⚠️ **BUG #1: Type mismatch — Manual adjustment KHÔNG HOẠT ĐỘNG**
>
> Frontend (`AdminInventory.tsx:214`) gửi `type: "IN"` hoặc `"OUT"`.
> Nhưng Prisma enum `InventoryType` chỉ chấp nhận: `IMPORT`, `EXPORT`, `ADJUSTMENT`, `ORDER_DEDUCT`, `RETURN_ADD`.
>
> Khi backend cố tạo `InventoryTransaction` với `type: "IN"` → **Prisma throw validation error** vì "IN" không phải giá trị hợp lệ trong enum.
>
> **Hậu quả:** Chức năng điều chỉnh tồn kho thủ công **hoàn toàn hỏng** — mọi lần nhấn "Xác nhận" đều thất bại.

> ⚠️ **BUG #2: Thiếu variantId — Không thể điều chỉnh sản phẩm có biến thể**
>
> Frontend type `InventoryTransactionPayload` (`adminService.ts:151-156`) không có field `variantId`.
> Backend (`inventoryService.ts:23-25`) yêu cầu `variantId` cho sản phẩm có `hasVariants=true`.
>
> **Hậu quả:** Nếu bug #1 được sửa, sản phẩm có biến thể vẫn không thể điều chỉnh vì thiếu variant selector trên UI.

---

## 6. Cơ chế theo dõi tồn kho (Stock Tracking Architecture)

### 6.1 Phương pháp Hybrid: Denormalized + Audit Log

Hệ thống dùng **2 cơ chế song song** để theo dõi tồn kho:

```
┌─────────────────────────────────────────────────────────┐
│ CƠ CHẾ 1: Denormalized (Tồn kho hiện tại)              │
│                                                         │
│ Product.stockQuantity = 28      ← Giá trị "live"       │
│ ProductVariant.stockQuantity = 15  ← Cập nhật real-time │
│                                                         │
│ → Dùng cho: hiển thị trên storefront, kiểm tra đặt hàng│
│ → Ưu điểm: query nhanh (SELECT trực tiếp)              │
│ → Nhược điểm: nếu logic cập nhật lỗi → sai lệch       │
├─────────────────────────────────────────────────────────┤
│ CƠ CHẾ 2: Immutable Audit Log (Lịch sử thay đổi)      │
│                                                         │
│ InventoryTransaction:                                   │
│   #1: IMPORT  +20, GRN-2026-0005, staff:Admin, 10:30AM │
│   #2: ORDER_DEDUCT -2, ORD-240414-001, 11:45AM         │
│   #3: RETURN_ADD +2, Cancelled, 14:00PM                 │
│   #4: ADJUSTMENT -5, "Hàng hư hỏng", staff:Nam, 16:00PM│
│                                                         │
│ → Dùng cho: kiểm toán, truy vết, đối soát              │
│ → Ưu điểm: không bao giờ xoá/sửa, trace được ai/khi   │
│ → Nhược điểm: cần query phức tạp hơn                   │
└─────────────────────────────────────────────────────────┘
```

### 6.2 Cơ chế Rollup cho sản phẩm có biến thể

Khi sản phẩm có `hasVariants=true`, tồn kho **thực sự** nằm ở từng variant:

```
Eternal Ring (hasVariants=true)
├── Size 6, Bạc:    stockQuantity = 10
├── Size 7, Bạc:    stockQuantity = 15
├── Size 7, Vàng:   stockQuantity = 8
└── Size 8, Bạc:    stockQuantity = 5 (isActive=false → không tính)
                                ────────
Product.stockQuantity = 10 + 15 + 8 = 33 (chỉ variant active)
```

Hàm `rollupProductStock()` (`variantService.ts:26-38`):
```typescript
// Tính SUM stock của tất cả variant đang active
const result = await tx.productVariant.aggregate({
  where: { productId, isActive: true },
  _sum: { stockQuantity: true },
});
// Cập nhật product-level stock
await tx.product.update({
  where: { id: productId },
  data: { stockQuantity: result._sum.stockQuantity ?? 0 },
});
```

### 6.3 Quy tắc quantity trong InventoryTransaction

| Type | Quantity | Ý nghĩa |
|------|----------|---------|
| `IMPORT` | +N (dương) | Nhập kho từ GRN |
| `EXPORT` | -N (âm) | Xuất kho thủ công |
| `ADJUSTMENT` | ±N (tuỳ) | Điều chỉnh — dương là tăng, âm là giảm |
| `ORDER_DEDUCT` | -N (âm) | Trừ kho khi đặt hàng |
| `RETURN_ADD` | +N (dương) | Hoàn kho khi huỷ đơn/refund |

### 6.4 An toàn dữ liệu

| Cơ chế | Mô tả |
|--------|-------|
| `prisma.$transaction()` | Mọi thao tác thay đổi stock đều wrap trong transaction — thành công hoặc thất bại hoàn toàn |
| CHECK constraint | `products_stock_non_negative`: stockQuantity >= 0 — database từ chối nếu trừ xuống âm |
| Immutable audit log | InventoryTransaction chỉ INSERT, không bao giờ UPDATE/DELETE |

---

## 7. Lỗi đã xác định & Gap Analysis

### 7.1 Lỗi (Bugs — đã xác minh qua code)

| # | Mức độ | Lỗi | Vị trí | Hậu quả |
|---|--------|-----|--------|---------|
| **B1** | 🔴 CRITICAL | **API endpoint trả sai dữ liệu:** `GET /inventory` gọi `listTransactions()` trả về **lịch sử giao dịch** (InventoryTransaction), nhưng frontend expect **danh sách tồn kho** (product stock overview) với fields `productName`, `stockQuantity`, `minStockLevel` | Backend: `inventoryRoute.ts:10` → `inventoryController.list` → `inventoryService.listTransactions`. Frontend: `adminService.ts:584` expect `InventoryItem` type | Bảng tồn kho **hiển thị sai hoặc trống**; KPI "Giá trị tồn kho" hiện **đNaN**; mọi sản phẩm đều hiện "Còn hàng" (vì `undefined < number` = false trong JS) |
| **B2** | 🔴 CRITICAL | **Type enum mismatch:** Frontend gửi `type: "IN"/"OUT"` nhưng Prisma enum chỉ chấp nhận `IMPORT/EXPORT/ADJUSTMENT/ORDER_DEDUCT/RETURN_ADD` | Frontend: `AdminInventory.tsx:214`, `adminService.ts:153`. Backend: `schema.prisma:80` | Chức năng điều chỉnh tồn kho thủ công **hoàn toàn không hoạt động** |
| **B3** | 🔴 HIGH | **Thiếu variantId trong điều chỉnh thủ công:** Frontend không gửi `variantId`, backend yêu cầu cho sản phẩm có biến thể | Frontend: `AdminInventory.tsx:216-221`, `adminService.ts:151-156` | Không thể điều chỉnh tồn kho sản phẩm có biến thể |
| **B4** | 🟡 MEDIUM | **Hardcoded giá trị tồn kho:** Dùng `stockQuantity × 1.200.000` thay vì `costPrice` thực tế | `AdminInventory.tsx:129` | KPI card "Giá trị tồn kho" luôn sai (và đang hiện đNaN do bug B1) |
| **B5** | 🟡 MEDIUM | **GRN code race condition:** Tạo mã GRN dựa trên `count + 1` — không atomic, có thể trùng khi nhiều request đồng thời | `grnService.ts:56-59` | Hiếm xảy ra trong capstone nhưng là lỗi thiết kế |
| **B6** | 🟢 LOW | **Logic rollup bị duplicate:** `orderService.ts` (line 194-201) và `returnService.ts` (line 342-349) duplicate inline rollup thay vì dùng `rollupProductStock()` | 3 file: orderService, returnService, cancelOrderTransaction | Code dư thừa, khó maintain |
| **B7** | 🟢 LOW | **Hàm `getLowStockProducts()` hỏng:** Dùng `prisma.product.fields?.minStockLevel` không hợp lệ | `inventoryService.ts:132` | Không ảnh hưởng vì hàm này không được sử dụng (route dùng `getLowStockAlerts()`) |

### 7.2 Thiếu tính năng (Gaps)

| # | Ưu tiên | Tính năng thiếu | Ảnh hưởng nghiệp vụ |
|---|---------|-----------------|---------------------|
| **G1** | 🟡 MEDIUM | **Không thể sửa GRN ở trạng thái DRAFT** (thêm/bớt/sửa sản phẩm) | Nếu nhập sai phải tạo mới, GRN cũ bị bỏ rơi |
| **G2** | 🟡 MEDIUM | **Không thể xoá GRN DRAFT** | Phiếu nháp sai tích luỹ trong hệ thống |
| **G3** | 🟡 MEDIUM | **Không có export CSV/Excel cho tồn kho** | Không thể xuất báo cáo cho quản lý |
| **G4** | 🟡 MEDIUM | **Chỉ hỗ trợ trả hàng toàn bộ đơn** (không partial return) | Nếu khách chỉ muốn trả 1 trong 3 sản phẩm → không thể |
| **G5** | 🟢 LOW | **Không có stock reservation / timeout** | Đơn PENDING khoá stock vĩnh viễn; không tự huỷ |
| **G6** | 🟢 LOW | **Không có approval workflow cho điều chỉnh thủ công** | Staff có thể sửa stock mà không cần ai duyệt |
| **G7** | 🟢 LOW | **Cảnh báo hết hàng chưa kết nối notification** | Query `getLowStockAlerts()` có sẵn nhưng chưa auto-trigger thông báo |
| **G8** | 🟢 LOW | **Không phân loại lý do điều chỉnh** (hư hỏng, mất, đếm sai, v.v.) | Khó phân tích nguyên nhân thất thoát kho |
| **G9** | ⚪ FUTURE | **Không hỗ trợ multi-location / multi-warehouse** | Chỉ 1 kho ngầm định |
| **G10** | ⚪ FUTURE | **Không có batch/lot tracking** | Quan trọng cho trang sức với nguyên liệu quý |

---

## 8. So sánh với TMĐT thực tế

### 8.1 Bảng so sánh

| Tính năng | Linea (hiện tại) | Shopee | Tiki | Shopify |
|-----------|-------------------|--------|------|---------|
| **Trừ kho khi nào?** | Khi tạo đơn (PENDING) | Khi tạo đơn + timeout 30 phút | Khi tạo đơn + timeout 15 phút | Tuỳ cấu hình merchant |
| **Cơ chế reservation** | ❌ Không có | ✅ Giữ hàng tạm, tự huỷ sau timeout | ✅ Tương tự Shopee | ✅ Configurable |
| **Theo dõi stock** | Product + Variant | Variant only | SKU-level | Variant + Location |
| **Multi-location** | ❌ 1 kho | ✅ Nhiều kho | ✅ Fulfillment centers | ✅ Locations API |
| **GRN / Purchase Order** | ✅ DRAFT → CONFIRMED | Seller portal (đơn giản) | Seller center | Purchase Orders module |
| **Audit trail** | ✅ InventoryTransaction | Internal (không public) | Internal | Timeline API |
| **Cảnh báo hết hàng** | ⚠️ Query có sẵn, chưa thông báo | ✅ Email + Dashboard | ✅ Email + Dashboard | ✅ Email + Webhook |
| **Đổi trả từng phần** | ❌ Chỉ toàn bộ đơn | ✅ Từng sản phẩm | ✅ Từng sản phẩm | ✅ Từng sản phẩm |
| **Bulk import** | ✅ CSV via API | ✅ Excel | ✅ Excel | ✅ CSV |

### 8.2 Nhận xét

**Linea đang làm tốt:**
- ✅ GRN 2 bước (DRAFT → CONFIRMED) — chuyên nghiệp hơn Shopee seller portal
- ✅ Immutable audit log (InventoryTransaction) — tốt cho kiểm toán
- ✅ Database CHECK constraints — bảo vệ stock không âm ở level thấp nhất
- ✅ Atomic transactions cho tất cả thao tác stock — an toàn dữ liệu
- ✅ Rollup mechanism cho variant products — kiến trúc rõ ràng

**Linea cần cải thiện:**
- ❌ Bug B1-B3 khiến phần lớn chức năng quản lý kho UI không hoạt động
- ⚠️ Không có stock reservation timeout — Shopee/Tiki đều có
- ⚠️ Chỉ trả toàn bộ đơn — Shopee/Tiki hỗ trợ trả từng món

### 8.3 Đánh giá phù hợp cho đồ án tốt nghiệp

Hệ thống hiện tại có **kiến trúc backend tốt** (transactions, audit log, constraints) nhưng **frontend integration bị lỗi nghiêm trọng**. Sau khi sửa bugs B1-B3, hệ thống sẽ hoạt động đúng và đủ tốt cho scope đồ án.

Các tính năng nâng cao (reservation timeout, partial returns, multi-warehouse) thuộc phạm vi hệ thống enterprise — **không cần thiết** cho đồ án nhưng **nên đề cập** trong phần "Hạn chế & Hướng phát triển" của báo cáo.

---

## 9. Đề xuất cải tiến

### Tier 1 — PHẢI SỬA (Bugs ảnh hưởng chức năng hiện tại)

| # | Mô tả | Cách sửa | File liên quan |
|---|-------|----------|----------------|
| **F1** | Sửa `GET /inventory` trả về danh sách tồn kho thay vì lịch sử giao dịch | Tạo endpoint/service mới trả về danh sách Product với stockQuantity, minStockLevel, costPrice; hoặc tách route `/inventory/stock` riêng | `inventoryService.ts`, `inventoryController.ts`, `inventoryRoute.ts` |
| **F2** | Sửa type mismatch trong điều chỉnh thủ công | Frontend gửi `IMPORT`/`EXPORT` thay vì `IN`/`OUT`, hoặc backend map lại | `AdminInventory.tsx:214`, `adminService.ts:153` |
| **F3** | Thêm variant selector cho điều chỉnh thủ công | Khi product có variants → hiện dropdown chọn variant trước khi adjust, gửi `variantId` trong payload | `AdminInventory.tsx`, `adminService.ts` |
| **F4** | Tính giá trị tồn kho từ `costPrice` thực tế | Thêm `costPrice` vào response của endpoint inventory list, frontend tính `Σ(stockQuantity × costPrice)` | `AdminInventory.tsx:129`, endpoint mới từ F1 |

### Tier 2 — NÊN CẢI THIỆN (Nâng cao chất lượng)

| # | Mô tả | Cách sửa | File liên quan |
|---|-------|----------|----------------|
| **F5** | Hỗ trợ sửa GRN ở trạng thái DRAFT | Thêm `PUT /grn/:id` endpoint cho phép update items khi status=DRAFT | `grnService.ts`, `grnController.ts`, `grnRoute.ts` |
| **F6** | Hỗ trợ xoá GRN DRAFT | Thêm `DELETE /grn/:id` endpoint, chỉ cho phép khi status=DRAFT | `grnService.ts`, `grnController.ts`, `grnRoute.ts` |
| **F7** | Kết nối cảnh báo hết hàng với notification | Khi GRN confirm hoặc order tạo → kiểm tra stock vs minStockLevel → tạo notification nếu thấp | `grnService.ts`, `orderService.ts`, `notificationService.ts` |
| **F8** | Refactor rollup logic | Thay inline rollup trong `orderService.ts` và `returnService.ts` bằng `rollupProductStock()` | `orderService.ts:194-201`, `returnService.ts:342-349`, cancelOrderTransaction |
| **F9** | Sửa GRN code race condition | Dùng database sequence hoặc UUID-based code thay vì count-based | `grnService.ts:56-59` |

### Tier 3 — HƯỚNG PHÁT TRIỂN (Ngoài scope đồ án)

| # | Mô tả | Lý do chưa cần |
|---|-------|----------------|
| **F10** | Stock reservation timeout (giữ hàng X phút) | Cần background job scheduler (cron/queue) |
| **F11** | Partial returns (trả từng sản phẩm) | Cần redesign ReturnRequest model |
| **F12** | Export CSV/Excel cho tồn kho | Nice-to-have cho admin |
| **F13** | Phân loại lý do điều chỉnh (enum) | Nice-to-have cho analytics |
| **F14** | Multi-warehouse support | Scope enterprise |
| **F15** | Batch/lot tracking | Scope enterprise |

### Thứ tự triển khai đề xuất

```
Ưu tiên cao nhất (sửa trước):
  F1 → F2 → F3 → F4  (Sửa bugs, ~2-3 giờ tổng cộng)

Sau đó (nâng cao):
  F5 → F6  (GRN editing/deletion, ~1-2 giờ)
  F7       (Low stock notifications, ~1 giờ)
  F8 → F9  (Code quality, ~30 phút)

Nếu còn thời gian:
  F12      (Export CSV, ~1-2 giờ)
```

---

## 10. Ảnh hưởng liên module (Cross-Module Impact)

Khi sửa/cải thiện module Kho hàng, các module sau bị ảnh hưởng:

### Module trực tiếp bị ảnh hưởng

- [ ] **Product (Sản phẩm):** `rollupProductStock()` được gọi mỗi khi variant stock thay đổi. Field `stockQuantity` hiển thị trên storefront. Nếu sửa bug B1 bằng cách tạo endpoint mới → cần trả về thông tin product đầy đủ (tên, SKU, ảnh, costPrice, minStockLevel).

- [ ] **Order (Đơn hàng):** `orderService.createOrder()` trừ kho + tạo InventoryTransaction. `cancelOrderTransaction()` hoàn kho. Nếu refactor rollup (F8) → cần import `rollupProductStock` từ variantService.

- [ ] **Return (Đổi trả):** `returnService.processRefund()` hoàn kho khi refund. Cũng cần refactor rollup (F8). Hiện chỉ hỗ trợ full return — nếu muốn partial return (F11) → cần redesign ReturnRequest model.

- [ ] **Notification (Thông báo):** `NotificationType` enum đã có `LOW_STOCK` nhưng chưa được sử dụng. Nếu triển khai F7 → cần tạo notification khi stock < minStockLevel.

### Module gián tiếp liên quan

- [ ] **Cart (Giỏ hàng):** `cartService.ts` kiểm tra stock khi thêm vào giỏ nhưng **không khoá stock**. Nếu triển khai stock reservation (F10) → cần tích hợp với cart.

- [ ] **Report (Báo cáo):** `reportService.ts` có báo cáo doanh thu nhưng **chưa có báo cáo giá trị tồn kho**. Sau khi sửa B1/F4, có thể thêm inventory value report.

- [ ] **Supplier (Nhà cung cấp):** Liên kết qua GRN và InventoryTransaction. Không cần thay đổi trực tiếp.

- [ ] **Email:** Chưa có template email cảnh báo hết hàng. Nếu triển khai F7 → cần thêm template.

### Tóm tắt rủi ro

| Khi sửa | Rủi ro | Cách phòng tránh |
|----------|--------|-------------------|
| F1 (endpoint mới) | Frontend type cần match chính xác với backend response | Định nghĩa type rõ ràng, test API trước |
| F2 (type mapping) | Giao dịch cũ trong DB vẫn có type cũ? | Không — type "IN"/"OUT" chưa bao giờ lưu thành công (Prisma reject), nên DB sạch |
| F3 (variant selector) | Variant list cần load khi user chọn product | Dùng API có sẵn: product variants endpoint |
| F8 (refactor rollup) | Nếu import sai hoặc logic khác → stock rollup lỗi | Test kỹ: tạo đơn, huỷ đơn, refund — kiểm tra stock trước/sau |

---

## Kết luận

Hệ thống quản lý kho của Linea có **kiến trúc backend vững chắc**: transaction safety, immutable audit log, database-level constraints, và two-phase GRN workflow. Tuy nhiên, có **3 bugs nghiêm trọng (B1, B2, B3)** ở lớp integration giữa frontend và backend khiến phần lớn giao diện quản lý kho **không hoạt động đúng**.

**Hành động tiếp theo:**
1. Thảo luận và thống nhất phương án sửa cho B1 (tạo endpoint mới hay sửa endpoint hiện tại?)
2. Sửa B1 → B2 → B3 → B4 theo thứ tự
3. Sau đó xem xét các cải tiến F5-F9 tuỳ thời gian

> **Ghi nhớ:** Tài liệu này là để thảo luận — chưa code gì cả. Hãy review và cho ý kiến trước khi triển khai.
