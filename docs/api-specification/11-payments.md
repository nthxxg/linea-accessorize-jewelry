# Payments

> Thanh toán VNPay (sandbox) + manual update + reconciliation. IPN/Return URL callback từ VNPay.

**Tổng số endpoint:** 7

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `POST` | `/payments/vnpay/create-url` | Public | Tạo URL thanh toán VNPay |
| `GET` | `/payments/vnpay/ipn` | Public | IPN từ VNPay (server-to-server callback) |
| `GET` | `/payments/vnpay/verify-return` | Public | Verify return URL từ VNPay (browser callback) |
| `GET` | `/payments/vnpay/callback` | Public | Callback URL (alias của IPN) |
| `PUT` | `/payments/{orderId}/manual` | Admin/Staff | Manual update payment (Admin/Staff) |
| `GET` | `/payments/reconcile` | Admin Only | Đối soát thanh toán (Admin Only) |
| `PUT` | `/payments/{orderId}/confirm-refund` | Admin Only | Xác nhận hoàn tiền (Admin Only) |

## Chi tiết từng endpoint

### `POST` `/payments/vnpay/create-url`

**Tạo URL thanh toán VNPay**

Khách bấm "Thanh toán VNPay" ở checkout → frontend gọi endpoint này → nhận URL redirect.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — URL VNPay sandbox để frontend redirect

### `GET` `/payments/vnpay/ipn`

**IPN từ VNPay (server-to-server callback)**

VNPay gọi endpoint này khi thanh toán xong (kể cả khi khách đóng tab). Đây là **nguồn sự thật** để cập nhật paymentStatus.

- **Auth:** Public
- **Parameters:**
  - `vnp_TxnRef` (query, string) — 
  - `vnp_Amount` (query, string) — 
  - `vnp_ResponseCode` (query, string) — 
  - `vnp_SecureHash` (query, string) — 
- **Responses:**
  - `200` — Trả về { RspCode: "00" } nếu xử lý OK

### `GET` `/payments/vnpay/verify-return`

**Verify return URL từ VNPay (browser callback)**

Khi VNPay redirect user về frontend, frontend gọi endpoint này để xác minh signature và status.

- **Auth:** Public
- **Parameters:**
  - `vnp_TxnRef` (query, string) — 
  - `vnp_ResponseCode` (query, string) — 
  - `vnp_SecureHash` (query, string) — 
- **Responses:**
  - `200` — Trạng thái thanh toán

### `GET` `/payments/vnpay/callback`

**Callback URL (alias của IPN)**

- **Auth:** Public
- **Responses:**
  - `200` — OK

### `PUT` `/payments/{orderId}/manual`

**Manual update payment (Admin/Staff)**

Dùng cho COD — admin xác nhận đã nhận tiền khi giao hàng.

- **Auth:** Admin/Staff
- **Parameters:**
  - `orderId` (path, string, required) — 
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã cập nhật

### `GET` `/payments/reconcile`

**Đối soát thanh toán (Admin Only)**

So sánh order trong DB với log VNPay để phát hiện discrepancy.

- **Auth:** Admin Only
- **Parameters:**
  - `from` (query, string) — 
  - `to` (query, string) — 
- **Responses:**
  - `200` — Báo cáo đối soát

### `PUT` `/payments/{orderId}/confirm-refund`

**Xác nhận hoàn tiền (Admin Only)**

Đặt paymentStatus=REFUNDED + ghi log VNPay refund. Dùng sau khi đã hoàn tiền thực tế qua VNPay portal.

- **Auth:** Admin Only
- **Parameters:**
  - `orderId` (path, string, required) — 
- **Responses:**
  - `200` — Đã xác nhận

