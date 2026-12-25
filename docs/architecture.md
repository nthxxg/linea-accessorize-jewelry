# Architecture

## Overview

```mermaid
flowchart LR
    B[Browser] --> F[Frontend: React, Vite, port 8080]
    F -->|REST, JSON| A[Backend: Express, port 3001]
    A --> P[Prisma]
    P --> D[(PostgreSQL)]
    A --> C[Cloudinary: images and videos]
    A --> M[SMTP server: emails]
    F -->|payment page| V[VNPay sandbox]
    V -->|payment result, IPN| A
```

| Part | Main tools |
|---|---|
| Frontend (`frontend/`) | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, React Query, Zustand |
| Backend (`backend/`) | Express 4, TypeScript, Prisma, Zod, JWT |
| Database | PostgreSQL. See [database.md](database.md) |

What the system must do is in [SRS.md](SRS.md). The API is described in [api-specification/](api-specification/README.md).

## Backend layers

| Folder in `backend/src` | Job |
|---|---|
| `routes/` | URL, required role and validation of each endpoint |
| `middlewares/` | Sign-in check, role check, validation, rate limit, upload, audit log, errors |
| `controllers/` | Read the request, call a service, send the response |
| `services/` | Business rules and database access |
| `validations/` | Zod schemas for the input |
| `docs/` | Swagger document |
| `jobs/` | Daily clean-up of expired tokens, off by default (`ENABLE_CRON`) |

### A request, step by step

Example: a staff member moves an order to `PACKAGING`.

1. `PUT /api/orders/:id/status` passes the global middleware: security headers, CORS, request log, JSON body and cookies.
2. `verifyToken` checks the access token. `authorize('ADMIN', 'STAFF')` checks the role.
3. `validate` checks the body with Zod.
4. The controller calls `orderService.adminUpdateOrderStatus`.
5. The service checks that the step is allowed, then saves the order and its history.
6. The controller sends the response. `hideCostPrice` removes the cost price when the user is not staff or admin.
7. After the response, `auditLogger` saves who changed what. Passwords and tokens are removed first.

If a step fails, `errorHandler` sends one common error format: see [ERROR-CODES.md](api-specification/ERROR-CODES.md).

Some routes do not use Zod validation, for example stock changes, banners and blog posts.

## Frontend structure

| Folder in `frontend/src` | Job |
|---|---|
| `pages/` | One component for each route. The admin site is in `pages/admin/` |
| `components/` | Shared parts, grouped by feature. `components/ui/` comes from shadcn/ui |
| `services/` | API calls, all through `apiClient.ts` |
| `hooks/` | React Query hooks: loading, cache and refresh of server data |
| `stores/` | Zustand stores for the session and the cart |
| `validations/` | Zod schemas for forms |
| `locales/` | Vietnamese texts |

The admin site hides pages that a role may not use. This is only for convenience: the backend checks the role again on each request.

## Sign-in and session

| Token | Lifetime | Where |
|---|---|---|
| Access token (JWT) | 15 minutes | `localStorage`, sent in the `Authorization` header |
| Refresh token (JWT) | 7 days | HTTP-only cookie, and a row in the database |

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Backend
    participant D as Database
    B->>A: POST /auth/signin
    A->>D: check user, delete old refresh tokens, save a new one
    A-->>B: access token, and refresh token as a cookie
    B->>A: request with the access token
    A-->>B: data
    Note over B: less than 60 seconds left, or a 401 response
    B->>A: POST /auth/refresh-token with the cookie
    A->>D: delete the used refresh token, save a new one
    A-->>B: new access token and new cookie
```

- **One session for each account.** A new sign-in deletes the old refresh token, so the other device is signed out when its access token ends.
- **Password change or reset.** All refresh tokens are deleted, and `passwordChangedAt` makes older access tokens invalid at once.
- **Links sent by email.** Tokens to reset a password or verify an email are saved only as a hash. Refresh tokens are saved without a hash.
- **Guests.** A guest can order with an email address. When a user with the same email signs in, these orders are added to the account.

## Order and stock

Creating an order is one database transaction: check the products, the stock and the voucher, save the order with its payment, reduce the stock and record the voucher use. If one part fails, nothing is saved. Emails and notifications are sent afterwards, so a mail problem does not stop an order.

The server calculates every price, the delivery fee and the discount. Values sent by the browser are not trusted.

## VNPay payment

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Backend
    participant V as VNPay
    B->>A: create the order
    B->>A: POST /payments/vnpay/create-url
    A-->>B: payment link, valid for 15 minutes
    B->>V: pay
    V->>A: IPN with the result
    A->>A: check signature and amount, then save PAID and CONFIRMED
    V-->>B: back to the shop
    B->>A: GET /payments/vnpay/verify-return
    A-->>B: status to show, nothing is changed
```

The page the customer returns to is not trusted, because anyone can open its address. Only the IPN, a message from the VNPay server to the backend, records the result of a payment.

VNPay cannot reach `localhost`. To test the IPN on a local machine, the backend needs a public address, for example through a tunnel. The steps are in `backend/.env.example`.
