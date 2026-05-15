# 13 — API Service Layer (Axios)

> 🎯 **Mục tiêu:** Hiểu **mọi request frontend đi qua đâu, được xử lý thế nào**, đặc biệt là JWT refresh interceptor. Đọc kỹ `apiClient.ts` (181 dòng).

---

## ⏱️ 5 phút hiểu nhanh

```
┌────────────────────────────────────────────────────────────────────┐
│                                                                    │
│  Component                                                         │
│      │                                                             │
│      ▼ Gọi hook (useProduct, useOrder, ...)                       │
│  React Query hook                                                  │
│      │                                                             │
│      ▼ Gọi service function                                       │
│  Service (productService.ts, authService.ts, ...)                  │
│      │                                                             │
│      ▼ Gọi apiClient                                              │
│  ┌─────────────────────────────────────────────────┐               │
│  │  apiClient (Axios instance)                     │               │
│  │  ├─ Request Interceptor                         │               │
│  │  │  ├─ Đọc accessToken từ localStorage          │               │
│  │  │  ├─ Decode JWT exp                           │               │
│  │  │  ├─ Nếu < 60s hết hạn → refresh trước       │               │
│  │  │  └─ Attach Bearer header                     │               │
│  │  │                                              │               │
│  │  ├─ Send HTTP request                           │               │
│  │  │                                              │               │
│  │  ├─ Response Interceptor                        │               │
│  │  │  ├─ Nếu 200 → return data                   │               │
│  │  │  ├─ Nếu 401 → thử refresh + retry 1 lần     │               │
│  │  │  └─ Nếu timeout → tag isTimeout=true        │               │
│  └─────────────────────────────────────────────────┘               │
│      │                                                             │
│      ▼ HTTPS                                                       │
│  Backend Express API                                               │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

🔑 **3 vai trò chính của apiClient:**
1. **Attach auth token** — mỗi request tự gắn `Authorization: Bearer xxx`.
2. **Preemptive refresh** — token sắp hết hạn (<60s) → refresh trước, tránh 401 giữa upload.
3. **Reactive refresh** — nhỡ 401 → thử refresh + retry 1 lần.

---

## 📁 Phần 1 — Đọc `apiClient.ts` từng dòng

**Path:** `src/services/apiClient.ts`

### Phần 1.1: Khởi tạo Axios instance (line 22-28)

```typescript
const apiClient = axios.create({
  baseURL: `${env.API_URL}/api`,    // 👉 vd: http://localhost:3001/api
  timeout: 15_000,                   // 🔑 15 giây timeout
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,             // 🔑 Bật để gửi cookie
});
```

🔑 **Giải thích từng option:**

| Option | Ý nghĩa | Hậu quả nếu thiếu |
|--------|---------|-------------------|
| `baseURL` | Prefix mọi URL request | Phải nhập đủ URL mỗi call: `apiClient.get('http://...')` |
| `timeout: 15_000` | 15s mới abort request | Nếu backend treo, request đợi vô tận |
| `withCredentials: true` | Browser gửi cookies kèm request | Refresh token cookie không gửi → không refresh được |
| `Content-Type: application/json` | Default body type | Backend không parse được JSON body |

💡 **`15_000`** là cú pháp **numeric separator** của TypeScript — tương đương `15000` nhưng dễ đọc hơn.

### Phần 1.2: Decode JWT expiry (line 38-51)

```typescript
function decodeJwtExp(token: string): number | null {
  try {
    const payloadPart = token.split('.')[1];
    //  ▲
    //  💡 JWT có 3 phần: header.payload.signature
    //     [0] = header, [1] = payload, [2] = signature
    if (!payloadPart) return null;

    // 🔑 base64url → base64
    // JWT dùng base64url (URL-safe): - thay +, _ thay /
    const b64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');

    // 🔑 Padding lại = (base64 spec yêu cầu độ dài chia 4)
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);

    // 🔑 atob() là built-in browser API decode base64 → string
    const json = atob(padded);
    const payload = JSON.parse(json);
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;  // Token malformed → trả null, fallback reactive
  }
}
```

🔑 **Vì sao không dùng thư viện `jsonwebtoken` ở client?**
- `jsonwebtoken` ~30KB, có verify signature.
- Client **không cần verify** (đã do backend lo).
- Chỉ cần đọc `exp` để biết khi nào refresh.
- Tự code 15 dòng, không add dependency.

### Phần 1.3: Refresh promise singleton (line 53-75)

```typescript
let refreshPromise: Promise<string> | null = null;
// ▲
// 🔑 Module-level variable — chỉ 1 instance trong cả app

async function refreshAccessToken(): Promise<string> {
  // 👉 1. Nếu đang có refresh đang chạy → await luôn promise đó
  if (refreshPromise) return refreshPromise;

  // 🔑 2. Tạo promise refresh mới, lưu vào biến module-level
  refreshPromise = (async () => {
    try {
      const { data } = await axios.post(
        `${env.API_URL}/api/auth/refresh-token`,
        {},
        { withCredentials: true },
        //  ▲
        //  💡 Phải set lại vì dùng axios trực tiếp, không qua apiClient
      );
      const newToken: string = data.data.accessToken;
      localStorage.setItem('accessToken', newToken);
      return newToken;
    } finally {
      refreshPromise = null;  // 🔑 3. Reset khi xong (success hoặc fail)
    }
  })();

  return refreshPromise;
}
```

🔑 **Tại sao dùng pattern này?**

**Scenario:** 5 request cùng lúc thấy token sắp hết hạn → cùng gọi `refreshAccessToken()`.

**Không có singleton:**
- 5 request → 5 lần `POST /refresh-token`.
- Backend: token rotation xoá refresh cũ, cấp mới × 5 lần.
- Kết quả: 4 trong 5 token sẽ "stale" → 401 cascading.

**Có singleton:**
- Request 1 set `refreshPromise = newPromise`.
- Request 2-5 đến: thấy `refreshPromise !== null` → await luôn.
- Tất cả nhận token mới giống nhau.

💡 **Tại sao dùng axios trực tiếp (không qua apiClient)?**
- Nếu dùng `apiClient.post('/auth/refresh-token')`, response interceptor có thể trigger refresh đệ quy nếu refresh fail → vòng lặp vô tận.
- Dùng `axios` raw bypass interceptor.

### Phần 1.4: Request Interceptor (line 77-110)

```typescript
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = localStorage.getItem('accessToken');

    // 🔑 PREEMPTIVE REFRESH
    if (token) {
      const exp = decodeJwtExp(token);
      if (exp !== null) {
        const now = Math.floor(Date.now() / 1000);  // 👉 Convert ms → seconds
        if (exp - now < 60) {
          // ⏰ Còn dưới 60s nữa hết hạn → refresh TRƯỚC
          try {
            token = await refreshAccessToken();
          } catch {
            // 💡 Refresh fail — vẫn để request đi tiếp với token cũ
            //   Response interceptor sẽ catch 401 và xử lý
          }
        }
      }
    }

    // 🔑 ATTACH BEARER HEADER
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // 🔑 FORMDATA: clear Content-Type
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
      //     ▲
      //     💡 Tại sao xoá? Vì FormData cần boundary header:
      //     Content-Type: multipart/form-data; boundary=----WebKitFormBoundaryAbc123
      //     
      //     Nếu để 'application/json' → backend parse fail.
      //     Xoá đi → axios để browser auto-set với boundary đúng.
    }

    return config;  // 🔑 PHẢI return config — nếu return undefined, request bị abort
  },
  (error) => Promise.reject(error),
);
```

🔑 **Tại sao có Preemptive Refresh?**

**Vấn đề:** User upload file 50MB, mất 30 giây. Trong 30s đó, token hết hạn → backend trả 401 → request fail → user phải retry từ đầu.

**Giải pháp:** Trước khi gửi, check exp. Nếu sắp hết hạn, refresh trước → request đi với token mới, không bị 401.

**60 giây** là buffer đủ rộng — request lâu nhất ~30s không kịp hết hạn giữa chừng.

### Phần 1.5: Response Interceptor (line 112-160)

```typescript
apiClient.interceptors.response.use(
  (response) => response,  // 👉 200 OK → pass through
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    // 🔑 1. Detect timeout
    if (
      error.code === 'ECONNABORTED' ||
      (typeof error.message === 'string' && error.message.toLowerCase().includes('timeout'))
    ) {
      (error as AxiosError & { isTimeout?: boolean }).isTimeout = true;
      //                              ▲
      //                              💡 Tag custom property để caller phân biệt
      //                              timeout vs network error vs 4xx/5xx.
    }

    // 🔑 2. REACTIVE REFRESH on 401
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry  // ⚠️ Chống vòng lặp vô tận
    ) {
      originalRequest._retry = true;  // 👉 Đánh dấu đã retry rồi
      try {
        const newToken = await refreshAccessToken();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return apiClient(originalRequest);  // 🔑 Retry request gốc
      } catch (refreshError) {
        // 💡 Cả refresh cũng fail → session thực sự invalid
        const hadSession = !!localStorage.getItem('accessToken');
        useAuthStore.getState().clearSession();
        //                       ▲
        //                       Clear localStorage + Zustand state.
        //                       KHÔNG redirect — để component tự quyết định
        //                       (checkout: show auth dialog; admin: navigate login)

        if (hadSession) {
          toast.info('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }
        // 💡 Chỉ toast khi user CÓ session — guest không thấy toast khó hiểu

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);  // 👉 Lỗi không phải 401 → pass through
  },
);
```

🔑 **Pattern `_retry` flag:**

**Không có flag:**
- Request 1 fail 401 → interceptor refresh → retry → fail 401 (server reject) → interceptor refresh lại → ...
- Vòng lặp vô tận.

**Có flag:**
- Request 1 fail 401 → `_retry = true` → refresh + retry.
- Retry fail 401 → check `_retry === true` → skip refresh logic → reject error.

### Phần 1.6: Typed Error Helper (line 164-180)

```typescript
export interface ApiErrorResponse {
  success: false;
  message: string;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    // 🔑 1. Timeout — message riêng
    if ((error as AxiosError & { isTimeout?: boolean }).isTimeout) {
      return 'Tải lên quá lâu, vui lòng kiểm tra kết nối mạng và thử lại';
    }

    // 🔑 2. Backend trả error message
    const data = error.response?.data as ApiErrorResponse | undefined;
    return data?.message || error.message || 'Đã xảy ra lỗi không mong muốn';
  }

  if (error instanceof Error) return error.message;
  return 'Đã xảy ra lỗi không mong muốn';
}
```

**Dùng trong component:**
```typescript
try {
  await someApi();
} catch (err) {
  toast.error(getErrorMessage(err));
}
```

🔑 **Tại sao có helper này?**
- Error có thể là Axios error, Error thường, string, hoặc unknown.
- Caller không cần biết shape — chỉ cần `getErrorMessage()` lấy text.
- Centralize error message format.

---

## 📁 Phần 2 — Service Files

### Pattern chung

Mỗi domain (auth, product, order, ...) có 1 service file:
- Export object hoặc functions.
- Mỗi function gọi 1 endpoint.
- Trả về data đã unwrap (không phải full Axios response).

### Ví dụ `authService.ts`

**📁 `src/services/authService.ts:32-38`**

```typescript
async login(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<ApiSuccessResponse<AuthResponse>>(
    '/auth/signin',
    payload,
  );
  return data.data;  // 🔑 Unwrap { success: true, data: {...} } → return {...}
},
```

🔑 **Backend response format chuẩn:**
```json
{
  "success": true,
  "data": { "accessToken": "...", "user": {...} }
}
```

Service luôn return `data.data` để component không phải biết format wrapper.

### Liệt kê các service và endpoint chính

#### `authService.ts` (10 hàm)
| Hàm | Endpoint | Mô tả |
|-----|----------|-------|
| `login` | POST `/auth/signin` | Đăng nhập |
| `register` | POST `/auth/signup` | Đăng ký |
| `logout` | POST `/auth/logout` | Đăng xuất + clear cookie |
| `refreshToken` | POST `/auth/refresh-token` | Đổi access mới |
| `getProfile` | GET `/auth/me` | Lấy user info |
| `forgotPassword` | POST `/auth/forgot-password` | Gửi email reset |
| `resetPassword` | POST `/auth/reset-password` | Đặt lại password |
| `verifyEmail` | POST `/auth/verify-email` | Xác minh email |
| `resendVerification` | POST `/auth/resend-verification` | Gửi lại email (auth) |
| `resendVerificationByEmail` | POST `/auth/resend-verification-by-email` | Gửi lại (public) |

#### `productService.ts` (9 hàm)
| Hàm | Endpoint | Mô tả |
|-----|----------|-------|
| `getProducts` | GET `/products` | List có filter, page |
| `getProduct` | GET `/products/slug/:slug` | Detail theo slug |
| `getProductById` | GET `/products/by-id/:id` | Detail theo id (cart self-heal) |
| `getFeaturedProducts` | GET `/products?isFeatured=true` | Featured |
| `getRelatedProducts` | GET `/products/related/:slug` | Related |
| `getCategories` | GET `/categories` | All categories |
| `getCategoryTree` | GET `/categories/tree` | Active tree |
| `getDistinctMaterials` | GET `/materials/distinct` | Filter materials |
| `getProductVariants` | GET `/products/:id/variants` | Variants of product |

#### `orderService.ts` (8 hàm)
| Hàm | Endpoint | Mô tả |
|-----|----------|-------|
| `createOrder` | POST `/orders` | Tạo đơn (guest + auth) |
| `getMyOrders` | GET `/orders/me` | History |
| `getOrder` | GET `/orders/me/:id` | Detail + status history |
| `cancelOrder` | PUT `/orders/me/:id/cancel` | Huỷ đơn |
| `getPublicVouchers` | GET `/vouchers/public` | Voucher public |
| `validateVoucher` | POST `/vouchers/validate` | Check áp dụng được |
| `requestReturn` | POST `/orders/me/:id/return` | Yêu cầu hoàn |
| `uploadReturnEvidence` | (dual strategy) | Upload ảnh evidence |

#### `paymentService.ts` (4 hàm)
| Hàm | Endpoint | Mô tả |
|-----|----------|-------|
| `createVNPayUrl` | POST `/payments/vnpay/create-url` | Sinh URL có ký |
| `verifyVNPayReturn` | GET `/payments/vnpay/verify-return` | Verify return |
| (Manual + reconcile có ở admin) | | |

#### Các service khác:
- `cartService` — Sync cart server.
- `addressService` — CRUD địa chỉ.
- `userService` — Update profile, avatar upload.
- `wishlistService` — Thêm/xoá favorites.
- `reviewService` — Tạo/sửa review.
- `blogService` — Fetch posts.
- `notificationService` — Lấy notifications.
- `adminService` — All admin CRUD (file lớn nhất ~33KB).
- `cloudinaryUpload` — Direct upload Cloudinary.
- `healthService` — Backend ping.

---

## 🌐 Phần 3 — CORS và withCredentials

### CORS là gì?

**Cross-Origin Resource Sharing** — Browser security model:
- Frontend `http://localhost:8080` muốn call `http://localhost:3001` → khác origin (port khác).
- Mặc định **browser BLOCK** call này.
- Backend phải gửi header `Access-Control-Allow-Origin: http://localhost:8080` để browser cho phép.

### Setup CORS backend

**📁 `backend/src/config/cors.ts`**

```typescript
export const corsOptions: CorsOptions = {
  origin: env.CORS_ORIGIN,          // http://localhost:8080
  credentials: true,                 // 🔑 Cho phép gửi cookie
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
```

### `withCredentials` ở frontend

```typescript
const apiClient = axios.create({
  withCredentials: true,  // 🔑 Browser gửi cookie kèm
});
```

🔑 **Khi nào cần?**
- Backend dùng cookie (HTTP-only refresh token).
- Không có flag này → browser **không gửi cookie cross-origin** → refresh không hoạt động.

⚠️ **Constraint:**
- Nếu `withCredentials: true`, backend KHÔNG được set `Access-Control-Allow-Origin: *`.
- Phải set origin cụ thể (`http://localhost:8080`).
- Đây là spec CORS để chống credential leak.

---

## 📈 Phần 4 — Error Handling Strategy

### Ai bắt error?

```
[Component]
     │
     ├─ try {                                                            │
     │   await someService.action()                                       │
     │ } catch (err) {                                                    │
     │   toast.error(getErrorMessage(err))                                │
     │ }                                                                  │
     │                                                                    │
     ▼                                                                    │
[Service]                                                                 │
     │                                                                    │
     │ const {data} = await apiClient.post(...)                          │
     │ return data.data                                                   │
     │ (KHÔNG try-catch — để error nổi lên component)                    │
     │                                                                    │
     ▼                                                                    │
[apiClient interceptor]                                                  │
     │                                                                    │
     │ Response 200 → pass                                                │
     │ Response 401 → thử refresh + retry                                 │
     │ Response 4xx/5xx khác → reject error                              │
     │ Timeout → tag isTimeout, reject                                    │
     │                                                                    │
     ▼                                                                    │
[Axios]                                                                   │
     │                                                                    │
     │ Throw AxiosError với:                                              │
     │   - error.response.status                                          │
     │   - error.response.data (backend response body)                    │
     │   - error.config (request config gốc)                              │
```

### Tại sao service KHÔNG try-catch?

```typescript
// ❌ XẤU:
async login(payload) {
  try {
    const { data } = await apiClient.post('/auth/signin', payload);
    return data.data;
  } catch (err) {
    console.error(err);
    return null;  // 💀 Component không biết có lỗi
  }
}

// ✅ TỐT:
async login(payload) {
  const { data } = await apiClient.post('/auth/signin', payload);
  return data.data;
  // Error bubble lên Zustand store → Component
}
```

Service **transparent** với error → Component có quyền quyết định cách show.

---

## 📌 Tóm tắt 5 ý chính

1. **1 Axios instance duy nhất** — `apiClient` ở `src/services/apiClient.ts`. Mọi service dùng chung.
2. **Preemptive refresh** (request interceptor): token < 60s hết hạn → refresh trước. Tránh 401 mid-upload.
3. **Reactive refresh** (response interceptor): 401 → thử refresh + retry 1 lần. `_retry` flag chống vòng lặp.
4. **`refreshPromise` singleton** — dedupe concurrent refresh, tránh race condition.
5. **`withCredentials: true`** ở frontend + `credentials: true` ở backend CORS — để cookie HTTP-only được gửi.

---

## ❓ Q&A cố vấn (20 câu)

### 1. "Tại sao em không gọi axios trực tiếp trong component?"

> Vì gọi trực tiếp:
> - Code duplicate: mỗi component phải tự config baseURL, timeout, headers.
> - Không có centralized auth (mỗi component tự gắn token).
> - Không có refresh logic — token hết hạn = request fail mọi nơi.
> - Hard để test/mock.
>
> Tách layer `apiClient` + `services/` → DRY, dễ maintain.

### 2. "JWT exp tính bằng giây hay millisecond?"

> JWT spec dùng **Unix timestamp (giây)**. `Date.now()` JavaScript trả **millisecond**. Phải convert:
> ```typescript
> const now = Math.floor(Date.now() / 1000);  // ms → s
> if (exp * 1000 < Date.now()) { ... }        // s × 1000 → ms
> ```

### 3. "`refreshPromise` singleton để làm gì?"

> Dedupe concurrent refresh. Khi 5 request cùng lúc thấy token sắp hết hạn:
> - Không có singleton → 5 lần POST /refresh-token → backend rotation 5 lần → 4 token stale → cascading 401.
> - Có singleton → request 1 set promise, 4 request kia await chung.
>
> Pattern này gọi là **request deduplication** hoặc **single-flight**.

### 4. "Pattern `_retry` flag để làm gì?"

> Chống vòng lặp vô tận:
> - Request A fail 401 → refresh → retry A.
> - Retry A vẫn fail 401 (vd: backend revoke) → nếu refresh lại → vòng lặp.
> - `_retry = true` đánh dấu "đã retry rồi" → fail lần 2 thì reject luôn, không refresh nữa.

### 5. "FormData sao phải xoá Content-Type?"

> FormData cần header dạng:
> ```
> Content-Type: multipart/form-data; boundary=----WebKitFormBoundaryAbc123
> ```
>
> Boundary là chuỗi random ngăn cách các phần data.
>
> Nếu để `Content-Type: application/json` (default), backend parse fail.
> Xoá header → axios để browser tự set với boundary đúng.

### 6. "Timeout 15s — đủ chưa? Upload file lớn thì sao?"

> Default 15s đủ cho API thường. Upload file lớn (50MB) cần override:
> ```typescript
> apiClient.post('/upload', formData, { timeout: 120_000 })  // 2 phút
> ```
>
> Hoặc dùng Cloudinary direct upload (không qua backend).

### 7. "`withCredentials: true` không có thì sao?"

> Browser KHÔNG gửi cookie cross-origin → refresh token cookie không đi đến backend → refresh fail → user buộc re-login mỗi khi access hết hạn.

### 8. "Nếu refresh endpoint cũng 401, xảy ra gì?"

> Trong response interceptor:
> ```typescript
> try {
>   await refreshAccessToken();
> } catch (refreshError) {
>   useAuthStore.getState().clearSession();
>   toast.info('Phiên đã hết hạn');
> }
> ```
>
> Cả refresh fail → session thật sự invalid → clear localStorage + Zustand → user về guest.

### 9. "Sao apiClient không tự navigate về /dang-nhap khi 401?"

> API layer KHÔNG nên decide navigation:
> - Checkout page muốn show **auth dialog** thay vì navigate (giữ form state).
> - Admin page muốn **redirect to /dang-nhap**.
> - Toast page chỉ cần hiện thông báo.
>
> Mỗi component có behavior khác → apiClient chỉ `clearSession()`, component tự handle.

### 10. "Sao em chia service file theo domain?"

> Mỗi file ~1 domain (auth, product, order) → dễ tìm.
>
> Alternative: 1 file `api.ts` với 50 functions → tìm khó.
> Hoặc theo HTTP verb (`getRequests.ts`, `postRequests.ts`) → không semantic.
>
> Theo domain tốt nhất.

### 11. "Service có business logic không?"

> KHÔNG. Service chỉ là **API wrapper**:
> - Nhận payload từ component.
> - Gọi apiClient.
> - Trả về data đã unwrap.
>
> Business logic ở backend service. Frontend service mỏng nhất có thể.

### 12. "Em validate input ở service không?"

> KHÔNG. Validate ở **2 chỗ**:
> - **Frontend form** (React Hook Form + Zod) — UX.
> - **Backend service** (Zod schema) — Security.
>
> Service layer chỉ pass-through.

### 13. "Type-safe response — em làm sao?"

> Generic type:
> ```typescript
> const { data } = await apiClient.post<ApiSuccessResponse<AuthResponse>>(
>   '/auth/signin',
>   payload,
> );
> ```
>
> `ApiSuccessResponse<T>` = `{ success: true; data: T }`.
> TypeScript biết `data.data` là `AuthResponse` → autocomplete đầy đủ.

### 14. "API base URL em config ở đâu?"

> `src/config/env.ts`:
> ```typescript
> export const env = {
>   API_URL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
> };
> ```
>
> `.env` file:
> ```
> VITE_API_URL=http://localhost:3001
> ```
>
> Vite chỉ expose env vars có prefix `VITE_*` ra client để chống leak.

### 15. "Refresh fail có thể do nguyên nhân nào?"

> 4 nguyên nhân:
> 1. Refresh token cookie đã expire (7 ngày).
> 2. Backend đã xoá token khỏi DB (user logout từ thiết bị khác).
> 3. JWT signature invalid (secret đổi).
> 4. User bị admin disable.
>
> Tất cả → clearSession → user về guest.

### 16. "Em có rate limit ở frontend không?"

> KHÔNG. Rate limit ở backend (`express-rate-limit`).
>
> Frontend có thể có **debounce** (search input không gọi mỗi keystroke):
> ```typescript
> const debouncedSearch = useDebouncedValue(searchInput, 300);
> useEffect(() => { search(debouncedSearch); }, [debouncedSearch]);
> ```

### 17. "Nếu backend down, FE behavior thế nào?"

> Axios throw `ECONNREFUSED` hoặc timeout error. Response interceptor tag `isTimeout=true` nếu timeout.
> `getErrorMessage()` trả message phù hợp.
> Component show toast "Không kết nối được server".

### 18. "Em có offline mode không?"

> KHÔNG. Project online-only.
>
> Để có offline:
> - Service Worker cache assets.
> - IndexedDB queue requests khi offline.
> - Sync khi online.
>
> Phức tạp, capstone không cần.

### 19. "Em có retry logic không?"

> React Query có `retry: 1` (retry 1 lần khi fail). Đủ cho transient network issue.
>
> Mutation (POST/PUT/DELETE) **KHÔNG retry default** — đề phòng double-submit.

### 20. "Em có log API call cho debug không?"

> Dev mode: backend có `morgan('dev')` log mọi request (`GET /products 200 12ms`).
> Frontend: console error trong response interceptor.
>
> Production: cần Sentry/LogRocket. Capstone không cần.

---

## 🔗 Cross-link

- [12 — State Zustand + React Query](./12-state-zustand-react-query.md)
- [30 — Auth JWT Flow](./30-auth-jwt-flow.md) — refresh token flow
- [20 — Backend Express](./20-backend-express-typescript.md) — backend CORS setup

> **Tiếp theo:** [`22-database-prisma-schema.md`](./22-database-prisma-schema.md)
