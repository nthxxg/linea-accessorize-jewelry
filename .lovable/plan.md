
## Modules 20 & 21: Admin Reports + Admin Suppliers

### Context
- Pattern: types → mock data → state → useMemo filters → JSX, using shadcn components throughout
- `AdminLayout.tsx` already has `/admin/reports` and `/admin/suppliers` in NAV_SECTIONS and PAGE_TITLES
- `App.tsx` needs 2 new route entries inside `<Route path="/admin">`
- Recharts pattern from `AdminDashboard.tsx`: `AreaChart`, `ResponsiveContainer`, custom tooltip, gold color `#C9A96E`
- VND format: `new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)`
- Date picker: Popover + Calendar with `pointer-events-auto`

---

### Files to Create/Modify

**1. `src/pages/admin/AdminReports.tsx` — NEW (~500 lines)**

**Types:**
```ts
interface DailyRevenue { date: string; revenue: number; orders: number; customers: number; }
interface ProductPerf { name: string; category: string; sold: number; revenue: number; avgRating: number; returnRate: number; }
interface TopCustomer { name: string; email: string; orders: number; totalSpent: number; }
```

**Mock data generators:**
- `generateDailyData(days)` → array of `{date, revenue, orders, customers}` for past N days
- `PRODUCT_PERF`: 12 products with sold/revenue/rating/returnRate
- `TOP_CUSTOMERS`: 10 customers with spend data
- Category arrays for pie chart: rings/necklaces/earrings/bracelets/sets

**State:**
- `activeTab: 'revenue' | 'products' | 'orders' | 'customers'`
- `dateFrom: Date | undefined`, `dateTo: Date | undefined` (global filter)
- `comparePrev: boolean` (checkbox)

**Global filter bar (top):**
```
[Date From Popover] [Date To Popover] [Compare checkbox] [Export Report ghost button]
```

**Tab 1 — Revenue:**
- KPI row: Total Revenue (sum), Avg Order Value, Revenue Growth % (fake ±%)
- Full-width `AreaChart` — daily revenue, gold fill `#C9A96E` at 0.3 opacity, gold stroke
- `BarChart` — revenue by category (5 categories, gold shades: #C9A96E, #D4B483, #B8955A, #E8C98A, #A07B45)
- Table: top 5 revenue days (date, revenue, orders count)

**Tab 2 — Products:**
- KPIs: Total Products Sold, Units Sold, Average Rating (★ 4.6)
- Horizontal `BarChart` — top 10 best-selling products (layout="vertical", gold bars)
- `PieChart` — sales by category (gold palette: 5 slices)
- Table: product performance (name, sold, revenue, avg rating ★, return rate %)

**Tab 3 — Orders:**
- KPIs: Total Orders, Completion Rate %, Cancellation Rate %
- `LineChart` — orders per day (gold line)
- Stacked `BarChart` — orders by status per week (different colors per status)
- Table: daily orders breakdown (date, total, delivered, cancelled, pending)

**Tab 4 — Customers:**
- KPIs: New Customers, Returning Customers %, Churn Rate %
- `LineChart` — new customers per day (gold)
- `BarChart` — orders per customer segment ("1 order", "2–5 orders", "5+ orders")
- Table: top 10 customers by spend (rank, name, email, orders, total spent)

**Chart style constants:**
```ts
const GOLD = "#C9A96E";
const GOLD_FILL = "rgba(201,169,110,0.3)";
const GOLD_SHADES = ["#C9A96E","#D4B483","#B8955A","#E8C98A","#A07B45"];
const GRID_COLOR = "#F0F0F0";
```

**Recharts imports used:** `AreaChart`, `Area`, `BarChart`, `Bar`, `LineChart`, `Line`, `PieChart`, `Pie`, `Cell`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`, `Legend`, `ResponsiveContainer`

---

**2. `src/pages/admin/AdminSuppliers.tsx` — NEW (~450 lines)**

**Types:**
```ts
interface Supplier {
  id: string; companyName: string; contactPerson?: string;
  phone?: string; email?: string; address?: string; city?: string; country?: string;
  taxId?: string; notes?: string; isActive: boolean;
  totalPurchases: number; grnCount: number;
}
interface SupplierGRN { grnNumber: string; date: string; items: number; total: number; status: 'draft' | 'confirmed'; }
```

**Mock data:** 8 suppliers (mix of active/inactive, varied countries: Vietnam, Thailand, Italy, Japan, France)
Each supplier also has `recentGrns: SupplierGRN[]` (3-5 per supplier) for the detail dialog

**State:**
- `suppliers`, `search`, `page`
- `dialogMode: 'add' | 'edit' | null`
- `editingSupplier: Supplier | null`
- `viewingSupplier: Supplier | null` (opens detail dialog)
- `deleteTarget: Supplier | null`
- `saving`
- Form fields: `form` object matching Supplier fields + `formIsActive`

**Toolbar:**
```
"Suppliers" h1 + badge(total) | [Search input] | [Add Supplier gold button]
```

**Table columns:**
1. Company Name bold + Contact Person muted below
2. Phone (muted "—" if none)
3. Email
4. City/Country (stacked or "city, country")
5. Total Purchases — ₫ formatted
6. GRN Count — Badge outline
7. Status — Switch (Active/Inactive) — toggles inline
8. Actions — DropdownMenu: View | Edit | Delete

**Add/Edit Dialog (max-w-[560px]):**
- Company Name Input (required)
- Contact Person Name Input
- Phone + Email (2-col grid)
- Address Textarea
- City + Country (2-col grid)
- Tax ID Input (optional)
- Notes Textarea (optional)
- Status Switch
- Footer: Cancel (ghost) + Save (gold, Loader2 spinner)

**Supplier Detail Dialog (max-w-[600px]):**
- Header: company name (h2) + status Badge + city/country muted
- Tabs: "Info" | "Transaction History"
  - **Info tab:** 2-column grid — Contact Person, Phone, Email, Address, City, Country, Tax ID, Notes
  - **Transaction History tab:** Table columns: GRN #, Date, Items count, Total ₫, Status Badge
- Footer: "Edit Supplier" Button (gold outline)

**Delete AlertDialog:**
```
"This supplier has X linked GRNs. Deleting will not remove the GRNs."
```
X = `deleteTarget.grnCount`

**Pagination:** 10 per page, ChevronLeft/ChevronRight pattern

---

**3. `src/App.tsx` — add 2 routes**

```tsx
import AdminReports from "./pages/admin/AdminReports";
import AdminSuppliers from "./pages/admin/AdminSuppliers";

// Inside <Route path="/admin" ...>:
<Route path="reports" element={<AdminReports />} />
<Route path="suppliers" element={<AdminSuppliers />} />
```
