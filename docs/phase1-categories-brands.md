# Phase 1: Categories & Brands

## Files Created (8)
- `backend/src/validations/categoryValidation.ts` — Zod schemas for category CRUD
- `backend/src/services/categoryService.ts` — Category CRUD + tree query + slug uniqueness
- `backend/src/controllers/categoryController.ts` — Request handlers
- `backend/src/routes/categoryRoute.ts` — Public GET, protected POST/PUT/DELETE
- `backend/src/validations/brandValidation.ts` — Zod schemas for brand CRUD
- `backend/src/services/brandService.ts` — Brand CRUD with slug uniqueness
- `backend/src/controllers/brandController.ts` — Request handlers
- `backend/src/routes/brandRoute.ts` — Public GET, protected mutations

## Model Mapping
| backend_new (MongoDB) | backend (Prisma) |
|---|---|
| ProductType (name, slug) | Category (name, slug, description, imageUrl, parentId, displayOrder, isActive) |
| — | Brand (name, slug, logoUrl, description, isActive) |

## Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/categories | Public | List with pagination, search, sort |
| GET | /api/categories/tree | Public | Nested category hierarchy |
| GET | /api/categories/:id | Public | Single category with parent/children |
| POST | /api/categories | ADMIN, STAFF | Create category |
| PUT | /api/categories/:id | ADMIN, STAFF | Update category |
| DELETE | /api/categories/:id | ADMIN | Delete (fails if has children/products) |
| GET | /api/brands | Public | List with pagination, search, sort |
| GET | /api/brands/:id | Public | Single brand |
| POST | /api/brands | ADMIN, STAFF | Create brand |
| PUT | /api/brands/:id | ADMIN, STAFF | Update brand |
| DELETE | /api/brands/:id | ADMIN | Delete (fails if has products) |
