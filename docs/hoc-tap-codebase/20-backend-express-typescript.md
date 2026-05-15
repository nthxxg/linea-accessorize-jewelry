# 20 — Backend Express + TypeScript

> 🎯 **Mục tiêu:** Hiểu cách Express server khởi tạo, middleware chain, mount routes.

---

## ⏱️ 5 phút hiểu nhanh

```
[HTTP request từ frontend]
       │
       ▼
┌─────────────────────────────────────────────────┐
│ MIDDLEWARE CHAIN (theo thứ tự)                 │
│                                                 │
│  1. helmet         → security headers           │
│  2. cors           → cho phép cross-origin      │
│  3. morgan         → log request                │
│  4. express.json   → parse body                 │
│  5. cookieParser   → parse cookie               │
│  6. auditLogger    → log mutations              │
│  7. Routes         → /api/auth, /api/products...│
│  8. errorHandler   → bắt mọi lỗi (CUỐI cùng)   │
└─────────────────────────────────────────────────┘
       │
       ▼
[HTTP response → frontend]
```

🔑 **Thứ tự middleware quan trọng:** Express chạy theo thứ tự `app.use()`.

---

## 📁 Phần 1 — Entry point

### `backend/src/index.ts` (20 dòng)

```typescript
import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import { env } from './config/env.js';
import { initMailer } from './services/emailService.js';

const PORT = env.PORT || 3001;

(async () => {
  try {
    await initMailer();  // 🔑 Khởi tạo SMTP trước khi listen
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);  // 🔑 Exit code 1 = lỗi
  }
})();
```

🔑 **Pattern IIFE async:** `(async () => {...})()` — wrap top-level await trong async function (vì ESM Node yêu cầu).

---

## 🔧 Phần 2 — Đọc `app.ts` từng dòng

**📁 `backend/src/app.ts` (106 dòng, full)**

### Imports (line 1-35)

```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { corsOptions } from './config/cors.js';
import { errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/authRoute.js';
// ... 24 route imports
import { auditLogger } from './middlewares/auditLogger.js';
import { v2 as cloudinary } from 'cloudinary';
```

🔑 **`.js` extension** trong import path: Node ESM yêu cầu (Node resolve `.js` → `.ts` tự động khi compile).

### Cloudinary config (line 37-41)

```typescript
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});
```

🔑 Init Cloudinary SDK 1 lần cho cả app.

### Middleware stack (line 43-71)

```typescript
const app = express();

// 1. SECURITY
app.use(helmet());
// 🔑 Set security headers: X-Frame-Options, X-Content-Type-Options, CSP, HSTS

// 2. CORS
app.use(cors(corsOptions));
// 🔑 Cho phép frontend port 8080 call API. corsOptions trong config/cors.ts

// 3. LOGGING
app.use(morgan('dev'));
// 🔑 Log: GET /api/products 200 12.345 ms

// 4. BODY PARSING
app.use(express.json());
// 🔑 Parse application/json body → req.body

app.use(express.urlencoded({ extended: true }));
// 🔑 Parse application/x-www-form-urlencoded

// 5. COOKIE PARSING
app.use(cookieParser());
// 🔑 Parse Cookie header → req.cookies (cho refresh token)

// 6. HEALTH CHECK (BEFORE audit logger)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 7. AUDIT LOGGER
app.use(auditLogger);
// 🔑 Log mọi POST/PUT/PATCH/DELETE vào bảng AuditLog
```

### Mount routes (line 74-98)

```typescript
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/vouchers', voucherRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/settings', systemSettingRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/vnpay-logs', vnpayLogRoutes);
app.use('/api/email-templates', emailTemplateRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/grn', grnRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/sizes', sizeRoutes);
```

🔑 **24 route module** — mỗi domain 1 router. Express compose như tree.

### Error handler (line 100-103)

```typescript
app.use(errorHandler);
//      ▲
//      💡 PHẢI đặt cuối cùng (sau routes)
//        Express v5 auto catch async errors.
```

---

## 🛡️ Phần 3 — Middleware là gì?

### Định nghĩa

Middleware = function có 3 tham số `(req, res, next)`:

```typescript
const myMiddleware = (req, res, next) => {
  // Làm việc gì đó với req
  console.log(`${req.method} ${req.path}`);
  next();  // 🔑 Pass control sang middleware tiếp theo
};
```

### Lifecycle

```
Request → MW1 → MW2 → MW3 → Handler → Response
            │
            └─ next(error) → Error Handler
```

🔑 **Quy tắc:**
- Gọi `next()` → tiếp middleware kế.
- Gọi `next(error)` → skip mọi MW, đến error handler.
- KHÔNG gọi `next()` mà cũng không `res.send()` → request hang!

### Error middleware đặc biệt (4 tham số)

```typescript
const errorHandler = (err, req, res, next) => {
  //                    ▲ 4 tham số → Express biết là error MW
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message,
  });
};

app.use(errorHandler);  // 🔑 Đặt CUỐI cùng
```

---

## ⚙️ Phần 4 — Config files

### `config/env.ts`

```typescript
import dotenv from 'dotenv';
dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:8080',
  SMTP_HOST: process.env.SMTP_HOST || '',
  // ... VNPay, Cloudinary, etc.
};
```

🔑 **`!` non-null assertion** = "tôi đảm bảo không null". Nếu undefined ở runtime, server crash sớm (good for required env).

### `config/cors.ts`

```typescript
export const corsOptions: CorsOptions = {
  origin: env.CORS_ORIGIN,           // http://localhost:8080
  credentials: true,                  // Allow cookie
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
```

### `config/database.ts`

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export default prisma;
```

🔑 **Singleton** Prisma client — chia sẻ qua app.

---

## 📌 Tóm tắt 3 ý chính

1. **Middleware chain theo thứ tự `app.use()`** — security → CORS → log → parse → audit → routes → errorHandler.
2. **`errorHandler` PHẢI ở cuối** với 4 tham số `(err, req, res, next)`.
3. **24 route module mount qua `app.use('/api/...', router)`** — mỗi domain 1 router file.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Middleware là gì? Khác handler thế nào?"

> Middleware = function `(req, res, next)` chạy giữa request và handler. Handler là middleware cuối (gọi `res.send/json`, không gọi `next()`).
>
> Middleware có thể:
> - Modify `req` (add `req.user` từ JWT).
> - Reject request (auth fail).
> - Log, cache, rate limit.

### 2. "Tại sao errorHandler phải đặt cuối cùng?"

> Express scan middleware theo thứ tự. Error MW (4 tham số) chỉ trigger khi:
> - Có middleware trước gọi `next(error)`.
> - Hoặc async handler throw (Express v5).
>
> Nếu đặt errorHandler đầu → routes phía sau không reach errorHandler khi lỗi → request hang.

### 3. "`helmet()` bảo vệ khỏi attack gì?"

> Set ~12 security header:
> - `X-Frame-Options: DENY` chống clickjacking.
> - `X-Content-Type-Options: nosniff` chống MIME sniffing.
> - `Strict-Transport-Security` ép HTTPS.
> - `Content-Security-Policy` chống XSS.

### 4. "Sao em dùng Express 4 mà không Fastify/Hono?"

> Express:
> - **Đơn giản nhất**, em học nhanh.
> - **Cộng đồng lớn**, tutorial nhiều.
> - **Middleware ecosystem** phong phú.
>
> Fastify nhanh hơn (2-3x) nhưng ít tài liệu hơn. Hono mới, chưa stable. Capstone Express vừa đủ.

### 5. "Em handle async error thế nào?"

> Express v5 (mới) auto catch async errors:
> ```typescript
> app.get('/path', async (req, res) => {
>   throw new Error('boom');  // Auto đến errorHandler
> });
> ```
>
> Em đang dùng Express v4.21 + manual try-catch trong controllers:
> ```typescript
> try { ... } catch (error) { next(error); }
> ```

### 6. "Sao em mount /api/health TRƯỚC auditLogger?"

> Health check là GET endpoint không có business action — không cần log.
> Đặt trước auditLogger → MW này skip cho health check → giảm noise trong audit log.

### 7. "CORS là gì? Backend em config thế nào?"

> Cross-Origin Resource Sharing — browser security model chặn request từ domain khác.
>
> Em config:
> - `origin: 'http://localhost:8080'` — chỉ FE port 8080 được call.
> - `credentials: true` — cho phép gửi cookie cross-origin.
> - Allow methods: GET/POST/PUT/PATCH/DELETE.

### 8. "Em có rate limit global không?"

> KHÔNG. Em rate limit per-endpoint:
> - `signinRateLimiter` cho `/auth/signin` (10/15min).
> - `emailRateLimiter` cho email actions (3/15min).
>
> Global rate limit có thể quá strict (chặn cả user thường).

### 9. "Logging em dùng gì?"

> `morgan('dev')` — request log dạng colorful:
> ```
> GET /api/products 200 12.345 ms - 1234
> ```
>
> Production cần structured log: Pino, Winston. Capstone đơn giản.

### 10. "Em có graceful shutdown không?"

> CHƯA. Khi process bị `SIGTERM` (deploy), em nên:
> ```typescript
> process.on('SIGTERM', () => {
>   server.close();  // Close HTTP server
>   prisma.$disconnect();  // Close DB connections
>   process.exit(0);
> });
> ```
>
> Improve: thêm graceful shutdown cho production.

---

> **Tiếp theo:** [`21-routes-controllers-services.md`](./21-routes-controllers-services.md)
