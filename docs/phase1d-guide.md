# Phase 1D: FE ↔ BE Connection — Detailed Step-by-Step Guide

**Goal:** Verify that the frontend (React, port 8080) and backend (Express, port 3001) can communicate with each other correctly.

**Time estimate:** Half day
**Prerequisites:** Phases 1A, 1B, 1C must be completed (they are ✅)

---

## Table of Contents

1. [Background Theory](#1-background-theory)
2. [Step 1: Start the Backend Server](#step-1-start-the-backend-server)
3. [Step 2: Start the Frontend Dev Server](#step-2-start-the-frontend-dev-server)
4. [Step 3: Test the Health Endpoint Manually](#step-3-test-the-health-endpoint-manually)
5. [Step 4: Test CORS from the Browser](#step-4-test-cors-from-the-browser)
6. [Step 5: Test Using the healthService.ts](#step-5-test-using-the-healthservicets)
7. [Step 6: Verify the Database via Prisma Studio](#step-6-verify-the-database-via-prisma-studio)
8. [Step 7: Verify the API Client (Axios) Configuration](#step-7-verify-the-api-client-axios-configuration)
9. [Step 8: Verify Zustand Stores](#step-8-verify-zustand-stores)
10. [Troubleshooting Common Problems](#troubleshooting-common-problems)
11. [Phase 1 Completion Checklist](#phase-1-completion-checklist)
12. [Theory Appendix: Key Concepts Explained](#theory-appendix-key-concepts-explained)

---

## 1. Background Theory

### What is "FE ↔ BE Connection"?

Your project has two separate applications running simultaneously:

```
┌──────────────────────┐          HTTP Requests           ┌──────────────────────┐
│     FRONTEND (FE)    │  ─────────────────────────────►  │     BACKEND (BE)     │
│                      │                                   │                      │
│  React + Vite        │  ◄─────────────────────────────  │  Express + Prisma    │
│  Port: 8080          │          JSON Responses           │  Port: 3001          │
│  Shows UI to user    │                                   │  Talks to Database   │
└──────────────────────┘                                   └──────────────────────┘
                                                                    │
                                                                    ▼
                                                           ┌──────────────────┐
                                                           │   PostgreSQL DB  │
                                                           │   (Neon Cloud)   │
                                                           └──────────────────┘
```

**Why do we need to verify the connection?**

- The frontend and backend are **separate programs** running on **different ports**
- The browser has security rules (CORS) that **block** cross-origin requests by default
- If CORS is misconfigured, the frontend **cannot** talk to the backend
- Phase 1D ensures everything is wired correctly **before** we start building real features

### What is CORS?

CORS = **Cross-Origin Resource Sharing**

When your frontend (`http://localhost:8080`) tries to call the backend (`http://localhost:3001`), the browser sees these as **different origins** (different ports = different origin).

By default, the browser **blocks** this request for security. CORS is the mechanism that tells the browser: "It's OK, this backend allows requests from this frontend."

**How it works in your project:**

```
Backend file: backend/src/config/cors.ts

corsOptions = {
  origin: "http://localhost:8080",  ← Frontend URL (allowed origin)
  credentials: true,                ← Allow cookies (for refresh tokens)
  methods: ['GET', 'POST', ...],    ← Allowed HTTP methods
  allowedHeaders: ['Content-Type', 'Authorization']  ← Allowed headers
}
```

If the frontend URL doesn't match `origin`, the browser will show a **CORS error** in the console.

---

## Step 1: Start the Backend Server

### What you're doing:
Starting the Express API server so it listens for HTTP requests on port 3001.

### Instructions:

1. **Open a terminal** (Terminal 1 — keep this open the entire time)

2. **Navigate to the backend folder:**
   ```bash
   cd /Users/mista/src/linea-accessorize-jewelry/backend
   ```

3. **Start the dev server:**
   ```bash
   npm run dev
   ```

4. **What you should see:**
   ```
   🚀 Server running on http://localhost:3001
   📦 Environment: development
   ```

5. **If you see errors**, see the [Troubleshooting](#troubleshooting-common-problems) section.

### What happens behind the scenes:
- `npm run dev` runs `tsx watch src/index.ts`
- `tsx` is a TypeScript executor — it compiles and runs your TS code on the fly
- `watch` mode means it auto-restarts when you change any file
- The server loads middleware (CORS, helmet, morgan, etc.) and registers the `/api/health` endpoint

---

## Step 2: Start the Frontend Dev Server

### What you're doing:
Starting the Vite development server so you can view the React app in the browser.

### Instructions:

1. **Open a NEW terminal** (Terminal 2 — keep this open too)

2. **Navigate to the frontend folder:**
   ```bash
   cd /Users/mista/src/linea-accessorize-jewelry
   ```

3. **Start the dev server:**
   ```bash
   npm run dev
   ```

4. **What you should see:**
   ```
   VITE v5.x.x  ready in xxx ms

   ➜  Local:   http://localhost:8080/
   ```

5. **Open your browser** and go to `http://localhost:8080`

6. **Verify:** The website should display normally — the homepage with hero banner, product carousel, etc. All the mock/hardcoded data should still appear.

### Important:
At this point you have **two terminals** running simultaneously:
```
Terminal 1: Backend  → http://localhost:3001
Terminal 2: Frontend → http://localhost:8080
```
**Keep both terminals open!** You need both servers running at the same time.

---

## Step 3: Test the Health Endpoint Manually

### What you're doing:
Verifying that the backend API responds correctly when you call it directly (without the frontend).

### Instructions:

#### Option A: Using your web browser
1. Open a **new browser tab**
2. Type in the address bar: `http://localhost:3001/api/health`
3. Press Enter

4. **What you should see:**
   ```json
   {"status":"ok","timestamp":"2026-02-28T12:00:00.000Z"}
   ```

   If you see this JSON response, the backend is running correctly!

#### Option B: Using the terminal (Open Terminal 3)
```bash
curl http://localhost:3001/api/health
```

**Expected output:**
```json
{"status":"ok","timestamp":"2026-02-28T12:00:00.000Z"}
```

### What this tells you:
- The Express server is running and accepting HTTP requests
- The `/api/health` route is correctly registered
- JSON responses are being sent properly

---

## Step 4: Test CORS from the Browser

### What you're doing:
Verifying that the **browser** allows the frontend to call the backend. This is the most critical test because CORS is enforced by the browser, not by curl or Postman.

### Instructions:

1. **Go to `http://localhost:8080`** in your browser (the frontend)

2. **Open Developer Tools:**
   - **Mac:** `Cmd + Option + I` (or right-click → "Inspect")
   - **Windows:** `F12` or `Ctrl + Shift + I`

3. **Click the "Console" tab** in DevTools

4. **Paste this code** into the console and press Enter:
   ```javascript
   fetch('http://localhost:3001/api/health')
     .then(response => response.json())
     .then(data => console.log('✅ SUCCESS:', data))
     .catch(error => console.error('❌ FAILED:', error))
   ```

5. **What you should see:**
   ```
   ✅ SUCCESS: {status: "ok", timestamp: "2026-02-28T12:00:00.000Z"}
   ```

### If you see a CORS error instead:
```
❌ Access to fetch at 'http://localhost:3001/api/health' from origin
'http://localhost:8080' has been blocked by CORS policy
```

This means the CORS configuration is wrong. See [Troubleshooting](#troubleshooting-common-problems).

### Why this test is different from Step 3:
- In Step 3, you called the API directly (browser-to-server, same origin)
- In Step 4, you're calling from within a **web page** on port 8080 to a server on port 3001 (cross-origin)
- The browser enforces CORS **only** for cross-origin requests from web pages
- `curl` doesn't enforce CORS — only browsers do

---

## Step 5: Test Using the healthService.ts

### What you're doing:
Using the actual health check service file that was already created in your project to verify the connection programmatically.

### Instructions:

1. **Still in DevTools Console** (on `http://localhost:8080`)

2. **You can also verify by looking at the Network tab:**
   - Click the **"Network" tab** in DevTools
   - Paste and run the same fetch command from Step 4
   - You should see a new entry for `health` appear in the Network tab
   - Click on it to see:
     - **Status:** 200 OK
     - **Response Headers:** Should include `Access-Control-Allow-Origin: http://localhost:8080`
     - **Response Body:** `{"status":"ok","timestamp":"..."}`

### Understanding the healthService.ts file:

Your project already has a health check service at `src/services/healthService.ts`. Here's what it does:

```
File location: src/services/healthService.ts

What it does:
1. Reads the API_URL from your .env config (http://localhost:3001)
2. Sends a GET request to /api/health
3. Measures the round-trip time (latency)
4. Returns a result object: { ok: true/false, latencyMs, error? }

Key design decisions:
- Uses plain axios (NOT the apiClient) because health check doesn't need auth tokens
- Has a 5-second timeout — if the backend doesn't respond in 5s, it fails
- Detects specific errors: "Backend not running" vs HTTP errors vs unknown errors
```

### Optional: Create a temporary test component

If you want to see the health check result in the UI, you can temporarily add this to any page. **This is optional and just for learning.**

1. Open `src/pages/Index.tsx` (or any page)
2. Add this temporary code at the top of the component:

```tsx
import { useEffect, useState } from 'react';
import { checkBackendHealth, type HealthCheckResult } from '@/services/healthService';

// Inside your component, add:
const [health, setHealth] = useState<HealthCheckResult | null>(null);

useEffect(() => {
  checkBackendHealth().then(setHealth);
}, []);

// Add this anywhere in the JSX to see the result:
// {health && <pre>{JSON.stringify(health, null, 2)}</pre>}
```

**Remember to remove this test code when you're done!**

---

## Step 6: Verify the Database via Prisma Studio

### What you're doing:
Opening Prisma's visual database browser to confirm your database tables exist and contain seed data.

### Instructions:

1. **Open Terminal 3** (keep Terminals 1 and 2 running)

2. **Navigate to the backend folder:**
   ```bash
   cd /Users/mista/src/linea-accessorize-jewelry/backend
   ```

3. **Launch Prisma Studio:**
   ```bash
   npx prisma studio
   ```

4. **What you should see:**
   ```
   Prisma Studio is up on http://localhost:5555
   ```

5. **Open `http://localhost:5555` in your browser**

6. **Verify the following tables exist** (click each one to see data):

   | Table | What to check | Expected |
   |-------|--------------|----------|
   | `User` | Click → check rows | 3 users: admin, staff, customer |
   | `Category` | Click → check rows | 5 categories: Earrings, Bracelets, Necklaces, Rings, Watches |
   | `Brand` | Click → check rows | 3 brands: Linea, Pandora, Swarovski |
   | `Product` | Click → check rows | 6+ products with prices, categories, images |
   | `Voucher` | Click → check rows | 1 voucher: WELCOME10 |
   | `Supplier` | Click → check rows | 1 supplier |

7. **If tables are empty**, you need to run the seed script:
   ```bash
   cd /Users/mista/src/linea-accessorize-jewelry/backend
   npm run prisma:seed
   ```
   Then refresh Prisma Studio to see the data.

### What is Prisma Studio?
- A **visual database browser** built into Prisma
- Lets you view, edit, add, and delete data directly
- Very useful for debugging — you can check if your API is writing data correctly
- **Not for production** — only for development

---

## Step 7: Verify the API Client (Axios) Configuration

### What you're doing:
Reading and understanding the API client setup to make sure it's ready for Phase 2.

### File: `src/services/apiClient.ts`

This file creates a configured Axios instance that all your API calls will use. Here's how it works:

```
┌─────────────────────────────────────────────────────────────────┐
│                        apiClient.ts                              │
│                                                                  │
│  1. Creates an Axios instance with:                              │
│     - baseURL: http://localhost:3001 (from env.ts)               │
│     - timeout: 15 seconds                                        │
│     - Content-Type: application/json                             │
│                                                                  │
│  2. Request Interceptor (runs BEFORE every request):             │
│     - Reads accessToken from localStorage                        │
│     - Adds "Authorization: Bearer <token>" header                │
│     - This is how the backend knows WHO is making the request    │
│                                                                  │
│  3. Response Interceptor (runs AFTER every response):            │
│     - If response is OK (200) → returns data normally            │
│     - If response is 401 (Unauthorized):                         │
│       a. Takes the refreshToken from localStorage                │
│       b. Calls POST /api/auth/refresh-token                      │
│       c. Gets new tokens                                         │
│       d. Saves new tokens to localStorage                        │
│       e. Retries the original failed request with new token      │
│       f. If refresh also fails → clears tokens → redirects to   │
│          /signin page                                            │
└─────────────────────────────────────────────────────────────────┘
```

### File: `src/config/env.ts`

```typescript
export const env = {
  API_URL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  APP_NAME: import.meta.env.VITE_APP_NAME || 'Linea Accessorize',
  IS_DEV: import.meta.env.DEV,
}
```

### File: `.env` (frontend root)

```env
VITE_API_URL=http://localhost:3001
VITE_APP_NAME=Linea Accessorize
```

### Key things to verify:
- ✅ `VITE_API_URL` in `.env` points to `http://localhost:3001`
- ✅ `env.ts` reads from `import.meta.env.VITE_API_URL`
- ✅ `apiClient.ts` uses `env.API_URL` as baseURL
- ✅ Backend CORS allows `http://localhost:8080` (set in backend's `.env` as `CORS_ORIGIN`)

---

## Step 8: Verify Zustand Stores

### What you're doing:
Confirming that Zustand state management stores are correctly set up and will work when we connect them to the API in Phase 2.

### Auth Store: `src/stores/authStore.ts`

```
Purpose: Manages user authentication state globally

State:
  - user: User | null         → The logged-in user's data
  - isAuthenticated: boolean   → Quick check: is someone logged in?
  - isLoading: boolean         → Is the app still checking auth?
  - isInitialized: boolean     → Has the app finished the initial auth check?

Actions:
  - login(payload)   → Calls authService.login(), saves tokens, sets user
  - register(payload) → Calls authService.register(), saves tokens, sets user
  - logout()          → Calls authService.logout(), clears tokens, clears user
  - hydrate()         → On app startup, checks if there's a saved token and loads user

Flow:
  App starts → hydrate() runs → checks localStorage for token
    → If token exists: calls GET /api/auth/me → sets user
    → If no token: sets isAuthenticated = false
```

### Cart Store: `src/stores/cartStore.ts`

```
Purpose: Manages shopping cart state globally

State:
  - items: CartItem[]  → Array of products in the cart

Actions:
  - addItem(item)              → Add product to cart (or increase quantity if exists)
  - removeItem(productId)      → Remove product from cart
  - updateQuantity(id, qty)    → Change quantity (removes if qty ≤ 0)
  - clearCart()                → Empty the cart

Persistence:
  - Uses Zustand "persist" middleware
  - Automatically saves to localStorage (key: "linea-cart")
  - Cart survives page refresh!

Selectors (computed values):
  - selectCartCount(state)    → Total number of items
  - selectCartSubtotal(state) → Total price of all items
```

### How to verify stores work:

1. Open DevTools Console on `http://localhost:8080`
2. Stores are not directly accessible from console, but you can verify the cart persistence:
   - Add an item to cart via the UI (click "Add to Bag" on any product)
   - Open DevTools → Application tab → Local Storage → `http://localhost:8080`
   - You should see a key called `linea-cart` with cart data in JSON format
   - Refresh the page — the cart should still have your item

---

## Troubleshooting Common Problems

### Problem 1: "Cannot find module" error when starting backend

**Symptom:**
```
Error: Cannot find module './config/cors.js'
```

**Cause:** The backend uses ESM modules (`"type": "module"` in package.json). All imports need `.js` extensions.

**Fix:** Check that imports in `src/app.ts` use `.js` extensions:
```typescript
// ✅ Correct (with .js)
import { corsOptions } from './config/cors.js';

// ❌ Wrong (no extension)
import { corsOptions } from './config/cors';
```

---

### Problem 2: CORS error in browser console

**Symptom:**
```
Access to fetch at 'http://localhost:3001/api/health' from origin
'http://localhost:8080' has been blocked by CORS policy
```

**Possible causes and fixes:**

| Cause | Fix |
|-------|-----|
| Backend not running | Start it: `cd backend && npm run dev` |
| Wrong CORS_ORIGIN in backend `.env` | Set to `http://localhost:8080` (exact match, no trailing slash) |
| Frontend running on different port | Check Vite config — should be port 8080 |
| cors.ts file is empty/broken | Check `backend/src/config/cors.ts` has the correct corsOptions export |

---

### Problem 3: "ECONNREFUSED" error

**Symptom:**
```
Error: connect ECONNREFUSED 127.0.0.1:3001
```

**Cause:** The backend server is not running.

**Fix:**
```bash
cd /Users/mista/src/linea-accessorize-jewelry/backend
npm run dev
```

---

### Problem 4: Database connection error

**Symptom:**
```
PrismaClientInitializationError: Can't reach database server
```

**Possible causes:**

| Cause | Fix |
|-------|-----|
| Wrong DATABASE_URL | Check `backend/.env` — verify the connection string |
| Neon project paused | Go to neon.tech dashboard, check your project is active |
| Network issue | Check your internet connection (Neon is cloud-hosted) |

---

### Problem 5: Prisma Studio shows empty tables

**Cause:** Seed data hasn't been run yet.

**Fix:**
```bash
cd /Users/mista/src/linea-accessorize-jewelry/backend
npm run prisma:seed
```

If seed fails, try resetting and re-seeding:
```bash
npx prisma migrate reset
# This will drop all data, re-run migrations, and ask to run seed
```

---

### Problem 6: Frontend shows blank page

**Possible causes:**

| Cause | Fix |
|-------|-----|
| npm dependencies not installed | Run `npm install` in the frontend root |
| Build error | Check Terminal 2 for error messages |
| Wrong port | Make sure Vite runs on port 8080 (check `vite.config.ts`) |

---

## Phase 1 Completion Checklist

Go through this checklist to confirm everything is working:

### Backend ✅
- [ ] `cd backend && npm run dev` starts without errors
- [ ] Terminal shows: `🚀 Server running on http://localhost:3001`
- [ ] Opening `http://localhost:3001/api/health` in browser shows `{"status":"ok",...}`
- [ ] Prisma Studio (`npx prisma studio`) opens at `http://localhost:5555`
- [ ] Database has seed data: 3 users, 5 categories, 3 brands, 6+ products

### Frontend ✅
- [ ] `npm run dev` starts without errors
- [ ] Website loads at `http://localhost:8080`
- [ ] All pages still work (Home, Category, Product Detail, Checkout, About pages)
- [ ] No console errors related to missing modules or imports

### Connection ✅
- [ ] Running `fetch('http://localhost:3001/api/health')` in browser console returns `{"status":"ok"}`
- [ ] **No CORS errors** in the browser console
- [ ] Network tab shows the request with status 200 and correct response headers

### Files Created in Phase 1C ✅
- [ ] `src/services/apiClient.ts` — Axios instance with interceptors
- [ ] `src/services/healthService.ts` — Health check function
- [ ] `src/services/authService.ts` — Auth API functions (login, register, logout, etc.)
- [ ] `src/services/productService.ts` — Product API functions
- [ ] `src/services/orderService.ts` — Order API functions
- [ ] `src/stores/authStore.ts` — Zustand auth state
- [ ] `src/stores/cartStore.ts` — Zustand cart state (with localStorage persistence)
- [ ] `src/types/api.types.ts` — All TypeScript interfaces
- [ ] `src/config/env.ts` — Environment variables
- [ ] `.env` — Contains `VITE_API_URL=http://localhost:3001`

---

## Theory Appendix: Key Concepts Explained

### A. What is an API?

**API** = Application Programming Interface

Think of it like a **restaurant menu**:
- The **frontend** is the customer (you look at the menu and order)
- The **backend API** is the kitchen (it receives orders and prepares food)
- The **database** is the pantry (where all ingredients are stored)

The customer doesn't go into the kitchen. They use the menu (API) to communicate.

In code:
```
Frontend says: "GET /api/products"        → "Give me all products"
Backend says:  { data: [...products...] }  → "Here are the products"

Frontend says: "POST /api/auth/signin"     → "Log me in with these credentials"
Backend says:  { token: "abc123" }         → "Here's your access pass"
```

### B. What is JWT (JSON Web Token)?

JWT is like a **movie ticket**:
- When you log in, the backend gives you a "ticket" (JWT token)
- Every time you make a request, you show your "ticket" (send the token in the header)
- The backend checks if the ticket is valid (not expired, not tampered with)
- If valid, you get access. If not, you get a 401 error.

```
Token flow:
1. User logs in → POST /api/auth/signin { username, password }
2. Backend verifies credentials → returns { accessToken, refreshToken }
3. Frontend saves tokens in localStorage
4. Every API call includes: Authorization: Bearer <accessToken>
5. Access token expires in 15 minutes
6. When expired → frontend uses refreshToken to get a new accessToken
7. Refresh token expires in 7 days → user must log in again
```

### C. What is Zustand?

Zustand is a **state management library** for React. Think of it like a **shared notebook** that all components can read and write to.

Without Zustand:
```
Component A has cart data
Component B has different cart data
They don't share! → BUG
```

With Zustand:
```
Zustand Store has cart data (single source of truth)
Component A reads from store → sees 3 items
Component B reads from store → sees same 3 items ✅
Component A adds an item → store updates → Component B automatically sees 4 items ✅
```

### D. What is Prisma?

Prisma is an **ORM** (Object-Relational Mapper). It lets you talk to the database using TypeScript instead of writing raw SQL.

Without Prisma:
```sql
SELECT * FROM products WHERE category_id = 'abc' ORDER BY price ASC LIMIT 10;
```

With Prisma:
```typescript
const products = await prisma.product.findMany({
  where: { categoryId: 'abc' },
  orderBy: { price: 'asc' },
  take: 10,
});
```

Both do the same thing, but Prisma gives you:
- **Type safety** — TypeScript knows what fields a Product has
- **Auto-complete** — Your editor suggests fields and methods
- **Migration management** — Tracks database schema changes
- **Prisma Studio** — Visual browser for your data

### E. What is Middleware?

Middleware is code that runs **between** receiving a request and sending a response. Think of them as **checkpoints** at the entrance of a building.

```
Request arrives
  → Checkpoint 1: helmet (add security headers)
  → Checkpoint 2: cors (check if origin is allowed)
  → Checkpoint 3: morgan (log the request)
  → Checkpoint 4: express.json (parse the request body)
  → Checkpoint 5: auth middleware (check JWT token) [only for protected routes]
  → Your route handler (do the actual work)
  → Response sent back
```

In your `backend/src/app.ts`:
```typescript
app.use(helmet());        // Security headers
app.use(cors(corsOptions)); // CORS check
app.use(morgan('dev'));    // Logging
app.use(express.json());  // Parse JSON body
app.use(cookieParser());  // Parse cookies
```

### F. What is an Axios Interceptor?

An interceptor is code that runs **automatically** before every request or after every response. Your `apiClient.ts` uses two:

**Request Interceptor** (runs before each request):
```
About to send GET /api/products
  → Interceptor: "Let me add the auth token to this request"
  → Adds header: Authorization: Bearer eyJhbGci...
  → Request is sent with the token attached
```

**Response Interceptor** (runs after each response):
```
Received 401 Unauthorized
  → Interceptor: "Token expired! Let me try to refresh it"
  → Sends POST /api/auth/refresh-token
  → Gets new token → saves it
  → Retries the original request with the new token
  → If refresh fails → redirects to login page
```

---

## What's Next? (Phase 2 Preview)

After completing Phase 1D, your project is ready for Phase 2, where you'll:

1. **Build API routes** — Auth (login, register, logout), Products (CRUD), Orders, etc.
2. **Replace mock data** — Connect frontend components to real API data
3. **Add protected routes** — Pages that require login (account, checkout, admin)
4. **Build the admin panel** — Dashboard, product management, order management

The key principle: **Phase 1 is infrastructure. Phase 2 is features.**

Everything you verified in Phase 1D ensures that when you build a feature in Phase 2, the data flows correctly:

```
User clicks "Add to Cart"
  → Frontend: cartStore.addItem()
  → Frontend: POST /api/cart (via apiClient with auth token)
  → Backend: auth middleware checks token
  → Backend: cart controller adds item to DB via Prisma
  → Backend: returns updated cart
  → Frontend: cartStore updates
  → UI re-renders with new item count
```

---

*Document created: 2026-02-28*
*For project: Linea Accessorize Jewelry E-Commerce*
