# Suppliers CRUD — Full-Stack Implementation

**Route:** `/dashboard/suppliers`
**API Base:** `/api/suppliers`
**Access:** Page = ADMIN only · All API operations = ADMIN + STAFF (authenticated) · Delete = ADMIN only

---

## Table of Contents

1. [Overview](#1-overview)
2. [Database Model](#2-database-model)
3. [API Endpoints](#3-api-endpoints)
4. [Backend Architecture](#4-backend-architecture)
5. [Business Rules & Constraints](#5-business-rules--constraints)
6. [Frontend Architecture](#6-frontend-architecture)
7. [Validation](#7-validation)
8. [UI Features](#8-ui-features)
9. [Data Flow](#9-data-flow)
10. [File Index](#10-file-index)

---

## 1. Overview

The Suppliers module manages vendor/supplier records used when recording inventory IN transactions. Unlike Categories and Brands, suppliers have **no public-facing endpoints** — all routes require authentication with ADMIN or STAFF role. Suppliers track company contact information, tax codes, and payment terms. The one-to-many relation with `InventoryTransaction` ties suppliers to the inventory management workflow.

---

## 2. Database Model

**File:** `backend/prisma/schema.prisma` — `Supplier` model, mapped to the `suppliers` table.

```prisma
model Supplier {
  id                    String                 @id @default(cuid())
  name                  String
  taxCode               String?
  address               String?
  phone                 String?
  email                 String?
  contactPerson         String?
  paymentTerms          String?
  isActive              Boolean                @default(true)
  inventoryTransactions InventoryTransaction[]
  createdAt             DateTime               @default(now())
  updatedAt             DateTime               @updatedAt

  @@map("suppliers")
}
```

### Field Reference

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | `String` | PK, CUID | Auto-generated unique identifier |
| `name` | `String` | Required | Company/supplier name |
| `taxCode` | `String?` | Optional | Tax identification number |
| `address` | `String?` | Optional | Company address |
| `phone` | `String?` | Optional | Contact phone number |
| `email` | `String?` | Optional | Contact email address |
| `contactPerson` | `String?` | Optional | Name of contact person |
| `paymentTerms` | `String?` | Optional | Payment terms (e.g. "Net 30") |
| `isActive` | `Boolean` | Default `true` | Soft visibility toggle |
| `inventoryTransactions` | `InventoryTransaction[]` | Relation | Inventory IN transactions from this supplier |
| `createdAt` | `DateTime` | Auto | Creation timestamp |
| `updatedAt` | `DateTime` | Auto | Last update timestamp |

**Key distinction from Categories/Brands:** Suppliers have no `slug` field — they are internal-only records not exposed via public URLs.

---

## 3. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/suppliers` | ADMIN, STAFF | List suppliers (paginated, searchable, sortable) |
| `GET` | `/api/suppliers/:id` | ADMIN, STAFF | Get single supplier by ID |
| `POST` | `/api/suppliers` | ADMIN, STAFF | Create a new supplier |
| `PUT` | `/api/suppliers/:id` | ADMIN, STAFF | Update an existing supplier |
| `DELETE` | `/api/suppliers/:id` | ADMIN | Delete a supplier |

**Note:** All supplier routes are protected — there are no public endpoints. This differs from Categories and Brands where GET routes are public.

---

## 4. Backend Architecture

### 4.1 Validation Layer

**File:** `backend/src/validations/supplierValidation.ts`

Three Zod schemas:

**`createSupplierSchema`** — validates `req.body`:
- `name`: `string`, trimmed, min 1, max 150 — *"Supplier name is required"*
- `taxCode`: `string`, max 30, optional
- `address`: `string`, max 300, optional
- `phone`: `string`, max 20, optional
- `email`: `string`, email format, max 100, optional
- `contactPerson`: `string`, max 100, optional
- `paymentTerms`: `string`, max 100, optional
- `isActive`: `boolean`, optional

**`updateSupplierSchema`** — validates `req.params.id` + `req.body` (all body fields optional; string fields nullable to allow clearing values).

**`listSuppliersSchema`** — validates `req.query`: `page`, `limit`, `search`, `sort` (all optional strings).

### 4.2 Controller Layer

**File:** `backend/src/controllers/supplierController.ts`

Five handler functions:

| Handler | HTTP | Response |
|---------|------|----------|
| `create` | 201 | `{ success: true, data: supplier }` |
| `update` | 200 | `{ success: true, data: supplier }` |
| `remove` | 200 | `{ success: true, message: 'Supplier deleted' }` |
| `getById` | 200 | `{ success: true, data: supplier }` |
| `list` | 200 | Paginated response via `paginatedResponse()` |

### 4.3 Service Layer

**File:** `backend/src/services/supplierService.ts`

Five exported functions:

**`createSupplier(data)`** — Direct creation with no uniqueness checks (suppliers have no slug or unique constraint beyond the auto-generated ID).

**`updateSupplier(id, data)`** — Finds supplier by ID (404 if missing), then updates.

**`deleteSupplier(id)`** — Finds supplier with `inventoryTransactions` relation included (limited via `take: 1`). Blocks deletion if the supplier has any inventory transactions.

**`getSupplierById(id)`** — Simple lookup, throws 404 if not found.

**`listSuppliers(query)`** — Paginated listing with optional search (matches `name`, `contactPerson`, or `email`, case-insensitive) and sorting. Default sort: `name: 'asc'`. Uses `Promise.all` for parallel data + count queries.

**Key difference from Categories/Brands:** The search matches three fields (`name`, `contactPerson`, `email`) instead of two. No slug-related uniqueness checks exist.

### 4.4 Route Registration

**File:** `backend/src/routes/supplierRoute.ts`

```typescript
// All supplier routes are admin/staff only
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(listSuppliersSchema), supplierController.list);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), supplierController.getById);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createSupplierSchema), supplierController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateSupplierSchema), supplierController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), supplierController.remove);
```

**File:** `backend/src/app.ts` — registered as `app.use('/api/suppliers', supplierRoutes)`.

---

## 5. Business Rules & Constraints

| Rule | Enforcement | Error Message |
|------|-------------|---------------|
| Cannot delete with inventory transactions | Service layer check on delete | *"Cannot delete supplier with inventory transactions"* |
| All routes require authentication | Route middleware `verifyToken` on every route | 401 Unauthorized |
| Delete restricted to ADMIN | Route middleware `authorize('ADMIN')` | 403 Forbidden |
| Email format validation | Zod `.email()` on create/update schemas | *"Invalid email"* |

**Notable absence:** Unlike Categories and Brands, there is no slug uniqueness constraint and no slug field at all.

---

## 6. Frontend Architecture

### 6.1 Type Definitions

**File:** `src/services/adminService.ts` — types defined inline (not in `api.types.ts`):

```typescript
export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxCode?: string;
  paymentTerms?: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateSupplierPayload {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxCode?: string;
  paymentTerms?: string;
  isActive?: boolean;
}
```

**Key difference:** Supplier types live in `adminService.ts` rather than `api.types.ts` because suppliers are admin-only entities with no public-facing usage.

### 6.2 Admin Service

**File:** `src/services/adminService.ts` — four methods under the `adminService` object:

| Method | HTTP | Endpoint |
|--------|------|----------|
| `getSuppliers(params)` | GET | `/suppliers` |
| `createSupplier(payload)` | POST | `/suppliers` |
| `updateSupplier(id, payload)` | PUT | `/suppliers/:id` |
| `deleteSupplier(id)` | DELETE | `/suppliers/:id` |

**Key difference:** Suppliers include a `getSuppliers` method in the admin service (server-side pagination), whereas Categories and Brands fetch their full list via `productService` (client-side).

### 6.3 React Query Hooks

**File:** `src/hooks/useAdminQueries.ts`

| Hook | Action | Cache Invalidation |
|------|--------|-------------------|
| `useAdminSuppliers(params)` | `adminService.getSuppliers(params)` | Query key: `['admin', 'suppliers', params]` |
| `useCreateSupplier()` | `adminService.createSupplier(payload)` | `['admin', 'suppliers']` |
| `useUpdateSupplier()` | `adminService.updateSupplier(id, payload)` | `['admin', 'suppliers']` |
| `useDeleteSupplier()` | `adminService.deleteSupplier(id)` | `['admin', 'suppliers']` |

**Key difference:** `useAdminSuppliers` is a query (not just mutations) that accepts pagination params — this enables **server-side pagination** unlike the client-side approach used for Categories and Brands.

### 6.4 Permissions

**File:** `src/config/permissions.ts`

- **Page access:** `/dashboard/suppliers` → `ADMIN` only
- **Action permission:** `"supplier:delete"` → `ADMIN` only
- Used via: `const { can } = usePermission(); const canDelete = can("supplier:delete");`

### 6.5 Routing

**File:** `src/App.tsx`

```tsx
<Route path="suppliers" element={<AdminSuppliers />} />
```

Nested under the `/dashboard` layout route.

### 6.6 Navigation

**File:** `src/pages/admin/AdminLayout.tsx` — the Suppliers link appears in the **OPERATIONS** section of the admin sidebar with a Truck icon from lucide-react.

---

## 7. Validation

### Side-by-Side Comparison

| Field | Backend (`supplierValidation.ts`) | Frontend (`adminSchemas.ts`) |
|-------|----------------------------------|------------------------------|
| `name` | `string`, trim, min 1, max 150 | `string`, trim, min 1, max 150 |
| `contactPerson` | `string`, max 100, optional | `string`, max 100, optional or `""` |
| `phone` | `string`, max 20, optional | `string`, max 20, optional or `""` |
| `email` | `string`, email, max 100, optional | `string`, email, max 100, optional or `""` |
| `address` | `string`, max 300, optional | `string`, max 300, optional or `""` |
| `taxCode` | `string`, max 30, optional | `string`, max 30, optional or `""` |
| `paymentTerms` | `string`, max 100, optional | `string`, max 100, optional or `""` |
| `isActive` | `boolean`, optional | `boolean`, default `true` |

**Key difference:** Frontend uses `.or(z.literal(""))` on all optional fields to allow empty form inputs. The frontend error message for name uses *"Company name is required"* while the backend uses *"Supplier name is required"*.

---

## 8. UI Features

**File:** `src/pages/admin/AdminSuppliers.tsx`

### Page Layout

- **Toolbar:** "Suppliers" heading with total count badge, search input, "Add Supplier" button (gold: `#C9A96E`)
- **Table:** Columns — company (name + contact person), phone, email, address, status toggle, created date, actions
- **Server-side pagination:** `PAGE_SIZE = 10`, chevron prev/next buttons with "page / totalPages" display

### Dialogs

**Add/Edit Dialog** (`dialogMode: "add" | "edit" | null`):
- **Company Name** — required field
- **Contact Person** — text input
- **Phone + Email** — side-by-side grid (2 columns)
- **Address** — textarea (2 rows)
- **Tax Code + Payment Terms** — side-by-side grid (2 columns)
- **Status** — Switch in a bordered card with "Active"/"Inactive" label

**View Details Dialog** (`viewingSupplier`):
- Header with supplier name, address, and status badge
- 2-column grid showing: contact person, phone, email, tax code, payment terms, created date
- Full-width address row if present
- "Edit Supplier" button in footer (gold outline style)

### Actions Per Row

- **View Details** — opens read-only detail dialog with Eye icon
- **Edit** — opens form dialog in edit mode with Pencil icon
- **Delete** — opens AlertDialog confirmation with Trash2 icon (only visible if `canDelete`)
- **Status toggle** — inline Switch that calls `updateSupplier` to flip `isActive`

### Server-Side Search

Search input sends the `search` parameter to the API, which matches against `name`, `contactPerson`, and `email` on the server side. Changing the search resets pagination to page 1.

### Loading State

Inline skeleton rows within the table body (5 rows), unlike Categories/Brands which show a full-page skeleton.

---

## 9. Data Flow

### Create Supplier

```
User fills Add Supplier dialog → Save
  → form.handleSubmit(onValid)
  → onValid(data)
  → createMutation.mutateAsync(payload)
  → adminService.createSupplier(payload)
  → POST /api/suppliers
  → verifyToken → authorize('ADMIN', 'STAFF')
  → validate(createSupplierSchema)
  → supplierController.create
  → supplierService.createSupplier
  → prisma.supplier.create
  → 201 { success: true, data }
  → React Query invalidates ['admin', 'suppliers']
  → toast.success("Supplier created")
  → Dialog closes
```

### Update Supplier

```
User clicks Edit → modifies fields → Save
  → onValid(data)
  → updateMutation.mutateAsync({ id, payload })
  → adminService.updateSupplier(id, payload)
  → PUT /api/suppliers/:id
  → verifyToken → authorize('ADMIN', 'STAFF')
  → validate(updateSupplierSchema)
  → supplierController.update
  → supplierService.updateSupplier
  → Check supplier exists (404)
  → prisma.supplier.update
  → 200 { success: true, data }
  → React Query invalidates ['admin', 'suppliers']
  → toast.success("Supplier updated")
```

### Delete Supplier

```
User clicks Delete → confirms in AlertDialog
  → handleDelete()
  → deleteMutation.mutateAsync(id)
  → adminService.deleteSupplier(id)
  → DELETE /api/suppliers/:id
  → verifyToken → authorize('ADMIN')
  → supplierController.remove
  → supplierService.deleteSupplier
  → Check supplier exists (404)
  → Check no inventory transactions (400)
  → prisma.supplier.delete
  → 200 { success: true, message }
  → React Query invalidates ['admin', 'suppliers']
  → toast.success("Supplier deleted")
```

### Read (Server-Side Paginated List)

```
AdminSuppliers mounts (or search/page changes)
  → useAdminSuppliers({ page, limit: 10, search })
  → adminService.getSuppliers(params)
  → GET /api/suppliers?page=1&limit=10&search=...
  → verifyToken → authorize('ADMIN', 'STAFF')
  → validate(listSuppliersSchema)
  → supplierController.list
  → supplierService.listSuppliers
  → prisma.supplier.findMany + count (parallel)
  → paginatedResponse(data, total, page, limit)
  → Render table rows + pagination controls
```

---

## 10. File Index

| File | Layer | Description |
|------|-------|-------------|
| `backend/prisma/schema.prisma` | Database | Supplier model with one-to-many InventoryTransaction relation |
| `backend/src/validations/supplierValidation.ts` | Backend | Zod schemas for create, update, and list |
| `backend/src/services/supplierService.ts` | Backend | 5 functions: create, update, delete, getById, list |
| `backend/src/controllers/supplierController.ts` | Backend | 5 Express handlers: create, update, remove, getById, list |
| `backend/src/routes/supplierRoute.ts` | Backend | Route definitions — all protected with `verifyToken` |
| `backend/src/app.ts` | Backend | Route registration at `/api/suppliers` |
| `src/services/adminService.ts` | Frontend | `Supplier` + `CreateSupplierPayload` types, 4 API methods |
| `src/validations/adminSchemas.ts` | Frontend | `supplierFormSchema` Zod schema + `SupplierFormData` type |
| `src/hooks/useAdminQueries.ts` | Frontend | `useAdminSuppliers` query, `useCreateSupplier`, `useUpdateSupplier`, `useDeleteSupplier` mutations |
| `src/pages/admin/AdminSuppliers.tsx` | Frontend | Admin page with table, add/edit dialog, view details dialog |
| `src/config/permissions.ts` | Frontend | Page access + `supplier:delete` action permission |
| `src/App.tsx` | Frontend | Route: `/dashboard/suppliers` → `AdminSuppliers` |
| `src/pages/admin/AdminLayout.tsx` | Frontend | Sidebar navigation — Truck icon in OPERATIONS section |
