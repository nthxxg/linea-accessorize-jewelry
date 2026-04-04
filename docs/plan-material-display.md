# Module A: Material Display & Color Picker — Deep Analysis & Plan

## 1. System Overview

Materials flow through 4 layers: **Constants → Database/API → React Query Cache → UI Components**.

### 1.1 Hardcoded Constants (`src/constants/materials.ts`)

```
Value         │ Label (VI)   │ Color
──────────────┼──────────────┼─────────
Yellow Gold   │ Vàng         │ #D4AF37
White Gold    │ Vàng trắng   │ #C0C0C0
Rose Gold     │ Vàng hồng    │ #B76E79
Silver        │ Bạc          │ #C0C0C0
```

**Exports used in codebase:**
- `MATERIAL_OPTIONS` — array of `{ value, label, color }` (**note: field is `color`, not `colorHex`**)
- `parseMaterials(str)` — splits comma-separated string → `string[]`
- `formatMaterials(arr)` — joins `string[]` → comma-separated string
- `getMaterialLabel(value)` — lookup Vietnamese label by English value
- `getMaterialColor(value)` — lookup hex color by English value

**Imported by:**
| File | What it imports |
|------|----------------|
| `AdminProducts.tsx` | `parseMaterials`, `formatMaterials`, `MATERIAL_OPTIONS` |
| `ProductInfo.tsx` | `parseMaterials` |
| `ProductDescription.tsx` | `parseMaterials` |
| `ProductApprovalWorkflow.tsx` | `parseMaterials` |

### 1.2 API Type (`src/types/api.types.ts:62-71`)

```ts
interface Material {
  id: string;
  value: string;           // "Yellow Gold"
  label: string;           // "Vàng"
  colorHex: string | null; // "#D4AF37"  ← DIFFERENT field name from constants ("color")
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### 1.3 Database Model (`backend/prisma/schema.prisma:121-132`)

```prisma
model Material {
  id           String   @id @default(cuid())
  value        String   @unique
  label        String
  colorHex     String?
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}
```

Seed data matches hardcoded constants exactly (4 materials, same values/labels/colors).

### 1.4 Backend API

| Endpoint | Auth | Service Method |
|----------|------|---------------|
| `GET /materials` | Public | `listMaterials()` — returns all, filterable by `active` param |
| `GET /materials/:id` | Admin/Staff | `getMaterialById()` |
| `POST /materials` | Admin only | `createMaterial()` — unique value check |
| `PUT /materials/:id` | Admin only | `updateMaterial()` — unique value recheck |
| `DELETE /materials/:id` | Admin only | `deleteMaterial()` — blocks if used by variants |

### 1.5 React Query Hooks (`src/hooks/useAdminQueries.ts:543-574`)

```
useMaterials(active?)      → queryKey: ['materials', active]
useCreateMaterial()        → invalidates: ['materials']
useUpdateMaterial()        → invalidates: ['materials']
useDeleteMaterial()        → invalidates: ['materials']
```

**Cache invalidation = automatic sync.** All components using `useMaterials()` refetch when any mutation succeeds. This is the "Ajax" equivalent — no WebSocket needed.

---

## 2. All UI Locations Where Materials Appear

### 2.1 Admin: Basic Info Tab (`AdminProducts.tsx:469-502`)
- **Component:** `<ToggleGroup>` with `<ToggleGroupItem>` per material
- **Data source:** `materialOptions` (API with hardcoded fallback) ✅ IMPLEMENTED
- **Display:** Color dot + Vietnamese label ✅ IMPLEMENTED
- **"+ Thêm chất liệu" button** opens `MaterialDialog` ✅ IMPLEMENTED
- **Selection state:** `materials` state → saved as `product.material` (comma-separated string)

### 2.2 Admin: Variants Tab (`VariantManager.tsx:299-335`)
- **Component:** Custom buttons with toggle selection
- **Data source:** `apiMaterials` (API with hardcoded fallback) ✅ IMPLEMENTED
- **Display:** Color dot + Vietnamese label ✅ ALREADY CORRECT
- **"+ Thêm chất liệu" button** opens `MaterialDialog` ✅ IMPLEMENTED
- **Selection state:** `selectedMaterials` → used for variant generation axes

### 2.3 Admin: Attributes Page (`AdminAttributes.tsx`)
- **Component:** Full CRUD table with color circles, edit/delete actions
- **Data source:** Direct `useMaterials()` (no fallback needed — this is the CRUD management page)
- **Display:** 28px color circles, EN value, VI label, display order, active toggle

### 2.4 Customer: Product Info (`ProductInfo.tsx:46-53, 210-220`)
- **Data source:** `useMaterials(true)` → builds `materialLabelMap` + `materialColorMap` via `useMemo`
- **Display:** Material buttons with 12px color circles + Vietnamese labels
- **Material source:** Variant attributes (variant products) or `product.material` field (non-variant)

### 2.5 Customer: Product Description (`ProductDescription.tsx:37-39, 99`)
- **Data source:** `useMaterials(true)` → builds `materialLabelMap` via `useMemo`
- **Display:** Text-only "Chất liệu: Vàng / Vàng trắng" in details section
- **Material source:** Always from `product.material` field (parsed with `parseMaterials`)

---

## 3. Discrepancies & Issues Found

### 3.1 Field Name Inconsistency: `color` vs `colorHex`
- **Constants:** `MATERIAL_OPTIONS[].color` = `"#D4AF37"`
- **API/Type:** `Material.colorHex` = `"#D4AF37" | null`
- **Impact:** Fallback mapping requires manual field rename: `colorHex: m.color`
- **Risk:** If someone adds a new property to constants without renaming, bugs occur silently
- **Status:** Handled correctly in current fallback code (both AdminProducts and VariantManager)

### 3.2 Fallback Objects Have Empty Timestamps
When API returns empty, fallback materials have `id: m.value`, `createdAt: ""`, `updatedAt: ""`.
- **Risk:** If any code checks `id` format (cuid) or parses timestamps, it will fail
- **Impact:** LOW — no code currently does this for display purposes

### 3.3 Customer-Facing Components Have No Fallback
`ProductInfo.tsx` and `ProductDescription.tsx` use `useMaterials(true)` directly without fallback to constants. If API is down, label/color lookups return raw English values and `undefined` colors.
- **Impact:** MEDIUM — customer sees "Yellow Gold" instead of "Vàng", no color dot
- **Status:** NOT FIXED — but acceptable since customer pages need the backend running anyway

### 3.4 Duplicate Label/Color Lookup Logic
Same `useMemo` + `Map` pattern repeated in:
- `ProductInfo.tsx:50-53`
- `ProductDescription.tsx:38-39`
- (Constants file has `getMaterialLabel`/`getMaterialColor` but they use hardcoded data, not API)
- **Impact:** LOW — code duplication, not a bug

### 3.5 Material Data Serialization Duality
- **Non-variant products:** Materials stored as `product.material = "Yellow Gold,Rose Gold"` (comma-separated string)
- **Variant products:** Materials stored as `ProductVariantAttribute { name: "Material", value: "Yellow Gold" }` per variant
- **Impact:** Two code paths everywhere materials are consumed. Legacy but functional.

---

## 4. What's Already Implemented (Current Session)

| Change | File | Status |
|--------|------|--------|
| Native `<input type="color">` picker | `MaterialDialog.tsx` | ✅ Done |
| Color dot + Vietnamese label in ToggleGroup | `AdminProducts.tsx:483-491` | ✅ Done |
| Fallback to `MATERIAL_OPTIONS` when API empty | `AdminProducts.tsx:164-175` | ✅ Done |
| Fallback to `MATERIAL_OPTIONS` when API empty | `VariantManager.tsx:71-82` | ✅ Done |
| Build passes | `npm run build` | ✅ Verified |

---

## 5. What Remains & Needs No Code Change

### 5.1 Tab Sync (React Query Already Handles This)
Both `AdminProducts.tsx` and `VariantManager.tsx` use `useMaterials(true)` → same cache key `['materials', true]`.

**Flow when admin adds a material via the quick-add dialog:**
1. `useCreateMaterial().mutateAsync(data)` → `POST /materials`
2. `onSuccess` → `queryClient.invalidateQueries({ queryKey: ['materials'] })`
3. ALL components with `useMaterials()` refetch → new material appears in both tabs

**No additional sync mechanism needed.** React Query's cache invalidation IS the real-time sync.

### 5.2 Selection Sync Between Tabs (Intentionally Separate)
- Basic tab: `materials` state = which materials this PRODUCT is made of (product attribute)
- Variants tab: `selectedMaterials` state = which materials to generate VARIANTS for (variant axis)

These are different concepts. A product can be "Yellow Gold" but have variants for "Yellow Gold, Rose Gold, Silver". Syncing selections would be incorrect.

---

## 6. Verification Checklist

### Backend Not Running (Fallback Mode)
- [ ] Open product form → Basic Info tab → 4 materials visible (Yellow Gold, White Gold, Rose Gold, Silver) with color dots and Vietnamese labels
- [ ] Click material toggles → selection works
- [ ] Switch to Variants tab → same 4 materials visible with color dots
- [ ] Click material buttons → variant material selection works

### Backend Running With Seeded Data
- [ ] Open product form → Basic Info tab → 4 materials from API with color dots
- [ ] Variants tab → 4 materials from API with color dots
- [ ] Click "+ Thêm chất liệu" → MaterialDialog opens
- [ ] Click color swatch → native OS color picker opens
- [ ] Type hex code → color swatch updates live
- [ ] Save new material → appears in both tabs immediately (React Query sync)

### Material CRUD (AdminAttributes Page)
- [ ] Navigate to `/dashboard/attributes` → Materials tab shows 4 materials
- [ ] Create new material with color → shows in table with color circle
- [ ] Edit material → changes reflected across product forms
- [ ] Delete unused material → removed from all lists
- [ ] Delete used material → error: "Không thể xóa — chất liệu đang được sử dụng"

---

## 7. File Inventory

| File | Role | Lines of Interest |
|------|------|------------------|
| `src/constants/materials.ts` | Hardcoded fallback data | 1-31 (entire file) |
| `src/types/api.types.ts` | Material interface | 62-71 |
| `src/services/adminService.ts` | API client methods | 754-774 |
| `src/hooks/useAdminQueries.ts` | React Query hooks | 543-574 |
| `src/components/admin/MaterialDialog.tsx` | Create/edit form with color picker | 1-163 |
| `src/components/admin/VariantManager.tsx` | Variant material selection | 67-82 (fallback), 299-335 (buttons) |
| `src/pages/admin/AdminProducts.tsx` | Product form material toggles | 163-175 (fallback), 469-502 (UI) |
| `src/pages/admin/AdminAttributes.tsx` | Material CRUD table | Full file |
| `src/components/product/ProductInfo.tsx` | Customer material buttons | 46-53, 210-220 |
| `src/components/product/ProductDescription.tsx` | Customer material text | 37-39, 99 |
| `backend/prisma/schema.prisma` | Database model | 121-132 |
| `backend/prisma/seed.ts` | Seed data | 99-108 |
| `backend/src/services/materialService.ts` | Backend CRUD logic | Full file |
| `backend/src/controllers/materialController.ts` | HTTP handlers | Full file |
| `backend/src/routes/materialRoute.ts` | Route definitions | Full file |
| `backend/src/validations/materialValidation.ts` | Request validation | Full file |
