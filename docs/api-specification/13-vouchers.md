# Vouchers

> Mã giảm giá — public listing (isPublic=true), validate ở checkout, admin CRUD

**Tổng số endpoint:** 7

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/vouchers/public` | Public | Danh sách voucher public (public) |
| `POST` | `/vouchers/validate` | Public | Kiểm tra mã giảm giá ở checkout |
| `GET` | `/vouchers` | Admin Only | Danh sách voucher (Admin Only) |
| `POST` | `/vouchers` | Admin Only | Tạo voucher mới (Admin Only) |
| `GET` | `/vouchers/{id}` | Admin Only | Chi tiết voucher (Admin Only) |
| `PUT` | `/vouchers/{id}` | Admin Only | Cập nhật voucher (Admin Only) |
| `DELETE` | `/vouchers/{id}` | Admin Only | Xoá voucher (Admin Only) |

## Chi tiết từng endpoint

### `GET` `/vouchers/public`

**Danh sách voucher public (public)**

Chỉ trả về voucher isPublic=true và đang trong validFrom..validTo. Dùng cho trang "Khuyến mãi" trên storefront.

- **Auth:** Public
- **Responses:**
  - `200` — Danh sách voucher đang khuyến mãi

### `POST` `/vouchers/validate`

**Kiểm tra mã giảm giá ở checkout**

Nhập mã + subtotal → trả về số tiền giảm. Validate cả usageLimit + usageLimitPerUser nếu đã đăng nhập.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Voucher hợp lệ
  - `400` — Voucher không hợp lệ / hết hạn / không đủ minOrderValue

### `GET` `/vouchers`

**Danh sách voucher (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `isActive` (query, string) — 
- **Responses:**
  - `200` — Trang voucher

### `POST` `/vouchers`

**Tạo voucher mới (Admin Only)**

- **Auth:** Admin Only
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công

### `GET` `/vouchers/{id}`

**Chi tiết voucher (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết

### `PUT` `/vouchers/{id}`

**Cập nhật voucher (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/vouchers/{id}`

**Xoá voucher (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công

