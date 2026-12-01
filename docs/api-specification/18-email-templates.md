# Email Templates

> Quản lý template email — chỉnh subject + HTML body (variable Handlebars-like)

**Tổng số endpoint:** 3

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/email-templates` | Authenticated | Danh sách email template |
| `GET` | `/email-templates/{slug}` | Authenticated | Chi tiết template theo slug |
| `PUT` | `/email-templates/{slug}` | Authenticated | Cập nhật template |

## Chi tiết từng endpoint

### `GET` `/email-templates`

**Danh sách email template**

- **Auth:** Authenticated
- **Responses:**
  - `200` — Danh sách template

### `GET` `/email-templates/{slug}`

**Chi tiết template theo slug**

- **Auth:** Authenticated
- **Parameters:**
  - `slug` (path, string, required) — 
- **Responses:**
  - `200` — Template detail

### `PUT` `/email-templates/{slug}`

**Cập nhật template**

- **Auth:** Authenticated
- **Parameters:**
  - `slug` (path, string, required) — 
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Cập nhật thành công

