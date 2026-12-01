# Materials

> Chất liệu sản phẩm (vd: Bạc 925, Vàng 14k) — gắn theo từng product

**Tổng số endpoint:** 6

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/materials/distinct` | Public | Danh sách chất liệu unique (public) |
| `GET` | `/materials` | Public | Danh sách chất liệu (public) |
| `POST` | `/materials` | Admin/Staff | Tạo chất liệu (Admin/Staff) |
| `GET` | `/materials/{id}` | Authenticated | Chi tiết chất liệu |
| `PUT` | `/materials/{id}` | Admin/Staff | Cập nhật chất liệu (Admin/Staff) |
| `DELETE` | `/materials/{id}` | Admin/Staff | Xoá chất liệu (Admin/Staff) |

## Chi tiết từng endpoint

### `GET` `/materials/distinct`

**Danh sách chất liệu unique (public)**

Trả về list các chất liệu khác nhau đang được dùng — phù hợp cho filter UI.

- **Auth:** Public
- **Responses:**
  - `200` — List materials unique

### `GET` `/materials`

**Danh sách chất liệu (public)**

- **Auth:** Public
- **Parameters:**
  - `productId` (query, string) — 
- **Responses:**
  - `200` — Danh sách

### `POST` `/materials`

**Tạo chất liệu (Admin/Staff)**

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công

### `GET` `/materials/{id}`

**Chi tiết chất liệu**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết
  - `404` — (ref: #/components/responses/NotFound)

### `PUT` `/materials/{id}`

**Cập nhật chất liệu (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/materials/{id}`

**Xoá chất liệu (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công

