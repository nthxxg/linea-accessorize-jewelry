# Reports

> Báo cáo, thống kê, phân tích cho admin dashboard

**Tổng số endpoint:** 10

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/reports/dashboard` | Admin/Staff | KPI tổng quan dashboard |
| `GET` | `/reports/revenue` | Authenticated | Doanh thu theo tháng |
| `GET` | `/reports/revenue-comparison` | Authenticated | So sánh doanh thu kỳ này vs kỳ trước |
| `GET` | `/reports/revenue-by-category` | Authenticated | Doanh thu theo danh mục |
| `GET` | `/reports/orders-by-status` | Authenticated | Phân bổ đơn theo trạng thái |
| `GET` | `/reports/products-by-status` | Authenticated | Phân bổ sản phẩm theo trạng thái |
| `GET` | `/reports/products-by-category` | Authenticated | Phân bổ sản phẩm theo danh mục |
| `GET` | `/reports/top-selling` | Authenticated | Top sản phẩm bán chạy |
| `GET` | `/reports/customer-analytics` | Authenticated | Phân tích khách hàng (RFM, AOV, retention) |
| `GET` | `/reports/export` | Authenticated | Xuất báo cáo Excel |

## Chi tiết từng endpoint

### `GET` `/reports/dashboard`

**KPI tổng quan dashboard**

Tổng doanh thu, số đơn, số khách, top sản phẩm — dùng cho trang admin home.

- **Auth:** Admin/Staff
- **Parameters:**
  - `from` (query, string) — 
  - `to` (query, string) — 
- **Responses:**
  - `200` — KPI metrics

### `GET` `/reports/revenue`

**Doanh thu theo tháng**

- **Auth:** Authenticated
- **Parameters:**
  - `year` (query, integer) — 
- **Responses:**
  - `200` — Mảng 12 tháng + revenue

### `GET` `/reports/revenue-comparison`

**So sánh doanh thu kỳ này vs kỳ trước**

- **Auth:** Authenticated
- **Parameters:**
  - `from` (query, string) — 
  - `to` (query, string) — 
- **Responses:**
  - `200` — So sánh % tăng/giảm

### `GET` `/reports/revenue-by-category`

**Doanh thu theo danh mục**

- **Auth:** Authenticated
- **Parameters:**
  - `from` (query, string) — 
  - `to` (query, string) — 
- **Responses:**
  - `200` — Pie chart data

### `GET` `/reports/orders-by-status`

**Phân bổ đơn theo trạng thái**

- **Auth:** Authenticated
- **Parameters:**
  - `from` (query, string) — 
  - `to` (query, string) — 
- **Responses:**
  - `200` — Count theo PENDING/CONFIRMED/...

### `GET` `/reports/products-by-status`

**Phân bổ sản phẩm theo trạng thái**

- **Auth:** Authenticated
- **Responses:**
  - `200` — Count theo DRAFT/ACTIVE/INACTIVE

### `GET` `/reports/products-by-category`

**Phân bổ sản phẩm theo danh mục**

- **Auth:** Authenticated
- **Responses:**
  - `200` — Count product mỗi category

### `GET` `/reports/top-selling`

**Top sản phẩm bán chạy**

- **Auth:** Authenticated
- **Parameters:**
  - `from` (query, string) — 
  - `to` (query, string) — 
  - `limit` (query, integer) — 
- **Responses:**
  - `200` — Top N products

### `GET` `/reports/customer-analytics`

**Phân tích khách hàng (RFM, AOV, retention)**

- **Auth:** Authenticated
- **Parameters:**
  - `from` (query, string) — 
  - `to` (query, string) — 
- **Responses:**
  - `200` — Customer metrics

### `GET` `/reports/export`

**Xuất báo cáo Excel**

Trả về file .xlsx (exceljs). Hỗ trợ nhiều loại report qua query param `type`.

- **Auth:** Authenticated
- **Parameters:**
  - `type` (query, string, required) — 
  - `from` (query, string) — 
  - `to` (query, string) — 
- **Responses:**
  - `200` — File Excel

