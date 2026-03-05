# Backend API Flow — Architecture & Auth System Explanation

---

## Architecture Overview

The expected flow when an API call is made:

```
index.ts → Route → Middlewares → Controllers → Services → Model
```

---

## 1. Request Execution Order

**1.1 Step-by-step flow:**

From `index.ts` → **Routes** (the router inspects the endpoint — e.g., `/api/auth` is directed to `authRouter`) → once matched, optional **Middlewares** are applied if the request passes through → **Controllers** (perform thorough validation of the incoming request) → **Services** (if validation passes, data is fetched from the database via the Model layer) → **Model** (on success, a response is built and returned — the data then travels back up through the same layers in reverse).

---

## 2. User Registration API + Role-Based Authorization

**2.1 Registration Flow:**

```
Receive inputs (username, password)
→ Retrieve hashedPassword from DB to compare against input password
→ (If match) Generate access token via JWT
→ Generate refresh token
→ Create a new session token to store the refresh token
→ Return refresh token via cookie
→ Return access token in the response body
```

---

## 3. Login API + Authorization (Identity Verification via Middleware)

**3.1 Login Flow:**

```
Extract token from request Header (sent by client)
→ Validate the token
→ Look up the user
→ Attach user info to the request object
  (so downstream APIs can reuse that info without re-querying the database)
```

---

## 4. Logout API

**4.1 Logout Flow:**

```
Extract refresh token from cookie
→ Delete refresh token from session store
→ Clear refresh token from cookie
  (cookie-parser library is required to read cookies)
```

---

## Implementation Steps

1. Create models → `User.js`
2. Write the Registration API → `routes/authRoute.js`

---

## Note on Code Generation

All of the above represents **my own architectural analysis** of the auth system. However, when I ask you to generate code for each phase based on this analysis, the generated code tends to be difficult to follow.

**Going forward, please:**
- Synthesize all requirements holistically
- Explain the reasoning and ideas behind every piece of code you write
- Apply this to both the **backend** and **frontend** across the entire project