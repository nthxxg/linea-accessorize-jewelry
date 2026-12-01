# Categories

> Danh mục sản phẩm — phân cấp parent/child, có thể bật/tắt hiển thị

**Tổng số endpoint:** 6

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/categories` | Public | Danh sách danh mục (public) |
| `POST` | `/categories` | Admin/Staff | Tạo danh mục mới (Admin/Staff) |
| `GET` | `/categories/tree` | Public | Danh mục dạng cây phân cấp (public) |
| `GET` | `/categories/{id}` | Public | Chi tiết danh mục theo ID |
| `PUT` | `/categories/{id}` | Admin/Staff | Cập nhật danh mục (Admin/Staff) |
| `DELETE` | `/categories/{id}` | Admin Only | Xoá danh mục (Admin Only) |

## Chi tiết từng endpoint

### `GET` `/categories`

**Danh sách danh mục (public)**

Liệt kê các danh mục đang active cho storefront. Hỗ trợ flat list (mặc định).

- **Auth:** Public
- **Parameters:**
  - `isActive` (query, string) — 
  - `parentId` (query, string) — 
- **Responses:**
  - `200` — Danh sách danh mục

### `POST` `/categories`

**Tạo danh mục mới (Admin/Staff)**

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công
  - `400` — (ref: #/components/responses/BadRequest)
  - `401` — (ref: #/components/responses/Unauthorized)
  - `403` — (ref: #/components/responses/Forbidden)

### `GET` `/categories/tree`

**Danh mục dạng cây phân cấp (public)**

Trả về cây danh mục lồng nhau (parent → children) — phù hợp cho menu mega.

- **Auth:** Public
- **Responses:**
  - `200` — Cây danh mục

### `GET` `/categories/{id}`

**Chi tiết danh mục theo ID**

- **Auth:** Public
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết danh mục
  - `404` — (ref: #/components/responses/NotFound)

### `PUT` `/categories/{id}`

**Cập nhật danh mục (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công
  - `404` — (ref: #/components/responses/NotFound)

### `DELETE` `/categories/{id}`

**Xoá danh mục (Admin Only)**

Xoá mềm. Không xoá được nếu còn sản phẩm gắn với category.

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công
  - `409` — Còn sản phẩm gắn với category, không thể xoá

