# Categories CRUD — Full-Stack Implementation

**Route:** `/dashboard/categories`
**API Base:** `/api/categories`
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

The Categories module manages the product category hierarchy used for storefront navigation, product filtering, and category pages. Categories support a **parent → child tree** via a self-referential relation, allowing up to two levels of nesting (top-level → subcategory → sub-subcategory for the public tree endpoint).

---

## 2. Database Model

**File:** `backend/prisma/schema.prisma` — `Category` model, mapped to the `categories` table.

```prisma
model Category {
  id                String            @id @default(cuid())
  name              String
  slug              String            @unique
  description       String?
  imageUrl          String?
  parentId          String?
  parent            Category?         @relation("CategoryTree", fields: [parentId], references: [id])
  children          Category[]        @relation("CategoryTree")
  displayOrder      Int               @default(0)
  isActive          Boolean           @default(true)
  products          Product[]
  voucherCategories VoucherCategory[]
  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@map("categories")
}
```

### Field Reference

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | `String` | PK, CUID | Auto-generated unique identifier |
| `name` | `String` | Required | Display name (e.g. "Earrings") |
| `slug` | `String` | Unique | URL-safe identifier (`earrings`) |
| `description` | `String?` | Optional | Short category description |
| `imageUrl` | `String?` | Optional | Category icon/image URL |
| `parentId` | `String?` | FK → Category | `null` = top-level category |
| `parent` | `Category?` | Relation | Self-referential parent |
| `children` | `Category[]` | Relation | Self-referential children |
| `displayOrder` | `Int` | Default `0` | Controls sort order in listings |
| `isActive` | `Boolean` | Default `true` | Soft visibility toggle |
| `products` | `Product[]` | Relation | Products assigned to this category |
| `createdAt` | `DateTime` | Auto | Creation timestamp |
| `updatedAt` | `DateTime` | Auto | Last update timestamp |

---

## 3. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/categories` | Public | List categories (paginated, searchable, sortable) |
| `GET` | `/api/categories/tree` | Public | Get active category tree (nested parent → children) |
| `GET` | `/api/categories/:id` | Public | Get single category by ID (includes parent + children) |
| `POST` | `/api/categories` | ADMIN, STAFF | Create a new category |
| `PUT` | `/api/categories/:id` | ADMIN, STAFF | Update an existing category |
| `DELETE` | `/api/categories/:id` | ADMIN | Delete a category |

---

## 4. Backend Architecture

### 4.1 Validation Layer

**File:** `backend/src/validations/categoryValidation.ts`

Three Zod schemas wrap the `body`, `params`, and `query` objects:

**`createCategorySchema`** — validates `req.body`:
- `name`: `string`, trimmed, min 1, max 100 — *"Category name is required"*
- `slug`: `string`, trimmed, min 1, max 120, regex `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` — *"Slug must be lowercase alphanumeric with hyphens"*
- `description`: `string`, max 500, optional
- `imageUrl`: `string`, URL format, optional
- `parentId`: `string`, optional
- `displayOrder`: `number`, integer, min 0, optional
- `isActive`: `boolean`, optional

**`updateCategorySchema`** — validates `req.params.id` + `req.body` (all body fields optional).

**`listCategoriesSchema`** — validates `req.query`: `page`, `limit`, `search`, `sort` (all optional strings).

### 4.2 Controller Layer

**File:** `backend/src/controllers/categoryController.ts`

Six handler functions, all following the `try/catch → next(error)` pattern:

| Handler | HTTP | Response |
|---------|------|----------|
| `create` | 201 | `{ success: true, data: category }` |
| `update` | 200 | `{ success: true, data: category }` |
| `remove` | 200 | `{ success: true, message: 'Category deleted' }` |
| `getById` | 200 | `{ success: true, data: category }` |
| `list` | 200 | Paginated response via `paginatedResponse()` |
| `tree` | 200 | `{ success: true, data: categories[] }` |

### 4.3 Service Layer

**File:** `backend/src/services/categoryService.ts`

Six exported functions implementing the core business logic:

**`createCategory(data)`** — Checks slug uniqueness, validates parent exists if `parentId` provided, then creates.

**`updateCategory(id, data)`** — Finds category by ID (404 if missing), checks slug uniqueness if changed, prevents self-parenting (`parentId === id`), then updates.

**`deleteCategory(id)`** — Finds category with `children` and `products` relations included. Blocks deletion if category has subcategories or products.

**`getCategoryById(id)`** — Returns category with `parent` and `children` relations included.

**`listCategories(query)`** — Paginated listing with optional search (matches `name` or `slug`, case-insensitive) and sorting. Default sort: `displayOrder: 'asc'`. Uses `Promise.all` for parallel data + count queries.

**`getCategoryTree()`** — Fetches all active categories with up to 3 levels of nested children (each level filtered by `isActive`, ordered by `displayOrder`). Returns only root-level categories (those without `parentId`).

### 4.4 Route Registration

**File:** `backend/src/routes/categoryRoute.ts`

```typescript
// Public routes
router.get('/', validate(listCategoriesSchema), categoryController.list);
router.get('/tree', categoryController.tree);
router.get('/:id', categoryController.getById);

// Protected routes
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createCategorySchema), categoryController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateCategorySchema), categoryController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), categoryController.remove);
```

**File:** `backend/src/app.ts` — registered as `app.use('/api/categories', categoryRoutes)`.

---

## 5. Business Rules & Constraints

| Rule | Enforcement | Error Message |
|------|-------------|---------------|
| Slug must be unique | Service layer check before create/update | *"Category slug already exists"* |
| Parent must exist | Service layer check on create | *"Parent category not found"* |
| Cannot self-parent | Service layer check on update | *"Category cannot be its own parent"* |
| Cannot delete with subcategories | Service layer check on delete | *"Cannot delete category with subcategories"* |
| Cannot delete with products | Service layer check on delete | *"Cannot delete category with products"* |
| Slug format | Zod regex `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` | *"Slug must be lowercase alphanumeric with hyphens"* |
| Delete restricted to ADMIN | Route middleware `authorize('ADMIN')` | 403 Forbidden |

---

## 6. Frontend Architecture

### 6.1 Type Definition

**File:** `src/types/api.types.ts`

```typescript
export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  displayOrder: number;
  isActive: boolean;
}
```

### 6.2 Admin Service

**File:** `src/services/adminService.ts` — three methods under the `adminService` object:

| Method | HTTP | Endpoint |
|--------|------|----------|
| `createCategory(payload)` | POST | `/categories` |
| `updateCategory(id, payload)` | PUT | `/categories/:id` |
| `deleteCategory(id)` | DELETE | `/categories/:id` |

All accept/return `Partial<Category>` or `Category`.

### 6.3 Public Service

**File:** `src/services/productService.ts`

```typescript
async getCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<ApiSuccessResponse<Category[]>>('/categories');
  return data.data;
}
```

Used by the storefront for navigation and product filtering.

### 6.4 React Query Hooks

**File:** `src/hooks/useProductQueries.ts` — public data fetching:

```typescript
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: productService.getCategories,
  });
}
```

**File:** `src/hooks/useAdminQueries.ts` — admin mutations:

| Hook | Action | Cache Invalidation |
|------|--------|-------------------|
| `useCreateCategory()` | `adminService.createCategory(payload)` | `['categories']` |
| `useUpdateCategory()` | `adminService.updateCategory(id, payload)` | `['categories']` |
| `useDeleteCategory()` | `adminService.deleteCategory(id)` | `['categories']` |

### 6.5 Permissions

**File:** `src/config/permissions.ts`

- **Page access:** `/dashboard/categories` → `ADMIN` only
- **Action permission:** `"category:delete"` → `ADMIN` only
- Used via the `usePermission()` hook: `const { can } = usePermission(); const canDelete = can("category:delete");`

### 6.6 Routing

**File:** `src/App.tsx`

```tsx
<Route path="categories" element={<AdminCategories />} />
```

Nested under the `/dashboard` layout route.

---

## 7. Validation

### Side-by-Side Comparison

| Field | Backend (`categoryValidation.ts`) | Frontend (`adminSchemas.ts`) |
|-------|-----------------------------------|------------------------------|
| `name` | `string`, trim, min 1, max 100 | `string`, trim, min 1, max 100 |
| `slug` | `string`, trim, min 1, max 120, slug regex | `string`, trim, max 120, slug regex, optional or `""` |
| `description` | `string`, max 500, optional | `string`, max 500, optional or `""` |
| `imageUrl` | `string`, URL, optional | `string`, URL, optional or `""` |
| `parentId` | `string`, optional | `string`, optional |
| `displayOrder` | `number`, int, min 0, optional | `coerce.number`, int, min 0, default `1` |
| `isActive` | `boolean`, optional | `boolean`, default `true` |

**Key difference:** The frontend schema uses `.or(z.literal(""))` for optional string fields to allow empty form inputs, and `z.coerce.number()` for displayOrder to handle HTML input values. The frontend slug field is optional (auto-generated from name), while the backend requires it.

---

## 8. UI Features

**File:** `src/pages/admin/AdminCategories.tsx`

### Page Layout

- **Toolbar:** Category count badge + "Add Category" button (gold-themed)
- **Table:** Hierarchical display with columns: drag handle, icon, name, parent, status, actions
- **Hierarchy visualization:** `buildOrderedList()` interleaves top-level categories with their children; child rows are indented with a `└` prefix

### Helper Functions

- **`generateSlug(text)`** — converts text to URL-safe slug: lowercase, replace non-alphanumeric with hyphens, trim leading/trailing hyphens
- **`buildOrderedList(cats)`** — flattens the category tree into an ordered array: top-level categories (sorted by `displayOrder`) with their children inserted immediately after each parent

### CategoryDialog Component

A modal form for creating and editing categories:
- **Name field** — required, with auto-slug generation
- **Slug field** — auto-populated from name until manually edited (`slugTouched` flag)
- **Parent category select** — dropdown of top-level categories (excludes self when editing)
- **Description** — optional textarea
- **Image upload** — drag area with preview, remove button
- **Display order** — numeric input
- **Active toggle** — Switch component

### Actions Per Row

- **Edit** — opens CategoryDialog in edit mode
- **Add Subcategory** — opens CategoryDialog with `defaultParentId` pre-set (only for top-level categories)
- **Delete** — opens AlertDialog confirmation (only visible if user `can("category:delete")`)
- **Status toggle** — inline Switch that calls `updateCategory` to flip `isActive`

### Loading State

Skeleton placeholders rendered while `useCategories()` is loading.

---

## 9. Data Flow

### Create Category

```
User fills CategoryDialog form
  → form.handleSubmit(onValid)
  → handleSave({ name, slug, parentId, ... })
  → createCategory.mutateAsync(payload)
  → adminService.createCategory(payload)
  → POST /api/categories
  → validate(createCategorySchema)
  → categoryController.create
  → categoryService.createCategory
  → Check slug uniqueness
  → Check parent exists (if parentId)
  → prisma.category.create
  → 201 { success: true, data }
  → React Query invalidates ['categories']
  → toast.success("Category created")
  → Dialog closes
```

### Update Category

```
User opens Edit → modifies fields → Save
  → handleSave({ id, name, slug, ... })
  → updateCategory.mutateAsync({ id, payload })
  → adminService.updateCategory(id, payload)
  → PUT /api/categories/:id
  → validate(updateCategorySchema)
  → categoryController.update
  → categoryService.updateCategory
  → Check category exists (404)
  → Check slug uniqueness (if changed)
  → Check not self-parenting
  → prisma.category.update
  → 200 { success: true, data }
  → React Query invalidates ['categories']
  → toast.success("Category updated")
```

### Delete Category

```
User clicks Delete → confirms in AlertDialog
  → handleDelete(id)
  → deleteCategory.mutate(id)
  → adminService.deleteCategory(id)
  → DELETE /api/categories/:id
  → authorize('ADMIN')
  → categoryController.remove
  → categoryService.deleteCategory
  → Check category exists (404)
  → Check no children (400)
  → Check no products (400)
  → prisma.category.delete
  → 200 { success: true, message }
  → React Query invalidates ['categories']
  → toast.success("Category deleted")
```

### Read (List + Tree)

```
AdminCategories mounts
  → useCategories() hook
  → productService.getCategories()
  → GET /api/categories
  → validate(listCategoriesSchema)
  → categoryController.list
  → categoryService.listCategories
  → prisma.category.findMany + count (parallel)
  → Paginated response
  → buildOrderedList(categories) in useMemo
  → Render table rows
```

---

## 10. File Index

| File | Layer | Description |
|------|-------|-------------|
| `backend/prisma/schema.prisma` | Database | Category model with self-referential tree relation |
| `backend/src/validations/categoryValidation.ts` | Backend | Zod schemas for create, update, and list |
| `backend/src/services/categoryService.ts` | Backend | 6 functions: create, update, delete, getById, list, getCategoryTree |
| `backend/src/controllers/categoryController.ts` | Backend | 6 Express handlers: create, update, remove, getById, list, tree |
| `backend/src/routes/categoryRoute.ts` | Backend | Route definitions with auth middleware |
| `backend/src/app.ts` | Backend | Route registration at `/api/categories` |
| `src/types/api.types.ts` | Frontend | `Category` TypeScript interface |
| `src/validations/adminSchemas.ts` | Frontend | `categoryFormSchema` Zod schema + `CategoryFormData` type |
| `src/services/adminService.ts` | Frontend | `createCategory`, `updateCategory`, `deleteCategory` API methods |
| `src/services/productService.ts` | Frontend | `getCategories()` public API method |
| `src/hooks/useAdminQueries.ts` | Frontend | `useCreateCategory`, `useUpdateCategory`, `useDeleteCategory` mutations |
| `src/hooks/useProductQueries.ts` | Frontend | `useCategories` query hook |
| `src/pages/admin/AdminCategories.tsx` | Frontend | Admin page component + `CategoryDialog` sub-component |
| `src/config/permissions.ts` | Frontend | Page access + `category:delete` action permission |
| `src/App.tsx` | Frontend | Route: `/dashboard/categories` → `AdminCategories` |
