# Tích Hợp Cổng Thanh Toán VNPay — Linea Jewelry

> **Tài liệu nghiệp vụ này phải được duyệt trước khi viết code** (theo quy tắc "New Module Workflow" trong `CLAUDE.md`).
> Tài liệu giải thích chi tiết **VNPay sẽ hoạt động như thế nào** trong dự án Linea Jewelry, tại sao chọn cách triển khai này, và những module nào sẽ bị ảnh hưởng.
> **Đối tượng đọc:** Sinh viên đồ án chuyên ngành chưa từng tích hợp VNPay.

---

## 1. Tổng Quan — Tại Sao Triển Khai Module Này?

### 1.1. Hiện trạng

Hiện tại trang Linea Jewelry hỗ trợ **2 phương thức thanh toán** trên trang `/thanh-toan`:

| Phương thức | Trạng thái | Code |
|-------------|------------|------|
| **COD (Cash on Delivery)** — thanh toán khi nhận hàng | ✅ Hoạt động đầy đủ | Đã hoàn thiện |
| **VNPAY** — thanh toán online qua cổng VNPay | ⚠️ Chỉ có nút radio, **chưa hoạt động** | Khi khách chọn VNPay rồi đặt hàng, hệ thống tạo đơn `PENDING` y hệt như COD nhưng **không hề chuyển khách đến cổng VNPay**, không có thanh toán nào diễn ra |

### 1.2. Mục tiêu

Tích hợp **đầy đủ luồng VNPay**: khách chọn VNPay → đến cổng VNPay → thanh toán → tiền được xác nhận → đơn hàng tự động chuyển trạng thái → email thông báo. Đáp ứng yêu cầu bảo vệ đồ án (capstone) cần demo một cổng thanh toán online thực tế tại Việt Nam.

### 1.3. Phạm vi (Sandbox-grade)

Tích hợp ở **mức sandbox** đủ để bảo vệ đồ án — đầy đủ luồng chính, audit log, các kịch bản lỗi quan trọng. **Không bao gồm**: cron tự huỷ đơn quá hạn, refund tự động qua API, reconciliation tự động (xem §10).

### 1.4. Phần code đã có sẵn (kết quả khảo sát codebase)

Backend đã có ~70% scaffolding nhưng **có 3 lỗi cần viết lại**:

- `backend/prisma/schema.prisma:526-540` — Model `Payment` đã đủ field (`method`, `status`, `transactionId`, `paidAt`, `refundedAt`)
- `backend/src/config/env.ts:24-28` — Đã có 4 biến môi trường VNPay (`VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `VNPAY_URL`, `VNPAY_RETURN_URL`)
- `backend/src/services/paymentService.ts:17-168` — Có sẵn `createVNPayUrl()` và `handleVNPayCallback()` **nhưng có 3 bug**:
  1. `vnp_TxnRef = date.getTime().toString()` (timestamp) nhưng lưu `transactionId: orderId` — IPN tra cứu sẽ không tìm ra payment
  2. `crypto.timingSafeEqual(Buffer.from(secureHash, 'hex'), Buffer.from(checkSum, 'hex'))` sẽ throw nếu hai chuỗi hex khác độ dài (kẻ tấn công gửi hash giả là throw ngay)
  3. Trả về `RspCode '00'` cho cả thành công lẫn thất bại
- `backend/src/utils/emailTemplates.ts:208-232` — Template email "Thanh toán VNPay thành công" đã có nội dung tiếng Việt

Frontend đã có UI nhưng **thiếu logic**:
- `src/pages/Checkout.tsx:707-725` — Có radio button VNPay nhưng **chỉ là cosmetic** (chọn không tạo ra hành vi gì khác COD)
- **Chưa có** `paymentService` ở frontend, **chưa có** trang kết quả thanh toán, **chưa có** route callback, **chưa có** nút "Thanh toán lại"

---

## 2. Luồng Nghiệp Vụ — VNPay Hoạt Động Như Thế Nào

### 2.1. Sơ đồ tổng quan 6 bước

```
┌─────────┐        ┌──────────────┐       ┌─────────┐       ┌────────────┐       ┌──────────────┐       ┌──────────────┐
│ Khách   │  (1)   │ Linea BE     │  (2)  │ Browser │  (3)  │ Cổng VNPay │  (4)  │ VNPay Server │  (5)  │ Linea BE     │
│ chọn    │ ────►  │ Tạo Order +  │ ────► │ Redirect│ ────► │ Khách nhập │       │ Gửi IPN sang │ ────► │ Verify HMAC, │
│ VNPay   │        │ Payment      │       │ đến URL │       │ thẻ + OTP  │       │ /vnpay/ipn   │       │ mark PAID,   │
│         │        │ (PENDING)    │       │ VNPay   │       │            │       │ (server-to-  │       │ CONFIRMED,   │
│         │        │ Trả paymentUrl│      │         │       │            │       │  server)     │       │ gửi email    │
└─────────┘        └──────────────┘       └─────────┘       └────────────┘       └──────────────┘       └──────────────┘
                                                                   │
                                                                   │ (6) Browser được redirect về
                                                                   ▼
                                                          /ket-qua-thanh-toan?vnp_*=...
                                                          (chỉ để hiển thị, KHÔNG ghi DB)
```

### 2.2. Mô tả từng bước

#### **Bước 1 — Khách chọn VNPay và bấm "Đặt hàng"**

- **Trang:** `/thanh-toan`
- **File:** `src/pages/Checkout.tsx`
- **Hành động:** Khách điền thông tin giao hàng, chọn radio "VNPay", bấm "Đặt hàng"
- **Dữ liệu đi lên backend:** giỏ hàng, địa chỉ giao, `paymentMethod: "VNPAY"`, voucher (nếu có)

#### **Bước 2 — Backend tạo Order + Payment, trả `paymentUrl`**

Đây thực ra là **2 API call liên tiếp** từ frontend:

**(2a) `POST /api/orders`** — như flow COD hiện có
- File: `backend/src/services/orderService.ts:32-294`
- Trong **một Prisma transaction**: kiểm tra tồn kho → tính subtotal/discount/shipping → tạo `Order` (status `PENDING`) và `Payment` (status `PENDING`, method `VNPAY`) → trừ tồn kho → tạo `OrderStatusHistory` → áp dụng voucher
- Trả về `Order` object cho frontend

**(2b) `POST /api/payments/vnpay/create-url`** — endpoint mới (sẽ refactor)
- Body: `{ orderId, bankCode?, language? }`
- Validate: `Payment.method === 'VNPAY'`, `Order.status === 'PENDING'`, `Payment.status !== 'PAID'`
- Sinh `vnp_TxnRef = ${orderCode}-${nonce6}` (ví dụ: `ORD-20260510-001-A3F2BC`) — **cập nhật vào `Payment.transactionId`**
- Dùng thư viện `vnpay` npm để dựng URL có chữ ký HMAC-SHA512, hết hạn sau 15 phút
- Trả về `{ paymentUrl: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TmnCode=...&vnp_Amount=...&vnp_SecureHash=..." }`

> **Tại sao `vnp_TxnRef` không phải là `orderId` thẳng?** Vì khi khách bấm "Thanh toán lại" trên đơn cũ, ta cần `vnp_TxnRef` mới (VNPay yêu cầu mã giao dịch không trùng trong ngày). Nonce 6 ký tự đảm bảo điều này.

#### **Bước 3 — Browser redirect đến VNPay**

- Frontend gọi `window.location.href = paymentUrl`
- **Không phải SPA navigation** — phải full page navigation vì đích đến là domain ngoài
- Đồng thời `clearCart()` được gọi vì đơn đã được lưu server-side

#### **Bước 4 — Khách thanh toán trên cổng VNPay**

- Khách chọn ngân hàng (NCB, Vietcombank, Techcombank, ...)
- Nhập thông tin thẻ + OTP
- Trong sandbox: dùng thẻ NCB test `9704198526191432198` / chủ thẻ `NGUYEN VAN A` / phát hành `07/15` / OTP `123456`
- Khách bấm "Xác nhận thanh toán"

#### **Bước 5 — VNPay gửi IPN (server-to-server) — NGUỒN SỰ THẬT DUY NHẤT**

VNPay server gọi `GET /api/payments/vnpay/ipn?vnp_TxnRef=...&vnp_Amount=...&vnp_ResponseCode=00&vnp_SecureHash=...` đến backend Linea.

Backend xử lý theo thứ tự **không thể đảo**:

1. **Ghi `VNPayLog`** ngay (kể cả nếu các bước sau fail) — để có audit trail
2. **Verify chữ ký HMAC-SHA512** qua `vnpay.verifyIpnCall(req.query)` — sai → trả `{ RspCode: "97", Message: "Invalid Checksum" }`
3. **Tra cứu `Payment` bằng `transactionId = vnp_TxnRef`** — không tìm thấy → `{ RspCode: "01", Message: "Order not found" }`
4. **Kiểm tra số tiền khớp** (`vnp_Amount === Payment.amount * 100`) — không khớp → `{ RspCode: "04", Message: "Invalid amount" }` (cảnh báo gian lận)
5. **Kiểm tra idempotency**: nếu `Payment.status === 'PAID'` rồi → `{ RspCode: "02", Message: "Order already confirmed" }` (VNPay có thể gửi lại IPN nhiều lần)
6. **Nếu `vnp_ResponseCode === '00'`**:
   - Trong **một Prisma transaction**: `Payment.status = PAID`, `Payment.paidAt = now()`, `Order.status = CONFIRMED`, ghi `OrderStatusHistory` với note `"VNPay IPN xác nhận"`
   - Sau khi commit: gọi `sendVNPayPaymentSuccessEmail(email, order)` (fire-and-forget)
   - Trả `{ RspCode: "00", Message: "Confirm Success" }`
7. **Nếu thất bại** (mã ≠ '00'): `Payment.status = FAILED`, vẫn trả `{ RspCode: "00", Message: "Confirm received" }` (chỉ là xác nhận đã nhận IPN)

> **HTTP status luôn là 200** — VNPay coi 200 là đã nhận IPN, mã lỗi nằm trong JSON body.

#### **Bước 6 — Browser được redirect về `/ket-qua-thanh-toan` (CHỈ HIỂN THỊ)**

VNPay redirect browser khách về `${FRONTEND_URL}/ket-qua-thanh-toan?vnp_*=...`.

Trang này:

1. Đọc query params từ URL
2. Gọi `GET /api/payments/vnpay/verify-return?vnp_*=...` để backend xác thực chữ ký
3. **Không hề ghi DB** — chỉ verify + tra cứu trạng thái hiện tại của đơn
4. Hiển thị một trong các trạng thái:
   - `paymentStatus === 'PAID'` → "🎉 Thanh toán thành công"
   - `paymentStatus === 'PENDING'` (race với IPN) → "Đang xác nhận..." + spinner, poll trong 10 giây
   - `paymentStatus === 'FAILED'` → "Thanh toán thất bại — Mã lỗi: {code}"
   - `isValidSignature === false` → "Liên kết thanh toán không hợp lệ"

### 2.3. Tại sao IPN là nguồn sự thật, Return URL không phải?

Đây là **điểm quan trọng nhất** của thiết kế VNPay (và mọi cổng thanh toán):

| Khía cạnh | Return URL (`vnp_ReturnUrl`) | IPN URL (`vnp_IpnUrl`) |
|-----------|------------------------------|------------------------|
| Ai gọi? | Browser của khách | Server của VNPay |
| Tin cậy? | ❌ **Không** — khách có thể đóng tab, mất Wi-Fi, hoặc kẻ tấn công tự gõ URL giả với `vnp_ResponseCode=00` để "lừa" hệ thống đánh dấu đã thanh toán | ✅ **Có** — VNPay retry nếu lỗi mạng, có chữ ký HMAC bảo vệ |
| Dùng để làm gì? | Hiển thị kết quả cho khách (UI) | Cập nhật DB (business logic) |

> **Nguyên tắc bất di bất dịch:** Backend **không bao giờ** thay đổi `Payment.status` hay `Order.status` từ Return URL handler. Return URL chỉ verify chữ ký để có thể *hiển thị* trạng thái đáng tin.

### 2.4. So sánh với cách Shopee/Tiki làm

| Vấn đề | Shopee/Tiki | Linea (thiết kế này) |
|--------|-------------|----------------------|
| Trừ tồn kho khi nào? | Khi tạo đơn (PENDING) | **Giống** — trừ ngay |
| Đơn online-paid auto chuyển CONFIRMED không? | Có | **Giống** — auto |
| Đơn chưa thanh toán quá lâu thì sao? | Cron tự huỷ sau ~30 phút, hoàn tồn kho | **Khác** — không có cron (out-of-scope cho capstone), thay vào đó cho admin huỷ thủ công + nút "Thanh toán lại" |
| Refund? | Tự động qua API gateway | Manual (admin xác nhận chuyển khoản → confirm refund) |

### 2.5. Ưu điểm và nhược điểm của thiết kế

**Ưu điểm:**
- Đơn giản, tuân thủ chuẩn VNPay
- IPN-first → resilient với việc khách đóng tab/mất mạng giữa chừng
- Có audit log (`VNPayLog`) — tốt cho bảo vệ đồ án (Q&A defense)
- Dùng thư viện `vnpay` npm → tránh bug về encoding (`amount × 100`, GMT+7, `%20` vs `+`, sort alphabet)

**Nhược điểm / hạn chế đã biết:**
- Đơn VNPay bị bỏ giữa chừng sẽ ở `PENDING` mãi cho đến khi admin huỷ hoặc khách bấm "Thanh toán lại" (không có cron tự huỷ)
- VNPay sandbox không cho test refund API → giữ flow refund thủ công như hiện tại
- IPN endpoint phải public reachable → trong dev cần dùng **ngrok**
- ngrok free tier đổi URL mỗi lần restart → phải update lại trên VNPay merchant portal mỗi session

---

## 3. Tác Động Đến Các Module Liên Quan (Checklist)

- [x] **Module Order:**
  - **Schema:** Không thay đổi
  - **Logic:** Có thêm 1 nguồn auto-transition mới (PENDING → CONFIRMED qua IPN). Note trong `OrderStatusHistory` sẽ là `"VNPay IPN xác nhận"`.
  - **Rủi ro:** Thấp — dùng lại transition đã có

- [x] **Module Payment:**
  - **Schema:** Thêm model `VNPayLog` (xem §4)
  - **Logic:** Viết lại `paymentService.createVNPayUrl()` và `paymentService.handleVNPayCallback()` (3 bug đã liệt kê ở §1.4)
  - **Rủi ro:** Trung bình — đụng tới flow tiền, phải test kỹ

- [x] **Module Email:**
  - **Schema:** Không thay đổi
  - **Logic:** Dùng lại `sendVNPayPaymentSuccessEmail()` đã có sẵn (`backend/src/services/emailService.ts:286-291`); template `vnpay-payment-success` đã được seed
  - **Rủi ro:** Không

- [ ] **Module Stock (tồn kho):**
  - **Schema/Logic:** Không thay đổi gì cả
  - **Lý do:** Tồn kho đã được trừ khi tạo đơn (PENDING). Khi huỷ đơn, logic restore tồn kho hiện có (`orderService.cancelOrderTransaction()`) đã hoạt động đúng cho cả VNPay
  - **Rủi ro:** Không

- [ ] **Module Voucher:**
  - **Schema/Logic:** Không thay đổi
  - **Lưu ý quan trọng:** Voucher được consume khi **tạo đơn** chứ không phải khi thanh toán xong. Vậy nên với đơn VNPay bị bỏ dở (PENDING + FAILED), voucher vẫn bị "khoá" cho tới khi admin huỷ đơn → restore voucher. **Đây là hành vi có chủ đích, không phải bug.**
  - **Rủi ro:** Thấp — câu hỏi reviewer có thể hỏi: "Tại sao voucher bị khoá khi khách chưa trả tiền?" Câu trả lời: vì tồn kho cũng đã bị trừ (theo cách Shopee/Tiki làm), giữ tính nhất quán giữa tồn kho và voucher.

- [x] **Module Auth:**
  - **Schema/Logic:** Không thay đổi
  - **Dùng lại:** `optionalAuth` (cho guest checkout) và `verifyToken` (cho retry "Thanh toán lại")
  - **Rủi ro:** Không

- [ ] **Module Admin:**
  - **Schema/Logic:** Không thay đổi
  - **Endpoint reconciliation và confirm-refund hiện có vẫn hoạt động** — chỉ có thêm `VNPayLog` để admin tra cứu nếu cần (chưa có UI, đọc trực tiếp DB)
  - **Rủi ro:** Không

### Cảnh báo race condition

Có 2 trường hợp race có thể xảy ra:

1. **Browser redirect về `/ket-qua-thanh-toan` xảy ra TRƯỚC khi IPN xử lý xong**
   → Frontend hiển thị "Đang xác nhận..." và poll `GET /api/orders/me/:orderId` mỗi 2 giây trong 10 giây.
   → Sau timeout vẫn PENDING: hiển thị thông báo cố định "Vẫn đang xác nhận. Kiểm tra lại trong **Đơn hàng của tôi** sau ít phút." + link tới trang đơn hàng. **Khách không bao giờ bị kẹt vào spinner vô hạn.**

2. **VNPay gửi IPN trùng lặp 2 lần đồng thời (rare nhưng có thể)**
   → Backend dùng `prisma.$transaction` + guard `updateMany({ where: { id, status: 'PENDING' } })`. Lần thứ 2 trả `RspCode 02` (already confirmed). Đảm bảo idempotent.

---

## 4. Schema Database — Thêm Model `VNPayLog`

Mục đích: lưu **tất cả** các IPN/Return-URL VNPay gọi đến — kể cả khi chữ ký sai, đơn không tìm thấy, hay duplicate. Để debug và phục vụ Q&A bảo vệ đồ án.

```prisma
model VNPayLog {
  id              String           @id @default(cuid())
  paymentId       String?          // nullable: log kể cả khi chưa tra ra payment
  payment         Payment?         @relation(fields: [paymentId], references: [id])
  vnpTxnRef       String           // vnp_TxnRef từ query
  vnpTransactionNo String?         // ID giao dịch của VNPay (có thể null nếu chưa gọi xong)
  vnpResponseCode String?          // "00" = thành công, khác = lỗi
  vnpAmount       String?          // raw vnp_Amount (ở dạng × 100)
  rawQuery        Json             // toàn bộ query params nhận được
  signatureValid  Boolean          // chữ ký có hợp lệ không
  endpoint        VNPayLogEndpoint // 'IPN' | 'RETURN'
  action          VNPayLogAction   // hành động đã thực hiện
  rspCode         String?          // mã ta đã trả về (chỉ với IPN)
  rspMessage      String?
  createdAt       DateTime         @default(now())

  @@index([vnpTxnRef])
  @@index([paymentId])
  @@index([createdAt])
}

enum VNPayLogEndpoint { IPN  RETURN }

enum VNPayLogAction {
  MARKED_PAID         // Đã đánh dấu Payment thành PAID
  DUPLICATE           // IPN đến lần 2 với đơn đã PAID
  AMOUNT_MISMATCH     // Số tiền không khớp (cảnh báo gian lận)
  INVALID_SIGNATURE   // Chữ ký HMAC sai
  ORDER_NOT_FOUND     // Không tra ra Payment với vnp_TxnRef
  PAYMENT_FAILED      // Khách huỷ hoặc thanh toán fail (đã đánh dấu FAILED)
  DISPLAY_ONLY        // Là Return URL, chỉ verify để hiển thị
}
```

**Migration:** `npx prisma migrate dev --name add_vnpay_log` — **migration an toàn, chỉ thêm bảng mới, không động đến dữ liệu hiện có.**

---

## 5. Endpoint Contracts (3 endpoints)

### 5.1. `POST /api/payments/vnpay/create-url`

| Mục | Giá trị |
|-----|---------|
| Auth | `optionalAuth` (cho phép guest) |
| Body | `{ orderId: string, bankCode?: string, language?: 'vn' \| 'en' }` |
| Validation | order tồn tại + thuộc user (hoặc guest), `Order.status === 'PENDING'`, `Payment.status !== 'PAID'`, **`Payment.method === 'VNPAY'`** |
| Hành vi | Sinh `vnp_TxnRef` mới → cập nhật `Payment.transactionId` → dùng `vnpay.buildPaymentUrl()` với expiry 15 phút → trả `{ paymentUrl }` |
| Lỗi tiếng Việt | "Đơn hàng đã được xử lý, không thể tạo URL thanh toán" / "Đơn hàng đã được thanh toán" / "Đơn hàng này không sử dụng phương thức thanh toán VNPay" |

### 5.2. `GET /api/payments/vnpay/ipn`

| Mục | Giá trị |
|-----|---------|
| Auth | **Không cần** (VNPay server gọi) |
| Hành vi | Theo thứ tự ở §2.2 bước 5 (verify → tra payment → check amount → check idempotent → update DB → reply RspCode) |
| Trả về | JSON `{ RspCode, Message }` — HTTP luôn 200 |
| Side effect | Luôn ghi `VNPayLog`; gửi email khi success |

### 5.3. `GET /api/payments/vnpay/verify-return`

| Mục | Giá trị |
|-----|---------|
| Auth | `optionalAuth` |
| Hành vi | **CHỈ ĐỌC** — verify chữ ký + tra cứu trạng thái Payment → trả về cho FE để hiển thị |
| Trả về | `{ isValidSignature, orderCode, paymentStatus, vnpResponseCode, amount, message }` |
| Side effect | Ghi `VNPayLog` với `endpoint: 'RETURN'`, `action: 'DISPLAY_ONLY'` (hoặc `INVALID_SIGNATURE`); **KHÔNG cập nhật Payment/Order** |

---

## 6. Quyết Định Kiến Trúc Đã Chốt

| # | Quyết định | Lựa chọn | Lý do |
|---|------------|----------|-------|
| 1 | Thư viện | `vnpay` npm v2.5.0 (lehuygiang28) | Đã handle các pitfall encoding (×100, GMT+7, `%20` vs `+`, sort alphabet); thay 150 dòng manual buggy bằng ~30 dòng |
| 2 | Format `vnp_TxnRef` | `${orderCode}-${nonce6}` | Dễ debug (correlate với đơn); nonce đảm bảo retry không trùng |
| 3 | Hết hạn URL | 15 phút (`vnp_ExpireDate`) | Tiêu chuẩn ngành; chống stale URL |
| 4 | Return URL trỏ về | Frontend page `/ket-qua-thanh-toan` | Tránh cross-origin redirect dance |
| 5 | IPN URL trỏ về | Backend `/api/payments/vnpay/ipn` (public) | Server-to-server, sandbox dev cần ngrok |
| 6 | Auto-confirm đơn | PENDING → CONFIRMED khi IPN xác nhận | Tiền đã được verify, không cần admin click thêm |
| 7 | Idempotency | Guard `updateMany where status='PENDING'` | Chống IPN trùng lặp |
| 8 | Audit log | Model `VNPayLog` | Dễ trace + tốt cho Q&A defense |
| 9 | Code cũ buggy | **Viết lại, không vá** | Sạch hơn; có thể giải thích các bug như anti-pattern khi defense |
| 10 | Auto-cancel cron | Không có (capstone scope) | Thay bằng nút "Thanh toán lại" + admin huỷ thủ công |

---

## 7. Yêu Cầu Public URL — ngrok và Cấu Hình Portal Là 2 Việc Song Song (Bắt buộc cùng nhau)

> **Hiểu nhầm thường gặp:** "Tôi có thể login portal `https://sandbox.vnpayment.vn/vnpaygw-sit-testing/ipn` rồi tự cấu hình IPN URL — vậy có cần ngrok không?"
> **Trả lời ngắn gọn:** Có, **cả hai đều bắt buộc** vì chúng giải quyết 2 vấn đề khác nhau. Đoạn này giải thích chi tiết.

### 7.1. Hai vấn đề khác nhau, hai giải pháp khác nhau

| Vấn đề | Giải pháp | Setup ở đâu? |
|--------|-----------|--------------|
| **VNPay cần biết URL nào để gọi IPN** | Đăng ký URL trong portal merchant SIT | https://sandbox.vnpayment.vn/vnpaygw-sit-testing/ipn — ô "IPN URL" |
| **VNPay phải reach được URL đó qua internet** | URL phải có DNS public + đến được máy backend | ngrok (dev), hoặc deploy lên Render/Railway/Fly (defense day) |

Nếu thiếu **giải pháp 1** (chưa đăng ký portal): VNPay không có URL để gọi → không có IPN.
Nếu thiếu **giải pháp 2** (URL không public, ví dụ `localhost:3001`): VNPay có URL nhưng kết nối đến chính mình, không tới máy bạn → không có IPN.

### 7.2. Tại sao localhost không reach được?

```
┌─────────────────┐                   ┌──────────────────────────┐
│  VNPay Server   │ ── HTTP IPN ──►   │  http://localhost:3001/  │
│  (Hà Nội/HCM)   │                   │   api/payments/vnpay/ipn │
└─────────────────┘                   └──────────────────────────┘
                                                 │
                                                 ▼
                                  "localhost" ở góc nhìn VNPay
                                  server = chính máy của họ,
                                  không phải máy bạn!
```

`localhost` luôn có nghĩa "máy đang chạy code này". Khi VNPay server resolve `localhost`, nó trỏ về chính server VNPay. Bạn cần một URL có thể public nhận diện máy bạn ở đâu trên internet.

### 7.3. Ba cách lấy public URL

| Phương án | Setup | Stable URL? | Khi nào nên dùng |
|-----------|-------|-------------|------------------|
| **(a) ngrok free** | `brew install ngrok && ngrok http 3001` | ❌ Đổi mỗi lần restart | **Đang dev hiện tại — recommended** |
| **(b) Cloudflare Tunnel (named)** | `cloudflared tunnel create ...` (cần domain) | ✅ | Test ổn định nhiều ngày |
| **(c) Deploy backend lên Render free** | Push GitHub → connect Render → deploy | ✅ Vĩnh viễn | **Defense day — bắt buộc** |

### 7.4. Quy trình mỗi khi đổi URL (e.g., restart ngrok)

1. Lấy URL mới từ ngrok terminal (ví dụ `https://abc123.ngrok-free.app`)
2. Cập nhật `VNPAY_IPN_URL` trong `backend/.env` (file gitignored, an toàn)
3. Cập nhật **cùng URL đó** trong VNPay portal: `https://sandbox.vnpayment.vn/vnpaygw-sit-testing/ipn` → ô IPN URL → "Cập nhật"
4. Restart backend Express để load env mới
5. Test 1 transaction để xác nhận IPN tới (xem ngrok dashboard `127.0.0.1:4040`)

**Mismatch giữa 2 nơi** → IPN sẽ không tới → đơn kẹt PENDING. Đây là lỗi phổ biến nhất khi setup.

### 7.5. Roadmap đề xuất

- **Hiện tại (đang dev):** dùng ngrok + cập nhật portal IPN URL khi cần. Quy trình tại §7.4.
- **1-2 tuần trước defense:** deploy backend lên **Render free tier** (xem `docs/VNPay-test-plan.md` Appendix A nếu đã được tạo). Update portal IPN URL = URL Render. URL Render permanent → set một lần là xong, không cần update nữa.

---

## 7b. Rủi Ro & Cách Giảm Thiểu

| Rủi ro | Mức độ | Giảm thiểu |
|--------|--------|------------|
| Localhost không reach được từ VNPay | **Cao** | Bắt buộc dùng ngrok trong dev (xem §7); pin URL trong VNPay merchant portal |
| ngrok free tier đổi URL mỗi restart | Trung bình | Hoặc dùng ngrok có trả phí (static domain), hoặc update VNPay portal mỗi session, hoặc deploy lên Render |
| IPN replay attack | Trung bình | Idempotent guard `updateMany where status='PENDING'` |
| Browser redirect race với IPN | Thấp | FE poll order status mỗi 2s, max 10s; sau timeout hiển thị thông báo cố định + link |
| Sandbox refund API bị disable | Thấp | Giữ flow refund thủ công của admin; ghi rõ trong tài liệu defense |
| Diacritics trong `vnp_OrderInfo` ("Thanh toán đơn hàng...") | Trung bình | Phase 1 verification step có test round-trip với diacritics; nếu lib mishandle, fallback sang ASCII không dấu |
| Concurrent retry — 2 paymentUrl còn sống cùng lúc | Thấp | Mỗi `createVNPayUrl` ghi đè `transactionId` mới; URL cũ sẽ trả `RspCode 01` nếu IPN đến trễ |

---

## 8. Phần Out-of-Scope (Không nằm trong phạm vi capstone)

- ❌ Cron tự huỷ đơn VNPay PENDING quá hạn
- ❌ Refund tự động qua VNPay refund API (sandbox disabled)
- ❌ Reconciliation job theo lịch dùng `queryDr` (có thể demo on-demand qua endpoint reconciliation hiện có)
- ❌ UI admin xem `VNPayLog` (đọc trực tiếp DB cho capstone)
- ❌ Multi-currency (VNPay chỉ VND)
- ❌ Token hoá thẻ / lưu thẻ
- ❌ Auto-rotate hash secret

Nếu reviewer hỏi tới các tính năng này khi defense, trả lời: **"Đã được nhận diện ngay từ đầu thiết kế, đưa vào roadmap follow-up sprint, không nằm trong phạm vi đồ án."**

---

## 9. Pre-Flight — Trước Khi Bắt Đầu Code

Cần chuẩn bị (làm song song):

1. ☐ **Đăng ký sandbox VNPay** tại https://sandbox.vnpayment.vn/devreg/ → nhận `vnp_TmnCode` + `vnp_HashSecret` qua email (1-2 ngày). **Nếu chưa có credentials, không thể bắt đầu Phase 1 backend.**
2. ☐ **Cài ngrok** (`brew install ngrok`) + authenticate với account
3. ☐ **Confirm port frontend** dev luôn là `8080` (mặc định Vite của project)

---

## 10. Câu Hỏi Reviewer Có Thể Hỏi Khi Defense

Chuẩn bị sẵn câu trả lời cho các câu hỏi tiềm năng:

| Câu hỏi | Trả lời ngắn |
|---------|--------------|
| "Tại sao tách Return URL và IPN làm 2 endpoint?" | Vì Return URL không tin cậy được — khách có thể tự gõ URL giả với `vnp_ResponseCode=00` để lừa hệ thống. IPN có chữ ký HMAC, server-to-server, có retry → là nguồn sự thật duy nhất. |
| "Nếu khách thanh toán xong rồi đóng tab trước khi redirect, đơn có được mark paid không?" | Có — vì IPN là server-to-server và VNPay sẽ retry nếu lỗi mạng. Đơn được mark độc lập với việc browser có quay về hay không. |
| "Sao không tin Return URL? Nó có chữ ký mà?" | Đúng là có chữ ký — nhưng Return URL có thể không bao giờ tới được (mất mạng), trong khi IPN sẽ retry. Verify chữ ký Return URL chỉ để hiển thị an toàn, không phải để thay đổi state. |
| "Nếu IPN trùng lặp thì sao?" | `updateMany where status='PENDING'` — chỉ cập nhật được 1 lần. Lần sau trả `RspCode 02`. |
| "Voucher đã bị consume khi khách chưa trả tiền — có bug không?" | Không phải bug — là chủ đích, giống Shopee/Tiki. Tồn kho cũng bị trừ ngay khi tạo đơn. Khi huỷ đơn, voucher được restore cùng tồn kho. |
| "Tại sao chọn thư viện npm thay vì tự code HMAC?" | Vì có nhiều pitfall encoding (amount ×100, GMT+7, `%20` vs `+`, sort alphabet) — code cũ trong project đã có 3 bug do tự làm. Thư viện `vnpay` được maintain tích cực, có TypeScript types đầy đủ. |
| "Số tiền vnp_Amount sao lại ×100?" | VNPay yêu cầu vậy — vì VND không có phần thập phân nhưng spec của VNPay dùng đơn vị đồng × 100 cho thống nhất với các cổng quốc tế. 10.000 VND → gửi `1000000`. |
| "Kẻ tấn công gửi IPN giả với amount khác thì sao?" | Bước 4 trong IPN handler kiểm tra `vnp_Amount === Payment.amount * 100`. Sai → log `AMOUNT_MISMATCH`, trả `RspCode 04`, không update DB. |

---

## 11. Trạng Thái Tài Liệu

- [x] Bản thảo đầu tiên — viết bởi Claude
- [ ] **Đã được duyệt bởi user** ← cần điền dấu khi user duyệt
- [ ] Đã thực hiện implementation (Phase 1+)

> **Sau khi tài liệu này được duyệt, tham chiếu plan file ở `/Users/mista/.claude/plans/context-my-current-project-enumerated-octopus.md` để bắt đầu Phase 1.**

---

## 12. Phụ Lục — Tại Sao Không Phụ Thuộc Vào Portal VNPay Merchant?

> **Xem thêm**: [`VNPay-Dual-Callback-Architecture.md`](./VNPay-Dual-Callback-Architecture.md) — giải thích chi tiết tại sao 1 đơn thanh toán thành công có 2 dòng log (Return URL + IPN) trên trang `/quan-tri/nhat-ky-vnpay`, kèm câu hỏi nâng cao để chuẩn bị defense.


### Bối cảnh vấn đề (phát hiện 2026-05-13)

Trong quá trình manual testing thanh toán VNPay sandbox, ba vấn đề được phát hiện trên các portal của VNPay:

1. **`sandbox.vnpayment.vn/vnpaygw-sit-testing/order/tested`** — mục "DS GD đã test" hiển thị **danh sách trống**, mặc dù đã test thành công nhiều giao dịch.
2. **`sandbox.vnpayment.vn/vnpaygw-sit-testing/order/search`** — chức năng "Tìm kiếm giao dịch" trả về **HTTP 403 Forbidden**.
3. **`sandbox.vnpayment.vn/merchantv2/Users/Login.htm`** — portal cũ thông báo **đã ngừng hỗ trợ từ 2024**, redirect tới `doitac-test.vnpaytest.vn` yêu cầu đăng ký bằng VNPAYID (cần liên hệ tổng đài, cần thông tin merchant thực).

### Tại sao điều này KHÔNG ảnh hưởng dự án

Các portal phía trên là **công cụ QA phụ trợ** của VNPay dành cho merchant production, không phải nguồn dữ liệu chính thức của giao dịch. Việc portal hiển thị sai/trống KHÔNG có nghĩa là luồng thanh toán bị lỗi.

**Source of truth chính thức của hệ thống là bảng `VNPayLog` trong database của chúng ta**:

| Trường | Ý nghĩa |
|--------|---------|
| `vnpTxnRef` | Mã giao dịch VNPay (`${orderCode}-${nonce}`) |
| `vnpTransactionNo` | Mã giao dịch nội bộ của VNPay |
| `vnpResponseCode` | `"00"` = thành công, khác = lỗi (xem mã ở docs VNPay) |
| `vnpAmount` | Số tiền raw ×100 (VND × 100, format VNPay) |
| `signatureValid` | HMAC-SHA512 verify pass/fail |
| `endpoint` | `IPN` (server-to-server) hoặc `RETURN` (browser redirect) |
| `action` | 1 trong 8 trạng thái xử lý (xem dưới) |
| `rspCode` / `rspMessage` | Phản hồi backend trả về VNPay (chỉ IPN) |
| `rawQuery` | Toàn bộ query params từ VNPay (JSONB) — có thể trace lại mọi giao dịch |

**8 action enum mô tả chi tiết kết quả xử lý mỗi callback:**

| Action | Ngữ cảnh |
|--------|----------|
| `MARKED_PAID` | Payment chuyển PENDING → PAID, Order tự lên CONFIRMED |
| `DUPLICATE` | IPN replay cho payment đã PAID rồi (idempotent) |
| `AMOUNT_MISMATCH` | Signature OK nhưng số tiền sai so với DB → tiềm năng gian lận |
| `INVALID_SIGNATURE` | HMAC verification fail (request giả mạo hoặc sai key) |
| `ORDER_NOT_FOUND` | Không có Payment với `vnp_TxnRef` này (URL hết hạn hoặc lỗi cấu hình) |
| `PAYMENT_FAILED` | VNPay trả `vnp_ResponseCode` khác `"00"` |
| `PAID_AFTER_CANCEL` | Khách thanh toán sau khi order đã CANCELLED → cần hoàn tiền |
| `DISPLAY_ONLY` | Endpoint Return-URL, chỉ render UI, không update DB |

### Cách xem giao dịch VNPay trong hệ thống

Truy cập trang admin: **`/quan-tri/nhat-ky-vnpay`** (yêu cầu role ADMIN hoặc STAFF).

Trang này hiển thị:
- KPI tổng quan: tổng log, thanh toán thành công, thất bại, cảnh báo (mismatch / invalid signature / paid-after-cancel)
- Bảng list với filter theo `action` (8 enum) và `endpoint` (IPN / RETURN)
- Search theo `vnpTxnRef` hoặc `vnpTransactionNo`
- Click 1 hàng → mở dialog hiển thị toàn bộ `rawQuery` JSON đã được parse — đầy đủ chứng cứ để debug hoặc bảo vệ DACN

### Lý do thiết kế này tốt hơn dependency vào portal VNPay

1. **Không phụ thuộc uptime/UX** của portal sandbox bên thứ ba — kiểm soát 100% dữ liệu trong DB của mình.
2. **Audit trail chi tiết hơn**: 8 action enum mang ngữ nghĩa semantic về business logic, không chỉ "transaction id + status" thô.
3. **Bằng chứng phòng gian lận**: trường `signatureValid` + `AMOUNT_MISMATCH` action chứng minh hệ thống có cơ chế chống tampering.
4. **Phù hợp khi chuyển production**: chỉ cần đổi env vars (`VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL`), log vẫn nguyên kiến trúc.
5. **Đáp ứng câu hỏi hội đồng**: thay vì phải login portal VNPay sandbox không đáng tin, demo trực tiếp trang `/quan-tri/nhat-ky-vnpay` với dữ liệu thực từ DB của mình.

### Khi nào cần portal VNPay thật?

Chỉ khi triển khai **production** thật với merchant đăng ký chính thức:
- Đối soát giao dịch hàng ngày (reconciliation)
- Yêu cầu hoàn tiền qua API refund của VNPay
- Tra cứu giao dịch failed phía VNPay (rare, chỉ khi customer khiếu nại)

Cho mục đích **DACN demo**, bảng `VNPayLog` + trang admin viewer là đủ và chuyên nghiệp hơn nhiều.
