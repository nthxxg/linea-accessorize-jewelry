# Inventory

> Quản lý tồn kho — stats, transactions (nhập/xuất/điều chỉnh), cảnh báo low-stock

**Tổng số endpoint:** 5

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/inventory/stats` | Authenticated | Thống kê tồn kho tổng quan |
| `GET` | `/inventory` | Authenticated | Danh sách tồn kho sản phẩm |
| `POST` | `/inventory` | Authenticated | Tạo giao dịch tồn kho (nhập/xuất/điều chỉnh) |
| `GET` | `/inventory/transactions` | Authenticated | Lịch sử giao dịch tồn kho |
| `GET` | `/inventory/low-stock` | Authenticated | Sản phẩm sắp hết hàng |

## Chi tiết từng endpoint

### `GET` `/inventory/stats`

**Thống kê tồn kho tổng quan**

- **Auth:** Authenticated
- **Responses:**
  - `200` — Tổng SP, tổng tồn kho, SP hết hàng, SP low-stock

### `GET` `/inventory`

**Danh sách tồn kho sản phẩm**

- **Auth:** Authenticated
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `search` (query, string) — 
  - `lowStockOnly` (query, string) — 
- **Responses:**
  - `200` — Trang inventory

### `POST` `/inventory`

**Tạo giao dịch tồn kho (nhập/xuất/điều chỉnh)**

- **Auth:** Authenticated
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo thành công, stockQuantity của SP được cập nhật

### `GET` `/inventory/transactions`

**Lịch sử giao dịch tồn kho**

- **Auth:** Authenticated
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `productId` (query, string) — 
  - `type` (query, string) — 
- **Responses:**
  - `200` — Danh sách giao dịch

### `GET` `/inventory/low-stock`

**Sản phẩm sắp hết hàng**

Trả về SP có stockQuantity ≤ minStockLevel. Dùng cho cảnh báo dashboard.

- **Auth:** Authenticated
- **Responses:**
  - `200` — Danh sách SP low-stock

