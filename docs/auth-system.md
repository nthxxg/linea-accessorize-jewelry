# Authentication & Authorization System

> **Linea Jewelry** — Complete technical documentation of the Auth module across frontend and backend.

---

## Table of Contents

1. [Executive Summary (5W1H)](#1-executive-summary-5w1h)
2. [Database Schema](#2-database-schema)
3. [Auth Modules Inventory](#3-auth-modules-inventory)
4. [Registration Flow](#4-registration-flow)
5. [Login Flow](#5-login-flow)
6. [Token System (JWT)](#6-token-system-jwt)
7. [Email Verification Flow](#7-email-verification-flow)
8. [Password Reset Flow](#8-password-reset-flow)
9. [Logout & Session Invalidation](#9-logout--session-invalidation)
10. [Role-Based Access Control (RBAC)](#10-role-based-access-control-rbac)
11. [Frontend Route Guards](#11-frontend-route-guards)
12. [Account Management](#12-account-management)
13. [Security Features Audit](#13-security-features-audit)
14. [Industry Comparison](#14-industry-comparison)
15. [System Diagrams](#15-system-diagrams)

---

## 1. Executive Summary (5W1H)

### What?
A **stateless JWT-based authentication and role-based authorization system** that manages user registration, login, email verification, password reset, and access control across three user roles (Customer, Staff, Admin). It uses a **dual-token architecture**: short-lived access tokens (15 minutes) and long-lived refresh tokens (7 days) with server-side rotation.

### Who?

| Role | Capabilities |
|------|-------------|
| **Customer** (default) | Browse products, manage cart/wishlist, place orders, write reviews, manage own profile and addresses |
| **Staff** | Everything Customer can do + create/edit products, manage inventory, view/update orders. **Cannot** publish products directly (must submit for Admin approval), delete products, or manage users |
| **Admin** | Full system control — all Staff capabilities + publish products, delete products, manage users (create/deactivate), manage vouchers/categories/suppliers, view audit logs, bulk operations |

### Where?
The auth system spans **4 layers**:

| Layer | Technology | Key Files |
|-------|-----------|-----------|
| **Database** | PostgreSQL + Prisma | `backend/prisma/schema.prisma` (User, RefreshToken, PasswordResetToken, EmailVerificationToken) |
| **Backend API** | Express.js + TypeScript | `backend/src/controllers/authController.ts`, `backend/src/middlewares/auth.ts`, `authorize.ts` |
| **Frontend State** | Zustand + Axios | `src/stores/authStore.ts`, `src/services/apiClient.ts` |
| **Frontend UI** | React + React Router | `src/pages/SignInPage.tsx`, `SignUpPage.tsx`, `ResetPassWord.tsx`, `VerifyEmail.tsx`, route guards |

### When?

| Event | What triggers it |
|-------|-----------------|
| **Registration** | User fills signup form → account created with `DRAFT` email status |
| **Email verification** | User clicks link in email → `emailVerifiedAt` set → can now login |
| **Login** | User submits credentials → access + refresh tokens issued |
| **Token refresh** | Access token expires → Axios interceptor auto-refreshes via cookie |
| **Password reset** | User requests reset email → clicks link → sets new password → all sessions invalidated |
| **Logout** | User clicks logout → refresh token deleted from DB → cookie cleared |
| **Account deactivation** | Admin deactivates user → all refresh tokens deleted → user blocked from login |

### Why?

1. **Security**: Passwords hashed with bcrypt (10 rounds), tokens signed with separate JWT secrets, refresh tokens stored server-side for revocation
2. **UX**: Short-lived access tokens mean compromised tokens expire quickly; automatic refresh means users don't get logged out every 15 minutes
3. **Business rules**: Staff can create products but cannot publish — prevents unauthorized content from going live without Admin review
4. **Compliance**: Email verification prevents fake accounts; password reset with forced re-login ensures compromised accounts can be recovered

### How?

```
User submits credentials
    → Backend verifies password (bcrypt)
    → Backend checks email verified
    → Backend generates access token (JWT, 15m) + refresh token (JWT, 7d)
    → Refresh token saved to DB + set as HTTP-only cookie
    → Access token returned in response body
    → Frontend stores access token in localStorage
    → Every API request: Authorization: Bearer <accessToken>
    → On 401: Axios interceptor calls /refresh-token with cookie
    → Backend rotates refresh token (delete old, create new)
    → New access token returned → retry original request
```

---

## 2. Database Schema

### 2.1 User Model

```
┌─────────────────────────────────────────────────────────────┐
│ User                                                        │
├─────────────────────────────────────────────────────────────┤
│ id                String    @id @default(cuid())            │
│ email             String    @unique                         │
│ username          String    @unique                         │
│ passwordHash      String         ← bcrypt, 10 rounds        │
│ firstName         String?                                   │
│ lastName          String?                                   │
│ phone             String?                                   │
│ avatarUrl         String?        ← Cloudinary URL           │
│ avatarId          String?        ← Cloudinary public ID     │
│ ─── AUTH FIELDS ────────────────────────────────────────── │
│ role              Role      @default(CUSTOMER)              │
│ isActive          Boolean   @default(true)                  │
│ emailVerifiedAt   DateTime?      ← null = unverified        │
│ ─── TIMESTAMPS ─────────────────────────────────────────── │
│ createdAt         DateTime  @default(now())                 │
│ updatedAt         DateTime  @updatedAt                      │
├─────────────────────────────────────────────────────────────┤
│ Relations: refreshTokens[], passwordResetTokens[],          │
│   emailVerificationTokens[], orders[], reviews[],           │
│   wishlistItems[], cartItems[], inventoryTransactions[],    │
│   auditLogs[], notifications[], voucherUsages[]             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Role Enum

```
CUSTOMER  — Default for self-registered users
STAFF     — Assigned by Admin. Can manage products, orders, inventory
ADMIN     — Full system access. Can manage users, publish, delete
```

### 2.3 RefreshToken Model

```
┌─────────────────────────────────────────────────────────────┐
│ RefreshToken                                                │
├─────────────────────────────────────────────────────────────┤
│ id          String    @id @default(cuid())                  │
│ token       String    @unique       ← JWT refresh token     │
│ userId      String    → User (onDelete: Cascade)            │
│ expiresAt   DateTime                ← 7 days from creation  │
│ createdAt   DateTime  @default(now())                       │
└─────────────────────────────────────────────────────────────┘
```

**Purpose:** Stored server-side so tokens can be **revoked**. Deleted on logout, password change, password reset, and account deactivation. A user can have multiple refresh tokens (one per browser/device).

### 2.4 PasswordResetToken Model

```
┌─────────────────────────────────────────────────────────────┐
│ PasswordResetToken                                          │
├─────────────────────────────────────────────────────────────┤
│ id          String    @id @default(cuid())                  │
│ token       String    @unique       ← 32-byte hex string    │
│ userId      String    → User (onDelete: Cascade)            │
│ expiresAt   DateTime                ← 15 minutes from issue │
│ usedAt      DateTime?               ← null = unused         │
│ createdAt   DateTime  @default(now())                       │
└─────────────────────────────────────────────────────────────┘
```

**Purpose:** One-time use. Once `usedAt` is set, the token cannot be reused. Expires after 15 minutes.

### 2.5 EmailVerificationToken Model

```
┌─────────────────────────────────────────────────────────────┐
│ EmailVerificationToken                                      │
├─────────────────────────────────────────────────────────────┤
│ id          String    @id @default(cuid())                  │
│ token       String    @unique       ← 32-byte hex string    │
│ userId      String    → User (onDelete: Cascade)            │
│ expiresAt   DateTime                ← 24 hours from issue   │
│ usedAt      DateTime?               ← null = unused         │
│ createdAt   DateTime  @default(now())                       │
└─────────────────────────────────────────────────────────────┘
```

**Purpose:** One-time use. Sent on registration. User must click the link to set `emailVerifiedAt` on their User record before they can login.

---

## 3. Auth Modules Inventory

### 3.1 All Auth Endpoints

| # | Method | Endpoint | Auth? | Rate Limit | Purpose |
|---|--------|----------|-------|------------|---------|
| 1 | POST | `/api/auth/signup` | No | — | Register new account |
| 2 | POST | `/api/auth/signin` | No | 10/15min | Login with username + password |
| 3 | POST | `/api/auth/logout` | No | — | Invalidate refresh token |
| 4 | GET | `/api/auth/me` | Yes | — | Get current user profile |
| 5 | POST | `/api/auth/refresh-token` | No* | — | Exchange refresh token for new access token |
| 6 | POST | `/api/auth/forgot-password` | No | 3/15min | Request password reset email |
| 7 | POST | `/api/auth/reset-password` | No | — | Reset password with token |
| 8 | POST | `/api/auth/verify-email` | No | — | Verify email with token |
| 9 | POST | `/api/auth/resend-verification` | Yes | 3/15min | Resend verification email |

*\* Uses HTTP-only cookie instead of Authorization header*

### 3.2 User Management Endpoints (Related)

| Method | Endpoint | Auth | Role | Purpose |
|--------|----------|------|------|---------|
| PUT | `/api/users/me` | Yes | Any | Update own profile |
| PUT | `/api/users/me/password` | Yes | Any | Change own password |
| POST | `/api/users/me/uploadAvatar` | Yes | Any | Upload avatar to Cloudinary |
| GET | `/api/users` | Yes | Admin | List all users (paginated) |
| GET | `/api/users/:id` | Yes | Admin | Get user by ID |
| POST | `/api/users` | Yes | Admin | Create user (with role) |
| PUT | `/api/users/:id` | Yes | Admin | Update user (role, status) |
| DELETE | `/api/users/:id` | Yes | Admin | Deactivate user |

---

## 4. Registration Flow

### Step-by-Step

```
1. User fills signup form:
   - firstName, lastName, username (3+ chars), email, password (6+ chars)

2. Frontend validates with Zod schema (client-side)

3. POST /api/auth/signup → Backend:
   a. Validate request body (Zod)
   b. Check email uniqueness → 400 "Email đã được đăng ký" if exists
   c. Check username uniqueness → 400 "Tên đăng nhập đã tồn tại" if exists
   d. Hash password with bcrypt (10 salt rounds)
   e. Create User in DB:
      - role: CUSTOMER
      - isActive: true
      - emailVerifiedAt: null (unverified)
   f. Generate email verification token (crypto.randomBytes, 32 bytes, hex)
   g. Save EmailVerificationToken to DB (24-hour expiry)
   h. Send verification email asynchronously (non-blocking)
   i. Generate access token + refresh token
   j. Return 201: { accessToken, user }

4. Frontend receives response:
   - Does NOT auto-login (redirects to /signin)
   - Shows toast: "Đăng ký thành công"
   - User must verify email before login works
```

### Database State After Registration

```
┌── User ─────────────────────────────────────────────────┐
│ id: "clx9abc..."                                        │
│ email: "user@example.com"                               │
│ username: "newuser"                                     │
│ passwordHash: "$2a$10$..." (bcrypt)                     │
│ firstName: "Nguyen"                                     │
│ lastName: "Van A"                                       │
│ role: CUSTOMER                                          │
│ isActive: true                                          │
│ emailVerifiedAt: null  ← NOT YET VERIFIED               │
└─────────────────────────────────────────────────────────┘

┌── EmailVerificationToken ───────────────────────────────┐
│ id: "clx9def..."                                        │
│ token: "a3f8c2b1..." (64-char hex)                      │
│ userId: "clx9abc..."                                    │
│ expiresAt: 2026-03-22T10:00:00Z  (24h from now)        │
│ usedAt: null                                            │
└─────────────────────────────────────────────────────────┘
```

### Verification Email Content

```
Subject: "Xác Minh Email - Linea Jewelry"
Body: Welcome message + button linking to:
  https://your-domain.com/verify-email?token=a3f8c2b1...
Footer: "Link này sẽ hết hạn sau 24 giờ"
```

---

## 5. Login Flow

### Step-by-Step

```
1. User fills login form:
   - username (3+ chars), password (6+ chars)

2. Frontend validates with Zod (client-side)

3. POST /api/auth/signin → Backend:
   a. Rate limit check: max 10 attempts per 15 minutes per IP
      → 429 "Quá nhiều yêu cầu" if exceeded
   b. Find user by username
      → 401 "Thông tin đăng nhập không chính xác" if not found
   c. Check user.isActive
      → 401 "Tài khoản đã bị vô hiệu hóa" if false
   d. Compare password with bcrypt
      → 401 "Thông tin đăng nhập không chính xác" if mismatch
   e. CHECK EMAIL VERIFICATION:
      - If emailVerifiedAt is null:
        - Check if valid, unused, non-expired token exists
        - If no valid token: create new one + send email
        → 403 "Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn."
   f. Delete ALL existing refresh tokens for this user (clean slate)
   g. Generate new access token (15m) + refresh token (7d)
   h. Save refresh token to DB
   i. Set refresh token as HTTP-only cookie
   j. Return 200: { accessToken, user }

4. Frontend receives response:
   - Store accessToken in localStorage
   - Set user + isAuthenticated in Zustand store
   - Navigate to "/"
   - Show toast: "Đăng nhập thành công"
```

### Login Rejection Scenarios

| Scenario | HTTP Status | Error Message |
|----------|------------|---------------|
| Wrong username | 401 | "Thông tin đăng nhập không chính xác" |
| Wrong password | 401 | "Thông tin đăng nhập không chính xác" |
| Account deactivated | 401 | "Tài khoản đã bị vô hiệu hóa" |
| Email not verified | 403 | "Email chưa được xác minh..." |
| Too many attempts | 429 | "Quá nhiều yêu cầu..." |

**Security note:** Wrong username and wrong password return the **same error message** — this prevents attackers from determining whether a username exists.

---

## 6. Token System (JWT)

### 6.1 Dual-Token Architecture

| Property | Access Token | Refresh Token |
|----------|-------------|---------------|
| **Lifetime** | 15 minutes | 7 days |
| **Secret** | `JWT_SECRET` | `JWT_REFRESH_SECRET` (different!) |
| **Storage (client)** | `localStorage` | HTTP-only cookie |
| **Storage (server)** | Not stored | `RefreshToken` table in DB |
| **Sent via** | `Authorization: Bearer <token>` header | Cookie (automatic) |
| **Purpose** | Authenticate API requests | Obtain new access tokens |
| **Revocable?** | No (expires naturally) | Yes (delete from DB) |

### 6.2 JWT Payload

```typescript
{
  userId: "clx9abc...",
  email: "user@example.com",
  role: "CUSTOMER"    // or "STAFF" or "ADMIN"
}
```

Both tokens share the same payload structure but use different secrets and expiry times.

### 6.3 Token Refresh Flow (Automatic)

```
1. Frontend makes API request with expired access token
2. Backend returns 401 Unauthorized
3. Axios response interceptor catches the 401:
   a. If already refreshing: queue this request to retry later
   b. If not refreshing yet:
      - POST /api/auth/refresh-token (with cookie containing refresh token)
      - Backend validates:
        i.   Cookie exists → 401 if missing
        ii.  JWT signature valid → 401 if invalid
        iii. Token exists in RefreshToken table → 401 if revoked
        iv.  Token not expired → 401 if expired (delete from DB)
        v.   User exists and isActive → 401 if not
      - TOKEN ROTATION:
        i.   Delete old refresh token from DB
        ii.  Generate new access token + new refresh token
        iii. Save new refresh token to DB
        iv.  Set new refresh token cookie
        v.   Return new access token
   c. Frontend stores new access token in localStorage
   d. Retries original failed request with new token
   e. Processes any queued requests with new token

4. If refresh fails:
   - Remove stale access token from localStorage
   - User must login again
```

### 6.4 Why Token Rotation?

Token rotation means each refresh token can only be used **once**. After use, it's deleted and a new one is created. This prevents **replay attacks** — if an attacker steals a refresh token after it's been used, it won't work because it's already been deleted from the database.

### 6.5 Cookie Configuration

```typescript
{
  httpOnly: true,          // JavaScript cannot read this cookie (XSS protection)
  secure: true,            // Only sent over HTTPS (production only)
  sameSite: 'lax',         // Sent on same-site requests + top-level navigations
  maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days in milliseconds
  path: '/'                // Available on all paths
}
```

---

## 7. Email Verification Flow

### Why Required?
Login is **blocked** until email is verified. This prevents:
- Fake accounts with disposable emails
- Typo-based account creation (wrong email)
- Spam/bot registrations

### Flow

```
1. REGISTRATION triggers:
   → Generate token (crypto.randomBytes, 32 bytes → 64-char hex)
   → Save EmailVerificationToken (24-hour TTL)
   → Send email with link: {FRONTEND_URL}/verify-email?token={token}

2. USER CLICKS LINK:
   → Frontend /verify-email page reads ?token= from URL
   → POST /api/auth/verify-email { token }
   → Backend:
     a. Lookup token in EmailVerificationToken table
        → 400 if not found
     b. Check usedAt is null
        → 400 if already used
     c. Check expiresAt > now
        → 400 if expired
     d. Transaction:
        - Set User.emailVerifiedAt = now()
        - Set token.usedAt = now()
     e. Return 200 "Xác minh email thành công"

3. FRONTEND shows success screen:
   → Green checkmark icon
   → "Xác minh email thành công!"
   → Links to home page or sign in

4. USER CAN NOW LOGIN
```

### Resend Flow

```
If token expired or user didn't receive email:
1. POST /api/auth/resend-verification (requires access token)
   → Rate limit: 3 attempts per 15 minutes
   → Check user exists
   → If already verified → 200 "Email đã được xác minh"
   → Delete all existing verification tokens for user
   → Generate new token (24-hour TTL)
   → Send new verification email
   → Return 200 "Đã gửi email xác minh"
```

### Auto-Resend on Login Attempt

If an unverified user tries to login:
1. Backend checks if a valid (non-expired, unused) token exists
2. If no valid token → creates a new one and sends email automatically
3. Returns 403 with message to check email

---

## 8. Password Reset Flow

### Step 1: Request Reset

```
1. User clicks "Quên mật khẩu?" on login page
2. Navigates to /reset-password (Email Phase)
3. Enters email address
4. POST /api/auth/forgot-password { email }
   → Rate limit: 3 attempts per 15 minutes
   → Backend:
     a. Lookup user by email
     b. If user found:
        - Delete all existing reset tokens for user
        - Generate secure token (32 bytes hex)
        - Create PasswordResetToken (15-minute TTL)
        - Send email with link: {FRONTEND_URL}/reset-password?token={token}
     c. If user NOT found: do nothing (but still return 200)
   → ALWAYS return 200 "Nếu email tồn tại, liên kết đặt lại đã được gửi"

SECURITY: Same response whether email exists or not → prevents email enumeration
```

### Step 2: Reset Password

```
1. User clicks link in email → /reset-password?token={token}
2. Frontend detects ?token= → shows New Password Phase
3. User enters new password + confirmation
4. POST /api/auth/reset-password { token, newPassword }
   → Backend:
     a. Lookup token in PasswordResetToken
        → 400 if not found
     b. Check usedAt is null
        → 400 if already used
     c. Check expiresAt > now
        → 400 if expired
     d. Hash new password (bcrypt, 10 rounds)
     e. ATOMIC TRANSACTION:
        - Update User.passwordHash
        - Set token.usedAt = now()
        - DELETE ALL RefreshTokens for this user
          (forces logout on ALL devices)
     f. Return 200 "Mật khẩu đã được đặt lại"

5. Frontend navigates to /signin
6. User must login with new password
```

### Database State After Reset

```
┌── User ─────────────────────────────────────────────────┐
│ passwordHash: "$2a$10$NEW_HASH..."  ← updated           │
└─────────────────────────────────────────────────────────┘

┌── PasswordResetToken ───────────────────────────────────┐
│ usedAt: 2026-03-21T14:30:00Z  ← marked as consumed     │
└─────────────────────────────────────────────────────────┘

┌── RefreshToken ─────────────────────────────────────────┐
│ (ALL DELETED — user logged out everywhere)              │
└─────────────────────────────────────────────────────────┘
```

---

## 9. Logout & Session Invalidation

### Regular Logout

```
1. User clicks "Đăng Xuất"
2. Frontend useLogout() hook:
   a. Navigate to "/" FIRST (prevents route guard race condition)
   b. Call authStore.logout():
      - POST /api/auth/logout
        → Backend reads refreshToken from cookie
        → Deletes token from RefreshToken table (revokes)
        → Clears refreshToken cookie
      - Remove accessToken from localStorage
      - Set user = null, isAuthenticated = false
      - Briefly set isInitialized = false, then back to true
   c. Show toast: "Đã đăng xuất thành công"
```

### Force Logout (All Devices)

These events delete ALL refresh tokens for a user, forcing logout everywhere:

| Event | Trigger |
|-------|---------|
| Password reset | `resetPassword()` deletes all RefreshTokens |
| Password change | `changePassword()` deletes all RefreshTokens |
| Account deactivation | `adminDeactivateUser()` deletes all RefreshTokens |
| New login | `signin()` deletes all existing RefreshTokens before creating new one |

**Note:** Login clears all old tokens — this means **only one active session at a time per user**. Each new login invalidates all previous sessions.

---

## 10. Role-Based Access Control (RBAC)

### 10.1 Three-Tier Role System

```
┌───────────────────────────────────────────────────────┐
│                      ADMIN                            │
│  Full system control. User management. Publishing.    │
├───────────────────────────────────────────────────────┤
│                      STAFF                            │
│  Product/order/inventory management. Cannot publish   │
│  or delete products. Cannot manage users.             │
├───────────────────────────────────────────────────────┤
│                     CUSTOMER                          │
│  Browse, buy, review, manage own account.             │
└───────────────────────────────────────────────────────┘
```

**Important:** There is **no implicit hierarchy**. Each route explicitly declares which roles can access it. Being ADMIN does not automatically grant STAFF permissions — both must be listed.

### 10.2 Backend Middleware Stack

Every protected route uses this pattern:

```typescript
// Example: Product deletion (Admin only)
router.delete('/:id',
  verifyToken,                    // 1. Check JWT is valid
  authorize('ADMIN'),             // 2. Check role is ADMIN
  validate(deleteProductSchema),  // 3. Validate request
  productController.remove        // 4. Execute
);

// Example: Order management (Admin or Staff)
router.put('/:id/status',
  verifyToken,
  authorize('ADMIN', 'STAFF'),
  validate(updateOrderStatusSchema),
  orderController.updateStatus
);
```

**`verifyToken` middleware** (`backend/src/middlewares/auth.ts`):
1. Read `Authorization: Bearer <token>` header
2. Verify JWT signature with `JWT_SECRET`
3. Decode payload → attach to `req.user`
4. If invalid/expired → 401

**`authorize(...roles)` middleware** (`backend/src/middlewares/authorize.ts`):
1. Check `req.user` exists (must come after `verifyToken`)
2. Check `req.user.role` is in the allowed roles list
3. If not → 403 "You do not have permission to access this resource"

### 10.3 Complete Route Protection Map

#### Public Routes (No Auth)
```
GET    /api/products              — List active products
GET    /api/products/:slug        — Product detail
GET    /api/categories            — List categories
GET    /api/reviews/product/:id   — Product reviews
POST   /api/auth/signup           — Register
POST   /api/auth/signin           — Login
POST   /api/auth/logout           — Logout
POST   /api/auth/refresh-token    — Refresh
POST   /api/auth/forgot-password  — Forgot password
POST   /api/auth/reset-password   — Reset password
POST   /api/auth/verify-email     — Verify email
GET    /api/health                — Health check
```

#### Customer Routes (Any Authenticated User)
```
GET    /api/auth/me               — Get profile
POST   /api/auth/resend-verification — Resend email
PUT    /api/users/me              — Update profile
PUT    /api/users/me/password     — Change password
POST   /api/users/me/uploadAvatar — Upload avatar
GET    /api/users/me/addresses    — List addresses
POST   /api/users/me/addresses    — Create address
PUT    /api/users/me/addresses/:id  — Update address
DELETE /api/users/me/addresses/:id  — Delete address
POST   /api/orders                — Create order
GET    /api/orders/me             — My orders
GET    /api/orders/me/:id         — Order detail
PUT    /api/orders/me/:id/cancel  — Cancel order
POST   /api/cart                  — Add to cart
GET    /api/cart                  — Get cart
PUT    /api/cart/:productId       — Update cart item
DELETE /api/cart/:productId       — Remove from cart
DELETE /api/cart                  — Clear cart
GET    /api/wishlist              — Get wishlist
POST   /api/wishlist/:productId   — Add to wishlist
DELETE /api/wishlist/:productId   — Remove from wishlist
POST   /api/reviews               — Create review
PUT    /api/reviews/:id           — Update review
DELETE /api/reviews/:id           — Delete review
POST   /api/vouchers/validate     — Validate voucher
POST   /api/payments/vnpay/create-url — Payment URL
```

#### Staff + Admin Routes
```
GET    /api/products/admin        — List all products (any status)
POST   /api/products              — Create product
PUT    /api/products/:id          — Update product
GET    /api/orders                — All orders
GET    /api/orders/:id            — Any order detail
PUT    /api/orders/:id/status     — Update order status
GET    /api/inventory             — List inventory
POST   /api/inventory             — Create inventory transaction
GET    /api/inventory/low-stock   — Low stock alerts
GET    /api/reviews               — All reviews
GET    /api/vouchers              — List vouchers
POST   /api/vouchers              — Create voucher
PUT    /api/vouchers/:id          — Update voucher
DELETE /api/vouchers/:id          — Delete voucher
```

#### Admin Only Routes
```
DELETE /api/products/:id          — Delete product
PATCH  /api/products/bulk-status  — Bulk status update
GET    /api/users                 — List users
GET    /api/users/:id             — Get user
POST   /api/users                 — Create user
PUT    /api/users/:id             — Update user
DELETE /api/users/:id             — Deactivate user
GET    /api/audit-logs            — View audit logs
```

### 10.4 Frontend Permission System

**File:** `src/config/permissions.ts`

```typescript
// Page-level access
const PAGE_ACCESS = {
  "/dashboard":            ["ADMIN", "STAFF"],
  "/dashboard/products":   ["ADMIN", "STAFF"],
  "/dashboard/categories": ["ADMIN"],
  "/dashboard/orders":     ["ADMIN", "STAFF"],
  "/dashboard/customers":  ["ADMIN", "STAFF"],
  "/dashboard/vouchers":   ["ADMIN"],
  "/dashboard/inventory":  ["ADMIN", "STAFF"],
  "/dashboard/suppliers":  ["ADMIN"],
  "/dashboard/staff":      ["ADMIN"],
  "/dashboard/reports":    ["ADMIN"],
  "/dashboard/settings":   ["ADMIN"],
  "/dashboard/audit-logs": ["ADMIN"],
};

// Action-level permissions
const ACTION_PERMISSIONS = {
  "product:delete":     ["ADMIN"],
  "product:publish":    ["ADMIN"],
  "category:delete":    ["ADMIN"],
  "supplier:delete":    ["ADMIN"],
  "order:force-cancel": ["ADMIN"],
};
```

**Usage in components:**
```typescript
const { can } = usePermission();

// Hide delete button for non-admins
{can("product:delete") && <DeleteButton />}
```

---

## 11. Frontend Route Guards

### 11.1 Three Guard Components

| Guard | File | Protects | Logic |
|-------|------|----------|-------|
| `GuestRoute` | `src/components/auth/GuestRoute.tsx` | `/signin`, `/signup`, `/reset-password` | If authenticated → redirect to `/`. Prevents logged-in users from seeing login page. |
| `ProtectedRoute` | `src/components/auth/ProtectedRoute.tsx` | `/account/*` | If not authenticated → redirect to `/signin`. Ensures only logged-in users access account pages. |
| `AdminRoute` | `src/components/auth/AdminRoute.tsx` | `/dashboard/*` | If not authenticated → `/signin`. If role is CUSTOMER → `/`. Only ADMIN and STAFF can access. |

### 11.2 Hydration Guard

All three guards check `isInitialized` first:
```typescript
if (!isInitialized) return null;  // Render nothing while hydrating
```

**Why?** On page load, the app calls `hydrate()` which checks localStorage for a token and validates it against `/auth/me`. Until this completes, we don't know if the user is logged in. Without this guard:
- A logged-in user refreshing `/account` would briefly see a redirect to `/signin`
- A logged-out user refreshing `/signin` might briefly see the dashboard

### 11.3 Route Structure in App.tsx

```tsx
<Routes>
  {/* Public routes — accessible by anyone */}
  <Route path="/" element={<Index />} />
  <Route path="/product/:productId" element={<ProductDetail />} />
  <Route path="/verify-email" element={<VerifyEmail />} />
  ...

  {/* Guest routes — only for unauthenticated users */}
  <Route element={<GuestRoute />}>
    <Route path="/signin" element={<SignInPage />} />
    <Route path="/signup" element={<SignUpPage />} />
    <Route path="/reset-password" element={<ResetPassWord />} />
  </Route>

  {/* Protected routes — authenticated users only */}
  <Route element={<ProtectedRoute />}>
    <Route path="/account" element={<AccountLayout />}>
      <Route path="dashboard" element={<AccountDashboard />} />
      <Route path="profile" element={<EditProfile />} />
      <Route path="change-password" element={<ChangePassword />} />
      <Route path="orders" element={<Orders />} />
      <Route path="addresses" element={<Addresses />} />
    </Route>
  </Route>

  {/* Admin routes — ADMIN/STAFF only */}
  <Route element={<AdminRoute />}>
    <Route path="/dashboard" element={<AdminLayout />}>
      <Route path="products" element={<AdminProducts />} />
      <Route path="orders" element={<AdminOrders />} />
      <Route path="inventory" element={<AdminInventory />} />
      ...
    </Route>
  </Route>
</Routes>
```

---

## 12. Account Management

### 12.1 Account Pages

| Page | Route | Purpose |
|------|-------|---------|
| Dashboard | `/account/dashboard` | Welcome, stats (total orders, favorites, member since), recent orders |
| Profile | `/account/profile` | Edit firstName, lastName, phone. Upload avatar. Email is read-only. |
| Change Password | `/account/change-password` | Enter current password + new password. Password strength indicator. Forces re-login. |
| Orders | `/account/orders` | List all user's orders with status, pagination |
| Addresses | `/account/addresses` | CRUD shipping/billing addresses. Set default. |

### 12.2 Change Password Flow

```
1. User enters current password + new password + confirmation
2. Frontend validates:
   - newPassword ≥ 8 characters
   - confirmPassword matches newPassword
   - newPassword ≠ currentPassword
3. PUT /api/users/me/password { currentPassword, newPassword }
   → Backend:
     a. Find user by ID (from JWT)
     b. Verify current password with bcrypt
        → 400 if incorrect
     c. Hash new password
     d. Update User.passwordHash
     e. DELETE ALL RefreshTokens (force logout everywhere)
     f. Return 200
4. Frontend calls logout() → redirects to /signin
5. User must login with new password
```

### 12.3 Avatar Upload Flow

```
1. User clicks avatar → file picker opens
2. Frontend creates FormData with image file
3. POST /api/users/me/uploadAvatar (multipart/form-data)
   → Backend:
     a. Multer processes file upload
     b. Upload to Cloudinary
     c. Update User.avatarUrl and User.avatarId
     d. Return updated user
4. Frontend updates authStore.user with new avatar
```

---

## 13. Security Features Audit

### Implemented

| Feature | Implementation | File |
|---------|---------------|------|
| Password hashing | bcryptjs, 10 salt rounds | `backend/src/utils/hash.ts` |
| JWT authentication | Dual-token (access + refresh) | `backend/src/utils/jwt.ts` |
| HTTP-only cookies | Refresh token in secure cookie | `authController.ts` |
| Token rotation | Old refresh token deleted on use | `authController.ts` |
| Rate limiting | express-rate-limit (login: 10/15m, email: 3/15m) | `backend/src/middlewares/rateLimiter.ts` |
| CORS | Configured origin, credentials | `backend/src/config/cors.ts` |
| Security headers | Helmet (XSS, CSP, sniffing) | `backend/src/app.ts` |
| Email verification | Required before login, 24h token | `authController.ts` |
| Password reset | One-time token, 15m expiry, forces re-login | `authController.ts` |
| RBAC | 3-tier role system, per-route middleware | `backend/src/middlewares/authorize.ts` |
| Input validation | Zod schemas on all endpoints | `backend/src/validations/` |
| Email enumeration prevention | Same response for existing/non-existing emails | `forgotPassword` |
| Credential error obfuscation | Same error for wrong username and wrong password | `signin` |
| Server-side token revocation | RefreshTokens stored in DB, deleted on logout/reset | `RefreshToken` model |
| Forced logout on password change | All refresh tokens deleted | `userService.changePassword()` |
| Account deactivation | `isActive` flag blocks login + revokes tokens | `userService.adminDeactivateUser()` |
| Audit logging | AuditLog model with entity tracking | `backend/src/services/auditLogService.ts` |
| Secure token generation | `crypto.randomBytes(32)` for reset/verification | `backend/src/utils/tokenGenerator.ts` |

### Not Implemented

| Feature | Status | Risk Level | Notes |
|---------|--------|------------|-------|
| CSRF protection | Not needed | Low | Stateless JWT API — CSRF mainly affects cookie-based session auth. The refresh token cookie uses `sameSite: 'lax'`. |
| Two-Factor Auth (2FA) | Not implemented | Medium | No TOTP/authenticator support. Could be added for admin accounts. |
| OAuth / Social Login | Not implemented | Low | No Google/Facebook/GitHub login. System is email/password only. |
| Account lockout | Not implemented | Medium | Failed login attempts are rate-limited by IP, but not tracked per account. An attacker could use different IPs. |
| Login history | Not implemented | Low | AuditLog model exists but login events are not recorded. |
| IP tracking | Partial | Low | AuditLog has `ipAddress` field but it's not populated in auth controllers. |
| Password complexity | Minimal | Medium | Only min 6 chars required. No uppercase/lowercase/number/special char requirements. Frontend shows strength indicator but backend doesn't enforce. |
| Token blacklist | Not needed | Low | System deletes tokens from DB on revocation — equivalent to blacklisting. |

---

## 14. Industry Comparison

### How Does Linea Compare?

| Feature | Linea Jewelry | Industry Standard | Notes |
|---------|--------------|-------------------|-------|
| **Auth method** | Email/password + JWT | Same | Most common for e-commerce |
| **Token architecture** | Dual-token (access + refresh) | Same | Standard pattern (Auth0, Firebase) |
| **Token storage** | Access in localStorage, refresh in HTTP-only cookie | Same | Best practice for SPAs |
| **Token rotation** | Yes (refresh token rotated on use) | Best practice | Prevents replay attacks |
| **Password hashing** | bcrypt, 10 rounds | Standard | OWASP recommended |
| **Email verification** | Required before login | Common | Shopify, Amazon require it |
| **Password reset** | Email link, one-time token, 15m expiry | Standard | Same as most platforms |
| **RBAC** | 3-tier (Customer/Staff/Admin) | Common | Shopify has similar tiers |
| **Rate limiting** | IP-based, per endpoint | Standard | Good baseline protection |
| **Social login** | Not implemented | Common | Most e-commerce offers Google/Facebook |
| **2FA** | Not implemented | Growing | Increasingly expected for admin accounts |
| **Session management** | Single session (login clears old tokens) | Varies | Some allow multiple sessions |

### Comparison with Specific Platforms

**vs. Shopify:**
- Shopify uses OAuth for third-party app auth + session tokens for storefront
- Shopify supports Google/Apple social login
- Shopify has mandatory 2FA for admin accounts
- Linea's RBAC is simpler but sufficient for its scale

**vs. WooCommerce:**
- WooCommerce uses WordPress authentication (cookies + nonces)
- WooCommerce REST API uses OAuth 1.0a or application passwords
- Linea's JWT approach is more modern and stateless

**vs. Standard SPA + API Pattern (Auth0/Firebase):**
- Linea follows the same dual-token pattern
- Auth0/Firebase provide built-in social login, 2FA, and anomaly detection
- Linea implements the core pattern correctly but without advanced features

### Verdict
Linea implements the **core authentication and authorization patterns correctly** and follows industry best practices for a JWT-based SPA. The missing features (2FA, social login, account lockout) are common in production systems but not critical for a project at this stage.

---

## 15. System Diagrams

### 15.1 Registration & Email Verification Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant F as Frontend (React)
    participant B as Backend (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email (SMTP)

    U->>F: Fill signup form
    F->>F: Validate with Zod
    F->>B: POST /api/auth/signup
    B->>DB: Check email uniqueness
    B->>DB: Check username uniqueness
    B->>B: Hash password (bcrypt, 10 rounds)
    B->>DB: Create User (emailVerifiedAt: null)
    B->>B: Generate secure token (32 bytes hex)
    B->>DB: Save EmailVerificationToken (24h TTL)
    B-->>E: Send verification email (async)
    B->>F: 201 { accessToken, user }
    F->>U: Redirect to /signin + toast

    Note over U,E: User checks email...

    U->>F: Click verification link
    F->>B: POST /api/auth/verify-email { token }
    B->>DB: Lookup token
    B->>DB: Check not used & not expired
    B->>DB: Set User.emailVerifiedAt = now()
    B->>DB: Set token.usedAt = now()
    B->>F: 200 "Xác minh email thành công"
    F->>U: Show success screen

    Note over U,F: User can now login
```

### 15.2 Login Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant F as Frontend (React)
    participant B as Backend (Express)
    participant DB as Database (PostgreSQL)

    U->>F: Enter username + password
    F->>F: Validate with Zod
    F->>B: POST /api/auth/signin

    B->>B: Rate limit check (10/15min)
    B->>DB: Find user by username
    B->>B: Check user.isActive
    B->>B: Compare password (bcrypt)
    B->>DB: Check emailVerifiedAt != null

    alt Email not verified
        B->>F: 403 "Email chưa được xác minh"
        F->>U: Show verification required message
    else Email verified
        B->>DB: Delete ALL old RefreshTokens
        B->>B: Generate access token (15m)
        B->>B: Generate refresh token (7d)
        B->>DB: Save RefreshToken
        B->>F: 200 { accessToken, user } + Set-Cookie: refreshToken
        F->>F: Store accessToken in localStorage
        F->>F: Set user + isAuthenticated in Zustand
        F->>U: Navigate to "/" + toast
    end
```

### 15.3 Token Refresh Flow (Automatic)

```mermaid
sequenceDiagram
    participant F as Frontend (Axios)
    participant B as Backend (Express)
    participant DB as Database

    F->>B: API request (expired access token)
    B->>F: 401 Unauthorized

    F->>F: Interceptor catches 401
    F->>B: POST /api/auth/refresh-token (cookie)

    B->>B: Verify refresh JWT signature
    B->>DB: Lookup token in RefreshToken table
    B->>DB: Check not expired

    alt Token valid
        B->>DB: DELETE old refresh token (rotation)
        B->>B: Generate new access + refresh tokens
        B->>DB: Save new RefreshToken
        B->>F: 200 { accessToken } + new cookie
        F->>F: Update localStorage
        F->>B: Retry original request (new token)
        B->>F: Original response
    else Token invalid/revoked
        B->>F: 401 Unauthorized
        F->>F: Clear localStorage
        F->>F: User must login again
    end
```

### 15.4 Password Reset Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant DB as Database
    participant E as Email

    U->>F: Click "Quên mật khẩu?"
    F->>U: Show email input form

    U->>F: Enter email
    F->>B: POST /api/auth/forgot-password { email }
    B->>B: Rate limit (3/15min)
    B->>DB: Lookup user by email

    alt User exists
        B->>DB: Delete old reset tokens
        B->>B: Generate token (32 bytes hex)
        B->>DB: Save PasswordResetToken (15min TTL)
        B-->>E: Send reset email
    end

    B->>F: 200 (always — privacy)
    F->>U: "Kiểm tra hộp thư"

    Note over U,E: User clicks link in email...

    U->>F: /reset-password?token=abc123
    F->>U: Show new password form

    U->>F: Enter new password + confirm
    F->>B: POST /api/auth/reset-password { token, newPassword }
    B->>DB: Lookup & validate token
    B->>B: Hash new password (bcrypt)
    B->>DB: Update User.passwordHash
    B->>DB: Mark token usedAt
    B->>DB: DELETE ALL RefreshTokens (force logout)
    B->>F: 200 "Mật khẩu đã được đặt lại"
    F->>U: Redirect to /signin
```

### 15.5 RBAC & Route Guard System

```mermaid
flowchart TD
    A[User opens page] --> B{isInitialized?}
    B -->|No| C[Show nothing - hydrating]
    B -->|Yes| D{Which route?}

    D -->|/signin, /signup| E{isAuthenticated?}
    E -->|Yes| F[Redirect to /]
    E -->|No| G[Show auth page]

    D -->|/account/*| H{isAuthenticated?}
    H -->|No| I[Redirect to /signin]
    H -->|Yes| J[Show account page]

    D -->|/dashboard/*| K{isAuthenticated?}
    K -->|No| L[Redirect to /signin]
    K -->|Yes| M{role?}
    M -->|CUSTOMER| N[Redirect to /]
    M -->|STAFF or ADMIN| O[Show dashboard]

    D -->|Public routes| P[Show page - no check]

    style C fill:#ffd700,stroke:#333,color:#000
    style F fill:#ff6b6b,stroke:#333,color:#000
    style I fill:#ff6b6b,stroke:#333,color:#000
    style L fill:#ff6b6b,stroke:#333,color:#000
    style N fill:#ff6b6b,stroke:#333,color:#000
```

### 15.6 Complete Auth Architecture Overview

```mermaid
flowchart TB
    subgraph Frontend["Frontend (React + Zustand)"]
        UI[Auth Pages<br/>SignIn / SignUp / Reset / Verify]
        Store[Auth Store<br/>user, isAuthenticated, isInitialized]
        Guards[Route Guards<br/>GuestRoute / ProtectedRoute / AdminRoute]
        Interceptor[Axios Interceptor<br/>Auto-refresh on 401]
        Perms[Permission System<br/>PAGE_ACCESS + ACTION_PERMISSIONS]
    end

    subgraph Backend["Backend (Express + TypeScript)"]
        Routes[Auth Routes<br/>9 endpoints]
        MW[Middleware Stack<br/>verifyToken → authorize → validate]
        Controller[Auth Controller<br/>signup, signin, logout, refresh,<br/>forgot, reset, verify, resend, me]
        UserSvc[User Service<br/>profile, password, avatar, admin CRUD]
        EmailSvc[Email Service<br/>Nodemailer + SMTP]
    end

    subgraph Security["Security Layer"]
        JWT[JWT Utils<br/>generate + verify]
        Hash[Password Hash<br/>bcrypt, 10 rounds]
        RateLimit[Rate Limiter<br/>express-rate-limit]
        TokenGen[Token Generator<br/>crypto.randomBytes]
    end

    subgraph Database["PostgreSQL (Prisma)"]
        UserDB[(User)]
        RefreshDB[(RefreshToken)]
        ResetDB[(PasswordResetToken)]
        VerifyDB[(EmailVerificationToken)]
    end

    UI --> Store
    Store --> Interceptor
    Interceptor --> Routes
    Guards --> Store
    Perms --> Store
    Routes --> MW --> Controller
    Controller --> JWT
    Controller --> Hash
    Controller --> TokenGen
    Controller --> EmailSvc
    Controller --> UserSvc
    Routes --> RateLimit
    Controller --> UserDB
    Controller --> RefreshDB
    Controller --> ResetDB
    Controller --> VerifyDB
```

### 15.7 Token Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> Created : User logs in

    state "Access Token (15m)" as AT {
        [*] --> Active_AT
        Active_AT --> Expired_AT : 15 minutes pass
        Active_AT --> Used_AT : Sent with API requests
        Used_AT --> Active_AT : Still valid
        Expired_AT --> Refreshed : Axios interceptor
        Refreshed --> Active_AT : New token received
        Expired_AT --> Dead_AT : Refresh fails
    }

    state "Refresh Token (7d)" as RT {
        [*] --> Active_RT
        Active_RT --> Rotated : Used to refresh
        Rotated --> [*] : Old token deleted from DB
        Active_RT --> Revoked : Logout / password change
        Revoked --> [*] : Deleted from DB
        Active_RT --> Expired_RT : 7 days pass
        Expired_RT --> [*] : Deleted from DB
    }

    Dead_AT --> [*] : User must login again
```

---

## Quick Reference: 5W1H Answer Card

Use this card to quickly answer instructor questions:

| Question | Answer |
|----------|--------|
| **What is the auth system?** | JWT-based stateless authentication with dual tokens (access 15m + refresh 7d) and three-tier RBAC (Customer/Staff/Admin) |
| **Who uses it?** | Customers (self-register), Staff (admin-created), Admin (system admin). Each role has explicit route-level permissions. |
| **Where is it implemented?** | Backend: Express middleware chain (verifyToken → authorize). Frontend: Zustand store + Axios interceptors + React Router guards. Database: 4 models (User, RefreshToken, PasswordResetToken, EmailVerificationToken). |
| **When do tokens change?** | Access token refreshes every 15m automatically. Refresh token rotates on each use. All tokens revoked on password change/reset/deactivation. |
| **Why dual tokens?** | Access tokens are short-lived for security (stolen token expires quickly). Refresh tokens are long-lived for UX (user doesn't re-login constantly). Refresh stored in HTTP-only cookie (safe from XSS). |
| **How does login work?** | Validate credentials → check email verified → delete old refresh tokens → generate new access + refresh → store refresh in DB + cookie → return access token. |
| **How does RBAC work?** | Backend: `authorize('ADMIN', 'STAFF')` middleware checks `req.user.role` from JWT. Frontend: `AdminRoute` guard checks role before rendering. `usePermission()` hook controls button visibility. |
| **How is security handled?** | bcrypt hashing, HTTP-only secure cookies, token rotation, rate limiting (10 login/15m), email enumeration prevention, credential error obfuscation, forced logout on password change. |
| **What's not implemented?** | 2FA, OAuth/social login, account lockout (per-account), login history, password complexity rules beyond min length. |
| **How does it compare to industry?** | Follows the same dual-token pattern as Auth0/Firebase. RBAC matches Shopify's tier model. Missing social login and 2FA compared to mature platforms. |
