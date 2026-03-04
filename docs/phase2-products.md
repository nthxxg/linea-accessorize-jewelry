# Phase 2: Products

## Files Created (4)
- `backend/src/validations/productValidation.ts`
- `backend/src/services/productService.ts`
- `backend/src/controllers/productController.ts`
- `backend/src/routes/productRoute.ts`

## Field Mapping
| backend_new (MongoDB) | backend (Prisma) |
|---|---|
| image (string array) | ProductImage table (create/deleteMany in transactions) |
| type (ObjectId) | categoryId (string) |
| countInStock | stockQuantity |
| discount (percentage) | discountPrice (absolute amount) |
| rating (stored) | Computed from Review table (averageRating) |
| likeProduct/unlikeProduct | Moved to Phase 4 (WishlistItem) |
| viewedProducts tracking | Dropped (no Prisma model) |

## Dropped Features
- View tracking / unique views — no Prisma model
- Like/unlike — replaced by WishlistItem (Phase 4)
- Auto discount cron — deferred

## Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/products | Public | Filter: category, brand, price, search, sort |
| GET | /api/products/slug/:slug | Public | Product detail + avg rating |
| GET | /api/products/related/:slug | Public | Related products by category |
| GET | /api/products/admin | ADMIN, STAFF | All statuses |
| GET | /api/products/:id | ADMIN, STAFF | By ID |
| POST | /api/products | ADMIN, STAFF | Create with images |
| PUT | /api/products/:id | ADMIN, STAFF | Update (images replaced in transaction) |
| DELETE | /api/products/:id | ADMIN | Soft delete (status → DELETED) |
