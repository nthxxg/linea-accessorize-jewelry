# Products

> Quản lý sản phẩm trang sức — public listing + admin CRUD + upload ảnh

**Tổng số endpoint:** 13

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/products/autocomplete` | Public | Gợi ý sản phẩm khi gõ thanh tìm kiếm (public) |
| `GET` | `/products` | Public | Danh sách sản phẩm cho storefront (public) |
| `POST` | `/products` | Admin/Staff | Tạo sản phẩm mới (Admin/Staff) |
| `GET` | `/products/slug/{slug}` | Public | Chi tiết sản phẩm theo slug (public) |
| `GET` | `/products/by-id/{id}` | Public | Lấy sản phẩm theo ID (giỏ hàng / wishlist) |
| `GET` | `/products/related/{slug}` | Public | Sản phẩm liên quan (public) |
| `GET` | `/products/admin` | Admin/Staff | Danh sách sản phẩm cho admin panel (Admin/Staff) |
| `POST` | `/products/images/upload` | Admin/Staff | Upload 1 ảnh sản phẩm (Admin/Staff) |
| `DELETE` | `/products/images` | Admin/Staff | Xoá ảnh sản phẩm (Admin/Staff) |
| `PATCH` | `/products/bulk-status` | Admin Only | Cập nhật status hàng loạt (Admin Only) |
| `GET` | `/products/{id}` | Admin/Staff | Chi tiết sản phẩm theo ID (Admin/Staff) |
| `PUT` | `/products/{id}` | Admin/Staff | Cập nhật sản phẩm (Admin/Staff) |
| `DELETE` | `/products/{id}` | Admin Only | Xoá sản phẩm (Admin Only — soft delete) |

## Chi tiết từng endpoint

### `GET` `/products/autocomplete`

**Gợi ý sản phẩm khi gõ thanh tìm kiếm (public)**

- **Auth:** Public
- **Parameters:**
  - `q` (query, string, required) — 
- **Responses:**
  - `200` — Top 8 sản phẩm khớp

### `GET` `/products`

**Danh sách sản phẩm cho storefront (public)**

Trả về sản phẩm có status=ACTIVE và category active. Hỗ trợ filter, sort, paginate.

- **Auth:** Public
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `search` (query, string) — Tìm theo tên/SKU/slug
  - `sort` (query, string) — 
  - `order` (query, string) — 
  - `categoryId` (query, string) — 
  - `minPrice` (query, number) — 
  - `maxPrice` (query, number) — 
  - `status` (query, string) — 
  - `isFeatured` (query, string) — 
  - `material` (query, string) — 
  - `onSale` (query, string) — 
- **Responses:**
  - `200` — Trang sản phẩm + metadata phân trang

### `POST` `/products`

**Tạo sản phẩm mới (Admin/Staff)**

Multipart upload — body là form-data có field `images[]` cho ảnh và các text field khác.

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `multipart/form-data`
- **Responses:**
  - `201` — Tạo thành công
  - `400` — (ref: #/components/responses/BadRequest)

### `GET` `/products/slug/{slug}`

**Chi tiết sản phẩm theo slug (public)**

Endpoint chính cho trang product detail. Tự động 404 nếu category bị tắt.

- **Auth:** Public
- **Parameters:**
  - `SlugParam` (ref)
- **Responses:**
  - `200` — Chi tiết sản phẩm
  - `404` — (ref: #/components/responses/NotFound)

### `GET` `/products/by-id/{id}`

**Lấy sản phẩm theo ID (giỏ hàng / wishlist)**

Dùng cho cart/wishlist — KHÔNG filter category.isActive để giữ trải nghiệm khi admin tắt category.

- **Auth:** Public
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết sản phẩm

### `GET` `/products/related/{slug}`

**Sản phẩm liên quan (public)**

Trả về 4-8 sản phẩm cùng category, loại trừ chính SP đang xem.

- **Auth:** Public
- **Parameters:**
  - `SlugParam` (ref)
- **Responses:**
  - `200` — Danh sách sản phẩm liên quan

### `GET` `/products/admin`

**Danh sách sản phẩm cho admin panel (Admin/Staff)**

Khác với public: thấy cả DRAFT/INACTIVE, không filter category.isActive.

- **Auth:** Admin/Staff
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `search` (query, string) — Tìm theo tên/SKU/slug
  - `sort` (query, string) — 
  - `order` (query, string) — 
  - `categoryId` (query, string) — 
  - `minPrice` (query, number) — 
  - `maxPrice` (query, number) — 
  - `status` (query, string) — 
  - `isFeatured` (query, string) — 
  - `material` (query, string) — 
  - `onSale` (query, string) — 
- **Responses:**
  - `200` — Trang sản phẩm cho admin

### `POST` `/products/images/upload`

**Upload 1 ảnh sản phẩm (Admin/Staff)**

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `multipart/form-data`
- **Responses:**
  - `200` — URL ảnh đã upload lên Cloudinary

### `DELETE` `/products/images`

**Xoá ảnh sản phẩm (Admin/Staff)**

- **Auth:** Admin/Staff
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Xoá thành công

### `PATCH` `/products/bulk-status`

**Cập nhật status hàng loạt (Admin Only)**

- **Auth:** Admin Only
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã cập nhật N sản phẩm

### `GET` `/products/{id}`

**Chi tiết sản phẩm theo ID (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Chi tiết
  - `404` — (ref: #/components/responses/NotFound)

### `PUT` `/products/{id}`

**Cập nhật sản phẩm (Admin/Staff)**

- **Auth:** Admin/Staff
- **Parameters:**
  - `IdParam` (ref)
- **Request body:** required ✅
  - Content-Type: `multipart/form-data`
- **Responses:**
  - `200` — Cập nhật thành công

### `DELETE` `/products/{id}`

**Xoá sản phẩm (Admin Only — soft delete)**

Set status = DELETED. Không xoá cứng, vẫn giữ trong order history.

- **Auth:** Admin Only
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Xoá thành công

