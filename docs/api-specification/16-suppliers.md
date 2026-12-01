# Suppliers

> Nhà cung cấp — dùng cho module GRN (nhập hàng)

**Tổng số endpoint:** 5

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/suppliers` | Admin/Staff | Danh sách nhà cung cấp (Admin/Staff) |
| `POST` | `/suppliers` | Admin/Staff | Tạo nhà cung cấp (Admin/Staff) |
| `GET` | `/suppliers/{id}` | Authenticated | Chi tiết nhà cung cấp |
| `PUT` | `/suppliers/{id}` | Admin/Staff | Cập nhật nhà cung cấp (Admin/Staff) |
| `DELETE` | `/suppliers/{id}` | Admin Only | Xoá nhà cung cấp (Admin Only) |

## Chi tiết từng endpoint

### `GET` `/suppliers`

**Danh sách nhà cung cấp (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `search` (query, string) — 
- **Responses:**
  - `200` — Trang supplier

### `POST` `/suppliers`

**Tạo nhà cung cấp (Admin/Staff)**

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công

### `GET` `/suppliers/{id}`

**Chi tiết nhà cung cấp**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết

### `PUT` `/suppliers/{id}`

**Cập nhật nhà cung cấp (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/suppliers/{id}`

**Xoá nhà cung cấp (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công

