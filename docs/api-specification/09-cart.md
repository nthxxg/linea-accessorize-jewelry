# Cart

> Giỏ hàng của user — chỉ user đã đăng nhập (guest dùng localStorage ở frontend)

**Tổng số endpoint:** 5

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/cart` | Authenticated | Lấy giỏ hàng hiện tại |
| `POST` | `/cart` | Authenticated | Thêm sản phẩm vào giỏ |
| `DELETE` | `/cart` | Authenticated | Xoá toàn bộ giỏ hàng |
| `PUT` | `/cart/{productId}` | Authenticated | Cập nhật quantity của 1 SP trong giỏ |
| `DELETE` | `/cart/{productId}` | Authenticated | Xoá 1 SP khỏi giỏ |

## Chi tiết từng endpoint

### `GET` `/cart`

**Lấy giỏ hàng hiện tại**

- **Auth:** Authenticated
- **Responses:**
  - `200` — Giỏ hàng + tổng tiền

### `POST` `/cart`

**Thêm sản phẩm vào giỏ**

- **Auth:** Authenticated
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Đã thêm. Nếu SP đã có trong giỏ, quantity sẽ được cộng dồn.
  - `400` — (ref: #/components/responses/BadRequest)
  - `404` — Sản phẩm không tồn tại hoặc đã hết hàng

### `DELETE` `/cart`

**Xoá toàn bộ giỏ hàng**

- **Auth:** Authenticated
- **Responses:**
  - `200` — Đã xoá hết

### `PUT` `/cart/{productId}`

**Cập nhật quantity của 1 SP trong giỏ**

- **Auth:** Authenticated
- **Parameters:**
  - `productId` (path, string, required) — 
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công (quantity=0 sẽ xoá item)

### `DELETE` `/cart/{productId}`

**Xoá 1 SP khỏi giỏ**

- **Auth:** Authenticated
- **Parameters:**
  - `productId` (path, string, required) — 
- **Responses:**
  - `200` — Đã xoá

