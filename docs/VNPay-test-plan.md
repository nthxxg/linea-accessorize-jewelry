# VNPay Integration — Kế Hoạch Kiểm Thử Thủ Công

> **Đối tượng:** Sinh viên đồ án sau khi đã hoàn tất implementation (Phase 1-4 trong plan).
> **Mục đích:** Verify từng edge case đã được xử lý đúng theo §13 trong plan file, đảm bảo không có double-spending hay sai lệch dữ liệu trước khi đi vào defense.
> **Tham chiếu chi tiết:** `/Users/mista/.claude/plans/context-my-current-project-enumerated-octopus.md` §13

---

## 0. Pre-flight setup (bắt buộc trước khi test)

### 0.1. Mở 4 cửa sổ terminal song song

| Terminal | Lệnh | Mục đích |
|----------|------|----------|
| 1 | `cd backend && npm run dev` | Backend Express ở port 3001 |
| 2 | `npm run dev` (ở repo root) | Frontend Vite ở port 8080 |
| 3 | `ngrok http 3001` | Tunnel public cho IPN |
| 4 | (rảnh) | Để chạy curl test, query DB |

### 0.2. Cấu hình VNPay merchant portal (BẮT BUỘC, không thay thế cho ngrok)

> 📘 **Quan trọng — đọc trước khi cấu hình:** Portal config và ngrok là **2 việc song song bắt buộc**, KHÔNG phải 2 cách thay thế nhau. Chi tiết: `docs/VNPay-Integration-Workflow.md` §7.
> - **Portal config** (bước này) = nói VNPay biết URL nào để gọi
> - **ngrok** (terminal 3 ở §0.1) = làm cho URL đó reach được từ internet
> - Thiếu một trong hai → IPN không tới → đơn kẹt PENDING.

1. Lấy URL HTTPS từ ngrok terminal (vd: `https://abc123.ngrok-free.app`)
2. Login **đúng portal SIT testing**: https://sandbox.vnpayment.vn/vnpaygw-sit-testing/user/login
   *(Không phải `merchantv2/` — `merchantv2/` là dashboard giao dịch, không phải nơi config IPN URL.)*
3. Sidebar → **Cấu hình IPN URL**
4. Ô "IPN URL" → paste **chính xác** `https://abc123.ngrok-free.app/api/payments/vnpay/ipn` (đầy đủ path)
5. Bấm **Cập nhật** → nhận confirm
6. **Cùng URL đó** phải khớp với `VNPAY_IPN_URL` trong `backend/.env` ở §0.3 dưới đây — hai nơi luôn phải đồng bộ. Mỗi lần restart ngrok → đổi cả hai.

### 0.3. Cấu hình `backend/.env`

> ⚠️ **Bảo mật:** lấy `VNPAY_TMN_CODE` và `VNPAY_SECRET_KEY` trực tiếp từ file PDF gốc của VNPay (`backend/VNPay_sandbox-register-infor/Merchant-TT-VNPAY.pdf` — đã gitignored). **TUYỆT ĐỐI KHÔNG paste hash secret vào tài liệu nào nằm trong git** (không vào file `.md`, không vào commit message, không vào PR description).

```env
VNPAY_TMN_CODE=<TmnCode lấy từ PDF>
VNPAY_SECRET_KEY=<HashSecret lấy từ PDF — không commit>
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:8080/ket-qua-thanh-toan
VNPAY_IPN_URL=https://abc123.ngrok-free.app/api/payments/vnpay/ipn
VNPAY_PAYMENT_EXPIRES_MINUTES=15
```

Restart backend sau khi cập nhật `.env`.

### 0.4. Test card sandbox (NCB)

```
Số thẻ:     9704198526191432198
Tên:        NGUYEN VAN A
Phát hành:  07/15
OTP:        123456
```

### 0.5. Smoke test trước khi vào edge cases

- [ ] **Smoke 1 — Curl health:** `curl https://abc123.ngrok-free.app/api/health` → trả `{ "status": "ok" }`
- [ ] **Smoke 2 — Đặt đơn COD vẫn hoạt động:** đặt 1 đơn COD bình thường → đến trang success → admin marks DELIVERED → email tới
- [ ] **Smoke 3 — Đơn VNPay create-url:** đặt 1 đơn VNPay → thấy redirect tới `sandbox.vnpayment.vn/paymentv2/vpcpay.html` → thanh toán bằng test card → return về `/ket-qua-thanh-toan` thấy success
- [ ] **Smoke 4 — Database state sau smoke 3:** 
  ```sql
  SELECT o.status, p.status, p."transactionId", p."paidAt" 
  FROM "orders" o JOIN "payments" p ON p."orderId" = o.id
  WHERE o.id = '<orderId>';
  ```
  Kết quả: `Order.status = CONFIRMED`, `Payment.status = PAID`, `paidAt` có giá trị.
- [ ] **Smoke 5 — VNPayLog có dòng:**
  ```sql
  SELECT action, "rspCode", "signatureValid" FROM "vnpay_logs"
  ORDER BY "createdAt" DESC LIMIT 5;
  ```
  Có ít nhất 1 dòng `MARKED_PAID` với `signatureValid: true`.

Nếu **bất kỳ smoke test nào fail**, dừng lại debug — không tiếp tục edge cases cho đến khi smoke pass.

---

## 1. Nhóm A — Double-spending / Duplicate Processing 🔴

### A1. IPN replay attack

- [ ] Đặt đơn VNPay, thanh toán xong (đợi IPN xử lý)
- [ ] Mở ngrok dashboard `http://127.0.0.1:4040` → tab "Inspect"
- [ ] Tìm request `GET /api/payments/vnpay/ipn?vnp_*=...` đã thành công, copy URL đầy đủ
- [ ] Paste vào browser address bar → enter (lặp 3 lần)

**Kỳ vọng:**
- Lần đầu (do VNPay gửi): response `{"RspCode":"00","Message":"Confirm Success"}`
- 3 lần replay: response `{"RspCode":"02","Message":"Order already confirmed"}`

**DB verify:**
```sql
SELECT action, COUNT(*) FROM "vnpay_logs"
WHERE "vnpTxnRef" = '<txnRef>' GROUP BY action;
```
Kết quả: 1 row `MARKED_PAID`, 3 rows `DUPLICATE`.

### A2. Concurrent IPN race

- [ ] Reset 1 đơn về PENDING trong DB:
  ```sql
  UPDATE "payments" SET status = 'PENDING', "paidAt" = NULL
  WHERE "orderId" = '<id>';
  UPDATE "orders" SET status = 'PENDING' WHERE id = '<id>';
  ```
- [ ] Lấy URL IPN từ ngrok dashboard, lưu vào shell biến
- [ ] Chạy 5 song song:
  ```bash
  IPN_URL='https://...'
  for i in 1 2 3 4 5; do curl -s "$IPN_URL" & done; wait
  ```

**Kỳ vọng:** đúng 1 response `RspCode 00`, 4 response `RspCode 02`.

**DB verify:** chỉ 1 dòng `MARKED_PAID`, 4 dòng `DUPLICATE`. `Payment.paidAt` chỉ set 1 lần.

### A3. Hai retry payment URL còn sống đồng thời

- [ ] Đặt đơn VNPay, KHÔNG thanh toán
- [ ] Vào `/tai-khoan/don-hang/:orderId`
- [ ] Bấm "Thanh toán lại" → trang VNPay mở → copy URL trang đó (URL #1)
- [ ] Mở tab khác, vào lại order detail, bấm "Thanh toán lại" lần 2 (URL #2)
- [ ] Hoàn tất thanh toán URL #2 trước (test card NCB)
- [ ] Quay lại URL #1, thanh toán

**Kỳ vọng:**
- URL #2 thành công → Payment PAID, Order CONFIRMED
- URL #1 hoàn tất ở VNPay nhưng IPN đến với txnRef cũ → `RspCode 01`
- Trên VNPay merchant portal có 2 giao dịch SUCCESS → **cần admin manual refund cho giao dịch URL #1**

**DB verify:** 
```sql
SELECT "vnpTxnRef", action FROM "vnpay_logs"
ORDER BY "createdAt" DESC LIMIT 4;
```
Có 2 txnRef khác nhau: cái cũ `ORDER_NOT_FOUND`, cái mới `MARKED_PAID`.

### A4. 🚨 KHÁCH HUỶ ĐƠN SAU KHI ĐÃ THANH TOÁN VNPAY (case nguy hiểm nhất)

- [ ] Đặt đơn VNPay
- [ ] Trên trang VNPay sandbox: chọn ngân hàng NCB → nhập thẻ + OTP nhưng **chưa bấm xác nhận cuối cùng**
- [ ] Mở tab thứ 2 → vào order detail → bấm "Huỷ đơn" → confirm
- [ ] Quay lại tab VNPay → bấm xác nhận thanh toán → VNPay trừ tiền + redirect
- [ ] Đợi 5-10 giây cho IPN tới

**Kỳ vọng:**
- `Order.status = CANCELLED` (giữ nguyên)
- `Payment.status = REFUND_PENDING`
- `Order.internalNotes` có dòng: `[VNPAY ...] Khách thanh toán SAU KHI đơn đã huỷ — cần hoàn tiền`
- Trang `/ket-qua-thanh-toan` show "Vẫn đang xác nhận" hoặc "Đơn hàng đã huỷ"
- Stock và voucher vẫn ở trạng thái đã restore (do bước huỷ trước đó)

**DB verify:**
```sql
SELECT o.status as order_status, o."internalNotes", p.status as payment_status
FROM "orders" o JOIN "payments" p ON p."orderId" = o.id
WHERE o.id = '<orderId>';

SELECT action, "rspCode" FROM "vnpay_logs"
WHERE "vnpTxnRef" = '<txnRef>';
-- Expected: action = 'PAID_AFTER_CANCEL', rspCode = '02'
```

### A5. IPN tới sau khi admin manual confirm

- [ ] Stop ngrok (`Ctrl+C`)
- [ ] Đặt đơn VNPay, thanh toán xong → Payment vẫn PENDING (vì IPN không tới)
- [ ] Admin (qua DBeaver) update: `UPDATE "payments" SET status = 'PAID', "paidAt" = NOW() WHERE "orderId" = '<id>'`; và `UPDATE "orders" SET status = 'CONFIRMED' WHERE id = '<id>'`
- [ ] Restart ngrok với URL mới
- [ ] (Tuỳ chọn) Replay IPN từ ngrok dashboard cũ qua curl

**Kỳ vọng:** RspCode 02, không double-confirm, `Payment.paidAt` giữ nguyên thời điểm admin set.

---

## 2. Nhóm B — Amount Tampering 🔴

### B1. Sửa vnp_Amount + giữ chữ ký

- [ ] Sau giao dịch thành công, copy URL IPN từ ngrok
- [ ] Sửa `vnp_Amount=1000000` thành `vnp_Amount=100` (giữ nguyên `vnp_SecureHash`)
- [ ] Replay URL

**Kỳ vọng:** `{"RspCode":"97","Message":"Invalid Checksum"}`

**DB:** VNPayLog `signatureValid: false`, `action: 'INVALID_SIGNATURE'`. Payment không thay đổi.

### B2. Số tiền IPN khớp chữ ký nhưng lệch DB

- [ ] Đặt đơn 1.000.000đ
- [ ] Manually update DB trước khi thanh toán: `UPDATE "payments" SET amount = 999999 WHERE id = '<id>'`
- [ ] Thanh toán bình thường

**Kỳ vọng:** `RspCode 04`, log `AMOUNT_MISMATCH`. Payment giữ nguyên PENDING.

---

## 3. Nhóm C — Stale URL / Expired 🟡

### C1. Payment URL hết hạn 15 phút

- [ ] Tạo URL VNPay (đặt đơn)
- [ ] Đợi 16 phút
- [ ] Click URL

**Kỳ vọng:** VNPay hiển thị "Giao dịch đã quá thời gian xử lý". Đơn vẫn PENDING.

### C2. Bookmark `/ket-qua-thanh-toan` cũ

- [ ] Sau giao dịch thành công, copy URL `/ket-qua-thanh-toan?vnp_*=...`
- [ ] Đóng tab, mở lại sau 1 ngày

**Kỳ vọng:** trang vẫn hiển thị "Thanh toán thành công" cho đơn đã PAID.

---

## 4. Nhóm D — Browser/Network Failure 🟡

### D1. Đóng browser TRƯỚC khi load VNPay
- [ ] Chậm network throttle (Chrome DevTools → Network → Slow 3G), submit checkout, đóng tab khi đang load VNPay

**Kỳ vọng:** Đơn tồn tại ở DB là PENDING; user vào order detail thấy nút "Thanh toán lại".

### D2. Đóng tab giữa chừng VNPay (chưa enter OTP)
- [ ] Trên trang VNPay nhập thẻ, đóng tab trước OTP

**Kỳ vọng:** Payment PENDING, không có VNPayLog.

### D3. Đóng tab sau OTP nhưng trước redirect (CRUCIAL)
- [ ] Enter OTP, **ngay lập tức đóng tab** trước khi thấy redirect

**Kỳ vọng:** sau vài giây, DB có Payment PAID + email đến. IPN xử lý độc lập với browser.

### D4. ngrok tunnel down
- [ ] Stop ngrok khi đặt đơn
- [ ] Thanh toán

**Kỳ vọng:** Trang `/ket-qua-thanh-toan` polling → timeout (10s) → hiển thị "Vẫn đang xác nhận. Vui lòng kiểm tra lại trong **Đơn hàng của tôi** sau ít phút."

### D5. Backend crash mid-transaction
- [ ] (Khó simulate nếu không thay đổi code; có thể thêm `throw new Error('test')` tạm vào IPN handler để demo)

**Kỳ vọng:** VNPay retry IPN sau ít phút; lần sau thành công.

---

## 5. Nhóm E — Stock & Voucher 🟢

### E1. Hai khách mua sản phẩm cuối cùng đồng thời
- [ ] 2 incognito tabs, cùng lúc submit checkout cho sản phẩm stock=1

**Kỳ vọng:** 1 order tạo OK; 1 trả error "Không đủ hàng tồn kho".

### E3. Khách thanh toán VNPay xong rồi huỷ đơn (bình thường)
- [ ] Thanh toán VNPay → đợi IPN xử lý → vào order detail → "Huỷ đơn"

**Kỳ vọng:** Order CANCELLED, Payment REFUND_PENDING, stock + voucher restored. Admin manual transfer money rồi `confirmRefund`.

---

## 6. Nhóm F — Auth & Guest 🟡

### F1. Guest VNPay checkout
- [ ] Logout, đặt đơn VNPay với guestEmail, đóng tab giữa chừng

**Kỳ vọng:** Order tồn tại ở DB; trang `/ket-qua-thanh-toan` hiển thị orderCode + thông báo "Đăng ký tài khoản để theo dõi đơn"; **không có nút "Thanh toán lại" cho guest** (acceptable).

### F2. User A tạo đơn → user B cố retry đơn của A
- [ ] User A đặt đơn, copy `orderId`, logout
- [ ] User B login, gọi:
  ```bash
  curl -X POST https://abc123.ngrok-free.app/api/payments/vnpay/create-url \
    -H "Authorization: Bearer $B_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"orderId":"<A orderId>"}'
  ```

**Kỳ vọng:** HTTP 404 với message "Không tìm thấy đơn hàng" (không leak existence).

### F3. JWT hết hạn lúc đang ở `/ket-qua-thanh-toan`
- [ ] Tạm rút ngắn JWT_EXPIRES_IN còn `60s` trong .env, restart backend
- [ ] Đặt đơn, thanh toán, để page idle ~70s

**Kỳ vọng:** trang result vẫn show; click "Xem đơn hàng" trigger refresh token tự động qua apiClient interceptor.

---

## 7. Nhóm G — Misuse / Wrong Method 🟢

### G1. Gửi orderId của đơn COD vào /vnpay/create-url
- [ ] Đặt đơn COD, copy orderId
- [ ] `curl -X POST .../api/payments/vnpay/create-url -d '{"orderId":"<COD orderId>"}'`

**Kỳ vọng:** HTTP 400 "Đơn hàng này không sử dụng phương thức thanh toán VNPay".

### G2. Đơn đã PAID gọi lại /vnpay/create-url
**Kỳ vọng:** HTTP 400 "Đơn hàng đã được thanh toán".

### G3. Đơn CANCELLED gọi /vnpay/create-url
**Kỳ vọng:** HTTP 400 "Đơn hàng đã được xử lý, không thể tạo URL thanh toán".

---

## 8. Nhóm H — VNPay Response Code Variety 🟡

### H1. ResponseCode 24 (khách huỷ giao dịch)
- [ ] Trên trang VNPay sandbox bấm "Huỷ giao dịch"

**Kỳ vọng:** trang result hiển thị "Khách hàng đã huỷ giao dịch"; Payment FAILED; nút "Thanh toán lại" hiện ra.

### H2. ResponseCode 51/65/75 (insufficient funds / over limit / bank maintenance)
- Khó simulate trên sandbox; có thể skip nếu reviewer không hỏi.

### H3. ResponseCode 07 (suspicious)
- Khó simulate trên sandbox; chỉ document case này trong defense doc.

### H4. ResponseCode '00' nhưng TransactionStatus ≠ '00'
- Khó simulate trên sandbox; chỉ document.

---

## 9. Nhóm I — Misc 🟢

### I1. Email service down
- [ ] Set `SMTP_HOST=invalid` trong .env, restart backend
- [ ] Đặt đơn VNPay, thanh toán

**Kỳ vọng:** Payment vẫn PAID, log warning ở backend console, response IPN vẫn `RspCode 00`.

### I3. (Tuỳ chọn — out of VNPay scope) Admin set DELIVERED đơn VNPay PENDING
- [ ] Admin transition đơn PENDING + Payment VNPAY PENDING → DELIVERED

**Quan sát:** Payment hiện tại auto-PAID khi DELIVERED. Đây là **lỗ hổng có sẵn từ trước, không do VNPay tích hợp gây ra** — flag là follow-up sprint.

---

## 10. Useful DB queries (cho debug khi cần)

```sql
-- Xem flow của 1 đơn từ tạo tới IPN
SELECT
  o."orderCode",
  o.status      AS order_status,
  o."internalNotes",
  p.method,
  p.status      AS payment_status,
  p."transactionId",
  p."paidAt",
  p."refundedAt",
  l.endpoint, l.action, l."rspCode", l."signatureValid", l."createdAt"
FROM "orders" o
LEFT JOIN "payments" p ON p."orderId" = o.id
LEFT JOIN "vnpay_logs" l ON l."paymentId" = p.id
WHERE o."orderCode" = 'ORD-...'
ORDER BY l."createdAt";

-- Đơn đang chờ admin xử lý refund
SELECT o."orderCode", o."internalNotes", p.amount, p."transactionId", p."updatedAt"
FROM "orders" o JOIN "payments" p ON p."orderId" = o.id
WHERE p.status = 'REFUND_PENDING'
ORDER BY p."updatedAt" DESC;

-- Cảnh báo signature failures (potential fraud)
SELECT "vnpTxnRef", "createdAt", "rawQuery"
FROM "vnpay_logs"
WHERE "signatureValid" = false
ORDER BY "createdAt" DESC LIMIT 20;

-- Phân bố actions theo loại
SELECT action, endpoint, COUNT(*) FROM "vnpay_logs"
GROUP BY action, endpoint
ORDER BY action;

-- Đơn VNPay đang PENDING quá 15 phút (orphaned candidates)
SELECT o."orderCode", o."createdAt", p."transactionId"
FROM "orders" o JOIN "payments" p ON p."orderId" = o.id
WHERE p.method = 'VNPAY'
  AND p.status = 'PENDING'
  AND o.status = 'PENDING'
  AND o."createdAt" < NOW() - INTERVAL '15 minutes'
ORDER BY o."createdAt";
```

---

## 11. Checklist trạng thái — đánh dấu khi hoàn thành tất cả

```
[ ] Smoke 1-5 (pre-flight)
[ ] A1 — IPN replay
[ ] A2 — Concurrent IPN race
[ ] A3 — Two retry URLs alive
[ ] A4 — Cancel-then-paid (CRITICAL)
[ ] A5 — IPN sau manual confirm
[ ] B1 — Tampered amount + sig
[ ] B2 — DB tampered amount
[ ] C1 — Expired URL 15 min
[ ] C2 — Bookmarked return URL
[ ] D1 — Close before VNPay
[ ] D2 — Close mid-OTP
[ ] D3 — Close after OTP
[ ] D4 — ngrok down
[ ] E1 — Concurrent stock
[ ] E3 — Cancel after VNPay paid
[ ] F1 — Guest VNPay
[ ] F2 — Cross-user retry
[ ] F3 — JWT expire
[ ] G1 — COD orderId vào VNPay
[ ] G2 — PAID orderId vào VNPay
[ ] G3 — CANCELLED orderId vào VNPay
[ ] H1 — VNPay code 24 (cancel)
[ ] I1 — Email down (graceful)
```

Khi tất cả các ô đã ✅, hệ thống VNPay sẵn sàng cho defense.

---

## Tham chiếu

- Plan đầy đủ: `/Users/mista/.claude/plans/context-my-current-project-enumerated-octopus.md`
- Tài liệu nghiệp vụ: `docs/VNPay-Integration-Workflow.md`
- VNPay official: https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
- vnpay npm package: https://vnpay.js.org/

---

## Appendix A — Triển khai backend lên Render free tier (cho defense day)

> Mục này dùng khi bạn đã sẵn sàng demo defense và muốn URL **vĩnh viễn ổn định**, không phụ thuộc ngrok rotate URL. Nên thực hiện 1-2 tuần trước defense để có thời gian test thật trên môi trường deployed.

### A.1. Tại sao deploy thay vì tiếp tục ngrok?

| Yếu tố | ngrok free | Render free |
|--------|-----------|-------------|
| URL đổi khi restart? | Có | Không (vĩnh viễn) |
| Phải update VNPay portal mỗi session? | Có | Không (set 1 lần) |
| Backend phải chạy trên máy bạn? | Có | Không (Render host) |
| Sleep khi không có request? | (không) | Có sau 15 phút (cold start ~30s lần đầu) |
| Phù hợp defense? | ⚠️ rủi ro nếu Wi-Fi/máy lỗi | ✅ stable |

### A.2. Các bước deploy

1. **Push backend lên GitHub** (nếu chưa):
   ```bash
   cd /Users/mista/src/linea-accessorize-jewelry
   git status
   # Đảm bảo `.env` (chứa secret) bị gitignored — đã có sẵn trong backend/.gitignore
   git add backend src docs
   git commit -m "feat(backend): VNPay integration"
   git push origin main
   ```

2. **Tạo Render Web Service:**
   - Login https://render.com → New → Web Service → Connect GitHub repo
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build && npx prisma generate && npx prisma migrate deploy`
   - **Start Command:** `node dist/index.js`
   - **Plan:** Free

3. **Add environment variables** (Render dashboard → Environment):
   ```
   DATABASE_URL              = (Neon connection string — same as local .env)
   JWT_SECRET                = (same as local)
   JWT_REFRESH_SECRET        = (same as local)
   JWT_EXPIRES_IN            = 15m
   JWT_REFRESH_EXPIRES_IN    = 7d
   PORT                      = 10000  ⚠️ Render bind đến 10000 không phải 3001
   NODE_ENV                  = production
   CORS_ORIGIN               = https://<frontend-deployed-url>  (sẽ điền sau khi deploy frontend)
   FRONTEND_URL              = https://<frontend-deployed-url>
   SMTP_*                    = (giữ giá trị Gmail SMTP hiện tại)
   CLOUDINARY_*              = (giữ giá trị hiện tại)
   VNPAY_TMN_CODE            = ISXLNG2G
   VNPAY_SECRET_KEY          = (lấy từ PDF, không commit)
   VNPAY_URL                 = https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
   VNPAY_RETURN_URL          = https://<frontend-deployed-url>/ket-qua-thanh-toan
   VNPAY_IPN_URL             = https://<render-backend-url>.onrender.com/api/payments/vnpay/ipn
   VNPAY_PAYMENT_EXPIRES_MINUTES = 15
   ```

4. **Deploy** → Render build và start. Đợi log thấy `Server listening on :10000`.

5. **Verify health:** `curl https://<render-backend-url>.onrender.com/api/health` → `{"status":"ok"}`.

6. **Cập nhật VNPay portal:**
   - Vào https://sandbox.vnpayment.vn/vnpaygw-sit-testing/ipn
   - Đổi IPN URL: `https://<render-backend-url>.onrender.com/api/payments/vnpay/ipn`
   - Cập nhật

7. **Deploy frontend lên Vercel:**
   - https://vercel.com/new → import GitHub repo (root, không phải backend folder)
   - Vercel tự detect Vite
   - Add env var: `VITE_API_URL = https://<render-backend-url>.onrender.com`
   - Deploy → URL như `https://linea-accessorize-jewelry.vercel.app`

8. **Quay lại Render**, cập nhật `CORS_ORIGIN`, `FRONTEND_URL`, `VNPAY_RETURN_URL` với URL Vercel. Render auto-redeploy khi env thay đổi.

9. **Test E2E trên deployed URLs:** chạy lại Smoke 1-5 từ §0.5 nhưng thay localhost bằng URLs deployed. Confirm IPN tới (kiểm tra Render logs).

### A.3. Giữ Render awake để tránh cold start trong demo

Render free sleep sau 15 phút inactive. Có 2 cách giữ awake:

- **UptimeRobot (free):** đăng ký https://uptimerobot.com → tạo HTTP monitor pinging `https://<render-url>.onrender.com/api/health` mỗi 5 phút.
- **Hoặc thủ công:** trước demo 5 phút, mở `https://<render-url>.onrender.com/api/health` trong browser để wake.

### A.4. Rollback về dev mode (nếu cần)

Render và Vercel deploy không ảnh hưởng local dev. Bạn vẫn có thể chạy `npm run dev` ở backend + frontend như bình thường. Chỉ khi cần demo trên deployed URLs thì mới truy cập Vercel/Render URLs.

---

## Appendix B — Câu trả lời nhanh cho các thắc mắc thường gặp

**Q: Tôi đã config IPN URL trong VNPay portal rồi, sao IPN vẫn không tới?**
- Check 1: URL trong portal có **đúng** với URL ngrok hiện tại không? ngrok đổi URL mỗi restart.
- Check 2: ngrok có còn chạy không? Mở `http://127.0.0.1:4040` để xác nhận.
- Check 3: Backend có đang chạy ở port 3001 không?
- Check 4: `VNPAY_IPN_URL` trong `.env` có khớp portal không?
- Check 5: Path đầy đủ — phải là `/api/payments/vnpay/ipn`, không phải `/api/payments/vnpay/callback`.

**Q: Tôi không có domain, làm sao dùng Cloudflare Tunnel?**
- Mua domain `.xyz` ~30k VND/năm tại Namecheap, Porkbun.
- Hoặc dùng `trycloudflare.com` (free, nhưng URL rotate giống ngrok).
- Đơn giản hơn: bỏ Cloudflare, dùng Render free (Appendix A).

**Q: Render có miễn phí mãi không?**
- Web service free 750 giờ/tháng, sleep sau 15 phút inactive (cold start). Đủ cho capstone defense.
- Nếu hết hạn miễn phí → service ngừng, không tự thu phí.
