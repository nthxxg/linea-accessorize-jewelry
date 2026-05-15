# 23 — Validation + Error Handling Backend

> 🎯 **Mục tiêu:** Hiểu cách backend validate request + handle error tập trung.

---

## ⏱️ 5 phút hiểu nhanh

```
Request
   │
   ▼
[validate(schema) middleware] ──fail──► throw ApiError.badRequest
   │
   ▼
[Controller try-catch]
   │
   ▼
[Service throw ApiError or DB error]
   │
   ▼ next(error)
[errorHandler middleware] (cuối cùng)
   │
   ▼
JSON response { success: false, message, errors? }
```

🔑 **3 lớp:**
1. **Zod validate** — schema check `req.body`.
2. **ApiError** — custom Error class với HTTP status.
3. **errorHandler** — bắt mọi lỗi, format response.

---

## 🛡️ Phần 1 — Zod validate middleware

**📁 `backend/src/middlewares/validate.ts`**

```typescript
import { ZodError, ZodSchema } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';

export const validate = (schema: ZodSchema) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      // 🔑 1. Parse body với schema
      const validated = schema.parse(req.body);
      
      // 🔑 2. Replace req.body với data đã validated
      //   (Zod có thể transform: trim, coerce, ...)
      req.body = validated;
      
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        // 🔑 3. Convert Zod error → response friendly
        const errors = error.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        next(ApiError.badRequest('Dữ liệu không hợp lệ', errors));
        return;
      }
      next(error);
    }
  };
```

Dùng:
```typescript
router.post('/signup', validate(signupSchema), authController.signup);
```

---

## 🚨 Phần 2 — ApiError class

**📁 `backend/src/utils/ApiError.ts`**

```typescript
export class ApiError extends Error {
  statusCode: number;
  errors?: Array<{ field: string; message: string }>;
  
  constructor(
    statusCode: number,
    message: string,
    errors?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }

  static badRequest(msg: string, errors?: any) {
    return new ApiError(400, msg, errors);
  }

  static unauthorized(msg = 'Không có quyền truy cập') {
    return new ApiError(401, msg);
  }

  static forbidden(msg = 'Truy cập bị từ chối') {
    return new ApiError(403, msg);
  }

  static notFound(msg = 'Không tìm thấy') {
    return new ApiError(404, msg);
  }

  static conflict(msg: string) {
    return new ApiError(409, msg);
  }
}
```

🔑 **Pattern static factory** — đặt tên rõ ràng theo HTTP status:
- 400 Bad Request → `ApiError.badRequest(...)`.
- 401 Unauthorized → `ApiError.unauthorized()`.
- 403 Forbidden → `ApiError.forbidden()`.
- 404 Not Found → `ApiError.notFound()`.
- 409 Conflict → `ApiError.conflict()`.

Dùng trong service:
```typescript
if (!user) throw ApiError.notFound('Không tìm thấy người dùng');
if (existingEmail) throw ApiError.badRequest('Email đã được đăng ký');
```

---

## 🔧 Phần 3 — Error Handler middleware

**📁 `backend/src/middlewares/errorHandler.ts`** (~109 dòng)

```typescript
import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // 🔑 1. ApiError (custom)
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
  }
  
  // 🔑 2. Zod errors (nếu lọt qua middleware)
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu không hợp lệ',
      errors: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }
  
  // 🔑 3. Prisma known errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        // Unique constraint violation
        return res.status(409).json({
          success: false,
          message: 'Dữ liệu đã tồn tại',
          target: err.meta?.target,
        });
      case 'P2025':
        // Record not found
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy bản ghi',
        });
      case 'P2034':
        // Transaction conflict
        return res.status(409).json({
          success: false,
          message: 'Xung đột giao dịch, vui lòng thử lại',
        });
      case 'P2024':
        // Connection pool timeout
        return res.status(503).json({
          success: false,
          message: 'Kết nối database tạm thời quá tải',
        });
      // ...
    }
  }
  
  // 🔑 4. Prisma validation errors
  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu không hợp lệ',
    });
  }
  
  // 🔑 5. Multer errors (file upload)
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File quá lớn (max 10MB)',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Quá nhiều file (max 10)',
      });
    }
  }
  
  // 🔑 6. JSON syntax error
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Body JSON không hợp lệ',
    });
  }
  
  // 🔑 7. Unknown error
  console.error('Unhandled error:', err);
  return res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Lỗi máy chủ'
      : err.message,
    ...(process.env.NODE_ENV !== 'production' && {
      stack: err.stack,
    }),
  });
};
```

🔑 **6 case xử lý:**

| Error type | HTTP code | Khi nào? |
|-----------|-----------|----------|
| `ApiError` | 4xx custom | Service throw |
| `ZodError` | 400 | Validate fail (rare ở handler) |
| `Prisma P2002` | 409 | Unique violation (email trùng) |
| `Prisma P2025` | 404 | Record not found |
| `MulterError` | 400 | File quá lớn / nhiều |
| `SyntaxError` (JSON) | 400 | Body malformed |
| Unknown | 500 | Bug, không expected |

---

## 📋 Phần 4 — Response format chuẩn

### Success

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error

```json
{
  "success": false,
  "message": "Mô tả lỗi cho user",
  "errors": [
    { "field": "email", "message": "Email không hợp lệ" }
  ]
}
```

🔑 **Frontend (`apiClient.ts`):**
```typescript
const data = (await apiClient.post(...)).data;
return data.data;  // 🔑 Unwrap success.data
```

```typescript
catch (err) {
  toast.error(getErrorMessage(err));  // 🔑 Đọc data.message
}
```

---

## 📌 Tóm tắt 3 ý chính

1. **Zod validate middleware** sanitize `req.body` trước handler.
2. **`ApiError`** custom class với static factory (`badRequest`, `notFound`, ...).
3. **`errorHandler`** cuối middleware chain — bắt 6 loại error, format response chuẩn.

---

## ❓ Q&A cố vấn (5 câu)

### 1. "Sao không tự throw `new Error()`?"

> Vì:
> - `Error` thường không có `statusCode` → errorHandler không biết trả 400 hay 500.
> - `ApiError` có method clear: `notFound()`, `forbidden()` → semantic.
> - Customize được `errors` field cho từng case.

### 2. "Lỗi 500 có lộ stack trace cho user không?"

> Production thì KHÔNG:
> ```typescript
> message: NODE_ENV === 'production' ? 'Lỗi máy chủ' : err.message
> ```
>
> Stack trace chỉ log server-side cho debug.

### 3. "Sao em không log mọi error?"

> Em log unknown error (case 7). ApiError em không log vì đó là **expected error** (bad input).
>
> Production cần Sentry để log mọi error có context (user, request).

### 4. "Prisma error code P2002 nghĩa là gì?"

> Unique constraint violation. Vd: insert email đã tồn tại → P2002.
>
> Em map → HTTP 409 Conflict + message "Dữ liệu đã tồn tại".

### 5. "Tại sao em validate cả frontend lẫn backend?"

> - **Frontend** = UX (show error inline trước khi submit).
> - **Backend** = SECURITY (attacker bypass frontend).
>
> Backend ALWAYS source of truth. Frontend chỉ filter sớm.

---

> **Tiếp theo:** [`70-admin-rbac-audit.md`](./70-admin-rbac-audit.md)
