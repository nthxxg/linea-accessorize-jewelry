# Hướng dẫn test API — Linea Jewelry

> Tài liệu này dành cho **giảng viên phản biện, frontend dev, QA tester** muốn kiểm tra REST API của hệ thống mà không cần đọc code. Hai cách chính: **Swagger UI** (mở browser) và **Bruno** (desktop app).

---

## 1. Cài đặt và khởi động backend

### 1.1 Yêu cầu môi trường

- Node.js ≥ 20
- PostgreSQL (đã cấu hình trong `backend/.env`)
- File `backend/.env` đầy đủ biến (xem `backend/.env.example`)

### 1.2 Lệnh khởi động

```bash
cd backend
npm install        # Lần đầu
npm run dev        # Khởi động server, port 3001
```

Kiểm tra server hoạt động bằng cách mở: <http://localhost:3001/api/health>
→ thấy `{ "status": "ok", "timestamp": "..." }` là OK.

---

## 2. Cách 1 — Test bằng Swagger UI (Khuyến nghị cho GVHD)

### 2.1 Mở Swagger UI

Mở trình duyệt và vào: **<http://localhost:3001/api-docs>**

Bạn sẽ thấy giao diện đầy đủ 160 endpoint chia thành 26 nhóm (Auth, Products, Orders, ...).

![Swagger UI sample](https://swagger.io/swagger/media/blog/wp-content/uploads/2018/04/Swagger-UI.png)

### 2.2 Xác thực (cho endpoint cần đăng nhập)

**Bước 1:** Lấy access token bằng endpoint công khai `POST /auth/signin`:

1. Trong Swagger UI, mở section **Auth** → click endpoint `POST /api/auth/signin`
2. Bấm nút **Try it out** (góc phải)
3. Điền body:
   ```json
   {
     "username": "mista",
     "password": "<mật khẩu thật của user mista>"
   }
   ```
4. Bấm **Execute**
5. Trong response, copy giá trị `data.accessToken`

**Bước 2:** Authorize toàn cục:

1. Bấm nút **Authorize** (góc phải trên cùng)
2. Trong ô `bearerAuth`, dán token vào (chỉ dán token, không cần "Bearer ")
3. Bấm **Authorize** → **Close**

Từ giờ tất cả request "Try it out" sẽ tự động kèm header `Authorization: Bearer <token>`.

### 2.3 Test 1 endpoint protected

Ví dụ test `GET /api/users/me`:
1. Tìm endpoint → bấm **Try it out** → bấm **Execute**
2. Thấy response 200 với data profile của user vừa đăng nhập là OK.

### 2.4 Tải file OpenAPI spec

URL trực tiếp: **<http://localhost:3001/api/openapi.json>** — tải về để import vào Postman, Insomnia, hoặc generate client code.

---

## 3. Cách 2 — Test bằng Bruno (Khuyến nghị cho QA)

### 3.1 Cài Bruno

Tải từ <https://www.usebruno.com/> (free, open-source). Phiên bản dùng cho dự án: ≥ 1.30.

### 3.2 Mở collection của dự án

Trong Bruno, chọn **File → Open Collection** → trỏ tới thư mục `bruno/` của repo.

Bạn sẽ thấy 24 folder module:
- `00-Health`, `01-Auth`, `02-Users-Profile`, ..., `23-Audit-Logs-Admin`

### 3.3 Chọn environment

Ở góc phải trên Bruno: chọn dropdown environment → **Local**.

Local environment đã được cấu hình trỏ tới `http://localhost:3001/api` + đã có sẵn các ID/code thật trong DB (sản phẩm, voucher, supplier, ...).

**Lưu ý:** Cập nhật ID/code thật khi DB thay đổi:
```bash
cd backend
npx tsx scripts/bruno-env-snapshot.ts
```
Script này query DB → ghi đè `bruno/environments/Local.bru` với data hiện tại.

### 3.4 Đặt password để chạy auth flow

Trong Bruno → menu **Environments → Local → Configure**:
- Tìm biến `testPassword` → thay `CHANGE_ME...` bằng password **thật** của user `testUsername`.

**Cách lấy password:** Nếu bạn quên, dùng endpoint `POST /auth/forgot-password` với email của user, rồi reset bằng `POST /auth/reset-password`. Hoặc tạo user mới qua `POST /auth/signup` và set tay vào `testUsername` + `testPassword`.

### 3.5 Chạy 1 request

1. Mở folder `01-Auth` → request `SignIn`
2. Bấm **Send** (Ctrl/Cmd + Enter)
3. Thấy response 200 với `accessToken` → OK
4. Tự động script post-response sẽ lưu token vào biến `customerToken` (hoặc `adminToken`/`staffToken` tuỳ user)

### 3.6 Chạy nguyên 1 module

Chuột phải vào folder bất kỳ → **Run** → chọn run all requests trong folder.

---

## 4. Ba kịch bản demo end-to-end

### Kịch bản 1 — Đăng ký → Đăng nhập → Lấy profile (UC01 + UC02)

**Mục đích:** Demo flow đăng ký + xác thực JWT cơ bản.

| Bước | Hành động | Endpoint | Expected |
|---|---|---|---|
| 1 | Đăng ký tài khoản mới | `POST /auth/signup` body `{ email, username, password, firstName, lastName }` | 201, đã gửi email verify |
| 2 | (Email verify) | Lấy token từ email → `POST /auth/verify-email` body `{ token }` | 200 |
| 3 | Đăng nhập | `POST /auth/signin` body `{ username, password }` | 200, nhận `accessToken` |
| 4 | Authorize trong Swagger/Bruno | (paste token) | — |
| 5 | Lấy profile | `GET /auth/me` | 200, trả về User object |

### Kịch bản 2 — Browse → Cart → Checkout → VNPay (UC03/UC05/UC06/UC07)

**Mục đích:** Demo flow mua hàng đầy đủ.

| Bước | Hành động | Endpoint | Expected |
|---|---|---|---|
| 1 | Xem danh mục | `GET /categories/tree` | 200, cây danh mục |
| 2 | Tìm sản phẩm | `GET /products?categoryId=<id>&limit=12` | 200, list 12 SP |
| 3 | Xem chi tiết SP | `GET /products/slug/<slug>` | 200, full SP |
| 4 | Đăng nhập customer | `POST /auth/signin` (set adminToken/customerToken) | 200 |
| 5 | Thêm vào giỏ | `POST /cart` body `{ productId, quantity: 1 }` | 201 |
| 6 | Xem giỏ | `GET /cart` | 200, có item vừa thêm |
| 7 | Áp mã KM | `POST /vouchers/validate` body `{ code: "WELCOME10", subtotal: <từ cart> }` | 200, discountAmount |
| 8 | Tạo đơn | `POST /orders` body `{ items, shippingAddress, paymentMethod: "VNPAY", voucherCode }` | 201, orderId |
| 9 | Tạo URL VNPay | `POST /payments/vnpay/create-url` body `{ orderId }` | 200, paymentUrl |
| 10 | (Demo) Mở URL VNPay sandbox, thanh toán thẻ test → VNPay tự gọi `/payments/vnpay/ipn` cập nhật trạng thái | — | paymentStatus=PAID |

### Kịch bản 3 — Admin: Login → Tạo voucher → Xem dashboard (UC02/UC21/UC22)

**Mục đích:** Demo quyền admin + báo cáo.

| Bước | Hành động | Endpoint | Expected |
|---|---|---|---|
| 1 | Đăng nhập admin | `POST /auth/signin` username `long` | 200 |
| 2 | Authorize | (paste token) | — |
| 3 | Tạo voucher | `POST /vouchers` body `{ code: "TEST2026", type: "PERCENTAGE", value: 15, validFrom, validTo, isPublic: true }` | 201 |
| 4 | Xem dashboard | `GET /reports/dashboard?from=2026-01-01&to=2026-05-18` | 200, KPI |
| 5 | Xem doanh thu | `GET /reports/revenue?year=2026` | 200, mảng 12 tháng |
| 6 | Export Excel | `GET /reports/export?type=revenue&from=...&to=...` | 200, file `.xlsx` |

---

## 5. Tra cứu trong tài liệu

| Bạn muốn... | Mở file |
|---|---|
| Tổng quan kiến trúc, auth model | [00-OVERVIEW.md](./00-OVERVIEW.md) |
| Bảng tổng 160 endpoint | [ENDPOINT-INDEX.md](./ENDPOINT-INDEX.md) |
| Chi tiết module cụ thể | `01-health.md` ... `26-blog.md` |
| Mapping UC → endpoint | [UC-ENDPOINT-MAPPING.md](./UC-ENDPOINT-MAPPING.md) |
| Mapping endpoint → UC | [ENDPOINT-TO-UC.md](./ENDPOINT-TO-UC.md) |
| Mã lỗi | [ERROR-CODES.md](./ERROR-CODES.md) |

---

## 6. Troubleshooting

### "Cannot find module" khi chạy `npm run dev`
Chạy lại `npm install` trong `backend/`. ESM yêu cầu Node ≥ 20.

### Swagger UI mở được nhưng 404 cho mọi endpoint
Backend chưa start. Mở terminal khác chạy `cd backend && npm run dev`.

### Swagger "Authorize" rồi mà vẫn 401
Token có thể đã hết hạn (15 phút). Đăng nhập lại lấy token mới.

### Bruno báo "var undefined"
Chưa chọn environment. Click dropdown góc phải → **Local**.

### Bruno báo 401 trên endpoint admin
Biến `adminToken` chưa có hoặc đã hết hạn. Chạy lại request `POST /auth/signin` ở folder `01-Auth` với credentials admin → token tự lưu vào env.

### Variable `productId` rỗng trong Bruno
DB chưa có sản phẩm phù hợp. Chạy lại:
```bash
cd backend && npx tsx scripts/bruno-env-snapshot.ts
```

### VNPay callback không update status
Đảm bảo `VNPAY_RETURN_URL` trong `backend/.env` trỏ tới host accessible từ internet (ngrok cho dev local). VNPay IPN không gọi được tới `localhost`.

---

## 7. Liên hệ

Nếu có lỗi không biết xử lý, liên hệ:
- **Tác giả:** Vũ Văn Vĩnh — `thongdatng201@gmail.com`
- **Source code:** Repo `linea-accessorize-jewelry` trên GitHub
