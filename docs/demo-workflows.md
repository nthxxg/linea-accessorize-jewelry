# Demo Workflows — Linea Jewelry E-Commerce

> Tài liệu demo cho hai module chính: **Xác thực người dùng** và **Xem sản phẩm**.
> Mỗi workflow bao gồm: lý thuyết, file liên quan, giải thích code, và bước kiểm thử thủ công.

---

## Mục lục

- [Phần 1: Authentication Workflows](#phần-1-authentication-workflows)
  - [1.1 Đăng ký (Registration)](#11-đăng-ký-registration)
  - [1.2 Đăng nhập (Login)](#12-đăng-nhập-login)
  - [1.3 Quên mật khẩu & Đặt lại mật khẩu (Password Recovery)](#13-quên-mật-khẩu--đặt-lại-mật-khẩu-password-recovery)
  - [1.4 Xác minh Email (Email Verification)](#14-xác-minh-email-email-verification)
  - [1.5 Token Refresh & Route Guards](#15-token-refresh--route-guards)
- [Phần 2: Product Viewing Workflows](#phần-2-product-viewing-workflows)
  - [2.1 Trang chủ — Sản phẩm nổi bật (Featured Products)](#21-trang-chủ--sản-phẩm-nổi-bật-featured-products)
  - [2.2 Danh mục sản phẩm (Category Listing)](#22-danh-mục-sản-phẩm-category-listing)
  - [2.3 Chi tiết sản phẩm (Product Detail)](#23-chi-tiết-sản-phẩm-product-detail)
  - [2.4 Tìm kiếm sản phẩm (Search)](#24-tìm-kiếm-sản-phẩm-search)

---

# Phần 1: Authentication Workflows

## Tổng quan kiến trúc xác thực

```
┌─────────────┐     POST /api/auth/*     ┌──────────────┐     Prisma      ┌────────────┐
│  React SPA  │ ◄──────────────────────► │  Express API │ ◄─────────────► │  Neon DB   │
│  (Zustand)  │     JWT Access Token     │  (Controller │     ORM         │ PostgreSQL │
│  apiClient  │     + HTTP-only Cookie   │   → Service) │                 └────────────┘
└─────────────┘                          └──────────────┘
```

**Mô hình token:**
- **Access Token** (JWT, 15 phút): lưu trong `localStorage`, gửi qua header `Authorization: Bearer <token>`
- **Refresh Token** (JWT, 7 ngày): lưu trong HTTP-only cookie `refreshToken`, gửi tự động qua `withCredentials: true`
- **Token Rotation**: mỗi lần refresh, token cũ bị xóa khỏi DB và token mới được tạo

---

## 1.1 Đăng ký (Registration)

### Workflow lý thuyết

```
Người dùng truy cập /signup
       │
       ▼
Nhập: Họ, Tên, Username, Email, Mật khẩu
       │
       ▼
[Frontend] Zod validate form fields
       │ (fail → hiển thị lỗi inline)
       ▼
POST /api/auth/signup { firstName, lastName, username, email, password }
       │
       ▼
[Backend] Zod validate request body
       │
       ▼
[Backend] Kiểm tra email & username duy nhất
       │ (trùng → 409 Conflict)
       ▼
[Backend] Hash password (bcrypt, 10 salt rounds)
       │
       ▼
[Backend] Tạo User record trong DB (role: CUSTOMER)
       │
       ▼
[Backend] Tạo EmailVerificationToken (hết hạn 24h)
       │
       ▼
[Backend] Gửi email xác minh qua SMTP/Ethereal
       │
       ▼
[Backend] Tạo access token + refresh token
       │
       ▼
Response: { accessToken, user } + Set-Cookie: refreshToken
       │
       ▼
[Frontend] Chuyển hướng đến /signin (không auto-login)
       │
       ▼
Hiển thị toast "Đăng ký thành công"
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/SignUpPage.tsx` | Wrapper layout, render `SignUpForm` |
| Frontend Form | `src/components/auth/signup-form.tsx` | Form UI, Zod schema, submit handler |
| Frontend Store | `src/stores/authStore.ts` | `register()` action — gọi authService |
| Frontend Service | `src/services/authService.ts` | `register()` — POST /api/auth/signup |
| Backend Route | `backend/src/routes/authRoute.ts` | `POST /signup` → validate → controller |
| Backend Validation | `backend/src/validations/authValidation.ts` | `signupSchema` Zod schema |
| Backend Controller | `backend/src/controllers/authController.ts` | `signup()` — orchestrate flow |
| Backend Hash | `backend/src/utils/hash.ts` | `hashPassword()` — bcrypt |
| Backend JWT | `backend/src/utils/jwt.ts` | `generateAccessToken()`, `generateRefreshToken()` |
| Backend Token | `backend/src/utils/tokenGenerator.ts` | `generateSecureToken()` — cho email verification |
| Backend Email | `backend/src/services/emailService.ts` | `sendEmail()` — gửi link xác minh |
| Database | `backend/prisma/schema.prisma` | Model: `User`, `RefreshToken`, `EmailVerificationToken` |

### Giải thích code

#### Frontend: Zod Validation (`signup-form.tsx`)

```typescript
const signUpSchema = z.object({
  firstname: z.string().min(1, "Vui lòng nhập tên"),
  lastname:  z.string().min(1, "Vui lòng nhập họ"),
  username:  z.string().min(3, "Tên đăng nhập phải có ít nhất 3 ký tự"),
  email:     z.string().email("Địa chỉ email không hợp lệ"),
  password:  z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});
```

Form sử dụng **React Hook Form** kết hợp `zodResolver` để validate realtime. Khi submit, form data được map sang API payload:

```typescript
const onSubmit = async (data: SignUpValues) => {
  await authStore.register({
    firstName: data.firstname,  // map camelCase
    lastName: data.lastname,
    username: data.username,
    email: data.email,
    password: data.password,
  });
  navigate('/signin');  // chuyển đến trang đăng nhập
};
```

#### Backend: Password Hashing (`hash.ts`)

```typescript
export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const comparePassword = (password: string, hash: string) => bcrypt.compare(password, hash);
```

Sử dụng bcryptjs với 10 salt rounds — cân bằng giữa bảo mật và hiệu suất.

#### Backend: Signup Controller (`authController.ts`)

Luồng xử lý chính:
1. Kiểm tra email/username đã tồn tại → trả 409 nếu trùng
2. Hash password bằng bcrypt
3. Tạo User record (role mặc định: `CUSTOMER`)
4. Tạo `EmailVerificationToken` với thời hạn 24 giờ
5. Gửi email chứa link xác minh: `{FRONTEND_URL}/verify-email?token={token}`
6. Tạo cặp JWT (access 15m + refresh 7d)
7. Lưu refresh token vào DB
8. Trả response + set HTTP-only cookie

#### Database Schema

```prisma
model User {
  id              String    @id @default(cuid())
  email           String    @unique
  username        String    @unique
  passwordHash    String
  firstName       String
  lastName        String
  role            Role      @default(CUSTOMER)
  isActive        Boolean   @default(true)
  emailVerifiedAt DateTime?
  // ... relations
}

model EmailVerificationToken {
  id        String    @id @default(cuid())
  token     String    @unique
  userId    String
  expiresAt DateTime
  usedAt    DateTime?
}
```

### Bước kiểm thử thủ công

1. **Truy cập** `http://localhost:8080/signup`
2. **Để trống form** → Nhấn "Tạo tài khoản" → Xác nhận hiển thị lỗi validation inline
3. **Nhập username < 3 ký tự** → Xác nhận lỗi "Tên đăng nhập phải có ít nhất 3 ký tự"
4. **Nhập email không hợp lệ** (vd: `abc`) → Xác nhận lỗi "Địa chỉ email không hợp lệ"
5. **Nhập đầy đủ thông tin hợp lệ:**
   - Họ: `Nguyễn`, Tên: `Văn A`
   - Username: `testuser01`, Email: `test@example.com`
   - Mật khẩu: `test123`
6. **Nhấn "Tạo tài khoản"** → Xác nhận:
   - Toast thành công xuất hiện
   - Chuyển hướng đến `/signin`
7. **Thử đăng ký lại với cùng username/email** → Xác nhận lỗi 409 (trùng)
8. **Kiểm tra DB** (DBeaver/pgAdmin): User mới tồn tại, `passwordHash` đã được hash, `emailVerifiedAt` là null (phải xác minh email trước khi đăng nhập được — xem 1.2)

---

## 1.2 Đăng nhập (Login)

### Workflow lý thuyết

```
Người dùng truy cập /signin
       │
       ▼
Nhập: Username, Mật khẩu
       │
       ▼
[Frontend] Zod validate (username ≥ 3, password ≥ 6)
       │
       ▼
POST /api/auth/signin { username, password }
       │
       ▼
[Middleware] signinRateLimiter — tối đa 10 lần / 15 phút / IP
       │ (vượt giới hạn → 429)
       ▼
[Backend] Tìm User theo username
       │ (không tìm thấy → 401)
       ▼
[Backend] So sánh password với hash (bcrypt.compare)
       │ (không khớp → 401)
       ▼
[Backend] Kiểm tra isActive
       │ (bị vô hiệu hóa → 403)
       ▼
[Backend] Kiểm tra emailVerifiedAt
       │ (chưa xác minh → gửi lại email xác minh + 403)
       ▼
[Backend] Xóa refresh token hết hạn của user
       │
       ▼
[Backend] Tạo access token + refresh token mới
       │
       ▼
Response: { accessToken, user } + Set-Cookie: refreshToken
       │
       ▼
[Frontend] authStore.login():
  - Lưu accessToken vào localStorage
  - Set user + isAuthenticated = true
       │
       ▼
Navigate đến trang chủ "/"
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/SignInPage.tsx` | Wrapper layout |
| Frontend Form | `src/components/auth/signin-form.tsx` | Form UI, validation, error handling |
| Frontend Store | `src/stores/authStore.ts` | `login()` — lưu token + user state |
| Frontend API | `src/services/apiClient.ts` | Axios instance, request/response interceptors |
| Backend Route | `backend/src/routes/authRoute.ts` | `POST /signin` (rate limited) |
| Backend Rate Limiter | `backend/src/middlewares/rateLimiter.ts` | `signinRateLimiter` — 10 req/15 min/IP |
| Backend Validation | `backend/src/validations/authValidation.ts` | `signinSchema` |
| Backend Controller | `backend/src/controllers/authController.ts` | `signin()` — includes email verification check |
| Backend Hash | `backend/src/utils/hash.ts` | `comparePassword()` |
| Backend JWT | `backend/src/utils/jwt.ts` | Token generation |

### Giải thích code

#### Frontend: Login Form (`signin-form.tsx`)

```typescript
const signInSchema = z.object({
  username: z.string().min(3, "Tên đăng nhập phải có ít nhất 3 ký tự"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});
```

Khi submit thành công, form gọi `authStore.login()`:

```typescript
const onSubmit = async (data: SignInValues) => {
  await login(data);          // authStore.login()
  navigate('/', { replace: true });
};
```

Xử lý lỗi 401/403 hiển thị toast: *"Thông tin tài khoản không chính xác"*.

#### Frontend: Auth Store (`authStore.ts`)

```typescript
login: async (payload: LoginPayload) => {
  set({ isLoading: true });
  const { accessToken, user } = await authService.login(payload);
  localStorage.setItem('accessToken', accessToken);
  set({ user, isAuthenticated: true, isLoading: false });
},
```

**Hydration trên app startup**: `hydrate()` kiểm tra `localStorage` cho token, gọi `GET /auth/me` để validate:

```typescript
hydrate: async () => {
  const token = localStorage.getItem('accessToken');
  if (!token) { set({ isInitialized: true }); return; }
  try {
    const user = await authService.getProfile();
    set({ user, isAuthenticated: true, isInitialized: true });
  } catch {
    localStorage.removeItem('accessToken');
    set({ isAuthenticated: false, isInitialized: true });
  }
},
```

#### Frontend: API Client — 401 Interceptor (`apiClient.ts`)

Khi access token hết hạn (401), interceptor tự động refresh:

```typescript
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      // POST /api/auth/refresh-token (gửi cookie chứa refresh token)
      const { data } = await axios.post(`${env.API_URL}/api/auth/refresh-token`, {},
        { withCredentials: true });
      const newToken = data.data.accessToken;
      localStorage.setItem('accessToken', newToken);
      // Retry request gốc với token mới
      return apiClient(originalRequest);
    }
    return Promise.reject(error);
  }
);
```

**Queue mechanism**: Nếu nhiều request cùng nhận 401, chỉ 1 request gọi refresh, các request khác được queue lại và retry sau khi có token mới.

#### Backend: Rate Limiting (`rateLimiter.ts`)

`POST /signin` sử dụng `signinRateLimiter` — giới hạn 10 request mỗi 15 phút trên mỗi IP. Tách biệt với `emailRateLimiter` (3 req/15 min) vì đăng nhập cần ngưỡng cao hơn — người dùng có thể nhập sai vài lần.

```typescript
export const signinRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 phút
  max: 10,                    // 10 lần mỗi window
  message: {
    success: false,
    message: 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau.',
  },
});
```

#### Backend: Signin Controller (`authController.ts`)

Luồng chính:
1. Tìm user theo username (bao gồm `passwordHash`)
2. `comparePassword(password, user.passwordHash)` — bcrypt compare
3. Kiểm tra `user.isActive` — tài khoản bị vô hiệu hóa trả 403
4. **Kiểm tra `emailVerifiedAt`** — nếu chưa xác minh:
   - Tìm `EmailVerificationToken` hợp lệ (chưa dùng + chưa hết hạn)
   - Nếu không có → tạo token mới + gửi lại email xác minh
   - Trả 403: *"Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn."*
5. Xóa refresh token hết hạn: `deleteMany({ where: { userId } })`
6. Tạo JWT payload: `{ userId, email, role }`
7. Tạo access token (15m) + refresh token (7d)
8. Lưu refresh token vào bảng `RefreshToken`
9. Set cookie `refreshToken` (httpOnly, secure in production, sameSite: lax, maxAge: 7 ngày)
10. Trả `{ accessToken, user }` (loại bỏ `passwordHash` khỏi response)

**Email verification check** — code mới thêm sau bước so sánh password:

```typescript
if (!user.emailVerifiedAt) {
  const existingToken = await prisma.emailVerificationToken.findFirst({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!existingToken) {
    const newToken = generateSecureToken();
    await prisma.emailVerificationToken.create({
      data: {
        token: newToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    const template = emailVerificationEmail(newToken);
    sendEmail({ to: user.email, ...template }).catch(console.error);
  }
  throw ApiError.forbidden('Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn.');
}
```

### Bước kiểm thử thủ công

1. **Truy cập** `http://localhost:8080/signin`
2. **Để trống** → Nhấn đăng nhập → Xác nhận lỗi validation
3. **Nhập sai mật khẩu** (username: `admin`, password: `wrong`) → Xác nhận toast lỗi
4. **Đăng nhập đúng** với tài khoản seed:
   - **Admin:** username `admin`, password `admin123`
   - **Customer:** username `customer1`, password `customer123`
   - (Tài khoản seed có `emailVerifiedAt` được set sẵn → đăng nhập bình thường)
5. **Xác nhận sau đăng nhập:**
   - Chuyển hướng về trang chủ `/`
   - Header hiển thị avatar/tên user
   - `localStorage.getItem('accessToken')` có giá trị JWT
   - Cookie `refreshToken` tồn tại (kiểm tra qua DevTools → Application → Cookies)
6. **Truy cập `/signin` khi đã đăng nhập** → GuestRoute redirect về `/` (không hiện form)
7. **Kiểm tra token refresh**: Xóa `accessToken` trong localStorage, thực hiện action cần auth → Xác nhận interceptor tự động refresh
8. **Kiểm tra rate limiting**: Gửi 11 request đăng nhập liên tiếp (sai mật khẩu) → Xác nhận response 429 sau lần thứ 10 với message *"Quá nhiều lần đăng nhập. Vui lòng thử lại sau."*
9. **Kiểm tra email verification enforcement**: Đăng ký tài khoản mới (xem 1.1) → Thử đăng nhập ngay mà chưa xác minh email → Xác nhận toast lỗi 403 *"Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn."* → Kiểm tra email (Ethereal) có link xác minh được gửi lại

---

## 1.3 Quên mật khẩu & Đặt lại mật khẩu (Password Recovery)

### Workflow lý thuyết

```
Phase 1: Yêu cầu đặt lại
─────────────────────────
Người dùng truy cập /reset-password
       │
       ▼
Nhập email
       │
       ▼
POST /api/auth/forgot-password { email }
       │ (rate limited: emailRateLimiter)
       ▼
[Backend] Tìm user theo email
       │ (không tìm thấy → vẫn trả 200 để không lộ email tồn tại)
       ▼
[Backend] Tạo PasswordResetToken (hết hạn 15 phút)
       │
       ▼
[Backend] Gửi email chứa link: {FRONTEND_URL}/reset-password?token={token}
       │
       ▼
[Frontend] Hiển thị "Kiểm tra email của bạn"

Phase 2: Đặt mật khẩu mới
──────────────────────────
Người dùng click link trong email → /reset-password?token=xxx
       │
       ▼
[Frontend] Phát hiện query param "token" → render NewPasswordPhase
       │
       ▼
Nhập: Mật khẩu mới, Xác nhận mật khẩu
       │
       ▼
[Frontend] Zod validate (min 6, match nhau)
       │
       ▼
POST /api/auth/reset-password { token, newPassword }
       │
       ▼
[Backend] Tìm token chưa dùng + chưa hết hạn
       │ (không hợp lệ → 400)
       ▼
[Backend] Hash mật khẩu mới
       │
       ▼
[Backend] Cập nhật user.passwordHash
       │
       ▼
[Backend] Đánh dấu token đã dùng (usedAt = now)
       │
       ▼
[Backend] Xóa TẤT CẢ refresh token của user
       │ (force logout mọi thiết bị)
       ▼
[Frontend] Hiển thị "Mật khẩu đã được đặt lại!" + link "Quay lại đăng nhập"
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/ResetPassWord.tsx` | Wrapper layout |
| Frontend Form | `src/components/auth/resetpassword-form.tsx` | 2-phase form: EmailPhase + NewPasswordPhase |
| Frontend Service | `src/services/authService.ts` | `forgotPassword()`, `resetPassword()` |
| Backend Route | `backend/src/routes/authRoute.ts` | `POST /forgot-password` (rate limited), `POST /reset-password` |
| Backend Controller | `backend/src/controllers/authController.ts` | `forgotPassword()`, `resetPassword()` |
| Backend Token | `backend/src/utils/tokenGenerator.ts` | `generateSecureToken()` — 64 hex chars |
| Backend Email | `backend/src/services/emailService.ts` | Gửi email reset link |
| Database | `backend/prisma/schema.prisma` | Model: `PasswordResetToken` |

### Giải thích code

#### Frontend: Two-Phase Form (`resetpassword-form.tsx`)

Component `ResetPasswordForm` kiểm tra URL query param `token` để quyết định hiển thị phase nào:

```typescript
export function ResetPasswordForm() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  if (token) return <NewPasswordPhase token={token} />;
  return <EmailPhase />;
}
```

**EmailPhase** — Zod schema và submit:

```typescript
const emailSchema = z.object({
  email: z.string().email("Địa chỉ email không hợp lệ"),
});

// Gọi API, hiển thị thông báo thành công bất kể email có tồn tại hay không
await authService.forgotPassword(email);
setEmailSent(true);
// "Nếu email tồn tại trong hệ thống, bạn sẽ nhận được liên kết đặt lại mật khẩu."
```

**NewPasswordPhase** — Zod schema với refine:

```typescript
const newPasswordSchema = z.object({
  newPassword:     z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
  confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Mật khẩu không khớp",
  path: ["confirmPassword"],
});
```

#### Backend: Forgot Password (`authController.ts`)

```
1. Tìm user theo email
2. Nếu không tìm thấy → vẫn trả 200 (bảo mật: không tiết lộ email tồn tại)
3. Tạo token: generateSecureToken() → 32 bytes → 64 hex chars
4. Lưu PasswordResetToken { token, userId, expiresAt: now + 15 phút }
5. Gửi email với link: {FRONTEND_URL}/reset-password?token={token}
```

#### Backend: Reset Password (`authController.ts`)

```
1. Tìm token: chưa dùng (usedAt === null) + chưa hết hạn (expiresAt > now)
2. Hash mật khẩu mới
3. Transaction:
   - Update user.passwordHash
   - Đánh dấu token đã dùng: usedAt = new Date()
   - Xóa TẤT CẢ RefreshToken của user (force re-login mọi thiết bị)
```

#### Database Schema

```prisma
model PasswordResetToken {
  id        String    @id @default(cuid())
  token     String    @unique
  userId    String
  user      User      @relation(fields: [userId], references: [id])
  expiresAt DateTime
  usedAt    DateTime?                // null = chưa dùng, có giá trị = đã dùng
  createdAt DateTime  @default(now())
}
```

#### Rate Limiting

`POST /forgot-password` sử dụng `emailRateLimiter` middleware (3 req/15 min) — giới hạn nghiêm ngặt hơn `signinRateLimiter` (10 req/15 min) vì endpoint này trigger hành động gửi email bên ngoài.

### Bước kiểm thử thủ công

1. **Truy cập** `http://localhost:8080/reset-password`
2. **Nhập email không hợp lệ** → Xác nhận lỗi validation
3. **Nhập email hợp lệ** (vd: email của tài khoản seed) → Nhấn gửi
4. **Xác nhận** hiển thị thông báo "Kiểm tra email của bạn"
5. **Kiểm tra email** (Ethereal nếu dev): có link dạng `/reset-password?token=...`
6. **Click link** → Xác nhận form đặt mật khẩu mới xuất hiện
7. **Nhập mật khẩu không khớp** → Xác nhận lỗi "Mật khẩu không khớp"
8. **Nhập mật khẩu mới hợp lệ** → Nhấn "Đặt lại mật khẩu"
9. **Xác nhận** thông báo thành công + link quay lại đăng nhập
10. **Đăng nhập với mật khẩu mới** → Thành công
11. **Thử dùng lại link reset** → Xác nhận lỗi (token đã dùng)
12. **Kiểm tra DB**: `PasswordResetToken.usedAt` có giá trị, tất cả `RefreshToken` của user đã bị xóa

---

## 1.4 Xác minh Email (Email Verification)

### Workflow lý thuyết

```
Sau khi đăng ký → Backend gửi email chứa link:
  {FRONTEND_URL}/verify-email?token={token}
       │
       ▼
Người dùng click link → /verify-email?token=xxx
       │
       ▼
[Frontend] Đọc token từ URL query param
       │
       ▼
[Frontend] useEffect → authService.verifyEmail(token)
       │
       ▼
POST /api/auth/verify-email { token }
       │
       ▼
[Backend] Tìm EmailVerificationToken: chưa dùng + chưa hết hạn (24h)
       │
       ▼
[Backend] Cập nhật User.emailVerifiedAt = now
       │
       ▼
[Backend] Đánh dấu token đã dùng
       │
       ▼
[Frontend] Hiển thị trạng thái: loading → success / error
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/VerifyEmail.tsx` | 3-state UI: loading, success, error |
| Frontend Service | `src/services/authService.ts` | `verifyEmail(token)` |
| Backend Route | `backend/src/routes/authRoute.ts` | `POST /verify-email` |
| Backend Controller | `backend/src/controllers/authController.ts` | `verifyEmail()` |

### Giải thích code

#### Frontend: VerifyEmail Page (`VerifyEmail.tsx`)

```typescript
const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

useEffect(() => {
  const token = searchParams.get('token');
  if (!token) { setStatus('error'); return; }
  authService.verifyEmail(token)
    .then(() => setStatus('success'))
    .catch(() => setStatus('error'));
}, []);
```

Ba trạng thái UI:
- **Loading**: Spinner + "Đang xác minh email..."
- **Success**: Checkmark + "Xác minh email thành công!" + link đến đăng nhập
- **Error**: X icon + "Xác minh thất bại" + "Liên kết xác minh không hợp lệ hoặc đã hết hạn."

#### Backend: Verify Email Controller

1. Tìm `EmailVerificationToken` theo token: `usedAt === null` + `expiresAt > now`
2. Cập nhật `User.emailVerifiedAt = new Date()`
3. Đánh dấu token: `usedAt = new Date()`

**Lưu ý**: Email verification **bắt buộc khi đăng nhập** — nếu `emailVerifiedAt` là null, backend trả 403 và tự động gửi lại email xác minh (xem chi tiết tại [1.2 Đăng nhập](#12-đăng-nhập-login)). Tài khoản seed (admin, staff, customer) có `emailVerifiedAt` được set sẵn trong `backend/prisma/seed.ts`.

### Bước kiểm thử thủ công

1. **Đăng ký tài khoản mới** (xem 1.1)
2. **Kiểm tra email** nhận được (Ethereal preview URL nếu dev)
3. **Click link xác minh** → Xác nhận trang hiển thị "Xác minh email thành công!"
4. **Kiểm tra DB**: `User.emailVerifiedAt` có giá trị
5. **Click lại link** → Xác nhận lỗi (token đã dùng)
6. **Truy cập `/verify-email` không có token** → Hiển thị lỗi

---

## 1.5 Token Refresh & Route Guards

### Token Refresh Flow

```
Request API bị 401 (access token hết hạn)
       │
       ▼
[apiClient interceptor] Kiểm tra: chưa retry?
       │
       ├── Đang refresh → Queue request, chờ
       │
       └── Chưa refresh →
              │
              ▼
       POST /api/auth/refresh-token (gửi cookie refreshToken)
              │
              ▼
       [Backend] Verify refresh JWT
              │
              ▼
       [Backend] Tìm token trong DB + kiểm tra hết hạn
              │
              ▼
       [Backend] Token Rotation:
         - Xóa refresh token cũ khỏi DB
         - Tạo access token mới + refresh token mới
         - Set cookie mới
              │
              ▼
       [Frontend] Lưu access token mới vào localStorage
              │
              ▼
       Retry request gốc + process queued requests
```

### Route Guards

| Component | File | Logic |
|-----------|------|-------|
| `ProtectedRoute` | `src/components/auth/ProtectedRoute.tsx` | Chờ `isInitialized` → nếu `!isAuthenticated` → redirect `/signin` |
| `GuestRoute` | `src/components/auth/GuestRoute.tsx` | Chờ `isInitialized` → nếu `isAuthenticated` → redirect `/` |

Cả hai đều render `null` trong khi `isInitialized === false` (đang hydrate) để tránh flash nội dung sai.

### Giải thích code

#### API Client Queue (`apiClient.ts`)

```typescript
let isRefreshing = false;
let failedQueue: Array<{ resolve, reject }> = [];

// Khi 401 xảy ra:
if (isRefreshing) {
  // Queue request, chờ token mới
  return new Promise((resolve, reject) => {
    failedQueue.push({ resolve: (token) => {
      originalRequest.headers.Authorization = `Bearer ${token}`;
      resolve(apiClient(originalRequest));
    }, reject });
  });
}

// Nếu chưa refreshing → bắt đầu refresh
isRefreshing = true;
const { data } = await axios.post('.../refresh-token', {}, { withCredentials: true });
processQueue(null, newToken);  // Retry tất cả queued requests
```

#### Logout Flow (`authStore.ts`)

```typescript
logout: async () => {
  try { await authService.logout(); } catch { /* ignore */ }
  finally {
    localStorage.removeItem('accessToken');
    set({ user: null, isAuthenticated: false, isInitialized: false });
    set({ isInitialized: true });  // Restore ngay lập tức
  }
},
```

`isInitialized` được reset tạm thời để `GuestRoute` render `null` thay vì flash form sign-in trong quá trình chuyển trang.

### Bước kiểm thử thủ công

1. **Đăng nhập** → Mở DevTools → Application → Cookies → Xác nhận `refreshToken` tồn tại
2. **Token refresh**: Xóa `accessToken` trong localStorage → Thực hiện thao tác cần auth → Xác nhận request vẫn thành công (interceptor tự động refresh)
3. **Route guard**: Khi chưa đăng nhập, truy cập `/account/dashboard` → Redirect về `/signin`
4. **Guest guard**: Khi đã đăng nhập, truy cập `/signin` → Redirect về `/`
5. **Logout**: Nhấn logout → Xác nhận:
   - `localStorage.accessToken` bị xóa
   - Cookie `refreshToken` bị xóa
   - Redirect về trang chủ
   - Không thể truy cập route protected

---

# Phần 2: Product Viewing Workflows

## Tổng quan kiến trúc xem sản phẩm

```
┌─────────────────┐   React Query    ┌──────────────┐    Prisma     ┌────────────┐
│   React Pages   │ ◄──────────────► │  Express API │ ◄───────────► │  Neon DB   │
│ (useProduct     │   GET /products  │  productCtrl │               └────────────┘
│  Queries hook)  │   + caching      │  → service   │
└─────────────────┘                  └──────────────┘
        │
        ▼
  Cloudinary CDN (image transforms)
```

**Caching**: React Query tự động cache response, tránh re-fetch không cần thiết.

---

## 2.1 Trang chủ — Sản phẩm nổi bật (Featured Products)

### Workflow lý thuyết

```
Người dùng truy cập trang chủ "/"
       │
       ▼
[Index.tsx] useFeaturedProducts() hook
       │
       ▼
GET /api/products?isFeatured=true&limit=8&sort=newest
       │
       ▼
[Backend] listProducts() với filter: isFeatured=true, status=ACTIVE
       │
       ▼
[Backend] Trả danh sách sản phẩm + averageRating + totalReviews
       │
       ▼
[Frontend] ProductCarousel render carousel ngang
       │
       ▼
Hiển thị: ảnh chính + ảnh phụ (hover), tên, giá
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/Index.tsx` | Trang chủ, gọi `useFeaturedProducts()` |
| Frontend Component | `src/components/content/ProductCarousel.tsx` | Carousel ngang, dual-image hover |
| Frontend Hook | `src/hooks/useProductQueries.ts` | `useFeaturedProducts()` — React Query wrapper |
| Frontend Service | `src/services/productService.ts` | `getProducts()` — API call |
| Frontend Cloudinary | `src/lib/cloudinary.ts` | Image URL transforms (card preset) |
| Backend Route | `backend/src/routes/productRoute.ts` | `GET /` → `list` |
| Backend Service | `backend/src/services/productService.ts` | `listProducts()` — filter + paginate |

### Giải thích code

#### Frontend: Homepage (`Index.tsx`)

```typescript
const { data: featuredProducts, isLoading } = useFeaturedProducts();

return (
  <>
    <LargeHero />
    <ProductCarousel products={featuredProducts} isLoading={isLoading} />
    {/* ...other sections */}
  </>
);
```

#### Frontend: Product Carousel (`ProductCarousel.tsx`)

- Sử dụng shadcn `Carousel` component (align: start, không loop)
- Responsive: 1/2 (mobile), 1/3 (tablet), 1/4 (desktop)
- **Dual-image hover**: Ảnh chính fade out, ảnh phụ fade in (transition 300ms)
- Skeleton loading cho 4 items khi `isLoading=true`
- Link "Xem Tất Cả" → `/category/shop`
- Previous/Next arrows hiện khi hover

#### Image handling trong ProductGrid/Carousel:

```typescript
const getPrimaryImage = (images) =>
  images.find(img => img.isPrimary) || images[0];

const getSecondaryImage = (images) =>
  images.find(img => !img.isPrimary) || null;
```

Hover effect:
```html
<!-- Primary image: visible by default, fade on hover -->
<img class="opacity-100 group-hover:opacity-0 transition-opacity duration-300" />
<!-- Secondary image: hidden by default, show on hover -->
<img class="opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
```

#### Backend: List Products Query

```typescript
// Filter cho featured products
where: {
  status: 'ACTIVE',
  isFeatured: true,
}

// Response enrichment
products.map(p => ({
  ...p,
  averageRating: Math.round(avg * 10) / 10,  // 1 decimal
  totalReviews: p.reviews.length,
}))
```

### Bước kiểm thử thủ công

1. **Truy cập** `http://localhost:8080/`
2. **Scroll xuống** phần sản phẩm nổi bật
3. **Xác nhận** carousel hiển thị tối đa 8 sản phẩm
4. **Hover vào product card** → Xác nhận ảnh phụ hiện lên (nếu có)
5. **Click nút Previous/Next** → Carousel cuộn mượt
6. **Click "Xem Tất Cả"** → Chuyển đến `/category/shop`
7. **Click vào sản phẩm** → Chuyển đến trang chi tiết

---

## 2.2 Danh mục sản phẩm (Category Listing)

### Workflow lý thuyết

```
Người dùng truy cập /category/:categorySlug
       │
       ▼
[Category.tsx] useCategories() → tìm category ID từ slug
       │
       ▼
[Category.tsx] useProducts({ categoryId, page, limit: 24, sort })
       │
       ▼
GET /api/products?categoryId=xxx&page=1&limit=24&sort=newest
       │
       ▼
[Backend] listProducts() → filter by categoryId + ACTIVE status
       │
       ▼
[Backend] Trả: { products, total, page, totalPages }
       │
       ▼
[Frontend] Render:
  - CategoryHeader (breadcrumb + title)
  - FilterSortBar (sort dropdown + filter UI)
  - ProductGrid (product cards + pagination)
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/Category.tsx` | Trang danh mục, quản lý state: page, sort |
| Frontend Component | `src/components/category/CategoryHeader.tsx` | Breadcrumb + tiêu đề danh mục |
| Frontend Component | `src/components/category/FilterSortBar.tsx` | Sort dropdown + filter UI |
| Frontend Component | `src/components/category/ProductGrid.tsx` | Grid sản phẩm + pagination |
| Frontend Hook | `src/hooks/useProductQueries.ts` | `useProducts()`, `useCategories()` |
| Frontend Service | `src/services/productService.ts` | `getProducts()` |
| Backend Route | `backend/src/routes/productRoute.ts` | `GET /` |
| Backend Service | `backend/src/services/productService.ts` | `listProducts()` |

### Giải thích code

#### Frontend: Category Page (`Category.tsx`)

```typescript
const { categorySlug } = useParams();                      // URL param
const { data: categories } = useCategories();
const [page, setPage] = useState(1);
const [sortBy, setSortBy] = useState<string>('featured');

// Resolve slug → categoryId (memoized)
const currentCategory = useMemo(
  () => categories?.find(c => c.slug === categorySlug),
  [categories, categorySlug]
);

// Sort value mapping
const sortMap = {
  'featured': undefined,
  'price-low': 'price_asc',
  'price-high': 'price_desc',
  'newest': 'newest',
};

const { data, isLoading } = useProducts({
  categoryId: currentCategory?.id,
  page,
  limit: 24,
  sort: sortMap[sortBy],
});
```

**Pagination reset**: Khi thay đổi sort hoặc filter → `setPage(1)` + scroll to top.

#### Frontend: ProductGrid (`ProductGrid.tsx`)

- Grid responsive: 2 cột (mobile), 3 (tablet), 4 (desktop)
- **Product card features:**
  - Dual-image hover (primary ↔ secondary)
  - Badge "MỚI" nếu `isFeatured`
  - Tên sản phẩm + giá
  - Giá gốc gạch ngang nếu có `discountPrice`
- Skeleton grid: 12 items khi loading
- Empty state khi không có sản phẩm
- Pagination component ở dưới grid

#### Frontend: FilterSortBar (`FilterSortBar.tsx`)

Sort options (hoạt động):
- Nổi bật (featured)
- Giá: Thấp → Cao (price_asc)
- Giá: Cao → Thấp (price_desc)
- Mới nhất (newest)
- Tên A-Z

Filter UI hiển thị (categories, price range, materials) nhưng **các filter chưa được wire vào API** — chỉ sort hoạt động.

#### Backend: Product Listing

Query parameters hỗ trợ:
- `categoryId` — single hoặc pipe-separated: `"cat1|cat2"`
- `page`, `limit` — pagination
- `sort` — format `"field:direction"` (vd: `price:asc`)
- `search` — tìm theo name + description (case-insensitive)
- `minPrice`, `maxPrice` — khoảng giá
- `isFeatured` — boolean
- `status` — mặc định `ACTIVE` cho public API

### Bước kiểm thử thủ công

1. **Truy cập** `http://localhost:8080/category/nhan` (hoặc slug danh mục có trong DB)
2. **Xác nhận** breadcrumb hiển thị: Trang chủ → Tên danh mục
3. **Xác nhận** grid hiển thị sản phẩm (tối đa 24/trang)
4. **Thay đổi sort** → "Giá: Thấp → Cao" → Xác nhận sản phẩm sắp xếp lại
5. **Thay đổi sort** → "Mới nhất" → Xác nhận thứ tự thay đổi
6. **Hover vào product card** → Xác nhận ảnh phụ hiện lên
7. **Click vào sản phẩm** → Chuyển đến trang chi tiết
8. **Nếu có nhiều hơn 24 sản phẩm**: Click pagination → Xác nhận chuyển trang + scroll to top
9. **Truy cập slug không tồn tại** → Xác nhận empty state

---

## 2.3 Chi tiết sản phẩm (Product Detail)

### Workflow lý thuyết

```
Người dùng truy cập /product/:slug
       │
       ▼
[ProductDetail.tsx] useProduct(slug)
       │
       ▼
GET /api/products/slug/:slug
       │
       ▼
[Backend] getProductBySlug():
  - Tìm product theo slug
  - Include: images (ordered by displayOrder), category, brand
  - Tính averageRating & totalReviews từ reviews
       │
       ▼
[Frontend] Render layout 2 cột:
  ┌──────────────────┬──────────────────┐
  │ ProductImage     │ ProductInfo      │
  │ Gallery (sticky) │ (sticky)         │
  │                  │ - Tên, giá       │
  │                  │ - Chọn material  │
  │                  │ - Chọn size      │
  │                  │ - Số lượng       │
  │                  │ - Add to Cart    │
  └──────────────────┴──────────────────┘
  │ ProductDescription (full width)     │
  │ - Mô tả                            │
  │ - Chi tiết sản phẩm                │
  │ - Bảo quản & Vệ sinh              │
  │ - Đánh giá từ khách hàng          │
  └─────────────────────────────────────┘

[ProductDetail.tsx] useRelatedProducts(slug)
       │
       ▼
GET /api/products/related/:slug
       │
       ▼
[Frontend] RelatedProductsGrid — grid sản phẩm liên quan
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/ProductDetail.tsx` | Layout 2 cột, breadcrumb, skeleton loading |
| Frontend Component | `src/components/product/ProductImageGallery.tsx` | Gallery ảnh + zoom modal + touch swipe |
| Frontend Component | `src/components/product/ProductInfo.tsx` | Thông tin SP, chọn options, add to cart |
| Frontend Component | `src/components/product/ProductDescription.tsx` | Accordion: mô tả, chi tiết, bảo quản, đánh giá |
| Frontend Component | `src/components/product/RelatedProductsGrid.tsx` | Grid sản phẩm liên quan |
| Frontend Hook | `src/hooks/useProductQueries.ts` | `useProduct()`, `useRelatedProducts()` |
| Frontend Service | `src/services/productService.ts` | `getProductBySlug()`, `getRelatedProducts()` |
| Frontend Cloudinary | `src/lib/cloudinary.ts` | Image transform presets (detail, zoom) |
| Frontend Store | `src/stores/cartStore.ts` | `addItem()` — thêm vào giỏ hàng |
| Backend Route | `backend/src/routes/productRoute.ts` | `GET /slug/:slug`, `GET /related/:slug` |
| Backend Service | `backend/src/services/productService.ts` | `getProductBySlug()`, `getRelatedProducts()` |

### Giải thích code

#### Frontend: ProductDetail Page (`ProductDetail.tsx`)

```typescript
const { slug } = useParams();                                // URL: /product/:slug
const { data: product, isLoading } = useProduct(slug);
const { data: relatedProducts } = useRelatedProducts(slug);

// Breadcrumb: Trang chủ → Category → Product Name
<Breadcrumb>
  <BreadcrumbItem><Link to="/">Trang chủ</Link></BreadcrumbItem>
  <BreadcrumbItem><Link to={`/category/${category.slug}`}>{category.name}</Link></BreadcrumbItem>
  <BreadcrumbItem>{product.name}</BreadcrumbItem>
</Breadcrumb>
```

#### Frontend: Image Gallery (`ProductImageGallery.tsx`)

- **Desktop**: Thumbnail strip (trái) + ảnh chính (phải)
- **Mobile**: Single image + dots indicator
- **Zoom modal**: Click ảnh → mở dialog fullscreen
- **Touch swipe**: Detect left/right swipe (min 50px) → chuyển ảnh
- Images sorted by `displayOrder`
- Fallback `/placeholder.svg` nếu không có ảnh

```typescript
// Touch swipe detection
const handleTouchEnd = () => {
  const diff = touchStart - touchEnd;
  if (Math.abs(diff) > 50) {
    diff > 0 ? nextImage() : prevImage();
  }
};
```

#### Frontend: ProductInfo (`ProductInfo.tsx`)

**State quản lý:**
```typescript
const [quantity, setQuantity] = useState(1);
const [selectedMetal, setSelectedMetal] = useState('14K Gold');
const [selectedSize, setSelectedSize] = useState('');
```

**Material selector** — 3 options cố định:
- 14K Gold (vàng)
- White Gold (trắng)
- Rose Gold (hồng)

**Size selector** — dựa trên category slug:
```typescript
function getSizesForCategory(slug: string) {
  if (slug includes 'nhan')     → [3, 3.5, 4, ..., 9]       // rings
  if (slug includes 'vong-tay') → ['6.5"', '7"', ..., '8"'] // bracelets
  if (slug includes 'day-chuyen') → ['16"', '18"', ..., '24"'] // necklaces
  return [];  // bông tai không có size
}
```

**Add to Cart:**
```typescript
const handleAddToCart = () => {
  cartStore.addItem({
    productId: product.id,
    name: product.name,
    price: product.discountPrice || product.price,
    quantity,
    image: primaryImage.url,
    selectedMetal,
    selectedSize,
  });
  toast({ title: "Đã thêm vào giỏ hàng" });
};
```

#### Frontend: ProductDescription (`ProductDescription.tsx`)

Accordion 4 phần:
1. **Mô tả** — `product.description` (text)
2. **Chi tiết sản phẩm** — SKU, material, color, weight, category, brand
3. **Bảo quản & Vệ sinh** — Hướng dẫn bảo quản trang sức (hardcoded)
4. **Đánh giá từ khách hàng** — ReviewProduct form + danh sách đánh giá (stars + comment)

#### Backend: Get Product By Slug

```typescript
async getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { displayOrder: 'asc' } },
      category: true,
      brand: true,
      reviews: { select: { rating: true } },
    },
  });

  // Tính trung bình đánh giá
  const ratings = product.reviews.map(r => r.rating);
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  return {
    ...product,
    averageRating: Math.round(avg * 10) / 10,
    totalReviews: ratings.length,
  };
}
```

#### Backend: Related Products

```typescript
async getRelatedProducts(slug: string, limit = 8) {
  const product = await prisma.product.findUnique({ where: { slug } });
  return prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      status: 'ACTIVE',
    },
    take: limit,
  });
}
```

#### Database Schema (Product)

```prisma
model Product {
  id               String         @id @default(cuid())
  name             String
  slug             String         @unique
  description      String?
  price            Decimal(12, 2)
  discountPrice    Decimal(12, 2)?
  sku              String?        @unique
  stockQuantity    Int            @default(0)
  material         String?
  color            String?
  weight           Decimal(8, 2)?
  status           ProductStatus  @default(DRAFT)
  isFeatured       Boolean        @default(false)
  images           ProductImage[]
  reviews          Review[]
  category         Category       @relation(fields: [categoryId])
  brand            Brand?         @relation(fields: [brandId])
}

model ProductImage {
  id           String  @id @default(cuid())
  productId    String
  url          String
  publicId     String?        // Cloudinary public ID
  altText      String?
  isPrimary    Boolean @default(false)
  displayOrder Int     @default(0)
}

model Review {
  id                 String  @id @default(cuid())
  productId          String
  userId             String
  rating             Int                    // 1-5
  comment            String?
  isVerifiedPurchase Boolean
  @@unique([productId, userId])            // 1 review/user/product
}
```

### Bước kiểm thử thủ công

1. **Truy cập** `http://localhost:8080/product/{slug}` (dùng slug từ DB seed)
2. **Xác nhận breadcrumb**: Trang chủ → Tên danh mục → Tên sản phẩm
3. **Image Gallery:**
   - Click thumbnail (desktop) → Ảnh chính thay đổi
   - Swipe (mobile) → Chuyển ảnh
   - Click ảnh chính → Zoom modal mở
4. **Product Info:**
   - Xác nhận tên, giá, mô tả ngắn hiển thị
   - Chọn material (14K Gold, White Gold, Rose Gold) → Xác nhận highlight
   - Chọn size (nếu có) → Xác nhận highlight
   - Tăng/giảm số lượng → Xác nhận giới hạn 1 ≤ qty ≤ stockQuantity
   - Nhấn "Thêm vào giỏ hàng" → Xác nhận toast + cart count tăng
5. **Product Description (Accordion):**
   - Mở "Mô tả" → Xác nhận nội dung
   - Mở "Chi tiết sản phẩm" → Xác nhận SKU, material, brand
   - Mở "Đánh giá" → Xác nhận danh sách review (nếu có)
6. **Related Products:**
   - Scroll xuống → Xác nhận grid "Có thể bạn cũng thích"
   - Xác nhận sản phẩm cùng danh mục, không bao gồm sản phẩm đang xem
   - Click sản phẩm liên quan → Chuyển đến product detail mới
7. **Sản phẩm hết hàng** (stockQuantity=0): Nút "Thêm vào giỏ hàng" bị disable
8. **Slug không tồn tại** → Hiển thị "Không tìm thấy sản phẩm"

---

## 2.4 Tìm kiếm sản phẩm (Search)

### Workflow lý thuyết

```
Người dùng nhập từ khóa vào thanh tìm kiếm (Header)
       │
       ▼
Navigate đến /search?q={keyword}
       │
       ▼
[SearchResults.tsx] Đọc query param "q"
       │
       ▼
useProducts({ search: q, page, limit: 12, ...filters })
       │
       ▼
GET /api/products?search=keyword&page=1&limit=12&categoryId=...&sort=...
       │
       ▼
[Backend] listProducts() → OR search trên name + description (case-insensitive)
       │
       ▼
[Frontend] Render:
  ┌──────────────┬──────────────────────┐
  │ FilterPanel  │ Search Results Grid  │
  │ (sidebar)    │ - Result count       │
  │ - Categories │ - Sort dropdown      │
  │ - Price      │ - Product cards      │
  │ - Materials  │ - Pagination         │
  │ - Brands     │                      │
  └──────────────┴──────────────────────┘
```

### File liên quan

| Layer | File | Vai trò |
|-------|------|---------|
| Frontend Page | `src/pages/SearchResults.tsx` | Trang kết quả tìm kiếm + bộ lọc |
| Frontend Component | `src/components/header/SearchAutocomplete.tsx` | Thanh tìm kiếm trong header |
| Frontend Hook | `src/hooks/useProductQueries.ts` | `useProducts()`, `useCategories()`, `useBrands()` |
| Frontend Service | `src/services/productService.ts` | `getProducts()` |
| Backend Service | `backend/src/services/productService.ts` | `listProducts()` — search + filter logic |

### Giải thích code

#### Frontend: SearchResults Page (`SearchResults.tsx`)

```typescript
const [searchParams] = useSearchParams();
const query = searchParams.get('q') || '';

const [filters, setFilters] = useState({
  categories: [],
  priceRange: [0, 5_000_000],
  materials: [],
  brands: [],
});
const [sortBy, setSortBy] = useState('featured');
const [page, setPage] = useState(1);

// Resolve filter names → API IDs
const { data: categories } = useCategories();
const { data: brands } = useBrands();
const categoryId = filters.categories
  .map(name => categories?.find(c => c.name === name)?.id)
  .filter(Boolean)
  .join('|');

const { data, isLoading } = useProducts({
  search: query,
  page,
  limit: 12,
  categoryId: categoryId || undefined,
  brandId: brandId || undefined,
  minPrice: filters.priceRange[0] || undefined,
  maxPrice: filters.priceRange[1] < 5_000_000 ? filters.priceRange[1] : undefined,
  sort: sortMap[sortBy],
});
```

**Keyword highlighting**: Tên sản phẩm highlight từ khóa tìm kiếm:
```typescript
const highlightKeyword = (text: string, keyword: string) => {
  const parts = text.split(new RegExp(`(${keyword})`, 'gi'));
  return parts.map(part =>
    part.toLowerCase() === keyword.toLowerCase()
      ? <mark>{part}</mark>
      : part
  );
};
```

**FilterPanel** — Accordion filters:
- Categories: checkbox list
- Price range: slider [0 - 5,000,000 VND]
- Materials: checkbox list
- Brands: checkbox list

**Mobile**: Filters hiển thị trong Sheet (slide-in panel).

#### Backend: Search Query

```typescript
// OR search trên name + description
where: {
  status: 'ACTIVE',
  OR: [
    { name: { contains: search, mode: 'insensitive' } },
    { description: { contains: search, mode: 'insensitive' } },
  ],
  // + category, brand, price filters
}
```

### Bước kiểm thử thủ công

1. **Nhập từ khóa** trong thanh tìm kiếm (vd: "vàng", "bạc", "nhẫn")
2. **Xác nhận** chuyển đến `/search?q=...`
3. **Xác nhận** số kết quả hiển thị đúng
4. **Xác nhận** keyword được highlight trong tên sản phẩm
5. **Thay đổi sort** → "Giá: Thấp → Cao" → Xác nhận thứ tự
6. **Áp dụng filter category** → Xác nhận kết quả lọc đúng
7. **Áp dụng filter giá** → Kéo slider → Xác nhận sản phẩm trong khoảng giá
8. **Test trên mobile**: Nhấn icon filter → Sheet mở ra → Áp dụng filter
9. **Từ khóa không có kết quả** → Xác nhận empty state + suggestion chips
10. **Pagination**: Nếu > 12 kết quả → Click chuyển trang

---

## Phụ lục: Tài khoản test (Seed Data)

| Vai trò | Username | Password | Ghi chú |
|---------|----------|----------|---------|
| Admin | `admin` | `admin123` | Truy cập được admin panel `/admin` |
| Customer | `customer1` | `customer123` | Tài khoản khách hàng thường |

## Phụ lục: API Endpoints tổng hợp

### Auth Endpoints

| Method | Endpoint | Auth | Mô tả |
|--------|----------|------|--------|
| POST | `/api/auth/signup` | Public | Đăng ký |
| POST | `/api/auth/signin` | Public | Đăng nhập |
| POST | `/api/auth/logout` | Public | Đăng xuất |
| POST | `/api/auth/refresh-token` | Cookie | Refresh access token |
| POST | `/api/auth/forgot-password` | Public (rate limited) | Yêu cầu reset password |
| POST | `/api/auth/reset-password` | Public | Đặt lại mật khẩu |
| POST | `/api/auth/verify-email` | Public | Xác minh email |
| GET | `/api/auth/me` | JWT | Lấy thông tin user |
| POST | `/api/auth/resend-verification` | JWT (rate limited) | Gửi lại email xác minh |

### Product Endpoints

| Method | Endpoint | Auth | Mô tả |
|--------|----------|------|--------|
| GET | `/api/products` | Public | Danh sách sản phẩm (filter + paginate) |
| GET | `/api/products/slug/:slug` | Public | Chi tiết sản phẩm theo slug |
| GET | `/api/products/related/:slug` | Public | Sản phẩm liên quan |
| GET | `/api/products/admin` | ADMIN/STAFF | Danh sách admin (bao gồm DRAFT, INACTIVE) |
| GET | `/api/products/:id` | ADMIN/STAFF | Chi tiết theo ID |
| POST | `/api/products` | ADMIN/STAFF | Tạo sản phẩm mới |
| PUT | `/api/products/:id` | ADMIN/STAFF | Cập nhật sản phẩm |
| DELETE | `/api/products/:id` | ADMIN | Xóa sản phẩm (soft delete) |

## Phụ lục: Các vấn đề đã biết

1. **FilterSortBar** trên trang Category: UI filter hiển thị nhưng onChange handlers chưa được kết nối — chỉ sort hoạt động
2. **Material selector** trong ProductInfo: hardcoded 3 loại vàng, không lấy từ dữ liệu sản phẩm
3. **Size options**: dựa trên category slug pattern matching — có thể fragile nếu slug thay đổi
4. **Route param naming**: URL dùng `:productId` nhưng thực tế truyền slug
5. **Email verification**: không bắt buộc — user có thể mua hàng mà không cần xác minh
6. **`/signin` endpoint**: không có rate limiting (có thể brute force)
