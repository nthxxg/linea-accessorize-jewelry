# 01b — Kịch bản trình bày (HỌC THUỘC)

> ⚠️ **File này KHÔNG dạy code. File này là kịch bản nói để bạn HỌC THUỘC.**
>
> Đọc trước gương ít nhất 10 lần trước thứ Hai. Bấm đồng hồ. 15 phút tổng. Khi quen, bạn sẽ tự tin và không bị run.

---

## ⏱️ Tổng quan timing 15 phút

```
┌────────────────────────────────────────────────────────────────────────┐
│  PHẦN A: Mở đầu (5 phút)                                              │
│         ▼                                                              │
│  PHẦN B: Walkthrough code (10 phút)                                   │
│         ▼                                                              │
│  PHẦN C: Câu kết (30 giây) — chuyển sang Q&A                         │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📖 PHẦN A — Mở đầu 5 phút (học thuộc 90%)

### Câu mở đầu (đọc nguyên văn, từ tốn, mắt nhìn cố vấn)

> "Kính chào thầy/cô. Em xin được phép bắt đầu phần trình bày đồ án 'Linea Jewelry — Website thương mại điện tử trang sức'.
>
> Đồ án của em là một hệ thống e-commerce hoàn chỉnh gồm hai phần:
>
> **Phần frontend** dùng React 18 với TypeScript, build bằng Vite, styling bằng Tailwind CSS và component library shadcn/ui. Frontend chạy ở port 8080.
>
> **Phần backend** dùng Express.js với TypeScript, ORM là Prisma kết nối PostgreSQL, có tích hợp cổng thanh toán VNPay sandbox và email service qua Gmail SMTP. Backend chạy ở port 3001.
>
> Hai phần kết nối với nhau qua REST API có xác thực JWT, refresh token được lưu trong HTTP-only cookie để chống XSS."

*(Pause 2 giây, uống ngụm nước nếu cần)*

### Tiếp theo — Lý do chọn tech stack

> "Em chọn stack này vì 3 lý do chính:
>
> **Thứ nhất**, React là framework phổ biến nhất hiện tại, có cộng đồng lớn, dễ tìm tài liệu khi gặp vấn đề. Em chọn React 18 với hook thay vì class component để code gọn hơn.
>
> **Thứ hai**, TypeScript giúp em bắt lỗi sớm ở compile-time thay vì runtime. Đặc biệt khi cố vấn có thể đổi API contract giữa frontend và backend, TypeScript sẽ báo lỗi ngay nếu type không khớp.
>
> **Thứ ba**, Prisma giúp em quản lý schema database bằng code, có auto-generate TypeScript types, và có migration system rõ ràng. So với việc viết SQL thuần, Prisma giảm đáng kể bug query."

### Quy mô project

> "Về quy mô, đồ án có:
> - **21 trang frontend** chia làm 4 nhóm: public (homepage, danh mục, sản phẩm), guest-only (đăng ký, đăng nhập), customer (quản lý tài khoản), và admin (bảng điều khiển).
> - **24 endpoint backend** với 18 module chính: auth, products, categories, cart, wishlist, orders, payments, reviews, vouchers, returns, inventory, suppliers, GRN, blog, reports, ...
> - **36 database model** với 13 enum quản lý đầy đủ chu kỳ: user → product → cart → order → payment → review → return.
> - **18 migration** thể hiện quá trình tiến hóa schema từ tháng 4 đến tháng 5/2026."

### Tính năng chính

> "Project hỗ trợ đầy đủ các tính năng cốt lõi của một e-commerce thực tế:
>
> 1. **Đăng ký + xác thực email** — User đăng ký xong nhận email có link xác minh, phải click link mới được login.
>
> 2. **Duyệt sản phẩm** — Có filter theo category, material, khoảng giá, sort theo nhiều tiêu chí. Filter được lưu trong URL nên user có thể back/forward được.
>
> 3. **Giỏ hàng** — Lưu ở client bằng Zustand, persist qua localStorage. Khi user login, cart được sync với server.
>
> 4. **Đặt hàng** — Toàn bộ là một database transaction Prisma: validate stock, áp voucher, tạo order, trừ stock, ghi inventory transaction, gửi email — tất cả phải success hoặc rollback hết.
>
> 5. **Thanh toán VNPay** — Em dùng dual callback: IPN (server-to-server) là authoritative để cập nhật trạng thái, Return URL (browser redirect) chỉ để hiển thị. Tất cả callback đều được log vào bảng `VNPayLog` để audit.
>
> 6. **Admin panel** — Quản lý sản phẩm, đơn hàng, kho, voucher, GRN, return request, báo cáo, audit log. Phân quyền 3 role: CUSTOMER, STAFF, ADMIN.
>
> 7. **Email module** — Có template system, admin có thể tùy chỉnh nội dung email từ admin panel."

### Chuyển sang demo

> "Bây giờ em sẽ demo nhanh code base. Em xin phép chia sẻ màn hình..."

*(Mở VS Code đã chuẩn bị sẵn các file)*

---

## 💻 PHẦN B — Walkthrough code 10 phút (script step-by-step)

> ⚠️ **CHUẨN BỊ TRƯỚC BUỔI HỌP:**
> Mở sẵn 8 tab trong VS Code, theo thứ tự sẽ trình bày:
>
> 1. `src/App.tsx`
> 2. `src/stores/authStore.ts`
> 3. `src/services/apiClient.ts`
> 4. `backend/src/app.ts`
> 5. `backend/src/services/orderService.ts`
> 6. `backend/prisma/schema.prisma`
> 7. `backend/src/services/paymentService.ts`
> 8. `backend/src/middlewares/auditLogger.ts`

---

### Bước 1 (1 phút) — Mở `src/App.tsx`, nói về Routing

```
┌──────────────────────────────────────────────────────────────────┐
│  TAB 1: src/App.tsx                                              │
│                                                                  │
│  Nội dung trình bày:                                            │
│  - Đây là entry point của routing                                │
│  - Cuộn xuống line 100 — <Routes>                                │
│  - Chỉ 3 route guard component: GuestRoute, ProtectedRoute,     │
│    AdminRoute                                                    │
│  - QueryClient init ở line 73                                    │
└──────────────────────────────────────────────────────────────────┘
```

**Script:**

> "Em mở file `App.tsx` ở thư mục `src` — đây là root component của frontend.
>
> *(Cuộn xuống line 73)* Ở đây em khởi tạo `QueryClient` của React Query với `staleTime` 5 phút — nghĩa là data từ API được coi là 'tươi' trong 5 phút, không refetch lại.
>
> *(Cuộn xuống line 100)* Đây là phần Routes, em dùng React Router v6.
>
> Em chia route thành 4 nhóm:
> - **Public routes** (line 103-124) — ai cũng vào được như trang chủ, danh mục, sản phẩm.
> - **Guest-only routes** (line 106-110) — bọc trong `<GuestRoute />`, nếu user đã login thì auto redirect về trang chủ. Đây là trang `/dang-nhap`, `/dang-ky`.
> - **Admin routes** (line 127-152) — bọc trong `<AdminRoute />`, role CUSTOMER bị reject.
> - **Customer protected routes** (line 155-165) — bọc trong `<ProtectedRoute />`, chưa login thì đẩy về `/dang-nhap`.
>
> Lý do em chia route guard thành 3 component thay vì 1 với prop role là vì mỗi guard có behavior khác nhau (redirect đi đâu), tách ra dễ đọc hơn."

---

### Bước 2 (1 phút) — Mở `src/stores/authStore.ts`, nói về State

```
┌──────────────────────────────────────────────────────────────────┐
│  TAB 2: src/stores/authStore.ts                                  │
│                                                                  │
│  Nội dung trình bày:                                            │
│  - Zustand store, không phải Redux                              │
│  - State: user, isAuthenticated, isLoading, isInitialized       │
│  - Actions: login, register, logout, hydrate, clearSession      │
│  - hydrate() chạy 1 lần ở App.tsx khi load app                  │
└──────────────────────────────────────────────────────────────────┘
```

**Script:**

> "Em chuyển sang file `authStore.ts`. Em dùng Zustand để quản lý global state thay vì Redux vì 2 lý do:
> - Zustand không cần Provider component, không cần action creator, không cần reducer — chỉ 1 hàm `create()` là xong.
> - Bundle size Zustand chỉ ~1KB, nhỏ hơn Redux toolkit nhiều.
>
> *(Chỉ vào line 40)* Store có 4 state: `user`, `isAuthenticated`, `isLoading`, và `isInitialized`. Cái `isInitialized` là để biết app đã hoàn tất check token cũ chưa — nếu chưa, route guard sẽ render `null` để tránh flash UI.
>
> *(Chỉ line 56)* Action `login` — gọi `authService.login`, nhận accessToken, lưu vào localStorage, set user vào state.
>
> *(Chỉ line 133)* Action `hydrate` chạy 1 lần khi app load. Nếu có token trong localStorage và còn hạn, gọi `/auth/me` để lấy user info. Nếu token hết hạn, gọi `/auth/refresh-token` để xin token mới.
>
> Refresh token KHÔNG lưu ở localStorage — nó nằm trong HTTP-only cookie do backend set. Lý do là để chống XSS: nếu attacker chèn JS độc vào trang em, họ vẫn không đọc được refresh token."

---

### Bước 3 (2 phút) — Mở `src/services/apiClient.ts`, nói về JWT Refresh

```
┌──────────────────────────────────────────────────────────────────┐
│  TAB 3: src/services/apiClient.ts                                │
│                                                                  │
│  Nội dung trình bày:                                            │
│  - Axios instance với baseURL, timeout                          │
│  - Request interceptor: preemptive refresh + attach Bearer      │
│  - Response interceptor: reactive refresh on 401                │
│  - refreshPromise singleton chống race condition                │
└──────────────────────────────────────────────────────────────────┘
```

**Script:**

> "File `apiClient.ts` là trung tâm xử lý API ở frontend. Em tạo 1 axios instance duy nhất, mọi service đều dùng instance này.
>
> *(Chỉ line ~23)* `axios.create` với baseURL từ env, timeout 15 giây, và `withCredentials: true` — option này quan trọng vì nó cho phép browser gửi cookie refresh token kèm mỗi request.
>
> *(Chỉ phần request interceptor, line ~78)* Trước khi mỗi request đi, em làm 2 việc:
>
> **Thứ nhất** là **preemptive refresh**: em check expiry của access token. Nếu còn dưới 60 giây nữa hết hạn, em chủ động gọi `/auth/refresh-token` trước, lấy token mới rồi mới gửi request gốc. Lý do là để tránh case request đang upload file lớn thì token hết hạn ở giữa — sẽ bị 401 và phải retry từ đầu.
>
> **Thứ hai** là attach `Authorization: Bearer <token>` header.
>
> *(Chỉ response interceptor, line ~113)* Khi response trả về 401, em thử refresh 1 lần và retry request gốc. Nếu refresh cũng fail, em gọi `clearSession()` để clear hết state.
>
> Có một chỗ thú vị là `refreshPromise` singleton: nếu 5 request cùng lúc thấy token sắp hết hạn, em chỉ gọi `/refresh-token` 1 lần, 5 request kia await chung promise đó. Tránh race condition gây ra 5 token mới và 4 cái bị orphaned."

---

### Bước 4 (1 phút) — Mở `backend/src/app.ts`, nói về Middleware

```
┌──────────────────────────────────────────────────────────────────┐
│  TAB 4: backend/src/app.ts                                       │
│                                                                  │
│  Nội dung trình bày:                                            │
│  - Middleware chain order quan trọng                            │
│  - helmet → cors → morgan → body parsers → auditLogger          │
│  - 24 routes mount qua app.use('/api/...', ...)                 │
│  - errorHandler đặt CUỐI cùng                                   │
└──────────────────────────────────────────────────────────────────┘
```

**Script:**

> "Sang backend. Đây là file `app.ts`, chỉ 106 dòng nhưng setup toàn bộ Express server.
>
> *(Chỉ phần middleware, line ~47)* Em đăng ký middleware theo đúng thứ tự, vì Express chạy theo thứ tự:
>
> 1. **`helmet()`** — set security header như X-Frame-Options, Content-Security-Policy.
> 2. **`cors()`** — cho phép frontend port 8080 gọi sang.
> 3. **`morgan('dev')`** — log request kiểu `GET /api/products 200 12ms`.
> 4. **`express.json()` + `urlencoded()`** — parse body.
> 5. **`cookieParser()`** — parse cookie để đọc refresh token.
> 6. **`auditLogger`** — custom middleware của em, log mọi POST/PUT/PATCH/DELETE vào bảng `AuditLog`.
>
> *(Cuộn xuống phần mount routes, line ~74)* 24 route được mount với prefix `/api/`.
>
> *(Cuộn xuống line 103)* `errorHandler` đặt CUỐI cùng — đây là rule của Express, error middleware có 4 tham số `(err, req, res, next)` phải đặt sau tất cả route để bắt mọi lỗi."

---

### Bước 5 (3 phút) — Mở `backend/src/services/orderService.ts` `createOrder`

```
┌──────────────────────────────────────────────────────────────────┐
│  TAB 5: backend/src/services/orderService.ts (createOrder)      │
│                                                                  │
│  Nội dung trình bày — QUAN TRỌNG NHẤT:                          │
│  - prisma.$transaction wrap toàn bộ                             │
│  - Validate stock từng product/variant                          │
│  - Tính giá + áp voucher                                        │
│  - Tạo Order + OrderItem + Payment + StatusHistory              │
│  - Trừ stock + ghi InventoryTransaction                         │
│  - Tăng voucher.usedCount                                       │
└──────────────────────────────────────────────────────────────────┘
```

**Script:** *(Đây là phần "ăn điểm" nhất — nói chậm, nhấn mạnh "transaction")*

> "Đây là phần **quan trọng nhất** trong toàn bộ project — hàm `createOrder` ở `orderService.ts`.
>
> Khi user nhấn 'Đặt hàng', backend phải làm 6 việc nguyên tử:
>
> 1. **Validate stock** từng product/variant — nếu hết hàng thì reject.
> 2. **Tính giá** subtotal + áp voucher + cộng shipping fee.
> 3. **Tạo Order record** + nested `OrderItem`, `Payment`, `OrderStatusHistory`.
> 4. **Trừ stock** ở `Product.stockQuantity` hoặc `ProductVariant.stockQuantity`.
> 5. **Ghi `InventoryTransaction`** type `ORDER_DEDUCT` để audit kho.
> 6. **Tăng `voucher.usedCount`** và tạo `VoucherUsage`.
>
> Toàn bộ 6 bước này nằm trong `prisma.$transaction(async (tx) => {...})`. Nếu bất kỳ bước nào fail, tất cả rollback.
>
> *(Chỉ vào dòng `prisma.$transaction`)* Tại sao phải transaction? Vì nếu Order tạo xong rồi mà trừ stock fail, sẽ có đơn 'ma' không trừ kho. Hoặc ngược lại, trừ stock xong mà tạo Order fail, kho bị hụt mà không có ai mua.
>
> Sau khi transaction commit, em gửi email confirmation **fire-and-forget** — nghĩa là không await. Nếu SMTP server chậm, user không phải chờ. Email fail cũng không rollback order.
>
> **Edge case** em đã handle: nếu 2 user cùng đặt sản phẩm cuối cùng, transaction default isolation level READ COMMITTED có thể cho phép cả 2 đi qua check stock. Đây là điểm em chấp nhận trade-off — trong sandbox traffic thấp gần như không xảy ra. Nếu scale lớn em sẽ chuyển sang SERIALIZABLE hoặc dùng atomic `UPDATE WHERE stockQuantity >= ?`."

---

### Bước 6 (1 phút) — Mở `backend/prisma/schema.prisma`, scroll model `Order`

```
┌──────────────────────────────────────────────────────────────────┐
│  TAB 6: backend/prisma/schema.prisma                            │
│                                                                  │
│  Nội dung trình bày:                                            │
│  - 36 model, 13 enum                                            │
│  - Scroll đến enum OrderStatus                                  │
│  - Scroll đến model Order                                       │
│  - Chỉ vào: nested items (OrderItem 1-N), payment (1-1)        │
│  - Snapshot pattern trong OrderItem                             │
└──────────────────────────────────────────────────────────────────┘
```

**Script:**

> "Sang `schema.prisma`. Đây là file định nghĩa toàn bộ database schema.
>
> *(Scroll đến enum)* Em có 13 enum, ví dụ `OrderStatus` có 8 trạng thái: PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED, cộng CANCELLED, RETURN_REQUESTED, RETURNED.
>
> *(Scroll đến model Order)* Model `Order` có quan hệ:
> - `items OrderItem[]` — 1 order có nhiều item (1-N).
> - `payment Payment?` — 1 order có 1 payment (1-1, unique).
> - `voucher Voucher?` — optional, voucher có thể null.
> - `user User?` — null nếu là **guest checkout**.
>
> *(Chỉ vào OrderItem fields)* Có một detail quan trọng: trong `OrderItem` em **snapshot** lại `productName`, `productSlug`, `productImage`, `unitPrice`, `costPrice` tại thời điểm đặt hàng. Lý do là sau này admin có thể sửa giá sản phẩm, đổi tên, đổi ảnh — nhưng đơn cũ vẫn phải hiển thị đúng những gì user đã mua. Đây là pattern chuẩn của e-commerce, Shopee Tiki Shopify đều làm vậy."

---

### Bước 7 (1 phút) — Mở `backend/src/services/paymentService.ts`, nói VNPay

```
┌──────────────────────────────────────────────────────────────────┐
│  TAB 7: backend/src/services/paymentService.ts                  │
│                                                                  │
│  Nội dung trình bày:                                            │
│  - createVNPayUrl: build params, sign HMAC-SHA512                │
│  - handleVNPayIpn: server-to-server, authoritative              │
│  - verifyVNPayReturn: browser redirect, read-only                │
│  - Mọi callback log vào VNPayLog                                │
└──────────────────────────────────────────────────────────────────┘
```

**Script:**

> "Cuối cùng là VNPay payment.
>
> Em dùng kiến trúc **dual callback**:
>
> - **IPN** (Instant Payment Notification) — server-to-server. VNPay gọi tới backend của em ở endpoint `/api/payments/vnpay/ipn` để báo kết quả thanh toán. Đây là **source of truth** — kể cả user đóng browser, IPN vẫn được gửi.
>
> - **Return URL** — browser redirect. VNPay redirect user về `/ket-qua-thanh-toan` để hiện UI. Em chỉ dùng để **hiển thị**, không update DB ở đây.
>
> *(Chỉ hàm `handleVNPayIpn`)* Bước đầu tiên trong IPN handler là **verify HMAC-SHA512 signature** dùng secret key. Nếu signature sai, em log vào `VNPayLog` với action `INVALID_SIGNATURE` và reject. Đây là cách chống attacker giả mạo IPN.
>
> Nếu chữ ký đúng và response code là `00` (success), em update `Payment.status = PAID`, `Order.status = CONFIRMED`, và trả về VNPay `{ RspCode: '00', Message: 'Confirm Success' }`.
>
> **Idempotent**: nếu IPN gửi 2 lần do network retry, em check `payment.status === 'PAID'` trước, đã PAID rồi thì skip update.
>
> Tất cả callback (kể cả failed/duplicate) đều log vào bảng `VNPayLog` để audit fraud."

---

## 🎤 PHẦN C — Câu kết (30 giây)

> "Em đã hoàn thành các tính năng cốt lõi của một website e-commerce:
> - User flow đầy đủ từ đăng ký, duyệt sản phẩm, đặt hàng, thanh toán
> - Admin flow đầy đủ với phân quyền, audit log, quản lý kho
> - Tích hợp VNPay sandbox và email service
>
> Trong tương lai, project có thể mở rộng thêm:
> - Realtime notification qua WebSocket
> - Tích hợp shipping provider như GHN/GHTK
> - Redis cache cho product listing
>
> Em xin cảm ơn thầy/cô đã lắng nghe. Em sẵn sàng nhận câu hỏi của thầy/cô."

*(Đứng thẳng, nhìn cố vấn, mỉm cười, chờ câu hỏi)*

---

## 🆘 PHẦN D — Câu cứu khi bí

Khi cố vấn hỏi mà bạn KHÔNG NHỚ, dùng các mẫu sau:

### Mẫu 1: Không nhớ chi tiết kỹ thuật
> "Dạ thầy/cô, em không nhớ chính xác con số nhưng theo em nhớ thì [đoán hợp lý]. Em xin được tra lại trong code và báo cáo lại sau ạ."

### Mẫu 2: Không nhớ line number / file path
> "Dạ, để em mở code xem chính xác ở file nào. *(Mở VS Code, dùng Ctrl+P tìm)* Đây ạ thầy/cô, ở file `xxx` line `yyy`..."

### Mẫu 3: Bị bắt bí về design decision
> "Đây là một điểm hay thầy/cô nêu ra. Em đã chọn cách này vì [lý do], nhưng em đồng ý là cách [thầy gợi ý] cũng có ưu điểm. Nếu có thời gian em sẽ thử refactor theo hướng đó."

### Mẫu 4: Hỏi về tính năng chưa làm
> "Tính năng đó em chưa implement ở phiên bản này, em có ghi vào phần future work. Em đã nghĩ về cách làm là [mô tả ý tưởng], dự kiến sẽ dùng [công nghệ]."

### Mẫu 5: Hỏi về bug
> "Vâng, đây là một bug em đã/chưa fix. Nguyên nhân là [lý do]. Cách em xử lý/định xử lý là [giải pháp]."

### Mẫu 6: Hỏi câu mà bạn HOÀN TOÀN không hiểu
> "Dạ thầy/cô có thể giải thích rõ hơn câu hỏi không ạ? Em chưa rõ thầy/cô đang muốn em trình bày phần nào của project."

---

## 💡 PHẦN E — Mẹo thuyết trình thực tế

### Trước khi vào phòng

```
[Checklist 30 phút trước buổi họp]
  ☐ Mở sẵn 8 tab VS Code đúng thứ tự
  ☐ Mở sẵn browser: localhost:8080 (frontend chạy được)
  ☐ Mở sẵn localhost:3001/api/health (backend chạy được)
  ☐ Mở sẵn 1 tab Prisma Studio (npx prisma studio) để xem DB
  ☐ Đọc lại file này 1 lần cuối
  ☐ Uống nước
  ☐ Đi vệ sinh
  ☐ Tắt notification điện thoại / Slack / Discord
```

### Trong khi nói

| Tình huống | Phản ứng |
|------------|----------|
| Khi mở file | Nói lớn TÊN FILE: "Em mở file `App` chấm `tsx`" |
| Khi chỉ tay | Nói số DÒNG: "Ở line 73..." |
| Khi pause | Uống nước, đừng "ơ ờ" |
| Khi bị ngắt | Nghe HẾT câu hỏi, gật đầu xác nhận, rồi mới trả lời |
| Khi không hiểu câu hỏi | Lịch sự hỏi lại: "Thầy/cô có thể nói rõ hơn được không ạ?" |
| Khi trả lời sai | Bình tĩnh: "Dạ em xin phép suy nghĩ lại một chút..." |
| Khi đúng | Mỉm cười, KHÔNG khoe khoang |
| Khi cố vấn khen | "Em cảm ơn thầy/cô" + tiếp tục bình tĩnh |

### Body language

```
✅ NÊN làm:
  • Đứng thẳng, tay không bỏ túi
  • Eye contact với cố vấn (không nhìn màn hình suốt)
  • Tay chỉ vào code khi nhắc đến line
  • Tốc độ nói: chậm hơn bình thường 20%
  • Voice: rõ ràng, đủ to (test trước với bạn)

❌ KHÔNG nên:
  • Khoanh tay
  • Đung đưa người
  • Nói nhanh khi căng thẳng
  • Cười nhăn nhó khi không hiểu câu hỏi
  • Trả lời "em không biết" mà không try
```

---

## 📋 Cheat sheet — 1 dòng quote cho mỗi tech choice

Khi cố vấn hỏi "Tại sao em chọn X?", trả lời 1 câu rồi mới giải thích thêm:

| Tech | Quote 1 dòng |
|------|--------------|
| **React** | "Phổ biến nhất, cộng đồng lớn, dễ tìm tài liệu." |
| **Vite** | "Build nhanh hơn CRA 10 lần vì dùng ES modules native ở dev." |
| **TypeScript** | "Bắt lỗi compile-time, có autocomplete từ Prisma types." |
| **Tailwind** | "Utility-first, không cần đặt tên class, dễ đồng bộ design system." |
| **shadcn/ui** | "Không phải library, là source code copy vào project, dễ tùy biến." |
| **Zustand** | "1KB, không Provider, không boilerplate như Redux." |
| **React Query** | "Cache server state tự động, không phải tự viết loading/error state." |
| **Axios** | "Có interceptor, type-safe hơn fetch, retry/timeout dễ config." |
| **Express** | "Đơn giản, middleware pattern rõ ràng, em học nhanh nhất." |
| **Prisma** | "Schema-first, auto-generate TypeScript types, migration tool tốt." |
| **PostgreSQL** | "ACID transaction tốt, có JSON column, mạnh cho quan hệ phức tạp." |
| **JWT** | "Stateless, không phải lưu session ở server, scale dễ." |
| **bcrypt** | "Adaptive hashing, chống brute force theo Moore's law." |
| **VNPay** | "Cổng thanh toán phổ biến nhất ở VN, có sandbox miễn phí." |
| **Cloudinary** | "CDN free tier, có transformation API, không phải tự quản lý storage." |
| **Nodemailer** | "Chuẩn de-facto cho gửi email Node.js, hỗ trợ SMTP, OAuth2." |

---

## 🎯 Mục tiêu cuối cùng

**Sau khi học thuộc file này, bạn sẽ:**

1. ✅ Tự tin mở miệng đầu tiên không bị run
2. ✅ Cover được 90% kiến trúc project trong 15 phút
3. ✅ Biết đúng file/line khi cố vấn hỏi "code đó ở đâu?"
4. ✅ Có phản ứng đúng khi bị bí thay vì im lặng
5. ✅ Để lại ấn tượng **đã hiểu code**, không phải copy-paste

> **Câu thần chú:** "Em hiểu code này. Em đã viết với sự hỗ trợ của AI, nhưng em hiểu nó hoạt động ra sao."

---

Chúc bạn bảo vệ thành công! 🍀
