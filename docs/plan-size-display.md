# Module B: Size Display — Deep Analysis & Plan

## 1. System Overview

Sizes are **category-scoped**: each size belongs to exactly one category (Ring, Bracelet, Necklace). Earrings have no sizes. Data flows through: **Constants (fallback) → Database/API → React Query Cache → UI Components**.

---

## 2. Data Sources

### 2.1 Hardcoded Constants (`src/constants/sizes.ts`)

```
Category   │ Values                  │ Unit
───────────┼─────────────────────────┼─────
Ring       │ 49, 52, 54, 57          │ mm
Bracelet   │ 16.5, 17.8, 19, 20.3   │ cm
Necklace   │ 40, 45, 50, 60          │ cm
Earrings   │ (none)                  │ —
```

**Exports:**
- `SIZE_OPTIONS` — `Record<string, string[]>` keyed by `ring`, `bracelet`, `necklace`
- `getSizesForCategorySlug(slug)` — returns size array by matching slug keywords
- `getSizeCategoryKey(slug)` — returns `"ring"` | `"bracelet"` | `"necklace"` | `null`

**Earring detection:** Checks for `"earring"`, `"bong-tai"`, `"hoa-tai"` BEFORE `"ring"` to avoid substring false positive.

**Import locations:** Only `VariantManager.tsx` (for fallback). No other file imports this module.

### 2.2 Size Chart Data (`src/data/sizeChartData.ts`)

Customer-facing reference chart (static, not editable via admin):
- `ringSizes` — US/UK/EU conversions with diameter/circumference (4 rows)
- `braceletSizes` — US/UK/EU with internal diameter/circumference (4 rows)
- `necklaceSizes` — Named styles (Collar/Princess/Matinee/Long) with lengths (4 rows)

**Separate from size management** — this is purely informational for customers. Not connected to the Size database model.

### 2.3 Database Model (`backend/prisma/schema.prisma:134-147`)

```prisma
model Size {
  id           String   @id @default(cuid())
  categoryId   String
  category     Category @relation(fields: [categoryId], references: [id])
  value        String                    // "49", "16.5"
  unit         String   @default("mm")   // "mm" or "cm"
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@unique([categoryId, value])   // No duplicate values per category
  @@map("sizes")
}
```

**Key constraint:** `@@unique([categoryId, value])` — prevents adding "49" twice to Rings.

**Category relationship:** `Size.categoryId → Category.id` (many-to-one).

### 2.4 Seed Data (`backend/prisma/seed.ts`)

```
Categories:
  [0] Bông Tai   (slug: 'earrings')   → 0 sizes
  [1] Vòng Tay   (slug: 'bracelets')  → 4 sizes (cm)
  [2] Dây Chuyền (slug: 'necklaces')  → 4 sizes (cm)
  [3] Nhẫn       (slug: 'rings')      → 4 sizes (mm)
```

Seed data matches hardcoded constants exactly.

### 2.5 API Type (`src/types/api.types.ts`)

```ts
interface Size {
  id: string;
  categoryId: string;
  category?: Category;       // Included via Prisma `include: { category: true }`
  value: string;
  unit: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

**Difference from constants:** Constants have no `id`, `categoryId`, `unit`, `displayOrder`, `isActive`, timestamps. The fallback mapping must synthesize these.

---

## 3. Backend API

### 3.1 Routes (`backend/src/routes/sizeRoute.ts`)

| Endpoint | Auth | Handler |
|----------|------|---------|
| `GET /sizes` | Public | `list()` — filter by `categoryId`, `active` |
| `GET /sizes/:id` | Admin/Staff | `getById()` |
| `POST /sizes` | Admin only | `create()` |
| `PUT /sizes/:id` | Admin only | `update()` |
| `DELETE /sizes/:id` | Admin only | `remove()` |

### 3.2 Service (`backend/src/services/sizeService.ts`)

- **createSize:** Validates category exists, checks `@@unique([categoryId, value])` duplicate, creates with `include: { category: true }`
- **updateSize:** Rechecks uniqueness if `value` changes
- **deleteSize:** Blocks deletion if `ProductVariantAttribute.count({ name: 'Size', value })` > 0
- **listSizes:** Orders by `[categoryId ASC, displayOrder ASC]`, includes category relation

All error messages are in Vietnamese.

### 3.3 Validation (`backend/src/validations/sizeValidation.ts`)

- `categoryId`: required, non-empty string
- `value`: required, 1-50 chars, trimmed
- `unit`: optional, max 20 chars
- `displayOrder`: optional, non-negative integer
- `isActive`: optional, boolean

---

## 4. React Query Hooks (`src/hooks/useAdminQueries.ts:577-609`)

```
useSizes(categoryId?, active?)  → queryKey: ['sizes', categoryId, active]
useCreateSize()                 → invalidates: ['sizes']
useUpdateSize()                 → invalidates: ['sizes']
useDeleteSize()                 → invalidates: ['sizes']
```

**Cache invalidation:** All mutations invalidate `['sizes']` (prefix match), so ALL `useSizes()` instances refetch regardless of `categoryId`/`active` parameters. This means creating a size in one category refreshes all components.

---

## 5. All UI Locations Where Sizes Appear

### 5.1 Admin: Variants Tab — VariantManager (`VariantManager.tsx:337-404`)

**Data flow:**
```
AdminProducts.tsx (categoryId state from dropdown)
  → VariantManager props: { categoryId, categorySlug }
    → useSizes(categoryId, true)
      → If API empty → fallback to getSizesForCategorySlug(categorySlug)
    → Render size toggle buttons
    → "Select All" / "Clear All" controls
    → "+ Thêm" / "+ Thêm kích cỡ" quick-add button → SizeDialog
```

**Three rendering states:**
1. `sizes.length > 0` → Size buttons + "Thêm" button + Select All/Clear All
2. `categoryId && sizes.length === 0` → "Chưa có kích cỡ" message + "Thêm kích cỡ" button
3. No `categoryId` → Section hidden entirely

**SizeDialog invocation (line 637-646):**
```tsx
<SizeDialog
  open={sizeDialogOpen}
  size={null}
  defaultCategoryId={categoryId}  // Pre-fills category from product
  onClose={() => setSizeDialogOpen(false)}
  onSave={handleQuickAddSize}
  saving={createSizeMut.isPending}
/>
```

### 5.2 Admin: Attributes Page — AdminAttributes (`AdminAttributes.tsx`)

Full CRUD table for sizes:
- Filterable by category dropdown
- Shows: Value, Unit, Category name, Display order, Active toggle, Edit/Delete
- Edit opens SizeDialog with existing data
- Delete validates usage before proceeding

### 5.3 Customer: Product Info (`ProductInfo.tsx:46-47, 224-251`)

**Size loading:**
```tsx
const { data: apiSizes = [] } = useSizes(categoryId || undefined, true);
```

**For variant products:** Extracts unique sizes from `variant.attributes` where `name === "Size"`, orders them by API `displayOrder`.
**For non-variant products:** Uses `apiSizes.map(s => s.value)` directly.

**Rendering:** Size buttons with availability check per selected material. Unavailable sizes shown with `opacity-30 line-through`.

**No fallback to constants** — customer pages require the backend running.

### 5.4 Customer: Size Chart Dialog (`SizeChartDialog.tsx`)

Static reference tables using `sizeChartData.ts`. Three tabs: Nhẫn, Vòng Tay, Dây Chuyền. Completely separate from CRUD sizes — purely informational.

---

## 6. Discrepancies & Issues Found

### 6.1 Fallback Produces Synthetic Objects Without Real IDs

When API is empty, VariantManager creates fake Size objects with `id: v` (the value string itself, e.g. `id: "49"`):
```tsx
fallbackSizeValues.map((v, i) => ({
  id: v,              // ← Not a real cuid!
  categoryId: categoryId,
  value: v,
  unit: fallbackUnit,
  ...
}));
```

**Risk:** LOW — these objects are only used for button rendering and `sizes.map(s => s.value)`. No code uses the `id` field from these objects.

### 6.2 Unit Assumption in Fallback

```tsx
const fallbackUnit = getSizeCategoryKey(categorySlug) === "ring" ? "mm" : "cm";
```

**Correct for current categories** but assumes new categories would follow the same pattern. If admin adds a new category with different unit conventions, the fallback won't know.

**Risk:** LOW — once the backend is running, API data supersedes the fallback.

### 6.3 `constants/sizes.ts` Was Previously Dead Code

Before our changes, no file imported `constants/sizes.ts`. Now only `VariantManager.tsx` imports it for fallback. The file serves a single purpose: offline/API-down safety net.

### 6.4 Customer Pages Have No Size Fallback

`ProductInfo.tsx` calls `useSizes(categoryId, true)` with no fallback. If API returns empty:
- **Variant products:** Sizes extracted from variant attributes still work (they come from the product data, not the Size table)
- **Non-variant products:** `legacySizes` = `apiSizes.map(...)` = empty → no size buttons shown

**Impact:** MEDIUM for non-variant products. But non-variant products are the legacy path; new products use variants.

### 6.5 SizeDialog Default Unit

SizeDialog defaults to `unit: "mm"` (line 64). But bracelets/necklaces use "cm". When creating a size via the quick-add in VariantManager:
- `defaultCategoryId` is passed ✅
- Default unit is always "mm" regardless of category ⚠️

The admin must manually change the unit dropdown for non-ring categories. This is a minor UX friction.

### 6.6 No Size Display in Basic Info Tab

The "Thông Tin Cơ Bản" tab has no size-related UI. Sizes only appear in:
- Variants tab (VariantManager)
- AdminAttributes page

This is **correct by design** — sizes are per-variant, not per-product metadata.

---

## 7. What's Already Implemented (Current Session)

| Change | File | Status |
|--------|------|--------|
| Fallback to hardcoded sizes when API empty | `VariantManager.tsx:84-97` | ✅ Done |
| "Chưa có kích cỡ" fallback message + add button | `VariantManager.tsx:388-404` | ✅ Done |
| i18n key `noSizesForCategory` | `locales/vi/admin.json` | ✅ Done |
| Import `getSizesForCategorySlug`, `getSizeCategoryKey` | `VariantManager.tsx:44` | ✅ Done |
| Build passes | `npm run build` | ✅ Verified |

---

## 8. Remaining Improvements (Not Blocking, Future Enhancement)

### 8.1 SizeDialog: Smart Default Unit Based on Category
When `defaultCategoryId` is provided, SizeDialog could pre-set the unit dropdown to "cm" for bracelet/necklace categories. Requires passing the category slug or looking up the category from the list.

### 8.2 Size Chart Data Integration
The static `sizeChartData.ts` could eventually pull from the database Size table, but this is a larger feature (size chart includes US/UK/EU conversions, not just raw values).

---

## 9. React Query Cache Sync

Same pattern as materials:
- **VariantManager** uses `useSizes(categoryId, true)` → cache key `['sizes', categoryId, true]`
- **ProductInfo** uses `useSizes(categoryId, true)` → same cache key
- `useCreateSize()` invalidates `['sizes']` → ALL `useSizes` instances refetch

**Adding a size in VariantManager's SizeDialog** → both the variant tab and customer product page get the new size automatically. No manual refresh needed.

---

## 10. Verification Checklist

### Backend Not Running (Fallback Mode)
- [ ] Select Rings category → 4 ring sizes (49, 52, 54, 57) visible from fallback
- [ ] Select Bracelets category → 4 bracelet sizes (16.5, 17.8, 19, 20.3) visible
- [ ] Select Necklaces category → 4 necklace sizes (40, 45, 50, 60) visible
- [ ] Select Earrings category → "Chưa có kích cỡ" message shown (earrings have no sizes)
- [ ] Size buttons are clickable and selectable

### Backend Running With Seeded Data
- [ ] Same sizes load from API (identical to fallback values)
- [ ] Click "+ Thêm" or "+ Thêm kích cỡ" → SizeDialog opens
- [ ] SizeDialog category pre-filled with current product category (disabled)
- [ ] Create new size → appears in size button grid immediately (cache invalidation)
- [ ] Delete size from AdminAttributes → removed from variant tab

### Variant Generation
- [ ] Select materials + sizes → "Tạo tổ hợp (N)" shows correct count
- [ ] Generate variants → variants created with Size/Material attributes
- [ ] Customer product page → sizes display with availability per material

---

## 11. File Inventory

| File | Role | Lines of Interest |
|------|------|------------------|
| `src/constants/sizes.ts` | Hardcoded fallback data | 1-34 (entire file) |
| `src/data/sizeChartData.ts` | Customer reference chart (static) | 1-21 (entire file) |
| `src/types/api.types.ts` | Size interface | 73-83 |
| `src/services/adminService.ts` | API client methods | 776-798 |
| `src/hooks/useAdminQueries.ts` | React Query hooks | 577-609 |
| `src/components/admin/SizeDialog.tsx` | Create/edit form | 1-172 (entire file) |
| `src/components/admin/VariantManager.tsx` | Variant size selection + fallback | 84-97 (fallback), 337-404 (UI) |
| `src/pages/admin/AdminAttributes.tsx` | Size CRUD table | Full file |
| `src/components/product/ProductInfo.tsx` | Customer size buttons | 46-47, 55-77, 224-251 |
| `backend/prisma/schema.prisma` | Size model + Category relation | 101-147 |
| `backend/prisma/seed.ts` | Seed data | 90-140 |
| `backend/src/services/sizeService.ts` | Backend CRUD logic | 1-77 (entire file) |
| `backend/src/controllers/sizeController.ts` | HTTP handlers | Full file |
| `backend/src/routes/sizeRoute.ts` | Route definitions | Full file |
| `backend/src/validations/sizeValidation.ts` | Request validation | Full file |
