# Sizes

> Kích cỡ sản phẩm (vd: Size S/M/L, vòng cổ 40cm) — gắn theo từng product

**Tổng số endpoint:** 5

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/sizes` | Public | Danh sách kích cỡ (public) |
| `POST` | `/sizes` | Admin/Staff | Tạo kích cỡ (Admin/Staff) |
| `GET` | `/sizes/{id}` | Admin/Staff | Chi tiết kích cỡ (Admin/Staff) |
| `PUT` | `/sizes/{id}` | Admin/Staff | Cập nhật kích cỡ (Admin/Staff) |
| `DELETE` | `/sizes/{id}` | Admin/Staff | Xoá kích cỡ (Admin/Staff) |

## Chi tiết từng endpoint

### `GET` `/sizes`

**Danh sách kích cỡ (public)**

- **Auth:** Public
- **Parameters:**
  - `productId` (query, string) — 
- **Responses:**
  - `200` — Danh sách kích cỡ

### `POST` `/sizes`

**Tạo kích cỡ (Admin/Staff)**

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công

### `GET` `/sizes/{id}`

**Chi tiết kích cỡ (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết
  - `404` — (ref: #/components/responses/NotFound)

### `PUT` `/sizes/{id}`

**Cập nhật kích cỡ (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/sizes/{id}`

**Xoá kích cỡ (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công

