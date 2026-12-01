# Notifications

> Thông báo trong app cho user (status đơn, voucher mới, ...)

**Tổng số endpoint:** 4

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/notifications` | Authenticated | Danh sách thông báo của tôi |
| `PUT` | `/notifications/{id}/read` | Authenticated | Đánh dấu đã đọc 1 thông báo |
| `PUT` | `/notifications/read-all` | Authenticated | Đánh dấu đã đọc tất cả |
| `DELETE` | `/notifications/{id}` | Authenticated | Xoá 1 thông báo |

## Chi tiết từng endpoint

### `GET` `/notifications`

**Danh sách thông báo của tôi**

- **Auth:** Authenticated
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `isRead` (query, string) — 
- **Responses:**
  - `200` — Danh sách + unreadCount

### `PUT` `/notifications/{id}/read`

**Đánh dấu đã đọc 1 thông báo**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — OK

### `PUT` `/notifications/read-all`

**Đánh dấu đã đọc tất cả**

- **Auth:** Authenticated
- **Responses:**
  - `200` — OK

### `DELETE` `/notifications/{id}`

**Xoá 1 thông báo**

- **Auth:** Authenticated
- **Parameters:**
  - `IdParam` (ref)
- **Responses:**
  - `200` — Đã xoá

