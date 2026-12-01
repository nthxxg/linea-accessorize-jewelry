# Product Variants

> Biến thể sản phẩm (kết hợp Material × Size) — nested dưới /products/:productId/variants

**Tổng số endpoint:** 6

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/products/{productId}/variants` | Public | Danh sách variants của 1 sản phẩm (public) |
| `GET` | `/products/{productId}/variants/admin` | Admin/Staff | Danh sách variants cho admin (Admin/Staff) |
| `POST` | `/products/{productId}/variants/generate` | Admin/Staff | Tự động sinh variants từ Material × Size (Admin/Staff) |
| `PUT` | `/products/{productId}/variants/{variantId}` | Admin/Staff | Cập nhật 1 variant (Admin/Staff) |
| `DELETE` | `/products/{productId}/variants/{variantId}` | Admin Only | Xoá 1 variant (Admin Only) |
| `DELETE` | `/products/{productId}/variants/bulk` | Admin Only | Xoá hàng loạt variants (Admin Only) |

## Chi tiết từng endpoint

### `GET` `/products/{productId}/variants`

**Danh sách variants của 1 sản phẩm (public)**

- **Auth:** Public
- **Parameters:**
  - `productId` (path, string, required) — 
- **Responses:**
  - `200` — Danh sách variants

### `GET` `/products/{productId}/variants/admin`

**Danh sách variants cho admin (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `productId` (path, string, required) — 
- **Responses:**
  - `200` — Danh sách

### `POST` `/products/{productId}/variants/generate`

**Tự động sinh variants từ Material × Size (Admin/Staff)**

Lấy danh sách Material và Size đã đăng ký cho product, sinh tổ hợp Cartesian, tạo variants.

- **Auth:** Admin/Staff
- **Parameters:**
  - `productId` (path, string, required) — 
- **Responses:**
  - `201` — Đã sinh N variants

### `PUT` `/products/{productId}/variants/{variantId}`

**Cập nhật 1 variant (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `productId` (path, string, required) — 
  - `variantId` (path, string, required) — 
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/products/{productId}/variants/{variantId}`

**Xoá 1 variant (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `productId` (path, string, required) — 
  - `variantId` (path, string, required) — 
- **Responses:**
  - `200` — Xoá thành công

### `DELETE` `/products/{productId}/variants/bulk`

**Xoá hàng loạt variants (Admin Only)**

- **Auth:** Admin Only
- **Parameters:**
  - `productId` (path, string, required) — 
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã xoá N variants

