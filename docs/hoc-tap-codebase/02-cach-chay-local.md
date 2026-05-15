# 02 — Cách chạy local

> 🎯 **Mục tiêu:** Setup project chạy local 5 phút để demo cố vấn.

---

## ⏱️ Prerequisite

```
[Cần cài sẵn]
- Node.js 18+         (https://nodejs.org)
- PostgreSQL 14+      (hoặc dùng Neon Cloud — free)
- Git                 
- ngrok (optional)    cho test VNPay IPN
```

Check version:
```bash
node --version       # v18.x.x+
npm --version        # 9.x.x+
psql --version       # 14+
```

---

## 🚀 Phần 1 — Setup Backend

### Step 1: Install dependencies

```bash
cd backend
npm install
```

### Step 2: Tạo `.env`

```bash
cp .env.example .env
```

Edit `.env`:
```bash
PORT=3001
NODE_ENV=development

# Database (Neon Cloud or local Postgres)
DATABASE_URL="postgresql://user:pass@localhost:5432/linea_jewelry"
DIRECT_URL="postgresql://user:pass@localhost:5432/linea_jewelry"

# JWT secrets (sinh random, không bao giờ commit)
JWT_SECRET="your-secret-256-bit-long"
JWT_REFRESH_SECRET="another-secret-256-bit-long"
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS — frontend URL
CORS_ORIGIN=http://localhost:8080

# SMTP (để '' nếu chưa setup → dùng Ethereal test)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your-app-password           # NOT regular password — generate App Password
SMTP_FROM="Linea Jewelry <noreply@linea.com>"

# VNPay sandbox
VNPAY_TMN_CODE=XXXXXXXXX
VNPAY_SECRET_KEY=XXXXXXXXX
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:8080/ket-qua-thanh-toan
VNPAY_IPN_URL=                        # Để trống lúc dev, hoặc ngrok URL

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-name
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx

FRONTEND_URL=http://localhost:8080
RETURN_WINDOW_DAYS=7
```

### Step 3: Migrate DB

```bash
npm run prisma:migrate
# → Apply 18 migrations
# → Sinh @prisma/client với types
```

### Step 4: Seed data ban đầu

```bash
npm run prisma:seed
# → Tạo admin user (email: admin@linea.com / pass: admin123)
# → Tạo categories mẫu (nhẫn, vòng, ...)
# → Tạo products demo
```

### Step 5: Start backend

```bash
npm run dev
# → Server running on http://localhost:3001
```

Test:
```bash
curl http://localhost:3001/api/health
# → {"status":"ok","timestamp":"..."}
```

---

## 🎨 Phần 2 — Setup Frontend

### Step 1: Install

```bash
cd ../  # Quay về root
npm install
```

### Step 2: Tạo `.env`

```bash
cp .env.example .env
```

Edit:
```bash
VITE_API_URL=http://localhost:3001
VITE_APP_NAME="Linea Jewelry"
```

🔑 **Lưu ý:** Vite chỉ expose env có prefix `VITE_*` ra client.

### Step 3: Start frontend

```bash
npm run dev
# → http://localhost:8080
```

---

## 🌐 Phần 3 — ngrok cho VNPay IPN

VNPay cần URL **public HTTPS** để gọi IPN. Local dev:

```bash
# Cài ngrok
brew install ngrok       # Mac
# hoặc tải từ ngrok.com

# Tunnel port 3001
ngrok http 3001
# → https://abc123.ngrok.io
```

Update `.env`:
```bash
VNPAY_IPN_URL=https://abc123.ngrok.io/api/payments/vnpay/ipn
```

Đăng ký URL này trong VNPay merchant portal:
https://sandbox.vnpayment.vn/vnpaygw-sit-testing/ipn

---

## 🧪 Phần 4 — Test flow đầy đủ

### Test 1: Sign up + Verify email

```bash
# 1. Mở http://localhost:8080/dang-ky
# 2. Đăng ký với email thật
# 3. Check email → click verify link
# 4. Login → vào /tai-khoan
```

### Test 2: Đặt hàng COD

```bash
# 1. Mở homepage, click sản phẩm
# 2. Add to cart
# 3. /thanh-toan → fill form → COD
# 4. Đặt hàng → /xac-nhan-don-hang/:id
# 5. Check email confirmation
```

### Test 3: VNPay payment

```bash
# 1. Đặt hàng với VNPay
# 2. Redirect VNPay sandbox
# 3. Dùng thẻ test:
#    Ngân hàng: NCB
#    Số thẻ: 9704198526191432198
#    Tên: NGUYEN VAN A
#    Date: 07/15
#    OTP: 123456
# 4. Sandbox redirect về /ket-qua-thanh-toan
# 5. Check admin panel → /quan-tri/don-hang → order CONFIRMED
```

### Test 4: Admin panel

```bash
# 1. Login admin@linea.com / admin123
# 2. /quan-tri (auto vì role=ADMIN)
# 3. Xem dashboard, sản phẩm, đơn hàng
```

---

## 🐛 Phần 5 — Common issues

### "Cannot connect to database"
- Check `DATABASE_URL` đúng chưa.
- Postgres đang chạy chưa: `pg_isready`.
- Neon Cloud: check connection limit.

### "CORS error" ở browser
- `CORS_ORIGIN` trong backend phải match frontend URL chính xác.
- Browser cache có thể giữ CORS cũ — hard refresh `Cmd+Shift+R`.

### "Token expired" sau 15 phút
- Đúng! Access token 15m. Frontend sẽ tự refresh.
- Nếu vẫn lỗi, check `withCredentials: true` ở apiClient.

### Email không gửi
- Gmail App Password đúng chưa (KHÔNG dùng password thường).
- Check spam folder.
- Fallback: bỏ trống `SMTP_*` → dùng Ethereal test (link preview trong console).

### VNPay IPN không nhận
- Check ngrok tunnel còn active.
- Check URL đã đăng ký trong VNPay portal.
- Check log VNPayLog trong DB.

---

## 🛠️ Phần 6 — Commands cheatsheet

### Backend
```bash
npm run dev                    # Dev mode hot reload
npm run build                  # Compile to dist/
npm run start                  # Run compiled

npm run prisma:generate        # Sinh client từ schema
npm run prisma:migrate         # Apply migrations
npm run prisma:migrate:reset   # ⚠️ XOÁ DB và migrate lại
npm run prisma:studio          # GUI xem DB (localhost:5555)
npm run prisma:seed            # Seed data ban đầu
```

### Frontend
```bash
npm run dev                    # Vite dev server (8080)
npm run build                  # Production build
npm run build:dev              # Dev mode build
npm run lint                   # ESLint
npm run preview                # Preview production build
```

---

## 📌 Tóm tắt 3 ý chính

1. **2 terminal**: 1 cho backend (`backend/`), 1 cho frontend (root).
2. **Backend port 3001, Frontend port 8080** — `CORS_ORIGIN` phải match.
3. **VNPay cần ngrok** vì IPN gọi từ ngoài Internet.

---

## ❓ Q&A cố vấn (5 câu)

### 1. "Em demo project thế nào nếu mất mạng?"

> 3 plan:
> 1. **Local Postgres** — không cần Neon Cloud.
> 2. **Pre-recorded video** demo các flow chính.
> 3. **Slide screenshots** kèm giải thích bằng lời.

### 2. "Tại sao port 8080 cho frontend và 3001 cho backend?"

> Convention:
> - **3001** quen thuộc cho Express dev.
> - **8080** Vite default cũ (em giữ).
>
> Production cùng domain → reverse proxy route `/api/*` → backend, mọi thứ khác → frontend static.

### 3. "Sao em không dùng Docker?"

> Capstone đơn giản, em chạy native Node + Postgres.
>
> Plan production: Docker container cho backend, Postgres managed (Neon).

### 4. "Có script setup tự động không?"

> Hiện tại CHƯA. Plan: `npm run setup` script chạy:
> 1. Install deps.
> 2. Copy `.env.example` → `.env`.
> 3. Migrate + seed.
> 4. Print "Open http://localhost:8080".

### 5. "Em test browser nào?"

> Chrome dev. Production sẽ test:
> - Chrome (Chromium-based).
> - Safari.
> - Firefox.
> - Mobile Chrome iOS/Android.
>
> Capstone chỉ Chrome đủ.

---

> Setup xong, đọc tiếp [`10-frontend-react-vite.md`](./10-frontend-react-vite.md)
