# Luồng Xử Lý Request/Response — Backend Linea Jewelry

> **Mục đích:** Tài liệu này giải thích rõ cách backend nhận một HTTP request từ frontend, xử lý nó qua các tầng (layer), rồi trả về response. Đây cũng là tài liệu giải thích tại sao `authService.ts` lại trống.

---

## 1. Kiến Trúc Tổng Quan (Wireframe)

Sơ đồ dưới đây mô tả đúng luồng thực tế trong codebase (khác một chút so với sơ đồ ban đầu):

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            FRONTEND (React)                             │
│                    axios.post('/api/auth/signin', body)                 │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTP Request
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        app.ts  (Entry Point)                            │
│                                                                         │
│  ① Global Middleware (áp dụng cho TẤT CẢ request):                     │
│     helmet()       → Bảo mật HTTP headers                              │
│     cors()         → Cho phép frontend gọi API                         │
│     morgan()       → Log request ra console (dev)                      │
│     express.json() → Parse JSON body thành req.body                    │
│     cookieParser() → Parse cookies (dùng cho refresh token)            │
│     auditLogger    → Ghi log mọi thao tác POST/PUT/PATCH/DELETE        │
│                                                                         │
│  ② Route matching: app.use('/api/auth', authRoutes)                    │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     routes/authRoute.ts (Router)                        │
│                                                                         │
│  Định nghĩa từng endpoint + GẮN middleware stack cho từng endpoint:    │
│                                                                         │
│  POST /signin:                                                          │
│    [signinRateLimiter] → [validate(signinSchema)] → authController.signin │
│                                                                         │
│  GET /me:                                                               │
│    [verifyToken] → authController.getProfile                            │
│                                                                         │
│  ⚠️  Middleware KHÔNG phải 1 layer riêng — chúng được gắn trực tiếp    │
│      vào từng route cụ thể (per-endpoint middleware)                    │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  middlewares/  (Chạy theo thứ tự gắn)                   │
│                                                                         │
│  rateLimiter.ts  → Giới hạn số lần gửi request (chống brute force)     │
│  validate.ts     → Kiểm tra format dữ liệu đầu vào (Zod schema)        │
│  auth.ts         → Xác thực JWT, gắn thông tin user vào req.user       │
│  authorize.ts    → Kiểm tra quyền truy cập (ADMIN / STAFF / CUSTOMER)  │
│  upload.ts       → Xử lý file upload (Multer + Cloudinary)             │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ (nếu tất cả middleware đều pass)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                controllers/authController.ts (Controller)               │
│                                                                         │
│  - Nhận req, lấy dữ liệu từ req.body / req.params / req.user           │
│  - Gọi service tương ứng                                               │
│  - Trả res.json() hoặc gọi next(error) nếu lỗi                         │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   services/categoryService.ts (Service)                 │
│                        (Ví dụ: module khác đúng pattern)                │
│                                                                         │
│  - Chứa toàn bộ business logic                                          │
│  - Gọi Prisma để đọc/ghi database                                      │
│  - KHÔNG biết gì về HTTP (không có req, res, next ở đây)               │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     Prisma Client  (Data Access Layer)                  │
│                        backend/src/config/database.ts                   │
│                                                                         │
│  - Là ORM — không có "Model" folder riêng trong dự án này              │
│  - Prisma client CHÍNH LÀ tầng Model                                   │
│  - Schema định nghĩa tại: backend/prisma/schema.prisma                 │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
                   ┌────────────────────────┐
                   │  Database (PostgreSQL)  │
                   └────────────────────────┘
                                │
                    (Response đi ngược lại)
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                middlewares/errorHandler.ts (Global Error Handler)        │
│                                                                         │
│  Được đăng ký CUỐI CÙNG trong app.ts.                                  │
│  Bắt mọi lỗi được gọi qua next(error):                                 │
│  - ApiError     → trả status code + message đã định nghĩa              │
│  - Prisma P2002 → trả 409 Conflict (duplicate key)                     │
│  - Prisma P2025 → trả 404 Not Found                                    │
│  - Multer error → trả 400 (file quá lớn, quá nhiều file...)            │
│  - Lỗi khác    → trả 500 Internal Server Error                         │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTP Response
                                ▼
                   ┌────────────────────────┐
                   │   FRONTEND (React)      │
                   │   nhận response JSON    │
                   └────────────────────────┘
```

---

## 2. Giải Thích Từng Tầng (Layer)

### Tầng 1 — `app.ts` (Entry Point)
**File:** `backend/src/app.ts`

Đây là nơi khởi tạo toàn bộ ứng dụng Express. Nó làm 3 việc chính:

1. **Gắn global middleware** — chạy với mọi request đến bất kỳ endpoint nào
2. **Đăng ký routes** — mỗi `app.use('/api/xxx', xxxRoutes)` là một nhóm endpoint
3. **Đăng ký error handler cuối cùng** — `app.use(errorHandler)` phải đứng cuối

```typescript
// Trích từ app.ts
app.use(helmet());           // Bảo mật
app.use(cors(corsOptions));  // Cho phép cross-origin
app.use(express.json());     // Parse body JSON
app.use(cookieParser());     // Parse cookies
app.use(auditLogger);        // Log mutations

app.use('/api/auth', authRoutes);       // → authRoute.ts
app.use('/api/products', productRoutes); // → productRoute.ts
// ... 20 routes khác

app.use(errorHandler);  // ← PHẢI đứng cuối
```

---

### Tầng 2 — `routes/` (Router)
**Ví dụ:** `backend/src/routes/authRoute.ts`

Router định nghĩa endpoint cụ thể và quyết định middleware nào sẽ chạy cho endpoint đó. Đây là điểm quan trọng: **middleware được gắn per-endpoint, không phải per-router.**

```typescript
// authRoute.ts
router.post('/signin',
  signinRateLimiter,          // ← chỉ áp dụng cho /signin
  validate(signinSchema),     // ← validate input trước khi vào controller
  authController.signin       // ← handler cuối cùng
);

router.get('/me',
  verifyToken,                // ← chỉ /me mới cần xác thực JWT
  authController.getProfile
);

// /logout không cần verifyToken — ai cũng có thể logout
router.post('/logout', authController.logout);
```

**Lý do thiết kế như vậy:** Mỗi endpoint có yêu cầu bảo mật khác nhau. Endpoint public không cần `verifyToken`; endpoint chỉ admin mới cần thêm `authorize('ADMIN')`.

---

### Tầng 3 — `middlewares/` (7 file)
**Folder:** `backend/src/middlewares/`

Middleware là hàm chạy **trước khi** đến controller. Mỗi middleware nhận `(req, res, next)` và quyết định: tiếp tục (gọi `next()`) hay dừng lại (trả lỗi).

| File | Làm gì | Khi nào dùng |
|------|--------|-------------|
| `auth.ts` → `verifyToken` | Kiểm tra JWT trong `Authorization: Bearer <token>`, gắn `req.user` | Route yêu cầu đăng nhập |
| `auth.ts` → `optionalAuth` | Thử lấy JWT, nếu không có thì bỏ qua (không báo lỗi) | Route cho phép cả guest lẫn user |
| `authorize.ts` | Kiểm tra `req.user.role` có trong danh sách được phép không | Route chỉ dành cho ADMIN hoặc STAFF |
| `validate.ts` | Parse input qua Zod schema, trả 400 nếu sai format | Mọi endpoint nhận data từ client |
| `errorHandler.ts` | Bắt tất cả lỗi được `next(error)` và format thành JSON | Global — đăng ký 1 lần trong app.ts |
| `upload.ts` | Xử lý multipart form data, upload ảnh lên Cloudinary | Endpoint tạo/cập nhật sản phẩm, banner |
| `auditLogger.ts` | Sau response, ghi log vào bảng `AuditLog` trong DB | Global — mọi POST/PUT/PATCH/DELETE |
| `rateLimiter.ts` | Giới hạn tần suất (10 lần/15 phút cho signin, 3 lần/15 phút cho email) | Endpoint đăng nhập và gửi email |

**Ví dụ `verifyToken`** (`auth.ts:34`):
```typescript
export const verifyToken = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]; // Lấy token sau "Bearer "
    const decoded = verifyAccessToken(token);               // Kiểm tra JWT signature
    req.user = decoded;  // { userId, email, role }         // Gắn vào request
    next();              // Cho đi tiếp
  } catch (error) {
    next(ApiError.unauthorized('Token không hợp lệ'));       // Dừng, trả 401
  }
};
```

---

### Tầng 4 — `controllers/` (27 file)
**Ví dụ:** `backend/src/controllers/authController.ts`

Controller là **thin layer** (tầng mỏng) — nhiệm vụ chính là:
1. Lấy data từ `req.body`, `req.params`, `req.user`
2. Gọi service tương ứng
3. Trả `res.json()` khi thành công
4. Gọi `next(error)` khi có lỗi (để errorHandler xử lý)

Controller **KHÔNG** nên chứa business logic phức tạp.

```typescript
// Ví dụ controller đúng pattern (từ categoryController.ts)
export const create = async (req, res, next) => {
  try {
    const category = await categoryService.createCategory(req.body); // Gọi service
    res.status(201).json({ success: true, data: category });          // Trả response
  } catch (error) {
    next(error); // Chuyển lỗi cho errorHandler
  }
};
```

---

### Tầng 5 — `services/` (25 file có nội dung)
**Ví dụ:** `backend/src/services/orderService.ts`

Service là **nơi business logic thực sự sống**. Đây là tầng quan trọng nhất:
- Kiểm tra nghiệp vụ (tồn kho, quyền, trạng thái hợp lệ...)
- Gọi Prisma để đọc/ghi database
- Xử lý transaction khi cần nhiều bước

```typescript
// Ví dụ từ orderService.ts
export const createOrder = async (userId, input) => {
  return prisma.$transaction(async (tx) => {
    // 1. Kiểm tra sản phẩm còn hàng không
    // 2. Tính tổng tiền
    // 3. Áp dụng voucher nếu có
    // 4. Tạo order + items + payment record
    // 5. Trừ tồn kho
    // 6. Gửi email xác nhận
    // Nếu bất kỳ bước nào thất bại → rollback tất cả
  });
};
```

---

### Tầng 6 — Prisma Client (Data Access Layer)
**File:** `backend/src/config/database.ts`

Prisma là ORM (Object-Relational Mapper) — nó thay thế cho việc viết SQL thủ công. Trong dự án này **không có folder "models" riêng** — Prisma client chính là tầng model.

Schema (cấu trúc bảng) được định nghĩa tại `backend/prisma/schema.prisma`, gồm 30+ model: User, Product, Order, Category, Voucher, Review, v.v.

```typescript
// Prisma singleton (database.ts)
const prisma = new PrismaClient();

// Dùng trong service như sau:
const user = await prisma.user.findUnique({ where: { email } });
const order = await prisma.order.create({ data: {...} });
```

---

## 3. Ví Dụ Trace Đầy Đủ — `POST /api/auth/signin`

Đây là luồng cụ thể khi user đăng nhập:

```
Bước 1: Frontend gửi request
────────────────────────────
POST /api/auth/signin
Headers: { Content-Type: application/json }
Body: { "username": "john123", "password": "Abc@1234" }

Bước 2: app.ts — Global middleware
────────────────────────────────────
→ helmet() gắn security headers
→ cors() kiểm tra origin hợp lệ
→ morgan() log request ra console: "POST /api/auth/signin 200 45ms"
→ express.json() parse body → req.body = { username: "john123", password: "Abc@1234" }
→ cookieParser() parse cookies (không có cookie lúc này)
→ auditLogger ghi lại sau khi response hoàn tất

Bước 3: app.ts → khớp route
─────────────────────────────
app.use('/api/auth', authRoutes)  →  vào authRoute.ts, path còn lại: /signin

Bước 4: authRoute.ts — Tìm endpoint khớp
──────────────────────────────────────────
router.post('/signin', signinRateLimiter, validate(signinSchema), authController.signin)

Bước 5: Middleware 1 — signinRateLimiter
─────────────────────────────────────────
→ Kiểm tra IP này đã gửi quá 10 lần/15 phút chưa
→ Chưa quá giới hạn → gọi next()

Bước 6: Middleware 2 — validate(signinSchema)
──────────────────────────────────────────────
→ Zod parse req.body theo schema:
  { username: z.string().min(3), password: z.string().min(8) }
→ Hợp lệ → gọi next()

Bước 7: authController.signin
───────────────────────────────
→ Lấy { username, password } từ req.body

→ prisma.user.findUnique({ where: { username } })
  → Tìm thấy user trong database

→ So sánh password với hash (bcrypt)
  → Khớp

→ Kiểm tra user.emailVerifiedAt != null
  → Email đã xác minh → tiếp tục

→ Xoá refresh token cũ: prisma.refreshToken.deleteMany(...)

→ Tạo tokens:
  - accessToken  = JWT ký bằng JWT_SECRET, hết hạn sau 15 phút
  - refreshToken = JWT ký bằng JWT_REFRESH_SECRET, hết hạn sau 7 ngày

→ Lưu refreshToken vào database: prisma.refreshToken.create(...)

→ Gắn refreshToken vào cookie (httpOnly, secure)

→ Trả response:
  res.status(200).json({
    success: true,
    data: {
      accessToken: "eyJhbG...",
      user: { id, email, username, firstName, ... } // không có passwordHash
    }
  })

Bước 8: Frontend nhận response
────────────────────────────────
→ Lưu accessToken vào localStorage/memory
→ Dùng accessToken cho các request tiếp theo:
  Authorization: Bearer eyJhbG...
```

---

## 4. Ví Dụ Trace Đầy Đủ — `POST /api/orders` (Luồng Phức Tạp)

```
Bước 1: Frontend gửi request
────────────────────────────
POST /api/orders
Headers: { Authorization: "Bearer <accessToken>" }
Body: {
  items: [{ productId: "...", quantity: 2 }],
  paymentMethod: "COD",
  recipientName: "Nguyễn Văn A",
  shippingAddress: "123 Lê Lợi, Q1, TP.HCM"
}

Bước 2–3: Tương tự như trên (global middleware + route matching)

Bước 4: orderRoute.ts → Middleware stack cho POST /
─────────────────────────────────────────────────────
→ optionalAuth (không bắt buộc login — guest cũng đặt được)
  → Có Bearer token → decode → req.user = { userId, email, role: "CUSTOMER" }

→ validate(createOrderSchema) → Zod kiểm tra body hợp lệ → pass

Bước 5: orderController.createOrder
──────────────────────────────────────
→ Gọi orderService.createOrder(req.user.userId, req.body)

Bước 6: orderService.createOrder
──────────────────────────────────
→ prisma.$transaction(async (tx) => {

    ① Kiểm tra từng sản phẩm:
       - Tìm product trong DB
       - Kiểm tra status === 'ACTIVE'
       - Kiểm tra stockQuantity >= quantity
       - Nếu sai → throw ApiError → ROLLBACK toàn bộ transaction

    ② Tạo mã đơn hàng (ví dụ: "ORD-20260506-0001")

    ③ Tính tổng tiền:
       subtotal = sum(price × quantity)
       shippingFee = ...
       discount = voucher ? ... : 0
       total = subtotal + shippingFee - discount

    ④ Kiểm tra voucher (nếu có):
       - Voucher có hết hạn chưa?
       - Đã dùng hết số lần chưa?
       - Đơn hàng có đủ điều kiện tối thiểu không?

    ⑤ Tạo bản ghi:
       prisma.order.create({
         data: {
           orderCode, userId, status: "PENDING", total,
           items: { create: [...] },
           payment: { create: { method: "COD", status: "PENDING" } },
           statusHistory: { create: [{ status: "PENDING", note: "Đơn mới" }] }
         }
       })

    ⑥ Trừ tồn kho:
       prisma.product.update({ where: { id }, data: { stockQuantity: { decrement: qty } } })

    ⑦ Nếu mọi bước thành công → COMMIT transaction
       Nếu bất kỳ bước nào lỗi → ROLLBACK (không có gì được ghi vào DB)
  })

→ Gửi email xác nhận (async, không block response)
→ Tạo notification cho user

Bước 7: Controller nhận kết quả → trả response
─────────────────────────────────────────────────
res.status(201).json({ success: true, data: order })
```

---

## 5. Tại Sao `authService.ts` Trống?

### Xác nhận thực tế

File `backend/src/services/authService.ts` **hoàn toàn trống** (1 dòng trắng, 0 bytes nội dung). Đây là **lỗi thiếu nhất quán kiến trúc**, không phải thiết kế có chủ đích.

### So sánh: Pattern đúng vs Auth hiện tại

```
┌──────────────────────────────────────────────────────────────┐
│                     PATTERN ĐÚNG (24/25 module)              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Route → Controller → Service → Prisma                      │
│                                                              │
│  categoryRoute.ts                                            │
│    → categoryController.create()                            │
│         → categoryService.createCategory()     ← logic ở đây│
│              → prisma.category.create()                     │
│                                                              │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                   AUTH HIỆN TẠI (lỗi pattern)                │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Route → Controller → Prisma  (bỏ qua tầng Service)         │
│                                                              │
│  authRoute.ts                                                │
│    → authController.signin()   ← logic nằm TRONG controller │
│         → prisma.user.findUnique()                          │
│         → hashPassword()                                    │
│         → generateAccessToken()                             │
│         → prisma.refreshToken.create()                      │
│         (authService.ts trống — không được gọi)             │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Ảnh hưởng thực tế

| Vấn đề | Giải thích |
|--------|-----------|
| Khó test đơn vị | Muốn test logic signin phải mock toàn bộ Express, thay vì chỉ gọi `authService.signin()` |
| Khó tái sử dụng | Nếu module khác (ví dụ: adminController) cần logic xác thực, không có gì để import |
| Controller quá "béo" | `authController.ts` chứa cả business logic lẫn HTTP concern — vi phạm nguyên tắc Single Responsibility |

### Kết luận về `authService.ts`

File này được tạo ra theo convention (quy ước đặt tên) nhưng chưa bao giờ được điền nội dung. Auth logic đi thẳng từ controller → Prisma, bỏ qua tầng service. **Dự án vẫn hoạt động đúng**, nhưng pattern không nhất quán với các module khác.

---

## 6. Tổng Kết: Sơ Đồ So Sánh Với Hình Gốc

Sơ đồ bạn vẽ **gần đúng**, nhưng có 2 điểm cần điều chỉnh:

```
Sơ đồ của bạn:              Sơ đồ thực tế:
─────────────────────        ──────────────────────────────────
Frontend                     Frontend
  ↓                            ↓
app.ts               →       app.ts  (global middleware ở đây)
  ↓                            ↓
routes               →       routes  (middleware GẮN VÀO từng route)
  ↓                            ↓
middlewares          →       [verifyToken] → [authorize] → [validate]
  ↓ (thành mũi tên lên)        ↓  (không có mũi tên ngược lên routes)
controllers          →       controllers
  ↓                            ↓
services             →       services  (authService.ts TRỐNG — exception)
  ↓                            ↓
Models (Prisma)      →       Prisma Client  (không có "Models" folder)
  ↓                            ↓
                             Database
```

**Hai điểm khác:**
1. **Middleware không phải 1 layer tách biệt** — chúng được gắn trực tiếp vào từng route trong file route, không phải một box riêng sau routes
2. **Không có "Models" folder** — Prisma client chính là data access layer, schema định nghĩa tại `prisma/schema.prisma`

---

## 7. Danh Sách File Theo Từng Tầng

```
backend/src/
├── app.ts                          ← Entry point, global middleware, route registration
├── index.ts                        ← Start server tại port 3001
│
├── config/
│   ├── database.ts                 ← Prisma client singleton
│   ├── cors.ts                     ← CORS config (cho phép localhost:8080)
│   └── env.ts                      ← Environment variables
│
├── routes/          (26 files)     ← Định nghĩa endpoint + gắn middleware
│   ├── authRoute.ts
│   ├── productRoute.ts
│   └── ...
│
├── middlewares/     (7 files)      ← Tái sử dụng được, gắn vào route
│   ├── auth.ts         verifyToken, optionalAuth
│   ├── authorize.ts    authorize('ADMIN', 'STAFF')
│   ├── validate.ts     validate(zodSchema)
│   ├── errorHandler.ts Global error handler (cuối app.ts)
│   ├── upload.ts       Multer + Cloudinary
│   ├── auditLogger.ts  Ghi log POST/PUT/PATCH/DELETE
│   └── rateLimiter.ts  Giới hạn tần suất request
│
├── controllers/     (27 files)     ← Thin layer: nhận req, gọi service, trả res
│   ├── authController.ts  ← ⚠️ Exception: chứa cả logic (thiếu service)
│   ├── productController.ts
│   └── ...
│
├── services/        (25 files có nội dung + 1 trống)  ← Business logic + Prisma
│   ├── authService.ts      ← ⚠️ TRỐNG (lỗi pattern)
│   ├── orderService.ts     ← 721 dòng, phức tạp nhất
│   ├── productService.ts   ← 612 dòng
│   └── ...
│
├── validations/     (14 files)     ← Zod schema cho từng endpoint
│   ├── authValidation.ts
│   ├── productValidation.ts
│   └── ...
│
├── utils/                          ← Helper functions
│   ├── jwt.ts              generateAccessToken, verifyAccessToken
│   ├── hash.ts             hashPassword, comparePassword (bcrypt)
│   ├── ApiError.ts         Custom error class (badRequest, unauthorized, forbidden...)
│   ├── pagination.ts       Helper phân trang
│   └── ...
│
└── prisma/
    └── schema.prisma               ← 30+ models: User, Product, Order, Category...
```
