# 99 — Q&A Cố vấn tổng hợp (50 câu khó nhất)

> 🎯 **Mục tiêu:** File này dành cho **ngày cuối** trước buổi bảo vệ. Đọc kỹ, in ra giấy nếu cần. Mỗi câu kèm đáp án mẫu + so sánh thực tế (Shopee/Tiki/Shopify).
>
> ⚠️ **Đọc xong, đứng dậy nói lớn tiếng đáp án từng câu — học để NÓI ĐƯỢC, không phải để biết.**

---

## 📚 Nhóm A — Kiến trúc tổng quát (10 câu)

### A1. "Hãy giới thiệu tổng quan kiến trúc project trong 2 phút"

> Dạ thầy/cô. Project của em là website e-commerce trang sức Linea Jewelry, kiến trúc 2 phần độc lập:
>
> **Frontend** SPA dùng React 18 + TypeScript build bằng Vite, chạy port 8080. UI dùng Tailwind CSS + shadcn/ui. State management: Zustand cho client state (auth, cart), React Query cho server state. Routing: React Router v6 với 3 route guard (Guest, Protected, Admin).
>
> **Backend** REST API dùng Express + TypeScript, ORM Prisma kết nối PostgreSQL trên Neon Cloud, chạy port 3001. 24 route module với pattern 3 lớp Route → Controller → Service. Tích hợp Cloudinary cho ảnh, Gmail SMTP cho email, VNPay sandbox cho thanh toán.
>
> Hai phần giao tiếp qua HTTP/JSON, xác thực JWT 2 token: access (15 phút, localStorage) + refresh (7 ngày, HTTP-only cookie). DB có 36 model với snapshot pattern trong OrderItem để bảo toàn lịch sử.
>
> 🆚 **So sánh:** Pattern decoupled SPA + REST API giống Shopee web v2 và Tiki frontend.

---

### A2. "Em có dùng pattern thiết kế nào không?"

> Dạ em dùng:
> - **3-layer architecture** ở backend (Route → Controller → Service).
> - **Snapshot pattern** trong Order/OrderItem để giữ lịch sử.
> - **Repository pattern** ngầm qua Prisma (em không tách Repository riêng nhưng Prisma đã abstract DB).
> - **Singleton** cho VNPay client + refreshPromise.
> - **Middleware pattern** ở Express (auth, validate, error handler).
> - **Hook pattern** ở React (useState, useEffect, custom hooks).
>
> 🆚 Đây là set pattern chuẩn cho Express + React project quy mô vừa.

---

### A3. "Tại sao em chọn monorepo thay vì 2 repo riêng?"

> Dạ 3 lý do:
> 1. **Đồng bộ version** — pull repo là có cả 2.
> 2. **Documentation tập trung** ở `docs/` chung.
> 3. **Em làm 1 mình** — quản lý 1 repo dễ hơn.
>
> Nhược điểm: build pipeline phức tạp hơn (cần workspace tool). Em handle manual.
>
> 🆚 Cal.com, Shopify Hydrogen, Vercel template đều monorepo.

---

### A4. "Project có chỗ nào em cảm thấy chưa hoàn thiện?"

> Có 3 chỗ chính:
> 1. **2FA** chưa implement — chỉ có password + email verify.
> 2. **OAuth (Google/Facebook login)** chưa làm.
> 3. **Realtime notification** chưa qua WebSocket — hiện tại polling.
>
> Em ghi vào future work. Capstone scope tập trung core features.

---

### A5. "Nếu refactor lại, em sẽ làm khác gì?"

> 3 thứ:
> 1. **Tách `services/` thành Use Case + Repository** (Clean Architecture proper).
> 2. **Add unit test** cho service layer (mock Prisma).
> 3. **Queue cho email/notification** (BullMQ) thay vì fire-and-forget — retry tự động khi fail.
>
> Hiện tại em đơn giản hoá cho capstone.

---

### A6. "Module quan trọng nhất là gì? Vì sao?"

> Dạ **Order module** — `orderService.createOrder`. Lý do:
> - Là **core business** — không có nó thì không phải e-commerce.
> - Phức tạp nhất: transaction 8 bước (validate + voucher + stock + payment + ...).
> - Liên quan đến **mọi module khác**: Product (stock), Cart (clear sau), Voucher (usage), Payment (VNPay), Email, Notification, Inventory.
>
> Em đã đầu tư nhiều nhất vào module này.

---

### A7. "Em có dùng AI/ChatGPT nhiều không?"

> Em có dùng AI hỗ trợ:
> - Generate code template (file boilerplate, schema Prisma).
> - Tra cứu syntax (Prisma, Tailwind).
> - Debug error message.
>
> Nhưng:
> - **Business logic** (flow đặt hàng, refund, GRN workflow) em tự thiết kế.
> - **Database schema** em tự design + review với CLAUDE.md.
> - **Architecture decisions** (Zustand vs Redux, Prisma vs raw SQL) em tự quyết.
>
> AI giúp em **làm nhanh hơn** nhưng em phải hiểu code thì mới fix bug được.

---

### A8. "Em deploy project ở đâu?"

> Hiện tại local. Plan production:
> - **Frontend** → Vercel (free, auto deploy từ GitHub).
> - **Backend** → Railway hoặc Render (free tier, Docker).
> - **Database** → Neon Cloud (đã có sẵn).
> - **File storage** → Cloudinary (đã có sẵn).
>
> Em có thể setup ngrok demo live nếu thầy/cô muốn.

---

### A9. "Em mất bao lâu để làm project này?"

> Dạ em làm trong khoảng [thực tế] tháng, từ tháng 2 đến tháng 5/2026. Chia 6 phase:
> 1. Setup Neon + Prisma schema (Feb).
> 2. Auth module (Mar đầu).
> 3. Product + Category (Mar cuối).
> 4. Cart + Order + Wishlist (Apr đầu).
> 5. Payment + Review + Return (Apr cuối).
> 6. Notification + Voucher + Admin + Reports (May).
>
> 18 migration cho thấy schema tiến hoá theo thời gian.

---

### A10. "Em demo cho thầy/cô xem được không?"

> Vâng. Em sẽ demo flow: đăng nhập → duyệt sản phẩm → đặt hàng → thanh toán VNPay → vào admin panel xem đơn hàng. Tổng ~5 phút.
>
> *(Mở browser localhost:8080)*

---

## 🔒 Nhóm B — Bảo mật (10 câu)

### B1. "Em chống XSS thế nào?"

> 4 layer:
> 1. **React tự escape** `{value}` trong JSX → input user không inject HTML.
> 2. **HTTP-only cookie** cho refresh token → JS không đọc được.
> 3. **`helmet()`** middleware set Content-Security-Policy header.
> 4. **KHÔNG dùng `dangerouslySetInnerHTML`** với user input.
>
> Trade-off: access token vẫn ở localStorage (rủi ro thấp vì chỉ 15m).
>
> 🆚 OWASP Top 10 phòng chống XSS — em theo đủ.

---

### B2. "SQL Injection — Prisma có an toàn không?"

> Có. Prisma dùng **parameterized query**:
> ```typescript
> prisma.user.findUnique({ where: { email: userInput } })
> // → SQL: SELECT * FROM "User" WHERE "email" = $1
> // $1 = userInput, escape tự động
> ```
>
> Input `"; DROP TABLE Users; --"` được treat như string thuần.
>
> **Lưu ý:** Nếu em dùng `$queryRaw`, phải dùng tagged template (Prisma escape). KHÔNG concat string.

---

### B3. "CSRF — em có lo không?"

> 3 layer mitigation:
> 1. **SameSite=Lax cookie** — không gửi cookie khi click link từ domain khác.
> 2. **JWT Bearer header** — CSRF không inject custom header tự động (attacker phải có XSS trước).
> 3. **CORS strict origin** — chỉ frontend port 8080 được call API.
>
> Em chưa làm CSRF token (vì JWT + SameSite đủ).

---

### B4. "Password lưu thế nào? Sao không SHA256?"

> Em dùng **bcrypt** salt 10 rounds. Khác SHA256:
> - **SHA256** thiết kế cho speed → attacker brute force dễ.
> - **Bcrypt** thiết kế cho slow (~100ms/hash) → brute force chậm 100,000 lần.
> - Bcrypt có **salt** ngăn rainbow table.
>
> 🆚 OWASP khuyên bcrypt/argon2/scrypt cho password.

---

### B5. "JWT secret nếu lộ thì sao?"

> Catastrophic. Attacker tự sign JWT giả → impersonate user nào cũng được.
>
> Mitigation:
> - **Đổi secret ngay** → mọi token cũ invalid, user re-login.
> - **Rotation định kỳ** — production thực tế (em chưa làm).
> - **Vault** (HashiCorp, AWS Secrets Manager) — không commit `.env`.

---

### B6. "Rate limit — chống được DDoS không?"

> Có hạn chế:
> - `express-rate-limit` chạy in-memory per process.
> - **In-memory** = nếu chạy multi-instance, mỗi instance có counter riêng → attacker phá vỡ qua load balancer.
> - **Theo IP** = attacker rotate IP (botnet) để bypass.
>
> Production cần:
> - Redis-backed rate limit (shared counter).
> - Cloudflare/AWS WAF chống DDoS layer 7.
> - CAPTCHA cho endpoint nhạy cảm.

---

### B7. "HTTPS — em có ép buộc không? Ở đâu?"

> Production có 3 layer:
> 1. **`helmet()` HSTS header** — browser ép HTTPS sau lần đầu visit.
> 2. **Cookie `secure: true`** trong production env → chỉ gửi qua HTTPS.
> 3. **Reverse proxy** (Vercel, Render) auto redirect HTTP → HTTPS.
>
> Dev mode em dùng HTTP localhost.

---

### B8. "Sensitive log (password, token) — em có sanitize không?"

> Có. `auditLogger` middleware sanitize trước khi log:
> ```typescript
> const SENSITIVE = ['password', 'passwordHash', 'token', 'secret', 'creditCard'];
> // Replace = '[REDACTED]' trong body
> ```
>
> Cũng truncate body > 2000 chars để tránh log file upload.

---

### B9. "Upload file — em check gì?"

> 3 layer:
> 1. **Multer middleware** — limit fileSize (10MB), filter mimetype.
> 2. **Cloudinary** — server-side check + transformation.
> 3. **Sanitize filename** — không cho path traversal (`../../etc/passwd`).
>
> Em CHƯA scan virus. Production có thể thêm ClamAV.

---

### B10. "VNPay IPN giả mạo — em verify chữ ký thế nào?"

> HMAC-SHA512 với `VNPAY_SECRET_KEY`:
> 1. VNPay ký query với secret.
> 2. Em verify bằng cùng secret qua `vnpay.verifyIpnCall(query)`.
> 3. Match → trust, không match → reject + log INVALID_SIGNATURE.
>
> Attacker không có secret → không sign được → không thể fake.

---

## ⚡ Nhóm C — Hiệu năng (10 câu)

### C1. "N+1 query — em có không?"

> Em check kỹ và **không có**. Dùng `include` thay vì loop query:
> ```typescript
> // ❌ N+1
> for (const order of orders) {
>   const items = await prisma.orderItem.findMany({ where: { orderId: order.id } });
> }
>
> // ✅ Include
> prisma.order.findMany({ include: { items: true } });
> ```
>
> Một số query phức tạp (reports) em phải tự check qua Prisma `--log-queries`.

---

### C2. "Em có index database không? Ở đâu?"

> Có, ở các field hay query:
> - **Product**: `categoryId`, `status`, `price`.
> - **Order**: `userId`, `status`, `createdAt`, `guestEmail`.
> - **VNPayLog**: `vnpTxnRef`, `paymentId`, `createdAt`.
> - **Many-to-many junction**: `@@unique` composite.
>
> 🆚 Em theo guideline OWASP/Postgres: index field trong WHERE/ORDER BY.

---

### C3. "React re-render — em có optimize không?"

> Có theo rules trong CLAUDE.md:
> 1. **Derive state during render** thay vì useEffect sync.
> 2. **Functional setState** (`setItems(curr => [...curr, item])`).
> 3. **Lazy state initialization** (`useState(() => parse(...))`).
> 4. **Narrow effect dependencies** (`[user.id]` thay vì `[user]`).
> 5. **Hoist static JSX** ra module level.
>
> 🆚 Vercel React Best Practices skill — em follow đầy đủ.

---

### C4. "Bundle size — barrel import lucide-react đã sửa chưa?"

> CLAUDE.md flag vấn đề này. Em CHƯA fix hết — đang dùng:
> ```typescript
> import { Check, X } from 'lucide-react';  // ❌ Tải 1500+ icon
> ```
>
> Nên là:
> ```typescript
> import Check from 'lucide-react/dist/esm/icons/check';
> ```
>
> Đây là **technical debt** em sẽ fix.

---

### C5. "Image — em có lazy load không?"

> Có:
> - **HTML native** `<img loading="lazy">`.
> - **Cloudinary transformation** — generate ảnh size phù hợp viewport.
> - **content-visibility: auto** cho long lists.
>
> Chưa làm: blur placeholder (blurhash, BlurDataURL).

---

### C6. "API caching — staleTime React Query 5 phút, đủ chưa?"

> Đủ cho data ít thay đổi (product list, category tree). Mutation (create order) sẽ invalidate cache để refetch.
>
> Production cần thêm:
> - **Redis** cache server-side cho hot data.
> - **CDN** cho static asset.

---

### C7. "Refresh token rotation — có ảnh hưởng performance không?"

> Có nhẹ:
> - Mỗi refresh = 1 DELETE + 1 INSERT + 1 sign JWT.
> - Khoảng ~50ms.
>
> Em mitigate qua **refreshPromise singleton** — concurrent refresh dedupe thành 1.

---

### C8. "Pagination — em dùng offset hay cursor?"

> **Offset** (`skip`/`take`). Đơn giản, đủ cho admin (data nhỏ).
>
> Cursor sẽ tốt hơn cho infinite scroll storefront (chưa implement). Em ghi vào improvements.

---

### C9. "WebSocket — em có cần realtime không?"

> Hiện tại KHÔNG. Notification em dùng polling (React Query refetch interval 30s).
>
> Future: nếu cần realtime cho admin notification đơn mới → sẽ thêm Socket.io.

---

### C10. "CDN — Cloudinary đã đủ chưa?"

> Cloudinary CDN global cho ảnh, OK.
>
> Frontend static assets (JS, CSS) em chưa CDN — deploy Vercel sẽ tự CDN.

---

## 🛡️ Nhóm D — Đảm bảo dữ liệu (10 câu)

### D1. "Transaction ở đâu? Sao cần?"

> Em dùng `prisma.$transaction` ở:
> 1. **`createOrder`** — 8 bước: validate, pricing, voucher, create Order/Item/Payment, trừ stock, clear cart, update voucher.
> 2. **`resetPassword`** — update user + token + delete refresh tokens.
> 3. **`verifyEmail`** — set emailVerifiedAt + token usedAt.
> 4. **`handleVNPayIpn`** — update payment status + order status + statusHistory.
>
> Lý do: atomicity — all-or-nothing. Nếu bước nào fail, rollback hết.

---

### D2. "Soft delete — order cũ tham chiếu product DELETED hiển thị thế nào?"

> Em **snapshot** trong OrderItem: `productName`, `productSlug`, `productImage`, `unitPrice`.
>
> → Đơn cũ luôn hiển thị đúng tên/giá tại lúc đặt, KHÔNG phụ thuộc Product hiện tại.

---

### D3. "Snapshot trong OrderItem — tại sao?"

> 4 lý do:
> 1. Admin có thể đổi tên product → đơn cũ vẫn hiển thị tên cũ.
> 2. Admin đổi giá → đơn cũ vẫn hiển thị giá đã trả.
> 3. Admin xoá ảnh primary → đơn cũ vẫn có ảnh.
> 4. Tính lợi nhuận theo cost tại lúc bán (costPrice snapshot).
>
> 🆚 Shopee, Tiki đều làm vậy. Industry standard.

---

### D4. "Race condition stock — em xử lý thế nào?"

> 3 layer:
> 1. **Atomic `decrement`** SQL — `UPDATE SET stock = stock - 1`.
> 2. **CHECK constraint** `stockQuantity >= 0` ở DB.
> 3. **Try-catch** trả message thân thiện.
>
> 2 user đặt sản phẩm cuối: 1 thành công, 1 nhận "không đủ tồn kho".

---

### D5. "Voucher usage — 2 request cùng dùng voucher cuối, có quá hạn không?"

> Tương tự stock — `usedCount` dùng `{ increment: 1 }` atomic, có thể vượt usageLimit 1 chút trong race rare.
>
> Improve: dùng CHECK `usedCount <= usageLimit`. Em chưa làm.

---

### D6. "Cart sync 2 thiết bị — merge thế nào?"

> Khi user login từ device mới:
> 1. Đọc local cart (Zustand).
> 2. Push từng item lên server (POST /api/cart).
> 3. Server merge với cart cũ (nếu device khác đã có).
> 4. GET cart merged.
> 5. `replaceItems(merged)`.
>
> User có cart device 1 (sản phẩm A) + device 2 (sản phẩm B) → login device 2 thấy cả A và B.

---

### D7. "Email gửi fail — order có rollback không?"

> KHÔNG. Email là **fire-and-forget** outside transaction:
> ```typescript
> sendOrderConfirmationEmail(...).catch(console.error);
> ```
>
> Order đã commit DB. Email fail chỉ log.
>
> 🆚 Shopee cũng vậy. Email là async kênh notification.

---

### D8. "Audit log — immutable không?"

> Hiện tại KHÔNG enforce immutable (admin có quyền `DELETE` qua Prisma).
>
> Production cần:
> - DB user role không có DELETE permission trên audit_logs.
> - Hoặc dùng append-only DB (như TimescaleDB).
>
> Em chưa làm.

---

### D9. "Inventory transaction — sao không chỉ giảm stockQuantity?"

> InventoryTransaction là **audit ledger**:
> - Track WHO, WHEN, WHY mỗi thay đổi stock.
> - Tính cost of goods sold (COGS) cho báo cáo lợi nhuận.
> - Detect fraud (nhân viên trộm kho qua ADJUSTMENT).
>
> Không có → admin không biết tại sao stock giảm.

---

### D10. "Status state machine — invalid transition có cấm không?"

> Hiện tại em **KHÔNG enforce** state machine strict ở backend. Admin có thể chuyển PENDING → DELIVERED bypass PACKAGING.
>
> Improve: validate transitions ở service layer:
> ```typescript
> const VALID_TRANSITIONS = {
>   PENDING: ['CONFIRMED', 'CANCELLED'],
>   CONFIRMED: ['PACKAGING', 'CANCELLED'],
>   // ...
> };
> ```
>
> Capstone em chấp nhận trust admin.

---

## 🎨 Nhóm E — Frontend / UX (5 câu)

### E1. "SPA SEO — em có SSR không? Tại sao?"

> KHÔNG. Project em chủ yếu là dashboard và checkout sau khi user đã engage, không cần SEO sâu cho từng sản phẩm.
>
> Nếu mở rộng public storefront focus SEO, em sẽ migrate sang Next.js với app router hoặc dùng SSG cho product page.

---

### E2. "Loading state — em có skeleton không?"

> Có. shadcn/ui có `<Skeleton />` component. Em dùng cho:
> - Product card list (homepage, category).
> - Order detail loading.
> - Cart sync.
>
> Pattern: React Query trả `isLoading: true` → render `<Skeleton />` thay vì spinner.

---

### E3. "Error boundary — bắt lỗi React thế nào?"

> Hiện tại CHƯA có error boundary global. Improve: thêm:
> ```tsx
> <ErrorBoundary fallback={<ErrorPage />}>
>   <App />
> </ErrorBoundary>
> ```
>
> Lỗi async (fetch) đã có React Query handle, error UI cho từng query.

---

### E4. "i18n — em có nhiều ngôn ngữ không?"

> Setup sẵn `i18next` + `react-i18next` cho Vietnamese (default) + English. Locales trong `src/locales/`.
>
> Nhưng nội dung backend (email template, notification) chỉ tiếng Việt — chưa i18n hoàn toàn.

---

### E5. "Theme — dark mode có hoạt động không?"

> Setup sẵn `next-themes` + CSS variables. Hiện tại em **forcedTheme="light"** trong `App.tsx` (force light only) vì design jewelry phù hợp light.
>
> Dark mode infrastructure đã sẵn, chỉ cần đổi `forcedTheme` là kích hoạt.

---

## 🚀 Nhóm F — Thực tế triển khai (5 câu)

### F1. "Deploy ở đâu?"

> Plan:
> - **Frontend** → Vercel.
> - **Backend** → Railway/Render.
> - **DB** → Neon Cloud (đã có).
> - **CDN ảnh** → Cloudinary (đã có).
> - **Email** → Gmail SMTP (có thể chuyển SendGrid production).

---

### F2. "CI/CD em có set chưa?"

> CHƯA. Plan:
> - GitHub Actions: lint + typecheck + test on PR.
> - Auto deploy preview cho mỗi PR (Vercel làm sẵn).
> - Production deploy khi merge main.
>
> Capstone không bắt buộc.

---

### F3. "Backup database — bao lâu 1 lần?"

> Neon Cloud auto backup hằng ngày (free tier giữ 7 ngày).
>
> Production thật cần:
> - Daily snapshot S3.
> - Test restore quy trình.
> - Point-in-time recovery.

---

### F4. "Monitoring — có dashboard không?"

> CHƯA. Plan:
> - **Logging**: Pino + Sentry cho error tracking.
> - **Metrics**: Prometheus + Grafana cho dashboard.
> - **Uptime**: UptimeRobot ping endpoint health.
> - **APM**: Datadog hoặc New Relic cho slow query.

---

### F5. "Khi production sập, em làm gì?"

> Quy trình response:
> 1. Check status page (Neon, Vercel, Render).
> 2. Check Sentry error rate.
> 3. Check Grafana dashboard.
> 4. Rollback deploy gần nhất nếu liên quan.
> 5. Hotfix nếu code bug.
> 6. Communicate với user (status page, email).
>
> Capstone không deploy production thực.

---

## 🎯 BÀI HỌC CUỐI: 3 NGUYÊN TẮC VÀNG KHI TRẢ LỜI

### 1. **Cấu trúc đáp án 3 phần**

```
┌──────────────────────────────────────────────────┐
│  Câu trả lời lý tưởng:                          │
│                                                  │
│  1. CÂU TRẢ LỜI THẲNG (1 câu)                   │
│     "Em dùng JWT vì stateless..."               │
│                                                  │
│  2. GIẢI THÍCH LÝ DO (2-3 ý)                    │
│     "Lý do thứ nhất...; Thứ hai...; Thứ ba..."  │
│                                                  │
│  3. SO SÁNH THỰC TẾ (1 câu)                     │
│     "Shopee/Tiki/Stripe cũng làm vậy."          │
└──────────────────────────────────────────────────┘
```

### 2. **Khi không biết — đừng bịa**

| Tình huống | NÊN nói | KHÔNG NÊN |
|-----------|---------|-----------|
| Không nhớ file path | "Để em mở code xem chính xác" | Đoán mò sai |
| Không hiểu câu hỏi | "Thầy/cô có thể nói rõ hơn?" | Trả lời sai chủ đề |
| Không biết kỹ thuật mới | "Em chưa nghiên cứu sâu cái đó" | "Có chứ ạ" rồi bịa |
| Bị bắt bug | "Vâng, đây là technical debt, plan future fix" | Phủ nhận |

### 3. **Body language**

```
✅ Đứng thẳng, tay không bỏ túi
✅ Eye contact với cố vấn
✅ Tốc độ nói chậm hơn bình thường 20%
✅ Mỉm cười khi chuyển câu
✅ Uống nước khi pause

❌ Khoanh tay
❌ Đung đưa người
❌ Nói nhanh khi căng thẳng
❌ "Ờ", "À", "Ưm" liên tục
❌ Cười nhăn nhó
```

---

## 📋 Cheat sheet 1 dòng — quote nhanh khi bị hỏi

| Câu hỏi | Quote 1 dòng |
|---------|--------------|
| Tại sao React? | "Phổ biến nhất, cộng đồng lớn, dễ tìm tài liệu." |
| Tại sao Vite? | "Build nhanh hơn CRA 10 lần qua ES modules native." |
| Tại sao TypeScript? | "Bắt lỗi compile-time + autocomplete tốt." |
| Tại sao Zustand? | "1KB, không Provider, không boilerplate." |
| Tại sao React Query? | "Cache server state tự động, dedupe request." |
| Tại sao Prisma? | "Schema-first, type-safe, migration tool tốt." |
| Tại sao Postgres? | "ACID transaction, JSON column, free Neon Cloud." |
| Tại sao JWT? | "Stateless, không lưu session ở server." |
| Tại sao bcrypt? | "Adaptive hashing, chống brute force." |
| Tại sao VNPay? | "Phổ biến nhất VN, có sandbox miễn phí." |
| Tại sao snapshot OrderItem? | "Đơn cũ vẫn hiển thị đúng giá đã trả." |
| Tại sao transaction createOrder? | "Atomicity — all-or-nothing cho 8 bước." |
| Tại sao IPN vs Return URL? | "IPN authoritative, Return chỉ display." |
| Tại sao HTTP-only cookie? | "Chống XSS đọc trộm refresh token." |

---

## 🔗 Cross-link đến các file học

- [00 — Tổng quan](./00-tong-quan-du-an.md) — Cho câu A1
- [30 — Auth JWT](./30-auth-jwt-flow.md) — Cho câu B1-B6
- [22 — Database](./22-database-prisma-schema.md) — Cho câu D1-D10
- [51 — Order](./51-order-transaction.md) — Cho câu D1, D2, D3, D4
- [60 — VNPay](./60-vnpay-flow.md) — Cho câu B10, F1

---

## 🌟 LỜI NHẮN CUỐI

Khi vào phòng họp:

1. **Hít thở sâu** trước khi bắt đầu.
2. **Mỉm cười** khi cố vấn nhìn.
3. **Chậm rãi**, đừng chạy đua.
4. **Trung thực** khi không biết — không bịa.
5. **Tự tin** — em đã học, em hiểu, em sẵn sàng.

> **Câu thần chú cuối cùng:**
> "Em đã xây project này với sự hỗ trợ của AI, nhưng em hiểu nó hoạt động ra sao. Em sẵn sàng trả lời câu hỏi của thầy/cô."

**CHÚC EM BẢO VỆ THÀNH CÔNG! 💪🍀**

— Tài liệu cuối cho buổi bảo vệ 2026-05-18
