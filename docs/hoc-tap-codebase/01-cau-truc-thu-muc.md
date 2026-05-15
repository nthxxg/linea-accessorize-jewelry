# 01 — Cấu trúc thư mục

> 🎯 **Mục tiêu file này:** Sau khi đọc xong, bạn nhìn vào VS Code biết NGAY mỗi folder để làm gì, file nào nằm ở đâu. Khi cố vấn hỏi "code đó ở đâu?", bạn mở thẳng folder đúng.

---

## ⏱️ 5 phút hiểu nhanh

```
linea-accessorize-jewelry/
│
├── 📁 backend/   ← Backend Express + Prisma (port 3001)
├── 📁 src/        ← Frontend React (port 8080)
├── 📁 docs/       ← Documentation
├── 📁 public/     ← Static assets (favicon)
└── 📁 (root)     ← Config files (vite, tailwind, tsconfig)
```

🔑 **2 entry point quan trọng nhất:**
- `src/main.tsx` — Frontend khởi đầu (render `<App />`)
- `backend/src/index.ts` — Backend khởi đầu (`app.listen()`)

---

## 🌳 Cây thư mục đầy đủ

### Root level (config files)

```
linea-accessorize-jewelry/
├── package.json              ← Frontend deps (vite, react, axios, ...)
├── package-lock.json         ← Locked versions (commit vào git)
├── vite.config.ts            ← Vite build tool config (port 8080, alias @/)
├── tailwind.config.ts        ← Tailwind theme (font, color, animation)
├── postcss.config.js         ← PostCSS plugins (autoprefixer, tailwindcss)
├── tsconfig.json             ← TypeScript config (alias @/, strict)
├── tsconfig.app.json         ← TS config cho app code (src/)
├── tsconfig.node.json        ← TS config cho node code (vite.config.ts)
├── eslint.config.js          ← ESLint rules
├── vitest.config.ts          ← Unit test framework
├── components.json           ← shadcn/ui config (path, style, ...)
├── index.html                ← HTML template (Vite inject script)
├── .env                      ← Local env (KHÔNG commit) — VITE_API_URL=...
├── .env.example              ← Template env để team copy
├── .gitignore                ← Git ignore (node_modules, dist, .env)
├── README.md                 ← Project README
└── CLAUDE.md                 ← AI guidance file (rules cho Claude)
```

> 💡 **Tại sao có nhiều `tsconfig.*.json`?** TypeScript có **project references** — chia config thành nhiều file cho từng môi trường. `tsconfig.app.json` build code chạy ở browser, `tsconfig.node.json` build code chạy ở Node (Vite config).

---

## 📂 `src/` — Frontend code

```
src/
├── App.tsx                   ← Root component + routing (193 dòng)
├── main.tsx                  ← Entry: ReactDOM.createRoot(...).render(<App />)
├── index.css                 ← Global CSS + Tailwind layers + theme vars
├── vite-env.d.ts             ← Vite TS type declarations
│
├── 📁 assets/                ← Static images, fonts, icons
│
├── 📁 components/            ← Reusable components (19 thư mục)
│   ├── about/                ← About page sections
│   ├── account/              ← Account/profile components
│   ├── address/              ← Address management components
│   ├── admin/                ← Admin dashboard components
│   ├── auth/                 ← Auth forms + route guards
│   │   ├── AdminRoute.tsx    ← Reject CUSTOMER role
│   │   ├── GuestRoute.tsx    ← Reject if logged in
│   │   ├── ProtectedRoute.tsx ← Reject guest
│   │   ├── resetpassword-form.tsx
│   │   ├── signin-form.tsx
│   │   └── signup-form.tsx
│   ├── category/             ← Product listing components
│   ├── content/              ← Homepage content sections
│   ├── footer/               ← Footer
│   ├── header/               ← Navigation, search, cart icon
│   ├── product/              ← Product detail components
│   │   ├── DiscountBadge.tsx
│   │   ├── ImageZoom.tsx
│   │   ├── MaterialSwatchRow.tsx
│   │   ├── PriceDisplay.tsx
│   │   ├── ProductDescription.tsx
│   │   ├── ProductImageGallery.tsx
│   │   ├── ProductInfo.tsx
│   │   ├── RelatedProductsGrid.tsx
│   │   ├── ReportReviewDialog.tsx
│   │   ├── ReviewProduct.tsx
│   │   └── SizeChartDialog.tsx
│   ├── ui/                   ← 49 shadcn/ui primitives (button, dialog, ...)
│   ├── DevHealthCheck.tsx    ← Dev-only health indicator
│   ├── NavLink.tsx           ← Custom NavLink wrapper
│   ├── OrderStatusTimeline.tsx ← Timeline UI
│   ├── ScrollToTop.tsx       ← Scroll khi đổi route
│   ├── ThemeProvider.tsx     ← next-themes wrapper
│   └── ThemeToggle.tsx       ← Dark mode toggle button
│
├── 📁 config/                ← Cấu hình ứng dụng
│   ├── env.ts                ← Đọc import.meta.env.VITE_*
│   └── permissions.ts        ← Role-based permission mapping
│
├── 📁 constants/             ← App-wide constants (limit, default values)
│
├── 📁 data/                  ← Static data / fixtures
│
├── 📁 hooks/                 ← React Query hooks + utility hooks
│   ├── useAccountQueries.ts   ← user profile, addresses, orders
│   ├── useAdminQueries.ts     ← Admin operations
│   ├── useCartSync.ts         ← Sync cart with server on login
│   ├── useInViewAnimation.ts  ← Intersection observer
│   ├── useLogout.ts           ← Wrap logout action
│   ├── useNotificationQueries.ts
│   ├── usePermission.ts       ← Check permission helper
│   ├── useProductQueries.ts   ← Products, categories, materials
│   ├── useProvinces.ts        ← VN province/district/ward
│   ├── useReviewQueries.ts
│   ├── useWishlistQueries.ts
│   └── use-mobile.tsx         ← Detect mobile viewport
│
├── 📁 i18n/                  ← i18next configuration
│
├── 📁 lib/                   ← Utility functions
│   ├── jwt.ts                ← Decode JWT expiry (client-side)
│   ├── price.ts              ← Format VND (1,000,000đ)
│   ├── cartSelfHeal.ts       ← Re-validate cart against server
│   └── utils.ts              ← cn() helper (Tailwind merge)
│
├── 📁 locales/               ← Translation JSON (vi, en)
│
├── 📁 pages/                 ← 21 trang public/customer + admin sub
│   ├── about/                ← /gioi-thieu/*
│   │   ├── CustomerCare.tsx
│   │   ├── FAQ.tsx
│   │   ├── OurStory.tsx
│   │   ├── ShoppingGuide.tsx
│   │   ├── SizeGuide.tsx
│   │   ├── StoreLocator.tsx
│   │   └── Sustainability.tsx
│   ├── account/              ← /tai-khoan/* (protected)
│   │   ├── AccountDashboard.tsx
│   │   ├── AccountLayout.tsx
│   │   ├── ChangePassword.tsx
│   │   ├── EditProfile.tsx
│   │   ├── ManageAddresses.tsx
│   │   ├── OrderDetail.tsx
│   │   └── OrderHistory.tsx
│   ├── admin/                ← /quan-tri/* (admin/staff only)
│   │   ├── AdminAuditLogs.tsx
│   │   ├── AdminCategories.tsx
│   │   ├── AdminContent.tsx
│   │   ├── AdminCustomerDetail.tsx
│   │   ├── AdminCustomers.tsx
│   │   ├── AdminDashboard.tsx
│   │   ├── AdminInventory.tsx
│   │   ├── AdminLayout.tsx
│   │   ├── AdminMarketing.tsx
│   │   ├── AdminOrderDetail.tsx
│   │   ├── AdminOrders.tsx
│   │   ├── AdminProductForm.tsx
│   │   ├── AdminProducts.tsx
│   │   ├── AdminReports.tsx
│   │   ├── AdminReturnRequestDetail.tsx
│   │   ├── AdminReturnRequests.tsx
│   │   ├── AdminStaff.tsx
│   │   ├── AdminSuppliers.tsx
│   │   ├── AdminSystemSettings.tsx
│   │   ├── AdminVNPayLogs.tsx
│   │   └── AdminVouchers.tsx
│   ├── Blog.tsx
│   ├── BlogDetail.tsx
│   ├── Cart.tsx
│   ├── Category.tsx          ← /danh-muc/:category
│   ├── Checkout.tsx          ← /thanh-toan
│   ├── Compare.tsx
│   ├── Coupons.tsx
│   ├── Index.tsx             ← / (homepage)
│   ├── NotFound.tsx          ← 404
│   ├── Notifications.tsx
│   ├── OrderConfirmation.tsx
│   ├── PaymentResult.tsx     ← /ket-qua-thanh-toan (VNPay return)
│   ├── PrivacyPolicy.tsx
│   ├── ProductDetail.tsx     ← /san-pham/:productId
│   ├── Promotions.tsx
│   ├── ResetPassWord.tsx
│   ├── SearchResults.tsx
│   ├── SignInPage.tsx        ← /dang-nhap (guest only)
│   ├── SignUpPage.tsx        ← /dang-ky (guest only)
│   ├── TermsOfService.tsx
│   ├── VerifyEmail.tsx       ← /xac-thuc-email?token=xxx
│   └── Wishlist.tsx
│
├── 📁 services/              ← API service layer (15 file)
│   ├── apiClient.ts          ← 🔑 Axios instance + interceptors
│   ├── addressService.ts
│   ├── adminService.ts       ← All admin CRUD
│   ├── authService.ts        ← signin, signup, refresh, ...
│   ├── blogService.ts
│   ├── cartService.ts        ← Server cart sync
│   ├── cloudinaryUpload.ts   ← Direct upload Cloudinary
│   ├── healthService.ts      ← Backend ping
│   ├── notificationService.ts
│   ├── orderService.ts       ← createOrder, cancelOrder, voucher
│   ├── paymentService.ts     ← VNPay URL, verify return
│   ├── productService.ts     ← Products, categories
│   ├── reviewService.ts
│   ├── userService.ts        ← Profile update
│   └── wishlistService.ts
│
├── 📁 stores/                ← Zustand state stores
│   ├── authStore.ts          ← 🔑 User auth + session
│   ├── cartStore.ts          ← 🔑 Shopping cart + persist
│   └── userStore.ts          ← User preferences
│
├── 📁 test/                  ← Unit tests (vitest)
│
├── 📁 types/                 ← TypeScript types/interfaces
│   └── api.types.ts          ← Response types (User, Order, Product, ...)
│
└── 📁 validations/           ← Zod schemas (form validation)
```

---

## 🎯 Quy ước đặt tên file frontend

| Loại file | Convention | Ví dụ |
|-----------|-----------|--------|
| Component | `PascalCase.tsx` | `ProductCard.tsx`, `Header.tsx` |
| shadcn/ui | `kebab-case.tsx` | `button.tsx`, `alert-dialog.tsx` |
| Hook | `camelCase.ts` prefix `use` | `useProduct.ts`, `useCartSync.ts` |
| Service | `camelCase.ts` suffix `Service` | `authService.ts`, `productService.ts` |
| Store | `camelCase.ts` suffix `Store` | `authStore.ts`, `cartStore.ts` |
| Type | `camelCase.ts` | `api.types.ts` |
| Page | `PascalCase.tsx` | `Checkout.tsx`, `ProductDetail.tsx` |

🔑 **Đặc biệt:** Auth form trong `components/auth/` dùng `kebab-case` (`signin-form.tsx`) vì follow theo style shadcn/ui.

---

## 📂 `backend/` — Backend code

```
backend/
├── package.json              ← Backend deps (express, prisma, ...)
├── tsconfig.json             ← TypeScript config
├── .env                      ← Backend env (DATABASE_URL, JWT_SECRET, VNPAY_*)
├── .env.example              ← Template
│
├── 📁 prisma/                ← Database layer
│   ├── schema.prisma         ← 🔑 36 model, 13 enum (860 dòng)
│   ├── seed.ts               ← Initial data (admin user, sample products)
│   ├── seed-email-templates.ts ← Email template seeds
│   └── migrations/           ← 18 migration folders
│       ├── 20260401000000_init/
│       ├── 20260403000000_migrate_material_size_to_product_scoped/
│       ├── 20260405121328_add_order_fk_to_inventory_and_stock_check/
│       ├── 20260405122416_add_cost_price_to_order_item/
│       ├── 20260408231434_add_address_location_codes/
│       ├── 20260409083340_add_delivered_at_to_order/
│       ├── 20260413072343_guest_checkout/
│       ├── 20260423013958_add_grn_confirmed_by/
│       ├── 20260423065711_add_grn_reject_fields/
│       ├── 20260425073519_add_grn_received_quantity/
│       ├── 20260425133848_add_material_id_to_product_image/
│       ├── 20260504131531_extend_cancel_payment_refund/
│       ├── 20260505000000_add_order_item_product_slug/
│       ├── 20260506115103_add_guest_email_index/
│       ├── 20260506150905_add_voucher_is_public/
│       ├── 20260510021852_add_vnpay_log/
│       ├── 20260512120659_add_return_status_history/
│       └── migration_lock.toml
│
├── 📁 src/
│   ├── index.ts              ← Entry point (initMailer + app.listen)
│   ├── app.ts                ← 🔑 Express app setup (middleware + mount routes)
│   │
│   ├── 📁 config/            ← Cấu hình
│   │   ├── env.ts            ← Đọc process.env.*
│   │   ├── cors.ts           ← CORS options
│   │   └── database.ts       ← Prisma client singleton
│   │
│   ├── 📁 routes/            ← 25 file định nghĩa URL + middleware
│   │   ├── authRoute.ts      ← /api/auth/*
│   │   ├── productRoute.ts   ← /api/products/*
│   │   ├── categoryRoute.ts  ← /api/categories/*
│   │   ├── cartRoute.ts      ← /api/cart/*
│   │   ├── wishlistRoute.ts
│   │   ├── orderRoute.ts     ← /api/orders/*
│   │   ├── paymentRoute.ts   ← /api/payments/*
│   │   ├── reviewRoute.ts
│   │   ├── voucherRoute.ts
│   │   ├── userRoute.ts
│   │   ├── notificationRoute.ts
│   │   ├── inventoryRoute.ts
│   │   ├── reportRoute.ts
│   │   ├── bannerRoute.ts
│   │   ├── systemSettingRoute.ts
│   │   ├── supplierRoute.ts
│   │   ├── auditLogRoute.ts
│   │   ├── emailTemplateRoute.ts
│   │   ├── returnRoute.ts
│   │   ├── grnRoute.ts
│   │   ├── blogRoute.ts
│   │   ├── materialRoute.ts
│   │   ├── sizeRoute.ts
│   │   ├── variantRoute.ts
│   │   └── vnpayLogRoute.ts
│   │
│   ├── 📁 controllers/       ← 26 file (1 per domain) — HTTP layer
│   │   ├── authController.ts  ← signup, signin, logout, refresh, ...
│   │   ├── productController.ts
│   │   ├── ... (24 file khác)
│   │   └── voucherController.ts
│   │
│   ├── 📁 services/          ← 26 file (1 per domain) — Business logic + Prisma
│   │   ├── authService.ts     ← hashPassword, issueTokens, ...
│   │   ├── orderService.ts    ← 🔑 createOrder transaction
│   │   ├── paymentService.ts  ← 🔑 createVNPayUrl, handleVNPayIpn
│   │   ├── emailService.ts    ← initMailer, sendEmail, sendTemplateEmail
│   │   ├── ... (22 file khác)
│   │   └── voucherService.ts
│   │
│   ├── 📁 middlewares/       ← 7 file
│   │   ├── auth.ts            ← verifyToken, optionalAuth
│   │   ├── authorize.ts       ← authorize('ADMIN', 'STAFF')
│   │   ├── validate.ts        ← Zod schema validation
│   │   ├── rateLimiter.ts     ← signin 10/15min, email 3/15min
│   │   ├── auditLogger.ts     ← Log mọi POST/PUT/PATCH/DELETE
│   │   ├── upload.ts          ← Multer file upload
│   │   └── errorHandler.ts    ← Global error catcher
│   │
│   ├── 📁 utils/             ← Helper functions
│   │   ├── jwt.ts             ← jwt.sign, jwt.verify
│   │   ├── hash.ts            ← bcrypt hashPassword, comparePassword
│   │   ├── ApiError.ts        ← Custom Error class
│   │   ├── tokenGenerator.ts  ← crypto.randomBytes
│   │   ├── pagination.ts      ← {data, total, page, limit}
│   │   ├── pricing.ts         ← computeSubtotal, applyVoucher
│   │   ├── orderCode.ts       ← Generate ORD-YYYYMMDD-XXX
│   │   ├── vnpayClient.ts     ← VNPay SDK singleton
│   │   ├── generateVnpTxnRef.ts
│   │   └── emailTemplates.ts  ← Template HTML/text
│   │
│   ├── 📁 types/             ← Type definitions
│   │
│   └── 📁 validations/       ← Zod schemas
```

---

## 🎯 Pattern 3 lớp Backend

Mỗi domain có **3 file song song** ở 3 thư mục:

```
┌─────────────────────────────────────────────────────────────────┐
│  Domain "auth" gồm 3 file song song:                            │
├─────────────────────────────────────────────────────────────────┤
│  routes/authRoute.ts        ← URL + middleware (validation)     │
│  controllers/authController.ts ← Parse req, gọi service        │
│  services/authService.ts    ← Business logic + Prisma          │
└─────────────────────────────────────────────────────────────────┘
```

**Ví dụ luồng request `POST /api/auth/signup`:**

```
   HTTP Request
        │
        ▼
┌───────────────────────────────────────────┐
│ app.ts                                     │
│   app.use('/api/auth', authRoute)         │
└───────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────┐
│ routes/authRoute.ts                        │
│   router.post('/signup',                   │
│     signupRateLimiter,    ← chống brute    │
│     validate(signupSchema), ← Zod check    │
│     authController.signup)                 │
└───────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────┐
│ controllers/authController.ts              │
│   signup = async (req, res, next) => {     │
│     try {                                   │
│       await authService.signup(req.body)    │
│       res.status(201).json({success: true}) │
│     } catch (error) { next(error) }         │
│   }                                         │
└───────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────┐
│ services/authService.ts                    │
│   signup(payload) {                         │
│     1. Check duplicate email/username       │
│     2. bcrypt hash password                 │
│     3. prisma.user.create()                 │
│     4. Generate verify token                │
│     5. prisma.emailVerificationToken.create │
│     6. sendEmail(verifyLink)                │
│   }                                         │
└───────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────┐
│ Prisma + PostgreSQL                        │
└───────────────────────────────────────────┘
```

🔑 **Tại sao tách 3 lớp?**

| Lớp | Trách nhiệm | Lý do tách |
|-----|-------------|------------|
| **Route** | URL + method + middleware order | Đổi URL không phải đụng business logic |
| **Controller** | Parse `req`, format `res`, gọi service | Tách HTTP concern khỏi logic |
| **Service** | Business logic + DB access | Test dễ (mock Prisma), tái dùng được |

---

## 🎯 Quy ước đặt tên file backend

| Loại | Convention | Ví dụ |
|------|-----------|--------|
| Route | `<domain>Route.ts` | `authRoute.ts`, `orderRoute.ts` |
| Controller | `<domain>Controller.ts` | `authController.ts` |
| Service | `<domain>Service.ts` | `authService.ts` |
| Middleware | `<purpose>.ts` | `auth.ts`, `validate.ts` |
| Utility | `<noun>.ts` | `jwt.ts`, `hash.ts` |

⚠️ **Lưu ý:** Một số file service trùng tên frontend/backend (`authService.ts`, `orderService.ts`). Khác chỗ:
- Frontend `authService.ts` — gọi API (Axios `apiClient.post(...)`)
- Backend `authService.ts` — business logic + Prisma

---

## 🔗 Path alias `@/`

**Vite config** (`vite.config.ts`):
```typescript
resolve: {
  alias: {
    '@': path.resolve(__dirname, './src')
  }
}
```

**TypeScript config** (`tsconfig.json`):
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

**Cách dùng:**
```typescript
// ❌ Đường dài, phụ thuộc cấp folder
import { useAuthStore } from '../../../stores/authStore'

// ✅ Đường ngắn, không phụ thuộc cấp folder
import { useAuthStore } from '@/stores/authStore'
```

🔑 **Lưu ý:** `@/` CHỈ hoạt động ở frontend. Backend không có alias, vẫn dùng relative path.

---

## 📋 Quy ước file Vietnamese vs English

Theo `MEMORY.md` của em:

```
✅ Source code file:    PHẢI dùng tiếng Anh
   - Coupons.tsx        (KHÔNG: UuDai.tsx)
   - OrderDetail.tsx    (KHÔNG: ChiTietDonHang.tsx)

✅ URL route path:      Tiếng Việt (cho SEO + UX)
   - /dang-nhap         (cho user VN dễ đọc)
   - /san-pham/:id

✅ Folder migration:    Tiếng Anh
   - 20260413_guest_checkout

✅ .md docs:            Tiếng Việt CÓ DẤU (không bỏ dấu)
   - "Cấu trúc thư mục" (KHÔNG: "Cau truc thu muc")
```

---

## 📌 Tóm tắt 3 ý chính

1. **`src/` = Frontend, `backend/src/` = Backend** — 2 thư mục độc lập, 2 `package.json` riêng.
2. **Backend pattern 3 lớp**: Route (URL) → Controller (HTTP) → Service (business + Prisma) — mỗi domain 3 file song song.
3. **Path alias `@/` → `./src`** — chỉ frontend, giúp import gọn không phụ thuộc cấp folder.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Sao em chia frontend/backend thành 2 thư mục trong 1 repo?"

> Dạ em chọn cách **monorepo** (single repo) để:
> - **Đồng bộ version** giữa FE và BE dễ — pull repo là có cả 2.
> - **Share types** trong tương lai nếu dùng workspace (chưa làm nhưng dễ mở rộng).
> - **Documentation tập trung** ở `docs/`.
>
> Nhược điểm: build pipeline phức tạp hơn, nhưng project capstone không cần CI/CD nâng cao.
>
> **So sánh thực tế:** Cal.com, Vercel, Shopify Hydrogen đều dùng monorepo (Turborepo/pnpm workspace).

### 2. "Pattern 3 lớp Route/Controller/Service em học ở đâu?"

> Dạ đây là **MVC variant** phổ biến trong Express community. Route đóng vai trò "View" (URL), Controller xử lý HTTP, Service là "Model" (business + data).
>
> Em chọn pattern này vì:
> - **Test dễ** — mock Prisma trong Service, test Controller riêng với mock Service.
> - **Đổi DB dễ** — chỉ sửa Service, Route và Controller không đụng.
> - **Single Responsibility** — mỗi lớp 1 việc.
>
> **So sánh thực tế:** Đây là pattern em đọc từ tài liệu của Cal.com và Trigger.dev (open source).

### 3. "Sao em đặt tên file shadcn/ui là kebab-case mà các component khác là PascalCase?"

> Dạ vì shadcn/ui là **third-party** (em copy source code vào project), em giữ nguyên convention của họ để dễ update sau này. Còn component em viết, em theo convention React chuẩn là PascalCase.

### 4. "Path alias `@/` hoạt động thế nào?"

> Có 2 nơi cấu hình:
> - `vite.config.ts` — alias cho **bundler runtime** (khi build).
> - `tsconfig.json` — alias cho **TypeScript type-check + IDE autocomplete**.
>
> Khi em viết `import x from '@/stores/authStore'`, Vite biến thành `./src/stores/authStore.ts` lúc build, TypeScript hiểu để autocomplete.

### 5. "Khác giữa folder `services/` và `hooks/` ở frontend?"

> - `services/` chứa **API call thuần** — function nhận payload, trả về `Promise<data>`. Không có React hook.
> - `hooks/` chứa **React Query wrapper** quanh service. Ví dụ `useProduct(slug)` gọi `productService.getProduct(slug)` qua `useQuery()`.
>
> Tách 2 lớp để:
> - Service tái dùng được không phụ thuộc React.
> - Hooks tận dụng React Query cache, retry, loading state.

### 6. "Backend của em sao không dùng folder `repositories/` như Clean Architecture?"

> Dạ Clean Architecture chuẩn có 4 lớp (Controller → Use Case → Repository → Entity). Em đơn giản hóa thành 3 lớp vì:
> - Project chỉ dùng 1 DB (Postgres), không cần Repository pattern abstract DB engine.
> - Prisma đã là 1 lớp abstraction đủ rồi.
> - Capstone không cần over-engineering.
>
> Nếu scale lớn, em sẽ tách Service thành 2 lớp: Service (use case) + Repository (DB query).

### 7. "Sao có quá nhiều file `docs/`? Em làm thật hay copy?"

> Dạ project em theo workflow trong `CLAUDE.md`: trước khi implement module mới, phải có file `.md` mô tả business flow, trade-off, cross-module impact. Mỗi file `docs/<feature>-analysis.md` là 1 ghi chép trước khi code.
>
> Đây là phương pháp **document-driven development**, giúp em (và AI) align trước khi viết code.

### 8. "Em có dùng folder `tests/` ở backend không?"

> Hiện tại backend chưa có folder tests. Frontend có `src/test/` với vitest nhưng chỉ vài test mẫu. Lý do:
> - Capstone tập trung functional hơn là test coverage.
> - Em manual test qua Bruno API testing (có file `docs/Bruno-API-Testing-Guide.md`).
>
> Nếu có thêm thời gian, em sẽ thêm:
> - Unit test cho `services/` (mock Prisma).
> - Integration test cho `routes/` (supertest + test DB).

### 9. "File `seed.ts` ở `prisma/` để làm gì?"

> Dạ `seed.ts` chứa code khởi tạo data ban đầu cho DB sau khi `prisma migrate dev`. Em seed:
> - Admin user mặc định.
> - Sample categories (nhẫn, vòng, dây chuyền, bông tai).
> - Vài sản phẩm demo.
> - Email templates mặc định (verify, order confirmation, ...).
>
> Chạy lệnh `npm run prisma:seed` để seed.

### 10. "Cấu trúc thư mục của em có gì khác Next.js?"

> Khác chủ yếu:
> - **Next.js** dùng folder `pages/` hoặc `app/` mapping URL theo file system (route-based file).
> - **Em dùng Vite + React Router**, route được khai báo manual trong `src/App.tsx`.
>
> Ưu điểm Next.js: ít phải khai báo route. Nhược điểm: ràng buộc cấu trúc folder.
> Ưu điểm em làm: linh hoạt — đặt page ở đâu cũng được, miễn import vào `App.tsx`.

---

> **Tiếp theo:** [`10-frontend-react-vite.md`](./10-frontend-react-vite.md) — React + Vite + TypeScript cơ bản
