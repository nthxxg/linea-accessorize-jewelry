# 30 — Auth JWT Flow (TỐI QUAN TRỌNG)

> 🎯 **Mục tiêu:** Sau khi đọc xong, bạn vẽ được trên giấy toàn bộ flow đăng ký, xác thực email, đăng nhập, refresh token, và bảo vệ route — không nhìn file.
>
> 🔥 **Đây là chủ đề CHẮC CHẮN BỊ HỎI.** Đọc kỹ.

---

## ⏱️ 5 phút hiểu nhanh

**Lưu trữ token:**
- **Access token** (15 phút) → lưu `localStorage` → gắn vào header `Authorization: Bearer <token>` mỗi request.
- **Refresh token** (7 ngày) → backend set vào **HTTP-only cookie** → browser tự gửi mỗi request, JavaScript KHÔNG đọc được.

**Tại sao chia 2 token?**
- Access ngắn → nếu lộ, attacker chỉ phá hoại tối đa 15 phút.
- Refresh dài → user không phải đăng nhập lại liên tục.
- Refresh ở HTTP-only cookie → chống XSS.

**3 luồng chính:**
1. **Signup** → tạo user (chưa active session) → email verify → user click link → có thể login.
2. **Signin** → cấp cả access + refresh token.
3. **Refresh** → tự động khi access hết hạn (preemptive ở client + reactive ở response interceptor).

**Bảo vệ route:**
- Frontend: 3 component `GuestRoute`, `ProtectedRoute`, `AdminRoute`.
- Backend: middleware `verifyToken` + `authorize('ADMIN', 'STAFF')`.

---

## 🔐 Phần 1 — Flow Đăng ký (Signup)

### Sơ đồ tổng thể

```
┌──────────┐                                                         ┌──────────┐
│  USER    │                                                         │ BACKEND  │
│ Browser  │                                                         │          │
└────┬─────┘                                                         └────┬─────┘
     │                                                                    │
     │ 1. Mở /dang-ky, điền form: email, username, password, name, phone │
     ├─────────────────────────────────────────────────────────────────►  │
     │           POST /api/auth/signup                                    │
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │ Zod       │
     │                                                              │ validate  │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │ check     │
     │                                                              │ duplicate │
     │                                                              │ email +   │
     │                                                              │ username  │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │ bcrypt    │
     │                                                              │ hash pwd  │
     │                                                              │ (10 salt) │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │ prisma.   │
     │                                                              │  user.    │
     │                                                              │  create() │
     │                                                              │           │
     │                                                              │ emailVeri-│
     │                                                              │ fiedAt =  │
     │                                                              │ NULL ⚠️   │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼──────┐
     │                                                              │ Generate    │
     │                                                              │ secure      │
     │                                                              │ token (32B  │
     │                                                              │  random hex)│
     │                                                              │             │
     │                                                              │ prisma.     │
     │                                                              │ emailVeri-  │
     │                                                              │ ficationT.. │
     │                                                              │ .create     │
     │                                                              │ expire 24h  │
     │                                                              └─────┬───────┘
     │                                                                    │
     │                                                              ┌─────▼──────┐
     │                                                              │ sendEmail   │
     │                                                              │ (Gmail SMTP)│
     │                                                              │ link =      │
     │                                                              │ /xac-thuc-  │
     │                                                              │ email?token │
     │                                                              └─────┬───────┘
     │                                                                    │
     │   ◄──────────────────── 201 OK (no session) ────────────────────  │
     │      "Đăng ký thành công! Vui lòng kiểm tra email"                │
     │                                                                    │
     │ 2. User mở email                                                   │
     │ 3. Click link xác minh                                             │
     │                                                                    │
     ├─────────────────────────────────────────────────────────────────►  │
     │           POST /api/auth/verify-email { token: "..." }            │
     │                                                                    │
     │                                                              ┌─────▼──────┐
     │                                                              │ Find token  │
     │                                                              │ check expire│
     │                                                              │ check used  │
     │                                                              └─────┬───────┘
     │                                                                    │
     │                                                              ┌─────▼──────┐
     │                                                              │ transaction:│
     │                                                              │ user.update │
     │                                                              │  emailVeri- │
     │                                                              │  fiedAt=now │
     │                                                              │ token.update│
     │                                                              │  usedAt=now │
     │                                                              └─────┬───────┘
     │                                                                    │
     │   ◄──────────────────── 200 OK ────────────────────────────────── │
     │                                                                    │
     │ 4. User redirect đến /dang-nhap                                    │
     │ 5. Đăng nhập bình thường                                            │
     ▼                                                                    ▼
```

🔑 **Điểm then chốt:**
- Signup KHÔNG tạo session ngay. Phải verify email trước.
- Token verify là **random 32 bytes hex**, không phải JWT (JWT có thể đoán payload).
- Token hết hạn 24h, dùng 1 lần (sau khi click `usedAt = now()`).

---

### Code đọc chi tiết — Backend signup

**📁 `backend/src/services/authService.ts:62-96`**

```typescript
export const signup = async (data: SignupInput): Promise<void> => {
  const { email, username, password, firstName, lastName, phone } = data;

  // 👉 1. Check duplicate email
  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) throw ApiError.badRequest('Email đã được đăng ký');
  //                                            ▲
  //                              ⚠️ Tiết lộ email đã đăng ký — đây là TRADE-OFF
  //                              UX tốt vs lộ user enumeration. Em chấp nhận.

  // 👉 2. Check duplicate username
  const existingUsername = await prisma.user.findUnique({ where: { username } });
  if (existingUsername) throw ApiError.badRequest('Tên đăng nhập đã tồn tại');

  // 🔑 3. Hash password với bcrypt salt 10 rounds
  const passwordHash = await hashPassword(password);
  // ▲
  // bcrypt.hash() trả về string dạng:
  // $2a$10$N9qo8uLOickgx2ZMRZoMye[salt]$IjZAgcfl7p92ldGxad68LJZdL17lhWy[hash]
  // Salt và hash combined trong cùng string. Khi verify, bcrypt tự tách.

  // 👉 4. Tạo user trong DB
  const user = await prisma.user.create({
    data: { email, username, passwordHash, firstName, lastName, phone },
    //                       ▲
    //                       ⚠️ KHÔNG lưu password gốc — chỉ lưu hash
  });
  // Lưu ý: emailVerifiedAt là NULL by default (chưa verify)
  // isActive là TRUE by default (account hoạt động được, nhưng chưa verified)

  // 💡 5. Auto-claim guest orders (nâng cao)
  // Nếu trước đó user đặt hàng dạng guest với email này,
  // tự động gắn các đơn cũ vào user mới đăng ký
  prisma.order.updateMany({
    where: { guestEmail: email, userId: null },
    data: { userId: user.id, guestEmail: null },
  }).catch((err) => console.error('[Auth] Guest order claim failed:', err.message));
  //  ▲ KHÔNG await — fire-and-forget. Lỗi không block signup.

  // 🔑 6. Generate email verification token (random hex, KHÔNG phải JWT)
  const verifyToken = generateSecureToken();
  // generateSecureToken() = crypto.randomBytes(32).toString('hex')

  await prisma.emailVerificationToken.create({
    data: {
      token: verifyToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),  // 24 giờ
    },
  });

  // 📧 7. Gửi email verification (fire-and-forget)
  const template = emailVerificationEmail(verifyToken);
  sendEmail({ to: user.email, ...template }).catch((err) =>
    console.error('Failed to send verification email:', err),
  );
  //  ▲ Email fail KHÔNG rollback user. User vẫn có thể request resend.
};
```

🔑 **Tại sao verify token KHÔNG phải JWT?**
- Token verify cần được lưu DB để biết khi nào "used" (dùng 1 lần).
- JWT là stateless, không lưu DB → không track used state được.
- Random 32B hex an toàn hơn, không lộ payload.

---

### Code đọc chi tiết — Backend verify email

**📁 `backend/src/services/authService.ts:232-271`**

```typescript
export const verifyEmail = async (token: string): Promise<void> => {
  // 👉 1. Tìm token trong DB
  const verificationToken = await prisma.emailVerificationToken.findUnique({
    where: { token }
  });

  // 👉 2. Check token tồn tại + chưa hết hạn
  if (!verificationToken || verificationToken.expiresAt < new Date()) {
    throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
  }

  // 🔑 3. Handle React StrictMode double-click (idempotent re-click)
  if (verificationToken.usedAt) {
    const user = await prisma.user.findUnique({
      where: { id: verificationToken.userId },
      select: { emailVerifiedAt: true },
    });
    if (user?.emailVerifiedAt) return;  // ✅ Đã verify rồi, không làm gì
    throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
  }

  // 🔑 4. Transaction: update user + token cùng lúc
  await prisma.$transaction(async (tx) => {
    // Re-read token bên trong transaction để chống race condition
    const tokenInTx = await tx.emailVerificationToken.findUnique({
      where: { id: verificationToken.id },
      select: { usedAt: true },
    });

    // Request thứ 2 đến sau khi request thứ 1 commit → bỏ qua
    if (!tokenInTx || tokenInTx.usedAt) return;

    // ⭐ Set emailVerifiedAt
    await tx.user.update({
      where: { id: verificationToken.userId },
      data: { emailVerifiedAt: new Date() },
    });

    // ⭐ Mark token as used
    await tx.emailVerificationToken.update({
      where: { id: verificationToken.id },
      data: { usedAt: new Date() },
    });
  });
};
```

💡 **Tại sao cần transaction?**
- Nếu update user thành công nhưng update token fail → user đã verify nhưng token vẫn "unused", attacker có thể replay.
- Transaction đảm bảo cả 2 update commit cùng lúc hoặc rollback cùng lúc.

---

## 🔐 Phần 2 — Flow Đăng nhập (Signin)

### Sơ đồ tổng thể

```
┌──────────┐                                                         ┌──────────┐
│  USER    │                                                         │ BACKEND  │
└────┬─────┘                                                         └────┬─────┘
     │                                                                    │
     │ Mở /dang-nhap, điền username + password                            │
     ├─────────────────────────────────────────────────────────────────►  │
     │     POST /api/auth/signin { username, password }                  │
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │signinRate │
     │                                                              │Limiter    │
     │                                                              │10 req/15m │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │Zod        │
     │                                                              │validate   │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │findUnique │
     │                                                              │ where:    │
     │                                                              │ username  │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │check      │
     │                                                              │isActive   │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │bcrypt.    │
     │                                                              │compare()  │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼─────┐
     │                                                              │check      │
     │                                                              │email      │
     │                                                              │Verified   │
     │                                                              └─────┬─────┘
     │                                                                    │
     │                                                              ┌─────▼──────┐
     │                                                              │delete OLD   │
     │                                                              │refresh      │
     │                                                              │tokens cho   │
     │                                                              │user này     │
     │                                                              │(force 1     │
     │                                                              │ session)    │
     │                                                              └─────┬───────┘
     │                                                                    │
     │                                                              ┌─────▼───────┐
     │                                                              │jwt.sign()    │
     │                                                              │ access 15m   │
     │                                                              │ refresh 7d   │
     │                                                              │              │
     │                                                              │RefreshToken  │
     │                                                              │.create() ━┓ │
     │                                                              └─────┬─────╋─┘
     │                                                                    │     ║
     │                                                                    │  Save to DB
     │                                                                    │  (for revoke)
     │   ◄────── 200 OK ────────────────────────────────────────────────  │
     │   Body: { accessToken, user }                                      │
     │   Set-Cookie: refreshToken=...;                                    │
     │              HttpOnly; Secure (prod); SameSite=Lax;                │
     │              Max-Age=7 days                                        │
     │                                                                    │
     │ Frontend:                                                          │
     │ - localStorage.setItem('accessToken', accessToken)                 │
     │ - Browser tự lưu refresh cookie (JS không đọc được)                │
     │ - Zustand: { user, isAuthenticated: true }                         │
     │                                                                    │
     ▼                                                                    ▼
```

---

### Code đọc chi tiết — Backend signin

**📁 `backend/src/services/authService.ts:98-141`**

```typescript
export const signin = async (
  username: string,
  password: string,
): Promise<TokenPair & { user: SafeUser }> => {
  // 👉 1. Tìm user theo username
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) throw ApiError.unauthorized('Thông tin đăng nhập không chính xác');
  //                                       ▲
  //                                       💡 LƯU Ý: Không nói "username sai".
  //                                       Nói "không chính xác" để chống user
  //                                       enumeration (attacker biết user nào tồn tại).

  // 👉 2. Check tài khoản chưa bị vô hiệu hóa
  if (!user.isActive) throw ApiError.unauthorized('Tài khoản đã bị vô hiệu hóa');

  // 🔑 3. Compare password với bcrypt
  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) throw ApiError.unauthorized('Thông tin đăng nhập không chính xác');

  // 👉 4. Check email đã verified
  if (!user.emailVerifiedAt) {
    // Gửi lại verify token nếu token cũ hết hạn
    const existingToken = await prisma.emailVerificationToken.findFirst({
      where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!existingToken) {
      const newToken = generateSecureToken();
      await prisma.emailVerificationToken.create({
        data: { token: newToken, userId: user.id, expiresAt: ... },
      });
      sendEmail(...).catch(console.error);
    }
    throw ApiError.forbidden('Email chưa được xác minh...');
  }

  // 🔑 5. Xoá TẤT CẢ refresh token cũ (force 1 session per user)
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
  //         ▲
  //         💡 Pattern: Đăng nhập ở thiết bị mới = đăng xuất thiết bị cũ.
  //         An toàn hơn (token cũ bị thu hồi), nhưng UX kém hơn
  //         (user mở app trên điện thoại + laptop sẽ bị logout 1 cái).

  // 🔑 6. Cấp tokens mới
  const tokens = await issueTokens(user);

  // 💡 7. Auto-claim guest orders
  prisma.order.updateMany({
    where: { guestEmail: user.email, userId: null },
    data: { userId: user.id, guestEmail: null },
  }).catch((err) => console.error('[Auth] Guest order claim on signin failed:', err.message));

  // 👉 8. Return tokens + sanitized user
  return { ...tokens, user: serializeUser(user) };
  //                          ▲
  //                          serializeUser() loại bỏ field passwordHash trước khi trả về
};
```

### Code đọc chi tiết — `issueTokens()`

**📁 `backend/src/services/authService.ts:39-53`**

```typescript
const issueTokens = async (
  user: { id: string; email: string; role: string }
): Promise<TokenPair> => {
  // 🔑 1. Build JWT payload
  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
  //   ▲
  //   💡 KHÔNG đưa password hash hay sensitive data vào payload.
  //   JWT payload là PUBLIC — base64 decode được, ai cũng đọc được.

  // 🔑 2. Generate access token (15 phút, signed bằng JWT_SECRET)
  const accessToken = generateAccessToken(payload);
  // jwt.sign(payload, env.JWT_SECRET, { expiresIn: '15m' })

  // 🔑 3. Generate refresh token (7 ngày, signed bằng JWT_REFRESH_SECRET)
  const refreshToken = generateRefreshToken(payload);
  // jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: '7d' })
  //                   ▲
  //                   ⚠️ KHÁC SECRET! Nếu access secret lộ, attacker
  //                   không thể tạo refresh token mới.

  // 🔑 4. Lưu refresh token vào DB
  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  //  ▲
  //  💡 Tại sao lưu refresh vào DB?
  //  - Để có thể REVOKE token (force logout).
  //  - Access token KHÔNG lưu DB vì ngắn (15m), không revoke kịp cũng OK.

  return { accessToken, refreshToken };
};
```

### Code đọc chi tiết — Controller set cookie

**📁 `backend/src/controllers/authController.ts:7-38`**

```typescript
const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,        // 🔑 JavaScript KHÔNG đọc được (chống XSS)
  secure: env.NODE_ENV === 'production',  // 🔑 Chỉ gửi qua HTTPS
  sameSite: 'lax' as const,  // 🔑 Chống CSRF (không gửi cookie cross-site)
  maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 ngày
  path: '/',
};

export const signin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body;
    const { accessToken, refreshToken, user } = await authService.signin(username, password);

    // 🔑 Set refresh token vào HTTP-only cookie
    res.cookie('refreshToken', refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);

    // 🔑 Trả accessToken trong body (frontend lưu localStorage)
    res.json({ success: true, data: { accessToken, user } });
  } catch (error) {
    next(error);
  }
};
```

🔑 **Các flag cookie quan trọng:**

| Flag | Mục đích | Hậu quả nếu thiếu |
|------|----------|-------------------|
| `httpOnly` | JS `document.cookie` KHÔNG đọc được | XSS attack lấy được refresh token |
| `secure` | Chỉ gửi qua HTTPS | Token bị sniffe nếu user dùng HTTP |
| `sameSite: 'lax'` | Cookie không gửi khi click link từ domain khác | CSRF attack có thể trigger request |
| `maxAge` | Browser xoá cookie sau X ms | Cookie tồn tại vĩnh viễn |

---

### Code đọc chi tiết — Frontend authStore login

**📁 `src/stores/authStore.ts:56-66`**

```typescript
login: async (payload: LoginPayload) => {
  set({ isLoading: true });
  try {
    // 👉 1. Gọi service
    const { accessToken, user } = await authService.login(payload);
    //                                          ▲
    //                                          POST /auth/signin

    // 🔑 2. Lưu access token vào localStorage
    localStorage.setItem('accessToken', accessToken);
    //         ▲
    //         💡 localStorage có thể bị XSS đọc — đây là TRADE-OFF
    //         Alternative: Lưu trong memory (Zustand only) → mất khi F5
    //         Refresh token an toàn hơn vì HTTP-only cookie.

    // 🔑 3. Update Zustand state
    set({ user, isAuthenticated: true, isLoading: false });
  } catch (error) {
    set({ isLoading: false });
    throw error;  // Re-throw để form component show error
  }
},
```

---

## 🔄 Phần 3 — Flow Refresh Token

### Sơ đồ refresh proactive (preemptive)

```
Browser              apiClient.ts (axios)              Backend
   │                       │                              │
   │ Gọi 1 API thường      │                              │
   ├──────────────────────►│                              │
   │                       │ Request interceptor:         │
   │                       │ ┌────────────────────────┐   │
   │                       │ │ 1. Đọc accessToken     │   │
   │                       │ │ 2. Decode JWT exp      │   │
   │                       │ │ 3. exp - now < 60s?    │   │
   │                       │ │    YES → goto refresh  │   │
   │                       │ │    NO  → proceed       │   │
   │                       │ └────────────────────────┘   │
   │                       │                              │
   │                       ├─ POST /refresh-token ──────► │ (cookie tự gửi)
   │                       │                              │
   │                       │                        ┌─────▼─────┐
   │                       │                        │ verifyJWT │
   │                       │                        │ refresh   │
   │                       │                        │ token     │
   │                       │                        └─────┬─────┘
   │                       │                              │
   │                       │                        ┌─────▼─────┐
   │                       │                        │ delete old│
   │                       │                        │ refresh   │
   │                       │                        │ create new│
   │                       │                        │ (rotation)│
   │                       │                        └─────┬─────┘
   │                       │ ◄── { newAccessToken } ──────│
   │                       │     Set-Cookie: new refresh   │
   │                       │                              │
   │                       │ localStorage.setItem(...)   │
   │                       │                              │
   │                       ├─ GET /products (with new token) ► │
   │                       │ ◄── data ─────────────────── │
   │ ◄── data ─────────────│                              │
```

### Sơ đồ refresh reactive (response 401)

```
Browser           apiClient.ts                   Backend
   │                  │                              │
   │ Gọi API thường   │                              │
   ├─────────────────►│                              │
   │                  ├─ GET /something ───────────► │
   │                  │ (token đã hết hạn,           │
   │                  │  preemptive miss)             │
   │                  │                              │
   │                  │ ◄── 401 Unauthorized ─────── │
   │                  │                              │
   │                  │ Response interceptor:        │
   │                  │ ┌────────────────────────┐   │
   │                  │ │ Detect 401             │   │
   │                  │ │ Đã retry 1 lần chưa?   │   │
   │                  │ │  NO → thử refresh      │   │
   │                  │ │  YES → clear session   │   │
   │                  │ └────────────────────────┘   │
   │                  │                              │
   │                  ├─ POST /refresh-token ──────► │
   │                  │                              │
   │                  │ ◄── { newAccessToken } ──── │
   │                  │                              │
   │                  ├─ Retry GET /something ─────► │
   │                  │   (with new token)           │
   │                  │ ◄── data ────────────────── │
   │ ◄── data ────────│                              │
```

---

### Code đọc chi tiết — Token rotation backend

**📁 `backend/src/services/authService.ts:155-184`**

```typescript
export const rotateRefreshToken = async (token: string): Promise<TokenPair> => {
  // 🔑 1. Verify JWT signature (chống tampering)
  let decoded: JwtPayload;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Refresh token không hợp lệ');
  }

  // 🔑 2. Check token có trong DB không (chưa bị revoke)
  const storedToken = await prisma.refreshToken.findUnique({ where: { token } });
  if (!storedToken) {
    throw ApiError.unauthorized('Refresh token đã bị thu hồi');
  }
  //   ▲
  //   💡 Pattern: User logout → token bị delete khỏi DB.
  //   Token vẫn còn ở browser, nhưng verify thấy không có trong DB → reject.

  // 🔑 3. Check expire (defensive — JWT verify đã check rồi)
  if (storedToken.expiresAt < new Date()) {
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    throw ApiError.unauthorized('Refresh token đã hết hạn');
  }

  // 🔑 4. ⭐ TOKEN ROTATION: xoá cũ, cấp mới
  await prisma.refreshToken.delete({ where: { id: storedToken.id } });
  //                                      ▲
  //                                      💡 Pattern Token Rotation:
  //                                      - Mỗi refresh tạo cặp token mới
  //                                      - Token cũ bị xoá ngay
  //                                      - Nếu attacker dùng token cũ → 401
  //                                      Đây là tiêu chuẩn OWASP.

  // 👉 5. Re-fetch user (defensive — user có thể bị disable giữa session)
  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Không tìm thấy người dùng');
  }

  return issueTokens(user);
};
```

### Code đọc chi tiết — Controller refresh

**📁 `backend/src/controllers/authController.ts:60-83`**

```typescript
export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refreshToken;
    //                          ▲
    //                          💡 Đọc từ cookie (HTTP-only, browser tự gửi)
    //                          Không có req.body — refresh token KHÔNG được
    //                          gửi qua JSON body để tránh JS access.

    if (!token) throw ApiError.unauthorized('Yêu cầu refresh token');

    let tokens;
    try {
      tokens = await authService.rotateRefreshToken(token);
    } catch (err) {
      // 🔑 Cookie luôn bị xoá khi token không hợp lệ
      res.clearCookie('refreshToken', { path: '/' });
      throw err;
    }

    // 🔑 Set cookie mới
    res.cookie('refreshToken', tokens.refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);

    // 🔑 Trả accessToken mới trong body
    res.json({ success: true, data: { accessToken: tokens.accessToken } });
  } catch (error) {
    if (!res.headersSent) {
      res.clearCookie('refreshToken', { path: '/' });
    }
    next(error);
  }
};
```

### Code đọc chi tiết — Frontend `isJwtExpired()`

**📁 `src/lib/jwt.ts:22-26`**

```typescript
export function isJwtExpired(token: string, skewSeconds = 30): boolean {
  const payload = decodeJwt(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
  //              ▲                              ▲
  //              JWT exp tính bằng SECONDS      Skew 30s để tránh edge case
  //              JS Date.now() tính ms          (clock drift giữa client/server)
}
```

💡 **Tại sao `* 1000`?**
- JWT spec dùng Unix timestamp (giây).
- JavaScript `Date.now()` trả về millisecond.
- Convert giây → ms để so sánh.

---

## 🛡️ Phần 4 — Route Protection

### Frontend Route Guards (3 component)

#### 1. `ProtectedRoute.tsx` — Chặn guest

**📁 `src/components/auth/ProtectedRoute.tsx` (17 dòng, full file)**

```typescript
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

const ProtectedRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  // 🔑 1. Chờ hydration xong mới quyết định
  if (!isInitialized) return null;
  //                          ▲
  //                          💡 Tại sao return null thay vì loading spinner?
  //                          Vì hydration nhanh (~50ms), spinner sẽ flash gây
  //                          xấu UX. Render null tạm thời tốt hơn.

  // 🔑 2. Chưa login → redirect /dang-nhap
  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;
  //                                                     ▲
  //                                                     💡 replace = thay history,
  //                                                     không tạo entry mới.
  //                                                     User back button không quay
  //                                                     lại trang protected.

  // 🔑 3. Đã login → render children
  return <Outlet />;
  //          ▲
  //          💡 Outlet là placeholder cho nested route.
  //          Trong App.tsx, /tai-khoan/tong-quan sẽ được render ở đây.
};
```

#### 2. `AdminRoute.tsx` — Chặn CUSTOMER role

**📁 `src/components/auth/AdminRoute.tsx` (25 dòng, full file)**

```typescript
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

const AdminRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const role = useAuthStore((s) => s.user?.role);

  if (!isInitialized) return null;

  // 🔑 1. Chưa login → /dang-nhap
  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;

  // 🔑 2. Là CUSTOMER → về trang chủ
  if (role === "CUSTOMER") return <Navigate to="/" replace />;
  //                              ▲
  //                              💡 Không hiển thị 403 vì có thể user vô tình
  //                              click. UX tốt hơn nếu redirect về trang chủ.

  // 🔑 3. ADMIN hoặc STAFF → render children
  return <Outlet />;
};
```

#### 3. `GuestRoute.tsx` — Chặn user đã login khỏi /dang-nhap

(Tương tự, đảo logic. Đã login → redirect home.)

---

### Backend Middleware Protection

#### `verifyToken` middleware

**📁 `backend/src/middlewares/auth.ts:34-53`**

```typescript
export const verifyToken = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;

    // 🔑 1. Check header tồn tại
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Yêu cầu xác thực — vui lòng đăng nhập');
    }

    // 🔑 2. Extract token sau "Bearer "
    const token = authHeader.split(' ')[1];

    // 🔑 3. Verify JWT signature + exp
    const decoded = verifyAccessToken(token);
    // jwt.verify(token, env.JWT_SECRET) — throw nếu invalid/expired

    // 🔑 4. Attach decoded payload vào req
    req.user = decoded;  // { userId, email, role }
    //   ▲
    //   💡 req.user được khai báo trong types/express.d.ts
    //   Controller dùng: const { userId } = req.user as JwtPayload

    next();
  } catch (error) {
    next(ApiError.unauthorized('Token xác thực không hợp lệ hoặc đã hết hạn'));
  }
};
```

#### `optionalAuth` middleware

**📁 `backend/src/middlewares/auth.ts:21-32`**

```typescript
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      req.user = verifyAccessToken(token);
    }
  } catch {
    // 💡 Token invalid/expired — coi như guest, KHÔNG reject
  }
  next();
};
```

🔑 **Khi nào dùng `optionalAuth`?**
- Endpoint cho phép cả guest lẫn user (vd: validate voucher, create order guest checkout).
- Controller tự check `if (req.user) { ... } else { ... }`.

---

## 🚪 Phần 5 — Logout Flow

```
┌──────────┐                                                ┌──────────┐
│  USER    │                                                │ BACKEND  │
└────┬─────┘                                                └────┬─────┘
     │                                                           │
     │ Click "Đăng xuất"                                          │
     ├──────────────────────────────────────────────────────────►│
     │      POST /api/auth/logout                                 │
     │      Cookie: refreshToken=xxx (tự gửi)                    │
     │                                                           │
     │                                                     ┌─────▼─────┐
     │                                                     │prisma.    │
     │                                                     │refresh    │
     │                                                     │Token.     │
     │                                                     │deleteMany │
     │                                                     │ where:    │
     │                                                     │ token     │
     │                                                     └─────┬─────┘
     │                                                           │
     │   ◄────── 200 + clearCookie('refreshToken') ─────────────│
     │                                                           │
     │ Frontend:                                                 │
     │ - localStorage.removeItem('accessToken')                 │
     │ - Zustand: { user: null, isAuthenticated: false }        │
     │ - Navigate to '/'                                         │
     ▼                                                           ▼
```

**📁 `backend/src/services/authService.ts:143-147`** — backend chỉ xoá DB record
**📁 `backend/src/controllers/authController.ts:40-48`** — clearCookie
**📁 `src/stores/authStore.ts:113-127`** — frontend cleanup

---

## 🔁 Phần 6 — Reset Password Flow

```
[/dat-lai-mat-khau] User nhập email
      │
      ▼ POST /api/auth/forgot-password { email }
[Backend]
  - Find user by email
  - Generate token (random 32B hex)
  - Save PasswordResetToken (expire 15 phút!)
  - sendEmail(reset link)
  - ⚠️ KHÔNG báo lỗi nếu email không tồn tại (chống enumeration)
      │
      ▼
[User mở email, click link]
[Frontend: /dat-lai-mat-khau?token=xxx]
[User nhập mật khẩu mới]
      │
      ▼ POST /api/auth/reset-password { token, newPassword }
[Backend transaction]
  - Find token
  - Check expire + chưa used
  - bcrypt hash new password
  - prisma.$transaction:
    - user.update({ passwordHash: new })
    - token.update({ usedAt: now })
    - refreshToken.deleteMany() ← Force re-login mọi thiết bị!
      │
      ▼
[Frontend redirect /dang-nhap]
```

🔑 **Hai điểm đặc biệt:**

1. **Token reset chỉ sống 15 phút** (vs verify email 24h) — security stricter vì rủi ro cao hơn.
2. **Force logout mọi thiết bị** — Nếu attacker đã steal session, đổi password phải kick attacker ra.

**📁 `backend/src/services/authService.ts:209-230`**

```typescript
export const resetPassword = async (token: string, newPassword: string): Promise<void> => {
  const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });

  if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
    throw ApiError.badRequest('Mã đặt lại không hợp lệ hoặc đã hết hạn');
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    }),
    // 🔑 Buộc re-login mọi thiết bị
    prisma.refreshToken.deleteMany({ where: { userId: resetToken.userId } }),
  ]);
};
```

---

## 🛡️ Phần 7 — Bảo mật tổng hợp

### Bảng so sánh: localStorage vs Cookie

|  | localStorage | HTTP-only Cookie |
|--|--------------|------------------|
| **Access từ JS** | ✅ `localStorage.getItem()` | ❌ Không đọc được |
| **XSS attack** | ⚠️ Đọc được, ăn cắp token | ✅ An toàn |
| **CSRF attack** | ✅ Tự động chống (header phải gắn manual) | ⚠️ Cookie auto-sent (cần SameSite) |
| **Dùng cho** | Access token (ngắn hạn) | Refresh token (dài hạn) |

🔑 **Project em chọn:** Access token ở `localStorage` (chấp nhận rủi ro XSS vì token ngắn) + Refresh ở HTTP-only cookie (an toàn dài hạn).

### Rate Limiting

**📁 `backend/src/middlewares/rateLimiter.ts`**

```typescript
export const signinRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 phút
  max: 10,                    // Tối đa 10 lần signin / IP / 15 phút
  message: 'Quá nhiều lần đăng nhập, vui lòng thử lại sau 15 phút',
});

export const emailRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,                     // Email action: 3 lần / 15 phút (chống spam)
});
```

💡 Áp dụng ở route:
- `signinRateLimiter` → POST `/signin`, POST `/forgot-password`
- `emailRateLimiter` → POST `/resend-verification`, POST `/resend-verification-by-email`

### Password Security

| Aspect | Project em làm |
|--------|----------------|
| **Hash algorithm** | bcrypt (`bcryptjs`) — adaptive, chống brute force theo Moore's law |
| **Salt rounds** | 10 (cân bằng security/performance) |
| **Min length** | Validate ở Zod (thường min 6 hoặc 8) |
| **Storage** | KHÔNG bao giờ lưu plaintext — chỉ hash |
| **Audit log** | `auditLogger` middleware sanitize field `password`, `token`, `secret` |

### Email Enumeration Prevention

**📁 `backend/src/services/authService.ts:186-207` (forgotPassword)**

```typescript
export const forgotPassword = async (email: string): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (user) {
    // ... gửi email reset
  }
  // 💡 KHÔNG throw error nếu email không tồn tại
  //   Controller luôn trả: "Nếu email tồn tại, link đã được gửi"
  //   Attacker không thể đoán email nào registered.
};
```

---

## 📌 Tóm tắt 5 ý chính

1. **2 token strategy**: Access (15m, localStorage, Bearer header) + Refresh (7d, HTTP-only cookie, auto-rotate khi dùng).
2. **bcrypt hash password** salt 10 rounds — không bao giờ lưu plaintext.
3. **Email verification bắt buộc** — User signup xong KHÔNG có session ngay. Phải click email link mới được login.
4. **Token rotation** — Mỗi lần refresh, refresh token cũ bị xoá, cấp cặp mới. Chống replay attack.
5. **3 route guard frontend + verifyToken/authorize backend** — Double-check trên cả 2 phía.

---

## ❓ Q&A cố vấn (40 câu)

### Nhóm A — Kiến thức JWT cơ bản (10 câu)

#### 1. "JWT là gì? Có 3 phần nào?"

> Dạ JWT (JSON Web Token) là chuỗi 3 phần ngăn cách bởi dấu chấm:
> - **Header** — Algorithm (HS256) + Type (JWT) — base64-encoded.
> - **Payload** — Data (userId, email, role, exp) — base64-encoded.
> - **Signature** — HMAC-SHA256 của (header + payload + secret).
>
> Server verify bằng cách compute lại signature với secret, so với signature trong token. Nếu khớp → token không bị tamper.
>
> **So sánh thực tế:** Đây là chuẩn RFC 7519, được Google, Facebook, Auth0 dùng làm OAuth 2.0 token format.

#### 2. "JWT khác session truyền thống thế nào?"

> Dạ:
> - **Session** lưu data ở server (DB hoặc Redis), client chỉ giữ sessionId.
> - **JWT** lưu data trong token, client giữ cả token + data.
>
> JWT **stateless** → scale ngang dễ (server không cần share session). Nhưng JWT **không revoke dễ** vì server không lưu, phải đợi expire.
>
> Project em **hybrid**: Access token JWT stateless + Refresh token lưu DB để revoke được.

#### 3. "Tại sao em chia access + refresh token?"

> Dạ:
> - **Access token ngắn (15m)** — nếu lộ, attacker chỉ phá tối đa 15 phút.
> - **Refresh token dài (7d)** — user không phải đăng nhập lại liên tục.
> - **Trade-off security vs UX** — nếu chỉ có access 7 ngày, lộ là toang. Nếu chỉ có access 15m, user UX kém.
>
> **So sánh thực tế:** OAuth 2.0 chuẩn cũng có cấu trúc này (Google, Facebook auth).

#### 4. "Bcrypt khác SHA256 ở chỗ nào?"

> Dạ:
> - **SHA256** thiết kế cho speed — hash 1 password chỉ vài microsecond. Attacker dễ brute force.
> - **Bcrypt** thiết kế cho slow — mỗi hash ~100ms. Attacker brute force chậm gấp 100,000 lần.
> - Bcrypt còn có **salt rounds** — số càng cao càng chậm. Em dùng 10 rounds (chuẩn industry).
>
> **So sánh thực tế:** OWASP khuyên bcrypt/argon2/scrypt cho password hashing, không bao giờ dùng SHA.

#### 5. "Salt là gì?"

> Dạ salt là chuỗi random gắn vào password trước khi hash. Mỗi user salt khác nhau → cùng password "123456" sẽ ra hash khác nhau.
>
> Mục đích: **chống rainbow table attack** — attacker không thể pre-compute hash của "123456" rồi tra cứu.
>
> Trong bcrypt, salt được store cùng hash trong string `$2a$10$<salt>$<hash>` — khi verify, bcrypt tự tách salt ra dùng.

#### 6. "Refresh token bị steal thì sao?"

> Có 2 scenario:
> - **Steal trước khi user dùng**: Attacker dùng → server revoke token cũ + cấp mới cho attacker. User dùng token cũ → 401, user phát hiện bất thường → đổi password → force re-login mọi thiết bị (em đã implement).
> - **Steal sau khi user đăng xuất**: Token đã bị xoá khỏi DB → attacker dùng → 401.
>
> Em có làm **token rotation** — mỗi refresh tạo cặp mới, token cũ vô hiệu ngay.

#### 7. "JWT secret nếu lộ thì sao?"

> Catastrophic. Attacker có thể tự sign JWT giả với bất kỳ payload nào → impersonate user nào cũng được.
>
> Mitigation:
> - **Đổi secret ngay** — tất cả token cũ invalid, user phải re-login.
> - **Rotation secret định kỳ** — best practice (em chưa làm, là điểm có thể improve).
> - **Lưu secret trong vault** (HashiCorp Vault, AWS Secrets Manager) — không hard-code, không commit git.

#### 8. "User logout — token vẫn còn valid 15 phút? Đúng hay sai?"

> **Access token: ĐÚNG** — JWT stateless, không revoke được. Logout chỉ xoá khỏi localStorage, nếu attacker đã copy token thì vẫn dùng được 15 phút nữa.
>
> **Refresh token: SAI** — Em xoá khỏi DB ngay khi logout. Attacker không thể refresh lấy access mới.
>
> Trade-off: chấp nhận access 15m "rò rỉ" để có lợi stateless. Nếu cần revoke ngay, dùng JWT blacklist (em chưa làm).

#### 9. "Tại sao access token lưu localStorage, refresh ở cookie?"

> Để **giảm rủi ro XSS dài hạn**:
> - Access ngắn (15m) — nếu lộ qua XSS, thiệt hại ngắn.
> - Refresh dài (7d) — nếu để localStorage, XSS lấy được = mất 7 ngày. Để HTTP-only cookie, JS không đọc được.
>
> **Alternative em đã xem xét:** Cả 2 đều ở HTTP-only cookie — tốt hơn nhưng cần xử lý CSRF nghiêm ngặt (CSRF token, double-submit cookie). Project em đơn giản hơn dùng pattern hiện tại.

#### 10. "Email verification có bắt buộc không? Sao bắt buộc?"

> Em bắt buộc. Lý do:
> - Chống đăng ký với email người khác để spam.
> - Đảm bảo email là **kênh contact thật** — để gửi đơn hàng, reset password.
> - Chống bot tạo tài khoản hàng loạt.
>
> **So sánh thực tế:** Shopee, Tiki, Lazada đều bắt buộc verify email/SĐT trước khi mua hàng.

---

### Nhóm B — Chi tiết flow project (10 câu)

#### 11. "Refresh token rotation là gì?"

> Mỗi lần `/refresh-token` được gọi:
> 1. Verify refresh token cũ.
> 2. **XOÁ refresh token cũ khỏi DB**.
> 3. **Cấp cặp mới** (access + refresh).
> 4. Trả refresh mới qua cookie.
>
> Mục đích: nếu attacker steal token cũ, user dùng token cũ → server thấy không có trong DB → reject + cảnh báo. Đây là **token replay detection**.

#### 12. "Sao em xoá hết refresh token cũ khi signin?"

> Em làm `prisma.refreshToken.deleteMany({ where: { userId } })` khi signin để **enforce 1 session per user**.
>
> Trade-off:
> - **Pro**: An toàn hơn, nếu device cũ bị steal, signin device mới sẽ logout device cũ.
> - **Con**: User mở app trên điện thoại + laptop sẽ bị logout 1 cái.
>
> Nếu scale lớn em sẽ refactor cho phép multi-session với device fingerprint, hiện tại giữ đơn giản.

#### 13. "Email verify token có hết hạn không?"

> Có, 24 giờ. Lý do:
> - Đủ thời gian user check email (kể cả nếu bị vào Spam folder).
> - Không quá dài để token leak không bị abuse.
>
> Nếu user click link sau 24h: backend trả lỗi, user có thể request resend.

#### 14. "Reset password token sao em chỉ cho 15 phút?"

> Reset password rủi ro cao hơn email verify (đổi mật khẩu = chiếm tài khoản). Em strict hơn:
> - 15 phút đủ để user nhận email + click link.
> - Quá ngắn nếu rò rỉ qua email server compromise.
>
> **So sánh thực tế:** GitHub reset link expire 1h, Google 1h. Em strict hơn industry standard.

#### 15. "Sao trong reset password em xoá hết refresh token?"

> Vì đổi password = nghi ngờ tài khoản bị compromise. Logout mọi thiết bị để **kick attacker ra**:
>
> ```typescript
> prisma.refreshToken.deleteMany({ where: { userId } })
> ```
>
> Sau khi reset, user phải đăng nhập lại với password mới ở mọi thiết bị.

#### 16. "auditLogger có ghi password vào log không?"

> KHÔNG. `auditLogger` có sanitize field nhạy cảm:
>
> ```typescript
> const SENSITIVE_FIELDS = ['password', 'passwordHash', 'token', 'secret', 'creditCard'];
> // Trước khi log body, replace các field này = '[REDACTED]'
> ```
>
> Em cũng truncate body > 2000 chars để không log file upload lớn.

#### 17. "Sao endpoint signup có rate limit không?"

> Hiện tại em chưa rate limit signup, chỉ có signin và email actions. Đây là **gap** em có thể improve — chống bot tạo tài khoản hàng loạt.
>
> Mitigation hiện tại: bắt buộc email verify → bot khó có email thật.

#### 18. "Nếu user F5 page protected, có bị logout không?"

> KHÔNG. Flow:
> 1. F5 → React app load lại từ đầu.
> 2. `App.tsx` line 87: `useEffect(() => { hydrate(); })` chạy.
> 3. `hydrate()` đọc accessToken từ localStorage.
> 4. Nếu token còn hạn → call `/auth/me`, set user vào Zustand.
> 5. Nếu hết hạn → call `/refresh-token`, lấy token mới, rồi call `/auth/me`.
> 6. Nếu refresh cũng fail → user thành guest.
>
> Trong khi `isInitialized = false`, route guard render `null` (chờ).

#### 19. "Sao có 2 endpoint resend-verification?"

> - `/resend-verification` — Cần auth (đã login). Dùng khi user vào account page thấy "Email chưa verify, click để resend".
> - `/resend-verification-by-email` — Public, không cần auth. Dùng khi user thử login → backend báo "email chưa verify" → user nhập email để xin resend (lúc này chưa có session).
>
> Public endpoint có rate limit `emailRateLimiter` (3 req/15min) để chống spam.

#### 20. "Auto-claim guest order là gì?"

> Khi user signup hoặc signin với email mà trước đó có đơn hàng đặt dạng **guest** (không cần đăng nhập), em tự động "claim" các đơn cũ vào user mới:
>
> ```typescript
> prisma.order.updateMany({
>   where: { guestEmail: user.email, userId: null },
>   data: { userId: user.id, guestEmail: null },
> })
> ```
>
> User mở "Lịch sử đơn hàng" sẽ thấy cả đơn cũ guest + đơn mới. UX tốt hơn.

---

### Nhóm C — Edge cases + Security (10 câu)

#### 21. "Nếu user open 3 tab cùng lúc, refresh token chạy thế nào?"

> Mỗi tab có `apiClient` instance riêng, nếu cùng lúc gọi API và đều thấy access token hết hạn, 3 tab sẽ đua nhau call `/refresh-token`.
>
> **Vấn đề**: 3 request đến backend → 3 lần delete-create token rotation → 2 trong 3 tab nhận token "stale" → 401.
>
> **Solution em đã làm trong `apiClient.ts`**: dùng `refreshPromise` singleton để dedupe — chỉ 1 refresh call thực sự đi, 2 tab kia await chung promise.
>
> Tuy nhiên 3 tab khác **process** (3 cửa sổ Chrome riêng) không share promise → vẫn race. Đây là edge case rất hiếm, em chấp nhận.

#### 22. "Em chống XSS thế nào?"

> Nhiều layer:
> 1. **React tự escape** mọi `{value}` trong JSX — không render HTML raw.
> 2. **HTTP-only cookie** cho refresh token — XSS không đọc được.
> 3. **`helmet()` middleware** set Content-Security-Policy header.
> 4. **KHÔNG dùng `dangerouslySetInnerHTML`** với user input.
>
> Vẫn còn risk: nếu thư viện third-party có XSS bug → có thể đọc localStorage access token. Đây là lý do em giới hạn access token chỉ 15 phút.

#### 23. "Em chống CSRF thế nào?"

> CSRF nguy hiểm khi browser tự gửi cookie. Em mitigate:
> 1. **SameSite=Lax** cookie — không gửi cookie khi click link từ domain khác.
> 2. **Authorization Bearer header** — CSRF không thể inject custom header tự động, attacker phải có XSS trước.
> 3. **CORS strict origin** — chỉ frontend port 8080 được call API.
>
> Em chưa implement CSRF token (vì JWT Bearer + SameSite đã đủ).

#### 24. "SQL Injection — Prisma có an toàn không?"

> Có, Prisma dùng **parameterized query**:
>
> ```typescript
> prisma.user.findUnique({ where: { email: userInput } })
> // → SQL: SELECT * FROM "User" WHERE "email" = $1
> //   userInput được pass như $1, không bao giờ concat vào SQL string
> ```
>
> User input "; DROP TABLE Users; --" sẽ được Postgres treat như string thuần.
>
> **Lưu ý**: Nếu em dùng `prisma.$queryRaw` (raw SQL), phải dùng tagged template để Prisma escape, không concat.

#### 25. "Nếu attacker brute force /signin, em chống được không?"

> Em có 3 layer:
> 1. **Rate limit** `signinRateLimiter` — 10 req/15min/IP. Attacker phải rotate IP để bypass.
> 2. **Bcrypt slow hash** — mỗi attempt ~100ms, không thể spam 1000 req/s.
> 3. **Account lockout** — em CHƯA làm. Có thể improve: sau 5 fail liên tiếp, khoá account 15 phút.
>
> **So sánh thực tế:** GitHub khoá account 1h sau 10 fail; Google bắt CAPTCHA.

#### 26. "Em có 2FA không?"

> Hiện tại CHƯA. Plan future:
> - **TOTP** (Google Authenticator app) — dùng `speakeasy` lib.
> - **SMS OTP** — dùng Twilio/Esms.vn.
> - **Email OTP** — đơn giản nhất, gửi 6 digit code qua email.
>
> Capstone scope giới hạn nên em không làm.

#### 27. "User chuyển sang HTTP từ HTTPS — cookie có an toàn không?"

> Trong production, `secure: true` flag đảm bảo cookie CHỈ gửi qua HTTPS. Nếu user vô tình truy cập HTTP, cookie KHÔNG gửi → request 401 → user phải re-login.
>
> Trong dev (`NODE_ENV !== 'production'`), `secure: false` để test trên localhost HTTP.

#### 28. "Em có HSTS header không?"

> Em dùng `helmet()` default config — có HSTS với max-age 1 năm.
> ```
> Strict-Transport-Security: max-age=31536000; includeSubDomains
> ```
> Browser sẽ luôn dùng HTTPS sau lần đầu visit, chống MITM attack.

#### 29. "User enumeration — em có lộ không?"

> Có 1 chỗ lộ: **signup** trả "Email đã được đăng ký" — attacker test list email biết email nào tồn tại.
>
> Em chấp nhận trade-off này vì UX (user cần biết để chuyển sang login). Có thể mitigate bằng: trả message chung "Yêu cầu đã được xử lý, vui lòng check email" — nhưng UX kém.
>
> Forgot password em đã FIX: luôn trả "Nếu email tồn tại, link đã gửi".

#### 30. "Em có audit log cho login attempt không?"

> Audit log của em chỉ track POST/PUT/PATCH/DELETE — không track GET. Signin là POST nên được log.
>
> Trong log, em sanitize password = '[REDACTED]'. Có log:
> - User ID (nếu signin thành công)
> - IP address
> - Action: SIGNIN_SUCCESS hoặc SIGNIN_FAILED
> - Timestamp

---

### Nhóm D — Câu khó nâng cao (10 câu)

#### 31. "Stateless authentication có nhược điểm gì?"

> Có 2 nhược điểm chính:
> 1. **Khó revoke** — access JWT đã issue thì sống đến khi expire.
> 2. **Token size lớn** — payload + signature ~500 bytes vs session id ~30 bytes. Tăng bandwidth mỗi request.
>
> Mitigation:
> - Access token ngắn (15m) → giảm thiệt hại nếu lộ.
> - Refresh token lưu DB → revoke được.

#### 32. "Em đã từng deploy production chưa?"

> Hiện tại chưa. Plan production:
> - **HTTPS bắt buộc** — Vercel/Render auto provision SSL.
> - **Env vars secrets** — đặt trong dashboard, không commit.
> - **CORS origin** — set chính xác production domain.
> - **Cookie `secure: true`** — auto vì `NODE_ENV=production`.
> - **Database connection pooling** — Prisma + PgBouncer (Neon đã có).

#### 33. "Em có cache user profile không?"

> Hiện tại không cache. Mỗi request có `req.user` từ JWT decode (không hit DB), nhưng nếu cần data thêm (vd: avatar URL) thì query DB.
>
> Có thể improve: cache user object trong Redis với TTL 5 phút. Trade-off: nếu admin disable user, có lag 5 phút trước khi block.

#### 34. "Sao em không dùng OAuth (Google, Facebook login)?"

> Capstone scope giới hạn. OAuth cần:
> - Đăng ký Google Cloud Console / Facebook Developer.
> - Setup callback URL.
> - Test sandbox app.
> - Implement passport.js hoặc tương đương.
>
> Em focus vào core feature trước. Future em sẽ thêm OAuth qua `passport-google-oauth20`.

#### 35. "JWT có thể decode mà không cần secret không?"

> CÓ — JWT payload là base64-encoded, ai cũng decode được.
>
> Demo:
> ```bash
> echo "eyJ1c2VySWQiOiJ4eHgifQ" | base64 -d
> # → {"userId":"xxx"}
> ```
>
> Vì vậy KHÔNG bao giờ đặt sensitive data (password, credit card) trong JWT payload.
>
> Secret chỉ để **verify signature** — không decode được nếu không có secret.

#### 36. "Em có lý do gì để không dùng OpenID Connect Library?"

> Em prefer hand-roll auth để hiểu sâu hơn (mục đích capstone là học). Nếu production thật, em sẽ dùng:
> - **NextAuth** (cho Next.js)
> - **Better Auth** (Hono/Vite-friendly)
> - **Lucia** (TypeScript-first)
>
> Các lib này handle edge case tốt hơn (CSRF, session management, OAuth flow).

#### 37. "Em có rate limit theo user thay vì IP không?"

> Hiện tại chỉ rate limit theo IP (`express-rate-limit` default). Đây là gap:
> - **IP**: 1 user qua VPN có thể đổi IP để bypass.
> - **User**: nếu attacker biết username, có thể spam fail login từ nhiều IP để khoá user thật (denial of service).
>
> Tốt nhất: combine cả 2 + CAPTCHA sau N attempts.

#### 38. "JWT exp em set 15m, có quá ngắn cho UX không?"

> Không, vì có preemptive refresh ở `apiClient.ts`:
> - Trước mỗi request, check `exp - now < 60s` → tự refresh.
> - User KHÔNG cảm thấy bị logout giữa session.
>
> Nếu user idle 15 phút → access expire → request kế gọi /refresh-token → seamless.
>
> Chỉ khi refresh token cũng hết hạn (7 ngày idle) user mới phải re-login.

#### 39. "Em có audit log password change không?"

> Có. Khi user gọi `PUT /api/users/me/password`, `auditLogger` middleware tự log:
> - Action: `UPDATE_USER`
> - Entity: `User`
> - UserId
> - IP
> - Body (đã sanitize password)
>
> Admin xem được ở `/quan-tri/nhat-ky`.

#### 40. "Em có handle case JWT secret thay đổi giữa session không?"

> Khi secret đổi, mọi token cũ verify fail → backend 401 → frontend force re-login.
>
> Em chưa làm rotation tự động (production-grade cần). Hiện tại đổi secret = manual edit `.env` + restart server + tất cả user phải re-login.

---

## 🔗 Cross-link

- [00 — Tổng quan dự án](./00-tong-quan-du-an.md)
- [12 — State Zustand + React Query](./12-state-zustand-react-query.md) — đọc tiếp để hiểu authStore chi tiết hơn
- [13 — API Service Axios](./13-api-service-axios.md) — đọc tiếp để hiểu refresh interceptor
- [22 — Database Prisma Schema](./22-database-prisma-schema.md) — model User, RefreshToken, EmailVerificationToken
- [99 — Q&A tổng hợp](./99-qa-co-van-tong-hop.md)

---

> 🎯 **Đọc xong file này, hãy đứng dậy nói lớn tiếng:**
> 1. Vẽ sơ đồ signup → verify email → signin → refresh trong đầu (không nhìn file)
> 2. Tự trả lời 5 câu Q&A bất kỳ
> 3. Nếu trả lời được tự tin → file này OK
> 4. Nếu lúng túng → đọc lại phần đó
