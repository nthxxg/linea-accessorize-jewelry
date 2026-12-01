# Cơ chế Pre-fill Email từ Username

> Tài liệu giải thích kỹ thuật cho báo cáo capstone — trả lời câu hỏi: **"Vì sao hệ thống biết được email của tôi chỉ từ username, dù tôi chưa nhập email lần nào trên trình duyệt mới?"**

---

## 1. Vấn đề đặt ra

### Kịch bản thực tế (user gặp)

1. Người dùng **đăng ký** tài khoản tại Linea Jewelry, điền đầy đủ `username`, `email`, `password`.
2. Sau khi đăng ký, hệ thống yêu cầu "kiểm tra email để xác minh".
3. Người dùng **đóng toàn bộ tab**, không click vào link xác minh.
4. Người dùng **mở một trình duyệt khác** (ví dụ: Chrome thay vì Safari) — trình duyệt này chưa từng mở trang web Linea Jewelry, không có cookie, localStorage, history gì cả.
5. Người dùng truy cập `/dang-nhap`, nhập **chỉ username** + password → bấm "Đăng nhập".
6. Giao diện hiển thị banner: *"Email m\*\*\*\*\*\*\*\*\*\*\*\*\*k@gmail.com chưa được xác minh..."*.
7. Người dùng bấm link **"Chưa nhận được email xác minh?"** → trình duyệt chuyển sang trang `/xac-thuc-email`.
8. **Điều kỳ lạ:** ô email trên trang verify-email **đã được điền sẵn đúng email** mà người dùng đăng ký trước đó.

### Câu hỏi trọng tâm

> Hệ thống "bắt" được email từ username bằng cách nào? Có phải username chính là email không, hay có một cơ chế nào khác?

---

## 2. Trả lời ngắn gọn (TL;DR)

**Hệ thống KHÔNG suy ra email từ username**. `username` và `email` là **hai trường khác nhau** trong cùng một bản ghi `User` ở database. Quy trình thực chất:

1. **Backend tự lookup** bản ghi User theo `username` (vì `username` là UNIQUE).
2. Trên bản ghi đó đã có sẵn trường `email` → backend đọc trực tiếp.
3. Backend **đính kèm email** vào response error (gói trong field `meta`) khi trả về lỗi 403 "Email chưa xác minh".
4. **Frontend nhận email** từ response, lưu vào React state.
5. Khi người dùng click link "Chưa nhận được email xác minh?", frontend **truyền email qua React Router navigation state** sang trang verify.
6. Trang verify đọc email từ navigation state → pre-fill vào ô input.

Tóm lại: **email được "chuyển tay" từ database → backend → response → frontend → navigation state → form input.** Không có magic, chỉ là truyền dữ liệu qua các tầng.

---

## 3. Cơ sở dữ liệu — Vì sao một bản ghi chứa cả username lẫn email

### Schema model `User`

File: `backend/prisma/schema.prisma:175-200`

```prisma
model User {
  id                String      @id @default(cuid())
  email             String      @unique     // ← Trường email
  username          String      @unique     // ← Trường username
  passwordHash      String
  firstName         String
  lastName          String
  phone             String?
  role              Role        @default(CUSTOMER)
  isActive          Boolean     @default(true)
  emailVerifiedAt   DateTime?              // ← Thời điểm verify (null = chưa verify)
  // ... relations khác
}
```

### Diễn giải

- **Một user = một row** trong bảng `users` (trong PostgreSQL).
- Row đó có **cả `email`, `username`, `passwordHash`, `emailVerifiedAt`** cùng nhiều trường khác.
- Cả `email` và `username` đều được đánh dấu `@unique` → DB tự tạo INDEX để lookup nhanh, và đảm bảo không có 2 user trùng email hoặc trùng username.

### So sánh dễ hiểu (cho giảng viên)

Coi bảng `users` như **sổ hộ khẩu**:

| ID    | Họ tên       | Số CMND (username) | Số điện thoại (email)     | Đã xác minh? |
|-------|--------------|--------------------|-----------------------------|--------------|
| cuid1 | Nguyễn Văn A | `mista`            | `mista@gmail.com`           | Chưa         |
| cuid2 | Trần Thị B   | `thuyhoa`          | `thuyhoa@gmail.com`         | Rồi          |

Biết "số CMND" (`username = mista`) → tra dòng → ra "số điện thoại" (`email = mista@gmail.com`). Không cần JOIN bảng nào khác, không cần API ngoài.

### Vì sao không gộp username = email?

Một số ứng dụng (Gmail, Facebook) dùng email làm username luôn. Linea Jewelry **tách riêng** để:

- Cho phép username ngắn dễ nhớ (`mista`) thay vì bắt gõ email dài (`thongdatng201@gmail.com`).
- Người dùng có thể đổi email mà giữ nguyên username (ID đăng nhập không đổi).
- Username có thể chứa ký tự đặc biệt theo quy ước riêng, email thì theo chuẩn RFC.

---

## 4. Luồng dữ liệu chi tiết — 7 bước

```
[Trình duyệt mới]            [Frontend React]              [Backend Express]                 [PostgreSQL]
       │                            │                              │                              │
   ① Gõ username+password →        │                              │                              │
       │                            │  ② POST /api/auth/signin     │                              │
       │                            │  body: {username, password}  │                              │
       │                            │ ─────────────────────────→   │                              │
       │                            │                              │  ③ findUnique({username})    │
       │                            │                              │ ───────────────────────────→ │
       │                            │                              │ ← {id,email,emailVerifiedAt} │
       │                            │                              │                              │
       │                            │                              │  ④ password match? ✓         │
       │                            │                              │     emailVerifiedAt = null   │
       │                            │                              │     → throw 403 EMAIL_NOT_   │
       │                            │                              │       VERIFIED, meta={email} │
       │                            │                              │                              │
       │                            │  ⑤ HTTP 403 + JSON body      │                              │
       │                            │  {meta:{email, maskedEmail}} │                              │
       │                            │ ←─────────────────────────   │                              │
       │                            │  Frontend lưu vào state      │                              │
       │  Banner hiển thị maskedEmail                              │                              │
       │ ← UI hiện banner amber     │                              │                              │
       │                            │                              │                              │
   ⑥ Click "Chưa nhận được..." →   │                              │                              │
       │                            │  navigate('/xac-thuc-email', │                              │
       │                            │     { state: { email }})     │                              │
       │                            │                              │                              │
   ⑦ Trang verify-email mount →    │                              │                              │
       │                            │  emailFromState =            │                              │
       │                            │   location.state.email       │                              │
       │                            │  useState(emailFromState)    │                              │
       │ ← Input đã pre-fill email  │                              │                              │
       │                            │                              │                              │
```

Mỗi bước được giải thích chi tiết kèm code thật:

### Bước ① + ②: Frontend gửi signin

File: `src/components/auth/signin-form.tsx:49-78`

```tsx
const onSubmit = async (data: SignInFormValues) => {
  try {
    setSignInError(null);
    await login({ username: data.username, password: data.password });
    // ... nếu thành công thì navigate về home
  } catch (error) {
    // ... xử lý lỗi (xem bước ⑤)
  }
};
```

Trong store (`useAuthStore`), `login()` cuối cùng gọi `authService.signin()` → request:

```http
POST /api/auth/signin HTTP/1.1
Content-Type: application/json

{ "username": "mista", "password": "********" }
```

**Lưu ý**: request **chỉ có username + password**, KHÔNG có email. Người dùng không gõ email trên trình duyệt mới này.

### Bước ③: Backend lookup database theo username

File: `backend/src/services/authService.ts:107-111`

```ts
export const signin = async (username: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) {
    throw ApiError.unauthorized('Thông tin đăng nhập không chính xác', {
      code: ErrorCode.INVALID_CREDENTIALS,
    });
  }
  // ...
}
```

Prisma sinh ra SQL tương đương:

```sql
SELECT id, email, username, "passwordHash", "firstName", "lastName",
       "emailVerifiedAt", "isActive", ...
FROM users
WHERE username = $1
LIMIT 1;
```

Database trả về **cả row** (tất cả các cột, bao gồm `email`) cho object `user` trong code Node.js. **Đây là điểm mấu chốt**: chỉ với 1 query, backend đã có sẵn email trong tay.

### Bước ④: Backend kiểm tra trạng thái verify

File: `backend/src/services/authService.ts:131-153`

```ts
if (!user.emailVerifiedAt) {
  // (Nếu chưa có token còn hạn thì tạo token mới — đã handle ở đây.)
  const existingToken = await prisma.emailVerificationToken.findFirst({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!existingToken) {
    const newToken = generateSecureToken();
    await prisma.emailVerificationToken.create({
      data: {
        tokenHash: hashToken(newToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    const template = emailVerificationEmail(newToken);
    sendEmail({ to: user.email, ...template }).catch(console.error);
  }

  throw ApiError.forbidden('Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn.', {
    code: ErrorCode.EMAIL_NOT_VERIFIED,
    meta: {
      email: user.email,                       // ← Full email
      maskedEmail: maskEmail(user.email),      // ← Bản che hiển thị
    },
  });
}
```

**`ApiError` là class lỗi tùy biến của dự án** (`backend/src/utils/ApiError.ts`) cho phép gắn thêm `meta` — một object tự do để truyền thêm dữ liệu kèm lỗi.

**Tại sao trả 2 phiên bản email?**

- `email`: bản đầy đủ — frontend cần để gọi resend verification (đã verify password OK, được phép biết).
- `maskedEmail` (`m*************k@gmail.com`): bản che bớt — chỉ để **hiển thị** trên banner. Tránh "shoulder-surfing" (người đứng sau lưng đọc lén email).

Hàm `maskEmail()` ở `backend/src/services/authService.ts:62`:

```ts
export const maskEmail = (email: string): string => {
  // Giữ ký tự đầu + ký tự cuối của local-part, che ở giữa.
  // Ví dụ: "mista@gmail.com" → "m***a@gmail.com"
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0]}*@${domain}`;
  return `${local[0]}${'*'.repeat(local.length - 2)}${local[local.length - 1]}@${domain}`;
};
```

### Bước ⑤: Error middleware đóng gói response

File: `backend/src/middlewares/errorHandler.ts:14-20`

```ts
if (err instanceof ApiError) {
  return res.status(err.statusCode).json({
    success: false,
    message: err.message,
    ...(err.code && { code: err.code }),
    ...(err.meta && { meta: err.meta }),       // ← Đây! meta được spread vào response
  });
}
```

Kết quả là HTTP response:

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "success": false,
  "message": "Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn.",
  "code": "EMAIL_NOT_VERIFIED",
  "meta": {
    "email": "mista@gmail.com",
    "maskedEmail": "m***a@gmail.com"
  }
}
```

### Bước ⑤ (tiếp): Frontend nhận và lưu vào React state

File: `src/components/auth/signin-form.tsx:60-69`

```tsx
if (axios.isAxiosError(error) && error.response?.status === 403) {
  const code = getErrorCode(error);
  const meta = getErrorMeta<{ email: string; maskedEmail: string }>(error);
  if (code === 'EMAIL_NOT_VERIFIED' && meta?.email && meta?.maskedEmail) {
    setSignInError({
      kind: 'unverified',
      email: meta.email,            // ← Lưu email đầy đủ vào state
      maskedEmail: meta.maskedEmail,
    });
    return;
  }
}
```

`getErrorMeta` (file `src/services/apiClient.ts:186-191`) chỉ là helper trích `error.response.data.meta` từ Axios error. Frontend không gọi thêm API nào — toàn bộ dữ liệu đã có sẵn trong response 403.

**Sau bước này**: React component `SignInForm` đang giữ `signInError.email = "mista@gmail.com"` trong state.

### Bước ⑥: Click link → navigate kèm state

File: `src/components/auth/signin-form.tsx` (vùng "Chưa nhận được email xác minh?")

```tsx
<button
  type="button"
  onClick={() => {
    const stateEmail =
      signInError?.kind === 'unverified' ? signInError.email : undefined;
    navigate(
      '/xac-thuc-email',
      stateEmail ? { state: { email: stateEmail } } : undefined,
    );
  }}
  className="underline underline-offset-4 text-muted-foreground bg-transparent"
>
  {t('signin.verifyEmailHint')}
</button>
```

**Điểm kỹ thuật quan trọng**: `navigate('/xac-thuc-email', { state: { email } })` của React Router **không truyền email qua URL** (URL chỉ là `/xac-thuc-email`, không có `?email=...`). Email được lưu trong **History API state** của trình duyệt — một slot dữ liệu kín, không hiện trên thanh địa chỉ, không log vào browser history search index, không bị HTTP referer leak.

### Bước ⑦: Trang verify-email đọc state và pre-fill

File: `src/pages/VerifyEmail.tsx:34, 44`

```tsx
const emailFromState = (location.state as { email?: string } | null)?.email ?? '';
// ...
const [emailInput, setEmailInput] = useState(emailFromState);
```

`useLocation()` (hook của React Router) trả về object `location` có thuộc tính `state` chính là `{ email: "mista@gmail.com" }` mà bước ⑥ vừa truyền. `useState(emailFromState)` khởi tạo state input với giá trị này → input render ra HTML đã có `value="mista@gmail.com"` → người dùng thấy email pre-fill.

`ResendForm` (defined trong cùng file, lines 96-133) là closure tham chiếu cùng biến `emailInput` ở outer scope → form tự động hiển thị email mà không cần truyền prop.

---

## 5. Vì sao không truyền email qua URL `?email=...`?

Phương án "tệ" sẽ là: `navigate('/xac-thuc-email?email=mista@gmail.com')`. Bị từ chối vì:

1. **Browser history leak**: URL được lưu vào history của trình duyệt — ai mở trình duyệt sau đó (máy chung) có thể thấy email user khác.
2. **Referer header**: nếu trang verify có link sang trang khác (ví dụ Google Analytics), URL chứa email sẽ bị gửi qua HTTP referer → email leak ra bên thứ ba.
3. **Server logs**: web server (nginx, etc.) thường log toàn bộ URL truy cập → email lưu vĩnh viễn trong log file → tăng nguy cơ rò rỉ.
4. **Anti-enumeration**: nếu URL show email, attacker có thể thử nhiều username + đọc email từ URL → harvest danh sách email user.

**Navigation state** thì:
- Không xuất hiện trên thanh địa chỉ.
- Chỉ tồn tại trong RAM của tab hiện tại — F5 reload thì mất (đây là chấp nhận được: user reload thì gõ lại).
- Không bị server log, không bị referer.

---

## 6. Trade-off của thiết kế hiện tại

### Ưu điểm

- **UX mượt**: user gõ username (cái đã nhớ) → vẫn lấy được email đăng ký dù trình duyệt mới, không cần copy-paste từ email confirmation.
- **Single source of truth**: email lưu duy nhất ở database. Không cần đồng bộ localStorage/cookie ở client.
- **Tiết kiệm round trip**: 1 request signin đã trả đủ email, không cần API thứ 2 "get-email-by-username".
- **Idempotent**: user có thể signin lại nhiều lần, mỗi lần đều nhận đúng email — không phụ thuộc state trình duyệt.

### Nhược điểm / Rủi ro

- **Trả email khi đúng password + chưa verify**: client biết được email user. Đây là **quyết định có ý thức**: vì user đã chứng minh quyền sở hữu (đúng password), trả email là chấp nhận được. Tuy nhiên:
  - Nếu password bị leak (ví dụ user dùng password yếu, bị brute-force), attacker đăng nhập được → thấy email.
  - **Phòng vệ**: rate-limit signin endpoint (10 requests / 15 phút) qua `signinRateLimiter` (`backend/src/middlewares/rateLimiter.ts`). **Bắt buộc bật ở production** (`RATE_LIMIT_ENABLED=true`).
- **Email leak nhẹ qua banner**: dù dùng `maskedEmail`, vẫn lộ domain (`@gmail.com`) và 2 ký tự đầu/cuối. Đủ thông tin để attacker đoán email đầy đủ trong nhiều trường hợp.
  - **Phòng vệ**: nếu cần kỹ hơn, có thể yêu cầu OTP qua SĐT trước khi reveal email (như Shopee).
- **Navigation state mất khi reload**: nếu user vô tình F5 trang verify → form trống → phải nhập email. Đây là trade-off chấp nhận được: vẫn còn fallback (input form), không phải dead-end.

### So sánh với hệ thống thực tế

| Hệ thống    | Cách "tìm email" khi user gõ username sai/chưa verify | Trade-off |
|-------------|--------------------------------------------------------|-----------|
| **Linea Jewelry (dự án này)** | Trả full email qua `meta` khi password đúng → frontend pre-fill | UX tốt, security cấp trung |
| **Shopee** | Yêu cầu OTP qua SĐT để verify rồi mới reveal email | Security cao, UX rườm rà |
| **Tiki** | Không pre-fill, user phải vào hộp thư tự click email confirmation | Security cao, UX trung bình |
| **GitHub** | Hiển thị "We sent a verification email" không show địa chỉ | Security rất cao, UX hơi mù mờ |

---

## 7. Câu hỏi giảng viên có thể hỏi & câu trả lời gợi ý

### Q1: "Sao không lưu email vào localStorage sau khi đăng ký, đỡ phải gọi backend?"

> Localstorage chỉ tồn tại trên một browser cụ thể. Trong scenario này user **mở trình duyệt khác** → localStorage rỗng. Database là nơi DUY NHẤT đáng tin cậy để lookup email theo username.

### Q2: "Sao không dùng JWT lưu email rồi đọc client-side?"

> JWT (access token) chỉ được cấp sau khi đăng nhập THÀNH CÔNG. Trong scenario này user chưa verify email → backend trả 403 → KHÔNG cấp JWT. Client không có gì để decode.

### Q3: "Username có thể chính là email không? Tại sao tách riêng?"

> Có thể (Gmail, Facebook làm vậy). Linea Jewelry tách riêng để:
> - User có thể đổi email mà không đổi ID đăng nhập.
> - Username có thể ngắn, dễ nhớ, không nhất thiết là email hợp lệ.
> - Linh hoạt cho admin tạo tài khoản nội bộ (`admin`, `staff01`, ...) không cần email cá nhân.

### Q4: "Nếu user đăng ký nhưng chưa nhập email thật (gõ email rác) thì sao?"

> Backend vẫn lưu email rác đó. Resend verification gửi vào email rác → user không nhận được. Đây là **vấn đề ngoài luồng** — cần feature "Đổi email đăng ký" để xử lý (ngoài scope tài liệu này).

### Q5: "Nếu DB scale ra 2 region (replica đọc, master ghi) thì còn đúng không?"

> Vẫn đúng. `prisma.user.findUnique` chạy trên replica có cùng schema, miễn là dữ liệu user đã đồng bộ từ master. Nếu race condition (vừa đăng ký xong, replica chưa kịp sync) → user nhận `INVALID_CREDENTIALS` → user thử lại. Edge case hiếm, không phá design.

### Q6: "Có thể attacker enumerate email bằng cách thử nhiều username không?"

> Có thể, nhưng phải biết password đúng cho mỗi username (vì backend chỉ trả meta khi password match). Brute-force password bị chặn bởi `signinRateLimiter` (10 req / 15 phút / IP) → attacker chỉ thử được rất ít trước khi bị rate-limit. **Rủi ro thấp ở production** miễn là không tắt rate-limit.

### Q7: "React Router navigation state có gì khác React Context hay Redux?"

> Navigation state là **một slot riêng** trên History API (`window.history.state.usr`). Chỉ tồn tại trong tab hiện tại, không cần Provider bao quanh, không chia sẻ giữa các component xa xôi. Phù hợp cho **data chỉ liên quan tới 1 lần điều hướng** (như email pre-fill này) — không cần đẩy lên global state.

---

## 8. Tóm tắt một câu cho slide báo cáo

> **"Hệ thống không suy ra email từ username — backend tự đọc cả hai trường nằm trong cùng một bản ghi User của database (cả `email` và `username` đều `@unique`), rồi đính kèm email vào `meta` của error response 403 EMAIL_NOT_VERIFIED. Frontend lưu vào React state, sau đó truyền qua React Router navigation state (không qua URL) để pre-fill ô input trên trang verify-email."**

---

## 9. Đường dẫn nhanh tới code (cho người đọc verify)

| Bước | File | Vị trí |
|------|------|--------|
| Schema User có email + username @unique | `backend/prisma/schema.prisma` | dòng 175-200 |
| Hàm signin lookup theo username | `backend/src/services/authService.ts` | dòng 107-111 |
| Chỗ throw 403 kèm meta.email | `backend/src/services/authService.ts` | dòng 131-153 |
| Hàm `maskEmail()` che email hiển thị | `backend/src/services/authService.ts` | dòng 62 |
| Class `ApiError` chứa field meta | `backend/src/utils/ApiError.ts` | dòng 3, 9, 15 |
| Error middleware spread meta vào response | `backend/src/middlewares/errorHandler.ts` | dòng 14-20 |
| Frontend bắt error & lưu state | `src/components/auth/signin-form.tsx` | dòng 60-69 |
| Link "Chưa nhận được email xác minh?" với navigate state | `src/components/auth/signin-form.tsx` | vùng link cuối form |
| Trang verify đọc state pre-fill | `src/pages/VerifyEmail.tsx` | dòng 34, 44 |
| Helper `getErrorMeta` ở frontend | `src/services/apiClient.ts` | dòng 186-191 |

---

## 10. Edge cases & xử lý

| Tình huống | Hành vi | Lý do |
|-----------|---------|-------|
| User gõ SAI username (không có trong DB) | Backend trả 401 `INVALID_CREDENTIALS`, KHÔNG có `meta.email` | Tránh leak: "username này tồn tại nhưng password sai" vs "username không tồn tại" → cùng response |
| User gõ ĐÚNG username + SAI password | Tương tự trên: 401 không meta | Như trên |
| User gõ ĐÚNG cả username + password, đã verify rồi | 200 OK, cấp JWT, login bình thường | Không vào nhánh `if (!user.emailVerifiedAt)` |
| User gõ ĐÚNG cả 2, chưa verify | 403 + meta.email | Đây là nhánh tài liệu này mô tả |
| User F5 reload trang `/xac-thuc-email` sau khi vừa navigate | Navigation state biến mất → trang hiện form rỗng (status `needs-email`) | History API state không persist qua reload — fallback an toàn |
| User vào trực tiếp `/xac-thuc-email` (không qua signin) | Form rỗng → user tự nhập email | Bình thường, không phải bug |

---

**End of document.** Tài liệu này không thay đổi code; chỉ giải thích cơ chế hiện có để phục vụ báo cáo capstone.
