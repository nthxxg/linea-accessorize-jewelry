# Module D: Material Sync Between Tabs

## Current State Analysis

### How React Query Sync Already Works

Both `AdminProducts.tsx` and `VariantManager.tsx` call `useMaterials(true)`, sharing the **same React Query cache key**: `['materials', true]`.

When a material is created via `useCreateMaterial()`:
```tsx
// In useAdminQueries.ts:
export function useCreateMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => adminService.createMaterial(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['materials'] }),
  });
}
```

`invalidateQueries({ queryKey: ['materials'] })` → ALL components using `useMaterials()` refetch automatically. **This is equivalent to "Ajax" — React Query handles it.**

### Answer: Ajax vs Real-time Sync

- **Ajax in React?** — React Query IS the modern equivalent of Ajax. It manages HTTP requests (fetch/axios) with automatic caching, refetching, and cache invalidation. No need for raw `XMLHttpRequest` or `$.ajax()`.
- **Real-time sync?** — Already implemented via shared query keys. When one component creates a material, all components using the same query key get fresh data. No WebSocket needed for this use case.

### What the User Wants
"When admins/staff add a material in the Basic Information tab, the Variants & Prices tab should display the newly added materials."

**This already works.** Both tabs share the `['materials', true]` cache. Adding a material in either tab automatically shows it in the other tab after the mutation succeeds.

### What Doesn't Sync: Selection State
The material SELECTION (which materials are checked/toggled) is independent:
- Basic tab: `materials` state in `ProductDialog` — stored as product attribute
- Variants tab: `selectedMaterials` state in `VariantManager` — used for variant generation

These serve different purposes:
- Basic tab materials = product-level metadata ("this product is made of Yellow Gold")
- Variant tab materials = variant axis ("generate variants for Yellow Gold AND Rose Gold")

**No sync needed here** — they are intentionally separate.

## Plan

### No code changes needed for sync
React Query cache invalidation already handles material list synchronization between tabs.

### Verification
1. Open product form → Basic Info tab → click "+ Thêm chất liệu" → add "Platinum"
2. Switch to Variants tab → "Platinum" appears in the material buttons list
3. Switch back to Basic Info → "Platinum" appears in the ToggleGroup

This works because both tabs share `useMaterials(true)` → same cache key → auto-refetch on invalidation.
