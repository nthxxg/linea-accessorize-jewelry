# Tài Liệu Ôn Thi Bảo Vệ Đồ Án — Linea Jewelry E-Commerce

> Tài liệu này giúp bạn trả lời tự tin mọi câu hỏi của giảng viên trong buổi bảo vệ.
> Đọc kỹ từng phần, đặc biệt là **Phần 4 (Q&A)** và **Phần 3 (DevTools)**.

---

## Mục Lục

1. [Kiến trúc tổng quan hệ thống](#phần-1)
2. [Luồng giao tiếp Frontend → Backend](#phần-2)
3. [Hướng dẫn DevTools để demo trực tiếp](#phần-3)
4. [Câu hỏi thường gặp và cách trả lời](#phần-4)
5. [Luồng hoạt động các module chính](#phần-5)
6. [Hướng dẫn Bruno API Testing](#phần-6)

---

## Phần 1 — Kiến Trúc Tổng Quan Hệ Thống {#phần-1}

### 1.1 Stack công nghệ

| Tầng | Công nghệ | Mô tả |
|------|-----------|-------|
| **Frontend** | React 18 + TypeScript + Vite | Giao diện người dùng, chạy trên trình duyệt |
| **HTTP Client** | Axios | Gửi/nhận HTTP request từ frontend đến backend |
| **State (global)** | Zustand | Lưu trạng thái đăng nhập, giỏ hàng |
| **State (server)** | TanStack React Query | Cache dữ liệu từ API, tự động refetch |
| **Styling** | Tailwind CSS + shadcn/ui | Giao diện component |
| **Backend** | Node.js + Express.js | Server xử lý API, logic nghiệp vụ |
| **ORM** | Prisma | Kết nối và truy vấn cơ sở dữ liệu |
| **Database** | PostgreSQL | Lưu trữ toàn bộ dữ liệu |
| **Auth** | JWT (JSON Web Token) | Xác thực người dùng không trạng thái |
| **File Upload** | Cloudinary | Lưu trữ ảnh sản phẩm trên cloud |
| **Email** | Gmail SMTP + Nodemailer | Gửi email xác nhận đơn hàng |

### 1.2 Kiến trúc tổng quan (ASCII Diagram)

```
┌──────────────────────────────────────────────────────────────────┐
│                        TRÌNH DUYỆT (Browser)                     │
│                                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │              React Component (UI Layer)                 │   │
│   │  src/pages/, src/components/                           │   │
│   │                                                         │   │
│   │  Người dùng nhấn button → event handler chạy           │   │
│   └───────────────────┬─────────────────────────────────────┘   │
│                       │  gọi hàm từ                              │
│                       ▼                                          │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │           Service Layer (Business Logic Layer)          │   │
│   │  src/services/authService.ts, orderService.ts, ...     │   │
│   │                                                         │   │
│   │  Mỗi module có 1 service file, wrap apiClient          │   │
│   └───────────────────┬─────────────────────────────────────┘   │
│                       │  gọi                                     │
│                       ▼                                          │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │           Axios API Client (HTTP Transport Layer)       │   │
│   │  src/services/apiClient.ts                             │   │
│   │                                                         │   │
│   │  • Gắn Bearer Token tự động vào mỗi request           │   │
│   │  • Xử lý lỗi 401 → tự refresh token                   │   │
│   └───────────────────┬─────────────────────────────────────┘   │
└───────────────────────┼──────────────────────────────────────────┘
                        │  HTTP Request (JSON)
                        │  Authorization: Bearer <accessToken>
                        ▼
┌──────────────────────────────────────────────────────────────────┐
│                    EXPRESS BACKEND SERVER                        │
│                 backend/src/  (port 3001)                        │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                 Middleware Stack                         │  │
│   │  helmet()      — bảo mật HTTP headers                   │  │
│   │  cors()        — cho phép frontend gọi API              │  │
│   │  morgan()      — log mọi request ra console             │  │
│   │  express.json()— parse JSON body                        │  │
│   │  cookieParser()— đọc cookies (refresh token)           │  │
│   │  verifyToken   — xác minh JWT, gắn req.user            │  │
│   │  authorize()   — kiểm tra ROLE (CUSTOMER/STAFF/ADMIN)  │  │
│   │  validate()    — kiểm tra dữ liệu đầu vào (Zod)        │  │
│   │  auditLogger   — ghi log mọi hành động thay đổi data   │  │
│   └──────────────────────┬───────────────────────────────────┘  │
│                          │  request đã được xác thực            │
│                          ▼                                       │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │           Controller Layer (Request Handler)            │  │
│   │  backend/src/controllers/                               │  │
│   │                                                         │  │
│   │  • Nhận req, trích xuất dữ liệu (req.body, req.params) │  │
│   │  • Gọi Service tương ứng                               │  │
│   │  • Serialize kết quả → trả res.json(...)               │  │
│   └──────────────────────┬───────────────────────────────────┘  │
│                          │                                       │
│                          ▼                                       │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │              Service Layer (Business Logic)             │  │
│   │  backend/src/services/                                  │  │
│   │                                                         │  │
│   │  • Logic nghiệp vụ: validate, tính toán, trừ tồn kho  │  │
│   │  • Dùng Prisma để truy vấn database                    │  │
│   │  • Dùng transaction cho thao tác nhiều bảng            │  │
│   └──────────────────────┬───────────────────────────────────┘  │
│                          │                                       │
│                          ▼                                       │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                   Prisma ORM                            │  │
│   │  backend/prisma/schema.prisma                           │  │
│   │                                                         │  │
│   │  TypeScript code → SQL query tự động                   │  │
│   └──────────────────────┬───────────────────────────────────┘  │
└──────────────────────────┼───────────────────────────────────────┘
                           │  SQL
                           ▼
              ┌────────────────────────┐
              │      PostgreSQL DB     │
              │  24 bảng dữ liệu      │
              │  (User, Order, ...)   │
              └────────────────────────┘
```

---

## Phần 2 — Luồng Giao Tiếp Frontend → Backend {#phần-2}

### 2.1 Axios API Client (`src/services/apiClient.ts`)

Đây là **trung tâm điều phối** mọi HTTP request của frontend.

```
┌────────────────────────────────────────────────────────────────┐
│                    apiClient (Axios Instance)                  │
│  src/services/apiClient.ts                                     │
│                                                                │
│  Cấu hình:                                                     │
│  • baseURL  = http://localhost:3001/api                        │
│  • timeout  = 15.000ms (15 giây)                              │
│  • withCredentials = true  (gửi kèm cookie tự động)           │
│  • headers: { 'Content-Type': 'application/json' }            │
└────────────────────────────────────────────────────────────────┘
```

**Request Interceptor (dòng 28–41) — Gắn token tự động:**

```
Mỗi khi gọi API (ví dụ: apiClient.get('/products'))
          │
          ▼
  [Request Interceptor]
          │
          ├── Đọc accessToken từ localStorage
          │
          ├── Nếu CÓ token:
          │       config.headers.Authorization = "Bearer eyJhbG..."
          │
          ├── Nếu KHÔNG có token:
          │       gửi request không có Authorization header
          │       (dùng cho public endpoints như /products)
          │
          └── Nếu body là FormData (upload ảnh):
                  xóa Content-Type header
                  (để browser tự set multipart/form-data)
```

**Response Interceptor (dòng 43–122) — Tự động refresh token khi hết hạn:**

```
Request gửi đi → Backend trả về 401 (token hết hạn)
          │
          ▼
  [Response Interceptor nhận lỗi 401]
          │
          ├── Đây có phải request /refresh-token không?
          │   ├── CÓ → logout, xóa session, DỪNG (tránh vòng lặp vô tận)
          │   └── KHÔNG → tiếp tục
          │
          ├── Request này đã retry chưa? (_retry flag)
          │   └── ĐÃ retry → trả lỗi về component, không retry nữa
          │
          ├── Đang refresh? (isRefreshing flag)
          │   ├── CÓ → đưa request vào hàng đợi (failedQueue)
          │   │        chờ refresh xong → tự động retry
          │   └── KHÔNG → bắt đầu refresh
          │
          ▼
  POST /auth/refresh-token  (gửi kèm HTTP-only cookie)
          │
          ├── Thành công → nhận accessToken mới
          │   ├── Lưu vào localStorage
          │   ├── Giải phóng hàng đợi (retry tất cả request đang chờ)
          │   └── Retry request gốc với token mới
          │
          └── Thất bại (refresh token hết hạn / bị xóa)
              ├── Xóa toàn bộ session
              ├── Hiện toast: "Phiên đăng nhập đã hết hạn"
              └── Trả lỗi về component
```

### 2.2 Service Layer Pattern (`src/services/`)

Có **14 service file**, mỗi file tương ứng một module:

| Service file | Chức năng |
|---|---|
| `authService.ts` | Đăng nhập, đăng ký, logout, reset mật khẩu |
| `productService.ts` | Xem/tìm kiếm sản phẩm |
| `orderService.ts` | Tạo, xem, hủy đơn hàng; validate voucher |
| `cartService.ts` | Thêm/xóa/cập nhật giỏ hàng server-side |
| `userService.ts` | Cập nhật hồ sơ, đổi mật khẩu, upload avatar |
| `addressService.ts` | Quản lý địa chỉ nhận hàng |
| `reviewService.ts` | Đánh giá sản phẩm |
| `wishlistService.ts` | Danh sách yêu thích |
| + 6 service khác | Blog, notification, payment, voucher, banner, health |

**Pattern chung của mỗi service:**

```typescript
// Ví dụ: authService.ts
async login(payload: LoginPayload): Promise<AuthResponse> {
    // 1. Gọi apiClient (không tự try-catch ở đây)
    const { data } = await apiClient.post<ApiSuccessResponse<AuthResponse>>(
        '/auth/signin',
        payload,
    );
    // 2. Trả về data.data (bỏ wrapper { success, data })
    return data.data;
    // 3. Nếu có lỗi → Axios throw error tự động → component bắt
}
```

**Tại sao tách service ra riêng?**
- Component không cần biết URL API là gì → dễ đổi URL sau
- Có thể tái sử dụng ở nhiều component khác nhau
- Tách biệt UI logic và API logic → dễ bảo trì

### 2.3 Zustand Store (`src/stores/`)

```
authStore.ts (src/stores/authStore.ts)
│
├── State: { user, isAuthenticated, isLoading }
│
├── Action: login(payload)         ← dòng 56
│   ├── set({ isLoading: true })
│   ├── gọi authService.login(payload)
│   ├── localStorage.setItem('accessToken', token)
│   ├── set({ user, isAuthenticated: true, isLoading: false })
│   └── nếu lỗi: set({ isLoading: false }) → re-throw
│
├── Action: logout()
│   ├── gọi authService.logout()
│   └── xóa localStorage + set({ user: null, isAuthenticated: false })
│
└── Action: clearSession()   ← dùng khi refresh token hết hạn
    └── xóa localStorage + reset state
```

### 2.4 React Query Hooks (`src/hooks/useAccountQueries.ts`)

React Query giúp quản lý **dữ liệu từ server** (server state) thông minh hơn `useEffect`.

```
So sánh: useEffect thuần vs React Query
─────────────────────────────────────────────────────────────────
useEffect thuần:                  React Query:
─────────────────────────────────────────────────────────────────
const [data, setData] = useState  const { data, isLoading, error }
const [loading, setLoading]         = useQuery({
useEffect(() => {                       queryKey: ['orders'],
  setLoading(true)                      queryFn: () => orderService
  orderService.getMyOrders()                .getMyOrders()
    .then(setData)               })
    .catch(...)
    .finally(() => setLoading)
}, [])

• Không cache → mỗi lần mount   • Cache tự động → mount lại
  đều gọi API lại                  không gọi API nếu data còn fresh
• Phải tự quản lý loading/error  • loading, error có sẵn
• Không tự sync nhiều component  • Mọi component dùng cùng key
                                   đều nhận cùng data
─────────────────────────────────────────────────────────────────
```

**useMutation (dành cho POST/PUT/DELETE):**

```typescript
// src/hooks/useAccountQueries.ts
export function useCancelMyOrder() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ orderId, reason }) =>
            orderService.cancelOrder(orderId, reason),
        onSuccess: () =>
            qc.invalidateQueries({ queryKey: ['myOrders'] }),
        // Sau khi hủy đơn thành công → tự động refetch danh sách đơn hàng
    });
}
```

### 2.5 Ba ví dụ "nhấn button → gọi API"

#### Ví dụ 1 — Đăng nhập

```
[Button "Đăng nhập"] trên trang /dang-nhap
  onClick → form.handleSubmit(onSubmit)
     │  (LoginForm component)
     ▼
authStore.login({ username, password })
     │  src/stores/authStore.ts:56
     ▼
authService.login(payload)
     │  src/services/authService.ts
     ▼
apiClient.post('/auth/signin', payload)
     │
     │  [Request Interceptor]
     │  → Không có token trong localStorage
     │  → Gửi request không có Authorization header
     ▼
HTTP: POST http://localhost:3001/api/auth/signin
Body: { "username": "long1", "password": "long123" }
     │
     ▼ Backend xử lý:
[validate middleware] → signinSchema kiểm tra body hợp lệ
[authController.signin]
  → prisma.user.findFirst({ where: { username: "long1" } })
  → bcrypt.compare("long123", user.passwordHash)
  → Tạo accessToken (JWT, hết hạn sau 15 phút)
  → Tạo refreshToken → lưu DB → set HTTP-only cookie
     │
     ▼
Response 200:
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": "...", "username": "long1", "role": "CUSTOMER" }
  }
}
     │
     ▼ Frontend nhận response:
localStorage.setItem('accessToken', 'eyJhbGci...')
authStore.set({ user: {...}, isAuthenticated: true })
toast.success("Đăng nhập thành công")
→ Điều hướng về trang chủ
```

#### Ví dụ 2 — Đặt hàng

```
[Button "Hoàn tất đơn hàng"] trên trang /checkout
  onClick → handleCompleteOrder()
     │  src/pages/Checkout.tsx ~ dòng 250
     ▼
orderService.createOrder({
  items: [{ productId, quantity }],
  paymentMethod: "COD",
  recipientName: "Nguyễn Văn A",
  shippingAddress: "12 Lê Duẩn, Q.1, TP.HCM",
  voucherCode: "SALE10"  // nếu có
})
     │  src/services/orderService.ts
     ▼
apiClient.post('/orders', payload)
     │
     │  [Request Interceptor]
     │  → Lấy accessToken từ localStorage
     │  → Gắn: Authorization: Bearer eyJhbGci...
     ▼
HTTP: POST http://localhost:3001/api/orders
Headers: { Authorization: "Bearer eyJhbG..." }
Body: { items: [...], paymentMethod: "COD", ... }
     │
     ▼ Backend xử lý:
[optionalAuth] → Đọc Bearer token → gán req.user (nếu có)
[validate] → createOrderSchema kiểm tra body
[orderController.createOrder]
[orderService.createOrder]
  └─ prisma.$transaction(async (tx) => {
       ├── Kiểm tra sản phẩm còn hàng không
       ├── Kiểm tra voucher hợp lệ không (nếu có)
       ├── Tính: subtotal, discountAmount, shippingFee, totalAmount
       ├── prisma.order.create({ status: "PENDING", ... })
       ├── prisma.orderItem.createMany([...])
       ├── prisma.inventoryTransaction.create({
       │     type: "ORDER_DEDUCT",
       │     quantity: -1   // trừ tồn kho ngay
       │   })
       └── commit transaction
     })
     ├── [fire-and-forget] Gửi email xác nhận đơn hàng
     └── [fire-and-forget] Tạo notification cho staff
     │
     ▼
Response 201:
{
  "success": true,
  "data": {
    "id": "clxxxx",
    "orderCode": "ORD-20260507-001",
    "orderStatus": "PENDING",
    "totalAmount": 1530000
  }
}
     │
     ▼ Frontend nhận response:
clearCart()  // xóa giỏ hàng local
setPaymentComplete(true)  // chuyển sang màn hình thành công
toast.success("Đặt hàng thành công!")
```

#### Ví dụ 3 — Load danh sách đơn hàng (React Query)

```
[Trang "Đơn hàng của tôi" được mount lần đầu]
     │
     ▼
useMyOrders({ page: 1 })
     │  src/hooks/useAccountQueries.ts:81
     ▼
React Query kiểm tra cache:
  queryKey = ['myOrders', { page: 1 }]
  ├── Cache HIT (data còn fresh) → trả dữ liệu ngay, không gọi API
  └── Cache MISS → tiến hành gọi API
     │
     ▼
orderService.getMyOrders({ page: 1 })
     │  src/services/orderService.ts
     ▼
apiClient.get('/orders/me', { params: { page: 1 } })
     │
     │  [Request Interceptor]
     │  → Gắn Bearer token vào header
     ▼
HTTP: GET http://localhost:3001/api/orders/me?page=1
Headers: { Authorization: "Bearer eyJhbGci..." }
     │
     ▼ Backend xử lý:
[verifyToken] → Xác minh JWT → gán req.user
[orderController.getMyOrders]
[orderService.getMyOrders]
  → prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      skip: 0, take: 10
    })
     │
     ▼
Response 200:
{
  "success": true,
  "data": {
    "data": [ { id, orderCode, orderStatus, totalAmount, ... }, ...],
    "pagination": { "page": 1, "total": 15, "totalPages": 2 }
  }
}
     │
     ▼
React Query lưu kết quả vào cache (key: ['myOrders', { page: 1 }])
Component re-render với data
→ Hiển thị danh sách đơn hàng
```

---

## Phần 3 — Hướng Dẫn DevTools Để Demo Trực Tiếp {#phần-3}

### 3.1 Mở DevTools

```
Mac:      Cmd + Option + I
Windows:  F12  hoặc  Ctrl + Shift + I
Hoặc:     Click chuột phải vào trang → chọn "Inspect" (Kiểm tra)
```

### 3.2 Giao diện DevTools — Network Tab

```
┌──────────────────────────────────────────────────────────────────────┐
│  ☰  DevTools                                                    × ─  │
├────────────┬───────────┬──────────────┬───────────┬──────────────────┤
│  Elements  │  Console  │  [Network ✓] │  Sources  │  Application ... │
├────────────┴───────────┴──────────────┴───────────┴──────────────────┤
│  🔴 ⬛ Clear  ☐ Preserve log  ☑ Disable cache  [Fetch/XHR ▼] ...    │
├───────────────────────────────────────────────────────────────────────┤
│  Filter: /api                                                         │
├─────────────────────┬────────┬────────┬──────────┬────────────────────┤
│  Name               │ Status │ Method │ Type     │ Time               │
├─────────────────────┼────────┼────────┼──────────┼────────────────────┤
│ ▶ signin            │  200   │  POST  │  fetch   │  120 ms            │
│ ▶ products?page=1   │  200   │  GET   │  fetch   │   85 ms            │
│ ▶ orders            │  201   │  POST  │  fetch   │  340 ms            │
│ ▶ orders/me?page=1  │  200   │  GET   │  fetch   │   95 ms            │
└─────────────────────┴────────┴────────┴──────────┴────────────────────┘
     │
     │  Click vào một request để xem chi tiết:
     ▼
┌──────────────────────────────────────────────────────────────────────┐
│  [Headers] [Payload] [Response] [Cookies] [Timing]                   │
├──────────────────────────────────────────────────────────────────────┤
│  ▼ General                                                           │
│    Request URL:  http://localhost:3001/api/auth/signin               │
│    Request Method: POST                                              │
│    Status Code:  200 OK                                              │
│                                                                      │
│  ▼ Request Headers                                                   │
│    Content-Type: application/json                                    │
│    Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5c...  ← JWT token  │
│                                                                      │
│  ▼ Response Headers                                                  │
│    Set-Cookie: refreshToken=abc123; HttpOnly; SameSite=Lax           │
└──────────────────────────────────────────────────────────────────────┘
```

```
Tab [Payload] — dữ liệu frontend GỬI lên server:
┌──────────────────────────────────────────────────────────────────────┐
│  ▼ Request Payload                                                   │
│  {                                                                   │
│    "username": "long1",                                              │
│    "password": "long123"                                             │
│  }                                                                   │
└──────────────────────────────────────────────────────────────────────┘

Tab [Response] — dữ liệu server TRẢ VỀ cho frontend:
┌──────────────────────────────────────────────────────────────────────┐
│  {                                                                   │
│    "success": true,                                                  │
│    "data": {                                                         │
│      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",     │
│      "user": {                                                       │
│        "id": "cm9xxxxxxxxxxx",                                       │
│        "username": "long1",                                          │
│        "role": "CUSTOMER"                                            │
│      }                                                               │
│    }                                                                 │
│  }                                                                   │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.3 Bốn kịch bản demo live trong buổi bảo vệ

**Demo 1 — Đăng nhập và xem JWT token**

```
Bước 1: Mở DevTools → Tab Network → bật filter "Fetch/XHR"
Bước 2: Truy cập trang đăng nhập, điền thông tin, nhấn "Đăng nhập"
Bước 3: Trong Network list → click vào request "signin"
Bước 4: Chuyển qua tab [Headers] → giải thích:
  "Đây là request POST lên /api/auth/signin,
   lúc này chưa có Authorization header vì đây là lúc đăng nhập."
Bước 5: Chuyển qua tab [Payload] → chỉ vào username/password
Bước 6: Chuyển qua tab [Response] → chỉ vào accessToken
  "Backend trả về accessToken — đây là JWT. Frontend lưu vào
   localStorage để dùng cho các request sau."
```

**Demo 2 — Load sản phẩm (GET request công khai)**

```
Bước 1: Điều hướng đến trang danh sách sản phẩm
Bước 2: Trong Network → click request "products"
Bước 3: Tab [Headers] → chỉ ra:
  "GET request này CÓ Authorization header vì user đã đăng nhập.
   Backend verify token → biết đây là user nào."
Bước 4: Tab [Response] → chỉ vào mảng sản phẩm
  "Backend trả về danh sách sản phẩm. Frontend React Query
   cache lại — lần sau load trang sẽ không cần gọi API nữa."
```

**Demo 3 — Đặt hàng (thao tác phức tạp nhất)**

```
Bước 1: Thêm sản phẩm vào giỏ, đi đến Checkout, điền thông tin
Bước 2: Nhấn "Hoàn tất đơn hàng" — quan sát Network tab
Bước 3: Click vào request "orders" (status 201)
Bước 4: Tab [Payload] → chỉ ra cấu trúc request:
  "Frontend gửi mảng items (sản phẩm), địa chỉ giao hàng,
   phương thức thanh toán."
Bước 5: Tab [Response] → chỉ vào orderCode
  "Backend trả về mã đơn hàng (ORD-...) và trạng thái PENDING.
   Trong quá trình tạo đơn, backend dùng database transaction
   để đảm bảo trừ tồn kho và tạo đơn hàng là một thao tác
   nguyên tử — hoặc thành công toàn bộ, hoặc rollback hết."
```

**Demo 4 — Chứng minh JWT đang hoạt động**

```
Bước 1: Truy cập trang "Đơn hàng của tôi" (cần đăng nhập)
Bước 2: Network → click request "orders/me"
Bước 3: Tab [Headers] → chỉ vào:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxx.xxx
  "Chuỗi này gồm 3 phần ngăn cách bởi dấu chấm:
   phần 1 (header): thuật toán ký (HS256)
   phần 2 (payload): thông tin user (userId, role, expiry)
   phần 3 (signature): chữ ký — backend dùng để xác minh"
```

### 3.4 Giải thích REST API cho giảng viên

```
REST = Representational State Transfer
     = Quy ước dùng HTTP để thực hiện CRUD trên tài nguyên (resource)

HTTP Method  │  Tương đương SQL  │  Ví dụ trong hệ thống
─────────────┼───────────────────┼──────────────────────────────────
GET          │  SELECT           │  GET /products — xem danh sách
POST         │  INSERT           │  POST /orders — tạo đơn hàng
PUT          │  UPDATE (toàn bộ) │  PUT /products/:id — cập nhật SP
PATCH        │  UPDATE (một phần)│  PATCH /products/bulk-status
DELETE       │  DELETE           │  DELETE /products/:id — xóa SP

HTTP Status  │  Ý nghĩa
─────────────┼──────────────────────────────────────────────────────
200 OK       │  Thành công (GET, PUT, PATCH, DELETE)
201 Created  │  Tạo mới thành công (POST)
400 Bad Req  │  Dữ liệu gửi lên không hợp lệ (thiếu trường, sai định dạng)
401 Unauth   │  Chưa đăng nhập hoặc token hết hạn
403 Forbidden│  Đã đăng nhập nhưng không có quyền (CUSTOMER gọi API admin)
404 Not Found│  Tài nguyên không tồn tại
409 Conflict │  Trùng dữ liệu (ví dụ: username đã tồn tại)
429 Too Many │  Gửi quá nhiều request (rate limiting kích hoạt)
500 Server   │  Lỗi server không mong muốn
```

---

## Phần 4 — Câu Hỏi Thường Gặp Và Cách Trả Lời {#phần-4}

---

**Q1: Khi người dùng nhấn button, frontend làm gì? File nào gọi API?**

> Khi nhấn button, React kích hoạt event handler trong component (ví dụ `onSubmit` trong form đăng nhập). Handler đó không gọi API trực tiếp mà gọi qua một trong hai tầng: hoặc gọi hàm action từ **Zustand store** (ví dụ `authStore.login()` trong `src/stores/authStore.ts`), hoặc dùng **React Query mutation** (ví dụ `useCancelMyOrder().mutate()`). Cả hai tầng này đều gọi sang **Service Layer** ở `src/services/` — ví dụ `authService.login()`, `orderService.createOrder()`. Cuối cùng, service gọi `apiClient.post(...)` hoặc `apiClient.get(...)` ở `src/services/apiClient.ts` để gửi HTTP request. Tóm lại: **Component → Store hoặc React Query → Service → apiClient → HTTP Request.**

---

**Q2: JWT là gì? Tại sao dùng JWT thay vì session truyền thống?**

> JWT (JSON Web Token) là một chuỗi ký tự gồm 3 phần ngăn cách bằng dấu chấm: header (thuật toán), payload (thông tin user và thời hạn), signature (chữ ký). Backend ký JWT bằng secret key riêng — nếu ai sửa payload, chữ ký sẽ không khớp và bị từ chối. Khác với session truyền thống phải lưu trạng thái trên server (Redis/DB), JWT là **stateless** — backend chỉ cần verify chữ ký, không cần lưu gì thêm, phù hợp khi frontend và backend chạy trên server riêng biệt. Trong hệ thống này, `accessToken` hết hạn sau 15 phút và được lưu trong `localStorage`; `refreshToken` hết hạn sau 7 ngày và lưu trong **HTTP-only cookie** để bảo mật hơn.

---

**Q3: Middleware trong Express là gì? Hệ thống này có những middleware nào?**

> Middleware là các hàm "trung gian" chạy theo thứ tự trước khi request đến controller. Mỗi middleware nhận `(req, res, next)` — nếu hợp lệ thì gọi `next()` để chuyển sang middleware kế tiếp, nếu không thì trả lỗi ngay. Hệ thống này có **7 middleware chính**: `helmet()` (bảo mật HTTP headers), `cors()` (cho phép frontend domain gọi API), `verifyToken` (xác minh JWT, gán `req.user`), `authorize(...roles)` (kiểm tra quyền CUSTOMER/STAFF/ADMIN), `validate(schema)` (kiểm tra body bằng Zod schema), `rateLimiter` (giới hạn số request để chống brute-force), và `auditLogger` (ghi log thay đổi dữ liệu sau khi response được gửi đi).

---

**Q4: Prisma ORM là gì? Tại sao dùng thay vì viết SQL thuần?**

> Prisma là một **ORM (Object-Relational Mapper)** cho phép viết code TypeScript thay vì SQL thuần để thao tác database. Ví dụ thay vì viết `SELECT * FROM "Order" WHERE "userId" = '123'`, ta viết `prisma.order.findMany({ where: { userId: '123' } })`. Lợi ích: TypeScript biết chính xác kiểu dữ liệu trả về (type-safe), tránh SQL injection, dễ đọc và bảo trì hơn. Prisma còn hỗ trợ **transaction** (`prisma.$transaction(...)`) để nhóm nhiều thao tác thành một đơn vị nguyên tử — dùng nhiều trong flow tạo đơn hàng.

---

**Q5: React Query dùng để làm gì? Khác gì useEffect?**

> React Query là thư viện quản lý **server state** — tức là dữ liệu đến từ API. Nếu dùng `useEffect` thuần, mỗi lần component mount phải gọi API lại từ đầu, phải tự quản lý loading/error state, không tự đồng bộ giữa nhiều component. React Query giải quyết tất cả: **tự cache kết quả** theo `queryKey`, không gọi API nếu dữ liệu còn "fresh", **tự refetch** ở background khi window focus lại, và mọi component dùng cùng `queryKey` đều nhận cùng data mà không cần prop drilling. Trong hệ thống, các hook như `useMyOrders()`, `useOrderDetail()`, `useCartQuery()` đều dùng React Query.

---

**Q6: Zustand là gì? Tại sao không dùng Redux?**

> Zustand là thư viện quản lý **global state** nhỏ gọn hơn Redux rất nhiều — không cần action, reducer, dispatch, không boilerplate code. Tạo một store chỉ cần `create(set => ({ state, action }))` và dùng trong component bằng `useAuthStore(s => s.user)`. Redux phù hợp cho ứng dụng cực lớn cần time-travel debugging; Zustand phù hợp hơn cho dự án vừa như này. Trong hệ thống, Zustand dùng cho hai store: `authStore` (trạng thái đăng nhập, thông tin user) và `cartStore` (giỏ hàng client-side).

---

**Q7: Database transaction là gì? Khi nào hệ thống dùng transaction?**

> Transaction là một nhóm thao tác database được thực hiện như **một đơn vị nguyên tử**: hoặc tất cả thành công, hoặc rollback hết không để lại trạng thái dở dang. Hệ thống dùng `prisma.$transaction()` trong flow tạo đơn hàng: tạo bản ghi `Order`, tạo các `OrderItem`, trừ tồn kho (`InventoryTransaction`) — nếu bước nào thất bại (ví dụ hết hàng đột xuất giữa chừng), toàn bộ bị rollback, đảm bảo không có đơn hàng "ma" hay tồn kho bị trừ oan.

---

**Q8: Rate limiting là gì? Áp dụng ở đâu trong hệ thống?**

> Rate limiting là kỹ thuật giới hạn số lượng request trong một khoảng thời gian nhất định, thường dùng để chống tấn công brute-force. Hệ thống dùng `express-rate-limit` với hai limiter: `signinRateLimiter` (tối đa **5 lần đăng nhập sai** trong 15 phút per IP — tránh dò mật khẩu) và `emailRateLimiter` (tối đa **3 lần gửi email** trong 1 giờ per IP — tránh spam). Khi vượt ngưỡng, server trả `429 Too Many Requests`.

---

**Q9: HTTP-only cookie là gì? Tại sao dùng cho refresh token?**

> HTTP-only cookie là cookie có flag `HttpOnly` — tức là JavaScript trong browser **không thể đọc được** cookie này (không thể `document.cookie`), chỉ có thể browser tự động gửi kèm trong HTTP request. Đây là lý do refresh token được lưu trong HTTP-only cookie thay vì localStorage: nếu website bị tấn công XSS (chèn script độc), kẻ tấn công có thể đọc localStorage (lấy accessToken) nhưng **không thể lấy refresh token** từ HTTP-only cookie. Access token chỉ sống 15 phút nên rủi ro thấp hơn nếu bị lộ.

---

**Q10: Tại sao access token có hạn 15 phút nhưng refresh token 7 ngày?**

> Đây là thiết kế cân bằng giữa **bảo mật** và **trải nghiệm người dùng**. Access token ngắn (15 phút): nếu bị lộ (bị đánh cắp từ localStorage), kẻ tấn công chỉ có 15 phút để lạm dụng — hạn chế thiệt hại. Refresh token dài (7 ngày): người dùng không phải đăng nhập lại mỗi 15 phút — khi access token hết hạn, `apiClient` tự động dùng refresh token (trong HTTP-only cookie) để lấy access token mới mà người dùng không hay biết.

---

**Q11: TypeScript mang lại lợi gì so với JavaScript thuần?**

> TypeScript thêm **kiểm tra kiểu tĩnh (static type checking)** vào JavaScript — IDE báo lỗi ngay khi code sai kiểu, trước khi chạy. Trong dự án này, tất cả response từ API đều có interface TypeScript (`ApiSuccessResponse<T>`, `Order`, `Product`...), nên khi truyền dữ liệu giữa component, TypeScript sẽ báo ngay nếu truyền sai kiểu. Điều này đặc biệt quan trọng ở backend: Prisma tự sinh TypeScript types từ schema, đảm bảo query đúng kiểu dữ liệu. Kết quả: ít bug runtime hơn, dễ refactor hơn, code dễ đọc hơn nhờ types đóng vai trò tài liệu sống.

---

**Q12: Vai trò CUSTOMER, STAFF, ADMIN khác nhau thế nào?**

```
CUSTOMER (người mua hàng):
  ✅ Xem sản phẩm, tìm kiếm, lọc
  ✅ Thêm vào giỏ hàng, đặt hàng, hủy đơn
  ✅ Đánh giá sản phẩm, quản lý wishlist
  ✅ Xem/cập nhật hồ sơ, địa chỉ
  ❌ Không thể xem đơn hàng của người khác
  ❌ Không thể truy cập dashboard admin

STAFF (nhân viên):
  ✅ Tất cả quyền CUSTOMER
  ✅ Xem/xử lý đơn hàng (confirm, shipping)
  ✅ Quản lý tồn kho, tạo phiếu nhập hàng (GRN)
  ✅ Tạo/sửa sản phẩm, danh mục (nhưng cần ADMIN duyệt)
  ✅ Xem báo cáo, audit log
  ❌ Không thể xóa sản phẩm/user, không thể xử lý hoàn tiền

ADMIN (quản trị viên):
  ✅ Toàn quyền hệ thống
  ✅ Duyệt sản phẩm (PENDING_APPROVAL → ACTIVE)
  ✅ Quản lý user (tạo, vô hiệu hóa)
  ✅ Xử lý hoàn tiền, hủy đơn
  ✅ Quản lý voucher, banner, cài đặt hệ thống
  ✅ Cấu hình email template
```

---

**Q13: Soft delete là gì? Hệ thống áp dụng ở đâu?**

> Soft delete nghĩa là không xóa dữ liệu khỏi database mà chỉ **đánh dấu là đã xóa** bằng cách đổi trạng thái. Trong hệ thống, sản phẩm khi bị "xóa" sẽ chuyển sang status `DELETED` thay vì xóa bản ghi. Lợi ích: dữ liệu lịch sử được bảo toàn (đơn hàng cũ vẫn tham chiếu được sản phẩm đã "xóa"), có thể khôi phục nếu xóa nhầm, audit log vẫn có đầy đủ lịch sử. Ngoài ra, phương thức xác thực với `status: { not: 'DELETED' }` trong query đảm bảo sản phẩm đã xóa không hiện trên storefront.

---

**Q14: Audit log là gì? Tại sao cần thiết?**

> Audit log là nhật ký ghi lại mọi hành động **thay đổi dữ liệu** trong hệ thống: ai làm gì, lúc nào, với dữ liệu gì. Middleware `auditLogger.ts` tự động chạy sau mỗi request `POST/PUT/PATCH/DELETE`, lưu vào bảng `AuditLog`: userId, hành động (CREATE_ORDER, UPDATE_PRODUCT...), entityId, timestamp, và payload đã được lọc bỏ thông tin nhạy cảm (mật khẩu, token). Cần thiết vì: giúp truy vết khi có sự cố ("ai đã xóa sản phẩm này?"), phát hiện hành vi bất thường, và là yêu cầu bắt buộc trong nhiều hệ thống thương mại điện tử thực tế.

---

## Phần 5 — Luồng Hoạt Động Các Module Chính {#phần-5}

### 5.1 Auth Flow — Đăng nhập, Token, Refresh

```
User           Frontend                  Backend                DB
  │                │                        │                    │
  │─ nhấn ────────►│                        │                    │
  │  "Đăng nhập"   │                        │                    │
  │                │─ POST /auth/signin ───►│                    │
  │                │  {username, password}  │─ findUser ────────►│
  │                │                        │◄─ user row ────────│
  │                │                        │  bcrypt.compare()  │
  │                │                        │  tạo accessToken   │
  │                │                        │  tạo refreshToken  │
  │                │                        │─ saveRefreshToken─►│
  │                │◄─ 200 {accessToken} ───│  Set-Cookie:       │
  │                │                        │  refreshToken;HttpOnly
  │                │  set localStorage      │                    │
  │                │  authStore.set(user)   │                    │
  │◄─ Đăng nhập OK─│                        │                    │
  │                │                        │                    │
  │  (15 phút sau) │                        │                    │
  │─ gọi API ─────►│                        │                    │
  │                │─ GET /orders/me ──────►│                    │
  │                │  Bearer token hết hạn  │                    │
  │                │◄─ 401 Unauthorized ────│                    │
  │                │                        │                    │
  │                │  [Response Interceptor]│                    │
  │                │─ POST /refresh-token ─►│                    │
  │                │  (cookie tự gửi kèm)   │─ findRefreshToken─►│
  │                │                        │◄─ valid token ─────│
  │                │                        │  tạo accessToken   │
  │                │◄─ 200 {accessToken} ───│  mới               │
  │                │  update localStorage   │                    │
  │                │─ retry GET /orders/me─►│                    │
  │                │◄─ 200 {orders} ────────│                    │
  │◄─ dữ liệu ─────│                        │                    │
```

### 5.2 Order Flow — Luồng Đặt Hàng (Phức Tạp Nhất)

```
User         Checkout.tsx       orderService       Backend              DB
  │               │                  │                 │                 │
  │─ nhấn ───────►│                  │                 │                 │
  │ "Đặt hàng"    │                  │                 │                 │
  │               │─createOrder()───►│                 │                 │
  │               │                  │─POST /orders──►│                 │
  │               │                  │  Bearer token   │                 │
  │               │                  │                 │ [optionalAuth]  │
  │               │                  │                 │ [validate]      │
  │               │                  │                 │ orderController │
  │               │                  │                 │                 │
  │               │                  │                 │─ $transaction──►│
  │               │                  │                 │  ┌──────────────┤
  │               │                  │                 │  │ check stock  │
  │               │                  │                 │  │ check voucher│
  │               │                  │                 │  │ calc total   │
  │               │                  │                 │  │ create Order │
  │               │                  │                 │  │ create Items │
  │               │                  │                 │  │ deduct stock │
  │               │                  │                 │  └──────────────┤
  │               │                  │                 │◄─ commit ───────│
  │               │                  │                 │                 │
  │               │                  │                 │  [fire-and-forget, không chặn response]
  │               │                  │                 │──► sendEmail()  │
  │               │                  │                 │──► createNotif()│
  │               │                  │◄─ 201 {order}──│                 │
  │               │◄─ {orderCode} ───│                 │                 │
  │               │  clearCart()     │                 │                 │
  │               │  setComplete(true)                 │                 │
  │◄─ "Đặt hàng   │                  │                 │                 │
  │   thành công" │                  │                 │                 │
```

### 5.3 Product Status Lifecycle

```
                    Admin/Staff tạo sản phẩm
                            │
                            ▼
                        [DRAFT]
                    Chưa gửi duyệt
                            │
                            │  Staff submit để duyệt
                            ▼
                  [PENDING_APPROVAL]
                  Đang chờ Admin duyệt
                       │       │
              Admin    │       │  Admin
              DUYỆT    │       │  TỪ CHỐI
                       ▼       ▼
                   [ACTIVE]  [DRAFT]
               Hiển thị      Chỉnh sửa
               trên web       lại
                   │
          ┌────────┴────────┐
          │                 │
          ▼                 ▼
      [INACTIVE]        [DELETED]
   Tạm ẩn sản phẩm  Xóa mềm (soft delete)
   (vẫn trong DB)   Không hiển thị, vẫn
          │         giữ trong DB
          │
          └────────────►[ACTIVE]
                     Kích hoạt lại
```

### 5.4 Order Status Lifecycle

```
        Khách đặt hàng
              │
              ▼
          [PENDING]
        Chờ xác nhận
              │
              │  Staff xác nhận
              ▼
         [CONFIRMED]
          Đã xác nhận
              │
              │  Đóng gói hàng
              ▼
         [PACKAGING]
           Đóng gói
              │
              │  Giao cho shipper
              ▼
          [SHIPPING]
         Đang giao hàng
              │
              │  Giao thành công
              ▼
         [DELIVERED]
        Đã nhận hàng ✓
              │
              │  Khách yêu cầu hoàn trả
              ▼
    [RETURN_REQUESTED]
     Yêu cầu hoàn hàng
              │
              │  Admin duyệt hoàn
              ▼
          [RETURNED]
         Đã hoàn hàng

      ─────────────────
      Từ PENDING hoặc CONFIRMED:
              │
              │  Staff/khách hủy
              ▼
         [CANCELLED]
          Đã hủy đơn
```

### 5.5 VNPay Payment Flow

```
User      Frontend         Backend          VNPay Gateway       DB
  │           │                │                  │              │
  │─ chọn ───►│                │                  │              │
  │  VNPAY    │                │                  │              │
  │           │─POST /payments/│                  │              │
  │           │  vnpay/create-url                 │              │
  │           │◄─ {payUrl} ────│                  │              │
  │           │                │                  │              │
  │◄─ redirect│                │                  │              │
  │  to VNPay ◄────────────────────────────────────              │
  │           │                │                  │              │
  │  thanh    │                │                  │              │
  │  toán ───►│                │                  │              │
  │           │                │◄─ callback ──────│              │
  │           │                │  GET /payments/  │              │
  │           │                │  vnpay/callback  │              │
  │           │                │  ?vnp_ResponseCode=00          │
  │           │                │  &vnp_SecureHash=xxx           │
  │           │                │                  │              │
  │           │                │  Verify HMAC hash│              │
  │           │                │  (chống giả mạo) │              │
  │           │                │─ update Payment─────────────────►│
  │           │                │  status = PAID   │              │
  │           │◄─ redirect ────│                  │              │
  │           │  to success page                  │              │
  │◄─ "Thanh  │                │                  │              │
  │  toán OK" │                │                  │              │
```

---

## Phần 6 — Hướng Dẫn Bruno API Testing {#phần-6}

### 6.1 Mở Collection Trong Bruno

```
Bước 1: Mở ứng dụng Bruno trên máy tính
Bước 2: Click nút "+ Open Collection" hoặc vào menu File > Open Collection
Bước 3: Điều hướng đến thư mục dự án:
         /Users/mista/src/linea-accessorize-jewelry/bruno/
Bước 4: Click "Open" → Collection "jewelry-accessories-list-API" xuất hiện trong sidebar
```

### 6.2 Cấu Hình Environment

```
Bước 1: Click icon "Environments" (hoặc nhấn E) ở thanh trên cùng
Bước 2: Chọn "Local" từ danh sách
Bước 3: Xác nhận giá trị:
         BaseURL = http://localhost:3001/api
Bước 4: Đảm bảo backend đang chạy (npm run dev trong thư mục backend)
```

**Các biến môi trường quan trọng:**

```
{{BaseURL}}              — URL gốc của API
{{accessToken}}          — JWT token (tự động điền sau khi SignIn)
{{productId}}            — ID sản phẩm (tự điền sau Create Product)
{{orderId}}              — ID đơn hàng (tự điền sau Create Order)
{{categoryId}}           — ID danh mục
{{reviewId}}             — ID đánh giá
{{testUsername}}         — long1 (tài khoản test)
{{testPassword}}         — long123
```

### 6.3 Chạy Request Theo Thứ Tự (Chaining)

**Happy Path — Kiểm tra toàn bộ hệ thống:**

```
Thứ tự chạy:
  1. 00-Health / Health Check
     → Phải trả: 200 { "status": "ok" }
     → Xác nhận backend đang chạy

  2. 01-Auth / 04-SignIn
     → Gửi {username: "long1", password: "long123"}
     → Xem script tự lưu accessToken vào env
     → Confirm: {{accessToken}} đã có giá trị

  3. 03-Products / Public / 01-List Products
     → Không cần đăng nhập (public endpoint)
     → Lưu {{productId}} từ kết quả

  4. 09-Orders / Customer / 01-Create Order (Authenticated)
     → Cần {{productId}} và {{accessToken}}
     → Tự lưu {{orderId}}

  5. 09-Orders / Customer / 03-List My Orders
     → Xem đơn hàng vừa tạo

  6. 09-Orders / Admin / 02-Update Order Status
     → Đổi status sang CONFIRMED (cần admin token)
```

### 6.4 Giải Thích Cấu Trúc File .bru

Đây là ví dụ file `04-SignIn.bru` được giải thích từng phần:

```bru
meta {
  name: SignIn           ← Tên hiển thị trong Bruno
  type: http             ← Loại request (http)
  seq: 4                 ← Thứ tự trong folder (số nhỏ hơn = cao hơn)
}

post {
  url: {{BaseURL}}/auth/signin   ← URL dùng biến môi trường
  body: json                     ← Body là JSON
  auth: none                     ← Không cần Bearer token (public)
}

body:json {
  {
    "username": "{{testUsername}}",   ← Dùng biến môi trường
    "password": "{{testPassword}}"
  }
}

script:post-response {
  ← Code JavaScript chạy SAU KHI nhận response
  if (res.status === 200 && res.body.data?.accessToken) {
    bru.setEnvVar("accessToken", res.body.data.accessToken);
    ← Tự động lưu token vào biến môi trường
    ← Các request sau dùng {{accessToken}} là có ngay
  }
}

tests {
  ← Kiểm tra tự động — Bruno sẽ hiện PASS/FAIL
  test("status code là 200", function() {
    expect(res.status).to.equal(200);
  });
  test("có accessToken trong response", function() {
    expect(res.body.data.accessToken).to.be.a("string");
  });
}

docs {
  ← Tài liệu giải thích endpoint (hiển thị trong tab Docs)
  ## SignIn — Đăng nhập
  **Khi nào gọi:** Người dùng bấm nút "Đăng nhập"...
}
```

### 6.5 Đọc Kết Quả Tests Trong Bruno

```
Sau khi gửi request, click vào tab "Tests":

┌────────────────────────────────────────────────────────┐
│  Tests                                                 │
├────────────────────────────────────────────────────────┤
│  ✅ PASS  status code là 200                           │
│  ✅ PASS  có accessToken trong response                │
│  ✅ PASS  response chứa user object                    │
├────────────────────────────────────────────────────────┤
│  3 passed, 0 failed                                    │
└────────────────────────────────────────────────────────┘

Nếu FAIL:
┌────────────────────────────────────────────────────────┐
│  ❌ FAIL  status code là 200                           │
│     expected: 200                                      │
│     received: 401                                      │
│  → Nguyên nhân: accessToken hết hạn, chạy lại SignIn  │
└────────────────────────────────────────────────────────┘
```

### 6.6 Tổng Quan Coverage Bruno Collection

```
Module                    │ Số request │ Trạng thái
──────────────────────────┼────────────┼────────────────
00-Health                 │     1      │ ✅ Hoàn thành
01-Auth                   │     9      │ ✅ Hoàn thành
02-Users-Profile          │    14      │ ✅ Hoàn thành
03-Products               │    11      │ ✅ Hoàn thành
04-Variants-Admin         │     6      │ ✅ Hoàn thành
05-Categories             │     6      │ ✅ Hoàn thành
06-Materials-Sizes        │    11      │ ✅ Hoàn thành
07-Cart                   │     5      │ ✅ Hoàn thành
08-Wishlist               │     3      │ ✅ Hoàn thành
09-Orders                 │     9      │ ✅ Hoàn thành
10-Payments-VNPay         │     4      │ ✅ Hoàn thành
11-Vouchers               │     7      │ ✅ Hoàn thành
12-Reviews                │     7      │ ✅ Hoàn thành
13-Notifications          │     4      │ ✅ Hoàn thành
14-Returns-Refunds        │     8      │ ✅ Hoàn thành
15-Banners                │     5      │ ✅ Hoàn thành
16-Blog                   │     7      │ ✅ Hoàn thành
17-Suppliers-Admin        │     5      │ ✅ Hoàn thành
18-Inventory-Admin        │     5      │ ✅ Hoàn thành
19-GRN-Admin              │     8      │ ✅ Hoàn thành
20-Reports-Admin          │    10      │ ✅ Hoàn thành
21-Settings-Admin         │     4      │ ✅ Hoàn thành
22-Email-Templates-Admin  │     3      │ ✅ Hoàn thành
23-Audit-Logs-Admin       │     1      │ ✅ Hoàn thành
──────────────────────────┼────────────┼────────────────
TỔNG                      │   163      │ 24/24 modules
```

---

## Phụ Lục — Các Câu Trả Lời Nhanh (Cheatsheet)

| Câu hỏi ngắn | Trả lời 1 câu |
|---|---|
| REST API là gì? | Quy ước dùng HTTP method (GET/POST/PUT/DELETE) để thao tác tài nguyên theo URL |
| JWT là gì? | Token gồm 3 phần (header.payload.signature), backend ký để verify, không cần lưu server |
| Middleware là gì? | Hàm chạy trước controller để kiểm tra auth, validate data, log request |
| ORM là gì? | Prisma cho phép viết TypeScript thay vì SQL để truy vấn database |
| Transaction là gì? | Nhóm nhiều DB operation: hoặc tất cả OK, hoặc rollback hết |
| Soft delete là gì? | Đổi status thành DELETED thay vì xóa bản ghi khỏi DB |
| Rate limiting là gì? | Giới hạn số request để chống brute-force (5 lần đăng nhập/15 phút) |
| HTTP-only cookie? | Cookie JS không đọc được, dùng lưu refresh token để chống XSS |
| React Query là gì? | Quản lý server state với cache tự động, tránh gọi API thừa |
| Zustand là gì? | State management đơn giản hơn Redux, lưu user session và giỏ hàng |
| Audit log là gì? | Nhật ký ghi "ai làm gì lúc nào" cho mọi thao tác thay đổi data |
| File nào gọi API? | Component → Store/Query → `src/services/*.ts` → `apiClient.ts` |

---

*Tài liệu được tạo ngày 07/05/2026 để chuẩn bị bảo vệ đồ án tốt nghiệp.*
*Linea Accessorize Jewelry — E-Commerce Platform.*
