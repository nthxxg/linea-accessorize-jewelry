# Brands CRUD — Full-Stack Implementation

**Route:** `/dashboard/brands`
**API Base:** `/api/brands`
**Access:** Page = ADMIN only · Create/Update = ADMIN + STAFF · Delete = ADMIN only · Read = Public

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

The Brands module manages jewelry brand records. Each brand has a name, slug, optional logo, and description. Brands are linked to products via a one-to-many relation — every product can optionally belong to a brand. The public brand list endpoint is used by the storefront for search filters and product display, while admin endpoints handle CRUD operations.

---

## 2. Database Model

**File:** `backend/prisma/schema.prisma` — `Brand` model, mapped to the `brands` table.

```prisma
model Brand {
  id          String    @id @default(cuid())
  name        String
  slug        String    @unique
  logoUrl     String?
  description String?
  isActive    Boolean   @default(true)
  products    Product[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@map("brands")
}
```

### Field Reference

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | `String` | PK, CUID | Auto-generated unique identifier |
| `name` | `String` | Required | Display name (e.g. "Pandora") |
| `slug` | `String` | Unique | URL-safe identifier (`pandora`) |
| `logoUrl` | `String?` | Optional | Brand logo image URL |
| `description` | `String?` | Optional | Brief brand description |
| `isActive` | `Boolean` | Default `true` | Soft visibility toggle |
| `products` | `Product[]` | Relation | Products belonging to this brand |
| `createdAt` | `DateTime` | Auto | Creation timestamp |
| `updatedAt` | `DateTime` | Auto | Last update timestamp |

---

## 3. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/brands` | Public | List brands (paginated, searchable, sortable) |
| `GET` | `/api/brands/:id` | Public | Get single brand by ID |
| `POST` | `/api/brands` | ADMIN, STAFF | Create a new brand |
| `PUT` | `/api/brands/:id` | ADMIN, STAFF | Update an existing brand |
| `DELETE` | `/api/brands/:id` | ADMIN | Delete a brand |

---

## 4. Backend Architecture

### 4.1 Validation Layer

**File:** `backend/src/validations/brandValidation.ts`

Three Zod schemas:

**`createBrandSchema`** — validates `req.body`:
- `name`: `string`, trimmed, min 1, max 100 — *"Brand name is required"*
- `slug`: `string`, trimmed, min 1, max 120, regex `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` — *"Slug must be lowercase alphanumeric with hyphens"*
- `logoUrl`: `string`, URL format, optional
- `description`: `string`, max 500, optional
- `isActive`: `boolean`, optional

**`updateBrandSchema`** — validates `req.params.id` + `req.body` (all body fields optional; `logoUrl` nullable).

**`listBrandsSchema`** — validates `req.query`: `page`, `limit`, `search`, `sort` (all optional strings).

### 4.2 Controller Layer

**File:** `backend/src/controllers/brandController.ts`

Five handler functions:

| Handler | HTTP | Response |
|---------|------|----------|
| `create` | 201 | `{ success: true, data: brand }` |
| `update` | 200 | `{ success: true, data: brand }` |
| `remove` | 200 | `{ success: true, message: 'Brand deleted' }` |
| `getById` | 200 | `{ success: true, data: brand }` |
| `list` | 200 | Paginated response via `paginatedResponse()` |

### 4.3 Service Layer

**File:** `backend/src/services/brandService.ts`

Five exported functions:

**`createBrand(data)`** — Checks slug uniqueness, then creates the brand.

**`updateBrand(id, data)`** — Finds brand by ID (404 if missing), checks slug uniqueness if the slug changed, then updates.

**`deleteBrand(id)`** — Finds brand with `products` relation included (limited to 1 via `take: 1`). Blocks deletion if brand has any products.

**`getBrandById(id)`** — Simple lookup, throws 404 if not found.

**`listBrands(query)`** — Paginated listing with optional search (matches `name` or `slug`, case-insensitive) and sorting. Default sort: `name: 'asc'`. Uses `Promise.all` for parallel data + count queries.

### 4.4 Route Registration

**File:** `backend/src/routes/brandRoute.ts`

```typescript
// Public routes
router.get('/', validate(listBrandsSchema), brandController.list);
router.get('/:id', brandController.getById);

// Protected routes
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createBrandSchema), brandController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateBrandSchema), brandController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), brandController.remove);
```

**File:** `backend/src/app.ts` — registered as `app.use('/api/brands', brandRoutes)`.

---

## 5. Business Rules & Constraints

| Rule | Enforcement | Error Message |
|------|-------------|---------------|
| Slug must be unique | Service layer check before create/update | *"Brand slug already exists"* |
| Cannot delete with products | Service layer check on delete | *"Cannot delete brand with products"* |
| Slug format | Zod regex `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` | *"Slug must be lowercase alphanumeric with hyphens"* |
| Delete restricted to ADMIN | Route middleware `authorize('ADMIN')` | 403 Forbidden |

---

## 6. Frontend Architecture

### 6.1 Type Definition

**File:** `src/types/api.types.ts`

```typescript
export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  description?: string | null;
  isActive: boolean;
}
```

### 6.2 Admin Service

**File:** `src/services/adminService.ts` — three methods under the `adminService` object:

| Method | HTTP | Endpoint |
|--------|------|----------|
| `createBrand(payload)` | POST | `/brands` |
| `updateBrand(id, payload)` | PUT | `/brands/:id` |
| `deleteBrand(id)` | DELETE | `/brands/:id` |

All accept/return `Partial<Brand>` or `Brand`.

### 6.3 Public Service

**File:** `src/services/productService.ts`

```typescript
async getBrands(): Promise<Brand[]> {
  const { data } = await apiClient.get<ApiSuccessResponse<Brand[]>>('/brands');
  return data.data;
}
```

Used by the storefront for search result filters and the AdminProducts brand dropdown.

### 6.4 React Query Hooks

**File:** `src/hooks/useProductQueries.ts` — public data fetching:

```typescript
export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: productService.getBrands,
  });
}
```

**File:** `src/hooks/useAdminQueries.ts` — admin mutations:

| Hook | Action | Cache Invalidation |
|------|--------|-------------------|
| `useCreateBrand()` | `adminService.createBrand(payload)` | `['brands']` |
| `useUpdateBrand()` | `adminService.updateBrand(id, payload)` | `['brands']` |
| `useDeleteBrand()` | `adminService.deleteBrand(id)` | `['brands']` |

### 6.5 Permissions

**File:** `src/config/permissions.ts`

- **Page access:** `/dashboard/brands` → `ADMIN` only
- **Action permission:** `"brand:delete"` → `ADMIN` only
- Used via: `const { can } = usePermission(); const canDelete = can("brand:delete");`

### 6.6 Routing

**File:** `src/App.tsx`

```tsx
<Route path="brands" element={<AdminBrands />} />
```

Nested under the `/dashboard` layout route.

---

## 7. Validation

### Side-by-Side Comparison

| Field | Backend (`brandValidation.ts`) | Frontend (`adminSchemas.ts`) |
|-------|-------------------------------|------------------------------|
| `name` | `string`, trim, min 1, max 100 | `string`, trim, min 1, max 100 |
| `slug` | `string`, trim, min 1, max 120, slug regex | `string`, trim, max 120, slug regex, optional or `""` |
| `description` | `string`, max 500, optional | `string`, max 500, optional or `""` |
| `logoUrl` | `string`, URL, optional | `string`, optional or `""` |
| `isActive` | `boolean`, optional | `boolean`, default `true` |

**Key difference:** The frontend schema allows empty strings via `.or(z.literal(""))` for optional fields. The frontend slug is optional (auto-generated from name), while the backend requires it. The frontend `logoUrl` does not enforce URL format — the logo is set via file upload preview rather than manual URL entry.

---

## 8. UI Features

**File:** `src/pages/admin/AdminBrands.tsx`

### Page Layout

- **Toolbar:** Brand count badge, search input, "Add Brand" button (gold-themed)
- **Table:** Columns — logo, brand name (with description snippet), slug, status badge, actions
- **Client-side pagination:** `PAGE_SIZE = 10`, page buttons with numbered navigation
- **Client-side search:** Filters brands by `name` or `slug` (case-insensitive)

### Helper Functions

- **`generateSlug(text)`** — same slug generation as categories: lowercase, replace non-alphanumeric with hyphens, trim edges

### Add/Edit Dialog

A modal form with:
- **Brand Name** — required, auto-generates slug
- **Slug** — auto-populated until manually edited (`slugTouched` state)
- **Description** — optional textarea (3 rows)
- **Logo upload** — file input with preview (reads file as data URL via `FileReader`), removable
- **Active toggle** — Switch component

### Logo Display

- Brands with a `logoUrl` show a circular 40×40 image
- Brands without a logo show a circular avatar with the first letter of the name on a gold background

### Actions Per Row

- **Edit** — opens dialog in edit mode with form pre-populated
- **Delete** — opens AlertDialog confirmation (only visible if `canDelete`)

### Status Display

- Active brands: green badge (`Active`)
- Inactive brands: secondary muted badge (`Inactive`)

### Loading State

Full skeleton table with 5 placeholder rows matching the table structure.

---

## 9. Data Flow

### Create Brand

```
User fills Add Brand dialog → Save
  → form.handleSubmit(onValid)
  → onValid(data)
  → createBrand.mutateAsync({ name, slug, description, logoUrl, isActive })
  → adminService.createBrand(payload)
  → POST /api/brands
  → validate(createBrandSchema)
  → brandController.create
  → brandService.createBrand
  → Check slug uniqueness
  → prisma.brand.create
  → 201 { success: true, data }
  → React Query invalidates ['brands']
  → toast.success("Brand created")
  → Dialog closes
```

### Update Brand

```
User clicks Edit → modifies fields → Save
  → onValid(data)
  → updateBrand.mutateAsync({ id, payload })
  → adminService.updateBrand(id, payload)
  → PUT /api/brands/:id
  → validate(updateBrandSchema)
  → brandController.update
  → brandService.updateBrand
  → Check brand exists (404)
  → Check slug uniqueness (if changed)
  → prisma.brand.update
  → 200 { success: true, data }
  → React Query invalidates ['brands']
  → toast.success("Brand updated")
```

### Delete Brand

```
User clicks Delete → confirms in AlertDialog
  → handleDelete()
  → deleteBrand.mutateAsync(id)
  → adminService.deleteBrand(id)
  → DELETE /api/brands/:id
  → authorize('ADMIN')
  → brandController.remove
  → brandService.deleteBrand
  → Check brand exists (404)
  → Check no products (400)
  → prisma.brand.delete
  → 200 { success: true, message }
  → React Query invalidates ['brands']
  → toast.success("Brand deleted")
```

### Read (List)

```
AdminBrands mounts
  → useBrands() hook
  → productService.getBrands()
  → GET /api/brands
  → validate(listBrandsSchema)
  → brandController.list
  → brandService.listBrands
  → prisma.brand.findMany + count (parallel)
  → Paginated response
  → Client-side search filter → client-side pagination
  → Render table rows
```

---

## 10. File Index

| File | Layer | Description |
|------|-------|-------------|
| `backend/prisma/schema.prisma` | Database | Brand model with one-to-many Product relation |
| `backend/src/validations/brandValidation.ts` | Backend | Zod schemas for create, update, and list |
| `backend/src/services/brandService.ts` | Backend | 5 functions: create, update, delete, getById, list |
| `backend/src/controllers/brandController.ts` | Backend | 5 Express handlers: create, update, remove, getById, list |
| `backend/src/routes/brandRoute.ts` | Backend | Route definitions with auth middleware |
| `backend/src/app.ts` | Backend | Route registration at `/api/brands` |
| `src/types/api.types.ts` | Frontend | `Brand` TypeScript interface |
| `src/validations/adminSchemas.ts` | Frontend | `brandFormSchema` Zod schema + `BrandFormData` type |
| `src/services/adminService.ts` | Frontend | `createBrand`, `updateBrand`, `deleteBrand` API methods |
| `src/services/productService.ts` | Frontend | `getBrands()` public API method |
| `src/hooks/useAdminQueries.ts` | Frontend | `useCreateBrand`, `useUpdateBrand`, `useDeleteBrand` mutations |
| `src/hooks/useProductQueries.ts` | Frontend | `useBrands` query hook |
| `src/pages/admin/AdminBrands.tsx` | Frontend | Admin page component with inline dialog |
| `src/config/permissions.ts` | Frontend | Page access + `brand:delete` action permission |
| `src/App.tsx` | Frontend | Route: `/dashboard/brands` → `AdminBrands` |
