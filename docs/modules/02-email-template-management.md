# Module 02: Email Template Management

## 1. Overview & Business Purpose

Linea Jewelry sends transactional emails at key points in the customer lifecycle: order confirmation, shipping notification, delivery confirmation, password reset, welcome, and order cancellation. The Email Template Management module allows admins to customize the content of these emails through a visual editor with live preview, variable insertion, and per-template activation toggles. This eliminates the need for developer involvement when updating email copy.

## 2. Current State

### Existing code

| Layer | File | What it does |
|-------|------|--------------|
| Frontend | `src/components/admin/EmailTemplateManager.tsx` | Full template management UI with card grid, edit sheet (subject + body editor), variable insertion system, desktop/mobile preview, active/inactive toggle with confirmation, discard-changes guard. Uses **local state with mock data**; no API calls. |
| Backend | `backend/src/utils/emailTemplates.ts` | Two hardcoded template functions: `passwordResetEmail(token)` and `emailVerificationEmail(token)`. Returns `{ subject, html, text }`. Uses inline HTML strings with `env.FRONTEND_URL` for links. |

### What works today

**Frontend (`EmailTemplateManager.tsx`):**
- Displays 6 templates in a card grid: Order Confirmation, Shipping Notification, Delivery Confirmed, Password Reset, Welcome Email, Order Cancelled.
- Each card shows trigger event icon, description, last-edited timestamp, active/inactive badge, toggle switch, and edit button.
- Edit sheet has: subject line input (max 100 chars), variable dropdown + insert button, body textarea, collapsible formatting help, and a live preview panel with desktop/mobile toggle.
- Template variable system with 7 variables: `{{customerName}}`, `{{orderNumber}}`, `{{orderTotal}}`, `{{trackingNumber}}`, `{{deliveryDate}}`, `{{storeName}}`, `{{supportEmail}}`.
- Preview substitutes variables with sample Vietnamese-localized values.
- Save simulates with `setTimeout`; discard-changes and disable-template use AlertDialogs.

**Backend (`emailTemplates.ts`):**
- Only password reset and email verification templates exist.
- Templates are hardcoded inline HTML; no variable system, no database storage.
- No order confirmation, shipping, delivery, welcome, or cancellation templates.

### What is missing

- Database-backed template storage (CRUD API).
- Backend template rendering engine that substitutes variables at send-time.
- API integration in the frontend (replace mock data).
- Test-send functionality (send preview email to admin's address).
- Missing backend templates for order confirmation, shipping, delivery, welcome, and cancellation events.

## 3. Workflow

```
Admin opens Email Templates page
       |
       v
  [Template Grid] ── shows all templates with status (Active/Draft)
       |
       |── Toggle switch ──> Enable/disable a template (confirm dialog for disable)
       |
       |── Click "Edit" ──> Edit Sheet opens
       |       |
       |       ├─ Edit subject line
       |       ├─ Insert variables via dropdown (cursor-aware insertion)
       |       ├─ Edit body text
       |       ├─ Preview with sample data (desktop/mobile)
       |       |
       |       ├─ "Save Template" ──> PATCH /api/email-templates/:id
       |       └─ "Discard Changes" ──> confirmation if dirty
       |
       └── [Future] "Send Test" ──> POST /api/email-templates/:id/test
                                     Sends rendered email to admin's address
```

### Email send flow (runtime)

```
Event fires (e.g., order confirmed)
       |
       v
  Load template by triggerEvent from DB
       |
       ├─ If template is inactive → skip sending
       |
       v
  Substitute variables with real order/customer data
       |
       v
  Send via email provider (e.g., Resend, SendGrid, or SMTP)
```

## 4. Data Model

### New model: `EmailTemplate`

```prisma
model EmailTemplate {
  id           String   @id @default(cuid())
  name         String                          // "Order Confirmation"
  slug         String   @unique                // "order-confirmation"
  triggerEvent String   @unique                // "order_confirmation"
  subject      String                          // "Your Linea order #{{orderNumber}} has been confirmed"
  body         String   @db.Text               // Plain text body with {{variable}} placeholders
  htmlBody     String?  @db.Text               // Optional HTML version
  isActive     Boolean  @default(true)
  lastEditedAt DateTime @default(now())
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@map("email_templates")
}
```

### Variable registry

Variables are defined at the application level (not in the database). The current set defined in the frontend:

| Variable | Sample Value | Available in |
|----------|-------------|--------------|
| `{{customerName}}` | Nguyen Thi Mai | All templates |
| `{{orderNumber}}` | #ORD-2026-001 | Order-related templates |
| `{{orderTotal}}` | 1,250,000 VND | Order-related templates |
| `{{trackingNumber}}` | VN123456789 | Shipping/delivery templates |
| `{{deliveryDate}}` | March 15, 2026 | Shipping/delivery templates |
| `{{storeName}}` | Linea Jewelry | All templates |
| `{{supportEmail}}` | care@linea.vn | All templates |

## 5. API Endpoints

All endpoints require `verifyToken` + `authorize('ADMIN')`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/email-templates` | List all templates |
| `GET` | `/api/email-templates/:id` | Get single template by ID |
| `PATCH` | `/api/email-templates/:id` | Update subject, body, htmlBody, isActive |
| `POST` | `/api/email-templates/:id/test` | Render template with sample data and send to admin's email |
| `GET` | `/api/email-templates/variables` | Return list of available variables with labels and sample values |

Note: Templates are seeded at deployment time (one per trigger event). There is no `POST` (create) or `DELETE` endpoint — the set of trigger events is fixed.

### Request/Response examples

**PATCH `/api/email-templates/:id`**
```json
// Request body
{
  "subject": "Your Linea order #{{orderNumber}} is confirmed!",
  "body": "Dear {{customerName}},\n\nThank you for your order...",
  "isActive": true
}

// Response 200
{
  "id": "clxyz...",
  "name": "Order Confirmation",
  "slug": "order-confirmation",
  "triggerEvent": "order_confirmation",
  "subject": "Your Linea order #{{orderNumber}} is confirmed!",
  "body": "Dear {{customerName}},\n\nThank you for your order...",
  "isActive": true,
  "lastEditedAt": "2026-03-11T10:00:00.000Z"
}
```

## 6. Frontend Components

| Component | Path | Status |
|-----------|------|--------|
| `EmailTemplateManager` | `src/components/admin/EmailTemplateManager.tsx` | Exists — needs API integration |

### Integration tasks

1. Replace `INITIAL_TEMPLATES` with a React Query hook fetching `GET /api/email-templates`.
2. Replace `handleSave` setTimeout with a mutation calling `PATCH /api/email-templates/:id`.
3. Replace `toggleActive` / `confirmDisable` with mutations calling `PATCH /api/email-templates/:id` with `{ isActive }`.
4. Add a "Send Test Email" button in the edit sheet that calls `POST /api/email-templates/:id/test`.
5. Refactor `backend/src/utils/emailTemplates.ts` to load templates from the database instead of using hardcoded strings, and use a shared variable substitution function.

## 7. Dependencies

| Dependency | Purpose | Already installed? |
|------------|---------|-------------------|
| React Query | Server state for template CRUD | Yes |
| Axios | HTTP client | Yes |
| Sonner | Toast notifications | Yes |
| Prisma | ORM for template storage | Yes (backend) |
| Email provider (Resend / SendGrid / Nodemailer) | Sending emails | Needs evaluation — check if already configured in backend |

### External services

An email sending service is required for both production emails and the test-send feature. The existing `emailTemplates.ts` implies an email sender exists somewhere in the backend (used for password reset), so this should be reused.

## 8. Priority

**Tier 2 — Medium Priority**

The frontend UI is complete and polished. The main work is creating the database model, CRUD API, and migrating the backend from hardcoded templates to database-driven ones. This is a quality-of-life improvement for admins and does not block core e-commerce functionality (emails can continue using hardcoded templates in the interim).
