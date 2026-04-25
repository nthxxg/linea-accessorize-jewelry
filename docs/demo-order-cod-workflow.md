# 📘 Tài liệu ôn demo — Workflow Đơn hàng & COD

> **Mục đích:** Giúp bạn hiểu rõ **nghiệp vụ** (business logic) của workflow đặt hàng, đặc biệt là đơn COD (Cash on Delivery — thanh toán khi nhận hàng), để tự tin trả lời câu hỏi của giảng viên ngày demo.
>
> **Không phải là docs kỹ thuật** — không copy code. Tập trung vào "**luồng chạy ra sao**", "**tại sao thiết kế như vậy**", "**có rủi ro gì**".

---

## Mục lục

1. [Bức tranh tổng quan](#1-bức-tranh-tổng-quan)
2. [Các trạng thái đơn hàng (OrderStatus) và ý nghĩa](#2-các-trạng-thái-đơn-hàng-orderstatus)
3. [Các trạng thái thanh toán (PaymentStatus)](#3-các-trạng-thái-thanh-toán-paymentstatus)
4. [Kịch bản 1 — Đơn COD đầy đủ (happy path)](#4-kịch-bản-1--đơn-cod-đầy-đủ-happy-path)
5. [Kịch bản 2 — Đơn VNPay (so sánh)](#5-kịch-bản-2--đơn-vnpay-so-sánh)
6. [Logic trừ kho — Tại sao trừ ngay khi đặt?](#6-logic-trừ-kho--tại-sao-trừ-ngay-khi-đặt)
7. [Logic huỷ đơn — Ai huỷ được khi nào?](#7-logic-huỷ-đơn--ai-huỷ-được-khi-nào)
8. [Cơ chế Auto-PAID khi DELIVERED (đặc trưng COD)](#8-cơ-chế-auto-paid-khi-delivered-đặc-trưng-cod)
9. [Bảng so sánh COD vs VNPay](#9-bảng-so-sánh-cod-vs-vnpay)
10. [Edge case & gotcha — Những bẫy ẩn](#10-edge-case--gotcha--những-bẫy-ẩn)
11. [Hạn chế đã biết của hệ thống hiện tại](#11-hạn-chế-đã-biết)
12. [Q&A — Những câu giảng viên có thể hỏi](#12-qa--câu-hỏi-giảng-viên-có-thể-hỏi)

---

## 1. Bức tranh tổng quan

Hệ thống Linea Jewelry có **2 hình thức thanh toán** chính:

- **COD (Cash on Delivery)**: khách nhận hàng rồi mới trả tiền mặt cho shipper.
- **VNPay**: khách bấm "Thanh toán" → chuyển hướng sang cổng VNPay → quẹt thẻ/QR xong → quay lại site, **rồi mới giao hàng**.

Dòng chảy cơ bản **chung cho cả hai** như sau:

```
Khách thêm vào giỏ → Checkout → Backend tạo Order + Payment + trừ kho
                                        │
                                        ▼
                                [Rẽ nhánh theo phương thức]
                                        │
              ┌─────────────────────────┴────────────────────────┐
              ▼                                                  ▼
          COD flow                                        VNPay flow
  (Payment.PENDING, chờ giao hàng)                (Redirect VNPay, thanh toán
          Admin confirm → Pack → Ship            trước, rồi mới pack & ship)
          → Delivered → auto PAID                Callback về → PAID → CONFIRMED
```

**Điểm quan trọng cần nhớ:**
- Kho bị **trừ ngay lúc tạo đơn** (không chờ thanh toán xong). Lý do: chống race condition — 2 khách cùng tranh sản phẩm cuối (xem §6).
- `Order` và `Payment` là **2 bảng tách riêng** (1-1 relation). Lý do: 1 đơn có thể thanh toán nhiều lần (VNPay fail → retry), 1 đơn có thể refund mà không huỷ đơn. Tách ra → state machine sạch.
- Mọi thay đổi trạng thái đơn đều **ghi audit trail** vào `OrderStatusHistory` (fromStatus, toStatus, note, changedBy). Dùng để tra ngược: "đơn này ai đổi trạng thái lúc mấy giờ?"

---

## 2. Các trạng thái đơn hàng (OrderStatus)

Enum `OrderStatus` có **8 giá trị** (định nghĩa tại `backend/prisma/schema.prisma:41-50`):

| Trạng thái | Ý nghĩa (giải thích cho sinh viên) | Ai đổi được? |
|---|---|---|
| `PENDING` | Đơn vừa được tạo, **đang chờ admin/staff xác nhận**. Khách đã submit form checkout. | Tự động khi khách đặt |
| `CONFIRMED` | Admin đã nhìn qua đơn và xác nhận "ok, đủ điều kiện xử lý". Với VNPay thì status này được set **tự động** sau khi callback trả về `responseCode=00`. | Admin/Staff (hoặc VNPay callback) |
| `PACKAGING` | Kho đang **đóng gói hàng** để giao. | Admin/Staff |
| `SHIPPING` | Đã bàn giao cho shipper / đơn vị vận chuyển. Có thể ghi `trackingNumber`. | Admin/Staff |
| `DELIVERED` | Khách đã **nhận hàng** (shipper xác nhận giao thành công). **Đây là mốc bắt đầu đếm 7 ngày đổi trả.** Đồng thời với COD → `Payment.status` tự động chuyển PAID. | Admin/Staff |
| `CANCELLED` | Đơn bị huỷ (bởi khách nếu còn PENDING, hoặc admin nếu còn PENDING/CONFIRMED). Kho được hoàn lại. | Khách (PENDING) hoặc Admin (PENDING/CONFIRMED) |
| `RETURN_REQUESTED` | Khách đã gửi yêu cầu đổi trả sau khi nhận hàng. Chờ admin duyệt. (Xem tài liệu return-refund) | Tự động khi khách submit return |
| `RETURNED` | Yêu cầu đổi trả đã hoàn tất — đã hoàn tiền cho khách, kho đã được hoàn. | Admin (khi process refund) |

### 🔄 Sơ đồ chuyển trạng thái (state machine)

```
                        ┌──────────┐
                        │ PENDING  │◄────── (khách submit checkout)
                        └────┬─────┘
                             │
             ┌───────────────┼───────────────┐
             ▼               ▼               ▼
        ┌─────────┐  ┌──────────────┐  ┌────────────┐
        │CANCELLED│  │  CONFIRMED   │  │(VNPay fail)│
        └─────────┘  └──────┬───────┘  └────────────┘
                            │
                            ▼
                       ┌──────────┐
                       │PACKAGING │
                       └────┬─────┘
                            │
                            ▼
                       ┌──────────┐
                       │ SHIPPING │
                       └────┬─────┘
                            │
                            ▼
                       ┌──────────┐
                       │DELIVERED │────► (hết flow, hoặc khách xin trả)
                       └────┬─────┘
                            │
                            ▼
                 ┌─────────────────────┐
                 │  RETURN_REQUESTED   │
                 └──────────┬──────────┘
                            │
                            ▼
                       ┌──────────┐
                       │ RETURNED │
                       └──────────┘
```

### 🚦 Ma trận chuyển trạng thái hợp lệ

Backend **validate nghiêm ngặt** chỉ cho phép các chuyển đổi sau (tại `backend/src/services/orderService.ts:424-433`):

| Từ | Sang trạng thái hợp lệ |
|---|---|
| `PENDING` | → `CONFIRMED`, `CANCELLED` |
| `CONFIRMED` | → `PACKAGING`, `CANCELLED` |
| `PACKAGING` | → `SHIPPING` |
| `SHIPPING` | → `DELIVERED` |
| `DELIVERED` | (không được tự đổi — khách tạo return thì backend set `RETURN_REQUESTED`) |
| `CANCELLED` | (terminal — không đổi được) |
| `RETURN_REQUESTED` | → `RETURNED` (khi process refund) hoặc về `DELIVERED` (khi reject return) |
| `RETURNED` | (terminal) |

> **Nếu admin cố gắng đổi từ `SHIPPING` → `CANCELLED`** → backend **báo lỗi 400** "Cannot transition from SHIPPING to CANCELLED". **Vì sao?** Hàng đã lên shipper rồi, huỷ không còn ý nghĩa — phải để khách từ chối nhận hoặc giao rồi xin đổi trả.

---

## 3. Các trạng thái thanh toán (PaymentStatus)

Enum `PaymentStatus` có **4 giá trị** (`schema.prisma:58-63`):

| Trạng thái | Ý nghĩa |
|---|---|
| `PENDING` | Chưa nhận được tiền. COD = chưa giao hàng. VNPay = khách chưa thanh toán xong. |
| `PAID` | Đã nhận đủ tiền. |
| `FAILED` | Thanh toán thất bại (VNPay callback báo responseCode ≠ "00"). Thường áp dụng cho VNPay. |
| `REFUNDED` | Đã hoàn tiền cho khách (sau khi process refund từ return request). |

### ❓ Tại sao tách `Order.status` và `Payment.status` thành 2 bảng?

Đây là câu **giảng viên cực hay hỏi**. Câu trả lời:

1. **Một đơn hàng có thể có nhiều lần thanh toán.** Ví dụ VNPay fail lần 1 → khách thử lại → `Payment` có thể update, nhưng `Order` vẫn là một. Nếu gộp chung thì state machine sẽ rối (phải ghép "đơn đã confirm nhưng thanh toán fail" thành 1 enum → bùng nổ tổ hợp).
2. **Refund là hoàn tiền — không phải huỷ đơn.** Một đơn có thể đã DELIVERED rồi RETURNED nhưng `Payment.status = REFUNDED`. Tách ra mới thể hiện được.
3. **Trách nhiệm rõ ràng:** `Order` = trạng thái vật lý (có hàng hay chưa giao hàng). `Payment` = trạng thái dòng tiền. Nhầm lẫn 2 khái niệm này là lỗi thiết kế phổ biến.

**So sánh thực tế:**
- **Shopee**: cũng tách `OrderStatus` và `PaymentStatus`. Đơn COD của Shopee khi shipper giao thành công thì tự động "đã thanh toán".
- **Shopify**: dùng `financial_status` (paid/pending/refunded) và `fulfillment_status` (unfulfilled/partial/fulfilled) riêng biệt.

---

## 4. Kịch bản 1 — Đơn COD đầy đủ (happy path)

> **Ví dụ xuyên suốt:** Khách "Nguyễn Văn A" (thongdatng201@gmail.com) đặt **Nhẫn Kim Cương Solitaire 1.150.000₫**, phí ship 30.000₫, không dùng voucher, trả COD.
>
> Tổng tiền: **1.180.000₫**

### 🔵 Bước 1 — Khách nhấn "Đặt hàng" tại `/checkout`

**Phía frontend** (`src/pages/Checkout.tsx`):
- Validate form (tên, SĐT, địa chỉ, chọn phương thức COD).
- Build payload:
  ```json
  {
    "items": [{"productId": "abc", "quantity": 1}],
    "paymentMethod": "COD",
    "recipientName": "Nguyễn Văn A",
    "recipientPhone": "0912345678",
    "shippingProvince": "TP.HCM",
    "shippingDistrict": "Quận 1",
    "shippingWard": "Phường Bến Nghé",
    "shippingAddress": "123 Lê Lợi",
    "shippingFee": 30000,
    "notes": ""
  }
  ```
- Gọi `POST /api/orders`.

### 🔵 Bước 2 — Backend nhận request, bắt đầu transaction

Vào hàm `createOrder()` tại `backend/src/services/orderService.ts:30`. **Toàn bộ logic bên dưới đều trong 1 Prisma `$transaction()`** → hoặc thành công hết, hoặc rollback toàn bộ (atomic).

> 💡 **Transaction là gì?** (giải thích cho sinh viên)
> Là cơ chế "tất cả hoặc không gì cả" của database. Nếu ở giữa có lỗi (ví dụ trừ kho xong thì tạo OrderItem thất bại), DB sẽ **tự động hoàn tác** mọi thay đổi đã làm trong transaction đó. Điều này đảm bảo dữ liệu không bị "dở dang" (ví dụ: kho bị trừ nhưng không có đơn nào được tạo).

**Các kiểm tra trong transaction:**

1. **Validate sản phẩm** — Với mỗi `productId`:
   - Product tồn tại và `status = 'ACTIVE'` (không phải DRAFT/INACTIVE/DELETED).
   - Nếu sản phẩm có biến thể (`hasVariants = true`) thì bắt buộc có `variantId`.
   - **Kiểm tra tồn kho:** `variant.stockQuantity >= quantity` (hoặc `product.stockQuantity >= quantity` nếu không có variant).
   - Nếu không đủ → throw 400 "Insufficient stock for [tên sản phẩm]".

### 🔵 Bước 3 — Sinh mã đơn và tính tiền

- Sinh `orderCode` qua `generateOrderCode()` (format: timestamp-based, ví dụ `ORD-20260408-001`).
- Tính subtotal = Σ (unitPrice × quantity). Giá được **snapshot** (chụp) tại thời điểm đặt — sau này product có thay giá thì đơn cũ vẫn giữ giá cũ.
- Nếu có voucher → validate:
  - Voucher còn active, trong khoảng thời gian hợp lệ.
  - Chưa vượt `usageLimit` toàn cục.
  - Nếu auth → chưa vượt `usageLimitPerUser` cho user này.
  - Đơn hàng đủ `minOrderValue`.
- Tính `discountAmount` theo loại voucher (PERCENTAGE / FIXED_AMOUNT / FREE_SHIPPING).
- `totalAmount = subtotal + shippingFee - discountAmount`.

### 🔵 Bước 4 — Tạo Order + Payment + OrderItems + statusHistory

Trong 1 query `prisma.order.create()` với nested creates:
- **Order**: `status = 'PENDING'`, snapshot toàn bộ thông tin giao hàng.
- **Payment** (1-1 với Order): `method = 'COD'`, `status = 'PENDING'`, `amount = totalAmount`, `transactionId = null` (COD không có mã giao dịch).
- **OrderItems**: mỗi item snapshot `productName`, `productImage`, `variantAttributes`, `unitPrice`, `costPrice`, `totalPrice`.
- **OrderStatusHistory** đầu tiên: `fromStatus = null`, `toStatus = 'PENDING'`, `changedBy = userId`.

### 🔵 Bước 5 — Trừ kho + ghi inventory transaction

Với mỗi item:
- Nếu có variant → `variant.stockQuantity -= quantity`, rồi **gọi `rollupProductStock(tx, productId)`** (aggregate tồn kho từ tất cả variant về `Product.stockQuantity` để đảm bảo consistency).
- Nếu không variant → `product.stockQuantity -= quantity` trực tiếp.
- Tạo `InventoryTransaction` với `type = 'ORDER_DEDUCT'`, `quantity = -1`, link đến `orderId` và `orderItemId`.
- **Fire-and-forget** `checkAndNotifyLowStock(productId)` → nếu kho còn ≤ `minStockLevel` thì tạo notification `LOW_STOCK` cho admin/staff.

> ⚠️ **Race condition safety net** (`orderService.ts:248-253`):
> Nếu 2 request đồng thời và kho không đủ sẽ có lỗi `P2025` hoặc CHECK constraint `stock_non_negative` → backend catch lại và trả về:
> `"Insufficient stock — please refresh and try again"`.
>
> Đây là **phòng thủ 2 lớp**:
> 1. **Lớp app**: check `stockQuantity >= quantity` trước khi trừ.
> 2. **Lớp DB**: PostgreSQL CHECK constraint `stock_quantity >= 0`.

### 🔵 Bước 6 — Clear cart + ghi voucher usage

- Xoá các `CartItem` khớp `(productId, variantId)` khỏi giỏ của user (chỉ với authenticated — guest không có cart DB).
- Nếu dùng voucher:
  - Tạo `VoucherUsage` (chỉ với authenticated user, có `orderId` để tra ngược).
  - `voucher.usedCount += 1`.

### 🔵 Bước 7 — Commit transaction + side effects (ngoài transaction)

Sau khi transaction commit thành công:

- **Gửi email xác nhận đơn hàng** — fire-and-forget `sendOrderConfirmationEmail(email, order)` → template `order-confirmation` với biến `customerName`, `orderNumber`, `orderTotal`, `paymentMethod` = "Thanh toán khi nhận hàng (COD)", v.v.
- **Tạo bulk notification cho admin/staff**: `type = 'NEW_ORDER'`, title "Đơn hàng mới #ORD-XXX", link sang trang `/quan-tri/don-hang`.

> 💡 **Fire-and-forget là gì?**
> Là pattern: "gửi lệnh và không chờ kết quả". Nếu email fail thì **không block** việc tạo đơn. Log lỗi ra console. Đánh đổi: đơn luôn tạo được, nhưng có thể email không đến tay khách → cần giải pháp retry (hiện chưa có).

### 🔵 Bước 8 — Frontend hiển thị trang thành công

- `Checkout.tsx` nhận response thành công → navigate sang `/order-confirmation/:orderId` (hoặc hiển thị inline).
- Clear local cart state (zustand).

---

### ⏱️ Bước 9-13 — Vòng đời sau khi tạo đơn (đến khi giao hàng)

| Bước | Ai làm | Hành động | Trạng thái sau |
|---|---|---|---|
| 9 | Admin/Staff | Xem đơn mới trên `/quan-tri/don-hang`, xác nhận. Gọi `PUT /api/orders/:id/status { status: "CONFIRMED" }`. | Order → CONFIRMED |
| 10 | Admin/Staff | Đóng gói xong, đổi `status = PACKAGING`. | Order → PACKAGING |
| 11 | Admin/Staff | Bàn giao cho shipper, đổi `status = SHIPPING`, có thể ghi `trackingNumber`. | Order → SHIPPING |
| 12 | Admin/Staff | Shipper giao thành công & thu tiền mặt 1.180.000₫. Staff đổi `status = DELIVERED`. | Order → DELIVERED; **Payment → PAID tự động, `paidAt = now()`, `deliveredAt = now()`** |

> **Cốt lõi của COD xảy ra ở bước 12** — xem §8 để hiểu vì sao auto-PAID.

### 📧 Các email khách nhận được trong happy path

| Thời điểm | Template | Nội dung |
|---|---|---|
| Đặt đơn | `order-confirmation` | "Cảm ơn bạn đã đặt hàng. Mã đơn #ORD-XXX. Tổng: 1.180.000₫. Vui lòng chuẩn bị đủ tiền mặt khi nhận hàng." |
| Giao thành công | `delivery-confirmed` | "Đơn hàng đã giao thành công. Cảm ơn bạn! Bạn có 7 ngày để yêu cầu đổi trả." |

Email bị huỷ hoặc thất bại? → Không chặn flow, chỉ log lỗi. Admin không thấy được lỗi email nếu không vào log server.

---

## 5. Kịch bản 2 — Đơn VNPay (so sánh)

Khác biệt **chỉ ở Bước 1-3** của lifecycle. Stock deduction, Order.status=PENDING, Payment tạo ra vẫn giống COD.

### 🟣 Bước 1 — Khách chọn VNPay tại Checkout
- Frontend gửi payload có `paymentMethod: "VNPAY"` (thay vì COD).
- Backend tạo Order + Payment y hệt COD → trả về `orderId` cho frontend.

### 🟣 Bước 2 — Frontend xin VNPay URL
- Gọi `POST /api/payments/vnpay/create-url { orderId }`.
- Backend (`paymentService.ts:17-76`):
  - Verify order tồn tại, Payment chưa PAID.
  - Sinh `vnp_TxnRef = Date.now().toString()` (mã giao dịch unique) → lưu vào `Payment.transactionId`.
  - Build query params: `vnp_Amount = totalAmount * 100` (VNPay dùng đơn vị VND × 100), `vnp_OrderInfo`, `vnp_IpAddr`, v.v.
  - Ký params bằng **HMAC-SHA512** với `VNPAY_SECRET_KEY`.
  - Trả về `{ paymentUrl }`.
- Frontend `window.location.href = paymentUrl` → khách bay sang giao diện VNPay.

### 🟣 Bước 3 — Khách thanh toán trên VNPay
- Nhập thông tin thẻ / quẹt QR.
- Thành công → VNPay redirect về `VNPAY_RETURN_URL` (frontend route) và **đồng thời** gọi **IPN callback** `GET /api/payments/vnpay/callback` ở backend.

### 🟣 Bước 4 — Backend xử lý callback (`handleVNPayCallback`, `paymentService.ts:82-168`)

1. **Verify HMAC signature** bằng `timingSafeEqual` (phòng timing attack). Nếu sai → trả `RspCode: '97'` ("Invalid signature").
2. Tìm Payment theo `transactionId = vnp_TxnRef`.
3. **Idempotency check**: nếu `payment.status === 'PAID'` → trả ngay `'02'` ("Already paid") → **không xử lý lại**. (Quan trọng vì VNPay có thể retry callback nhiều lần.)
4. Nếu `vnp_ResponseCode === '00'` (thành công):
   - Trong transaction: `Payment.status = 'PAID'`, `paidAt = now()`; `Order.status = 'CONFIRMED'`, ghi `OrderStatusHistory` với note "VNPay payment confirmed".
   - Send email `vnpay-payment-success` (fire-and-forget).
5. Nếu fail → `Payment.status = 'FAILED'`, Order vẫn ở `PENDING` (khách có thể retry VNPay URL).

### 🟣 Bước 5 — Từ đây giống COD
- Admin thấy đơn đã ở trạng thái `CONFIRMED` (không cần confirm thủ công).
- Pack → Ship → Delivered.
- **Nhưng khác COD**: khi Delivered thì Payment đã PAID từ lâu rồi (từ lúc callback), không cần auto-PAID nữa.

### ⚠️ Trường hợp VNPay fail / callback không về

- **Khách thanh toán xong nhưng callback không đến backend** (mạng chập chờn, VNPay IPN chậm):
  - Payment vẫn ở `PENDING`, Order vẫn ở `PENDING`.
  - Khách gọi hotline khiếu nại → admin dùng `PUT /api/payments/:orderId/manual { status: "PAID" }` để xác nhận thủ công.
  - Có thể kiểm chứng qua báo cáo reconciliation (`GET /api/payments/reconcile`).

---

## 6. Logic trừ kho — Tại sao trừ ngay khi đặt?

Đây là **quyết định thiết kế quan trọng nhất** của module đơn hàng. Hãy nắm chắc để trả lời.

### Lý do

**Chống oversell (bán vượt tồn kho).** Giả sử có 1 chiếc nhẫn cuối cùng:
- **Cách hiện tại (trừ ngay):** khách A đặt → kho còn 0 → khách B vào sau **không thấy sản phẩm** (hoặc nhận lỗi "hết hàng").
- **Nếu đợi thanh toán** (với VNPay): A đặt, được redirect, chưa kịp thanh toán → B cũng đặt được → cả 2 đều paid → chỉ có 1 sản phẩm → **drama**.

### So sánh thực tế

| Sàn | Chính sách |
|---|---|
| **Shopee** | Trừ kho ngay khi đặt (kể cả VNPay chưa thanh toán). Auto huỷ sau 30 phút nếu chưa thanh toán. |
| **Tiki** | Giữ hàng 30 phút khi chọn thanh toán online. |
| **Shopify** | Tuỳ cấu hình merchant (có thể chọn "reserve on checkout" hoặc "reserve on paid"). |
| **Linea (dự án này)** | Trừ ngay khi đặt. **Chưa có auto-cancel** đơn VNPay chưa thanh toán → **đây là hạn chế** (xem §11). |

### Khi nào kho được hoàn lại?

| Sự kiện | Stock delta | Inventory type |
|---|---|---|
| Đặt đơn | `-quantity` | `ORDER_DEDUCT` |
| Khách huỷ đơn PENDING | `+quantity` | `RETURN_ADD` |
| Admin huỷ đơn PENDING/CONFIRMED | `+quantity` | `RETURN_ADD` |
| Process refund sau return | `+quantity` | `RETURN_ADD` |

### 🚨 Lỗi tinh vi cần biết

**Bảng `Product.stockQuantity` là tổng aggregate từ tất cả variant.** Với sản phẩm có biến thể, mỗi khi `variant.stockQuantity` thay đổi thì code phải gọi `rollupProductStock(tx, productId)` để cập nhật lại `Product.stockQuantity = SUM(variants.stockQuantity)`.

Nếu quên gọi rollup → `Product.stockQuantity` bị lệch với tổng thực tế → trang danh sách hiển thị sai tồn kho. Đây là **bug tiềm ẩn** khi viết feature mới — luôn phải dùng `rollupProductStock` sau khi thay đổi variant stock.

---

## 7. Logic huỷ đơn — Ai huỷ được khi nào?

| Người huỷ | Endpoint | Trạng thái được phép huỷ |
|---|---|---|
| **Khách hàng** | `PUT /api/orders/me/:id/cancel` | Chỉ `PENDING` |
| **Admin** | `PUT /api/orders/:id/cancel` | `PENDING` hoặc `CONFIRMED` |
| **Staff** | (không được) | Staff không có quyền huỷ trong code hiện tại |

### Hệ quả khi huỷ

Trong transaction (`cancelOrderTransaction`, `orderService.ts:528-582`):
1. Với mỗi OrderItem:
   - `variant.stockQuantity += quantity` (hoặc `product.stockQuantity`)
   - Nếu có variant → gọi `rollupProductStock` để aggregate lại.
   - Tạo `InventoryTransaction` type `RETURN_ADD`, `quantity = +qty`.
2. `Order.status = 'CANCELLED'`, ghi OrderStatusHistory.
3. **Không reset voucher usage** → voucher đã được đánh dấu "đã dùng" sẽ vẫn giữ nguyên.

### Email sau huỷ

- Template `order-cancelled`. Nội dung có chú thích phương thức thanh toán:
  - COD: "Đơn hàng đã huỷ, bạn không bị trừ tiền."
  - VNPay đã PAID: "Đơn đã huỷ, chúng tôi sẽ hoàn tiền trong 3-5 ngày làm việc." → **lưu ý**: hiện tại refund này là **thủ công** (admin phải làm bên ngoài), không tự động gọi VNPay refund API.

### 🚨 Không huỷ được sau SHIPPING

- Lý do: hàng đã trao cho shipper → cần phối hợp vận chuyển → không thể "huỷ" ở UI.
- Giải pháp thực tế: khách có thể **từ chối nhận hàng** (shipper báo lại shop) → đơn vẫn status `SHIPPING` → sau khi hàng quay về kho, admin **set thủ công** về `DELIVERED` (nhưng thực tế không có UI cho case này) **hoặc** xử lý như đổi trả.
- Đây là một **gap nghiệp vụ** chưa có solution rõ ràng — có thể giảng viên hỏi, nên thừa nhận.

---

## 8. Cơ chế Auto-PAID khi DELIVERED (đặc trưng COD)

### Code thực tế

Trong `adminUpdateOrderStatus()` tại `orderService.ts:467-473`:
```ts
if (data.status === 'DELIVERED') {
  updateData.deliveredAt = new Date();
  await tx.payment.update({
    where: { orderId },
    data: { status: 'PAID', paidAt: new Date() },
  });
}
```

**Nghĩa là:** mỗi khi admin đổi Order → DELIVERED, Payment **tự động** chuyển từ PENDING → PAID, bất kể phương thức là COD, VNPay, hay BANK_TRANSFER.

### Ưu điểm

1. **Đơn giản cho staff**: chỉ 1 thao tác "đánh dấu đã giao" là xong cả giao hàng và thanh toán. Không phải làm 2 thao tác riêng.
2. **Hợp với COD**: shipper thu tiền rồi mới báo lại — việc giao = thu tiền là đồng thời.
3. **Tránh quên**: nếu yêu cầu staff set PAID thủ công, khả năng quên → báo cáo doanh thu sai.

### Nhược điểm / Rủi ro

1. **Không phân biệt được "giao hàng rồi nhưng chưa thu được tiền"**. Ví dụ: shipper giao nhưng bị khách gạt, chưa đưa tiền. Hệ thống sẽ ghi PAID = đúng nghiệp vụ? Không đúng với thực tế.
2. **Với VNPay**: lý thuyết không cần auto-PAID ở đây (đã PAID sẵn từ lúc callback). Nếu code đặt `data: { status: 'PAID' }` lại thì **idempotent** (không sao), nhưng `paidAt` sẽ bị **ghi đè** bằng `deliveredAt` → mất dữ liệu thời điểm thanh toán thật sự.
3. **Với BANK_TRANSFER**: khách chuyển khoản trước, admin confirm bằng `manualPaymentUpdate`. Sau này đến lúc DELIVERED, đoạn code này cũng lại update PAID — an toàn (Payment đã PAID từ trước), nhưng `paidAt` lại bị ghi đè.

### So sánh thực tế

- **Shopee COD**: cũng auto mark "đã thanh toán" khi shipper xác nhận giao thành công.
- **Tiki**: tương tự.

### 💡 Cách nói trước với giảng viên

> "Em cho auto-PAID khi DELIVERED để staff thao tác đơn giản. Em biết có rủi ro với VNPay sẽ ghi đè `paidAt`, nếu có thời gian em sẽ thêm kiểm tra `if (payment.method === 'COD' && payment.status !== 'PAID')` để chỉ auto cho COD."

---

## 9. Bảng so sánh COD vs VNPay

| Tiêu chí | COD | VNPay |
|---|---|---|
| **Thời điểm khách trả tiền** | Khi nhận hàng (shipper thu tiền mặt) | Trước khi giao (qua cổng VNPay) |
| **Thời điểm `Order.status = CONFIRMED`** | Admin xác nhận thủ công | Tự động qua callback VNPay (responseCode = 00) |
| **Thời điểm `Payment.status = PAID`** | Khi Order → DELIVERED (auto) hoặc `manualPaymentUpdate` | Khi VNPay callback trả về thành công |
| **Transaction ID** | `null` | `vnp_TxnRef` (timestamp) |
| **Cần cấu hình .env** | Không | `VNPAY_URL`, `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `VNPAY_RETURN_URL` |
| **Bảo mật** | Không có signing | HMAC-SHA512 sign & verify |
| **Idempotent callback** | N/A | Có — kiểm tra `payment.status === 'PAID'` trước khi xử lý |
| **Retry nếu fail** | Không cần | Khách có thể xin VNPay URL mới từ admin (hiện chưa có UI) |
| **Trừ kho khi đặt** | Có, ngay lập tức | Có, ngay lập tức |
| **Auto-huỷ nếu chưa thanh toán** | Không áp dụng | Chưa có (điểm yếu, xem §11) |
| **Refund tự động** | Không (thủ công) | Chưa có (thủ công) |

---

## 10. Edge case & gotcha — Những bẫy ẩn

### 10.1 Race condition tồn kho
- **Hiện trạng:** 2 lớp phòng thủ (app check + DB CHECK constraint `stock_non_negative`).
- **Kiểm chứng:** nếu xảy ra đồng thời 2 request cho item cuối, 1 request sẽ bị reject với message "Insufficient stock — please refresh and try again" ở `orderService.ts:251`.

### 10.2 Guest checkout
- Không yêu cầu đăng nhập → truyền `guestEmail` vào payload.
- Guest **không thể** gọi `/api/orders/me/*` (các endpoint cần token) → không có trang tra cứu đơn.
- Mã đơn gửi qua email là thông tin duy nhất khách có.

### 10.3 Snapshot sản phẩm vs FK "sống"
- `OrderItem` snapshot `productName`, `productImage`, `variantAttributes`, `unitPrice`, `costPrice` tại thời điểm đặt.
- **Tại sao?**
  - Product có thể đổi giá sau → báo cáo doanh thu cần giá LÚC BÁN.
  - Product có thể bị DELETED/INACTIVE → đơn cũ vẫn hiển thị đúng.
  - Variant attributes có thể bị xoá → vẫn hiển thị đúng.
- **Vẫn giữ FK** `productId`, `variantId` để tra ngược (click vào xem product).

### 10.4 Voucher hết lượt giữa chừng checkout
- Validate voucher **ở trong transaction** → thread-safe.
- Nếu 2 khách cùng dùng voucher cuối cùng → 1 thành công, 1 bị reject "Mã giảm giá đã đạt giới hạn sử dụng".

### 10.5 Voucher không cộng lại khi huỷ đơn
- `cancelOrderTransaction` **không decrement** `voucher.usedCount`.
- **Hệ quả:** khách dùng voucher → đặt đơn → huỷ → voucher coi như đã dùng → không xài lại được.
- Đây là **bug nghiệp vụ**. Ví dụ: voucher limit 100 lượt, có 50 đơn bị huỷ → thực tế chỉ có 50 khách dùng nhưng counter là 100 → 50 voucher "bị mất".
- Có thể giảng viên hỏi, nên chuẩn bị: "Em sẽ fix bằng cách decrement `voucher.usedCount` trong `cancelOrderTransaction`."

### 10.6 VNPay callback idempotency
- Xem §5 Bước 4 — kiểm tra `payment.status === 'PAID'` trước khi xử lý.
- **Nếu không có check này** → callback gọi lại lần 2 sẽ: đổi Payment "PAID → PAID" (no-op), nhưng `Order.status` đang ở `CONFIRMED` → lại đổi thành `CONFIRMED` → **ghi thêm 1 dòng OrderStatusHistory thừa**. Check này tránh noise dữ liệu.

### 10.7 Email gửi fail không chặn đơn
- Tất cả email gửi bằng `.catch((err) => console.error(...))` → không throw lên.
- **Hệ quả:** Email server down → khách không nhận email, nhưng đơn vẫn tạo. Khách không biết đơn đã ghi nhận → gọi hotline.
- Mitigation hiện tại: không có retry queue. Giảng viên có thể hỏi → trả lời "em sẽ dùng queue system như Bull/BullMQ để retry".

### 10.8 `deliveredAt` là mốc tính 7 ngày đổi trả
- Frontend check: `differenceInDays(new Date(), order.deliveredAt) <= 7` (`OrderDetail.tsx:193`).
- Backend check: `now > deliveredAt + RETURN_WINDOW_DAYS` (default 7, đọc từ env).
- **Gotcha**: frontend **hardcode 7**, backend đọc `RETURN_WINDOW_DAYS` env → nếu đổi env thành 10 thì backend cho, nhưng frontend vẫn không hiện nút. **Cần đồng bộ** hoặc frontend gọi API lấy config.

### 10.9 Reconciliation — kiểm tra sai lệch Payment/Order
- Endpoint `GET /api/payments/reconcile` (`paymentService.ts:219`) trả về các đơn có sai lệch:
  - Payment PAID nhưng Order CANCELLED.
  - Order DELIVERED nhưng Payment ≠ PAID.
- Dùng để audit cuối tháng. **Giảng viên có thể hỏi "làm sao biết có sai lệch?"** → chỉ cái endpoint này.

### 10.10 Deleted products trong đơn cũ
- Khi admin xoá mềm product (`status = DELETED`), đơn cũ **vẫn hiển thị đúng** nhờ snapshot.
- Nhưng **link sang product detail sẽ 404** vì storefront filter `status = ACTIVE`.
- Frontend nên hiển thị dạng text-only (không link) cho deleted product — chưa implement hoàn toàn.

---

## 11. Hạn chế đã biết

> **Chiến lược demo:** Chủ động đề cập những hạn chế này **trước khi giảng viên hỏi**. Chứng tỏ bạn hiểu sâu hệ thống, không giấu dốt. Với mỗi hạn chế, có câu "**nếu có thêm thời gian, em sẽ...**"

| # | Hạn chế | Ảnh hưởng | Giải pháp đề xuất |
|---|---|---|---|
| 1 | Không có auto-cancel đơn VNPay không thanh toán | Đơn mãi PENDING, kho bị "treo" | Cron job mỗi 15 phút huỷ đơn VNPay PENDING > 30 phút |
| 2 | Voucher không trả lại khi huỷ đơn | Voucher counter sai | Decrement `voucher.usedCount` + xoá `VoucherUsage` khi cancel |
| 3 | Auto-PAID khi DELIVERED ghi đè `paidAt` VNPay | Sai dữ liệu thời điểm thanh toán thật | Chỉ auto-PAID nếu `method = 'COD'` và `status = 'PENDING'` |
| 4 | Frontend hardcode 7 ngày vs backend env | Nếu đổi env thành 10, frontend không biết | Tạo endpoint `/api/config/public` trả về `returnWindowDays` |
| 5 | Không có UI cho case "khách từ chối nhận" | Admin phải can thiệp DB | Thêm action "Mark as Refused" cho đơn SHIPPING |
| 6 | Email fail không retry | Khách không nhận xác nhận | Dùng queue (Bull, BullMQ, hoặc cron job) |
| 7 | VNPay refund API chưa tích hợp | Admin phải chuyển khoản thủ công | Gọi VNPay Refund API trong `processRefund` |
| 8 | Không có lock khi 2 admin cùng sửa 1 đơn | Có thể ghi đè nhau | Dùng optimistic lock với `updatedAt` check |

---

## 12. Q&A — Câu hỏi giảng viên có thể hỏi

### ❓ Câu 1 — "Tại sao em trừ kho ngay khi đặt, không chờ thanh toán?"
**Trả lời mẫu:**
> "Dạ thưa thầy, em chọn trừ kho ngay để chống race condition. Giả sử có 1 sản phẩm cuối, nếu đợi thanh toán xong mới trừ thì có thể 2 khách cùng đặt trong lúc chưa ai thanh toán xong, dẫn đến 2 người cùng được xác nhận nhưng thực tế chỉ có 1 sản phẩm. Cách này giống Shopee và Tiki. Đánh đổi là: với VNPay, nếu khách không thanh toán thì kho bị khoá. Em biết hạn chế này và dự định thêm cron job auto-cancel đơn VNPay chưa thanh toán sau 30 phút."

### ❓ Câu 2 — "Nếu 2 khách cùng đặt sản phẩm cuối thì xử lý thế nào?"
**Trả lời mẫu:**
> "Em có 2 lớp phòng thủ. Lớp 1 là kiểm tra `stockQuantity >= quantity` trong code trước khi trừ. Lớp 2 là constraint CHECK ở Postgres không cho `stockQuantity < 0`. Cả 2 lớp nằm trong 1 Prisma transaction nên đảm bảo atomic. Nếu race xảy ra, request đến sau sẽ bị lỗi `P2025` hoặc constraint violation, em catch và trả về thông báo 'Hết hàng, vui lòng tải lại trang'."

### ❓ Câu 3 — "Đơn COD khách không nhận hàng thì xử lý thế nào?"
**Trả lời mẫu:**
> "Hiện tại em chưa có flow chính thức cho case này. Thực tế: shipper sẽ báo lại và mang hàng về kho. Admin cần vào DB can thiệp — ví dụ đổi `Order.status` từ SHIPPING về... nhưng `VALID_TRANSITIONS` không cho. Em nhận đây là hạn chế. Giải pháp: thêm trạng thái mới như `REFUSED` hoặc cho phép chuyển `SHIPPING → CANCELLED` với note 'khách từ chối nhận', đồng thời hoàn kho."

### ❓ Câu 4 — "Tại sao em snapshot `productName`, `unitPrice` trong OrderItem mà không để FK động?"
**Trả lời mẫu:**
> "Dạ 3 lý do: (1) Product có thể đổi giá — báo cáo doanh thu cần giá lúc bán, không phải giá hiện tại. (2) Product có thể bị xoá mềm — nếu để FK động thì đơn cũ hiển thị 'deleted'. (3) Variant attributes có thể bị xoá — snapshot giữ lại context đơn hàng đầy đủ. Em vẫn giữ `productId` để tra ngược khi cần. Đây là pattern chuẩn của Shopify và các ERP lớn."

### ❓ Câu 5 — "Voucher hết hạn giữa chừng lúc khách checkout thì xử lý ra sao?"
**Trả lời mẫu:**
> "Em validate voucher **bên trong** Prisma transaction cùng với việc tạo order. Cụ thể: kiểm tra `isActive`, `validFrom <= now <= validTo`, `usedCount < usageLimit`, và với user đăng nhập thì kiểm tra `usageLimitPerUser`. Nếu bất kỳ kiểm tra nào fail, transaction rollback và trả lỗi. Đảm bảo không có race condition 2 khách cùng dùng voucher cuối."

### ❓ Câu 6 — "VNPay khách đã thanh toán nhưng callback không về backend thì sao?"
**Trả lời mẫu:**
> "Đây là case thực tế phổ biến khi IPN của VNPay chậm hoặc mạng chập chờn. Hiện tại em có endpoint `manualPaymentUpdate` để admin có thể mark Payment PAID thủ công sau khi verify với VNPay (qua giao dịch phía VNPay). Đồng thời em có báo cáo reconciliation `GET /api/payments/reconcile` liệt kê các đơn có sai lệch để admin rà cuối ngày. Nếu có thêm thời gian, em sẽ thêm cron job định kỳ gọi VNPay Query API để tự động đồng bộ."

### ❓ Câu 7 — "Tại sao `Order.status` và `Payment.status` lại tách riêng?"
**Trả lời mẫu:**
> "Vì chúng là 2 khái niệm khác nhau: `Order.status` là trạng thái vật lý của hàng hoá (đã giao chưa), `Payment.status` là trạng thái dòng tiền (đã nhận tiền chưa). Tách ra giúp state machine đơn giản hơn — nếu gộp chung sẽ bùng nổ tổ hợp: 8 order status × 4 payment status = 32 trạng thái ghép. Quan trọng hơn, một đơn có thể DELIVERED nhưng Payment REFUNDED (sau đổi trả) — chỉ tách biệt mới thể hiện được. Shopify cũng tách tương tự thành `financial_status` và `fulfillment_status`."

### ❓ Câu 8 — "Em xử lý idempotency của VNPay callback như thế nào?"
**Trả lời mẫu:**
> "Em check `payment.status === 'PAID'` ngay sau khi tìm thấy Payment theo `vnp_TxnRef`. Nếu đã PAID thì trả về `RspCode: '02'` ('Already paid') và không làm gì thêm. Đảm bảo VNPay retry callback nhiều lần vẫn an toàn, không ghi đè dữ liệu hoặc tạo duplicate `OrderStatusHistory`."

### ❓ Câu 9 — "Khi huỷ đơn, em có hoàn lại voucher cho khách không?"
**Trả lời mẫu:**
> "Thật ra hiện tại em **chưa hoàn lại**. `cancelOrderTransaction` không giảm `voucher.usedCount` và không xoá `VoucherUsage`. Em nhận đây là bug nghiệp vụ — voucher có thể bị 'mất' nếu nhiều đơn bị huỷ. Fix không khó, chỉ cần thêm 2 dòng giảm counter và xoá record. Em sẽ sửa sau demo."

### ❓ Câu 10 — "OrderStatusHistory dùng để làm gì? Không có thì sao?"
**Trả lời mẫu:**
> "Đây là audit trail — ghi lại mọi lần đổi trạng thái đơn: `fromStatus`, `toStatus`, `note`, `changedBy`, `createdAt`. Dùng để: (1) Hiển thị timeline cho khách xem đơn của mình đã qua giai đoạn nào lúc mấy giờ. (2) Kiểm tra sau sự cố — ai đã CANCELLED đơn này? (3) Báo cáo SLA — mất trung bình bao lâu từ PENDING → CONFIRMED? Nếu không có, không thể debug các khiếu nại 'đơn em bị ai đó huỷ lạ lắm'."

### ❓ Câu 11 — "Nếu sản phẩm trong đơn bị admin xoá thì khách xem đơn cũ ra sao?"
**Trả lời mẫu:**
> "Đơn vẫn hiện đầy đủ nhờ snapshot `productName`, `productImage`, `variantAttributes` trong `OrderItem`. Chỉ link tới product detail là có thể 404 vì storefront filter chỉ show `status = ACTIVE`. UX tốt hơn là hiển thị text-only không cho click với sản phẩm đã xoá, em sẽ bổ sung."

### ❓ Câu 12 — "Đơn đang SHIPPING có huỷ được không? Tại sao?"
**Trả lời mẫu:**
> "Không, `VALID_TRANSITIONS` không cho phép `SHIPPING → CANCELLED`. Lý do: hàng đã trao shipper, nếu huỷ trong hệ thống thì shipper vẫn đi giao → mất đồng bộ. Thực tế, nếu khách không muốn nữa thì shipper quay về, staff xử lý bằng cách đổi SHIPPING → DELIVERED (giao được) rồi khách xin đổi trả, hoặc quay về DELIVERED rồi admin cancel (hiện tại chưa support, em sẽ thêm trạng thái REFUSED)."

---

## 📎 Phụ lục — File tham khảo khi verify

| Phần | File : dòng |
|---|---|
| Enum OrderStatus, PaymentStatus, PaymentMethod | `backend/prisma/schema.prisma:41-63` |
| `createOrder` logic đầy đủ | `backend/src/services/orderService.ts:30-287` |
| `VALID_TRANSITIONS` matrix | `backend/src/services/orderService.ts:424-433` |
| `adminUpdateOrderStatus` + auto-PAID | `backend/src/services/orderService.ts:435-499` |
| `cancelOrderTransaction` | `backend/src/services/orderService.ts:528-582` |
| VNPay URL generation | `backend/src/services/paymentService.ts:17-76` |
| VNPay callback + idempotency | `backend/src/services/paymentService.ts:82-168` |
| Manual payment update (COD) | `backend/src/services/paymentService.ts:173-213` |
| Reconciliation | `backend/src/services/paymentService.ts:219-261` |
| Checkout page | `src/pages/Checkout.tsx` |
| OrderDetail + canReturn hardcode 7 | `src/pages/account/OrderDetail.tsx:190-193` |
| Order service FE | `src/services/orderService.ts` |
