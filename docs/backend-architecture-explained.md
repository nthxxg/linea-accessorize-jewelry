# Backend Architecture — Explained

> This document is an annotated explanation of `require.md`, which captures the original architectural analysis of the Linea backend auth system. Each section below restates the original idea and adds a detailed commentary connecting it to the actual codebase.

---

## Architecture Overview

**Original:**
```
index.ts → Route → Middlewares → Controllers → Services → Model
```

**What this means:**

Every HTTP request enters the backend at a single entry point (`index.ts`) and travels through a fixed pipeline before a response is sent back. Think of it as an assembly line — each station has one job, and the request only advances when that job is done.

```
HTTP Request
    │
    ▼
index.ts           ← Bootstraps Express, attaches middleware, starts the server
    │
    ▼
app.ts             ← Mounts all route groups (e.g. app.use('/api/auth', authRoutes))
    │
    ▼
Route              ← Matches the URL path + HTTP method to the right handler
    │              ← e.g. POST /api/auth/signin → authRoute.ts
    ▼
Middleware(s)      ← Optional gate checks that run before the controller
    │              ← Examples: validate() checks the request body shape via Zod
    │                           verifyToken() confirms a valid JWT is present
    ▼
Controller         ← Orchestrates the response: calls services, builds the reply
    │              ← e.g. authController.ts → signin()
    ▼
Service            ← Pure business logic: queries the DB, applies rules
    │              ← e.g. authService.ts (backend) — look up user, compare hash
    ▼
Model (Prisma)     ← The database access layer. Prisma translates method calls
                      into SQL and returns typed results.

HTTP Response      ← The result travels back up and is sent to the client
```

**Why this layering matters:**

- **Separation of concerns** — each layer has one job. A controller should never write raw SQL; a service should never know about `req` or `res`.
- **Testability** — you can unit-test a service without spinning up an HTTP server.
- **Replaceability** — swapping the database (e.g. from PostgreSQL to MySQL) only touches the Model layer.

---

## Section 1 — Request Execution Order

**Original:**
> From `index.ts` → Routes → Middlewares → Controllers → Services → Model → response travels back in reverse.

**Detailed walkthrough using signin as an example:**

```
POST /api/auth/signin  { username: "alice", password: "secret" }
```

**Step 1 — `index.ts` receives the request**

`index.ts` starts the Express server and delegates everything to `app.ts`. It has no route logic of its own.

```ts
// backend/src/index.ts
import app from './app.js';
app.listen(PORT, ...);
```

**Step 2 — `app.ts` routes to the right router**

```ts
// backend/src/app.ts
app.use('/api/auth', authRoutes);   // all /api/auth/* traffic goes here
```

**Step 3 — `authRoute.ts` matches the specific endpoint**

```ts
// backend/src/routes/authRoute.ts
router.post('/signin', validate(signinSchema), authController.signin);
//                     ^^^^^^^^^^^^^^^^^^^
//                     Middleware runs BEFORE the controller
```

**Step 4 — `validate(signinSchema)` middleware runs**

The `validate` middleware uses the Zod schema to check that `req.body` has the required shape. If the body is invalid (e.g. missing `password`), it responds with 400 immediately and the controller is never reached.

```ts
// backend/src/middlewares/validate.ts
// Parses req.body through the Zod schema.
// On failure → res.status(400).json({ errors: [...] })
// On success → next()  ← passes control to the controller
```

**Step 5 — `authController.signin` runs**

The controller is responsible for orchestrating: it calls services, handles errors, and builds the response.

```ts
// backend/src/controllers/authController.ts
export const signin = async (req, res, next) => {
  try {
    const { username, password } = req.body;  // already validated
    const user = await prisma.user.findUnique({ where: { username } });
    // ...token logic, response
  } catch (error) {
    next(error);  // passes to the global error handler
  }
};
```

**Step 6 — Prisma (Model layer) queries the DB**

Prisma is called directly from the controller in this project (no separate service file for auth). It translates `prisma.user.findUnique(...)` into a `SELECT` statement against the PostgreSQL database on Neon.

**Step 7 — Response travels back**

The controller calls `res.json(...)`. Express sends the HTTP response. The round trip is complete.

---

## Section 2 — User Registration (Signup)

> **Note:** The label in `require.md` says "Registration Flow" but the steps described (receive username/password → compare against DB hash → generate tokens) actually describe **signin (login)**. This section has been corrected and both flows are explained below.

### 2a. Actual Signup Flow

```
Client sends: { email, username, password, firstName, lastName }
    │
    ▼
validate(signupSchema)   ← Zod checks all fields are present and well-formed
    │
    ▼
Check email uniqueness   ← prisma.user.findUnique({ where: { email } })
Check username uniqueness ← prisma.user.findUnique({ where: { username } })
    │  (if either exists → throw ApiError.badRequest → 400)
    ▼
hashPassword(password)   ← bcrypt with 10 salt rounds — NEVER store plaintext
    │
    ▼
prisma.user.create(...)  ← Insert new row into the `users` table
    │
    ▼
createTokens(user, res)  ← Generate access token (JWT, 15m) + refresh token (JWT, 7d)
    │                        Store refresh token in `refresh_tokens` table
    │                        Set refresh token as HTTP-only cookie
    ▼
res.status(201).json({
  accessToken,            ← Returned in body — frontend stores in localStorage
  user: serializeUser()   ← passwordHash is stripped before sending
})
```

### 2b. Signup Flow as described in `require.md` (i.e., the Login/Signin flow)

```
Receive inputs (username, password)
    │
    ▼
prisma.user.findUnique({ where: { username } })
    │  Fetch the user row — which contains the stored passwordHash
    ▼
comparePassword(inputPassword, user.passwordHash)
    │  bcrypt.compare() — timing-safe comparison
    │  (if no match → throw ApiError.unauthorized('Invalid credentials'))
    ▼
Delete existing refresh tokens  ← Clean slate on each new login
    │
    ▼
createTokens(user, res)  ← Same token creation as signup
    │
    ▼
res.json({ accessToken, user })
```

**Why compare against the hash and not the plaintext?**

Passwords are never stored as plaintext. bcrypt's `hashPassword()` is a one-way function. At signup, `password` → `hash` is stored. At signin, bcrypt re-hashes the incoming `password` using the same salt and checks if the result matches the stored hash.

**Why delete old refresh tokens on login?**

This enforces a single-session-per-login policy and prevents accumulation of stale tokens in the DB. If a user logs in again (e.g. from a new device), any previously issued refresh token is invalidated.

---

## Section 3 — Login API + Authorization Middleware

> **Note:** The steps in `require.md` under "Login Flow" describe the **`verifyToken` middleware** — the identity check that protects private routes. This is not the login endpoint itself; it's what runs on every request to a **protected** route (e.g. `GET /api/auth/me`).

### The `verifyToken` Middleware Flow

```
Client sends: GET /api/auth/me
  Headers: { Authorization: "Bearer eyJhbGci..." }
    │
    ▼
verifyToken middleware   ← backend/src/middlewares/auth.ts
    │
    ▼
Extract token from header
    │  const token = req.headers.authorization?.split(' ')[1]
    │  (if missing → throw ApiError.unauthorized('Access token required'))
    ▼
jwt.verify(token, JWT_SECRET)
    │  Validates signature + expiry. Returns the decoded payload.
    │  (if invalid/expired → throw ApiError.unauthorized)
    ▼
Attach decoded payload to req.user
    │  req.user = { userId, email, role }
    │  This makes user info available to the controller WITHOUT a DB query
    ▼
next()   ← Passes to the controller (e.g. authController.getProfile)
    │
    ▼
Controller uses req.user.userId to fetch profile from DB
```

**Why attach to `req.user` instead of re-querying?**

The JWT already contains `userId`, `email`, and `role`. By decoding the token once in the middleware and attaching it to `req`, every downstream handler can use `req.user` directly — no extra database round trip needed for simple identity checks.

**The TypeScript declaration:**

```ts
// backend/src/types/express.d.ts
// This declaration merges into Express's Request type so TypeScript
// knows that req.user exists and has the shape of JwtPayload.
declare namespace Express {
  interface Request {
    user?: JwtPayload;
  }
}
```

Without this, TypeScript would error: `Property 'user' does not exist on type 'Request'`.

---

## Section 4 — Logout API

**Original:**
```
Extract refresh token from cookie
→ Delete refresh token from session store
→ Clear refresh token from cookie
  (cookie-parser library is required to read cookies)
```

**Detailed explanation:**

```
Client sends: POST /api/auth/logout
  Cookie: refreshToken=eyJhbGci...
    │
    ▼
authController.logout
    │
    ▼
const token = req.cookies.refreshToken
    │  cookie-parser middleware (app.use(cookieParser())) must run first,
    │  otherwise req.cookies is undefined.
    │  If no cookie is present, we skip deletion and still return 200 —
    │  logout is "best effort" (already logged out is still a success).
    ▼
prisma.refreshToken.deleteMany({ where: { token } })
    │  Removes the token from the DB. This is what makes it truly "revoked".
    │  Even if someone captures the cookie value, the token is now invalid.
    ▼
res.clearCookie('refreshToken', { path: '/' })
    │  Tells the browser to delete the cookie.
    │  The path must match the path used when the cookie was set.
    ▼
res.json({ success: true, message: 'Logged out' })
```

**Why two steps (DB delete + cookie clear)?**

The cookie is client-side state. Clearing it makes the browser stop sending the token. But if someone had already copied the cookie value (e.g. via a network log), they could still use it — until the DB row is deleted. The DB deletion is the authoritative revocation.

**Cookie-parser dependency:**

```ts
// backend/src/app.ts
app.use(cookieParser());   // MUST be registered before any route that reads cookies
```

Without `cookieParser()`, `req.cookies` is `undefined` and reading `req.cookies.refreshToken` silently returns `undefined` instead of the token value.

---

## Section 5 — Token Architecture Summary

The two tokens serve different roles and are stored differently:

| Token | Where stored | TTL | Purpose |
|-------|-------------|-----|---------|
| **Access token** | `localStorage` (frontend) | 15 minutes | Sent as `Authorization: Bearer` on every API request |
| **Refresh token** | HTTP-only cookie + `refresh_tokens` DB table | 7 days | Used only to obtain a new access token when the old one expires |

**Why HTTP-only cookie for the refresh token?**

An HTTP-only cookie cannot be read by JavaScript (`document.cookie` won't show it). This protects against XSS attacks — even if malicious JS runs on the page, it cannot steal the refresh token. The access token in `localStorage` is more exposed, which is why its TTL is kept short (15 minutes).

**Token rotation:**

Every time `POST /api/auth/refresh-token` is called successfully:
1. The old refresh token is deleted from the DB.
2. A new refresh token is issued and stored.

This limits the window of exposure if a refresh token is leaked — once used, it's gone.

---

## Section 6 — Implementation Steps (with codebase mapping)

**Original steps:**
1. Create models → `User.js`
2. Write the Registration API → `routes/authRoute.js`

**How this maps to the actual codebase (TypeScript + Prisma):**

```
Step 1: Define schema
  └── backend/prisma/schema.prisma
        model User { id, email, username, passwordHash, ... }
        model RefreshToken { id, token, userId, expiresAt, ... }

Step 2: Generate Prisma client
  └── npx prisma generate
        Creates the type-safe query client used throughout controllers

Step 3: Run migrations
  └── npx prisma migrate dev
        Applies schema changes to the PostgreSQL DB on Neon

Step 4: Create validation schemas
  └── backend/src/validations/authValidation.ts
        signupSchema, signinSchema, forgotPasswordSchema, resetPasswordSchema

Step 5: Create the controller
  └── backend/src/controllers/authController.ts
        signup, signin, logout, getProfile, refreshToken, forgotPassword, resetPassword

Step 6: Wire routes
  └── backend/src/routes/authRoute.ts
        POST /signup → validate(signupSchema) → authController.signup
        POST /signin → validate(signinSchema) → authController.signin
        ...

Step 7: Mount the router
  └── backend/src/app.ts
        app.use('/api/auth', authRoutes)
```

---

## Section 7 — Code Generation Guidelines

**Original note:**
> When generating code for each phase, the generated code tends to be difficult to follow. Going forward: synthesize requirements holistically, explain the reasoning behind every piece of code, and apply this to both backend and frontend across the entire project.

**What this means in practice:**

Every piece of code written for this project should be accompanied by explanations covering:

1. **Why it exists** — what problem does this file/function solve?
2. **How it fits** — where does it sit in the `index → Route → Middleware → Controller → Service → Model` pipeline?
3. **Key decisions** — why was this approach chosen over alternatives? (e.g. "Why HTTP-only cookie instead of localStorage for the refresh token?")
4. **Edge cases** — what happens when things go wrong? (e.g. "What if the refresh token is expired?")

This applies equally to:
- Backend: every controller function, every middleware, every Zod schema
- Frontend: every store action, every service call, every form submission handler

---

*Source: `require.md` — original architectural analysis by the project author*
*Annotated: 2026-03-05*
