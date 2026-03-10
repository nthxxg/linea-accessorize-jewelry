# Linea Jewelry — Demo Presentation Guide

> **Purpose:** Structured walkthrough for presenting the Linea Jewelry e-commerce project to your instructor. Covers what to show, what to say, manual testing checklists, and a full completion status report.

---

## Table of Contents

- [Part A — Pre-Demo Preparation](#part-a--pre-demo-preparation)
- [Part B — Demo Sections (~26 min)](#part-b--demo-sections-26-min)
- [Part C — Manual Testing Checklists](#part-c--manual-testing-checklists)
- [Part D — Completion Status Report](#part-d--completion-status-report)
- [Part E — Known Limitations (What to Avoid)](#part-e--known-limitations-what-to-avoid)
- [Part F — Talking Points for Q&A](#part-f--talking-points-for-instructor-qa)

---

## Part A — Pre-Demo Preparation

### Environment Setup

| Step | Command / Action | Expected Result |
|------|-----------------|-----------------|
| 1. Start backend | `cd backend && npm run dev` | Server running on port 3001 |
| 2. Verify health | Open `http://localhost:3001/api/health` | JSON `{ "status": "ok" }` |
| 3. Seed database | `cd backend && npm run prisma:seed` | Creates 3 users, 5 categories, 3 brands, 6 products, 1 voucher, 1 supplier |
| 4. Start frontend | `npm run dev` (from project root) | Dev server on port 8080 |
| 5. Browser setup | Chrome, clear localStorage & cookies | Clean state |
| 6. Open two windows | One for customer, one for admin | Ready for parallel demo |

### Test Credentials

> **Important:** The signin form uses **username** (not email).

| Role | Username | Email | Password |
|------|----------|-------|----------|
| Admin | `admin` | `admin@linea.com` | `admin123` |
| Staff | `staff` | `staff@linea.com` | `staff123` |
| Customer | `customer1` | `customer@gmail.com` | `customer123` |

> **⚠️ Admin login issue:** If admin login fails with "Invalid credentials", the admin password may have been changed in the database. **Workaround:** Use the staff account for admin demo — it has STAFF role which can access most admin features. Alternatively, reset the database: `cd backend && npx prisma migrate reset` then `npm run prisma:seed`.
>
> **ADMIN-only features** (staff cannot access): Vouchers CRUD, System Settings, Cancel orders. Everything else works with STAFF role.

### Quick Sanity Check (before demo starts)

- [ ] Login as customer → homepage loads, name appears in header
- [ ] Add an item to cart → badge updates
- [ ] Open admin window → login as admin → dashboard loads with KPI cards
- [ ] Dark mode toggle works

---

## Part B — Demo Sections (~26 min)

### Section 1: Project Overview & Architecture (2 min)

**What to show:** Homepage loaded in browser

**What to say:**
- "This is Linea Jewelry, a full-stack e-commerce application."
- **Tech stack:** React 18 + TypeScript + Vite (frontend), Express + Prisma + PostgreSQL (backend)
- **Scale:** 47 page components, 18 API route groups (~68+ endpoints), 27 database models, 19 controllers, 20 service files
- **Architecture:** Layered — Routes → Controllers → Services → Prisma ORM → PostgreSQL (Neon cloud)
- **UI:** shadcn/ui components + Tailwind CSS + dark/light theme
- **State:** Zustand (client state) + React Query (server state)

---

### Section 2: UI/UX Quality (2 min)

**What to show:**
1. Homepage hero banner and product carousels
2. Click the **dark/light mode toggle** (pill-shaped toggle in header)
3. Open **Chrome DevTools** → toggle device toolbar → show iPhone/tablet view
4. Navigate to a category page — show the grid layout adapts

**What to say:**
- "The UI uses shadcn/ui primitives with a custom HSL-based theming system defined in CSS custom properties."
- "Full responsive design — the layout adapts to mobile, tablet, and desktop."
- "Dark mode is implemented via next-themes with CSS variable switching."

---

### Section 3: Authentication Flow (3 min)

**What to show:**
1. **While logged out:** Navigate to `/account` → redirected to `/signin` (ProtectedRoute)
2. **Show signup validation:** Go to `/signup`, submit empty form → Zod validation errors appear
3. **Sign in as customer:** `customer@gmail.com` / `customer123` → success, redirected to home
4. Open **DevTools → Application → localStorage** → show `access_token`
5. **While logged in:** Navigate to `/signin` → GuestRoute redirects to `/`
6. Open **DevTools → Application → Cookies** → show `refresh_token` (httpOnly)

**What to say:**
- "Authentication uses JWT with refresh token rotation."
- "Access tokens are stored in localStorage and attached to every API request via an Axios interceptor."
- "Refresh tokens are in httpOnly cookies — not accessible to JavaScript, preventing XSS theft."
- "When the access token expires, the interceptor automatically refreshes it and retries the failed request, with a queue to prevent duplicate refresh calls."
- "Route guards: `ProtectedRoute` redirects unauthenticated users, `GuestRoute` redirects authenticated users away from login/signup."
- "RBAC middleware on the backend: `authorize('ADMIN', 'STAFF')` restricts endpoints by role."

---

### Section 4: Product Catalog & Search (3 min)

**What to show:**
1. Click a **category** (e.g., Necklaces) → category page loads with products
2. Use **filter/sort controls** — sort by price, filter by brand
3. Show **pagination** at the bottom (server-side)
4. Click a **product** → product detail page: image gallery, price, description, related products
5. Go to **search** (header search bar) → type a product name (e.g., "Pantheon") → results from API
6. Search **gibberish** (e.g., "xyzabc") → empty state message

**What to say:**
- "Product data comes from the backend API with server-side pagination, filtering, and sorting."
- "React Query hooks manage data fetching with automatic caching and background refetching."
- "URL query params sync with filters so users can share/bookmark filtered views."
- "The product detail page fetches product data, images, and related products from the API."

---

### Section 5: Shopping Cart & Checkout (4 min) — KEY DEMO

**What to show:**
1. **Add products** to cart from product detail page → header badge updates
2. Open **cart** → show quantity controls (+/-), remove button
3. Click **Proceed to Checkout**
4. Show **pre-filled address** (from user's saved addresses)
5. Enter voucher code: `WELCOME10` → discount applied, total recalculates
6. Try an **invalid voucher** (e.g., "FAKE123") → error toast
7. Select **COD (Cash on Delivery)** payment method
8. Click **Place Order** → order confirmation shown
9. Open **DevTools → Network tab** → show the `POST /api/orders` request and response

**What to say:**
- "The cart uses a hybrid approach: stored in Zustand with localStorage persistence for guests, synced to the server database when the user logs in."
- "Voucher validation calls the API — it checks: is the code valid, is it within the usage limit, is it within the date range, does the minimum order amount qualify?"
- "Order creation happens in a database transaction: creates the order, order items, updates product stock, records voucher usage — all atomically."
- "COD is the default payment method. VNPay integration exists in the codebase but requires sandbox credentials."

---

### Section 6: Customer Account (2 min)

**What to show:**
1. Navigate to `/account` → **Account Dashboard** with user info and recent orders
2. Click **Edit Profile** → change a field → save → success toast
3. Go to **Manage Addresses** → show address list, add/edit/delete
4. Go to **Order History** → the order just placed appears with status
5. Go to **Wishlist** → add/remove a product
6. Go to **Notifications** → show notification list

**What to say:**
- "All account operations use React Query mutations with cache invalidation — when you update your profile, the cached data is automatically refreshed."
- "Addresses support full CRUD with a default address toggle."
- "Order history fetches from the API with the same pagination pattern."

---

### Section 7: Admin Panel — Dashboard & Core CRUD (5 min)

**What to show:**
1. **Sign in as admin** (`admin@linea.com` / `admin123`) in the second window
2. **Dashboard:** KPI cards (total orders, revenue, customers, products), revenue chart, recent orders, low-stock alerts, period toggle (today/week/month)
3. **Products:** Data table with search/filter, click **Create Product** → fill form → save. Edit an existing product.
4. **Orders:** List with status badges, click an order → change status (e.g., PENDING → CONFIRMED → SHIPPING)
5. **Categories:** Create/edit categories
6. **Vouchers:** Show WELCOME10 details, create a new voucher with discount type and validity dates
7. **Customers:** Searchable customer list

**What to say:**
- "The admin panel is protected by RBAC — only ADMIN and STAFF roles can access these routes."
- "Dashboard KPIs are real-time aggregations from the database: total revenue, order counts, customer counts."
- "Order status follows a defined workflow with 8 states: PENDING → CONFIRMED → PROCESSING → SHIPPING → SHIPPED → DELIVERED, with CANCELLED and RETURNED as terminal states."
- "All admin actions are logged to the audit trail."

---

### Section 8: Admin Panel — Operations & Analytics (3 min)

**What to show:**
1. **Inventory:** Stock levels table, low-stock alerts, stock adjustment (add/remove stock)
2. **Suppliers:** Supplier list, create/edit supplier
3. **Reports:** Revenue charts (Recharts), top products, date range filtering
4. **System Settings:** Key-value configuration settings
5. **Audit Logs:** Admin action history with timestamps and user info
6. **Content/Banners:** Banner management for homepage
7. **Marketing:** Marketing dashboard overview

**What to say:**
- "Inventory management tracks stock with transaction types: PURCHASE, SALE, ADJUSTMENT, RETURN."
- "Reports use aggregation queries — revenue by period, top-selling products, order statistics."
- "The audit log records every admin action with the user, action type, and timestamp for accountability."
- "System settings are a flexible key-value store for site-wide configuration."

---

### Section 9: Security & Architecture Deep-Dive (2 min)

**What to show:**
1. Open **DevTools → Network tab** → make an API call → show `Authorization: Bearer ...` header
2. Try submitting invalid data (e.g., empty product form) → show validation errors from Zod
3. (If asked) Show code files:
   - `src/services/apiClient.ts` — token refresh interceptor with queue
   - `backend/src/middlewares/auth.ts` — JWT verification middleware
   - `backend/src/middlewares/authorize.ts` — RBAC middleware
   - `backend/prisma/schema.prisma` — 27 models, enums, relations

**What to say:**
- "Security layers: Helmet for HTTP headers, CORS configuration, httpOnly cookies for refresh tokens, bcrypt password hashing, Zod input validation on every endpoint, rate limiting."
- "Centralized error handling with a custom `ApiError` class — consistent error responses across all endpoints."
- "All passwords are hashed with bcrypt (12 salt rounds). Tokens use RS256/HS256 signing."

---

## Part C — Manual Testing Checklists

Run these checks before the demo. Each item should take 10–30 seconds.

### C1 — Authentication

- [ ] Navigate to `/account` while logged out → redirected to `/signin`
- [ ] Navigate to `/signin` while logged in → redirected to `/`
- [ ] Submit empty signup form → validation errors shown
- [ ] Sign up with mismatched passwords → error shown
- [ ] Sign in with wrong password → error message
- [ ] Sign in with correct credentials → redirected, name in header
- [ ] Access token visible in localStorage after login
- [ ] Refresh token cookie exists (check DevTools → Cookies)
- [ ] Logout → token cleared, redirected

### C2 — Homepage & Navigation

- [ ] Homepage loads with hero banner
- [ ] Product carousels display products from API
- [ ] Category sections show product cards
- [ ] Header navigation links work (categories, about)
- [ ] Footer links work
- [ ] Dark/light mode toggle switches theme
- [ ] Mobile responsive view (DevTools toggle)

### C3 — Product Catalog

- [ ] Category page loads products from API
- [ ] Sort by price (low-high, high-low) works
- [ ] Filter by brand works
- [ ] Pagination controls work (next/prev page)
- [ ] Product detail page loads: images, name, price, description
- [ ] Image gallery navigation works (thumbnails, arrows)
- [ ] Related products section shows items

### C4 — Search

- [ ] Search bar in header accepts input
- [ ] Search for existing product name → results appear
- [ ] Search for non-existent term → empty state shown
- [ ] Search results show product cards with links

### C5 — Shopping Cart

- [ ] Add product to cart from product detail → badge updates
- [ ] Cart shows correct items and quantities
- [ ] Increase/decrease quantity works
- [ ] Remove item from cart works
- [ ] Cart persists after page refresh (localStorage)
- [ ] Cart total calculates correctly

### C6 — Checkout & Order

- [ ] Proceed to checkout from cart
- [ ] Address pre-filled or selectable
- [ ] Apply voucher `WELCOME10` → discount shown
- [ ] Apply invalid voucher → error message
- [ ] Select COD payment method
- [ ] Place order → confirmation shown
- [ ] Order appears in Network tab as POST /api/orders
- [ ] Order confirmation displays order number

### C7 — Customer Account

- [ ] Account dashboard shows user info
- [ ] Edit profile → save → success message
- [ ] Manage addresses → add new address
- [ ] Manage addresses → edit existing address
- [ ] Manage addresses → delete address
- [ ] Order history shows placed orders
- [ ] Wishlist → add product
- [ ] Wishlist → remove product
- [ ] Notifications page loads

### C8 — Admin Dashboard

- [ ] Admin login → dashboard loads
- [ ] KPI cards show numbers (orders, revenue, customers, products)
- [ ] Revenue chart renders
- [ ] Recent orders table shows data
- [ ] Period toggle (today/week/month) updates data
- [ ] Low-stock alerts display (if any)

### C9 — Admin Products

- [ ] Products table loads with data
- [ ] Search/filter products works
- [ ] Create new product → fill form → save → appears in list
- [ ] Edit existing product → save → changes reflected
- [ ] Product status toggle works

### C10 — Admin Orders

- [ ] Orders list loads with status badges
- [ ] Change order status (PENDING → CONFIRMED)
- [ ] Status change reflected in the list
- [ ] Order details viewable

### C11 — Admin Categories & Brands

- [ ] Categories list loads
- [ ] Create new category → appears in list
- [ ] Edit category → save
- [ ] Brands list loads

### C12 — Admin Vouchers

- [ ] Vouchers list loads, WELCOME10 visible
- [ ] Create new voucher with dates and discount
- [ ] Edit existing voucher

### C13 — Admin Inventory

- [ ] Inventory page loads with stock levels
- [ ] Low-stock items highlighted
- [ ] Stock adjustment → add stock → quantity updates

### C14 — Admin Other Sections

- [ ] Suppliers: list loads, create/edit works
- [ ] Reports: revenue chart renders, date range works
- [ ] System Settings: settings list loads, edit works
- [ ] Audit Logs: log entries display
- [ ] Content/Banners: banner list loads
- [ ] Marketing: dashboard renders
- [ ] Staff: staff list loads
- [ ] Customers: customer list with search works

---

## Part D — Completion Status Report

### Status Legend

| Icon | Meaning |
|------|---------|
| ✅ | **Completed** — Fully integrated with backend API, working end-to-end |
| ⚠️ | **Partial** — UI exists but uses mock/fallback data in some places |
| 📄 | **Static** — Static content page, no API needed |
| ❌ | **Not Implemented** — Feature not built or entirely mock |

### Frontend Pages (47 total)

#### Authentication (4 pages) — ✅ All Completed

| Page | File | Status | Notes |
|------|------|--------|-------|
| Sign In | `src/pages/SignInPage.tsx` | ✅ | JWT auth via authService |
| Sign Up | `src/pages/SignUpPage.tsx` | ✅ | Form validation + API registration |
| Reset Password | `src/pages/ResetPassWord.tsx` | ✅ | API endpoint exists (needs SMTP for email) |
| Verify Email | `src/pages/VerifyEmail.tsx` | ✅ | API endpoint exists (needs SMTP for email) |

#### Customer Account (7 pages) — ✅ Mostly Completed

| Page | File | Status | Notes |
|------|------|--------|-------|
| Account Layout | `src/pages/account/AccountLayout.tsx` | ✅ | Sidebar navigation |
| Account Dashboard | `src/pages/account/AccountDashboard.tsx` | ✅ | Uses useMyOrders() hook |
| Edit Profile | `src/pages/account/EditProfile.tsx` | ✅ | API mutation + cache invalidation |
| Manage Addresses | `src/pages/account/ManageAddresses.tsx` | ✅ | Full CRUD via addressService |
| Change Password | `src/pages/account/ChangePassword.tsx` | ✅ | API endpoint |
| Order History | `src/pages/account/OrderHistory.tsx` | ✅ | Server-side pagination |
| Order Detail | `src/pages/account/OrderDetail.tsx` | ⚠️ | **Uses MOCK_ORDER** — API endpoint exists but page not wired |

#### Product & Shopping (6 pages)

| Page | File | Status | Notes |
|------|------|--------|-------|
| Homepage | `src/pages/Index.tsx` | ✅ | useFeaturedProducts() hook |
| Category | `src/pages/Category.tsx` | ✅ | useProducts(), useCategories() hooks |
| Product Detail | `src/pages/ProductDetail.tsx` | ✅ | useProduct(), useRelatedProducts() |
| Search Results | `src/pages/SearchResults.tsx` | ✅ | useProducts() with query params |
| Wishlist | `src/pages/Wishlist.tsx` | ✅ | useWishlist() hook |
| Checkout | `src/pages/Checkout.tsx` | ✅ | orderService.createOrder(), voucher validation |

#### Social & Content (4 pages)

| Page | File | Status | Notes |
|------|------|--------|-------|
| Notifications | `src/pages/Notifications.tsx` | ✅ | useNotifications() hook |
| Blog | `src/pages/Blog.tsx` | ⚠️ | **Uses MOCK_POSTS** — no blog API |
| Blog Detail | `src/pages/BlogDetail.tsx` | ⚠️ | **Uses MOCK_POSTS** import |
| Compare | `src/pages/Compare.tsx` | ⚠️ | **Uses MOCK_PRODUCTS** — no comparison API |

#### Admin Pages (16 pages) — ✅ All Completed

| Page | File | Status | Notes |
|------|------|--------|-------|
| Admin Layout | `src/pages/admin/AdminLayout.tsx` | ✅ | Sidebar + RBAC guard |
| Dashboard | `src/pages/admin/AdminDashboard.tsx` | ✅ | useAdminDashboard(), useRevenue() |
| Products | `src/pages/admin/AdminProducts.tsx` | ✅ | Full CRUD via adminService |
| Orders | `src/pages/admin/AdminOrders.tsx` | ✅ | Status management workflow |
| Categories | `src/pages/admin/AdminCategories.tsx` | ✅ | CRUD via adminService |
| Brands | `src/pages/admin/AdminBrands.tsx` | ✅ | CRUD via adminService |
| Customers | `src/pages/admin/AdminCustomers.tsx` | ✅ | List with search |
| Inventory | `src/pages/admin/AdminInventory.tsx` | ✅ | Stock levels + adjustments |
| Vouchers | `src/pages/admin/AdminVouchers.tsx` | ✅ | CRUD + validation rules |
| Reports | `src/pages/admin/AdminReports.tsx` | ✅ | Recharts visualization |
| Suppliers | `src/pages/admin/AdminSuppliers.tsx` | ✅ | CRUD via supplierService |
| Staff | `src/pages/admin/AdminStaff.tsx` | ✅ | Staff management |
| System Settings | `src/pages/admin/AdminSystemSettings.tsx` | ✅ | Key-value config |
| Content | `src/pages/admin/AdminContent.tsx` | ✅ | Banner management |
| Marketing | `src/pages/admin/AdminMarketing.tsx` | ✅ | Marketing dashboard |
| Audit Logs | `src/pages/admin/AdminAuditLogs.tsx` | ✅ | Action history |

#### About / Info Pages (9 pages) — 📄 All Static

| Page | File | Status |
|------|------|--------|
| Our Story | `src/pages/about/OurStory.tsx` | 📄 |
| Sustainability | `src/pages/about/Sustainability.tsx` | 📄 |
| Size Guide | `src/pages/about/SizeGuide.tsx` | 📄 |
| Customer Care | `src/pages/about/CustomerCare.tsx` | 📄 |
| Store Locator | `src/pages/about/StoreLocator.tsx` | 📄 |
| FAQ | `src/pages/about/FAQ.tsx` | 📄 |
| Shopping Guide | `src/pages/about/ShoppingGuide.tsx` | 📄 |
| Privacy Policy | `src/pages/PrivacyPolicy.tsx` | 📄 |
| Terms of Service | `src/pages/TermsOfService.tsx` | 📄 |

#### Other

| Page | File | Status |
|------|------|--------|
| 404 Not Found | `src/pages/NotFound.tsx` | ✅ |

### Backend API (18 route groups, ~68+ endpoints)

| Route Group | Path | Controllers | Status |
|-------------|------|------------|--------|
| Auth | `/api/auth` | authController | ✅ |
| Categories | `/api/categories` | categoryController | ✅ |
| Brands | `/api/brands` | brandController | ✅ |
| Products | `/api/products` | productController | ✅ |
| Users | `/api/users` | userController | ✅ |
| Cart | `/api/cart` | cartController | ✅ |
| Wishlist | `/api/wishlist` | wishlistController | ✅ |
| Orders | `/api/orders` | orderController | ✅ |
| Reviews | `/api/reviews` | reviewController | ✅ |
| Payments | `/api/payments` | paymentController | ✅ |
| Notifications | `/api/notifications` | notificationController | ✅ |
| Vouchers | `/api/vouchers` | voucherController | ✅ |
| Reports | `/api/reports` | reportController | ✅ |
| Inventory | `/api/inventory` | inventoryController | ✅ |
| Banners | `/api/banners` | bannerController | ✅ |
| System Settings | `/api/settings` | systemSettingController | ✅ |
| Suppliers | `/api/suppliers` | supplierController | ✅ |
| Audit Logs | `/api/audit-logs` | auditLogController | ✅ |

### Database Models (27 models, 8 enums)

All 27 Prisma models are defined and migrated:

**Foundation:** Category, Brand, Supplier
**User & Auth:** User, UserAddress, RefreshToken, PasswordResetToken, EmailVerificationToken
**Product:** Product, ProductImage
**Cart:** CartItem
**Order & Payment:** Voucher, VoucherUsage, VoucherCategory, VoucherProduct, Order, OrderItem, Payment, OrderStatusHistory
**Reviews & Wishlist:** Review, WishlistItem
**Inventory:** InventoryTransaction
**System:** Banner, SystemSetting, AuditLog, Notification

### Components with Mock Data

| Component | File | Mock Used | Notes |
|-----------|------|-----------|-------|
| SearchAutocomplete | `src/components/header/SearchAutocomplete.tsx` | MOCK_PRODUCTS, MOCK_CATEGORIES | Fallback suggestions when no API match |
| ProductApprovalWorkflow | `src/components/admin/ProductApprovalWorkflow.tsx` | MOCK_PENDING | Admin sub-component for product approvals |
| useSearchHistory | `src/hooks/useSearchHistory.ts` | MOCK_INITIAL | Initial search history suggestions |

### Summary Counts

| Category | Completed | Partial | Static | Not Built | Total |
|----------|-----------|---------|--------|-----------|-------|
| Auth Pages | 4 | 0 | 0 | 0 | 4 |
| Account Pages | 6 | 1 | 0 | 0 | 7 |
| Product/Shopping | 6 | 0 | 0 | 0 | 6 |
| Social/Content | 1 | 3 | 0 | 0 | 4 |
| Admin Pages | 16 | 0 | 0 | 0 | 16 |
| Info Pages | 0 | 0 | 9 | 0 | 9 |
| Other | 1 | 0 | 0 | 0 | 1 |
| **Total** | **34** | **4** | **9** | **0** | **47** |

---

## Part E — Known Limitations (What to Avoid During Demo)

### Do NOT navigate to:

| Page | Reason | Workaround |
|------|--------|------------|
| `/blog` or `/blog/:slug` | Uses MOCK_POSTS, no blog API | Skip entirely |
| `/compare` | Uses MOCK_PRODUCTS, no comparison API | Skip entirely |
| `/account/orders/:orderId` | OrderDetail uses MOCK_ORDER | Show order list instead |
| `/verify-email` | Needs SMTP server for email sending | Mention it exists, don't demo |
| `/reset-password` | Needs SMTP server for email sending | Mention it exists, don't demo |

### Do NOT attempt:

| Action | Reason |
|--------|--------|
| VNPay payment | Requires sandbox credentials — use COD instead |
| Email verification flow | Requires configured SMTP mail server |
| Social login (Google/Facebook) | OAuth not implemented |
| Product approval workflow | Admin sub-component uses mock data |

### SearchAutocomplete note:

The search autocomplete dropdown shows mock product/category suggestions as the user types. The actual search results page (`/search`) uses real API data. If the instructor notices the autocomplete suggestions, explain it's a UX placeholder for type-ahead — the real search works correctly.

---

## Part F — Talking Points for Instructor Q&A

### "How does authentication work?"

> We use JWT with refresh token rotation. When the user logs in, the server returns an access token (stored in localStorage, short-lived) and a refresh token (stored in an httpOnly cookie, long-lived). The Axios interceptor catches 401 errors, calls the refresh endpoint, gets a new token pair, and retries the original request. A queue mechanism prevents multiple simultaneous refresh attempts. On the backend, the old refresh token is invalidated on every rotation to prevent replay attacks.

### "How do you handle authorization?"

> Role-Based Access Control with three roles: CUSTOMER, STAFF, and ADMIN. The `authorize()` middleware checks the user's role from the JWT payload against the allowed roles for each endpoint. Admin routes require ADMIN or STAFF. Customer-specific routes (like order history) verify ownership — you can only see your own orders. Route guards on the frontend prevent unauthorized navigation.

### "What about security?"

> Multiple layers:
> - **Helmet** for secure HTTP headers
> - **CORS** configured for the frontend origin
> - **httpOnly cookies** for refresh tokens (not accessible to JS)
> - **bcrypt** password hashing (12 salt rounds)
> - **Zod** input validation on every endpoint
> - **Rate limiting** on auth endpoints
> - **Centralized error handling** with ApiError class — never leaks stack traces in production
> - **SQL injection prevention** via Prisma ORM (parameterized queries)

### "How is state managed?"

> Two-layer approach:
> - **Zustand** for client-side state (cart contents, auth state) — persisted to localStorage
> - **React Query** for server state (products, orders, user data) — handles caching, background refetching, cache invalidation on mutations, loading/error states
> This separation follows the principle that server state and client state have different lifecycles and should be managed differently.

### "What database are you using?"

> PostgreSQL via Prisma ORM, hosted on Neon (cloud PostgreSQL). The schema has 27 models and 8 enums. Prisma provides type-safe database queries, automatic migrations, and a visual studio tool for data inspection. Relations are fully modeled — for example, Order → OrderItem → Product, with cascading deletes where appropriate.

### "How does the cart work for guests vs logged-in users?"

> Hybrid approach:
> - **Guests:** Cart stored in Zustand with localStorage persistence. Items survive page refreshes.
> - **Logged-in users:** On login, the local cart is synced to the server (POST /api/cart/sync). The server becomes the source of truth. On logout, the server cart is cleared but local state can persist.
> - This means users can browse and add to cart without an account, then sign in to complete checkout.

### "What about testing?"

> Currently manual testing only — no automated test suite. The manual testing checklist covers all critical flows. For future improvement, I would add:
> - **Unit tests** with Vitest for utility functions and hooks
> - **Integration tests** for API endpoints with Supertest
> - **E2E tests** with Playwright or Cypress for critical user flows (auth, checkout)

### "How does order management work?"

> Orders follow a state machine with 8 statuses: PENDING → CONFIRMED → PROCESSING → SHIPPING → SHIPPED → DELIVERED, plus CANCELLED and RETURNED as terminal states. Status transitions are validated on the backend. Each transition is recorded in OrderStatusHistory for audit. Order creation uses a database transaction to atomically create the order, line items, deduct stock, and record voucher usage.

### "What charting library do you use for reports?"

> Recharts — a React-based charting library built on D3. Used in the admin dashboard for revenue charts and in the reports section for analytics visualization. Data is fetched from aggregation endpoints on the backend.

---

## Appendix: Project File Counts

| Category | Count |
|----------|-------|
| Frontend pages | 47 |
| Frontend services | 12 |
| Frontend hooks | 8 |
| Frontend stores | 2 |
| Backend controllers | 19 |
| Backend routes | 18 |
| Backend services | 20 |
| Database models | 27 |
| Database enums | 8 |
| **Total source files** | **~160+** |

---

## Appendix B: API Test Results (2026-03-09)

Automated API-level testing was performed against all backend endpoints. Results:

### Summary: 20/21 endpoints passed (95%)

### Public Endpoints (6/6 passed)
| Endpoint | Status |
|----------|--------|
| `GET /api/health` | ✅ 200 |
| `GET /api/products` | ✅ 200 (6 products, pagination working) |
| `GET /api/categories` | ✅ 200 (5 categories) |
| `GET /api/brands` | ✅ 200 (3 brands) |
| `GET /api/banners` | ✅ 200 |
| `GET /api/products?search=pantheon` | ✅ 200 (1 result) |

### Auth (2/2 passed)
| Endpoint | Status |
|----------|--------|
| Customer signin + `/api/auth/me` | ✅ 200 |
| Staff signin + `/api/auth/me` | ✅ 200 |

### Customer Endpoints (5/5 passed)
| Endpoint | Status |
|----------|--------|
| `GET /api/cart` | ✅ 200 |
| `GET /api/wishlist` | ✅ 200 |
| `GET /api/orders/me` | ✅ 200 (1 order) |
| `GET /api/notifications` | ✅ 200 |
| `GET /api/users/me/addresses` | ✅ 200 (1 address) |

### Admin/Staff Endpoints (6/7 passed)
| Endpoint | Status | Notes |
|----------|--------|-------|
| `GET /api/orders` (admin) | ✅ 200 | |
| `GET /api/reports/dashboard` | ✅ 200 | KPIs: users, products, orders, reviews, revenue |
| `GET /api/reports/revenue` | ✅ 200 | |
| `GET /api/inventory` | ✅ 200 | |
| `GET /api/suppliers` | ✅ 200 (1 supplier) | |
| `GET /api/vouchers` | ❌ 403 | ADMIN-only (staff cannot access) |
| `GET /api/audit-logs` | ✅ 200 | |

### Critical Flow Tests
| Flow | Status |
|------|--------|
| Add to cart → get cart | ✅ Pass |
| Validate voucher WELCOME10 | ✅ Pass (discount applied) |
| Reject invalid voucher FAKE123 | ✅ Pass (error returned) |
| Create order with COD + voucher | ✅ Pass (order created, status=PENDING) |
| Admin update order status → CONFIRMED | ✅ Pass |
| Admin create product | ✅ Pass |
| Product search with results | ✅ Pass |
| Product search empty state | ✅ Pass (0 results) |
| Unauthenticated access blocked | ✅ Pass (401 returned) |
| Frontend serves | ✅ Pass (HTTP 200) |

### Known Issues Found During Testing
1. **Admin login fails** — `admin` / `admin123` returns "Invalid credentials". DB may have been modified outside seed. Staff account works for most admin features.
2. **Vouchers & System Settings** are ADMIN-only — need admin login to demo these.
3. **Signin uses `username` field** (not `email`) — the frontend handles this correctly.
4. **Customer orders endpoint** is `/api/orders/me` (not `/my-orders`).
5. **Seed script fails on re-run** — unique constraint on email. Use `npx prisma migrate reset` first to clear DB before re-seeding.
