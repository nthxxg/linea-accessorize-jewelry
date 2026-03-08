
## Modules 18 & 19: Admin Inventory + Admin Vouchers

### Context
- Pattern established: types → mock data → state → useMemo filters → JSX. Using shadcn Dialog, AlertDialog, Select, Tabs, Badge, Switch, DropdownMenu, Popover/Calendar for dates.
- `AdminLayout.tsx` already has `/admin/inventory` and `/admin/vouchers` in nav — just need page files + 2 route entries in `App.tsx`.
- Need to import `AdminInventory` and `AdminVouchers` in `App.tsx` and add routes inside the `/admin` block.

---

### File 1: `src/pages/admin/AdminInventory.tsx` — NEW

**Types:**
```ts
interface StockItem { id: string; name: string; sku: string; category: string; stock: number; minThreshold: number; lastUpdated: string; imageUrl: string; }
interface GRNItem { productId: string; variantLabel: string; qty: number; unitCost: number; }
interface GRN { id: string; grnNumber: string; supplierId: string; supplierName: string; date: string; referenceNumber?: string; items: GRNItem[]; totalCost: number; notes?: string; status: 'draft' | 'confirmed'; createdBy: string; }
```

**Mock data:**
- 15 stock items across categories (Rings, Necklaces, Earrings, Bracelets) with varied stock levels (0, 3, 7, 20+)
- 4 suppliers (mock)
- 8 GRN records (mix of draft/confirmed)

**State:**
- `activeTab: 'stock' | 'grn' | 'history'`
- Stock tab: `search`, `categoryFilter`, `statusFilter`, `adjustingId` (which row is showing inline +/- input), `adjustQty`
- GRN tab: `grnSupplier`, `grnDate`, `grnReference`, `grnNotes`, `grnItems` (dynamic rows), `submittingGrn`
- History tab: `viewingGrn: GRN | null` (opens detail dialog), `historySearch`

**Tab 1 — Stock Overview:**
- KPI row: 4 cards (Total SKUs, Low Stock count yellow, Out of Stock count red, Total Inventory Value)
- Filters: Search input + Category Select + Status Select
- Table: Name/SKU | Category | Stock (colored) | Min Threshold | Status Badge | Last Updated | Adjust button
- Inline adjust: clicking "Adjust" on a row shows a small inline input with +/- buttons and a confirm check

Stock status logic:
```ts
stock === 0 → "Out of Stock" red badge
stock < minThreshold → "Low Stock" yellow badge  
stock >= minThreshold → "In Stock" green badge
```

**Tab 2 — Create GRN:**
- Top: Supplier Select + Date DatePicker (Popover+Calendar, `pointer-events-auto`) + Reference # Input
- Items table with dynamic rows: each row has Product Select + Variant Input + Qty Input + Unit Cost Input + Subtotal (auto-calc display) + × remove button
- "Add Item" button
- Notes Textarea
- Total Cost (bold, auto-summed)
- "Create GRN" button gold with Loader2 spinner

**Tab 3 — GRN History:**
- Search input
- Table: GRN # | Date | Supplier | Items | Total Cost | Created By | Status Badge | View button
- View button opens Dialog showing: GRN details header + items table + notes + total

---

### File 2: `src/pages/admin/AdminVouchers.tsx` — NEW

**Types:**
```ts
interface Voucher { id: string; code: string; type: 'percentage' | 'fixed' | 'free_shipping'; value: number; maxCap?: number; minOrderValue: number; validFrom: string; validTo: string; usageLimit: number; usedCount: number; perUserLimit: number; categoryIds?: string[]; isActive: boolean; description?: string; }
```

**Mock data:** 12 vouchers (mix of types, some expired, some active, varied usage)

**State:**
- `vouchers`, `search`, `typeFilter`, `statusFilter`, `page`
- `dialogOpen`, `editingVoucher: Voucher | null`, `deleteTarget: Voucher | null`
- `saving`
- Form fields matching Voucher type + `discountType` for conditional rendering

**Status derivation** (computed, not stored):
```ts
const getVoucherStatus = (v: Voucher) => {
  if (new Date(v.validTo) < new Date()) return 'expired';
  return v.isActive ? 'active' : 'inactive';
}
```

**Toolbar:** "Vouchers" h1 + badge + Search + Type Select (All/Percentage/Fixed/Free Shipping) + Status Select (All/Active/Inactive/Expired) + "Add Voucher" gold button

**Table columns:**
1. Code — `font-mono font-bold`
2. Type Badge: `percentage` → purple "Percentage", `fixed` → blue "Fixed Amount", `free_shipping` → cyan "Free Shipping"
3. Discount Value — "20%" or "₫50,000" or "Free"
4. Min Order Value — ₫
5. Valid From – Valid To
6. Usage — "45 / 100" (∞ if limit=0)
7. Status Badge — green/gray/red
8. Actions DropdownMenu: Edit | Delete | Copy Code (navigator.clipboard.writeText)

**Add/Edit Dialog (max-w-[560px]):**
- Voucher Code Input + "Generate" button (random 8-char uppercase alphanumeric)
- Discount Type: `RadioGroup` with 3 options
  - Percentage: shows Discount % Input + optional Max Cap Input
  - Fixed: shows Discount Amount Input  
  - Free Shipping: no extra fields
- Min Order Value Input (₫)
- Valid From DatePicker + Valid To DatePicker (side by side)
- Usage Limit Input (0 = unlimited hint text)
- Per User Limit Input
- Applicable Categories multi-select: checkboxes in a scrollable dropdown (Combobox pattern using Popover + Command-like list)
- Status Switch
- Description Textarea

Delete AlertDialog: "This voucher will be permanently deleted and can no longer be applied at checkout."

---

### File 3: `src/App.tsx` — add 2 routes

```tsx
import AdminInventory from "./pages/admin/AdminInventory";
import AdminVouchers from "./pages/admin/AdminVouchers";

// Inside <Route path="/admin" ...>:
<Route path="inventory" element={<AdminInventory />} />
<Route path="vouchers" element={<AdminVouchers />} />
```

---

### Implementation notes
- For multi-select categories in Vouchers: use a Popover containing a scrollable list of checkboxes — matches existing patterns without needing a new component
- Currency format: `new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)`
- GRN date picker: wrap Calendar with `pointer-events-auto` as per system instructions
- Generate voucher code: `Math.random().toString(36).substring(2, 10).toUpperCase()`
- Inline stock adjust: small row with `-` / `+` buttons and input, confirm with `Check` icon, cancel with `X`
- Tab UI: use shadcn `Tabs` component for the 3-tab Inventory layout
