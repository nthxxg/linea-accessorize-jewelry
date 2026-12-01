# Returns

> Yêu cầu đổi/trả hàng — flow approve/reject/refund, có upload bằng chứng

**Tổng số endpoint:** 8

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/returns/upload-signature` | Authenticated | Lấy chữ ký Cloudinary để upload trực tiếp |
| `POST` | `/returns/upload-evidence` | Authenticated | Upload bằng chứng qua proxy (fallback) |
| `GET` | `/returns` | Admin/Staff | Danh sách yêu cầu đổi trả (Admin/Staff) |
| `GET` | `/returns/{id}` | Admin/Staff | Chi tiết yêu cầu đổi trả (Admin/Staff) |
| `PUT` | `/returns/{id}/approve` | Admin/Staff | Duyệt yêu cầu đổi trả (Admin/Staff) |
| `PUT` | `/returns/{id}/reject` | Admin/Staff | Từ chối yêu cầu đổi trả (Admin/Staff) |
| `POST` | `/returns/{id}/refund` | Admin/Staff | Xử lý hoàn tiền (Admin/Staff) |
| `PUT` | `/returns/{id}/cancel` | Admin/Staff | Huỷ yêu cầu đổi trả (Admin/Staff) |

## Chi tiết từng endpoint

### `GET` `/returns/upload-signature`

**Lấy chữ ký Cloudinary để upload trực tiếp**

Customer upload ảnh/video bằng chứng trực tiếp lên Cloudinary, không qua server (tiết kiệm băng thông).

- **Auth:** Authenticated
- **Responses:**
  - `200` — Signature + apiKey + timestamp

### `POST` `/returns/upload-evidence`

**Upload bằng chứng qua proxy (fallback)**

Dùng khi direct upload thất bại (CORS, quota). Backend nhận file rồi forward lên Cloudinary.

- **Auth:** Authenticated
- **Request body:** required ✅
  - Content-Type: `multipart/form-data`
- **Responses:**
  - `200` — Mảng URLs đã upload

### `GET` `/returns`

**Danh sách yêu cầu đổi trả (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `status` (query, string) — 
- **Responses:**
  - `200` — Trang return requests

### `GET` `/returns/{id}`

**Chi tiết yêu cầu đổi trả (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết + lịch sử status

### `PUT` `/returns/{id}/approve`

**Duyệt yêu cầu đổi trả (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ❌
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã duyệt, chuyển sang APPROVED

### `PUT` `/returns/{id}/reject`

**Từ chối yêu cầu đổi trả (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã từ chối

### `POST` `/returns/{id}/refund`

**Xử lý hoàn tiền (Admin/Staff)**

Sau khi APPROVED và đã nhận lại hàng, admin click để chuyển sang REFUNDED.

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã refund, đơn gốc chuyển sang REFUND_PENDING

### `PUT` `/returns/{id}/cancel`

**Huỷ yêu cầu đổi trả (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Đã huỷ

