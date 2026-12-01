# GRN

> Goods Receipt Note — Phiếu nhập kho từ nhà cung cấp. Confirm sẽ cộng tồn kho.

**Tổng số endpoint:** 8

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/grn` | Admin/Staff | Danh sách phiếu nhập (Admin/Staff) |
| `POST` | `/grn` | Admin/Staff | Tạo phiếu nhập (Admin/Staff) |
| `GET` | `/grn/{id}` | Authenticated | Chi tiết phiếu nhập |
| `PUT` | `/grn/{id}` | Authenticated | Cập nhật phiếu nhập (DRAFT only) |
| `DELETE` | `/grn/{id}` | Admin Only | Xoá phiếu nhập (Admin Only) |
| `PUT` | `/grn/{id}/confirm` | Admin Only | Xác nhận phiếu nhập (Admin Only) |
| `PUT` | `/grn/{id}/reject` | Admin Only | Từ chối phiếu nhập (Admin Only) |
| `POST` | `/grn/bulk-import` | Admin Only | Import nhiều phiếu nhập từ Excel (Admin Only) |

## Chi tiết từng endpoint

### `GET` `/grn`

**Danh sách phiếu nhập (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `status` (query, string) — 
  - `supplierId` (query, string) — 
- **Responses:**
  - `200` — Trang GRN

### `POST` `/grn`

**Tạo phiếu nhập (Admin/Staff)**

Tạo ở trạng thái DRAFT. Tồn kho chưa được cộng cho tới khi confirm.

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công (DRAFT)

### `GET` `/grn/{id}`

**Chi tiết phiếu nhập**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết + items

### `PUT` `/grn/{id}`

**Cập nhật phiếu nhập (DRAFT only)**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công
  - `409` — Phiếu đã CONFIRMED, không thể sửa

### `DELETE` `/grn/{id}`

**Xoá phiếu nhập (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công

### `PUT` `/grn/{id}/confirm`

**Xác nhận phiếu nhập (Admin Only)**

Chuyển từ DRAFT → CONFIRMED. **Tồn kho được cộng** + sinh inventory transaction STOCK_IN.

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Đã confirm

### `PUT` `/grn/{id}/reject`

**Từ chối phiếu nhập (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã từ chối

### `POST` `/grn/bulk-import`

**Import nhiều phiếu nhập từ Excel (Admin Only)**

Auto-confirm sau khi parse. Chỉ Admin được phép vì bypass quy tắc duyệt.

- **Auth:** Admin Only
- **Request body:** required ✅
  - Content-Type: `multipart/form-data`
- **Responses:**
  - `201` — Đã import + confirm N phiếu

