# Kiến Trúc Dual-Callback Của VNPay — Tại Sao 1 Đơn Có 2 Dòng Log?

> Tài liệu giải thích kiến trúc 2 kênh callback (Return URL + IPN) của VNPay trong dự án Linea Jewelry. Dùng để chuẩn bị bảo vệ DACN khi hội đồng hỏi về trang `/quan-tri/nhat-ky-vnpay`.
>
> **Tài liệu liên quan**:
> - [`VNPay-Integration-Workflow.md`](./VNPay-Integration-Workflow.md) — workflow tổng thể của module
> - [`VNPay-test-plan.md`](./VNPay-test-plan.md) — kế hoạch test các case edge

---

## 1. Hiện Tượng Quan Sát Được

Sau khi thanh toán 1 đơn VNPay thành công, trang `/quan-tri/nhat-ky-vnpay` hiển thị **2 dòng log với cùng `vnp_TxnRef`**:

| Thời gian | Endpoint | Hành động | Số tiền | Chữ ký |
|-----------|----------|-----------|---------|--------|
| 15:03:15 | **Return URL** | Chỉ hiển thị (`DISPLAY_ONLY`) | 7.990.000 ₫ | ✓ |
| 15:03:15 | **IPN** | Đã thanh toán (`MARKED_PAID`) | 7.990.000 ₫ | ✓ |

**Câu hỏi đặt ra:**
1. Tại sao 1 giao dịch lại có 2 dòng log mà không phải 1?
2. Tại sao Return URL (chỉ hiển thị) lại ở **trên** IPN (đã thanh toán) trong bảng?
3. Tại sao không thể bỏ Return URL và chỉ giữ IPN cho gọn?

Tài liệu này trả lời cả 3 câu hỏi với mức chi tiết phù hợp cho defense.

---

## 2. VNPay Có HAI Cơ Chế Callback, Không Phải MỘT

Khi khách hoàn tất nhập OTP và VNPay xác nhận giao dịch, VNPay gửi kết quả về backend của hệ thống qua **HAI kênh song song**:

### 2.1 Kênh A — Return URL (browser-side)

```
Trình duyệt khách hàng
    │
    │ ──redirect──> https://<frontend>/ket-qua-thanh-toan?vnp_TxnRef=...&vnp_ResponseCode=00&vnp_SecureHash=...
    │
    │ Frontend xử lý URL ──> gọi API ──> Backend: GET /api/payments/vnpay/verify-return
```

- VNPay redirect **trình duyệt của khách** quay về URL của storefront sau khi nhập OTP thành công.
- Frontend page `src/pages/PaymentResult.tsx` đọc query params, gọi backend để verify.
- Backend handler: `verifyVNPayReturn()` ở [`backend/src/services/paymentService.ts:248-286`](../backend/src/services/paymentService.ts).
- **Mục đích**: hiển thị UI "Thanh toán thành công / thất bại / đang xử lý" cho khách.

### 2.2 Kênh B — IPN (Instant Payment Notification, server-to-server)

```
VNPay server (sandbox.vnpayment.vn)
    │
    │ ──HTTP GET trực tiếp──> https://<backend>/api/payments/vnpay/ipn?vnp_TxnRef=...&vnp_SecureHash=...
    │
    │ Backend nhận, verify, update DB
```

- **VNPay server** gọi thẳng tới backend của hệ thống, **không qua trình duyệt khách**.
- Backend handler: `handleVNPayIpn()` ở [`backend/src/services/paymentService.ts:84-243`](../backend/src/services/paymentService.ts).
- **Mục đích**: báo cho hệ thống biết kết quả giao dịch chính thức để cập nhật trạng thái Payment + Order.

→ **Một giao dịch = 2 callback = 2 log entry.** Đây là thiết kế cố hữu của VNPay và mọi cổng thanh toán lớn (Stripe, PayPal, MoMo, ZaloPay đều cùng pattern).

---

## 3. Tại Sao VNPay Tách Ra 2 Kênh? (Lý Do Bản Chất)

Vì **Return URL KHÔNG đáng tin để cập nhật database**, còn **IPN ĐÁNG TIN**.

### 3.1 Vấn đề khi chỉ dựa vào Return URL

| Tình huống | Hậu quả nếu chỉ tin Return URL |
|------------|------------------------------|
| Khách thanh toán xong, đóng tab trước khi browser redirect | Backend KHÔNG biết đơn đã PAID → đơn mãi PENDING |
| Khách mất Internet ngay sau khi nhập OTP | Browser không redirect được → backend mù |
| Khách dùng nút "Back" rồi mở lại Return URL | Backend nhận callback nhiều lần với cùng dữ liệu — nếu xử lý sai sẽ trừ kho 2 lần |
| Kẻ tấn công gửi URL giả `?vnp_ResponseCode=00&vnp_SecureHash=fake` | Nếu backend tin Return URL, đơn bị mark PAID trái phép |
| Pin máy hết, browser crash giữa chừng | Backend mù |

→ **Return URL phụ thuộc vào trình duyệt khách hàng, không reliable.**

### 3.2 Tại sao IPN giải quyết được?

| Đặc tính | IPN |
|----------|-----|
| Ai gọi? | **VNPay server**, không phải khách |
| Kênh truyền | Server-to-server (HTTP request từ VNPay → backend) |
| Khách đóng tab có sao không? | Không, IPN vẫn đến |
| Retry mechanism | Có — VNPay retry nhiều lần nếu backend không trả HTTP 200 OK |
| Có thể bị giả mạo? | Khó hơn — kẻ tấn công phải biết IP whitelist của VNPay + chữ ký HMAC-SHA512 |
| Nguồn dữ liệu | **Single source of truth** cho trạng thái payment |

---

## 4. Mapping Kênh → Action Enum Trong Code

### 4.1 Return URL → `DISPLAY_ONLY` ("Chỉ hiển thị")

File: [`backend/src/services/paymentService.ts:248-286`](../backend/src/services/paymentService.ts)

```ts
// READ-ONLY display helper for the frontend's /ket-qua-thanh-toan page.
// Verifies signature and returns the current payment state — NEVER mutates DB.
export const verifyVNPayReturn = async (query) => {
  // ... verify HMAC signature ...
  await logVNPay({
    payment, txnRef, query, signatureValid,
    action: signatureValid ? 'DISPLAY_ONLY' : 'INVALID_SIGNATURE',
    endpoint: 'RETURN',
  });
  return { /* payment status + order status — chỉ ĐỌC từ DB */ };
};
```

**Nguyên tắc**: Return URL endpoint **CHỈ ĐỌC DB**, không bao giờ ghi/update. Tên action `DISPLAY_ONLY` nói chính xác mục đích: chỉ phục vụ hiển thị UI cho khách.

### 4.2 IPN → `MARKED_PAID` ("Đã thanh toán")

File: [`backend/src/services/paymentService.ts:84-243`](../backend/src/services/paymentService.ts)

```ts
// Authoritative IPN handler. Always logs to VNPayLog (even on rejection) and
// always responds 200 OK with a JSON RspCode body — VNPay treats 200 as IPN
// receipt regardless of business outcome.
export const handleVNPayIpn = async (query) => {
  // 1. Verify HMAC signature (anything else is untrusted)
  // 2. Find Payment via vnp_TxnRef
  // 3. Amount sanity check (defend against tampering)
  // 4. Idempotency guard (DUPLICATE if already PAID)
  // 5. Update Payment.status = PAID + Order.status = CONFIRMED
  //    + create OrderStatusHistory + send confirmation email
  // 6. Log MARKED_PAID
  await logVNPay({
    payment, txnRef, query, signatureValid: true,
    action: 'MARKED_PAID', rspCode: '00', rspMessage: 'Confirm Success',
  });
  return { RspCode: '00', Message: 'Confirm Success' };
};
```

**Nguyên tắc**: IPN endpoint là nơi **DUY NHẤT** được phép cập nhật `Payment.status = PAID` và `Order.status = CONFIRMED`. Tên action `MARKED_PAID` nói rõ: payment đã được đánh dấu PAID trong DB.

### 4.3 Tổng quan 8 action enum

Xem [`backend/prisma/schema.prisma:574-583`](../backend/prisma/schema.prisma):

| Action | Endpoint thường gặp | Ý nghĩa |
|--------|---------------------|---------|
| `MARKED_PAID` | IPN | Payment → PAID, Order → CONFIRMED |
| `DISPLAY_ONLY` | RETURN | Chỉ render UI cho khách, không động DB |
| `DUPLICATE` | IPN | IPN replay cho payment đã PAID rồi (idempotent reject) |
| `AMOUNT_MISMATCH` | IPN | Signature OK nhưng số tiền sai so với DB → tiềm năng gian lận |
| `INVALID_SIGNATURE` | Cả hai | HMAC verification fail |
| `ORDER_NOT_FOUND` | IPN | Không có Payment với `vnp_TxnRef` này |
| `PAYMENT_FAILED` | IPN | VNPay trả response code khác `"00"` |
| `PAID_AFTER_CANCEL` | IPN | Khách thanh toán sau khi order đã CANCELLED — cần hoàn tiền |

---

## 5. Tại Sao Thứ Tự Bảng Là "Return URL Trên, IPN Dưới"?

Bảng `/quan-tri/nhat-ky-vnpay` sort theo `createdAt DESC` (mới nhất ở trên). Cùng giây "15:03:15" nhưng Return URL ở **trên** → Return URL được log **SAU** IPN.

### 5.1 Tại sao IPN đến trước Return URL?

IPN là **server-to-server** từ VNPay → backend trực tiếp, trong khi Return URL phải đi qua nhiều bước qua trình duyệt khách:

```
Tại giây 15:03:15.000  → VNPay gửi IPN trực tiếp tới backend
                        → Backend nhận, xử lý ~100ms
                        → Log MARKED_PAID

Tại giây 15:03:15.300  → VNPay redirect trình duyệt khách
                        → Trình duyệt load /ket-qua-thanh-toan (browser render lag)
                        → Frontend gọi /api/payments/vnpay/verify-return
                        → Backend xử lý
                        → Log DISPLAY_ONLY
```

→ IPN đến trước (~100ms), Return URL đến sau (chậm hơn vài trăm ms vì phải đi qua trình duyệt khách).

Bảng sort DESC nên dòng mới nhất (Return URL) lên đầu. UI hiển thị "15:03:15" cho cả 2 vì format chỉ đến giây, không hiển thị milliseconds — nhưng thực tế là 2 timestamp khác nhau ở mức millisecond.

### 5.2 Edge case: nếu IPN chậm hơn Return URL?

Có thể xảy ra nếu backend đang busy hoặc network từ VNPay → backend chậm. Frontend đã xử lý:

Xem [`src/pages/PaymentResult.tsx`](../src/pages/PaymentResult.tsx) — khi Return URL về mà `paymentStatus` vẫn `PENDING`, frontend **poll order status mỗi 2 giây, timeout 10 giây** — đợi IPN tới và update DB rồi mới hiển thị success.

---

## 6. Tại Sao KHÔNG Gộp Thành 1 Dòng IPN Cho Gọn?

Phản đối: "IPN đã update DB rồi, vậy log Return URL làm gì? Bỏ đi cho gọn?"

**Trả lời: 3 lý do giữ cả 2 log:**

### 6.1 Lý do 1 — Audit & Debug

Khi 1 đơn bị **stuck PENDING không rõ lý do**, có 2 dòng log giúp xác định ngay channel nào fail:

| Tình huống | Return URL log | IPN log | Chẩn đoán |
|------------|----------------|---------|-----------|
| Cả 2 đều có | ✓ `DISPLAY_ONLY` | ✓ `MARKED_PAID` | Bình thường |
| Chỉ Return URL | ✓ `DISPLAY_ONLY` | ✗ Thiếu | IPN URL chưa đăng ký với portal VNPay, hoặc ngrok tunnel die → đơn sẽ stuck |
| Chỉ IPN | ✗ Thiếu | ✓ `MARKED_PAID` | Khách đóng tab trước khi redirect — đơn vẫn PAID (IPN authoritative) |
| Không có gì | ✗ | ✗ | Cấu hình sai hoàn toàn, hoặc khách không hoàn tất bước OTP |

Nếu chỉ log IPN, không phân biệt được case 2 vs case 4 — debug rất khó.

### 6.2 Lý do 2 — Bằng chứng signature verification ở cả 2 kênh

Cả Return URL và IPN đều được verify HMAC-SHA512 độc lập. Log cả 2 chứng minh hệ thống chống tampering ở cả browser-side và server-side:

- Return URL với chữ ký fake → log `INVALID_SIGNATURE`, frontend hiển thị "Liên kết không hợp lệ"
- IPN với chữ ký fake → log `INVALID_SIGNATURE`, không update DB

Hội đồng có thể hỏi: "Em chứng minh đi, nếu hacker giả mạo Return URL?" → mở log Return URL với `signatureValid=false` ra cho xem.

### 6.3 Lý do 3 — Industry standard (best practice)

Mọi cổng thanh toán lớn đều dùng **dual-callback pattern**:

| Cổng thanh toán | Browser channel | Server channel |
|-----------------|-----------------|----------------|
| **VNPay** | Return URL | IPN URL |
| **Stripe** | Success URL (redirect) | Webhook |
| **PayPal** | Return URL | IPN |
| **MoMo** | Redirect URL | IPN URL |
| **ZaloPay** | Callback URL | Callback URL (server) |

Tất cả đều có quy tắc: **browser channel chỉ hiển thị, server channel mới update DB**. Đây là kiến trúc chuẩn ngành, không phải lựa chọn riêng của dự án này.

---

## 7. Tóm Tắt 1 Câu Để Trả Lời Hội Đồng

> "Một giao dịch VNPay thành công luôn tạo 2 log entry vì VNPay gửi kết quả qua 2 kênh độc lập: **Return URL** (qua trình duyệt khách, chỉ để hiển thị UI — không update DB) và **IPN** (server-to-server, là nguồn dữ liệu chính thức — duy nhất được phép update DB). Đây là kiến trúc chuẩn ngành (Stripe, PayPal, MoMo, ZaloPay đều như vậy) nhằm đảm bảo đơn vẫn được mark PAID đúng kể cả khi khách đóng tab trước khi redirect, đồng thời chống tampering và cung cấp audit trail debug khi có sự cố."

---

## 8. Phụ Lục — Câu Hỏi Nâng Cao Mà Hội Đồng Có Thể Hỏi

### Q1: "Tại sao không gộp logic IPN vào Return URL để đơn giản?"

A: Return URL gọi từ browser của khách → backend có thể bị gọi nhiều lần (refresh, back button), hoặc không bao giờ được gọi (khách đóng tab). IPN từ server VNPay → đảm bảo đúng 1 lần (có retry nếu fail) và không phụ thuộc khách. Gộp lại sẽ mất tính đảm bảo này.

### Q2: "Nếu IPN chậm, khách thấy gì?"

A: Frontend `PaymentResult.tsx` poll order status mỗi 2s, max 10s. Trong khoảng đó hiển thị "Đang xác nhận thanh toán...". Khi IPN đến và update DB xong, poll thấy `PAID` → hiển thị success.

### Q3: "Nếu khách thanh toán nhưng IPN không bao giờ đến thì sao?"

A: Có 2 cơ chế phòng thủ:

1. **Admin manual confirm**: `paymentService.manualPaymentUpdate()` cho phép admin đánh dấu PAID thủ công sau khi đối soát với portal VNPay.
2. **Reconciliation job** (chưa implement, có chỗ để extend trong tương lai): chạy định kỳ, lấy đơn PENDING quá 30 phút, gọi VNPay query API để check status.

### Q4: "Tại sao Return URL vẫn verify chữ ký dù không update DB?"

A: Để chống **phishing**: nếu kẻ tấn công gửi link giả `/ket-qua-thanh-toan?vnp_ResponseCode=00&vnp_SecureHash=fake` cho khách, frontend phải biết link đó không hợp lệ để hiển thị "Liên kết thanh toán không hợp lệ" thay vì lừa khách rằng đã trả tiền.

### Q5: "Bảng `VNPayLog.endpoint` có những giá trị nào?"

A: Enum `VNPayLogEndpoint` (xem [`backend/prisma/schema.prisma:569-572`](../backend/prisma/schema.prisma)) chỉ có 2 giá trị: `IPN` và `RETURN`. Phân biệt rõ rệt 2 kênh để filter và debug.

### Q6: "Em chứng minh idempotency đi?"

A: Xem [`backend/src/services/paymentService.ts:170-175`](../backend/src/services/paymentService.ts) — dùng Prisma `updateMany` với `where: { id, status: 'PENDING' }`. Nếu 2 IPN đến cùng lúc (race), chỉ 1 transaction thắng (count=1), transaction còn lại nhận count=0 → log `DUPLICATE` thay vì update lần 2. Đây là pattern lock-free atomic update.

```ts
const updated = await tx.payment.updateMany({
  where: { id: payment.id, status: 'PENDING' },  // race-safe guard
  data: { status: 'PAID', paidAt: new Date() },
});
if (updated.count === 0) return { won: false };  // ai đó đã update trước rồi
```

### Q7: "Sao không dùng database lock thay vì updateMany guard?"

A: `updateMany` với điều kiện `status: 'PENDING'` đã là atomic ở mức DB row — Postgres tự bảo đảm chỉ 1 transaction thấy `PENDING` và update được. Dùng explicit lock (`SELECT ... FOR UPDATE`) sẽ block lâu hơn, hiệu năng kém hơn cho cùng kết quả. Pattern này gọi là **optimistic concurrency control**.

### Q8: "Tại sao IPN luôn trả HTTP 200, kể cả khi reject (signature fail, amount mismatch)?"

A: VNPay quy định: HTTP 200 = "đã nhận được IPN, đừng retry". Backend trả 200 với JSON body chứa `RspCode` (`97` = invalid signature, `04` = amount mismatch, `02` = duplicate, `00` = success). Nếu trả HTTP 500/timeout, VNPay sẽ retry → spam log. Trả 200 + RspCode error là cách báo cho VNPay biết "tao nhận rồi, business reject, đừng gửi lại".

---

## 9. Files Tham Chiếu

- [`backend/src/services/paymentService.ts:84-243`](../backend/src/services/paymentService.ts) — `handleVNPayIpn` (IPN authoritative handler)
- [`backend/src/services/paymentService.ts:248-286`](../backend/src/services/paymentService.ts) — `verifyVNPayReturn` (Return URL read-only handler)
- [`backend/prisma/schema.prisma:547-583`](../backend/prisma/schema.prisma) — model `VNPayLog` + 2 enums
- [`src/pages/PaymentResult.tsx`](../src/pages/PaymentResult.tsx) — frontend handler Return URL + polling khi PENDING
- [`src/pages/admin/AdminVNPayLogs.tsx`](../src/pages/admin/AdminVNPayLogs.tsx) — trang admin viewer log VNPay
- [`VNPay-Integration-Workflow.md`](./VNPay-Integration-Workflow.md) §12 — phụ lục "Tại sao không phụ thuộc portal VNPay"

---

## 10. Verification — 3 Thí Nghiệm Để Tự Kiểm Chứng

### Thí nghiệm 1 — "Đóng tab trước redirect"

**Mục đích**: chứng minh IPN authoritative, không phụ thuộc Return URL.

1. Đặt 1 đơn → vào VNPay → nhập OTP
2. **Đóng tab ngay sau khi nhập OTP thành công** (đừng đợi redirect)
3. Mở `/quan-tri/nhat-ky-vnpay` → kỳ vọng chỉ có **1 dòng IPN với `MARKED_PAID`**, không có Return URL
4. Kiểm tra DB: `Order.status = CONFIRMED` ✓ — chứng minh IPN đủ để update không cần Return URL

### Thí nghiệm 2 — "Return URL giả mạo"

**Mục đích**: chứng minh signature verification ở Return URL.

1. Thanh toán bình thường, copy URL Return về (đã hợp lệ)
2. Sửa `vnp_SecureHash` thành chuỗi tào lao (`BADHASH123...`)
3. Paste URL đã sửa vào browser
4. Mở `/quan-tri/nhat-ky-vnpay` → kỳ vọng có dòng Return URL với action `INVALID_SIGNATURE`, cột "Chữ ký" hiển thị ✗
5. DB không bị thay đổi gì — `Payment.status` vẫn như trước

### Thí nghiệm 3 — "Quan sát thứ tự thời gian thực"

**Mục đích**: chứng minh IPN đến trước Return URL ở mức millisecond.

1. Mở backend console log
2. Thanh toán 1 đơn bình thường
3. Quan sát log backend:
   - `[VNPay IPN] received at HH:MM:SS.xxx` (đến trước)
   - `[VNPay Return] received at HH:MM:SS.yyy` (đến sau, yyy > xxx)
4. Trong DB: `SELECT id, endpoint, "createdAt" FROM vnpay_logs WHERE "vnpTxnRef" = '...' ORDER BY "createdAt"` — thứ tự sẽ là IPN trước, RETURN sau (ở mức millisecond).

---

## 11. Trạng Thái Tài Liệu

- [x] Bản thảo đầu tiên — viết ngày 2026-05-13
- [ ] **Đã được duyệt bởi user** ← cần điền dấu khi user duyệt
- [ ] Đã trình bày trong báo cáo DACN (nếu cần)
