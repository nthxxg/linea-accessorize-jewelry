# Image Upload Pipeline

How images flow through the Linea Jewelry codebase — from the admin's browser, through the Express API, into Cloudinary, and back to the storefront.

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│  BROWSER (Admin Panel)                                              │
│                                                                     │
│  <input type="file"> ──► URL.createObjectURL() ──► local preview   │
│                                                                     │
│  buildAndSave() separates:                                          │
│    • existing images (url starts with "http") → JSON string         │
│    • new File objects                          → FormData blobs     │
│                                                                     │
│  adminService.createProduct / updateProduct                         │
│    └─► buildProductFormData() ──► FormData { scalar fields,         │
│                                              existingImages (JSON), │
│                                              images[] (files) }     │
│                                                                     │
│  apiClient request interceptor                                      │
│    └─► detects FormData → deletes Content-Type header               │
│        (browser auto-sets multipart/form-data; boundary=…)          │
└────────────────────────────┬────────────────────────────────────────┘
                             │  POST/PUT  multipart/form-data
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  EXPRESS API                                                        │
│                                                                     │
│  productRoute.ts                                                    │
│    POST /api/products        ──► uploadProductImagesMulter.array()  │
│    PUT  /api/products/:id    ──► uploadProductImagesMulter.array()  │
│    POST /api/products/images/upload ──► uploadProductMulter.single()│
│    DELETE /api/products/images       ──► deleteCloudinaryImage()    │
│                                                                     │
│  Multer (memory storage)                                            │
│    • MIME whitelist: jpeg, png, webp                                │
│    • Product images: 10 MB / file, max 8 files                     │
│    • Avatars (general upload): 5 MB / file, 1 file                 │
│                                                                     │
│  productController.ts                                               │
│    1. Validate body (Zod)                                           │
│    2. Parse existingImages JSON                                     │
│    3. Upload new buffers → Cloudinary (Promise.allSettled)          │
│    4. Rollback on partial failure                                   │
│    5. Merge existing + new, assign isPrimary & displayOrder         │
│    6. Call productService → Prisma                                  │
│    7. On DB failure → cleanup Cloudinary uploads                    │
└────────────────────────────┬────────────────────────────────────────┘
                             │  upload_stream (buffer, no disk I/O)
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  CLOUDINARY                                                         │
│                                                                     │
│  Folders:                                                           │
│    linea-accessorize-jewelry/products   (product images)            │
│    linea-accessorize-jewelry/avatars    (user avatars, 200×200)     │
│                                                                     │
│  Returns: { secure_url, public_id, ... }                            │
└────────────────────────────┬────────────────────────────────────────┘
                             │  secure_url stored in DB
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  POSTGRESQL (Prisma)                                                │
│                                                                     │
│  ProductImage { id, productId, url, publicId, altText,              │
│                 isPrimary, displayOrder, createdAt }                 │
│    └── cascade delete with Product                                  │
│                                                                     │
│  User { avatarUrl, avatarId }                                       │
└────────────────────────────┬────────────────────────────────────────┘
                             │  API returns image URLs
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STOREFRONT (React)                                                 │
│                                                                     │
│  ProductImageGallery.tsx                                            │
│    • sorts by displayOrder                                          │
│    • desktop: thumbnail strip + main image                          │
│    • mobile: swipeable carousel with dot indicators                 │
│    • fallback: /placeholder.svg                                     │
│                                                                     │
│  ImageZoom.tsx                                                      │
│    • fullscreen overlay with all images scrollable                  │
│    • Escape key / backdrop click to close                           │
│                                                                     │
│  <img src={image.url} /> — Cloudinary secure_url used directly      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Frontend — Admin Image Selection & Preview

**File:** `src/pages/admin/AdminProducts.tsx`

### Hidden file inputs

The `ProductDialog` component uses two hidden `<input type="file">` elements controlled via refs:

- **`mainImageRef`** (line 172) — for the primary/main product image (single file)
- **`galleryRef`** (line 222) — for additional gallery images (multiple files)

Buttons in the UI trigger `.click()` on these refs to open the native file picker.

### Handlers

**`handleMainImage()`** (line 230):
```
1. Read the first file from the input
2. Create a local blob URL via URL.createObjectURL(file)
3. Store the File in `mainFile` state
4. Store the blob URL in `mainPreview` for display
5. Clear `mainPublicId` (this is a new file, not yet in Cloudinary)
```

**`handleGallery()`** (line 239):
```
1. Convert FileList to array
2. For each file, create a GalleryItem: { preview: blob URL, publicId: null, file }
3. Append to galleryItems state, capped at 8 total
4. Reset the input value so the same file can be re-selected
```

### State model

| State | Type | Purpose |
|-------|------|---------|
| `mainFile` | `File \| null` | New file to upload for primary image |
| `mainPreview` | `string \| null` | Blob URL (new) or Cloudinary URL (existing) for display |
| `mainPublicId` | `string \| null` | Cloudinary public_id if image already exists |
| `galleryItems` | `GalleryItem[]` | Array of `{ preview, publicId, file }` |

**`GalleryItem` interface** (line 178):
```ts
interface GalleryItem {
  preview: string;       // blob URL or Cloudinary URL
  publicId: string | null; // non-null if already in Cloudinary
  file: File | null;      // non-null if newly selected
}
```

### Gallery limit

The gallery is capped at **8 images** client-side via `.slice(0, 8)` in `handleGallery()` (line 246). This matches the backend's Multer `files: 8` limit.

### `buildAndSave()` — separating existing from new (line 254)

When the user clicks Save:

1. **Existing images** — if `mainPreview` starts with `"http"`, it's already in Cloudinary. Similarly, gallery items without a `file` property (where `preview` starts with `"http"`) are existing. These are collected into an `existingImages: ProductImageInput[]` array with their `url`, `publicId`, `isPrimary`, and `displayOrder`.

2. **New files** — `mainFile` and any gallery item with a non-null `file` are collected into a `newFiles: File[]` array.

3. The `existingImages` array is passed in `payload.images`, while `newFiles` is passed separately to the mutation.

---

## 3. Frontend — FormData Construction & API Call

### `buildProductFormData()` helper

**File:** `src/services/adminService.ts` (line 205)

```ts
function buildProductFormData(
  payload: CreateProductPayload | UpdateProductPayload,
  imageFiles?: File[],
): FormData
```

1. **Scalar fields** — iterates `Object.entries(payload)` (excluding `images`), appending each as `fd.append(key, String(value))`. Skips `undefined`/`null` values.

2. **Existing images** — if `payload.images` has entries, serializes them as a JSON string under the key `"existingImages"`:
   ```ts
   fd.append('existingImages', JSON.stringify(images));
   ```

3. **New files** — each `File` is appended with the key `"images"` (matching the Multer field name):
   ```ts
   fd.append('images', file);
   ```

### Content-Type interceptor

**File:** `src/services/apiClient.ts` (line 33)

The Axios request interceptor detects `FormData` and removes the `Content-Type` header:
```ts
if (config.data instanceof FormData) {
  delete config.headers['Content-Type'];
}
```
This lets the browser set the correct `multipart/form-data; boundary=…` header automatically.

### React Query mutations

**File:** `src/hooks/useAdminQueries.ts`

**`useCreateProduct()`** (line 75):
- Calls `adminService.createProduct(payload, imageFiles)`
- On success: invalidates `['admin', 'products']` and `['products']` query caches

**`useUpdateProduct()`** (line 87):
- Calls `adminService.updateProduct(id, payload, imageFiles)`
- On success: invalidates `['admin', 'products']`, `['admin', 'product']`, `['products']`, and `['product']` caches

---

## 4. Backend — Route & Middleware Layer

### Routes

**File:** `backend/src/routes/productRoute.ts`

| Method | Path | Auth | Multer | Controller |
|--------|------|------|--------|------------|
| `POST` | `/` | ADMIN, STAFF | `uploadProductImagesMulter.array('images', 8)` | `create` |
| `PUT` | `/:id` | ADMIN, STAFF | `uploadProductImagesMulter.array('images', 8)` | `update` |
| `POST` | `/images/upload` | ADMIN, STAFF | `uploadProductMulter.single('file')` | `uploadProductImage` |
| `DELETE` | `/images` | ADMIN, STAFF | none | `deleteProductImage` |

All protected routes require `verifyToken` + `authorize('ADMIN', 'STAFF')`.

### Multer configurations

**File:** `backend/src/middlewares/upload.ts`

| Export | Storage | Size Limit | File Limit | Use Case |
|--------|---------|------------|------------|----------|
| `upload` | memory | 5 MB | 1 (single) | General uploads (avatars) |
| `uploadProductMulter` | memory | 10 MB | 1 (single) | Standalone product image upload |
| `uploadProductImagesMulter` | memory | 10 MB | 8 (array) | Product create/update batch upload |

All three share the same MIME type whitelist:
```ts
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
```

Files that don't match are silently rejected by the filter callback.

---

## 5. Backend — Cloudinary Upload

**File:** `backend/src/middlewares/upload.ts`

### `uploadProductImage(buffer, options?)` (line 46)

Uploads a memory buffer to Cloudinary using `upload_stream()`:

```ts
cloudinary.uploader.upload_stream({
  folder: "linea-accessorize-jewelry/products",
  resource_type: "image",
  type: "upload",
  ...options,  // optional overrides
}, callback);
```

- No disk I/O — the buffer from Multer's memory storage is piped directly via `uploadStream.end(buffer)`
- Returns the full Cloudinary `UploadApiResponse` (includes `secure_url`, `public_id`, dimensions, etc.)

### `uploadAvatar(buffer)` (line 31)

Same pattern, with avatar-specific settings:

```ts
cloudinary.uploader.upload_stream({
  folder: "linea-accessorize-jewelry/avatars",
  resource_type: "image",
  type: "upload",
  transformation: [{ width: 200, height: 200, crop: "fill" }],
}, callback);
```

The `transformation` crops/resizes to a 200×200 square on upload.

### `deleteCloudinaryImage(publicId)` (line 64)

Calls `cloudinary.uploader.destroy(publicId)` to remove an image from Cloudinary.

### Cloudinary configuration

**File:** `backend/src/app.ts` (line 29)

```ts
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
```

---

## 6. Backend — Controller Logic (Create & Update)

**File:** `backend/src/controllers/productController.ts`

### Create flow (`create`, line 16)

```
1. Validate req.body with Zod (createProductMultipartSchema)
2. Extract `existingImages` JSON string from body, parse it
3. Gather new files from req.files (Multer array)
4. Upload all new files to Cloudinary in parallel:
     Promise.allSettled(files.map(f => uploadProductImageToCloudinary(f.buffer)))
5. If ANY upload fails:
     → Clean up all SUCCESSFUL uploads (delete from Cloudinary)
     → Throw 500 error
6. Merge images:
     → existing images first (preserve order)
     → new uploads appended after, with:
         isPrimary = true only for index 0 if no existing images
         displayOrder = existingImages.length + i
7. Call productService.createProduct({ ...productData, images })
8. If DB call fails:
     → Clean up all newly uploaded Cloudinary images
     → Re-throw error
9. Return 201 with the created product
```

### Update flow (`update`, line 91)

Same pattern as create, with one difference in step 6:
- New uploads always get `isPrimary: false` (existing primary is preserved)
- `displayOrder` continues from the end of the kept images

### Standalone upload (`uploadProductImage`, line 222)

```
1. Verify req.file exists
2. Upload single buffer to Cloudinary
3. Return { url: secure_url, publicId: public_id }
```

### Delete (`deleteProductImage`, line 238)

```
1. Read publicId from req.body
2. Call deleteCloudinaryImage(publicId)
3. Return success message
```

Note: this only deletes from Cloudinary — the caller is responsible for removing the DB record.

---

## 7. Backend — Service & Database Layer

### `createProduct()`

**File:** `backend/src/services/productService.ts` (line 15)

Uses Prisma's nested `create` to insert the product and its images in one operation:

```ts
prisma.product.create({
  data: {
    ...productData,
    images: images?.length ? { create: images } : undefined,
  },
  include: { images: true, category: true },
});
```

Validates slug uniqueness, category existence, and SKU uniqueness via `Promise.all()` before creation.

### `updateProduct()`

**File:** `backend/src/services/productService.ts` (line 64)

When `images` are provided, runs a Prisma **transaction**:

```
1. Fetch old images (just publicId) for cleanup reference
2. Delete ALL existing ProductImage rows for this product
3. Create new ProductImage rows from the merged images array
4. Update the Product record
5. Compute orphaned images: old publicIds NOT in the new set
6. Delete orphaned images from Cloudinary (fire-and-forget with .catch)
```

This "delete all + re-create" strategy ensures `displayOrder` and `isPrimary` are always consistent.

### Database model

**File:** `backend/prisma/schema.prisma` (line 266)

```prisma
model ProductImage {
  id           String   @id @default(cuid())
  productId    String
  product      Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  url          String
  publicId     String?
  altText      String?
  isPrimary    Boolean  @default(false)
  displayOrder Int      @default(0)
  createdAt    DateTime @default(now())

  @@map("product_images")
}
```

Key points:
- `onDelete: Cascade` — deleting a Product automatically deletes all its ProductImage rows
- `publicId` is nullable — seeded images don't have Cloudinary public IDs
- `displayOrder` controls the sort order on the frontend

---

## 8. Frontend — Image Display

### `ProductImageGallery`

**File:** `src/components/product/ProductImageGallery.tsx`

- Receives `images: ProductImage[]` and `productName: string`
- **Sorts images** by `displayOrder` ascending (line 18)
- Falls back to `["/placeholder.svg"]` if the array is empty (line 22)

**Desktop layout** (line 64): thumbnail strip (20px wide column) on the left + main image on the right. Clicking the main image opens the zoom modal.

**Mobile layout** (line 103): single image with touch swipe (50px minimum distance). Dot indicators show current position.

### `ImageZoom`

**File:** `src/components/product/ImageZoom.tsx`

- Fullscreen overlay (`z-50`, `bg-black/90`, `backdrop-blur-sm`)
- All images rendered in a vertically scrollable container
- Auto-scrolls to the clicked image via `scrollIntoView()` (line 36)
- Closes on: Escape key, backdrop click, or close button

### How URLs are used

Image URLs from the API (`secure_url` from Cloudinary, or static paths for seeded data) are used directly in `<img src={url} />`. No additional URL transformation is applied on the frontend.

---

## 9. User Avatar Upload Flow

### Route

**File:** `backend/src/routes/userRoute.ts` (line 27)

```
POST /api/users/me/uploadAvatar
  → verifyToken
  → upload.single("file")     (5 MB limit, general multer config)
  → userController.uploadAvatar
```

### Controller

**File:** `backend/src/controllers/userController.ts` (line 30)

```
1. Verify req.file exists (400 if missing)
2. Upload buffer via uploadAvatarToCloudinary()
   → Cloudinary folder: linea-accessorize-jewelry/avatars
   → Transformation: 200×200 center crop
3. Update user record: { avatarUrl: secure_url, avatarId: public_id }
4. Return updated user
```

### Database fields

**File:** `backend/prisma/schema.prisma` (line 147-148)

```prisma
model User {
  avatarUrl  String?
  avatarId   String?   // Cloudinary public_id for deletion
  ...
}
```

---

## 10. Seeded Product Images

**File:** `backend/prisma/seed.ts` (line 130)

Each seeded product gets **one primary image** with a static local path:

```ts
images: {
  create: {
    url: `/images/${p.slug}.jpg`,    // e.g., "/images/pantheon.jpg"
    altText: `${p.name} - Linea Accessorize`,
    isPrimary: true,
    displayOrder: 0,
  },
},
```

These files live in `public/images/` and are served by Vite's static file server (or the production web server). They are **not** stored in Cloudinary — their `publicId` is null.

Seeded products: Pantheon, Eclipse, Halo, Oblique, Lintel, Shadowline.

---

## 11. Error Handling & Cleanup Summary

| Layer | Mechanism | What happens |
|-------|-----------|-------------|
| **Multer** | MIME filter + size limit | Invalid files rejected before controller runs (silently filtered out) |
| **Controller** | `Promise.allSettled()` | If any upload fails, all successful uploads are cleaned up from Cloudinary |
| **Controller** | DB failure catch block | Newly uploaded Cloudinary images are deleted if the Prisma call throws |
| **Service** | Prisma `$transaction` | Update is atomic — if any step fails, all DB changes are rolled back |
| **Service** | Orphan cleanup | After successful update, old Cloudinary images not retained are deleted (with `.catch(() => {})` to avoid throwing) |
| **Frontend** | Toast notification | Errors surface via `toast.error()`, UI remains in editable state for retry |

---

## Critical Source Files

| File | Role |
|------|------|
| `src/pages/admin/AdminProducts.tsx` | Admin UI — file inputs, preview, `buildAndSave()` |
| `src/services/adminService.ts` | `buildProductFormData()`, API calls |
| `src/services/apiClient.ts` | Axios instance, Content-Type interceptor |
| `src/hooks/useAdminQueries.ts` | React Query mutations & cache invalidation |
| `src/components/product/ProductImageGallery.tsx` | Storefront image display (desktop + mobile) |
| `src/components/product/ImageZoom.tsx` | Fullscreen zoom modal |
| `src/types/api.types.ts` | `ProductImage`, `Product` type definitions |
| `backend/src/routes/productRoute.ts` | Express routes with auth + Multer middleware |
| `backend/src/routes/userRoute.ts` | Avatar upload route |
| `backend/src/middlewares/upload.ts` | Multer configs, Cloudinary upload/delete functions |
| `backend/src/controllers/productController.ts` | Upload orchestration, error recovery |
| `backend/src/controllers/userController.ts` | Avatar upload controller |
| `backend/src/services/productService.ts` | Prisma DB operations, transactional image replacement |
| `backend/prisma/schema.prisma` | `ProductImage` model, `User.avatarUrl`/`avatarId` |
| `backend/prisma/seed.ts` | Static seed image URLs (`/images/{slug}.jpg`) |
| `backend/src/app.ts` | Cloudinary env var configuration |
