# Auth

> Đăng ký, đăng nhập, refresh token, quên/đặt lại mật khẩu, xác thực email

**Tổng số endpoint:** 10

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `POST` | `/auth/signup` | Public | Đăng ký tài khoản mới |
| `POST` | `/auth/signin` | Public | Đăng nhập |
| `POST` | `/auth/logout` | Public | Đăng xuất |
| `POST` | `/auth/refresh-token` | Public | Làm mới access token |
| `POST` | `/auth/forgot-password` | Public | Quên mật khẩu — gửi email đặt lại |
| `POST` | `/auth/reset-password` | Public | Đặt lại mật khẩu bằng token |
| `POST` | `/auth/verify-email` | Public | Xác thực email bằng token |
| `POST` | `/auth/resend-verification-by-email` | Public | Gửi lại email xác thực (chưa đăng nhập) |
| `POST` | `/auth/resend-verification` | Authenticated | Gửi lại email xác thực (đã đăng nhập) |
| `GET` | `/auth/me` | Authenticated | Lấy thông tin profile hiện tại |

## Chi tiết từng endpoint

### `POST` `/auth/signup`

**Đăng ký tài khoản mới**

Tạo tài khoản CUSTOMER mới, gửi email xác thực. Mật khẩu được hash bằng bcrypt trước khi lưu.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `201` — Tạo tài khoản thành công, đã gửi email xác thực
  - `400` — (ref: #/components/responses/BadRequest)
  - `409` — Email hoặc username đã được sử dụng

### `POST` `/auth/signin`

**Đăng nhập**

Trả về access token (15 phút) trong body + refresh token (7 ngày) trong HTTP-only cookie. Rate-limited 5 lần/phút/IP.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đăng nhập thành công
  - `401` — Sai username/password hoặc tài khoản chưa kích hoạt
  - `429` — (ref: #/components/responses/TooManyRequests)

### `POST` `/auth/logout`

**Đăng xuất**

Xoá refresh token cookie. Access token sẽ hết hạn tự nhiên sau 15 phút.

- **Auth:** Public
- **Responses:**
  - `200` — Đăng xuất thành công

### `POST` `/auth/refresh-token`

**Làm mới access token**

Đọc refresh token từ HTTP-only cookie, trả về access token mới. Frontend gọi tự động qua interceptor khi access token sắp hết hạn (<60s).

- **Auth:** Public
- **Responses:**
  - `200` — Access token mới
  - `401` — Refresh token không hợp lệ hoặc đã hết hạn

### `POST` `/auth/forgot-password`

**Quên mật khẩu — gửi email đặt lại**

Gửi email chứa link reset password (token có hiệu lực 1h). Rate-limited 3 lần/giờ/IP để chống spam.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Email đã được gửi (luôn trả 200 để tránh user enumeration)
  - `429` — (ref: #/components/responses/TooManyRequests)

### `POST` `/auth/reset-password`

**Đặt lại mật khẩu bằng token**

Sử dụng token từ email forgot-password để đặt mật khẩu mới.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đặt lại mật khẩu thành công
  - `400` — (ref: #/components/responses/BadRequest)

### `POST` `/auth/verify-email`

**Xác thực email bằng token**

Token được gửi qua email sau khi signup. Token có hiệu lực 24h.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Xác thực thành công, tài khoản được kích hoạt
  - `400` — Token không hợp lệ hoặc đã hết hạn

### `POST` `/auth/resend-verification-by-email`

**Gửi lại email xác thực (chưa đăng nhập)**

Dùng khi user chưa verify email và đã đăng xuất. Rate-limited.

- **Auth:** Public
- **Request body:** required ✅
  - Content-Type: `application/json`
- **Responses:**
  - `200` — Đã gửi lại email
  - `429` — (ref: #/components/responses/TooManyRequests)

### `POST` `/auth/resend-verification`

**Gửi lại email xác thực (đã đăng nhập)**

Yêu cầu access token. Dùng khi user đã đăng nhập nhưng email chưa verify.

- **Auth:** Authenticated
- **Responses:**
  - `200` — Đã gửi lại email
  - `401` — (ref: #/components/responses/Unauthorized)
  - `429` — (ref: #/components/responses/TooManyRequests)

### `GET` `/auth/me`

**Lấy thông tin profile hiện tại**

Trả về user object dựa trên access token.

- **Auth:** Authenticated
- **Responses:**
  - `200` — Profile của user đang đăng nhập
  - `401` — (ref: #/components/responses/Unauthorized)

