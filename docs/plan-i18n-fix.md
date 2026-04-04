# Module C: Vietnamese Translation Fixes

## Current State Analysis

### English text found in admin UI

| File | Line | English Text | Context |
|------|------|-------------|---------|
| `VariantManager.tsx` | 232 | `"Fill in SKU, price, and at least one attribute"` | Manual add validation toast |
| `AdminProducts.tsx` | 86 | `STATUS_OPTIONS = ["All", "Active", ...]` | Internal keys (display uses Vietnamese labels via `STATUS_OPTION_LABELS`) |

### Category Names
- **Seed data** (`backend/prisma/seed.ts`): Vietnamese — `Bông Tai, Vòng Tay, Dây Chuyền, Nhẫn`
- **Screenshot shows "Rings"** in the dropdown → the user's database was seeded with English names from an earlier seed version. This is a **data issue**, not a code issue.

### Status Filter
- `STATUS_OPTIONS` line 86 uses English keys internally, but line 967 renders Vietnamese via `STATUS_OPTION_LABELS[s]`. **Display is already Vietnamese.** No code fix needed.

## Plan

### Fix 1: Translate English toast in VariantManager
**File:** `VariantManager.tsx:232`

```tsx
// Before:
toast.error("Fill in SKU, price, and at least one attribute");

// After:
toast.error("Vui lòng nhập SKU, giá và ít nhất một thuộc tính");
```

### Fix 2: Category names in database
The category names come from the database. If the dropdown shows "Rings", the database has English names. Solutions:
- **Option A**: Re-run seed script: `cd backend && npx prisma db seed`
- **Option B**: Update categories via admin UI (AdminCategories page)
- **No code change needed** — the frontend correctly displays whatever the database returns.

### Verification
1. Manual test: Add variant manually without filling fields → Vietnamese error toast
2. Check category dropdown → Should show Vietnamese names after re-seed
