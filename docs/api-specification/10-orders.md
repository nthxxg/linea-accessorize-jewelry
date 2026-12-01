# Orders

> Đơn hàng — tạo, xem, huỷ, đổi trả. Hỗ trợ cả guest checkout và authenticated checkout

**Tổng số endpoint:** 9

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/orders` | Admin/Staff | Danh sách đơn hàng (Admin/Staff) |
| `POST` | `/orders` | Public | Tạo đơn hàng (Authenticated hoặc Guest) |
| `GET` | `/orders/me` | Authenticated | Đơn hàng của tôi |
| `GET` | `/orders/me/{id}` | Authenticated | Chi tiết đơn hàng của tôi |
| `PUT` | `/orders/me/{id}/cancel` | Authenticated | Khách tự huỷ đơn (chỉ khi PENDING) |
| `POST` | `/orders/me/{id}/return` | Authenticated | Khách yêu cầu đổi trả |
| `GET` | `/orders/{id}` | Admin/Staff | Chi tiết đơn hàng (Admin/Staff) |
| `PUT` | `/orders/{id}/status` | Admin/Staff | Cập nhật trạng thái đơn (Admin/Staff) |
| `PUT` | `/orders/{id}/cancel` | Admin Only | Admin huỷ đơn (Admin Only) |

## Chi tiết từng endpoint

### `GET` `/orders`

**Danh sách đơn hàng (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `status` (query, string) — 
  - `paymentStatus` (query, string) — 
  - `search` (query, string) — Tìm theo orderNumber/email/phone
- **Responses:**
  - `200` — Trang đơn hàng

### `POST` `/orders`

**Tạo đơn hàng (Authenticated hoặc Guest)**

Endpoint chính của flow checkout. Trừ tồn kho ngay khi tạo. Hỗ trợ guest qua optionalAuth.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Đơn hàng được tạo (status=PENDING)
  - `400` — Voucher không hợp lệ, hoặc SP không đủ tồn kho

### `GET` `/orders/me`

**Đơn hàng của tôi**

- **Auth:** Authenticated
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
- **Responses:**
  - `200` — Danh sách đơn

### `GET` `/orders/me/{id}`

**Chi tiết đơn hàng của tôi**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết
  - `404` — (ref: #/components/responses/NotFound)

### `PUT` `/orders/me/{id}/cancel`

**Khách tự huỷ đơn (chỉ khi PENDING)**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã huỷ, tồn kho được hoàn lại
  - `409` — Đơn không ở trạng thái cho phép huỷ

### `POST` `/orders/me/{id}/return`

**Khách yêu cầu đổi trả**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Đã tạo yêu cầu đổi trả

### `GET` `/orders/{id}`

**Chi tiết đơn hàng (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết đơn

### `PUT` `/orders/{id}/status`

**Cập nhật trạng thái đơn (Admin/Staff)**

Chuyển: PENDING → CONFIRMED → PROCESSING → COMPLETED. Cuối flow gửi email thông báo cho khách.

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `PUT` `/orders/{id}/cancel`

**Admin huỷ đơn (Admin Only)**

Admin huỷ với lý do — hoàn tồn kho, gửi email.

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã huỷ

