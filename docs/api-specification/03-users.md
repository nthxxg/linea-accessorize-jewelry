# Users

> Quản lý profile user, địa chỉ giao hàng + admin user management

**Tổng số endpoint:** 14

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `PUT` | `/users/me` | Authenticated | Cập nhật profile của mình |
| `PUT` | `/users/me/password` | Authenticated | Đổi mật khẩu |
| `POST` | `/users/me/uploadAvatar` | Authenticated | Upload ảnh đại diện |
| `GET` | `/users/me/addresses` | Authenticated | Danh sách địa chỉ của mình |
| `POST` | `/users/me/addresses` | Authenticated | Thêm địa chỉ mới |
| `PUT` | `/users/me/addresses/{id}` | Authenticated | Cập nhật địa chỉ |
| `DELETE` | `/users/me/addresses/{id}` | Authenticated | Xoá địa chỉ |
| `PUT` | `/users/me/addresses/{id}/default` | Authenticated | Đặt làm địa chỉ mặc định |
| `GET` | `/users` | Admin/Staff | Danh sách user (Admin/Staff) |
| `POST` | `/users` | Admin Only | Tạo user mới (Admin Only) |
| `GET` | `/users/{id}` | Admin/Staff | Chi tiết user (Admin/Staff) |
| `PUT` | `/users/{id}` | Admin Only | Cập nhật user (Admin Only) |
| `DELETE` | `/users/{id}` | Admin Only | Vô hiệu hoá user (Admin Only) |
| `GET` | `/users/{id}/analytics` | Admin Only | Phân tích khách hàng (Admin Only) |

## Chi tiết từng endpoint

### `PUT` `/users/me`

**Cập nhật profile của mình**

- **Auth:** Authenticated
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `PUT` `/users/me/password`

**Đổi mật khẩu**

- **Auth:** Authenticated
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đổi mật khẩu thành công
  - `401` — Sai mật khẩu hiện tại

### `POST` `/users/me/uploadAvatar`

**Upload ảnh đại diện**

- **Auth:** Authenticated
- **Request body:** required ✅
  - Content-Type: `multipart/form-data`
- **Responses:**
  - `200` — URL avatar mới (Cloudinary)

### `GET` `/users/me/addresses`

**Danh sách địa chỉ của mình**

- **Auth:** Authenticated
- **Responses:**
  - `200` — Danh sách địa chỉ

### `POST` `/users/me/addresses`

**Thêm địa chỉ mới**

- **Auth:** Authenticated
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công

### `PUT` `/users/me/addresses/{id}`

**Cập nhật địa chỉ**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/users/me/addresses/{id}`

**Xoá địa chỉ**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công

### `PUT` `/users/me/addresses/{id}/default`

**Đặt làm địa chỉ mặc định**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Đã đặt mặc định

### `GET` `/users`

**Danh sách user (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `role` (query, string) — 
  - `isActive` (query, string) — 
  - `search` (query, string) — 
- **Responses:**
  - `200` — Trang user

### `POST` `/users`

**Tạo user mới (Admin Only)**

- **Auth:** Admin Only
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công

### `GET` `/users/{id}`

**Chi tiết user (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết user

### `PUT` `/users/{id}`

**Cập nhật user (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/users/{id}`

**Vô hiệu hoá user (Admin Only)**

Soft delete — set isActive = false. Không xoá cứng để giữ relation với orders.

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Đã vô hiệu hoá

### `GET` `/users/{id}/analytics`

**Phân tích khách hàng (Admin Only)**

Số đơn, tổng chi tiêu, đơn gần nhất, AOV (Average Order Value).

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Analytics data

