# Vòng Đời Thanh Toán COD — Linea Jewelry (Phase 1)

## 1. Trạng Thái Đơn Hàng COD

Khi khách đặt hàng với phương thức COD (Cash on Delivery — thanh toán khi nhận hàng), đơn hàng trải qua các trạng thái sau:

```
                                  LUỒNG BÌNH THƯỜNG
                                  =================

    PENDING -----> CONFIRMED -----> PACKAGING -----> SHIPPING -----> DELIVERED
    (Chờ xử lý)   (Đã xác nhận)   (Đang đóng gói)  (Đang giao)    (Đã giao)
       |               |
       |               |              LUỒNG HUỶ ĐƠN
       |               |              ==============
       +-------+-------+
               |
               v
          CANCELLED
          (Đã huỷ)
```

### Giải thích từng trạng thái:

| Trạng thái | Ý nghĩa | Ai thay đổi? | Khi nào? |
|-----------|---------|-------------|---------|
| `PENDING` | Đơn vừa tạo, chờ staff xử lý | Hệ thống (tự động khi tạo đơn) | Khách nhấn "Đặt Hàng" |
| `CONFIRMED` | Staff đã xem và xác nhận đơn hợp lệ | Staff/Admin | Sau khi kiểm tra đơn hàng |
| `PACKAGING` | Đang đóng gói hàng | Staff/Admin | Khi bắt đầu chuẩn bị hàng |
| `SHIPPING` | Đã giao cho đơn vị vận chuyển | Staff/Admin | Khi shipper nhận hàng |
| `DELIVERED` | Khách đã nhận hàng thành công | Staff/Admin | Khi xác nhận giao thành công |
| `CANCELLED` | Đơn bị huỷ | Khách (chỉ khi PENDING) hoặc Admin (PENDING/CONFIRMED) | Khi khách/admin huỷ đơn |

### Các chuyển trạng thái hợp lệ:

```
PENDING      → [CONFIRMED, CANCELLED]
CONFIRMED    → [PACKAGING, CANCELLED]
PACKAGING    → [SHIPPING]
SHIPPING     → [DELIVERED]
DELIVERED    → (kết thúc)
CANCELLED    → (kết thúc)
```

**Code:** `backend/src/services/orderService.ts` dòng 383-392 (VALID_TRANSITIONS map)

**Lưu ý:** Backend **BẮT BUỘC** kiểm tra chuyển trạng thái hợp lệ. Ví dụ: không thể chuyển từ PENDING thẳng sang DELIVERED (phải qua CONFIRMED → PACKAGING → SHIPPING trước). Nếu cố gắng chuyển sai → API trả lời lỗi.

---

## 2. Payment Lifecycle Cho COD

### 2.1. Khi Tạo Đơn Hàng

**File:** `backend/src/services/orderService.ts` (dòng 161-166)

Khi khách nhấn "Đặt Hàng" với `paymentMethod = "COD"`:

```
Payment record được tạo:
{
  method:        "COD",
  status:        "PENDING",     ← Chưa trả tiền (vì là COD — trả khi nhận hàng)
  amount:        1180000.00,    ← Tổng tiền đơn hàng
  transactionId: null,          ← COD không có mã giao dịch online
  paidAt:        null           ← Chưa trả → null
}
```

**Tại sao `status = PENDING`?** Vì khách chưa trả tiền. COD = trả tiền mặt khi shipper giao hàng. Lúc này đơn chỉ là "lời hứa sẽ trả" — chưa có tiền thật.

### 2.2. Khi Nào Payment Chuyển Sang PAID?

Có **2 cách** để Payment chuyển từ PENDING → PAID:

#### Cách 1: Admin/Staff xác nhận thủ công (Manual)

**File:** `backend/src/services/paymentService.ts` (dòng 170-210)

Khi shipper giao hàng và thu tiền mặt từ khách → Staff vào admin dashboard và nhấn "Xác Nhận Đã Thanh Toán":

```
API: PUT /api/payments/:orderId/manual
Body: { status: "PAID", note: "Đã thu tiền mặt từ shipper" }
```

**Kết quả:**
```
Payment:
  status:  "PENDING" → "PAID"
  paidAt:  null → "2026-04-10T14:00:00Z"

Order (nếu đang PENDING):
  status:  "PENDING" → "CONFIRMED"     ← Tự động confirm đơn
```

#### Cách 2: Tự động khi đơn chuyển sang DELIVERED

**File:** `backend/src/services/orderService.ts` (dòng 422-427)

Khi admin chuyển trạng thái đơn sang DELIVERED, hệ thống **tự động** kiểm tra:
- Nếu `payment.status` còn PENDING → chuyển sang PAID
- Set `paidAt = now()`

```typescript
if (data.status === 'DELIVERED') {
  await tx.payment.update({
    where: { orderId },
    data: { status: 'PAID', paidAt: new Date() },
  });
}
```

**Tại sao?** Khi đơn đã giao thành công (DELIVERED) = khách đã nhận hàng và trả tiền mặt cho shipper → payment chắc chắn đã thành công. Hệ thống tự động đánh dấu PAID để không cần staff làm thủ công.

### 2.3. Tóm Tắt Vòng Đời Payment COD

```
                TẠO ĐƠN                     STAFF XÁC NHẬN           HOẶC        ĐƠN DELIVERED
                =======                     ==============                       =============

Payment:    { status: PENDING }  ------>  { status: PAID }                    { status: PAID }
              paidAt: null                  paidAt: timestamp                    paidAt: timestamp
```

---

## 3. OrderStatusHistory — Timeline Ví Dụ Cụ Thể

### Ví dụ: Đơn hàng ORD-20260408-001 từ lúc tạo đến lúc giao thành công

| # | fromStatus | toStatus | note | changedBy | createdAt |
|---|-----------|----------|------|-----------|-----------|
| 1 | `null` | `PENDING` | *(null)* | Khách hàng (cm5customer001) | 08/04/2026 10:30 |
| 2 | `PENDING` | `CONFIRMED` | "Đơn hàng hợp lệ, đã xác nhận" | Staff (cm5staff001) | 08/04/2026 11:00 |
| 3 | `CONFIRMED` | `PACKAGING` | "Đang đóng gói" | Staff (cm5staff001) | 08/04/2026 14:00 |
| 4 | `PACKAGING` | `SHIPPING` | "Đã giao cho GHN, tracking: GHN123456" | Staff (cm5staff001) | 09/04/2026 09:00 |
| 5 | `SHIPPING` | `DELIVERED` | "Khách đã nhận hàng" | Staff (cm5staff001) | 10/04/2026 14:00 |

**Đọc:** Đơn hàng này trải qua 5 lần thay đổi trạng thái, từ PENDING → DELIVERED trong 2 ngày.

### Ví dụ: Đơn hàng bị khách huỷ

| # | fromStatus | toStatus | note | changedBy | createdAt |
|---|-----------|----------|------|-----------|-----------|
| 1 | `null` | `PENDING` | *(null)* | Khách hàng | 08/04/2026 10:30 |
| 2 | `PENDING` | `CANCELLED` | *(null)* | Khách hàng | 08/04/2026 10:45 |

**Lưu ý:** Khách CHỈ có thể huỷ khi đơn ở trạng thái PENDING. Nếu đã CONFIRMED thì chỉ Admin mới huỷ được.

### Ví dụ: Đơn hàng bị admin huỷ

| # | fromStatus | toStatus | note | changedBy | createdAt |
|---|-----------|----------|------|-----------|-----------|
| 1 | `null` | `PENDING` | *(null)* | Khách hàng | 08/04/2026 10:30 |
| 2 | `PENDING` | `CONFIRMED` | "Đã xác nhận" | Staff | 08/04/2026 11:00 |
| 3 | `CONFIRMED` | `CANCELLED` | "Hết hàng, không thể xử lý" | Admin | 08/04/2026 11:30 |

---

## 4. Email Events Trong Vòng Đời COD

Liên kết với module email đã implement (session trước):

| Sự kiện | Gửi email? | Template | Nội dung chính |
|---------|-----------|----------|----------------|
| Đặt hàng (→ PENDING) | **CÓ** | `order-confirmation` | Chi tiết SP, giá, địa chỉ, ghi chú "Vui lòng chuẩn bị số tiền khi nhận hàng" |
| Staff confirm (→ CONFIRMED) | KHÔNG | — | Chỉ cập nhật UI dashboard |
| Đóng gói (→ PACKAGING) | KHÔNG | — | Chỉ cập nhật UI dashboard |
| Đang giao (→ SHIPPING) | KHÔNG | — | Chỉ cập nhật UI dashboard |
| Đã giao (→ DELIVERED) | KHÔNG | — | Chỉ cập nhật UI dashboard |
| Khách huỷ đơn (→ CANCELLED) | **CÓ** | `order-cancelled` | Thông báo đơn đã huỷ |
| Admin huỷ đơn (→ CANCELLED) | **CÓ** | `order-cancelled` | Thông báo đơn đã huỷ |

**Tại sao chỉ gửi email lúc đặt hàng và huỷ?**
- Đặt hàng: khách cần xác nhận đơn đã được tiếp nhận (quan trọng nhất)
- Huỷ đơn: khách cần biết đơn bị huỷ (ảnh hưởng trực tiếp)
- Các trạng thái khác (CONFIRMED, SHIPPING, DELIVERED): khách có thể theo dõi trên dashboard tài khoản → không cần email

**File xử lý email:** `backend/src/services/emailService.ts`
**File gọi email:** `backend/src/services/orderService.ts` (dòng 252-256 cho order confirmation, dòng 316-318 cho cancellation)

---

## 5. API Endpoints Liên Quan Đến COD

### 5.1. API cho khách hàng (Customer)

| Method | Endpoint | Chức năng | Auth? |
|--------|----------|-----------|-------|
| `POST` | `/api/orders` | Tạo đơn hàng mới | Có (phải đăng nhập) |
| `GET` | `/api/orders/me` | Xem danh sách đơn hàng của mình | Có |
| `GET` | `/api/orders/me/:id` | Xem chi tiết 1 đơn hàng | Có |
| `PUT` | `/api/orders/me/:id/cancel` | Huỷ đơn (chỉ khi PENDING) | Có |

### 5.2. API cho Admin/Staff

| Method | Endpoint | Chức năng | Auth? |
|--------|----------|-----------|-------|
| `GET` | `/api/orders` | Xem tất cả đơn hàng (có search, filter) | Admin/Staff |
| `GET` | `/api/orders/:id` | Xem chi tiết đơn hàng | Admin/Staff |
| `PUT` | `/api/orders/:id/status` | Đổi trạng thái đơn (CONFIRMED, PACKAGING, SHIPPING, DELIVERED) | Admin/Staff |
| `PUT` | `/api/orders/:id/cancel` | Huỷ đơn (PENDING hoặc CONFIRMED) | Admin only |
| `PUT` | `/api/payments/:orderId/manual` | Xác nhận thanh toán thủ công (COD) | Admin/Staff |

### 5.3. Ví dụ API call — Tạo đơn COD

**Request:**
```
POST /api/orders
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "items": [
    { "productId": "cm5product001", "quantity": 2, "variantId": "cm5var001" }
  ],
  "recipientName": "Nguyễn Văn A",
  "recipientPhone": "0912345678",
  "shippingProvince": "TP. Hồ Chí Minh",
  "shippingDistrict": "Quận 1",
  "shippingWard": "Phường Bến Nghé",
  "shippingAddress": "123 Lê Lợi",
  "shippingFee": 30000,
  "paymentMethod": "COD",
  "notes": "Giao buổi sáng"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "cm5order001",
    "orderCode": "ORD-20260408-001",
    "status": "PENDING",
    "totalAmount": 1180000,
    "payment": {
      "method": "COD",
      "status": "PENDING"
    },
    "items": [...]
  }
}
```

---

## 6. Timeline Tổng Hợp — Từ Lúc Khách Đặt Hàng Đến Lúc Nhận Hàng

```
Ngày 1 (08/04/2026):
  10:30  Khách nhấn "Đặt Hàng" (COD)
         → Order PENDING, Payment PENDING
         → Email xác nhận gửi cho khách
         → Stock trừ: variant 10→8, product 15→13
         → InventoryTransaction tạo: quantity=-2
         → Cart items bị xoá

  11:00  Staff xem đơn, xác nhận
         → Order CONFIRMED
         → UI dashboard khách hiện "Đã xác nhận"

  14:00  Nhân viên đóng gói hàng
         → Order PACKAGING
         → UI dashboard khách hiện "Đang đóng gói"

Ngày 2 (09/04/2026):
  09:00  Giao cho shipper, nhập mã vận đơn
         → Order SHIPPING, trackingNumber = "GHN123456"
         → UI dashboard khách hiện "Đang giao hàng"

Ngày 3 (10/04/2026):
  14:00  Shipper giao thành công, thu tiền mặt
         → Order DELIVERED
         → Payment tự động PENDING → PAID (paidAt = 14:00)
         → UI dashboard khách hiện "Đã giao"

KẾT THÚC — Đơn hàng hoàn tất!
```

---

## 7. Trường Hợp Đặc Biệt

### 7.1. Khách huỷ đơn (chỉ khi PENDING)

```
  10:30  Khách đặt hàng → Order PENDING
  10:45  Khách đổi ý, nhấn "Huỷ Đơn"
         → Order CANCELLED
         → Stock HOÀN LẠI: variant 8→10, product 13→15
         → InventoryTransaction mới: type=RETURN_ADD, quantity=+2
         → Email thông báo huỷ gửi cho khách
```

**Code:** `backend/src/services/orderService.ts` — hàm `cancelMyOrder()` (dòng 303-321)

### 7.2. Admin huỷ đơn (PENDING hoặc CONFIRMED)

```
  10:30  Khách đặt hàng → Order PENDING
  11:00  Staff xác nhận → Order CONFIRMED
  11:30  Admin phát hiện hết hàng, huỷ đơn
         → Order CANCELLED
         → Stock HOÀN LẠI
         → Email thông báo huỷ gửi cho khách
```

**Code:** `backend/src/services/orderService.ts` — hàm `adminCancelOrder()` (dòng 450-468)

### 7.3. Race condition (2 khách đặt cùng lúc cho SP cuối cùng)

```
  SP chỉ còn 1 cái (stockQuantity = 1)
  
  Khách A đặt hàng → Backend trừ stock: 1→0 → Thành công ✓
  Khách B đặt hàng (cùng lúc) → Backend kiểm tra stock = 0 → LỖI: "Hết hàng" ✗
```

**Bảo vệ:** Database CHECK constraint đảm bảo `stockQuantity` không bao giờ âm. Nếu 2 request song song, Prisma transaction + DB lock đảm bảo chỉ 1 request thành công.

**Code:** `backend/src/services/orderService.ts` dòng 244-249 (bắt lỗi CHECK constraint)

---

## 8. File Tham Chiếu

| File | Chức năng | Dòng quan trọng |
|------|-----------|-----------------|
| `backend/src/services/orderService.ts` | Tạo đơn, đổi trạng thái, huỷ đơn | 25-257 (tạo), 383-448 (status), 303-321 (huỷ) |
| `backend/src/services/paymentService.ts` | Xác nhận thanh toán COD | 170-210 (manual update) |
| `backend/src/services/emailService.ts` | Gửi email xác nhận/huỷ | 102-131 |
| `backend/src/routes/orderRoute.ts` | API endpoints | Toàn bộ |
| `backend/src/routes/paymentRoute.ts` | Payment endpoints | Dòng 15 (manual update) |
| `backend/prisma/schema.prisma` | DB models | Order, Payment, OrderStatusHistory |
