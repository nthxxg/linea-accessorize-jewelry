# 21 — Backend Pattern: Route → Controller → Service

> 🎯 **Mục tiêu:** Hiểu pattern 3 lớp ở backend — mỗi domain có 3 file song song.

---

## ⏱️ 5 phút hiểu nhanh

```
HTTP Request POST /api/auth/signup
       │
       ▼
┌──────────────────────────────────────────────────────────┐
│  app.ts:                                                  │
│  app.use('/api/auth', authRoutes)                        │
└──────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────┐
│  routes/authRoute.ts (URL + Middleware order)            │
│                                                           │
│  router.post('/signup',                                   │
│    validate(signupSchema),  ← Zod validation              │
│    authController.signup);                                │
└──────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────┐
│  controllers/authController.ts (HTTP layer)              │
│                                                           │
│  signup = async (req, res, next) => {                    │
│    try {                                                  │
│      await authService.signup(req.body);                  │
│      res.status(201).json({success: true});               │
│    } catch (e) { next(e); }                              │
│  }                                                        │
└──────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────┐
│  services/authService.ts (Business logic + Prisma)       │
│                                                           │
│  signup = async (data) => {                              │
│    // 1. Check duplicate                                  │
│    // 2. bcrypt hash                                      │
│    // 3. prisma.user.create()                            │
│    // 4. Send verification email                          │
│  }                                                        │
└──────────────────────────────────────────────────────────┘
       │
       ▼
[Prisma → PostgreSQL]
```

🔑 **3 lớp riêng biệt** — mỗi lớp 1 trách nhiệm.

---

## 📁 Phần 1 — Đọc `authRoute.ts` (full)

**📁 `backend/src/routes/authRoute.ts` (32 dòng)**

```typescript
import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { emailRateLimiter, signinRateLimiter } from '../middlewares/rateLimiter.js';
import * as authController from '../controllers/authController.js';
import {
  signupSchema,
  signinSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationByEmailSchema,
} from '../validations/authValidation.js';

const router = Router();

// Public routes
router.post('/signup', validate(signupSchema), authController.signup);
router.post('/signin', signinRateLimiter, validate(signinSchema), authController.signin);
router.post('/logout', authController.logout);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', emailRateLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);
router.post('/resend-verification-by-email', emailRateLimiter, validate(resendVerificationByEmailSchema), authController.resendVerificationByEmail);

// Protected routes (need verifyToken middleware)
router.get('/me', verifyToken, authController.getProfile);
router.post('/resend-verification', emailRateLimiter, verifyToken, authController.resendVerification);

export default router;
```

🔑 **Pattern route declaration:**
```
router.<method>('<path>', [middleware1, middleware2, ...], handler)
```

🔑 **Middleware chạy theo thứ tự:**
1. `signinRateLimiter` — chống brute force (10 req/15min).
2. `validate(signinSchema)` — Zod check body.
3. `authController.signin` — handler chính.

Nếu rate limit fail → throw 429, không tới validate. Nếu validate fail → throw 400, không tới handler.

---

## 📁 Phần 2 — Đọc `authController.ts` (excerpt)

**📁 `backend/src/controllers/authController.ts:15-38`**

```typescript
const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

/** POST /api/auth/signup **/
export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.signup(req.body);
    //                       ▲
    //                       req.body đã được validate bởi middleware
    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công! Vui lòng kiểm tra email để xác minh tài khoản.',
    });
  } catch (error) {
    next(error);
    //   ▲
    //   💡 Pass error sang errorHandler. KHÔNG res.json error trực tiếp.
  }
};

/** POST /api/auth/signin **/
export const signin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body;
    const { accessToken, refreshToken, user } = await authService.signin(username, password);

    // 🔑 Set refresh token vào HTTP-only cookie
    res.cookie('refreshToken', refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);

    // 🔑 Trả accessToken trong body
    res.json({ success: true, data: { accessToken, user } });
  } catch (error) {
    next(error);
  }
};
```

🔑 **Controller trách nhiệm:**
1. Parse `req.body` / `req.params` / `req.query`.
2. Gọi service (1-2 call thường).
3. Set HTTP headers/cookies.
4. `res.json(...)` với format chuẩn `{ success, data, message }`.
5. Try-catch → `next(error)`.

❌ **KHÔNG ĐƯỢC:**
- Gọi Prisma trực tiếp (đó là việc của service).
- Business logic phức tạp (ifelse, transaction).
- Sanitize sensitive fields (service đã làm).

---

## 📁 Phần 3 — Đọc `authService.ts` (excerpt)

**📁 `backend/src/services/authService.ts:62-96`** — signup

```typescript
export const signup = async (data: SignupInput): Promise<void> => {
  const { email, username, password, firstName, lastName, phone } = data;

  // 1. Check duplicate
  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) throw ApiError.badRequest('Email đã được đăng ký');

  const existingUsername = await prisma.user.findUnique({ where: { username } });
  if (existingUsername) throw ApiError.badRequest('Tên đăng nhập đã tồn tại');

  // 2. Hash password
  const passwordHash = await hashPassword(password);

  // 3. Create user
  const user = await prisma.user.create({
    data: { email, username, passwordHash, firstName, lastName, phone },
  });

  // 4. Generate verify token + save
  const verifyToken = generateSecureToken();
  await prisma.emailVerificationToken.create({
    data: {
      token: verifyToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  // 5. Send email (fire-and-forget)
  const template = emailVerificationEmail(verifyToken);
  sendEmail({ to: user.email, ...template }).catch((err) =>
    console.error('Failed to send verification email:', err),
  );
};
```

🔑 **Service trách nhiệm:**
1. Business logic (rules, validation deep).
2. Database access qua Prisma.
3. Throw `ApiError` với status code.
4. KHÔNG biết req/res (HTTP-agnostic).
5. Có thể tái sử dụng từ:
   - Controllers.
   - Cron jobs.
   - Test scripts.

---

## 🛡️ Phần 4 — Middleware chính

### `validate(schema)` — Zod validation

```typescript
export const validate = (schema: ZodSchema) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated;  // 🔑 Replace với data đã sanitized
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(ApiError.badRequest('Dữ liệu không hợp lệ'));
      }
      next(error);
    }
  };
```

🔑 Dùng: `validate(signupSchema)` — factory function trả về middleware.

### `verifyToken` — JWT auth

```typescript
export const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Yêu cầu xác thực');
    }
    const token = authHeader.split(' ')[1];
    req.user = verifyAccessToken(token);  // 🔑 Attach decoded payload
    next();
  } catch {
    next(ApiError.unauthorized('Token không hợp lệ'));
  }
};
```

### `authorize('ADMIN', 'STAFF')` — Role check

```typescript
export const authorize = (...allowedRoles: string[]) =>
  (req, res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!allowedRoles.includes(req.user.role)) {
      throw ApiError.forbidden('Truy cập bị từ chối');
    }
    next();
  };
```

Dùng: `authorize('ADMIN', 'STAFF')` — chỉ admin/staff được qua.

---

## 📋 Phần 5 — Liệt kê 24 route module

| Route prefix | Endpoint chính | Auth |
|--------------|---------------|------|
| `/api/auth` | signup, signin, logout, refresh, ... | Mixed |
| `/api/products` | list, detail, related, autocomplete | Public |
| `/api/categories` | list, tree | Public |
| `/api/cart` | get, add, update, remove | Auth |
| `/api/wishlist` | get, add, remove | Auth |
| `/api/orders` | create, my-orders, cancel | Mixed |
| `/api/payments` | vnpay/create-url, ipn, return | Mixed |
| `/api/reviews` | product/:id, create, report | Mixed |
| `/api/vouchers` | public, validate, admin CRUD | Mixed |
| `/api/users` | me, addresses, admin CRUD | Auth |
| `/api/notifications` | list, mark-read | Auth |
| `/api/reports` | dashboard, revenue, export | Admin |
| `/api/inventory` | stats, transactions, low-stock | Staff/Admin |
| `/api/suppliers` | CRUD | Staff/Admin |
| `/api/banners` | public, admin CRUD | Mixed |
| `/api/settings` | get, update | Admin |
| `/api/audit-logs` | list | Admin |
| `/api/email-templates` | list, update | Admin |
| `/api/returns` | create, list, approve, reject | Mixed |
| `/api/grn` | CRUD, confirm | Staff/Admin |
| `/api/blog` | public list, admin CRUD | Mixed |
| `/api/materials` | distinct, admin CRUD | Mixed |
| `/api/sizes` | admin CRUD | Mixed |
| `/api/vnpay-logs` | list | Admin |

---

## 📌 Tóm tắt 3 ý chính

1. **Pattern 3 lớp**: Route (URL) → Controller (HTTP) → Service (business + Prisma).
2. **Middleware chain order quan trọng**: rate limit → validate → auth → handler.
3. **Service throw `ApiError`** với status code; Controller try-catch + `next(error)`.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Sao em không gọi Prisma trong controller cho gọn?"

> Tách Service vì:
> - **Test dễ** — mock Prisma trong test service, không cần Express.
> - **Tái sử dụng** — service gọi từ cron job, không qua HTTP.
> - **Single Responsibility** — controller lo HTTP, service lo business.

### 2. "Service throw error xong, ai bắt?"

> Chain: `service throw → controller try-catch → next(error) → errorHandler middleware`.
>
> Express v5 auto catch async error nhưng em vẫn try-catch để rõ ràng.

### 3. "Middleware order có quan trọng?"

> CỰC quan trọng:
> ```typescript
> router.post('/signin', signinRateLimiter, validate(...), handler);
> ```
>
> - Rate limit ĐẦU → reject brute force trước khi validate (tiết kiệm CPU).
> - Validate TRƯỚC handler → reject malformed body trước khi business.
> - Auth giữa rate limit và handler.

### 4. "Nếu validate fail thì sao? Trả status mấy?"

> Status 400 Bad Request. Body:
> ```json
> {
>   "success": false,
>   "message": "Dữ liệu không hợp lệ",
>   "errors": [{ "field": "email", "message": "Invalid email" }]
> }
> ```

### 5. "`next(error)` khác `throw error` trong Express?"

> - **`throw`** trong async function → Express v5 auto catch.
> - **`next(error)`** explicit pass tới errorHandler — work cả v4 và v5.
>
> Em dùng `next(error)` để cross-compatible.

### 6. "Sao em map error Prisma trong errorHandler?"

> Prisma error có code (P2002 duplicate, P2025 not found). Em map sang HTTP:
> ```typescript
> if (err.code === 'P2002') return res.status(409).json({...});
> if (err.code === 'P2025') return res.status(404).json({...});
> ```
>
> User thấy message thân thiện, không lộ Prisma internals.

### 7. "Em có dùng dependency injection không?"

> KHÔNG. Em import service trực tiếp:
> ```typescript
> import * as authService from '../services/authService.js';
> ```
>
> Project nhỏ, DI overkill. Tests có thể vi.spyOn(authService, 'signup').

### 8. "Tại sao tách validate middleware riêng?"

> Reusable: schema khác nhau dùng cùng middleware.
> ```typescript
> validate(signupSchema)
> validate(signinSchema)
> validate(forgotPasswordSchema)
> ```
>
> Logic validate ở 1 chỗ → bug fix 1 chỗ.

### 9. "Có domain nào em viết khác pattern này không?"

> Vài chỗ `paymentService.handleVNPayIpn` phức tạp hơn — controller mỏng, service đa logic. Đây là exception.
>
> Generally em tuân thủ 3-layer.

### 10. "Em có pattern repository không?"

> KHÔNG explicit. Prisma đã là 1 lớp abstraction.
>
> Pure Clean Architecture sẽ có Repository tách Prisma khỏi Service — em không làm vì:
> - Project chỉ dùng 1 DB.
> - Overkill cho capstone.

---

> **Tiếp theo:** [`40-products-categories.md`](./40-products-categories.md)
