# Tổng quan API — Linea Jewelry

> **Phiên bản:** 1.0.0 · **Cập nhật:** 2026-05-18 · **Tác giả:** Vũ Văn Vĩnh (DACN 2026)

Tài liệu này là **đặc tả API chính thức** cho hệ thống thương mại điện tử trang sức Linea Jewelry. Nó là *contract* giữa frontend và backend — frontend dev/QA đọc tài liệu này biết phải gọi endpoint nào, gửi body gì, nhận response shape thế nào.

---

## 1. Kiến trúc tổng thể

```
┌────────────────────────┐
│  Frontend (Vite/React) │
│  http://localhost:8080 │
└──────────┬─────────────┘
           │  Axios + JWT interceptor (apiClient.ts)
           ▼
┌────────────────────────────────────────┐
│  Backend (Express + Prisma)            │
│  http://localhost:3001                 │
│                                        │
│  ┌─────────────────────────────────┐   │
│  │ /api/* (REST endpoints — 160)   │   │
│  ├─────────────────────────────────┤   │
│  │ /api-docs (Swagger UI)          │   │
│  │ /api/openapi.json (Spec JSON)   │   │
│  └─────────────────────────────────┘   │
└──────────┬─────────────────────────────┘
           │  Prisma ORM
           ▼
┌────────────────────────┐         ┌──────────────────────┐
│  PostgreSQL (Neon)     │         │  External Services   │
│  - 25+ tables          │         │  - VNPay (sandbox)   │
│  - Migrations          │         │  - Cloudinary (img)  │
└────────────────────────┘         │  - Gmail SMTP        │
                                   └──────────────────────┘
```

---

## 2. Base URL & môi trường

| Môi trường | Base URL | Mô tả |
|---|---|---|
| **Local** | `http://localhost:3001/api` | Dev — chạy bằng `npm run dev` |
| **Production** | (Chưa deploy) | TBD |

Tất cả endpoint đều prefix `/api/` (ví dụ: `POST /api/auth/signin`).

---

## 3. Mô hình xác thực (Authentication)

### 3.1. Cơ chế JWT

Hệ thống dùng **JWT (JSON Web Token)** với 2 loại token:

| Token | Thời hạn | Lưu ở đâu | Mục đích |
|---|---|---|---|
| **Access Token** | 15 phút | Body response → frontend lưu memory/Zustand | Authorization header cho mọi request |
| **Refresh Token** | 7 ngày | HTTP-only Cookie (httpOnly, secure, sameSite) | Cấp lại access token khi hết hạn |

**Vì sao tách 2 token?**
- Access token sống ngắn → giảm rủi ro nếu bị lộ.
- Refresh token nằm trong cookie httpOnly → JavaScript không đọc được (chống XSS).
- Frontend không cần "login lại" mỗi 15 phút — interceptor tự gọi `/auth/refresh-token` khi access token sắp hết.

### 3.2. Cách dùng access token

Gửi kèm header trong mọi request:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

Trong Swagger UI: bấm nút **Authorize** (góc phải trên), dán token vào ô `bearerAuth`.

### 3.3. Phân quyền (Role-based Access Control)

| Role | Mô tả | Endpoint truy cập được |
|---|---|---|
| **CUSTOMER** | Khách hàng | Public + endpoint của mình (cart, orders/me, wishlist, ...) |
| **STAFF** | Nhân viên | Tất cả CUSTOMER + quản lý sản phẩm, đơn hàng, inventory, GRN |
| **ADMIN** | Quản trị | Tất cả STAFF + voucher, banner, user management, settings, audit logs |

Khi truy cập endpoint không đủ quyền → `403 Forbidden`.

---

## 4. Format Response chuẩn

### 4.1. Response thành công

```json
{
  "success": true,
  "message": "Thao tác thành công",
  "data": { ... }
}
```

- `success`: luôn `true` khi HTTP status 2xx
- `message`: thông điệp cho người dùng (tiếng Việt)
- `data`: payload chính (có thể là object, array, hoặc null)

### 4.2. Response lỗi

```json
{
  "success": false,
  "message": "Mô tả lỗi cho người dùng",
  "code": "ERROR_CODE_OPTIONAL",
  "meta": { ... }
}
```

- `code` (optional): mã lỗi structured để frontend xử lý đặc biệt (vd `EMAIL_NOT_VERIFIED` redirect tới trang verify)
- `meta` (optional): thông tin bổ sung (vd field name bị sai)

Xem chi tiết tất cả mã lỗi trong [ERROR-CODES.md](./ERROR-CODES.md).

### 4.3. Response phân trang

```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 142,
      "totalPages": 15
    }
  }
}
```

---

## 5. Quy ước đặt tên

| Loại | Quy ước | Ví dụ |
|---|---|---|
| URL path | kebab-case, danh từ số nhiều | `/api/audit-logs`, `/api/email-templates` |
| Query/Body field | camelCase | `categoryId`, `discountPrice`, `isFeatured` |
| Resource ID | CUID (Prisma default) | `cls9a1234abcd5678efgh` |
| Timestamp | ISO 8601 UTC | `2026-05-18T10:30:00.000Z` |
| Tiền tệ | Number (VND, không decimal) | `1290000` (= 1.290.000đ) |

---

## 6. HTTP Methods sử dụng

| Method | Mục đích | Ví dụ |
|---|---|---|
| `GET` | Lấy dữ liệu | `GET /api/products` |
| `POST` | Tạo bản ghi mới | `POST /api/orders` |
| `PUT` | Cập nhật toàn bộ bản ghi | `PUT /api/products/:id` |
| `PATCH` | Cập nhật một phần | `PATCH /api/products/bulk-status` |
| `DELETE` | Xoá (soft delete với hầu hết entity) | `DELETE /api/products/:id` |

---

## 7. Rate Limiting

Để chống spam và brute-force:

| Endpoint | Giới hạn |
|---|---|
| `POST /auth/signin` | 5 request / phút / IP |
| `POST /auth/forgot-password` | 3 request / giờ / IP |
| `POST /auth/resend-verification*` | 3 request / giờ / IP |
| Còn lại | Không giới hạn (sẽ thêm khi production) |

Khi vượt → HTTP 429 với `Retry-After` header.

---

## 8. Bảo mật

- **HTTPS** (production): bắt buộc khi deploy
- **CORS**: chỉ cho origin được whitelist trong `backend/src/config/cors.ts`
- **Helmet**: tự động set 11 HTTP security headers
- **bcrypt**: hash password với cost factor 10
- **Audit Log**: mọi POST/PUT/PATCH/DELETE đều được log (userId, action, resource, IP, timestamp)
- **VNPay**: signature HMAC-SHA512 verify ở mỗi callback

---

## 9. Cách dùng tài liệu này

| Bạn là... | Đọc từ đâu? |
|---|---|
| **Frontend dev** | [ENDPOINT-INDEX.md](./ENDPOINT-INDEX.md) → tìm module cần → mở file module chi tiết |
| **QA / Tester** | [HOW-TO-TEST-API.md](./HOW-TO-TEST-API.md) → Bruno collection trong `/bruno` |
| **Giảng viên phản biện** | File này → [HOW-TO-TEST-API.md](./HOW-TO-TEST-API.md) → Swagger UI |
| **Người mới join team** | File này → [ENDPOINT-INDEX.md](./ENDPOINT-INDEX.md) → đọc 01-auth.md trước |

---

## 10. Mục lục các module

| # | Module | Endpoint | Mô tả |
|---|---|---|---|
| 01 | [Health](./01-health.md) | 1 | Kiểm tra server |
| 02 | [Auth](./02-auth.md) | 10 | Đăng ký, đăng nhập, quên mật khẩu |
| 03 | [Users](./03-users.md) | 14 | Profile + địa chỉ + admin user management |
| 04 | [Categories](./04-categories.md) | 6 | Danh mục sản phẩm |
| 05 | [Products](./05-products.md) | 13 | Sản phẩm trang sức |
| 06 | [Product Variants](./06-product-variants.md) | 6 | Biến thể sản phẩm |
| 07 | [Materials](./07-materials.md) | 6 | Chất liệu (bạc, vàng,...) |
| 08 | [Sizes](./08-sizes.md) | 5 | Kích cỡ |
| 09 | [Cart](./09-cart.md) | 5 | Giỏ hàng |
| 10 | [Wishlist](./10-wishlist.md) | 3 | Yêu thích |
| 11 | [Orders](./11-orders.md) | 9 | Đơn hàng |
| 12 | [Reviews](./12-reviews.md) | 7 | Đánh giá sản phẩm |
| 13 | [Payments](./13-payments.md) | 7 | Thanh toán VNPay |
| 14 | [Notifications](./14-notifications.md) | 4 | Thông báo trong app |
| 15 | [Vouchers](./15-vouchers.md) | 7 | Mã giảm giá |
| 16 | [Reports](./16-reports.md) | 10 | Báo cáo, thống kê |
| 17 | [Inventory](./17-inventory.md) | 5 | Quản lý tồn kho |
| 18 | [Banners](./18-banners.md) | 5 | Banner trang chủ |
| 19 | [Settings](./19-settings.md) | 4 | System settings |
| 20 | [Suppliers](./20-suppliers.md) | 5 | Nhà cung cấp |
| 21 | [Audit Logs](./21-audit-logs.md) | 1 | Nhật ký hoạt động |
| 22 | [VNPay Logs](./22-vnpay-logs.md) | 1 | Log VNPay |
| 23 | [Email Templates](./23-email-templates.md) | 3 | Template email |
| 24 | [Returns](./24-returns.md) | 8 | Đổi/trả hàng |
| 25 | [GRN](./25-grn.md) | 8 | Phiếu nhập kho |
| 26 | [Blog](./26-blog.md) | 7 | Tin tức/bài viết |
| | **Tổng** | **160** | |

---

## 11. Đối chiếu với Use Case

Mỗi endpoint đều thuộc về một hoặc nhiều Use Case (UC) trong báo cáo DACN. Xem bảng mapping đầy đủ:

- **[UC-ENDPOINT-MAPPING.md](./UC-ENDPOINT-MAPPING.md)** — Tra từ UC ngược về endpoint
- **[ENDPOINT-TO-UC.md](./ENDPOINT-TO-UC.md)** — Tra từ endpoint ngược về UC

---

## 12. Phụ lục — Các file tham chiếu trong codebase

| Mục đích | File |
|---|---|
| Định nghĩa Zod validation schemas | `backend/src/validations/*.ts` |
| Mount routes & middleware | `backend/src/app.ts` |
| Build OpenAPI spec | `backend/src/docs/openapi.ts` |
| Tài liệu module cụ thể | `backend/src/docs/modules/*.ts` |
| Database schema | `backend/prisma/schema.prisma` |
| Error handler trung tâm | `backend/src/middlewares/errorHandler.ts` |
| Frontend API client | `src/services/apiClient.ts` |
