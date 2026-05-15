# 00 — Tổng quan dự án Linea Jewelry

> 🎯 **Mục tiêu file này:** Sau khi đọc xong, bạn có thể trả lời câu hỏi "Hãy giới thiệu kiến trúc tổng thể project của em" trong 2 phút mà không nhìn slide.

---

## ⏱️ 5 phút hiểu nhanh (TL;DR)

**Linea Jewelry** là website thương mại điện tử bán trang sức (nhẫn, vòng, dây chuyền, bông tai). Project gồm 2 phần độc lập:

- **Frontend** (`/` — root repo): SPA React 18 + TypeScript, build bằng Vite, chạy port 8080
- **Backend** (`/backend`): REST API Express 4 + Prisma 6 + PostgreSQL, chạy port 3001

Hai phần giao tiếp qua HTTP/JSON, xác thực bằng JWT (access token + refresh token).

**Integrations bên ngoài:**
- **Cloudinary** — lưu ảnh sản phẩm + ảnh evidence return
- **Gmail SMTP** qua Nodemailer — gửi email xác thực, đặt hàng, reset password
- **VNPay sandbox** — cổng thanh toán online

---

## 🗺️ Sơ đồ kiến trúc tổng thể

```
                          INTERNET
                              │
                              ▼
   ┌──────────────────────────────────────────────────┐
   │              BROWSER (Chrome/Firefox)             │
   │                                                   │
   │  React SPA — chạy 100% ở client                  │
   │  - Lưu accessToken trong localStorage             │
   │  - Lưu cart trong localStorage (key linea-cart)   │
   │  - Refresh token tự động qua HTTP-only cookie     │
   └──────────────────────────────────────────────────┘
              │                              ▲
              │ HTTPS                         │
              │ ─Axios POST/GET───────────────│ JSON response
              │ Authorization: Bearer <JWT>   │
              ▼                              │
   ┌──────────────────────────────────────────────────┐
   │       VITE DEV SERVER (port 8080)                │
   │       (production: deploy lên Vercel/Netlify)    │
   └──────────────────────────────────────────────────┘
              │                              ▲
              │ ─Reverse proxy / CORS─────────│
              ▼                              │
   ┌──────────────────────────────────────────────────┐
   │       EXPRESS SERVER (port 3001)                 │
   │                                                   │
   │   Middleware chain:                              │
   │   helmet → cors → morgan → bodyParsers           │
   │   → cookieParser → auditLogger → routes          │
   │   → errorHandler                                 │
   │                                                   │
   │   24 route module @ /api/...                     │
   └──────────────────────────────────────────────────┘
        │           │              │            │
        │           │              │            │
        ▼           ▼              ▼            ▼
   ┌────────┐  ┌─────────┐  ┌──────────┐  ┌──────────┐
   │ Prisma │  │Cloudinary│  │  Gmail   │  │  VNPay   │
   │  ORM   │  │   CDN    │  │   SMTP   │  │ Sandbox  │
   └────────┘  └─────────┘  └──────────┘  └──────────┘
        │
        ▼
   ┌────────────────────────────────────────────────┐
   │      POSTGRESQL (Neon Cloud)                   │
   │                                                │
   │   36 model, 13 enum                            │
   │   18 migration                                 │
   └────────────────────────────────────────────────┘
```

🔑 **Điểm quan trọng để nhớ:**
1. Frontend KHÔNG biết DB. Chỉ biết Axios + URL.
2. Backend KHÔNG biết React. Chỉ trả JSON.
3. **Decoupling** này là lý do em chia 2 repo: muốn đổi React sang Vue cũng được mà không cần đụng backend.

---

## 🧰 Tech Stack đầy đủ

### Frontend (`package.json`)

```
📁 /package.json
```

| Nhóm | Thư viện | Version | Mục đích |
|------|----------|---------|----------|
| **Framework** | `react`, `react-dom` | 18.3.1 | UI framework |
| **Build tool** | `vite`, `@vitejs/plugin-react-swc` | 5.4.19 | Bundler thay CRA |
| **Language** | `typescript` | 5.8.3 | Static typing |
| **Routing** | `react-router-dom` | 6.30.1 | Client-side routing |
| **State (client)** | `zustand` | 5.0.11 | Auth, cart |
| **State (server)** | `@tanstack/react-query` | 5.83.0 | API caching |
| **HTTP** | `axios` | 1.13.5 | API client |
| **Form** | `react-hook-form` + `@hookform/resolvers` | 7.61.1 | Form state |
| **Validation** | `zod` | 3.25.76 | Schema validation |
| **Styling** | `tailwindcss` | 3.4.17 | Utility CSS |
| **UI primitives** | `@radix-ui/*` (28 packages) | latest | Accessible components |
| **UI lib** | shadcn/ui (qua Radix) | — | Pre-styled components |
| **Icons** | `lucide-react` | 0.462.0 | Icon library |
| **Toast** | `sonner` | 1.7.4 | Notification |
| **Date** | `date-fns` | 3.6.0 | Format ngày tháng |
| **Carousel** | `embla-carousel-react` | 8.6.0 | Product carousel |
| **Chart** | `recharts` | 2.15.4 | Admin reports |
| **Theme** | `next-themes` | 0.3.0 | Dark mode toggle |
| **i18n** | `i18next`, `react-i18next` | 25.10 | Đa ngôn ngữ |
| **Drawer** | `vaul` | 0.9.9 | Bottom drawer mobile |
| **OTP** | `input-otp` | 1.4.2 | OTP input |
| **Calendar** | `react-day-picker` | 8.10.1 | Date picker |
| **Lint** | `eslint`, `typescript-eslint` | 9.32 | Code quality |
| **Test** | `vitest` | 3.2.4 | Unit tests |

### Backend (`backend/package.json`)

```
📁 /backend/package.json
```

| Nhóm | Thư viện | Version | Mục đích |
|------|----------|---------|----------|
| **Server** | `express` | 4.21.2 | HTTP framework |
| **Security** | `helmet` | 8.0.0 | Security headers |
| **CORS** | `cors` | 2.8.5 | Cross-origin |
| **Logging** | `morgan` | 1.10.0 | HTTP request log |
| **Cookies** | `cookie-parser` | 1.4.7 | Parse refresh cookie |
| **ORM** | `@prisma/client` | 6.15.0 | DB access |
| **Auth** | `jsonwebtoken` | 9.0.2 | JWT sign/verify |
| **Hash** | `bcryptjs` | 2.4.3 | Password hashing |
| **Upload** | `multer` | 1.4.5-lts | Form-data parser |
| **CDN** | `cloudinary` | 2.9.0 | Image upload SDK |
| **Email** | `nodemailer` | 8.0.1 | SMTP gửi email |
| **Payment** | `vnpay` | 2.5.0 | VNPay SDK |
| **Validation** | `zod` | 3.25.76 | Request validation |
| **Rate limit** | `express-rate-limit` | 8.3.0 | Chống brute force |
| **Env** | `dotenv` | 16.4.7 | Load .env file |
| **Excel** | `exceljs` | 4.4.0 | Export báo cáo |
| **Dev tool** | `tsx` | 4.21 | TypeScript hot reload |

---

## 🤔 Tại sao chọn từng công nghệ?

> 💡 **Mẹo:** Học thuộc 1 lý do cho mỗi tech. Khi cố vấn hỏi "sao chọn X?", trả lời ngắn gọn 1-2 câu, nếu muốn em đào sâu thêm thì kể tiếp.

### Frontend

**1. React thay vì Vue/Angular?**
- React phổ biến nhất ở VN, cộng đồng lớn, dễ tìm tài liệu khi gặp bug.
- React có hệ sinh thái lib phong phú (React Query, Zustand, Hook Form đều native React).
- Cố vấn của em có thể quen với React hơn các framework khác.

**2. Vite thay vì Create React App (CRA)?**
- Vite dùng **ES modules native** ở dev mode — không bundle ngay từ đầu, chỉ bundle khi build production. Dev server start ~300ms thay vì 10s như CRA.
- Hot Module Replacement (HMR) nhanh hơn nhiều.
- CRA đã bị Facebook **deprecate** từ 2023, không còn maintain.
- **So sánh thực tế:** Shopify, Vercel, Vue, Astro đều khuyên dùng Vite.

**3. TypeScript thay vì JavaScript?**
- Bắt lỗi **compile-time** thay vì runtime — type sai là báo lỗi ngay trong IDE.
- **Autocomplete tốt** — đặc biệt cho Prisma types tự generated.
- Refactor an toàn — đổi tên field một chỗ, IDE báo ngay các chỗ khác bị ảnh hưởng.
- Hợp cho team work / handover sau này.

**4. Zustand thay vì Redux?**
- Bundle size **1KB** thay vì 20KB+ của Redux Toolkit.
- **Không cần Provider** wrap component — gọi `useAuthStore()` ở bất kỳ đâu.
- **Không cần action/reducer/dispatch** — viết function trực tiếp trong `create()`.
- Project em không có state phức tạp (auth + cart đủ rồi), Redux là overkill.
- **So sánh thực tế:** Vercel, Linear, Excalidraw đều dùng Zustand.

**5. React Query?**
- Tự handle **cache, loading, error, refetch, stale-while-revalidate**.
- Nếu không có React Query, em phải viết tay `useState([])`, `useState(false)` cho loading, useEffect fetch — code nhiều lần lặp lại.
- **Tự dedupe request** — 5 component cùng gọi `useProduct('xxx')` chỉ ra 1 request.
- **So sánh thực tế:** Là chuẩn de-facto, được dùng ở GitHub Copilot, Vercel dashboard.

**6. Tailwind CSS thay vì CSS Module / styled-components?**
- **Utility-first** — không cần đặt tên class (.product-card-header... mệt!), viết style trực tiếp `className="flex gap-4 p-6"`.
- **Loại bỏ CSS không dùng** ở production (Tailwind purge).
- Đồng bộ design system qua **CSS variables** (`--primary`, `--background`) trong `index.css`.
- **So sánh thực tế:** Shadcn, Vercel, Linear, Notion đều dùng Tailwind.

**7. shadcn/ui thay vì Material UI / Ant Design?**
- shadcn/ui **KHÔNG phải library** — là **source code** copy vào project.
- Em tự sở hữu code, không bị lock-in version. Muốn sửa cứ sửa.
- Component dùng Radix UI primitives (accessible) + Tailwind styling.
- **So sánh thực tế:** Vercel, Linear, hầu hết SaaS 2024+ dùng shadcn.

### Backend

**8. Express thay vì NestJS / Fastify?**
- Express **đơn giản nhất**, em học nhanh nhất.
- Middleware pattern dễ hiểu: function `(req, res, next) => {}`.
- Cộng đồng lớn, tutorial nhiều.
- NestJS quá nặng cho project quy mô này; Fastify nhanh hơn nhưng ít tài liệu hơn.

**9. Prisma thay vì TypeORM / Sequelize / SQL thuần?**
- **Schema-first** — định nghĩa schema 1 lần ở `schema.prisma`, Prisma sinh:
  - TypeScript types tự động
  - Migration SQL files
  - Client query có autocomplete
- **Không phải viết SQL** — `prisma.user.findUnique({ where: { email } })` rõ ràng, dễ đọc.
- **Migration tool tốt** — `prisma migrate dev` tự sinh SQL file dựa trên diff schema.
- **So sánh thực tế:** Cal.com, Vercel storefront, Trigger.dev đều dùng Prisma.

**10. PostgreSQL thay vì MySQL / MongoDB?**
- ACID transaction tốt — quan trọng cho order placement.
- Hỗ trợ **JSON column** native (em dùng cho `variantAttributes`, `evidence` array).
- Quan hệ phức tạp (1-N, N-N, self-reference) chuẩn SQL.
- **Neon Cloud** có free tier 0.5GB đủ cho project capstone.
- **So sánh thực tế:** Stripe, GitHub, Instagram, Notion đều dùng Postgres làm primary DB.

**11. JWT thay vì session-based auth?**
- **Stateless** — server không phải lưu session, scale ngang dễ.
- **HTTP-only cookie** cho refresh token chống XSS đọc trộm.
- **Access token short-lived (15min)** + **refresh token long-lived (7d)** — trade-off security vs UX.

**12. VNPay thay vì Stripe / PayPal / Momo?**
- VNPay phổ biến nhất ở **Việt Nam**, hỗ trợ ATM nội địa.
- Có **sandbox miễn phí**, không cần đăng ký doanh nghiệp.
- Tài liệu tiếng Việt đầy đủ.
- **So sánh thực tế:** Shopee, Tiki, Lazada VN đều tích hợp VNPay.

---

## 📊 Quy mô dự án (số liệu để khoe)

```
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND                                                   │
├─────────────────────────────────────────────────────────────┤
│  - 21 trang (pages)                                         │
│  - 19 thư mục components con (49 file shadcn UI)            │
│  - 15 service file (API call)                               │
│  - 12 React Query hook file                                 │
│  - 3 Zustand store (auth, cart, user)                       │
│  - 2 ngôn ngữ (Vietnamese, English) qua i18next             │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  BACKEND                                                    │
├─────────────────────────────────────────────────────────────┤
│  - 26 route file                                            │
│  - 26 controller file                                       │
│  - 26+ service file                                         │
│  - 7 middleware (auth, authorize, validate, rate, audit,    │
│                  upload, errorHandler)                      │
│  - 10+ utility (jwt, hash, pricing, vnpayClient, ...)       │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  DATABASE                                                   │
├─────────────────────────────────────────────────────────────┤
│  - 36 model                                                 │
│  - 13 enum                                                  │
│  - 18 migration (lịch sử tiến hóa 4-5/2026)                 │
│  - Schema: 860 dòng Prisma DSL                              │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  TÍNH NĂNG                                                  │
├─────────────────────────────────────────────────────────────┤
│  ✓ Đăng ký + xác thực email                                │
│  ✓ Đăng nhập + refresh token rotation                       │
│  ✓ Reset password qua email                                 │
│  ✓ Duyệt sản phẩm + filter (URL-driven)                     │
│  ✓ Wishlist + Compare                                       │
│  ✓ Cart (Zustand + sync server)                             │
│  ✓ Checkout (guest + authenticated)                         │
│  ✓ VNPay payment (IPN + Return)                             │
│  ✓ Order status tracking                                    │
│  ✓ Return/refund request workflow                           │
│  ✓ Admin panel (23 trang)                                   │
│  ✓ RBAC (CUSTOMER, STAFF, ADMIN)                            │
│  ✓ Audit log mọi mutation                                   │
│  ✓ Inventory + GRN (Goods Receipt Note)                     │
│  ✓ Email template editor                                    │
│  ✓ Reports + Excel export                                   │
│  ✓ Blog management                                          │
│  ✓ Voucher (PERCENTAGE/FIXED/FREE_SHIPPING)                 │
└─────────────────────────────────────────────────────────────┘
```

---

## 🗂️ Cấu trúc thư mục cấp 1

```
linea-accessorize-jewelry/
│
├── 📁 backend/              ← Express + Prisma backend
│   ├── prisma/             ← schema.prisma + migrations
│   ├── src/
│   │   ├── routes/         ← 26 file routes
│   │   ├── controllers/    ← 26 file controllers
│   │   ├── services/       ← 26+ file business logic
│   │   ├── middlewares/    ← auth, validate, error, ...
│   │   ├── utils/          ← jwt, hash, vnpay, ...
│   │   ├── config/         ← env, cors, database
│   │   ├── app.ts          ← Express app setup
│   │   └── index.ts        ← Entry point
│   ├── package.json
│   └── .env
│
├── 📁 src/                  ← React frontend
│   ├── pages/              ← 21+ trang
│   ├── components/         ← 19 subdir
│   ├── services/           ← API services
│   ├── stores/             ← Zustand stores
│   ├── hooks/              ← React Query hooks
│   ├── lib/                ← Utilities
│   ├── config/             ← env, permissions
│   ├── types/              ← TypeScript types
│   ├── validations/        ← Zod schemas
│   ├── locales/            ← i18n translations
│   ├── App.tsx             ← Root component + routes
│   ├── main.tsx            ← Entry point
│   └── index.css           ← Global CSS + theme vars
│
├── 📁 docs/                 ← Documentation
│   └── hoc-tap-codebase/   ← (Bạn đang ở đây)
│
├── 📁 public/               ← Static assets (favicon, ...)
├── package.json            ← Frontend dependencies
├── vite.config.ts          ← Vite config
├── tailwind.config.ts      ← Tailwind theme
├── tsconfig.json           ← TypeScript config
├── CLAUDE.md               ← AI guidance
└── README.md               ← Project README
```

> Chi tiết từng folder xem [`01-cau-truc-thu-muc.md`](./01-cau-truc-thu-muc.md)

---

## 🔐 Flow xác thực overview (chi tiết ở file 30)

```
┌──────────┐  POST /signup                            ┌──────────┐
│  User    │ ─────────────────────────────────────►  │  Backend │
│ (browser)│                                          │          │
│          │  ◄── 201 (no session)                    │   bcrypt │
│          │                                          │    hash  │
│          │  ◄── email verify link                   │   sendmail│
└──────────┘                                          └──────────┘
                                                            │
   [User click link in email] → POST /verify-email          │
                                                            ▼
                                              [emailVerifiedAt = now()]
                                                            │
┌──────────┐  POST /signin (username + password)     ┌──────────┐
│  User    │ ─────────────────────────────────────►  │  Backend │
│          │                                          │          │
│          │  ◄── { accessToken, user }              │ JWT sign  │
│          │      Set-Cookie: refreshToken           │ save DB   │
└──────────┘                                          └──────────┘
   │
   │ localStorage.setItem('accessToken', xxx)
   │ Zustand: { user, isAuthenticated: true }
   ▼
[All subsequent requests carry: Authorization: Bearer xxx]
```

---

## 🛒 Flow đặt hàng overview (chi tiết ở file 51)

```
[User add to cart]
       │
       ▼
[Zustand cart store + localStorage]
       │
       ▼
[/thanh-toan page] → fill address, choose payment
       │
       ▼  POST /api/orders
[Backend: prisma.$transaction]
       ├─ 1. Validate stock từng item
       ├─ 2. Tính giá + voucher
       ├─ 3. Create Order + Items + Payment + StatusHistory
       ├─ 4. Trừ stock + InventoryTransaction
       └─ 5. Tăng voucher.usedCount
       │
       ▼ (after commit)
[sendOrderConfirmationEmail] (fire-and-forget)
       │
       ▼
[Return { order, paymentUrl? }]
       │
       ├──── COD → /xac-nhan-don-hang/:orderId
       └──── VNPAY → redirect to VNPay sandbox
                        │
                        ▼
                    [User pay]
                        │
              ┌─────────┴─────────┐
              ▼                   ▼
        VNPay IPN          Browser redirect
        (server)           (user UX)
              │                   │
              ▼                   ▼
   /api/payments/vnpay/ipn  /ket-qua-thanh-toan
   Update DB authoritative   Display only (read-only verify)
```

---

## 📌 Tóm tắt 3 ý chính

1. **Decoupled architecture**: Frontend React (port 8080) + Backend Express (port 3001) độc lập, giao tiếp qua REST API JSON.
2. **Stack hiện đại 2024-2026**: Vite + TypeScript + Tailwind + Prisma — đều là chuẩn de-facto trong industry.
3. **Đầy đủ chu trình e-commerce**: Auth → Browse → Cart → Checkout → Payment (VNPay) → Order tracking → Return — 100% workflow của Shopee/Tiki ở quy mô nhỏ.

---

## ❓ Q&A cố vấn (15 câu)

### 1. "Em hãy giới thiệu tổng quan về kiến trúc project của em trong 2 phút."

> Dạ project của em là website e-commerce trang sức Linea Jewelry, gồm 2 phần độc lập:
>
> Frontend là Single Page Application dùng React 18 + TypeScript, build bằng Vite, chạy port 8080. Em dùng Tailwind CSS với shadcn/ui cho UI, Zustand cho state management và React Query cho data fetching.
>
> Backend là REST API dùng Express với TypeScript, ORM Prisma kết nối PostgreSQL trên Neon Cloud. Backend chạy port 3001 với 24 module route, tích hợp Cloudinary cho ảnh, Gmail SMTP cho email và VNPay sandbox cho thanh toán.
>
> Hai phần giao tiếp qua HTTP/JSON, xác thực JWT với access token ngắn hạn 15 phút lưu localStorage, refresh token dài hạn 7 ngày lưu HTTP-only cookie để chống XSS.
>
> **So sánh thực tế:** Đây là pattern decoupled SPA + REST API y hệt cách Shopee web hoạt động.

### 2. "Tại sao em không dùng Next.js cho frontend?"

> Dạ Next.js có ưu điểm SSR cho SEO, nhưng project của em chủ yếu là dashboard và checkout sau khi user đã login, không cần SEO sâu cho từng sản phẩm. Em chọn Vite vì:
> - Build time nhanh hơn (Vite ~300ms khởi động vs Next.js vài giây).
> - Em làm 1 mình, ít file, Vite đơn giản hơn.
> - Backend tách riêng nên em không cần API routes của Next.js.
> Nếu mở rộng cần SEO sâu, em sẽ migrate sang Next.js hoặc thêm SSG layer.

### 3. "Tại sao em chia 2 repo frontend + backend?"

> Dạ em chia để:
> - **Deploy độc lập** — Frontend lên Vercel (CDN), backend lên Railway/Render (server).
> - **Scale độc lập** — Backend load cao thì scale backend, frontend chỉ là static file.
> - **Team work dễ** — Trong tương lai nếu thêm người, FE/BE dev không đụng nhau.
> - **Đổi tech dễ** — Sau này muốn đổi React sang Vue, không phải đụng backend.
>
> **So sánh thực tế:** Shopify Hydrogen + Storefront API, Tiki SPA + API service, đều theo pattern này.

### 4. "Database em dùng gì? Tại sao?"

> Dạ em dùng PostgreSQL trên Neon Cloud. Lý do:
> - **ACID transaction** mạnh, quan trọng cho đặt hàng (em dùng `prisma.$transaction` để wrap 6 bước).
> - **Quan hệ phức tạp**: project em có 36 model với nhiều quan hệ 1-N, N-N, self-reference (Category parent/children), Postgres xử lý tốt.
> - **JSON column** native — em dùng cho `OrderItem.variantAttributes` (key-value JSON).
> - **Free tier** Neon 0.5GB đủ cho capstone.
>
> **So sánh thực tế:** Instagram, Notion, GitHub đều dùng Postgres làm primary DB.

### 5. "Tại sao em dùng TypeScript?"

> Dạ TypeScript thêm static typing cho JavaScript:
> - Bắt lỗi compile-time thay vì runtime. Ví dụ em viết `user.emial` thay vì `user.email`, TS báo lỗi ngay.
> - Autocomplete tốt trong VS Code — đặc biệt với Prisma, types được tự động generate từ schema.
> - Refactor an toàn — đổi tên field một chỗ, IDE báo các chỗ khác bị ảnh hưởng.

### 6. "Stack của em có gì khác biệt so với 1 project React thông thường?"

> Dạ điểm khác biệt là em chọn các thư viện **trending 2024-2026** thay vì legacy:
> - **Zustand** thay Redux (bundle 1KB vs 20KB+).
> - **React Query** cho server state (chuẩn de-facto, thay thế tay viết useEffect).
> - **shadcn/ui** thay Material UI (source code copy, không lock version).
> - **Vite** thay CRA (CRA đã deprecate 2023).
> - **Prisma** thay TypeORM (schema-first, type-safe).

### 7. "Em deploy project ở đâu?"

> Hiện tại em mới deploy local. Plan tương lai:
> - Frontend → Vercel hoặc Netlify (free tier, auto deploy từ GitHub).
> - Backend → Railway hoặc Render (free tier, có Docker).
> - Database → Neon Cloud (đã có sẵn).
> - File storage → Cloudinary (đã có sẵn).
>
> Nếu thầy/cô muốn em demo live, em có thể setup ngrok tunnel ngay.

### 8. "VNPay sao em không dùng Stripe hay PayPal?"

> Dạ vì project mục tiêu user là VN. Stripe không hỗ trợ rút tiền về tài khoản Việt, PayPal ít người VN dùng. VNPay hỗ trợ:
> - Thẻ ATM nội địa (Vietcombank, Techcombank, ...).
> - QR code Banking app.
> - Có sandbox miễn phí cho dev.
> - Tài liệu tiếng Việt.
>
> **So sánh thực tế:** Shopee, Tiki, Lazada VN đều integrate VNPay.

### 9. "Project có bao nhiêu dòng code?"

> Dạ em không đếm chính xác nhưng ước lượng:
> - Frontend: ~25,000 dòng TS/TSX (21 page, 100+ component).
> - Backend: ~15,000 dòng TS (26 route + service).
> - Schema Prisma: 860 dòng (36 model).
>
> Em có thể đếm chính xác bằng `cloc` nếu thầy/cô muốn.

### 10. "Em làm project trong bao lâu?"

> Dạ em làm trong khoảng [thời gian thực tế của bạn] tháng, từ tháng 2 đến tháng 5/2026. Em chia làm 6 phase theo các file `docs/phase*-*.md`:
> 1. Setup Neon + Prisma schema (Feb 2026)
> 2. Auth module (Mar 2026)
> 3. Product + Category (Mar 2026)
> 4. Cart + Wishlist + Order (Apr 2026)
> 5. Payment + Review (Apr 2026)
> 6. Notification + Voucher + Reports (Apr-May 2026)

### 11. "Em làm 1 mình hay theo nhóm?"

> Dạ em làm 1 mình, có hỗ trợ của AI tools (Claude, ChatGPT) cho việc gen code template và tra cứu tài liệu. Toàn bộ logic nghiệp vụ và quyết định kiến trúc là em tự thiết kế và review.

### 12. "Em có dùng AI nhiều không?"

> Dạ em có dùng AI để:
> - Generate code template (file boilerplate).
> - Sửa bug syntax.
> - Tra cứu API.
>
> Nhưng business logic, schema design, flow nghiệp vụ em tự thiết kế. AI giúp em làm nhanh hơn nhưng em vẫn phải hiểu code thì mới fix bug được.

### 13. "Project của em có những lỗ hổng bảo mật nào?"

> Dạ em đã handle:
> - SQL Injection — Prisma dùng parameterized query.
> - XSS — React tự escape, refresh token trong HttpOnly cookie.
> - CSRF — SameSite=Lax cookie + JWT trong header.
> - Brute force — `express-rate-limit` 10 req/15min cho signin.
> - Password — bcrypt salt 10 rounds.
> - HTTPS — yêu cầu production deploy.
>
> Lỗ hổng còn lại:
> - Em chưa có 2FA.
> - Em chưa có Content-Security-Policy nghiêm ngặt.
> - Em chưa audit security toàn diện.

### 14. "Sao có rất nhiều file `docs/` trong repo?"

> Dạ em làm capstone nên ghi chép nhiều. Mỗi feature em viết 1 file analysis trước khi code, lưu trong `docs/`. Đây là một phần của methodology em theo dõi trong `CLAUDE.md` — workflow mandatory phải có file `.md` trước khi implement module mới.

### 15. "Em demo cho thầy/cô xem được không?"

> Vâng, em có thể demo ngay. *(Mở browser localhost:8080)* Em demo từ login → duyệt sản phẩm → đặt hàng → thanh toán VNPay → vào admin panel xem đơn hàng. Toàn bộ trong 3-5 phút.

---

> **Tiếp theo:** Đọc [`01-cau-truc-thu-muc.md`](./01-cau-truc-thu-muc.md) để hiểu chi tiết từng folder.
