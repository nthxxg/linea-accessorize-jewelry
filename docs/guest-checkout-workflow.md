# Module: Guest Checkout — Đặt hàng không cần tài khoản

> **Tài liệu workflow (bước 2 của "New Module Workflow").**
> Viết trước khi code. Cần user review và approve trước khi implement.
> Liên quan đến tài liệu phân tích: `docs/checkout-auth-flow-analysis.md`

---

## 1. Vấn đề cần giải quyết

Tài liệu phân tích trước (`checkout-auth-flow-analysis.md`) đã xác định **4 root cause** khiến user mất dữ liệu checkout khi phải đăng ký tài khoản. Module này chọn **Option A — Guest Checkout** để giải quyết toàn bộ vấn đề đó bằng cách loại bỏ bước chuyển hướng phức tạp.

**Câu hỏi từ user cần giải đáp trước khi implement:**

1. **"Go to Order Management" button cho guest** — guest chưa có tài khoản, nút này làm gì?
2. **Nếu sau này guest tạo tài khoản** — làm sao hệ thống biết những đơn hàng cũ thuộc về họ?
3. **4 bug đã tìm ra có cần fix trước không?** — Câu trả lời: **KHÔNG**. Option A thay thế hoàn toàn flow bị lỗi đó. (Giải thích ở Mục 3.3)

---

## 2. Workflow vận hành — step by step

### 2.1 Sơ đồ tổng thể flow mới

```
[Guest] Chọn sản phẩm
    │
    ▼
[Trang Checkout] Điền thông tin:
    - Họ tên, SĐT
    - ✅ Email (BẮT BUỘC cho guest — để nhận xác nhận)
    - Địa chỉ giao hàng (tỉnh/huyện/xã)
    - Phương thức thanh toán (COD / VNPay)
    │
    ▼
Bấm [Đặt hàng]
    │
    ├─ Đã đăng nhập → ĐẶT HÀNG LUÔN (không đổi)
    │
    └─ CHƯA đăng nhập → Hiện MODAL MỚI:
            ┌────────────────────────────────────────┐
            │  🛒 Bạn muốn tiếp tục như thế nào?     │
            │                                        │
            │  [Đăng nhập LINEA]                     │
            │  Nhận ưu đãi thành viên               │
            │                                        │
            │  [Đăng ký tài khoản LINEA]             │
            │                                        │
            │  ──────── hoặc ────────                │
            │                                        │
            │  [Tiếp tục đặt hàng không đăng nhập]   │
            │  Xác nhận sẽ gửi về email của bạn      │
            └────────────────────────────────────────┘
                        │
    ┌───────────────────┼───────────────────┐
    │                   │                   │
    ▼                   ▼                   ▼
Đăng nhập          Đăng ký             Guest Checkout
(flow cũ           (flow cũ            (FLOW MỚI)
không đổi)         không đổi)
    │                   │                   │
    └──────────┬─────────┘                  │
               ▼                           ▼
        [Đã authenticated]     [Gọi API đặt hàng KHÔNG cần token]
               │                    - userId = null
               └──────────┬─────────- guestEmail = email user điền
                           │          - recipientName, phone, address
                           ▼          - items, paymentMethod
                    Backend tạo Order
                           │
                    ┌──────┴──────┐
                    │             │
               COD Mode      VNPay Mode
                    │             │
                    │             ▼
                    │      Redirect sang VNPay
                    │      → Sau khi thanh toán
                    │      → Callback về backend
                    │      → Update payment status
                    │
                    ▼
              Trang SUCCESS:
              ✅ "Đặt hàng thành công!"
              Mã đơn hàng: ORD-20260413-001
              📧 "Chúng tôi đã gửi xác nhận về email: user@gmail.com"
              
              Nếu đã login:  [Xem đơn hàng] [Tiếp tục mua sắm]
              Nếu guest:     [Tạo tài khoản để theo dõi] [Tiếp tục mua sắm]
```

### 2.2 Luồng chi tiết — Guest đặt hàng

**Bước 1: User điền form Checkout**
- Frontend: `src/pages/Checkout.tsx`
- Form yêu cầu email **bắt buộc** đối với guest (field email luôn hiển thị)
- Nếu user đã login: email pre-filled từ `user.email`, không chỉnh được (readonly)
- Nếu guest: email field trống, user phải nhập

**Bước 2: Bấm "Đặt hàng" → Modal mới xuất hiện (nếu chưa login)**
- Modal thay thế modal cũ (`src/pages/Checkout.tsx:747-779`)
- Nội dung giải thích lợi ích của việc đăng nhập (như PNJ đã làm)
- Button "Tiếp tục không đăng nhập" → gọi `handleGuestCheckout()`

**Bước 3: `handleGuestCheckout()` validate và gọi API**
- Validate: email không được trống (nếu trống → toast lỗi, không submit)
- Gọi `orderService.createOrder({ ..., guestEmail: customerDetails.email })`
- Axios gửi request **không có Authorization header** (guest không có token)

**Bước 4: Backend nhận request `POST /api/orders`**
- Route dùng `optionalAuth` (đã có sẵn trong `backend/src/middlewares/auth.ts:21-32`)
- `req.user` = undefined (vì không có token)
- `orderController.createOrder()` lấy: `const userId = req.user?.userId ?? null`
- Gọi `orderService.createOrder(null, body)` ← userId là null

**Bước 5: Backend tạo đơn hàng trong database**
- `Order.userId = null` (nullable sau migration)
- `Order.guestEmail = body.guestEmail` (email xác nhận)
- Các bước còn lại (validate stock, apply voucher, tạo order, trừ tồn kho) giữ nguyên
- Voucher: bỏ qua check `usageLimitPerUser` cho guest (xem trade-off Mục 3)
- Không tạo record `VoucherUsage` cho guest

**Bước 6: Backend gửi email xác nhận đến guest**
- Dùng `guestEmail` thay vì `user.email`
- Email template hiện có (`emailTemplates.ts`) giữ nguyên
- Email chứa: mã đơn hàng, chi tiết sản phẩm, địa chỉ giao hàng, tổng tiền
- Không có link "Xem lịch sử đơn hàng" trong email (vì guest chưa có tài khoản)

**Bước 7: Frontend nhận response → hiển thị Success page**
- Hiển thị tên và email: "Xác nhận sẽ được gửi đến guest@email.com"
- Hiển thị mã đơn hàng
- Nút: "Tạo tài khoản để theo dõi đơn hàng" (upsell nhẹ) + "Tiếp tục mua sắm"
- **KHÔNG** hiển thị nút "Xem đơn hàng" vì guest chưa có account

### 2.3 Luồng "Guest tạo tài khoản sau khi đặt hàng"

Đây là câu hỏi quan trọng: *"Làm sao hệ thống track đúng order info cho guest đã đặt hàng?"*

**Giải pháp: Auto-claim guest orders khi đăng ký bằng cùng email**

```
Guest đặt hàng với email: user@gmail.com
    → Order tạo: { userId: null, guestEmail: "user@gmail.com" }

Sau đó, user đăng ký tài khoản mới với email: user@gmail.com
    → Backend signup (authController.ts):
        1. Tạo User mới (userId: "clm123xyz")
        2. ✅ MỚI: Tìm tất cả Order WHERE guestEmail = "user@gmail.com" AND userId IS NULL
        3. UPDATE những order đó: SET userId = "clm123xyz", guestEmail = null
    → Kết quả: Guest order tự động gắn vào tài khoản mới

User vào /tai-khoan/don-hang → thấy đơn hàng đã đặt trước đó ✓
```

**Tại sao dùng email để match?**
- Email là thứ duy nhất guest cung cấp khi đặt hàng
- Giả định hợp lý: người đặt hàng với email X và người đăng ký với email X là cùng 1 người
- Phù hợp với cách Amazon, Shopify làm

### 2.4 Luồng VNPay với guest order

```
Guest chọn VNPay → gọi POST /api/payments/vnpay/create-url
    - Body: { orderId: "order123" }
    - Headers: không có Authorization token

Backend:
    - optionalAuth → req.user = undefined
    - Tìm order: WHERE id = orderId (KHÔNG check userId vì guest)
    - Tạo VNPay URL → trả về frontend

Frontend redirect sang VNPay gateway
User thanh toán → VNPay callback về backend
    - Callback POST /api/payments/vnpay/callback (route public, không cần auth)
    - Tìm Payment bằng transactionId → update trạng thái → không cần userId
    - Gửi email xác nhận thanh toán VNPay thành công → dùng order.guestEmail
```

---

## 3. Lý do chọn approach này — Phân tích trade-off

### 3.1 Tại sao chọn Guest Checkout (Option A) thay vì fix bug (Option C)?

| Tiêu chí | Option C (fix bug) | Option A (Guest Checkout) |
|---------|-------------------|-----------------------|
| Phạm vi thay đổi | Nhỏ-trung bình (3-4 file) | Trung bình (7-8 file + migration) |
| Giải quyết root cause | Chỉ fix triệu chứng | Loại bỏ nguyên nhân gốc |
| UX | Vẫn bắt đăng ký + verify email | Không cần đăng ký, không chặn |
| Cross-device | Vẫn không giải quyết | Giải quyết hoàn toàn |
| Industry standard | Không giống sàn lớn | Giống Shopee/Tiki/Amazon/PNJ |
| Conversion rate | Không đổi hoặc cải thiện ít | Cải thiện đáng kể |
| Code complexity | Thêm conditional branching vào auth files | Tách riêng — clean hơn |

### 3.2 So sánh với PNJ (ảnh user cung cấp)

**PNJ:**
- Button "Tiếp tục Đặt hàng không cần đăng nhập" ✓ (Image 8)
- Success page: "Trong vòng 60 phút nhân viên sẽ liên hệ qua Zalo/SMS" ← dùng số điện thoại
- "Go to Order Management" → yêu cầu đăng nhập (Image 10)

**Linea (phương án đề xuất):**
- Button "Tiếp tục đặt hàng không đăng nhập" ✓ (tương tự PNJ)
- Success page: "Xác nhận gửi về email [x]" ← dùng email (phù hợp hơn vì không có SMS/Zalo)
- "Go to Order Management" → thay bằng "Tạo tài khoản để theo dõi đơn hàng" (guest) hoặc "Xem đơn hàng" (logged in)

**Tại sao email thay vì liên hệ qua phone?**
- Phạm vi capstone: không có SMS API (Twilio, ESMS, v.v.)
- Email đã có sẵn (Gmail SMTP + emailTemplates.ts đã implement)
- Đủ cho hầu hết use case thực tế

### 3.3 Câu trả lời: 4 bug cũ có cần fix không?

**KHÔNG cần fix trước, vì Option A loại bỏ hoàn toàn flow gây ra bug:**

| Bug cũ | Nguyên nhân | Có còn tồn tại sau Option A? |
|--------|------------|-------------------------------|
| C1: Email verify link thiếu redirect | Flow "signup → verify email → login" | ✅ Không còn — guest không đi qua flow này |
| C2: sessionStorage tab-scoped | Lưu form khi redirect sang /dang-ky | ✅ Không còn — không redirect nữa |
| C3: Voucher bị mất | saveFormAndRedirect() không lưu voucher | ✅ Không còn — không redirect nữa |
| C4: Cross-device sessionStorage | sessionStorage chỉ tồn tại trong tab | ✅ Không còn — không cần lưu draft |

**Nhưng:** Với users chọn **"Đăng nhập"** trong modal mới → flow cũ vẫn được dùng → bugs C1-C3 vẫn tồn tại cho path đó. Có thể fix sau nếu cần.

### 3.4 Trade-offs cần chấp nhận

| Trade-off | Mức độ | Giải thích |
|-----------|--------|-----------|
| Guest không bị giới hạn `usageLimitPerUser` của voucher | 🟡 Medium | Guest không tạo VoucherUsage record. Có thể bị abuse nếu voucher "mỗi user 1 lần". Acceptable cho capstone. |
| Guest không thể xem order history ngay | 🟡 Medium | Phải tạo tài khoản mới xem. Giải quyết qua "auto-claim" khi đăng ký bằng same email. |
| Admin cần handle guest order (null userId) | 🟢 Low | Admin UI dùng `recipientName`, `recipientPhone` và `guestEmail` — không dùng userId để display |
| VNPay guest: không check userId ownership | 🟡 Medium | Security risk nhỏ: nếu ai biết orderId có thể tạo VNPay URL cho order của người khác. Nhưng payment vẫn về account/card của người thanh toán. Acceptable. |
| Review/Wishlist: guest không có | 🟢 Low | Logic hiện tại yêu cầu auth → guest không review được. Expected behavior. |

---

## 4. Cross-module impact checklist

### Backend
- [x] **Schema (Prisma):** `Order.userId String?` (nullable); thêm `Order.guestEmail String?`; index cập nhật
- [x] **Auth Middleware:** `optionalAuth` ĐÃ có sẵn (`backend/src/middlewares/auth.ts:21-32`) — không cần tạo
- [x] **Order Route:** `POST /api/orders` đổi `verifyToken` → `optionalAuth`
- [x] **Order Controller:** `createOrder()` extract userId optional
- [x] **Order Service:** Handle `userId = null`; skip VoucherUsage cho guest; gửi email đến `guestEmail`; auto-claim khi signup
- [x] **Payment Route:** `POST /api/payments/vnpay/create-url` đổi `verifyToken` → `optionalAuth`
- [x] **Payment Service:** `createVNPayUrl()` skip userId ownership check khi guest; gửi email xác nhận VNPay đến `guestEmail`
- [x] **Auth Controller:** `signup()` sau khi tạo user mới → tự động gắn guest orders cùng email (auto-claim)
- [x] **Validation Schema:** `createOrderSchema` thêm optional `guestEmail`

### Frontend
- [x] **Checkout.tsx:** Cập nhật modal (thêm nút "Tiếp tục không đăng nhập"); thêm `handleGuestCheckout()`; cập nhật success page (nút khác cho guest vs logged-in); pass `guestEmail` vào API call
- [x] **orderService.ts (FE):** Thêm `guestEmail?: string` vào `CreateOrderPayload` type
- [x] **Checkout i18n:** Thêm keys mới cho guest-specific text

### Không thay đổi
- `signup-form.tsx`, `signin-form.tsx`, `VerifyEmail.tsx` — auth flow giữ nguyên 100%
- `useCartSync.ts` — cart merge logic không đổi
- `AdminOrders.tsx` — admin UI dùng `recipientName`/`recipientPhone`, không phụ thuộc userId
- `emailTemplates.ts` — template order confirmation không đổi

### Migration database (SAFE — không xóa data)
- Alter table `orders`: thêm column `guest_email TEXT` (nullable, default null)
- Alter table `orders`: đổi `user_id TEXT NOT NULL` → `user_id TEXT` (nullable)
- Update index: `@@index([userId])` giữ nguyên (PostgreSQL index NULL values)
- Không drop bất kỳ column hay table nào ✓

---

## 5. Kế hoạch implementation chi tiết

### Bước 1 — Migration database (safe)

**File cần tạo:** `backend/prisma/migrations/[timestamp]_guest_checkout/migration.sql`

Thay đổi schema:
```prisma
model Order {
  id         String  @id @default(cuid())
  orderCode  String  @unique
  userId     String?            // Đổi từ required → optional
  user       User?   @relation(...)  // Đổi từ User → User?
  guestEmail String?            // Mới: email xác nhận cho guest
  // ... các field khác giữ nguyên
}
```

Lệnh chạy: `npx prisma migrate dev --name guest_checkout`

**KHÔNG reset database, KHÔNG xóa data cũ.** Migration chỉ alter columns.

---

### Bước 2 — Backend: Order Route

**File:** `backend/src/routes/orderRoute.ts`

Thay đổi: `verifyToken` → `optionalAuth` cho route `POST /`

```diff
- router.post('/', verifyToken, validate(createOrderSchema), orderController.createOrder);
+ router.post('/', optionalAuth, validate(createOrderSchema), orderController.createOrder);
```

Import: `optionalAuth` đã có sẵn trong `auth.ts`, chỉ cần import thêm.

---

### Bước 3 — Backend: Order Validation Schema

**File:** `backend/src/validations/orderValidation.ts`

Thêm `guestEmail` vào schema:
```ts
body: z.object({
  // ...existing fields...
  guestEmail: z.string().email('Email không hợp lệ').optional(),
}).refine(
  (data) => {
    // guestEmail bắt buộc nếu không có auth (backend không thể check auth tại đây)
    // Frontend sẽ validate, backend chỉ cần accept optional
    return true;
  }
)
```

---

### Bước 4 — Backend: Order Controller

**File:** `backend/src/controllers/orderController.ts`

```ts
export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // userId có thể undefined nếu guest (req.user không tồn tại)
    const userId = (req.user as JwtPayload | undefined)?.userId ?? null;
    const order = await orderService.createOrder(userId, req.body);
    res.status(201).json({ success: true, data: serializeOrder(order) });
  } catch (error) {
    next(error);
  }
};
```

---

### Bước 5 — Backend: Order Service

**File:** `backend/src/services/orderService.ts`

**5a. Signature thay đổi:**
```ts
// Trước: export const createOrder = async (userId: string, input: CreateOrderInput)
// Sau:
export const createOrder = async (userId: string | null, input: CreateOrderInput)
```

**5b. Voucher per-user limit check — bỏ qua cho guest:**
```ts
// Trước:
if (voucher.usageLimitPerUser) {
  const count = await tx.voucherUsage.count({ where: { voucherId, userId } });
  if (count >= voucher.usageLimitPerUser) throw ApiError.badRequest('...');
}

// Sau:
if (voucher.usageLimitPerUser && userId) {  // Chỉ check khi có userId
  const count = await tx.voucherUsage.count({ where: { voucherId, userId } });
  if (count >= voucher.usageLimitPerUser) throw ApiError.badRequest('...');
}
```

**5c. Tạo Order với nullable userId:**
```ts
const order = await tx.order.create({
  data: {
    orderCode,
    userId: userId ?? undefined,     // Prisma: undefined = không set field (null)
    guestEmail: userId ? undefined : input.guestEmail,  // Chỉ lưu khi guest
    // ...các field khác
  },
});
```

**5d. VoucherUsage record — bỏ qua cho guest:**
```ts
// Trước:
if (voucherId) {
  await tx.voucherUsage.create({ data: { voucherId, userId, orderId } });
}

// Sau:
if (voucherId && userId) {  // Chỉ tạo khi user đã đăng nhập
  await tx.voucherUsage.create({ data: { voucherId, userId, orderId } });
}
```

**5e. Gửi email xác nhận — hỗ trợ cả user lẫn guest:**
```ts
// Trước (chỉ user):
const user = await prisma.user.findUnique({ where: { id: userId } });
if (user?.email) { sendOrderConfirmationEmail(user.email, result).catch(...); }

// Sau (user + guest):
const recipientEmail = userId
  ? (await prisma.user.findUnique({ where: { id: userId }, select: { email: true } }))?.email
  : input.guestEmail;
if (recipientEmail) { sendOrderConfirmationEmail(recipientEmail, result).catch(...); }
```

---

### Bước 6 — Backend: Payment Route + Service (VNPay)

**File:** `backend/src/routes/paymentRoute.ts`

```diff
- router.post('/vnpay/create-url', verifyToken, paymentController.createVNPayUrl);
+ router.post('/vnpay/create-url', optionalAuth, paymentController.createVNPayUrl);
```

**File:** `backend/src/services/paymentService.ts`

```ts
// Trước: tìm order với điều kiện userId phải match
const order = await prisma.order.findFirst({
  where: { id: input.orderId, userId },
});

// Sau: nếu guest (userId = null), chỉ tìm theo orderId
const order = await prisma.order.findFirst({
  where: {
    id: input.orderId,
    ...(userId ? { userId } : {}),  // Authenticated: check ownership; Guest: skip
  },
});
```

Gửi email VNPay thành công cho guest:
```ts
const email = fullOrder.user?.email ?? fullOrder.guestEmail;
if (email) { sendVNPayPaymentSuccessEmail(email, fullOrder).catch(...); }
```

---

### Bước 7 — Backend: Auto-claim guest orders khi signup

**File:** `backend/src/controllers/authController.ts` (trong hàm `signup`)

Thêm ngay sau khi tạo user:
```ts
// Auto-claim: gắn các guest order có cùng email vào user mới
const guestOrders = await prisma.order.findMany({
  where: { guestEmail: email, userId: null },
  select: { id: true },
});
if (guestOrders.length > 0) {
  await prisma.order.updateMany({
    where: { id: { in: guestOrders.map(o => o.id) } },
    data: { userId: user.id, guestEmail: null },
  });
}
```

**Lưu ý bảo mật:** Chỉ claim orders có `userId IS NULL` (chưa bị claim bởi ai) và `guestEmail = email đăng ký`. Không thể claim orders của người khác.

---

### Bước 8 — Frontend: Order Service type

**File:** `src/services/orderService.ts`

```ts
interface CreateOrderPayload {
  // ...existing fields...
  guestEmail?: string;  // Thêm mới: chỉ gửi khi guest
}
```

---

### Bước 9 — Frontend: Checkout.tsx — Modal mới + Guest flow

**File:** `src/pages/Checkout.tsx`

**9a. Thêm state `isGuestCheckout`:**
```ts
const [isGuestCheckout, setIsGuestCheckout] = useState(false);
```

**9b. Thêm `handleGuestCheckout()` function:**
```ts
const handleGuestCheckout = async () => {
  // Validate email bắt buộc cho guest
  if (!customerDetails.email) {
    toast.error('Vui lòng nhập email để nhận xác nhận đơn hàng');
    setShowAuthDialog(false);
    return;
  }
  setIsGuestCheckout(true);
  setShowAuthDialog(false);
  // Gọi createOrderCall() với guestEmail
  await createOrderCall(true);
};
```

**9c. Tách `createOrderCall(guestMode: boolean)` từ `handleCompleteOrder`:**
```ts
const createOrderCall = async (guestMode = false) => {
  if (checkoutItems.length === 0) { toast.error(t('checkout.emptyCart')); return; }
  setIsProcessing(true);
  setOrderError("");
  try {
    const recipientName = `${customerDetails.firstName} ${customerDetails.lastName}`.trim();
    const order = await orderService.createOrder({
      items: [...],
      recipientName,
      recipientPhone: customerDetails.phone,
      // ...các field khác
      guestEmail: guestMode ? customerDetails.email : undefined,
    });
    // Xóa cart, sessionStorage, v.v.
    setOrderCode(order.orderCode);
    setGuestOrderEmail(guestMode ? customerDetails.email : null);  // State mới
    setPaymentComplete(true);
  } catch (err) { setOrderError(...); }
  finally { setIsProcessing(false); }
};

const handleCompleteOrder = async () => {
  if (!isAuthenticated) {
    setShowAuthDialog(true);
    return;
  }
  await createOrderCall(false);
};
```

**9d. Cập nhật success page — nút khác nhau cho guest vs user:**
```tsx
{paymentComplete && (
  <div className="...">
    {/* Heading + order code giữ nguyên */}
    <p>Mã đơn hàng: {orderCode}</p>

    {/* Nếu guest: hiện email nhận xác nhận */}
    {guestOrderEmail && (
      <p className="text-sm text-muted-foreground">
        Xác nhận đơn hàng sẽ được gửi đến: <strong>{guestOrderEmail}</strong>
      </p>
    )}

    <div className="flex flex-col sm:flex-row gap-3">
      {isAuthenticated ? (
        // User đã đăng nhập → Xem đơn hàng
        <Button variant="outline" onClick={() => navigate('/tai-khoan/don-hang')}>
          Xem đơn hàng của tôi
        </Button>
      ) : (
        // Guest → Upsell tạo tài khoản
        <Button variant="outline" onClick={() => navigate('/dang-ky')}>
          Tạo tài khoản để theo dõi đơn hàng
        </Button>
      )}
      <Button onClick={() => navigate('/')}>
        Tiếp tục mua sắm
      </Button>
    </div>
  </div>
)}
```

**9e. Cập nhật Modal auth (thêm nút thứ 3):**
```tsx
<Dialog open={showAuthDialog} onOpenChange={setShowAuthDialog}>
  <DialogContent className="sm:max-w-md rounded-2xl">
    <DialogHeader>
      <DialogTitle>Bạn muốn tiếp tục như thế nào?</DialogTitle>
    </DialogHeader>
    <p className="text-sm text-muted-foreground text-center">
      Đăng nhập để nhận ưu đãi thành viên và theo dõi đơn hàng dễ hơn.
    </p>
    <div className="space-y-3 pt-2">
      <Button onClick={() => saveFormAndRedirect('/dang-nhap')} className="w-full h-12 rounded-xl">
        <LogIn className="mr-2 h-4 w-4" />
        Đăng nhập LINEA
      </Button>
      <Button variant="outline" onClick={() => saveFormAndRedirect('/dang-ky')} className="w-full h-12 rounded-xl">
        <UserPlus className="mr-2 h-4 w-4" />
        Đăng ký tài khoản LINEA
      </Button>
      
      {/* THÊM MỚI */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">hoặc</span>
        </div>
      </div>
      <Button
        variant="ghost"
        onClick={handleGuestCheckout}
        className="w-full h-12 rounded-xl text-muted-foreground hover:text-foreground"
      >
        Tiếp tục đặt hàng không cần đăng nhập
        <br />
        <span className="text-xs font-normal">Xác nhận sẽ gửi về email của bạn</span>
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

---

## 6. Kịch bản test thủ công — để trình bày cho giáo viên

### Test case 1 — Guest checkout COD (happy path) 🟢

**Điều kiện:** Chưa đăng nhập vào bất kỳ tài khoản nào.

| Bước | Hành động | Kết quả kỳ vọng |
|------|-----------|----------------|
| 1 | Vào trang sản phẩm → bấm "Mua ngay" | Chuyển sang trang /thanh-toan |
| 2 | Điền: Họ tên, SĐT, **Email hợp lệ**, địa chỉ, COD | Form điền được bình thường |
| 3 | Bấm "Đặt hàng" | Modal hiện với 3 nút |
| 4 | Bấm "Tiếp tục đặt hàng không cần đăng nhập" | Modal đóng, hiển thị loading |
| 5 | Chờ ~1-2 giây | Màn hình "Đặt hàng thành công" + mã đơn hàng |
| 6 | Kiểm tra email vừa điền | Nhận email xác nhận đơn hàng |
| 7 | Vào admin → AdminOrders | Thấy đơn hàng mới, cột Customer: tên + "Guest" hoặc email |

### Test case 2 — Guest checkout VNPay 🟢

| Bước | Hành động | Kết quả kỳ vọng |
|------|-----------|----------------|
| 1-4 | Như TC1 nhưng chọn VNPay | Modal → Bấm "Tiếp tục không đăng nhập" |
| 5 | | Redirect sang trang VNPay sandbox |
| 6 | Nhập thông tin test VNPay | Thanh toán thành công |
| 7 | | Redirect về trang success với mã đơn hàng |
| 8 | Kiểm tra email | Nhận email xác nhận thanh toán VNPay |

### Test case 3 — Guest không nhập email 🔴

| Bước | Hành động | Kết quả kỳ vọng |
|------|-----------|----------------|
| 1-2 | Điền form **bỏ trống email** | - |
| 3 | Bấm "Đặt hàng" | Modal hiện |
| 4 | Bấm "Tiếp tục không đăng nhập" | **Toast lỗi: "Vui lòng nhập email để nhận xác nhận"** |
| | | Modal đóng, focus về field email |

### Test case 4 — Guest đặt hàng rồi tạo tài khoản với cùng email 🟢

| Bước | Hành động | Kết quả kỳ vọng |
|------|-----------|----------------|
| 1-7 | Hoàn thành TC1, email = `test@gmail.com` | Đơn hàng tạo với guestEmail = test@gmail.com |
| 2 | Vào /dang-ky → Đăng ký với **email test@gmail.com** | Đăng ký thành công |
| 3 | Verify email → Đăng nhập | Đăng nhập thành công |
| 4 | Vào /tai-khoan/don-hang | **Thấy đơn hàng đã đặt khi còn là guest** ✓ |

### Test case 5 — User đã đăng nhập checkout (regression test, không được bị ảnh hưởng) 🟢

| Bước | Hành động | Kết quả kỳ vọng |
|------|-----------|----------------|
| 1 | Đăng nhập tài khoản user | Đã login |
| 2 | Thêm sản phẩm vào giỏ → /thanh-toan | Form pre-fill email, họ tên từ tài khoản |
| 3 | Bấm "Đặt hàng" | **Không hiện modal** (vì đã login) → Đặt hàng luôn |
| 4 | | Success page với nút "Xem đơn hàng" |
| 5 | Bấm "Xem đơn hàng" | Vào /tai-khoan/don-hang, thấy đơn vừa đặt |

### Test case 6 — Guest áp voucher rồi đặt hàng 🟢

| Bước | Hành động | Kết quả kỳ vọng |
|------|-----------|----------------|
| 1-2 | Điền form, áp mã voucher `SALE10` | Giảm giá 10% hiển thị |
| 3 | Bấm "Đặt hàng" → Modal → "Tiếp tục không đăng nhập" | Đặt hàng với giá đã giảm |
| 4 | Kiểm tra DB | `VoucherUsage` không có record cho đơn này (expected for guest) |
| 5 | Đặt lần 2 với cùng voucher (từ guest khác) | **Được phép** (per-user limit không áp dụng với guest) |

**Lưu ý giảng viên:** Trade-off đã biết — guest không bị giới hạn `usageLimitPerUser`. Đây là compromise được chấp nhận trong scope capstone.

### Test case 7 — Admin xem guest order 🟢

| Bước | Hành động | Kết quả kỳ vọng |
|------|-----------|----------------|
| 1 | Login admin → AdminOrders | Thấy danh sách orders |
| 2 | Tìm guest order vừa tạo | Hiển thị: `recipientName`, `recipientPhone`, `status` = PENDING |
| 3 | Click vào order để xem detail | Hiển thị: địa chỉ, sản phẩm, payment method |
| 4 | Thay đổi status sang CONFIRMED | Thành công — admin có full quyền |

---

## 7. Câu hỏi quyết định cuối cùng trước khi implement

Sau khi đọc workflow này, cần xác nhận:

1. ✅ **Đồng ý với modal mới?** (3 nút: Đăng nhập / Đăng ký / Tiếp tục không đăng nhập)
2. ✅ **Email là bắt buộc cho guest?** Không có email → không đặt được?
3. ✅ **Auto-claim guest orders khi đăng ký cùng email?** Logic gắn tự động?
4. ✅ **Success page guest:** chỉ hiện nút "Tạo tài khoản" + "Tiếp tục mua sắm" (không có nút "Xem đơn hàng")?
5. ✅ **Trade-off voucher per-user limit không áp dụng cho guest** — chấp nhận?

Nếu đồng ý, tiến hành implement theo đúng thứ tự Bước 1 → 9 ở Mục 5.

---

## 8. Files sẽ được thay đổi

| File | Thay đổi |
|------|---------|
| `backend/prisma/schema.prisma` | `Order.userId String?`, thêm `Order.guestEmail String?` |
| `backend/prisma/migrations/[ts]_guest_checkout/` | Migration SQL tự generate |
| `backend/src/routes/orderRoute.ts` | `verifyToken` → `optionalAuth` |
| `backend/src/routes/paymentRoute.ts` | `verifyToken` → `optionalAuth` cho VNPay create-url |
| `backend/src/validations/orderValidation.ts` | Thêm `guestEmail` optional |
| `backend/src/controllers/orderController.ts` | Extract userId optional |
| `backend/src/controllers/authController.ts` | Thêm auto-claim logic sau signup |
| `backend/src/services/orderService.ts` | Handle `userId = null`, skip VoucherUsage, send guest email |
| `backend/src/services/paymentService.ts` | Skip userId check cho guest VNPay |
| `src/services/orderService.ts` | Thêm `guestEmail` vào type |
| `src/pages/Checkout.tsx` | Modal mới + handleGuestCheckout + success page khác biệt |

**Không thay đổi:**
- `src/components/auth/signup-form.tsx`
- `src/components/auth/signin-form.tsx`
- `src/pages/VerifyEmail.tsx`
- `backend/src/utils/emailTemplates.ts`
- `src/pages/admin/AdminOrders.tsx` (hiển thị theo recipientName, không phụ thuộc userId)

---

## 9. Database — Trường Nào Xác Định Guest Đã Đặt Hàng?

> Đây là phần bổ sung để trả lời câu hỏi giảng viên về database.

### 9.1 Sự khác biệt trong bảng `orders` giữa user và guest

Sau khi triển khai Guest Checkout, bảng `orders` lưu cả 2 loại đơn trong cùng 1 bảng:

```
Bảng: orders

┌──────────────────────┬──────────────┬─────────────────┬───────────────┬─────────┐
│ orderCode            │ userId       │ guestEmail      │ recipientName │ status  │
├──────────────────────┼──────────────┼─────────────────┼───────────────┼─────────┤
│ ORD-20260414-001     │ cm5user001   │ null            │ Nguyễn Văn A  │ PENDING │ ← đã đăng nhập
│ ORD-20260414-002     │ null         │ guest@gmail.com │ Trần Thị B    │ PENDING │ ← khách vãng lai
│ ORD-20260414-003     │ cm5user002   │ null            │ Lê Văn C      │ SHIPPED │
└──────────────────────┴──────────────┴─────────────────┴───────────────┴─────────┘

Quy tắc đọc:
  userId ≠ null  AND  guestEmail = null   →  Khách đã có tài khoản (authenticated)
  userId = null  AND  guestEmail ≠ null   →  Khách vãng lai (guest checkout)
```

### 9.2 Các trường chính xác định "khách đã đặt hàng"

| Trường | Bảng | Ý nghĩa | Ví dụ |
|--------|------|---------|-------|
| `status` | `orders` | `PENDING` = vừa đặt, chưa xử lý | `'PENDING'` |
| `userId` | `orders` | ID tài khoản (null nếu guest) | `'cm5user001'` hoặc `null` |
| `guestEmail` | `orders` | Email khách vãng lai (null nếu đã login) | `'abc@gmail.com'` hoặc `null` |
| `orderCode` | `orders` | Mã đơn hàng hiển thị | `'ORD-20260414-001'` |
| `createdAt` | `orders` | Thời điểm đặt hàng | `'2026-04-14T10:30:00Z'` |
| `toStatus` | `order_status_history` | `'PENDING'` = bản ghi đầu tiên khi đơn mới tạo | `'PENDING'` |
| `type` | `inventory_transactions` | `'ORDER_DEDUCT'` = tồn kho đã bị trừ do đơn này | `'ORDER_DEDUCT'` |
| `status` | `payments` | `'PENDING'` = chưa thanh toán (COD) hoặc `'PAID'` (VNPay thành công) | `'PENDING'` |

### 9.3 Tại sao cùng 1 bảng `orders` lưu được cả 2 loại?

Thiết kế dùng kỹ thuật **nullable foreign key**:
- `orders.userId String?` — dấu `?` (question mark) trong Prisma = cho phép `NULL`
- Thêm trường `orders.guestEmail String?` — lưu email khi không có tài khoản
- **Ràng buộc ngầm:** Chỉ một trong hai có giá trị tại một thời điểm — code backend đảm bảo điều này:
  ```typescript
  userId: userId ?? undefined,             // null nếu guest
  guestEmail: userId ? undefined : input.guestEmail,  // chỉ set khi userId null
  ```

### 9.4 Auto-claim — Khi guest tạo tài khoản sau đó

Khi guest đăng ký tài khoản với **cùng email đã dùng để đặt hàng**, backend tự động gắn các đơn cũ vào tài khoản mới:

```typescript
// backend/src/controllers/authController.ts — trong hàm signup()
await prisma.order.updateMany({
  where: { guestEmail: email, userId: null },  // tìm đơn guest chưa được claim
  data: { userId: user.id, guestEmail: null }, // gắn vào user mới, xoá guestEmail
});
```

**Kết quả trong database:** Sau khi claim, đơn hàng cũ của guest được chuyển sang dạng đơn của user đăng nhập — `userId` có giá trị, `guestEmail` = null.

### 9.5 Query SQL để kiểm tra trong database

```sql
-- Xem tất cả đơn hàng của 1 khách đăng nhập
SELECT orderCode, status, totalAmount, createdAt, guestEmail
FROM orders
WHERE userId = 'cm5customer001'
ORDER BY createdAt DESC;

-- Xem tất cả đơn hàng của 1 guest (chưa có tài khoản)
SELECT orderCode, status, totalAmount, createdAt
FROM orders
WHERE guestEmail = 'abc@gmail.com'
ORDER BY createdAt DESC;

-- Đếm tổng đơn hàng theo loại khách
SELECT
  COUNT(CASE WHEN userId IS NOT NULL THEN 1 END) AS "Đơn của user đăng nhập",
  COUNT(CASE WHEN guestEmail IS NOT NULL THEN 1 END) AS "Đơn của guest"
FROM orders;

-- Xem lịch sử trạng thái của 1 đơn hàng (để biết đặt lúc nào, xác nhận lúc nào)
SELECT fromStatus, toStatus, changedBy, createdAt
FROM order_status_history
WHERE orderId = (SELECT id FROM orders WHERE orderCode = 'ORD-20260414-001')
ORDER BY createdAt ASC;

-- Tìm tất cả hàng trong kho đã bị trừ do đặt hàng
SELECT it.type, it.quantity, it.reason, o.orderCode
FROM inventory_transactions it
JOIN orders o ON it.orderId = o.id
WHERE it.type = 'ORDER_DEDUCT'
ORDER BY it.createdAt DESC;
```
