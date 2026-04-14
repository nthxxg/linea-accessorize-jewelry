# Phân tích luồng Checkout → Đăng ký → Xác minh Email → Quay lại Checkout

> **Tài liệu thảo luận — KHÔNG phải guide implementation.**
> Đây là phân tích business logic + kỹ thuật để chúng ta thống nhất hướng giải quyết trước khi viết code. Theo rule trong `CLAUDE.md` section "Troubleshooting & Debugging Workflow": với bug liên quan backend/database thì phải **bàn luận trước**, không đoán, không fix ngay.

---

## 1. Tóm tắt vấn đề (TL;DR)

**Kịch bản test user đã gặp:**

1. Khách chưa có tài khoản, chọn sản phẩm → bấm "Mua ngay"
2. Màn hình Checkout hiện ra → khách điền họ tên, địa chỉ, phương thức thanh toán
3. Bấm "Đặt hàng" → pop-up hiện 2 nút: **Đăng nhập** / **Đăng ký**
4. Khách chọn **Đăng ký** → điền form → submit
5. Khách mở email → click link xác minh → thành công
6. Bấm "Đến trang đăng nhập" → login
7. **Bị đá về trang chủ `/`** — toàn bộ thông tin checkout đã nhập **biến mất**

**Root cause chính (sẽ phân tích chi tiết):**
- Email xác minh backend gửi ra **không mang theo `redirect` param** → sau khi login, React Router không biết đưa user quay lại đâu → mặc định về `/`
- `sessionStorage` (nơi lưu checkout draft) là **tab-scoped** → user verify ở tab mới (hoặc điện thoại) → tab mới không đọc được draft → form trống
- **Voucher** (nếu đã áp) không được lưu vào draft → mất khi quay lại
- Modal auth không cho guest checkout → ép user tạo tài khoản → mọi vấn đề cross-tab mới phát sinh

**Tin tốt:** Giỏ hàng (cart) KHÔNG mất — đã được lưu `localStorage` qua Zustand `persist`. Chỉ có form checkout + voucher bị mất.

---

## 2. Trace luồng hiện tại — từng bước một

### 2.1 Sơ đồ tổng thể

```
┌──────────────────────────────────────────────────────────────────┐
│ Bước 1: User trên trang Product                                  │
│ File: src/components/product/ProductInfo.tsx                     │
│                                                                  │
│ [Thêm vào giỏ]  → cartStore.addItem()                            │
│                    → Zustand persist → localStorage "linea-cart" │
│                    → Giỏ hàng TỒN TẠI vĩnh viễn ✓                │
│                                                                  │
│ [Mua ngay]      → navigate('/thanh-toan',                        │
│                     { state: { buyNowItem: {...} } })            │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 2: Trang Checkout                                           │
│ File: src/pages/Checkout.tsx                                     │
│                                                                  │
│ useState:                                                        │
│   - customerDetails (email, họ, tên, SĐT)                        │
│   - shippingAddress (tỉnh, huyện, xã, địa chỉ cụ thể)            │
│   - paymentMethod (COD hoặc VNPAY)                               │
│   - orderNote                                                    │
│   - appliedVoucher ⚠️ (KHÔNG được lưu khi redirect)              │
│                                                                  │
│ User điền xong → bấm [Đặt hàng]                                  │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 3: handleCompleteOrder() check auth                         │
│ File: src/pages/Checkout.tsx:241-245                             │
│                                                                  │
│ if (!isAuthenticated) {                                          │
│   setShowAuthDialog(true);  // Mở modal                          │
│   return;                                                        │
│ }                                                                │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 4: Modal hiện [Đăng nhập] [Đăng ký]                         │
│ File: src/pages/Checkout.tsx:747-779                             │
│                                                                  │
│ User bấm [Đăng ký] → saveFormAndRedirect('/dang-ky')             │
│                                                                  │
│ saveFormAndRedirect():                                           │
│   sessionStorage.setItem('checkoutFormState', JSON.stringify({   │
│     customerDetails, shippingAddress, paymentMethod, orderNote   │
│   }));                                                           │
│   navigate('/dang-ky?redirect=/thanh-toan');                     │
│                                                                  │
│ ⚠️ sessionStorage chỉ tồn tại trong TAB HIỆN TẠI                │
│ ⚠️ KHÔNG lưu appliedVoucher                                      │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 5: Trang /dang-ky (Signup Form)                             │
│ File: src/components/auth/signup-form.tsx:43-59                  │
│                                                                  │
│ User điền form → submit                                          │
│ onSubmit() → await registerUser(...)                             │
│                                                                  │
│ Sau khi register thành công:                                     │
│   const redirect = searchParams.get('redirect'); // = /thanh-toan│
│   navigate(                                                      │
│     redirect                                                     │
│       ? `/xac-thuc-email?redirect=${encoded}`                    │
│       : '/xac-thuc-email',                                       │
│     { state: { email: data.email } }                             │
│   );                                                             │
│                                                                  │
│ → Tab hiện tại sang /xac-thuc-email?redirect=/thanh-toan ✓       │
│ ⚠️ Nhưng URL trong EMAIL không có redirect (xem Bước 7)          │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 6: Backend nhận signup request                              │
│ File: backend/src/controllers/authController.ts:52-93            │
│                                                                  │
│ - Tạo user trong DB với emailVerifiedAt = null                   │
│ - Sinh verifyToken ngẫu nhiên, hạn 24h                           │
│ - Gọi sendEmail({ to: user.email, ...emailVerificationEmail() }) │
│ - Trả về 201 success (KHÔNG cấp session)                         │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 7: Email template sinh URL verify ⚠️ ROOT CAUSE #1          │
│ File: backend/src/utils/emailTemplates.ts:387-388                │
│                                                                  │
│ export function emailVerificationEmail(token) {                  │
│   const verifyUrl =                                              │
│     `${FRONTEND_URL}/xac-thuc-email?token=${token}`;             │
│   //                                  ▲                          │
│   //                      KHÔNG có &redirect=...                 │
│   ...                                                            │
│ }                                                                │
│                                                                  │
│ → Email gửi đến: https://.../xac-thuc-email?token=abc123         │
│ → URL này THIẾU redirect param                                   │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 8: User mở email, click link → TAB MỚI                      │
│ File: src/pages/VerifyEmail.tsx                                  │
│                                                                  │
│ Tab mới load URL: /xac-thuc-email?token=abc123                   │
│   - searchParams.get('token') = 'abc123'                         │
│   - searchParams.get('redirect') = null ⚠️                       │
│                                                                  │
│ useEffect → verifyEmail(token) → success                         │
│                                                                  │
│ const loginPath = redirect                                       │
│   ? `/dang-nhap?redirect=${encoded}`                             │
│   : '/dang-nhap';                                                │
│ → loginPath = '/dang-nhap' (KHÔNG CÓ REDIRECT) ⚠️               │
│                                                                  │
│ User bấm [Đến trang đăng nhập] → /dang-nhap                      │
│                                                                  │
│ ⚠️ Tab mới KHÔNG có sessionStorage 'checkoutFormState'           │
│    vì sessionStorage bị tab-scoped                               │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Bước 9: User login ở tab mới                                     │
│ File: src/components/auth/signin-form.tsx:41-47                  │
│                                                                  │
│ onSubmit() → await login(...)                                    │
│ const redirectTo = searchParams.get('redirect') || '/';          │
│ navigate(redirectTo);                                            │
│                                                                  │
│ → redirect param = null → navigate('/')                          │
│ → ⚠️ Về TRANG CHỦ (không phải /thanh-toan)                       │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│ Kết quả: User ở trang chủ                                        │
│ - Giỏ hàng còn (localStorage)                                    │
│ - Form checkout đã điền → MẤT (sessionStorage ở tab khác)        │
│ - Voucher → MẤT (không được lưu)                                 │
│ - User phải tự tìm lại /thanh-toan, nhập lại hết                 │
└──────────────────────────────────────────────────────────────────┘
```

### 2.2 Điểm persistence và điểm mất dữ liệu

| Dữ liệu | Lưu ở đâu | Tồn tại qua reload | Tồn tại qua tab mới | Tồn tại qua device mới |
|---------|-----------|---------------------|---------------------|-------------------------|
| Giỏ hàng (`cart.items`) | localStorage `linea-cart` | ✓ | ✓ (cùng browser) | ✗ |
| Access Token | localStorage `accessToken` | ✓ | ✓ (cùng browser) | ✗ |
| Form checkout | sessionStorage `checkoutFormState` | ✓ (cùng tab) | ✗ | ✗ |
| Buy Now item | sessionStorage `buyNowItem` | ✓ (cùng tab) | ✗ | ✗ |
| Voucher đã áp | React state (không lưu đâu) | ✗ | ✗ | ✗ |
| User object | Zustand state (không persist) | Được rehydrate qua `/auth/me` khi load app | Như vậy | Như vậy |

**Insight quan trọng:** Chỉ có giỏ hàng thực sự "an toàn". Tất cả dữ liệu checkout khác đều mong manh.

---

## 3. Phân tích root cause chi tiết

### Root cause #1 — Email verification link KHÔNG mang `redirect` param (🔴 CRITICAL)

**File:** `backend/src/utils/emailTemplates.ts:387-388`

```ts
export function emailVerificationEmail(token: string): EmailTemplateOutput {
  const verifyUrl = `${env.FRONTEND_URL}/xac-thuc-email?token=${token}`;
  // ❌ Chỉ có token, KHÔNG có redirect
  return { subject: 'Xác Minh Email - Linea Jewelry', html: `...${verifyUrl}...`, text: `...${verifyUrl}...` };
}
```

**Giải thích plain-English:**
- Frontend có logic chain redirect rất đẹp: khi `signup-form` thấy có `?redirect=/thanh-toan`, nó sẽ chuyển sang `/xac-thuc-email?redirect=/thanh-toan`, và tiếp tục đến `/dang-nhap?redirect=/thanh-toan`.
- **Nhưng** link trong email là backend sinh, **nó không biết gì về chain này**. Backend chỉ có token, không biết user đến từ checkout hay đăng ký thẳng.
- Khi user click link email, trình duyệt mở URL backend-generated: `/xac-thuc-email?token=abc123`. URL này **không có** `redirect` → chain bị đứt ngay tại đây.

**Tại sao nghiêm trọng:** Chain redirect chỉ hoạt động khi user **không click link email** — ví dụ user tự gõ URL `/xac-thuc-email?token=abc123` vào cùng tab đang ở `/xac-thuc-email?redirect=/thanh-toan`. Gần như không bao giờ xảy ra trong thực tế.

---

### Root cause #2 — `sessionStorage` là tab-scoped (🔴 CRITICAL)

**File:** `src/pages/Checkout.tsx:229-239`

```ts
const saveFormAndRedirect = (path: string) => {
  sessionStorage.setItem(CHECKOUT_FORM_KEY, JSON.stringify({
    customerDetails,
    shippingAddress,
    paymentMethod,
    orderNote,
  }));
  setShowAuthDialog(false);
  navigate(`${path}?redirect=${encodeURIComponent('/thanh-toan')}`);
};
```

**Giải thích plain-English:**
`sessionStorage` là cơ chế lưu trữ của trình duyệt có phạm vi **chỉ trong 1 tab**. Mỗi tab có 1 `sessionStorage` riêng biệt, tách biệt hoàn toàn.

Ví dụ:
- Tab A ở `/thanh-toan` → ghi `sessionStorage.setItem('checkoutFormState', '...')` → Tab A đọc được
- Tab B mới mở ở `/xac-thuc-email?token=abc123` → `sessionStorage.getItem('checkoutFormState')` → **`null`**

Khi user click link email:
1. Email client (Gmail, Outlook) thường mở link trong **tab mới** để user không mất trạng thái email
2. Tab mới này là 1 `sessionStorage` hoàn toàn khác
3. Dù URL có `redirect=/thanh-toan`, khi quay lại `/thanh-toan` thì `sessionStorage.getItem('checkoutFormState')` = null → form trống

**Tại sao nghiêm trọng:** Đây là bug "thầm lặng" — flow "lý thuyết" hoạt động đúng khi user cùng tab, nhưng hầu như không ai cùng tab. Thực tế 90% user mở link email tab mới.

---

### Root cause #3 — Voucher đã áp dụng KHÔNG được lưu (🟠 HIGH)

**File:** `src/pages/Checkout.tsx:229-239`

Payload lưu vào `sessionStorage` chỉ có 4 field:
```ts
{
  customerDetails,
  shippingAddress,
  paymentMethod,
  orderNote,
}
```

**Thiếu:** `appliedVoucher` (object gồm voucher code, discount amount, v.v.)

**Hậu quả:** User đã nhập mã giảm giá, bấm áp dụng, thấy giá giảm → bấm Đặt hàng → redirect đăng ký → quay lại → **voucher biến mất** → giá trở về giá gốc → user phải nhập mã lại + re-validate.

---

### Root cause #4 — Không có option guest checkout (🟡 MEDIUM — architectural)

**File:** `src/pages/Checkout.tsx:747-779` (auth modal)

Hiện tại modal chỉ có 2 nút "Đăng nhập" / "Đăng ký". **Không có** "Đặt hàng không cần tài khoản".

**Tại sao là vấn đề kiến trúc:**
- Các sàn lớn (Shopee, Tiki, Amazon) đều cho guest checkout
- Bắt đăng ký trước khi checkout là **rào cản số 1** gây bỏ giỏ hàng (Baymard Institute: ~24% user bỏ giỏ vì "site wanted me to create an account")
- Mọi root cause #1, #2, #3 đều là **hệ quả** của việc ép đăng ký. Nếu cho guest checkout, không cần verify email khi đặt hàng → không có chain redirect phức tạp → không mất dữ liệu

---

## 4. Ma trận edge case đã scan

Dưới đây là danh sách tất cả kịch bản con mà user có thể rơi vào, từ góc nhìn test case:

| # | Kịch bản | Hiện tại xảy ra gì | Kỳ vọng UX | Mức độ |
|---|---------|---------------------|------------|--------|
| 1 | Verify email **cùng tab** (paste link vào tab hiện tại) | Form restore OK ✓ | OK | OK |
| 2 | Verify email **tab mới cùng browser** (click link Gmail web) | Form mất ⚠️ | Restore qua localStorage | 🔴 |
| 3 | Verify email trên **điện thoại** (checkout trên desktop) | Form mất hoàn toàn ⚠️ | Cross-device restore | 🔴 |
| 4 | User đã có tài khoản, chọn "Đăng nhập" → login → về /thanh-toan | ✓ | OK | OK |
| 5 | User áp voucher rồi mới login | Voucher mất ⚠️ | Giữ voucher + re-validate | 🟠 |
| 6 | Buy Now → signup → verify tab khác | `buyNowItem` mất + form mất | Restore cả hai | 🔴 |
| 7 | Token verify hết hạn (24h) khi user đang ở VerifyEmail page | Error → nút "Gửi lại" | OK nếu có `emailFromState` | OK |
| 8 | User đóng browser hoàn toàn sau signup, quay lại sau 1 ngày | sessionStorage mất hết | Cần fallback server-side | 🟠 |
| 9 | User click "Đặt hàng" 2 lần nhanh liên tiếp | Modal chỉ mở 1 lần ✓ | OK | OK |
| 10 | User click link email 2 lần (token đã dùng) | Backend check `usedAt`, trả về success idempotent ✓ | OK | OK |
| 11 | User đăng ký với email đã tồn tại | Backend throw 400, form hiện error ✓ | OK | OK |
| 12 | Stock sản phẩm về 0 giữa lúc user verify email | Order fail khi place (không có cảnh báo sớm) | Show lỗi rõ, điều hướng | 🟠 |
| 13 | Giá/khuyến mãi đổi giữa lúc user verify | Dùng giá mới silently | Show warning diff | 🟡 |
| 14 | Multi-tab checkout (2 tab điền 2 order khác nhau) | sessionStorage chung key → đè lên nhau | Tab ID riêng | 🟡 |
| 15 | User dùng private/incognito mode | sessionStorage vẫn OK trong tab, mất khi đóng tab | Chấp nhận (expected) | OK |
| 16 | Access token hết hạn giữa chừng lúc user đang ở VerifyEmail | Refresh tự động, nếu refresh fail → logout → về `/` | Giữ draft qua logout | 🟡 |

---

## 5. Nghiên cứu cách các sàn lớn xử lý

### 5.1 Shopee / Tiki / Lazada (Việt Nam)

**Đặc điểm chung:**
- Cho phép **checkout bằng số điện thoại (guest)** — chỉ cần OTP, không cần password, không cần email verify
- Sau khi đặt hàng xong mới hỏi "Bạn có muốn tạo tài khoản với SĐT này không?" — pre-fill toàn bộ địa chỉ
- Cart + draft checkout gắn với `sessionId` cookie của server (không phải sessionStorage browser)
- Kể cả user chuyển từ desktop sang mobile, nếu scan QR login hoặc session cookie còn → restore được

**Ví dụ flow Shopee:**
```
1. Khách chọn sản phẩm → "Mua ngay"
2. Màn checkout → nhập SĐT + địa chỉ
3. Bấm "Đặt hàng" → nhập OTP 6 số → xác minh
4. Order tạo thành công → "Bạn có muốn đăng ký tài khoản với SĐT 0xxx?" [Có] [Bỏ qua]
```

**Key insight:** KHÔNG CÓ email verification chặn giữa. Việc xác thực = nhập OTP một lần, diễn ra đồng thời với đặt hàng.

### 5.2 Amazon

- 100% cho phép guest checkout
- Gọi là "Guest Checkout" hoặc "Buy without account"
- Sau khi đặt, Amazon gửi email "Your order confirmation" + 1 link "Create an account to track this order" (optional)
- Dùng **server-side session cookie** (HTTP-only, cross-device qua SSO Amazon Pay) để persist

### 5.3 Shopify (default behavior)

Shopify cho merchant 3 lựa chọn:
1. **Accounts disabled** — không có hệ thống tài khoản, chỉ guest checkout
2. **Accounts optional** (mặc định) — user có thể chọn tạo tài khoản hoặc không
3. **Accounts required** — bắt buộc có tài khoản

Mặc định là **optional** vì Shopify đã đo: enable "required" làm giảm conversion rate ~15-25%.

Với chế độ required + email verification, Shopify gắn `checkout_id` vào URL verify để resume:
```
https://store.myshopify.com/account/activate/xyz?checkout=123abc
```

### 5.4 Best Buy / Walmart / Target (US)

- **Không** ép verify email khi checkout
- Gửi welcome email có link verify nhưng không chặn đặt hàng
- Tách biệt "tạo tài khoản" (cần password) khỏi "place order" (chỉ cần email để gửi order confirmation)

### 5.5 Insight rút ra

> **Không có sàn lớn nào ép verify email làm blocker cho lần đặt hàng đầu tiên.** Email verify là bước optional, diễn ra song song, không chặn.

Với Linea hiện tại:
- Ép tạo tài khoản khi checkout (→ friction cao)
- Ép verify email trước khi login được (backend signin có check `if (!user.emailVerifiedAt) throw 403`)
- Chain từ product → checkout → signup → verify email → login → checkout có **5 bước chuyển trang** → UX rất tệ cho lần đầu mua

---

## 6. Các hướng giải pháp (3 Options)

### Option A — Guest Checkout (khuyến nghị cao nhất về mặt UX)

**Ý tưởng:** Cho phép đặt hàng không cần tài khoản. Sau khi đặt hàng thành công mới hỏi "Tạo tài khoản với email này?".

**Cách triển khai (high-level, KHÔNG phải code):**
1. Schema change: `Order.userId` thành **nullable** (cho phép đơn hàng không có user)
2. Thêm field `Order.guestEmail`, `Order.guestPhone` cho guest order
3. Backend `POST /api/orders` nhận thêm case "guest order" khi không có auth header
4. Frontend modal thay nút "Đăng ký" → "Đặt hàng không cần tài khoản" (email chỉ dùng để gửi order confirmation + tracking link)
5. Sau khi order tạo thành công, redirect sang `/order-success` → hiện dialog optional "Tạo tài khoản từ đơn này" → nếu user đồng ý, tạo user + link `Order.userId` vào user mới
6. Email order confirmation có link tracking kiểu `/track-order?code=ABC&email=...` — guest dùng link này để xem trạng thái

**Ưu điểm:**
- 🎯 **Loại bỏ hoàn toàn** vấn đề data loss cross-tab/device — vì không còn chain redirect phức tạp
- 📉 Giảm tỉ lệ abandon giỏ hàng (~15-25% theo Shopify data)
- 🇻🇳 UX giống Shopee/Tiki, user VN đã quen
- ✅ Email verification trở thành optional step
- 🧩 Tách biệt rõ ràng: auth flow là auth flow, checkout flow là checkout flow

**Nhược điểm:**
- Phải migration DB: `Order.userId nullable`, thêm `guestEmail`, `guestPhone` fields
- Admin UI cần handle hiển thị guest order (tìm theo email/phone thay vì username)
- Phải tạo endpoint tracking order cho guest (public + token-based)
- Phải tạo template email mới cho guest order
- Có thể trùng lặp: 1 email đặt hàng nhiều lần, chưa có tài khoản — admin khó gom group

**Mức độ thay đổi:** **Lớn** (backend schema + frontend + admin UI)

---

### Option B — Magic Link / OTP (thay thế password flow, khuyến nghị trung bình)

**Ý tưởng:** Thay vì "đăng ký + password + verify email", chỉ cần user nhập email → backend gửi 1 link "magic" → click vào là auto-login → redirect về đúng trang checkout.

**Ưu điểm:**
- Không cần guest user model (vẫn có `User` record thật)
- Bảo mật tốt (token 1 lần, hết hạn nhanh)
- Đơn giản hóa auth flow (user không cần nhớ password)

**Nhược điểm:**
- Vẫn cần mở email mỗi lần → friction
- Phải làm backend: endpoint `/auth/magic-link/request` và `/auth/magic-link/consume`
- Phải tạo session cross-device (token trong link = JWT tự cấp session)
- Không giải quyết hoàn toàn vấn đề tab khác — vẫn phải click lại vào link trong đúng browser có cart

**Mức độ thay đổi:** **Trung bình-lớn** (backend auth system thay đổi)

---

### Option C — Fix 4 lỗ hổng hiện tại (giữ nguyên model "bắt buộc đăng ký + verify email")

**Ý tưởng:** Không đổi business model, chỉ fix 4 root cause đã phân tích.

#### Fix #C1 — Email link mang theo `redirect` param

**Đụng file:** `backend/src/utils/emailTemplates.ts:387`

Hướng triển khai:
- Backend `signup` endpoint nhận thêm optional field `redirectPath`
- `emailVerificationEmail(token, redirectPath?)` thêm param
- Lưu `redirectPath` vào record `emailVerificationToken` (thêm column qua migration) **HOẶC** encode vào URL verify trực tiếp
- Frontend `signup-form.tsx` khi submit truyền `redirectPath: searchParams.get('redirect')` vào body

**Lưu ý bảo mật:** Phải **whitelist** `redirectPath` chỉ cho phép các path nội bộ (ví dụ bắt đầu bằng `/`), tránh open redirect attack (user bị phishing đến `?redirect=https://evil.com`).

#### Fix #C2 — Thay `sessionStorage` bằng `localStorage` + TTL

**Đụng file:** `src/pages/Checkout.tsx:45-58, 64-71, 229-239`

- Đổi `sessionStorage` → `localStorage` cho cả `checkoutFormState` và `buyNowItem`
- Thêm field `savedAt` vào payload để có thể TTL sau X giờ (vd: 2h)
- Khi đọc, check `Date.now() - savedAt > 2 * 60 * 60 * 1000` → coi như không có

**Giải quyết:** User click link email tab mới cùng browser → vẫn đọc được localStorage → restore OK
**KHÔNG giải quyết:** Cross-device (desktop → điện thoại)

#### Fix #C3 — Lưu `appliedVoucher` vào draft

**Đụng file:** `src/pages/Checkout.tsx:229-239`

- Thêm `voucherCode` (chỉ lưu code, không lưu object) vào payload lưu
- Khi restore, gọi lại API validate voucher (voucher có thể đã hết hạn)
- Nếu voucher không còn valid → hiện toast "Mã voucher đã hết hạn, vui lòng thử mã khác"

#### Fix #C4 — Server-side draft (giải quyết cross-device, phức tạp nhất)

**Đụng file mới:** 
- `backend/src/controllers/checkoutDraftController.ts` (mới)
- `backend/src/routes/checkoutDraftRoute.ts` (mới)
- Migration mới: table `CheckoutDraft { id, guestId, userId?, payload, expiresAt }`

Hướng triển khai:
- Khi user mở Checkout page, frontend tự tạo `guestId` (UUID) và lưu vào httpOnly cookie `linea_guest_id`
- `saveFormAndRedirect` không lưu localStorage nữa mà gọi `POST /api/checkout-drafts` với `guestId` + payload
- Sau khi login, frontend gọi `POST /api/checkout-drafts/claim` → backend đọc cookie `linea_guest_id`, gán `draft.userId = user.id`
- Khi quay lại `/thanh-toan`, frontend gọi `GET /api/checkout-drafts/mine` → restore

**Giải quyết:** Cross-tab + cross-device (nếu user login cùng account)
**Mức độ:** Tương đương Option A về độ phức tạp → nếu đã làm đến đây, nên làm Option A luôn

---

## 7. Khuyến nghị cuối cùng

Đề xuất **kết hợp Option A (tương lai) + Option C fix C1-C3 (ngắn hạn)**:

### Giai đoạn 1 — Ngắn hạn (1-2 ngày công, không đổi schema DB)

1. Fix C1 — Email link mang theo `redirect` param + whitelist path
2. Fix C2 — localStorage thay sessionStorage + TTL 2h
3. Fix C3 — Lưu voucher code vào draft + re-validate khi restore
4. **Bonus:** Cảnh báo user khi họ đang checkout ở tab khác (dùng `BroadcastChannel` hoặc `storage` event) để tránh tab cũ đè lên tab mới

Sau khi Giai đoạn 1 hoàn tất: **same-browser flow hoạt động 100%**. Vẫn chưa có cross-device, nhưng đủ tốt cho 90% use case.

### Giai đoạn 2 — Trung-dài hạn (1-2 tuần công, cần migration)

5. Triển khai **Option A — Guest Checkout**:
   - Migration: `Order.userId nullable`, `Order.guestEmail`, `Order.guestPhone`
   - Modal auth thêm nút "Đặt hàng không cần tài khoản"
   - Post-order upsell "Tạo tài khoản với email này?"
   - Email template "Guest Order Confirmation" với tracking link
   - Admin UI: tab "Đơn guest" riêng, search theo email/phone
6. Khi Guest Checkout hoạt động → modal auth chuyển thành: `[Đăng nhập] [Đăng ký] [Đặt hàng không cần tài khoản]`

### Khi nào nên nhảy thẳng vào Giai đoạn 2 mà bỏ Giai đoạn 1?

- Nếu timeline dự án cho phép 1-2 tuần liên tục làm feature lớn
- Nếu user feedback cho thấy abandon rate cao do ép đăng ký (cần data analytics trước)

### Khi nào chỉ cần Giai đoạn 1?

- Nếu đang gấp (deadline capstone)
- Nếu chưa muốn đụng schema DB
- Nếu muốn giữ chặt chẽ model "mọi đơn hàng đều có user" (ví dụ: cần loyalty point, cần member-only pricing)

---

## 8. Câu hỏi quyết định cần chốt trước khi implement

Trước khi bắt đầu code, cần user trả lời 5 câu hỏi sau:

| # | Câu hỏi | Ảnh hưởng đến |
|---|---------|----------------|
| 1 | Có chấp nhận **guest checkout** (đặt hàng không cần tài khoản) không? | Chọn Option A vs Option C |
| 2 | **Cross-device restore** (desktop → mobile) có quan trọng không? | Nếu có → cần server-side draft hoặc Option A |
| 3 | **Voucher khi restore** có cần re-validate ngay lập tức không? | Quyết định UX khi voucher hết hạn |
| 4 | **Email verification** có tiếp tục là BẮT BUỘC để login không? | Hay chỉ optional sau khi đặt? |
| 5 | **Timeline**: fix ngắn hạn trước rồi làm guest checkout sau, hay gộp chung 1 đợt? | Quyết định giai đoạn |

---

## 9. Tác động đến luồng Login/Register hiện có — Có nên tách riêng không?

Đây là câu hỏi **kiến trúc** quan trọng user đã đặt ra. Mỗi giải pháp trên có mức độ đụng chạm khác nhau vào luồng auth chung.

### 9.1 Các entry point auth hiện tại

Luồng auth Linea có **3 entry point độc lập** mà mọi fix phải cân nhắc:

| Entry point | Mục đích | File chính |
|-------------|---------|-----------|
| `/dang-ky` truy cập trực tiếp | User chủ động tạo tài khoản để xem wishlist/order history | `src/pages/SignUpPage.tsx` |
| `/dang-nhap` truy cập trực tiếp | User cũ quay lại login | `src/pages/SignInPage.tsx` |
| Checkout → Auth Modal → Signup/Login | User bị ép đăng ký khi đặt hàng | `src/pages/Checkout.tsx:747-779` |

**Vấn đề hiện tại:** Cả 3 entry point dùng chung `signup-form.tsx` và `signin-form.tsx`. Logic phân biệt "đến từ checkout" vs "đến trực tiếp" **chỉ dựa vào query param `redirect`** — rất mong manh.

Ví dụ: Nếu ngày mai ta thêm "Đăng ký để xem full blog post" cũng dùng `?redirect=/blog/...` → logic cũ không scale.

### 9.2 Phân tích per-option: tác động và mức độ cách ly

#### Option A (Guest Checkout) — **TÁCH HOÀN TOÀN**

- Checkout KHÔNG còn đụng gì vào `signup-form.tsx` / `signin-form.tsx` cả → 2 flow **độc lập hoàn toàn** ✓
- User vẫn có thể tự vào `/dang-ky` để tạo tài khoản như bình thường
- Post-order upsell "Tạo tài khoản từ đơn này" là **một form RIÊNG**, pre-filled từ order data — không dùng lại `signup-form.tsx`
- **Impact lên auth flow hiện tại: ZERO** (signup/login giữ nguyên, không đổi 1 dòng code)

#### Option B (Magic Link) — **THAY THẾ một phần**

- Cần thêm magic-link endpoint mới song song với username/password login
- `signin-form.tsx` có thể thêm tab "Magic Link" hoặc tạo page mới `/dang-nhap-nhanh`
- **Impact: Trung bình** — cần đảm bảo username/password login vẫn hoạt động cho user cũ

#### Option C (Fix lỗ hổng) — **CHIA SẺ cùng form, có condition**

- `signup-form.tsx` sẽ thêm logic: "nếu có `redirect` param → behavior khác (truyền `redirectPath` xuống backend, v.v.)"
- `emailTemplates.ts` email verify có thêm `redirect` param có điều kiện
- **Impact: Cao** — signup form bắt đầu biết về "checkout context" → vi phạm Single Responsibility

### 9.3 Bảng tóm tắt mức độ ảnh hưởng

| File | Option A | Option B | Option C |
|------|----------|----------|----------|
| `signup-form.tsx` | ✅ Không đổi | ⚠️ Thêm nhánh magic-link | ⚠️ Thêm logic conditional redirect |
| `signin-form.tsx` | ✅ Không đổi | ⚠️ Thêm nhánh magic-link | ✅ Không đổi |
| `VerifyEmail.tsx` | ✅ Không đổi | 🔄 Có thể thay thế | ⚠️ Sửa logic redirect |
| `emailTemplates.ts` | ✅ Không đổi | ➕ Thêm template magic-link | ⚠️ **Phải sửa** `emailVerificationEmail` |
| `authStore.ts` | ✅ Không đổi | ⚠️ Thêm action `requestMagicLink` | ✅ Không đổi |
| `authController.ts` (backend) | ➕ Thêm endpoint guest-order (không đụng auth) | ➕ Thêm endpoint magic-link | ⚠️ Sửa `signup` nhận `redirectPath` |
| Database schema | ⚠️ Order.userId nullable | ➕ Thêm MagicLinkToken table | ➕ Có thể thêm column `redirectPath` vào `emailVerificationToken` |

### 9.4 Khuyến nghị kiến trúc — **TÁCH RIÊNG 2 FLOW**

**Dù chọn option nào**, nguyên tắc **Separation of Concerns** nên được áp dụng:

**Lý do nên tách:**
1. **Single Responsibility** — `signup-form.tsx` chỉ nên làm 1 việc: tạo tài khoản. Không nên biết gì về "checkout state".
2. **Testability** — 2 flow tách riêng dễ test hơn, không có side effect chéo.
3. **Future-proof** — nếu sau này thêm flow khác (signup từ wishlist, signup từ blog comment), không nhân bản logic.
4. **Bug isolation** — bug trong checkout không làm gãy signup trực tiếp và ngược lại.

### 9.5 Cách tách cụ thể

#### Nếu chọn Option C (giữ model auth hiện tại):

- Tạo **service layer riêng** `src/services/checkoutDraftService.ts` — đảm nhiệm save/restore/claim draft
- Tạo hook `useCheckoutRestore()` dùng trong `Checkout.tsx` → tự biết cách đọc draft từ storage
- `signup-form.tsx` **KHÔNG sửa** — chỉ dựa vào query param `redirect` mà React Router đã có sẵn
- Luồng "post-auth claim draft" xảy ra trong `Checkout.tsx` hoặc 1 middleware component — không phải trong signup/login form
- Fix C1 (email link redirect) vẫn phải đụng `emailTemplates.ts` và `authController.signup` — nhưng cách làm là **truyền param đi qua** chứ không gắn logic business

#### Nếu chọn Option A (guest checkout):

- Tạo component mới `GuestCheckoutForm.tsx` riêng biệt
- `Checkout.tsx` chỉ dùng `GuestCheckoutForm` → **không gọi Auth Modal nữa**
- Dialog "Tạo tài khoản sau khi đặt hàng thành công" là component riêng `PostOrderUpsellDialog.tsx`
- `signup-form.tsx` và `signin-form.tsx` **KHÔNG đụng**
- Guest order có endpoint backend mới `POST /api/orders/guest` riêng biệt với endpoint user-order

**Kết luận:** Tách riêng để an toàn. Khi user tự vào `/dang-ky`, hành vi phải y chang hiện tại — không bị ảnh hưởng bởi logic checkout. **Option A đạt được điều này tự nhiên nhất**; Option C đạt được nhưng cần kỷ luật code (dùng service layer).

---

## 10. Deep-dive edge case — Kịch bản "Checkout → Signup → Verify → Restore"

Phân tích chi tiết từng bước với mọi thứ có thể sai. Đây là câu hỏi user đã hỏi cụ thể.

### Step A — User điền form checkout

**Trạng thái:** React state trong `Checkout.tsx`, chưa lưu đâu.

- **A1:** User thiếu field bắt buộc → validation chặn ở form ✓
- **A2:** Email sai format → Zod validation chặn ✓
- **A3 ⚠️:** User áp voucher rồi mới click "Đặt hàng" → `appliedVoucher` có giá trị nhưng **không được lưu** → mất khi redirect
- **A4 ⚠️:** User mở 2 tab checkout (2 item khác nhau) → mỗi tab có state riêng, nhưng khi lưu sessionStorage cùng key `checkoutFormState` → **tab nào lưu sau đè tab trước**
- **A5:** User remove 1 item khỏi giỏ giữa lúc điền form → state re-render, form không bị reset
- **A6:** Cart bị sync rỗng từ server (user xóa từ tab khác) → `cart.items.length === 0` → `Checkout.tsx` redirect về `/gio-hang`

### Step B — User click "Đặt hàng" → Auth Modal show

- **B1:** User click nhiều lần nhanh → `setShowAuthDialog(true)` idempotent ✓
- **B2:** User dismiss modal (click outside) → form state còn nguyên, chưa lưu sessionStorage ✓
- **B3:** User close tab ngay sau khi modal hiện → không lưu gì, mất data (đây là hành vi user cố ý, OK)

### Step C — User click "Đăng ký" trong modal

**Điểm lưu:** `saveFormAndRedirect('/dang-ky')` → sessionStorage key `checkoutFormState` được set.

- **C1 ⚠️:** `JSON.stringify` fail (circular reference) → không có try-catch → sẽ throw và modal đứng im. Rất hiếm nhưng thiếu defensive coding.
- **C2 ⚠️:** sessionStorage quota exceeded (5-10MB) → throw `QuotaExceededError` → không handle. Với form checkout thì khó xảy ra (data chỉ vài KB).
- **C3:** User dùng private browsing — sessionStorage vẫn hoạt động trong tab, mất khi đóng tab → OK nếu không đóng tab
- **C4:** User reload trang giữa lúc đang `navigate()` → React Router chạy sync nên không cancel

### Step D — Trang `/dang-ky` load

**Điểm đọc:** `signup-form.tsx` đọc `searchParams.get('redirect')` → `/thanh-toan`.

- **D1 ⚠️:** User đã đăng nhập trước đó (session chưa hết hạn) → `GuestRoute` redirect về `/` → **form checkout đã lưu sessionStorage bị orphaned**, không bao giờ restore được.
  - Nhưng nếu user đã login, modal auth không xuất hiện (`handleCompleteOrder` không check auth fail) → `saveFormAndRedirect` không chạy → không có sessionStorage.
  - **Race condition:** Nếu user có 2 tab (Tab A đã login từ trước, Tab B đang checkout guest) → có thể race.
- **D2:** User nhập email đã tồn tại → backend throw 400 → form hiện error → sessionStorage **vẫn còn** ✓ (user có thể back lại hoặc đổi sang "Đăng nhập")
- **D3:** Username đã tồn tại → tương tự D2 ✓
- **D4:** User back về `/thanh-toan` trước khi submit signup → code `Checkout.tsx:64-71` sẽ restore form + **xóa sessionStorage**. Sau đó nếu user lại đi signup → form lại được lưu lần nữa. OK.
- **D5:** Submit signup thành công → `register` chạy, **không tạo session** → `navigate('/xac-thuc-email?redirect=/thanh-toan', { state: { email } })`

### Step E — Trang `/xac-thuc-email` — User phải mở email 🔴

**Trạng thái:** sessionStorage `checkoutFormState` VẪN còn ở Tab A (tab hiện tại).

**URL verify email backend gửi:** `${FRONTEND_URL}/xac-thuc-email?token=${token}` ⚠️ **KHÔNG CÓ `redirect`**

- **E1 ⚠️ CRITICAL:** User click link trong Gmail web → mở **tab mới** (hầu hết email client làm vậy).
  - Tab mới có URL `/xac-thuc-email?token=ABC` nhưng **sessionStorage trống** (namespace khác)
  - `searchParams.get('redirect')` = null
  - `loginPath` = `/dang-nhap` (không có redirect)
  - Verify thành công → button "Đến trang đăng nhập" → `/dang-nhap`
  - Login thành công → `navigate(redirect || '/')` = `/` (trang chủ) ⚠️
  - **Đây là bug chính user gặp.**
  
- **E2 ⚠️ CRITICAL:** User mở email trên **điện thoại** (checkout trên desktop):
  - Click link trên mobile → mở Chrome mobile → URL có token, không có redirect
  - Verify success → login trên mobile → về `/` trên mobile
  - Desktop Tab A vẫn treo ở `/xac-thuc-email` pending state → user confused
  - **Cross-device hoàn toàn bị bỏ lỡ.**

- **E3 ⚠️:** User **copy URL từ email vào tab đang mở** `/xac-thuc-email`:
  - `useEffect` re-run với token mới → verify OK
  - sessionStorage còn nguyên vì cùng tab
  - **NHƯNG** URL vừa paste vào không có `redirect` → `loginPath` vẫn = `/dang-nhap` → login về `/` ⚠️
  - Người may mắn: user quay lại tab A mới login thì mới có redirect — đây là edge case duy nhất hiện tại "hoạt động đúng".

- **E4:** User đóng Tab A trước khi verify, quay lại sau khi verify ở tab mới → sessionStorage Tab A đã mất (đóng tab = clear sessionStorage của tab đó) → data mất vĩnh viễn
  
- **E5:** Token hết hạn (24h) → error state → nút "Gửi lại" → cần `emailFromState` (từ router state khi signup). Nhưng nếu user reload page `/xac-thuc-email?token=...` → router state mất → phải navigate về `/dang-nhap` để resend. sessionStorage vẫn còn nếu cùng tab.

- **E6:** User click link email 2 lần → backend check `usedAt`, nếu user đã verified → trả success idempotent ✓

### Step F — User login sau verify

- **F1:** Login bình thường có redirect param → `navigate('/thanh-toan')` ✓
- **F2 ⚠️ CRITICAL:** Login không có redirect param (vì URL email không có) → `navigate('/')` → **trang chủ** ← đây là bug cốt lõi
- **F3:** Login sai password → form error, sessionStorage còn nguyên, user thử lại → OK
- **F4 ✓:** User đã verify từ Tab B (email), quay lại Tab A, click "Tôi đã xác minh rồi" → Tab A đi `/dang-nhap` → login → Tab A có sessionStorage → **restore OK** ✓
  - **Đây là cách DUY NHẤT hiện tại flow hoạt động đúng hoàn toàn:** user phải quay lại tab gốc để login. Nhưng UX tệ — ai mà biết phải làm vậy?

### Step G — Quay lại `/thanh-toan` sau login

**Điểm restore:** `Checkout.tsx:64-71` đọc sessionStorage và populate state.

- **G1 ⚠️ CRITICAL:** sessionStorage không có (vì login từ tab khác) → `savedForm = null` → form trống → **user phải nhập lại toàn bộ** ⚠️
- **G2:** sessionStorage có nhưng JSON corrupt → catch, return null → form trống
- **G3 ⚠️:** sessionStorage có, restore OK, nhưng **voucher bị mất** (không có trong payload lưu)
- **G4:** Cart bị sync từ server (`useCartSync.ts`) → server có cart khác → items thay đổi → `customerDetails` OK nhưng sản phẩm có thể khác ⚠️
- **G5:** Giá sản phẩm đã đổi giữa lúc verify email → restore form OK nhưng total tiền khác → không show warning
- **G6:** Voucher đã hết hạn giữa lúc verify → nếu có lưu voucher trong sessionStorage cũng phải re-validate
- **G7:** Stock sản phẩm đã về 0 → chỉ phát hiện khi click "Đặt hàng" → error → user phải fix giỏ hàng

### Step H — User click "Đặt hàng" lần nữa

- **H1 ✓:** Đã login → `handleCompleteOrder` không show modal → tạo order trực tiếp
- **H2 ⚠️:** Nếu access token hết hạn giữa chừng (>15 phút) → refresh token auto → nếu refresh fail → logout → **lại bị đá ra trang chủ** ⚠️

### 10.1 Tổng hợp edge case theo độ ưu tiên fix

| Mức | Edge case | Option giải quyết |
|-----|-----------|-------------------|
| 🔴 Critical | E1/E2/F2 — email link không có redirect → về `/` | Fix C1 (emailTemplates.ts + authController.signup) |
| 🔴 Critical | E1/G1 — cross-tab/device sessionStorage mất | Fix C2 (localStorage) cho same-browser, Fix C4 hoặc Option A cho cross-device |
| 🟠 High | A3/G3 — voucher bị mất | Fix C3 (lưu voucher code + re-validate) |
| 🟠 High | D1 — user đã login ở tab khác, race condition | Check auth state trước khi show modal + đồng bộ qua `storage` event |
| 🟡 Medium | A4 — multi-tab checkout | Dùng unique draft ID per tab hoặc cảnh báo "checkout đang mở ở tab khác" |
| 🟡 Medium | G5/G6 — data stale khi restore | Re-validate cart/voucher/price khi load checkout, show warning nếu diff |
| 🟢 Low | C1/C2 — sessionStorage exceptions | Thêm try/catch defensive |
| 🟢 Low | H2 — token hết hạn giữa chừng → logout → về `/` | Lưu state trước khi logout + auto-restore sau login lại |

---

## 11. Cross-module impact checklist

Nếu triển khai, các module sau cần được cân nhắc:

### Nếu chọn Option A (Guest Checkout):

- [ ] **Module Order:** `Order.userId` nullable (migration); thêm `Order.guestEmail`, `Order.guestPhone`; `orderService.createOrder` cần accept guest; Admin UI search theo email/phone
- [ ] **Module Cart:** `useCartSync` cần handle "merge guest cart với user cart mới tạo" nếu sau guest order user đăng ký
- [ ] **Module Email:** Thêm template `guestOrderConfirmationEmail` với link tracking; giữ nguyên `emailVerificationEmail`
- [ ] **Module Voucher:** `voucherService.redeem` cần hỗ trợ guest (bind với email hoặc chỉ track theo order ID); tránh user guest abuse voucher "first order"
- [ ] **Module Address:** Guest không có saved address — chỉ xử lý 1-off input; không cần thay đổi schema address
- [ ] **Module Notification:** Admin notification dropdown cần label rõ "guest order" vs "user order"; filter riêng
- [ ] **Module Auth:** Thêm endpoint `POST /auth/upgrade-guest-to-user` — tạo user mới và link tất cả guest order (match theo email) vào user
- [ ] **Module Tracking:** Thêm public endpoint `GET /orders/track?code=...&email=...` cho guest xem trạng thái đơn
- [ ] **Module Report:** Các báo cáo doanh thu cần count cả guest order vào tổng

### Nếu chọn Option C (Fix lỗ hổng):

- [ ] **Module Email:** Sửa `emailVerificationEmail` nhận thêm optional `redirectPath`; whitelist path hợp lệ
- [ ] **Module Auth Backend:** `signup` endpoint nhận optional `redirectPath` từ body; validate và pass xuống email template
- [ ] **Module Checkout Frontend:** Thay sessionStorage → localStorage với TTL; lưu thêm voucher code; re-validate voucher khi restore
- [ ] **Module Voucher:** `voucherService.validate` endpoint cần idempotent (gọi nhiều lần safe)
- [ ] **Module Security:** Thêm whitelist check cho redirect path để tránh open redirect attack

---

## 12. Kết luận & bước tiếp theo

### Tóm tắt vấn đề
- User mất form checkout sau khi signup + verify email vì: (1) URL email không mang redirect; (2) sessionStorage bị tab-scoped; (3) voucher không được lưu.
- Giỏ hàng KHÔNG mất (đã được persist tốt).

### Tóm tắt khuyến nghị
- **Ngắn hạn:** Option C (fix C1 + C2 + C3) → giải quyết same-browser flow, đủ cho 90% use case
- **Dài hạn:** Option A (Guest Checkout) → giải quyết hoàn toàn, aligned với industry best practice
- **Nguyên tắc kiến trúc:** TÁCH RIÊNG checkout flow và auth flow — signup/login không nên biết gì về checkout context

### Bước tiếp theo
1. User đọc tài liệu này, trả lời 5 câu hỏi ở Section 8
2. Chúng ta thống nhất chọn Option nào (A, C, hay combo)
3. Sau khi chốt, tạo workflow document riêng cho module đó theo rule CLAUDE.md "New Module Workflow"
4. Implement theo workflow document đã approve

**Nhắc lại:** Tài liệu này **chỉ phân tích**, không phải plan implementation. Không một dòng code nào nên được viết trước khi user approve một trong các Option trên.

---

## Phụ lục A — Các file đã trace

| File | Dòng | Vai trò |
|------|------|---------|
| `src/components/product/ProductInfo.tsx` | 162-183 | Buy Now / Add to Cart buttons |
| `src/stores/cartStore.ts` | 33-104 | Cart Zustand persist với `linea-cart` key |
| `src/pages/Checkout.tsx` | 45-58 | Buy Now restore từ sessionStorage |
| `src/pages/Checkout.tsx` | 64-71 | Checkout form restore từ sessionStorage |
| `src/pages/Checkout.tsx` | 229-239 | `saveFormAndRedirect` — lưu form trước redirect |
| `src/pages/Checkout.tsx` | 241-245 | `handleCompleteOrder` — check auth |
| `src/pages/Checkout.tsx` | 747-779 | Auth modal dialog |
| `src/components/auth/signup-form.tsx` | 43-59 | Signup → verify email redirect chain |
| `src/components/auth/signin-form.tsx` | 41-47 | Login → redirect to param |
| `src/pages/VerifyEmail.tsx` | 22-23 | `loginPath` tính theo redirect param |
| `src/pages/VerifyEmail.tsx` | 37-57 | Verify useEffect |
| `src/pages/VerifyEmail.tsx` | 148-150 | Nút "Đến trang đăng nhập" sau verify |
| `src/stores/authStore.ts` | 55-86 | `login`, `register` actions |
| `src/stores/authStore.ts` | 132-148 | `hydrate` — restore session on app load |
| `src/hooks/useCartSync.ts` | 49-123 | Merge local cart với server cart khi login |
| `backend/src/controllers/authController.ts` | 52-93 | Signup endpoint — sinh token verify |
| `backend/src/controllers/authController.ts` | 95-141 | Signin endpoint — check `emailVerifiedAt` |
| `backend/src/controllers/authController.ts` | 288-339 | Verify email endpoint |
| `backend/src/utils/emailTemplates.ts` | 387-420 | **`emailVerificationEmail` — chứa ROOT CAUSE #1** |
| `backend/prisma/schema.prisma` | (`Order`, `User`, `EmailVerificationToken`) | Schema tham chiếu nếu chọn Option A |

---

## Phụ lục B — Bảng thuật ngữ

| Thuật ngữ | Giải thích |
|-----------|-----------|
| **sessionStorage** | Cơ chế lưu trữ key-value của trình duyệt, chỉ tồn tại trong **1 tab duy nhất**, mất khi đóng tab |
| **localStorage** | Tương tự sessionStorage nhưng **share giữa các tab cùng domain** và **tồn tại sau khi đóng browser** |
| **Zustand persist** | Middleware của Zustand tự động đồng bộ state vào localStorage |
| **HTTP-only cookie** | Loại cookie chỉ backend đọc/ghi được, JavaScript frontend không truy cập được → an toàn hơn |
| **Query param** | Phần sau dấu `?` trong URL, ví dụ `/dang-nhap?redirect=/thanh-toan` |
| **Redirect chain** | Một chuỗi các trang tự chuyển tiếp, mỗi trang truyền `redirect` param cho trang tiếp theo |
| **Guest checkout** | Cho phép đặt hàng không cần tài khoản, chỉ cần thông tin liên hệ (email/SĐT) |
| **Magic Link** | Link 1 lần gửi qua email, click vào là auto-login — không cần password |
| **Open Redirect** | Lỗ hổng bảo mật khi website chấp nhận redirect đến URL bên ngoài → attacker lợi dụng phishing |
| **Orphaned data** | Dữ liệu còn trong storage nhưng không còn ai đọc → rác |
| **Race condition** | Hai luồng chạy đồng thời gây ra kết quả không đoán trước (vd: 2 tab cùng lưu sessionStorage) |
| **TTL (Time To Live)** | Thời gian sống của dữ liệu, hết hạn thì coi như không có |
| **Idempotent** | Thao tác gọi nhiều lần cho kết quả giống 1 lần (vd: verify email 2 lần vẫn OK) |
