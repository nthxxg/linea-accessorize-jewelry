# Module 01: Product Approval Workflow

## 1. Overview & Business Purpose

Products in Linea Jewelry follow a controlled publishing pipeline: **DRAFT -> PENDING_APPROVAL -> ACTIVE**. Staff members create and edit product listings, then submit them for review. An admin reviews the submission (images, pricing, description, variants) and either approves (publishes to storefront) or rejects (returns to draft with feedback). This prevents incomplete or incorrect listings from reaching customers and creates an auditable review trail.

## 2. Current State

### Existing code

| Layer | File | What it does |
|-------|------|--------------|
| Prisma enum | `backend/prisma/schema.prisma` — `ProductStatus` | Defines `DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `INACTIVE`, `DELETED` |
| Prisma model | `backend/prisma/schema.prisma` — `Product.status` | Column defaults to `DRAFT`; indexed via `@@index([status])` |
| Prisma model | `backend/prisma/schema.prisma` — `AuditLog` | Generic audit log model (action, entity, entityId, details, userId) already exists |
| Frontend | `src/components/admin/ProductApprovalWorkflow.tsx` | Full review UI: pending-products table, review dialog with image gallery, product details, variant table, approve confirmation, reject with mandatory reason (min 10 chars). Currently uses **mock data** and simulated delays (`setTimeout`). |

### What works today

- The `ProductApprovalWorkflow` component renders a table of `PendingProduct` items, each with a "Review" button.
- The review dialog shows images, key-value details (SKU, material, weight, stock), variant grid, and description.
- Approve triggers an `AlertDialog` confirmation; reject requires a text reason >= 10 characters.
- On approve/reject the product is removed from the local list and a sonner toast is shown.
- All data is hardcoded mock (`MOCK_PENDING`); no API calls are made.

### What is missing

- Backend endpoints for submitting, approving, and rejecting products.
- Real API integration in the frontend component (replace mock data and `setTimeout`).
- Notification to the submitting staff member when their product is approved or rejected.
- Audit log entries for every approval/rejection action.
- Filtering/search in the pending-products table.

## 3. Workflow

```
Staff creates product
       |
       v
  [DRAFT] ── staff edits name, description, images, price, variants
       |
       | staff clicks "Submit for Approval"
       v
  [PENDING_APPROVAL] ── appears in admin's approval queue
       |
       |─── Admin clicks "Review" ──> review dialog opens
       |
       |── Approve ─────────────────> [ACTIVE] (visible on storefront)
       |                                 |
       |                                 ├─ AuditLog created (action: APPROVE_PRODUCT)
       |                                 └─ Notification sent to submitting staff
       |
       └── Reject (with reason) ────> [DRAFT] (returned to staff)
                                         |
                                         ├─ AuditLog created (action: REJECT_PRODUCT)
                                         └─ Notification sent to submitting staff with reason
```

## 4. Data Model

No new Prisma models are required. The existing schema already covers the needed structures:

- **`Product.status`** — `ProductStatus` enum with `DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `INACTIVE`, `DELETED`.
- **`AuditLog`** — stores `action`, `entity`, `entityId`, `details` (JSON string), and `userId`.
- **`Notification`** — stores notification for the submitting user with `type: SYSTEM` or a new enum value.

### Suggested schema additions

```prisma
// Add to Product model (optional — tracks who submitted and when)
submittedById    String?
submittedBy      User?    @relation("ProductSubmissions", fields: [submittedById], references: [id])
submittedAt      DateTime?
rejectionReason  String?
```

These fields allow the system to record who submitted the product and display rejection feedback without querying the audit log.

## 5. API Endpoints

All endpoints require `verifyToken` middleware. Role restrictions noted per endpoint.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/products?status=PENDING_APPROVAL` | ADMIN | List products awaiting approval (paginated) |
| `PATCH` | `/api/products/:id/submit` | STAFF, ADMIN | Transition product from DRAFT to PENDING_APPROVAL |
| `PATCH` | `/api/products/:id/approve` | ADMIN | Transition from PENDING_APPROVAL to ACTIVE; creates AuditLog + Notification |
| `PATCH` | `/api/products/:id/reject` | ADMIN | Transition from PENDING_APPROVAL to DRAFT; body: `{ reason: string }`; creates AuditLog + Notification |

### Request/Response examples

**POST `/api/products/:id/reject`**
```json
// Request body
{ "reason": "Product images are too low resolution. Please upload at least 1000x1000px." }

// Response 200
{ "id": "clxyz...", "status": "DRAFT", "rejectionReason": "..." }
```

## 6. Frontend Components

| Component | Path | Status |
|-----------|------|--------|
| `ProductApprovalWorkflow` | `src/components/admin/ProductApprovalWorkflow.tsx` | Exists — needs API integration |
| Product form "Submit for Approval" button | `src/components/admin/ProductForm.tsx` (or equivalent) | Needs implementation |
| Notification badge / dropdown | `src/components/header/` | Needs implementation for staff-facing approval notifications |

### Integration tasks

1. Replace `MOCK_PENDING` with a React Query hook that fetches `GET /api/products?status=PENDING_APPROVAL`.
2. Replace `handleApproveConfirm` setTimeout with a mutation calling `PATCH /api/products/:id/approve`.
3. Replace `handleRejectConfirm` setTimeout with a mutation calling `PATCH /api/products/:id/reject` passing `rejectReason`.
4. Add optimistic updates or query invalidation on approve/reject.
5. Add pagination and optional search/filter controls above the table.

## 7. Dependencies

| Dependency | Purpose | Already installed? |
|------------|---------|-------------------|
| React Query (`@tanstack/react-query`) | Server state for fetching/mutating products | Yes |
| Axios (`axios`) | HTTP client via `src/services/apiClient.ts` | Yes |
| Sonner (`sonner`) | Toast notifications | Yes |
| Prisma | ORM for status transitions and audit logging | Yes (backend) |

No new external services required. Notifications use the existing in-app `Notification` model.

## 8. Priority

**Tier 1 — High Priority**

This module is critical to the product publishing pipeline. Without it, products cannot be safely published to the storefront. The frontend UI is already built; the remaining work is backend endpoints and API integration, making this a relatively low-effort, high-impact deliverable.
