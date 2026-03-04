# Phase 2: Authentication System — Implementation Reference

JWT-based authentication for the Linea Jewelry e-commerce platform. Built with Express + Prisma (backend) and React + Zustand (frontend). Covers registration, login, logout, profile retrieval, token refresh with rotation, and password reset. This is Phase 2 of the project build — Phase 1 established the schema and scaffolding.

---

## 1. Quick Start

### 1.1 Backend Environment Variables

Create `backend/.env` from `backend/.env.example`:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3001` | Express server port |
| `NODE_ENV` | No | `development` | `development` or `production` |
| `DATABASE_URL` | **Yes** | — | Neon PostgreSQL connection string (pooled) |
| `DIRECT_URL` | **Yes** | — | Neon direct connection (for migrations) |
| `JWT_SECRET` | **Yes** | — | HMAC secret for access + reset tokens |
| `JWT_REFRESH_SECRET` | **Yes** | — | Separate HMAC secret for refresh tokens |
| `JWT_EXPIRES_IN` | No | `15m` | Access token TTL |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh token TTL |
| `CORS_ORIGIN` | No | `http://localhost:8080` | Allowed frontend origin |

### 1.2 Frontend Environment Variables

Create `.env` in project root:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_URL` | No | `http://localhost:3001` | Backend base URL |
| `VITE_APP_NAME` | No | `Linea` | App display name |

### 1.3 Database Setup

```bash
cd backend
cp .env.example .env          # Fill in DATABASE_URL, JWT secrets
npx prisma migrate dev        # Apply migrations
npx prisma generate           # Generate Prisma client
```

### 1.4 Run

```bash
# Terminal 1 — backend on :3001
cd backend && npm run dev

# Terminal 2 — frontend on :8080
npm run dev
```

---

## 2. Database Schema

### Role Enum

```prisma
enum Role {
  CUSTOMER    // Default for new registrations
  STAFF
  ADMIN
}
```

### User Model

```prisma
model User {
  id            String         @id @default(cuid())
  email         String         @unique
  username      String         @unique
  passwordHash  String
  firstName     String
  lastName      String
  phone         String?
  avatarUrl     String?
  role          Role           @default(CUSTOMER)
  isActive      Boolean        @default(true)
  addresses     UserAddress[]
  refreshTokens RefreshToken[]
  orders        Order[]
  reviews       Review[]
  wishlistItems WishlistItem[]
  cartItems     CartItem[]
  auditLogs     AuditLog[]
  // ... other relations omitted for brevity
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  @@map("users")
}
```

> `passwordHash` is stripped by `serializeUser()` in `authController.ts` — it never reaches API responses.

### RefreshToken Model

```prisma
model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())
  @@map("refresh_tokens")
}
```

Cascade delete: when a User is deleted, all their RefreshTokens are removed automatically.

---

## 3. API Reference

**Base URL:** `http://localhost:3001/api/auth`

**Response conventions:**

| Outcome | Shape |
|---------|-------|
| Success | `{ success: true, data: T }` |
| Success (message only) | `{ success: true, message: string }` |
| Error | `{ success: false, message: string }` |
| Validation error (400) | `{ success: false, message: "Validation failed", errors: [{ field, message }] }` |

---

### 3.1 POST /api/auth/signup

**Auth:** Public

**Request body:**

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `email` | string | Yes | Valid email format |
| `username` | string | Yes | Min 3 characters |
| `password` | string | Yes | Min 6 characters |
| `firstName` | string | Yes | Min 1 character |
| `lastName` | string | Yes | Min 1 character |
| `phone` | string | No | — |

**Success response (201):**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "clx1abc2d0001...",
      "email": "user@example.com",
      "username": "testuser",
      "firstName": "Test",
      "lastName": "User",
      "phone": null,
      "avatarUrl": null,
      "role": "CUSTOMER",
      "isActive": true,
      "createdAt": "2026-03-01T10:00:00.000Z",
      "updatedAt": "2026-03-01T10:00:00.000Z"
    }
  }
}
```

**Also sets:** `refreshToken` HTTP-only cookie (7d, SameSite lax).

**Error responses:**

| Status | Condition | Body |
|--------|-----------|------|
| 400 | Validation failed | `{ success: false, message: "Validation failed", errors: [...] }` |
| 400 | Email taken | `{ success: false, message: "Email already registered" }` |
| 400 | Username taken | `{ success: false, message: "Username taken" }` |

**curl:**

```bash
curl -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"user@example.com","username":"testuser","password":"pass123","firstName":"Test","lastName":"User"}'
```

---

### 3.2 POST /api/auth/signin

**Auth:** Public

**Request body:**

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `username` | string | Yes | Min 1 character |
| `password` | string | Yes | Min 1 character |

**Success response (200):**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "clx1abc2d0001...",
      "email": "user@example.com",
      "username": "testuser",
      "firstName": "Test",
      "lastName": "User",
      "phone": null,
      "avatarUrl": null,
      "role": "CUSTOMER",
      "isActive": true,
      "createdAt": "2026-03-01T10:00:00.000Z",
      "updatedAt": "2026-03-01T10:00:00.000Z"
    }
  }
}
```

**Also sets:** `refreshToken` HTTP-only cookie. Deletes all previous refresh tokens for this user before issuing new ones.

**Error responses:**

| Status | Condition | Body |
|--------|-----------|------|
| 400 | Validation failed | `{ success: false, message: "Validation failed", errors: [...] }` |
| 401 | Wrong username or password | `{ success: false, message: "Invalid credentials" }` |
| 401 | Account deactivated | `{ success: false, message: "Account is deactivated" }` |

**curl:**

```bash
curl -X POST http://localhost:3001/api/auth/signin \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"username":"testuser","password":"pass123"}'
```

---

### 3.3 POST /api/auth/logout

**Auth:** Public (best-effort — no auth required)

**Request body:** None. Reads `refreshToken` from cookie.

**Success response (200):**

```json
{ "success": true, "message": "Logged out" }
```

Deletes the refresh token from DB and clears the cookie. If no cookie is present, still returns 200.

**curl:**

```bash
curl -X POST http://localhost:3001/api/auth/logout \
  -b cookies.txt -c cookies.txt
```

---

### 3.4 GET /api/auth/me

**Auth:** Protected — requires `Authorization: Bearer <accessToken>`

**Request body:** None.

**Success response (200):**

```json
{
  "success": true,
  "data": {
    "id": "clx1abc2d0001...",
    "email": "user@example.com",
    "username": "testuser",
    "firstName": "Test",
    "lastName": "User",
    "phone": null,
    "avatarUrl": null,
    "role": "CUSTOMER",
    "isActive": true,
    "createdAt": "2026-03-01T10:00:00.000Z",
    "updatedAt": "2026-03-01T10:00:00.000Z"
  }
}
```

**Error responses:**

| Status | Condition | Body |
|--------|-----------|------|
| 401 | Missing/invalid token | `{ success: false, message: "Access token is required" }` |
| 401 | User not found / inactive | `{ success: false, message: "User not found" }` |

**curl:**

```bash
curl http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

---

### 3.5 POST /api/auth/refresh-token

**Auth:** Public — reads `refreshToken` from HTTP-only cookie.

**Request body:** None (empty `{}`).

**Success response (200):**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Also sets:** New `refreshToken` cookie (token rotation — old token deleted from DB, new one created).

**Error responses:**

| Status | Condition | Body |
|--------|-----------|------|
| 401 | No cookie | `{ success: false, message: "Refresh token required" }` |
| 401 | Token revoked (not in DB) | `{ success: false, message: "Refresh token revoked" }` |
| 401 | Token expired | `{ success: false, message: "Refresh token expired" }` |
| 401 | User not found / inactive | `{ success: false, message: "User not found" }` |

**curl:**

```bash
curl -X POST http://localhost:3001/api/auth/refresh-token \
  -b cookies.txt -c cookies.txt
```

---

### 3.6 POST /api/auth/forgot-password

**Auth:** Public

**Request body:**

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `email` | string | Yes | Valid email format |

**Success response (200) — always, regardless of whether email exists:**

```json
{
  "success": true,
  "message": "If the email exists, a reset link has been sent"
}
```

If the email matches a user, a 15-minute reset JWT is generated and logged to the server console (no email integration yet):

```
Reset URL: http://localhost:8080/reset-password?token=eyJhbGci...
```

**Error responses:**

| Status | Condition | Body |
|--------|-----------|------|
| 400 | Validation failed | `{ success: false, message: "Validation failed", errors: [...] }` |

**curl:**

```bash
curl -X POST http://localhost:3001/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com"}'
```

---

### 3.7 POST /api/auth/reset-password

**Auth:** Public

**Request body:**

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `token` | string | Yes | JWT from forgot-password |
| `newPassword` | string | Yes | Min 6 characters |

**Success response (200):**

```json
{ "success": true, "message": "Password has been reset" }
```

After resetting, all refresh tokens for the user are deleted (forces re-login on all devices).

**Error responses:**

| Status | Condition | Body |
|--------|-----------|------|
| 400 | Validation failed | `{ success: false, message: "Validation failed", errors: [...] }` |
| 400 | Invalid/expired token | `{ success: false, message: "Invalid or expired reset token" }` |

**curl:**

```bash
curl -X POST http://localhost:3001/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"eyJhbGci...","newPassword":"newpass123"}'
```

---

## 4. Architecture

### Request Flow

```
Form → authStore action → authService → apiClient (Axios) → Express route
  → validate(zodSchema) → controller → Prisma → JSON response
```

### Token Strategy

| Token | Storage | TTL | Purpose |
|-------|---------|-----|---------|
| Access | `localStorage` | 15m | Bearer token for API requests |
| Refresh | HTTP-only cookie + DB row | 7d | Obtain new access token silently |
| Reset | URL query param | 15m | One-time password reset (signed with `JWT_SECRET`) |

### Auto-Refresh Mechanism (`src/services/apiClient.ts`)

The Axios response interceptor handles 401 errors:

1. First 401: sets `isRefreshing = true`, calls `POST /api/auth/refresh-token`
2. Concurrent 401s: queued in `failedQueue`, resolved when refresh completes
3. On success: new access token saved to `localStorage`, original request retried
4. On failure: `localStorage` cleared, all queued requests rejected — authStore handles redirect

Key detail: the interceptor uses raw `axios.post()` (not `apiClient`) to avoid infinite interceptor loops.

---

## 5. Frontend Integration

### 5.1 TypeScript Types (`src/types/api.types.ts`)

```ts
interface User {
  id: string; email: string; username: string;
  firstName: string; lastName: string;
  phone?: string | null; avatarUrl?: string | null;
  role: Role; isActive: boolean; createdAt: string;
}

interface AuthResponse { accessToken: string; user: User; }
interface LoginPayload { username: string; password: string; }
interface RegisterPayload {
  email: string; username: string; password: string;
  firstName: string; lastName: string; phone?: string;
}
interface ApiSuccessResponse<T> { success: true; data: T; message?: string; }
```

### 5.2 authStore (`src/stores/authStore.ts`)

Zustand store — import via `useAuthStore()`.

**State:**

| Property | Type | Description |
|----------|------|-------------|
| `user` | `User \| null` | Current user or null |
| `isAuthenticated` | `boolean` | Whether user is logged in |
| `isLoading` | `boolean` | Auth operation in progress |
| `isInitialized` | `boolean` | `true` after initial hydration check |

**Actions:**

| Method | Signature | Description |
|--------|-----------|-------------|
| `login` | `(payload: LoginPayload) => Promise<void>` | Login, store token + user |
| `register` | `(payload: RegisterPayload) => Promise<void>` | Register, auto-login |
| `logout` | `() => Promise<void>` | Clear client state + server cookie |
| `hydrate` | `() => Promise<void>` | Check token on app startup, fetch profile |
| `setUser` | `(user: User \| null) => void` | Direct user update |

### 5.3 authService (`src/services/authService.ts`)

| Method | Params | Returns | Endpoint |
|--------|--------|---------|----------|
| `login` | `LoginPayload` | `AuthResponse` | `POST /auth/signin` |
| `register` | `RegisterPayload` | `AuthResponse` | `POST /auth/signup` |
| `logout` | — | `void` | `POST /auth/logout` |
| `getProfile` | — | `User` | `GET /auth/me` |
| `forgotPassword` | `email: string` | `void` | `POST /auth/forgot-password` |
| `resetPassword` | `token: string, newPassword: string` | `void` | `POST /auth/reset-password` |

### 5.4 Route Guards

**GuestRoute** (`src/components/auth/GuestRoute.tsx`): Wraps `/signin`, `/signup`, `/reset-password`. Waits for `isInitialized` (returns `null` during hydration), then redirects authenticated users to `/`. Uses `<Navigate to="/" replace />` + `<Outlet />`.

**ProtectedRoute**: Does not exist yet — see Known Gaps.

---

## 6. Security

| # | Measure | Detail | File |
|---|---------|--------|------|
| 1 | BCrypt hashing | 10 salt rounds | `backend/src/utils/hash.ts` |
| 2 | Dual JWT secrets | Separate secrets for access vs refresh tokens | `backend/src/config/env.ts` |
| 3 | HTTP-only cookie | Refresh token inaccessible to JS | `backend/src/controllers/authController.ts:17` |
| 4 | Secure cookie | `secure: true` when `NODE_ENV=production` | `authController.ts:18` |
| 5 | SameSite lax | Prevents CSRF on cross-origin POST | `authController.ts:19` |
| 6 | Token rotation | Old refresh token deleted on each refresh | `authController.ts:147` |
| 7 | Token revocation | Refresh tokens stored in DB; logout/reset deletes them | `authController.ts:107,204` |
| 8 | Force re-login on password reset | All refresh tokens deleted | `authController.ts:204` |
| 9 | Old token cleanup on login | All existing refresh tokens deleted before issuing new | `authController.ts:90` |
| 10 | No password in responses | `serializeUser()` strips `passwordHash` | `authController.ts:24` |
| 11 | No email enumeration | Forgot-password returns same message regardless | `authController.ts:176` |
| 12 | Generic login errors | "Invalid credentials" for both wrong user and wrong password | `authController.ts:82,87` |
| 13 | Account deactivation check | Login verifies `user.isActive` | `authController.ts:84` |
| 14 | Zod server-side validation | All inputs validated before controller logic | `backend/src/middlewares/validate.ts` |
| 15 | CORS | Only configured frontend origin allowed | `backend/src/config/cors.ts` |
| 16 | Helmet | XSS protection, content-type sniffing prevention, etc. | `backend/src/app.ts` |
| 17 | Concurrent 401 handling | Axios queue prevents duplicate refresh calls | `src/services/apiClient.ts:40-51` |

---

## 7. Known Gaps & Next Steps

| Gap | Priority | Detail |
|-----|----------|--------|
| **No rate limiting** | High | `express-rate-limit` not installed; login/register unprotected against brute force |
| **No email sending** | High | `forgotPassword` logs reset URL to console only; no SMTP/mail service configured |
| **No ProtectedRoute** | High | Only GuestRoute exists; no guard requiring authentication for future `/profile`, `/orders` pages |
| **authorize middleware unused** | Medium | Role-based `authorize()` exists in `backend/src/middlewares/authorize.ts` but is applied to 0 routes |
| **No audit logging** | Medium | `AuditLog` Prisma model exists but nothing writes to it |
| **User type missing `updatedAt`** | Low | Backend returns `updatedAt`, but frontend `User` interface in `api.types.ts` doesn't include it |
| **No password complexity** | Low | Only min 6 characters enforced; no uppercase/number/special requirements |

---

## 8. Files Reference

### Backend

| File | Purpose |
|------|---------|
| `backend/prisma/schema.prisma` | User, RefreshToken, Role enum definitions |
| `backend/src/app.ts` | Express app — mounts auth routes at `/api/auth` |
| `backend/src/controllers/authController.ts` | 7 endpoint handlers + `serializeUser`, `createTokens` helpers |
| `backend/src/validations/authValidation.ts` | 4 Zod schemas (signup, signin, forgotPassword, resetPassword) |
| `backend/src/routes/authRoute.ts` | Route wiring — validation + auth middleware per endpoint |
| `backend/src/middlewares/auth.ts` | `verifyToken` — Bearer token extraction + JWT verification |
| `backend/src/middlewares/authorize.ts` | `authorize(...roles)` — role-based access (unused so far) |
| `backend/src/middlewares/validate.ts` | Generic Zod validation middleware |
| `backend/src/utils/jwt.ts` | `generateAccessToken`, `generateRefreshToken`, `verifyAccessToken`, `verifyRefreshToken` |
| `backend/src/utils/hash.ts` | `hashPassword`, `comparePassword` (bcrypt) |
| `backend/src/utils/ApiError.ts` | Custom error class with `.badRequest()`, `.unauthorized()`, `.forbidden()` |
| `backend/src/middlewares/errorHandler.ts` | Global Express error handler |
| `backend/src/config/env.ts` | Environment variable loader with defaults |
| `backend/src/config/cors.ts` | CORS configuration |
| `backend/src/config/database.ts` | Prisma client singleton |

### Frontend

| File | Purpose |
|------|---------|
| `src/types/api.types.ts` | `User`, `AuthResponse`, `LoginPayload`, `RegisterPayload`, `ApiSuccessResponse<T>` |
| `src/services/apiClient.ts` | Axios instance — auto-attach token, 401 interceptor with refresh queue |
| `src/services/authService.ts` | 6 auth API methods (login, register, logout, getProfile, forgotPassword, resetPassword) |
| `src/stores/authStore.ts` | Zustand store — user state, login/register/logout/hydrate actions |
| `src/components/auth/GuestRoute.tsx` | Route guard — redirects authenticated users away from auth pages |
| `src/components/auth/signin-form.tsx` | Login form — calls `authStore.login()`, navigates on success |
| `src/components/auth/signup-form.tsx` | Registration form — calls `authStore.register()`, maps field names |
| `src/components/auth/resetpassword-form.tsx` | Forgot password form — calls `authService.forgotPassword()`, shows success state |
| `src/components/header/Navigation.tsx` | Auth-aware header — user dropdown when authenticated, login link when guest |
| `src/App.tsx` | Route definitions — GuestRoute wrapping `/signin`, `/signup`, `/reset-password` + hydration |
| `src/config/env.ts` | Frontend env config (`VITE_API_URL`, `VITE_APP_NAME`) |
