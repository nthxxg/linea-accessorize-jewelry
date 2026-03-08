
## Modules 22 & 23: Admin Staff + Admin System Settings

### Context
- Both `/admin/staff` and `/admin/settings` already exist in `AdminLayout.tsx` NAV_SECTIONS and PAGE_TITLES — no layout changes needed
- `App.tsx` needs 2 new imports + 2 new `<Route>` entries inside `<Route path="/admin">`
- Pattern: types → mock data → useMemo filter → state → JSX (shadcn Dialog, AlertDialog, Badge, Switch, Select, Tabs)
- Password strength indicator: simple client-side check (length, uppercase, number, special char → 4 levels)

---

### File 1: `src/pages/admin/AdminStaff.tsx` — NEW

**Types:**
```ts
interface StaffMember {
  id: string; fullName: string; email: string;
  role: 'admin' | 'staff'; department?: string;
  isActive: boolean; lastActiveAt?: string;
}
```

**Mock data:** 12 staff members (mix of Admin/Staff roles, various departments: Warehouse, Sales, Marketing, Customer Support, Finance)

**State:**
- `staff`, `search`, `roleFilter`, `page`
- `dialogOpen`, `editingStaff: StaffMember | null` (null = add mode)
- `deactivateTarget: StaffMember | null` (AlertDialog)
- `saving`
- Form: `fName`, `fEmail`, `fPassword`, `fRole`, `fDepartment`, `fIsActive`
- `passwordStrength: 0|1|2|3|4` (derived from fPassword length)

**Toolbar:**
```
"Staff Management" h1 + badge(count) | [Search] | [Role Select: All/Admin/Staff] | [Add Staff gold button]
```

**Table columns:**
1. Avatar (32px initials circle gold) + Full Name bold + Email muted
2. Role Badge: Admin → gold bg `bg-[hsl(var(--gold)/0.15)] text-[hsl(var(--gold))]` | Staff → blue
3. Department (muted "—" if none)
4. Last Active — relative time helper (`formatRelative(date)` → "2 days ago" etc.)
5. Status Badge: Active green | Inactive gray
6. Actions DropdownMenu: Edit | Deactivate (if active) / Reactivate (if inactive)

**Add/Edit Dialog (max-w-[480px]):**
- Full Name Input
- Email Input (disabled when editing)
- Password Input (type=password, only shown on add) + strength bar (4 segments, red→orange→yellow→green)
- Role Select: Admin | Staff
- Collapsible permissions note (shadcn `Collapsible`): shows bullet lists per role
- Department Input (optional)
- Status Switch
- Footer: Cancel (ghost) + Save (gold, Loader2 spinner)

**Deactivate AlertDialog:**
```
"Deactivating this account will prevent [name] from logging in. Continue?"
```
Reactivate is instant (no AlertDialog needed — just toggle).

**Password strength:** computed from `fPassword`:
- 0 = empty, 1 = length<8, 2 = meets length, 3 = length+upper+number, 4 = all checks pass
- Render as 4 short colored segments below the input

---

### File 2: `src/pages/admin/AdminSystemSettings.tsx` — NEW

**Layout:** `div` with `flex gap-6`. Left panel = vertical nav list (200px fixed), right = form content.

No shadcn `Tabs` — use a custom left-nav pill list (matches settings page convention) with `activeTab` state.

**Tabs / sections:** `'general' | 'payment' | 'shipping' | 'email' | 'seo' | 'policy'`

**Tab 1 — General:**
- Store Name Input, Store Description Textarea
- Logo upload (120×40 preview, dashed border drop zone), Favicon upload (32×32 preview)
- Store Email + Support Phone (2-col grid)
- Store Address Textarea
- Currency Select (VND/USD), Timezone Select (Asia/Ho_Chi_Minh, UTC, America/New_York, etc.)
- Save button (gold)

**Tab 2 — Payment:**
Three sections, each with:
- Switch to enable/disable
- Collapsible sub-settings revealed when enabled
- COD: Additional Fee ₫ Input
- VNPay: Merchant ID + Secret Key (password type)
- Stripe: Publishable Key + Secret Key (password type)
- Save button (gold)

**Tab 3 — Shipping:**
- Flat Rate Base Fee ₫ Input + Free Shipping Threshold ₫ Input
- Shipping Zones inline table: Zone Name | Rate ₫ | Est. Days | × remove
- "Add Zone" button appends a new editable row
- Save button

**Tab 4 — Email:**
Read-only trigger list:
```
| Event Name                 | Status | [Customize] |
| Order Confirmation         | Active |   button    |
| Shipping Notification      | Active |   button    |
| Delivery Confirmed         | Active |   button    |
| Password Reset             | Active |   button    |
| Welcome Email              | Active |   button    |
```
"Customize" opens a Dialog (max-w-[560px]) with:
- Subject Line Input
- Preview area (mocked HTML in a styled div with a border, showing placeholder template)

**Tab 5 — SEO:**
- Default Meta Title Input + Meta Description Textarea
- OG Image upload (1200×630 aspect hint, dashed drop zone)
- Google Analytics ID Input (placeholder "G-XXXXXXXXXX")
- Search Console verification code Input
- Save button

**Tab 6 — Policy:**
- Privacy Policy Textarea (12 rows), markdown hint text
- Terms of Service Textarea (12 rows)
- Save button

**Left nav items** rendered as pill buttons — active = gold bg, hover = muted. Icons: Settings2, CreditCard, Truck, Mail, Search, FileText (lucide).

---

### File 3: `src/App.tsx` — add 2 routes

```tsx
import AdminStaff from "./pages/admin/AdminStaff";
import AdminSystemSettings from "./pages/admin/AdminSystemSettings";

// Inside <Route path="/admin" ...>:
<Route path="staff" element={<AdminStaff />} />
<Route path="settings" element={<AdminSystemSettings />} />
```

---

### Notes
- Relative time helper (no date-fns needed): simple inline function mapping days diff to "X days ago" / "today" / "X hours ago"
- `AdminLayout.tsx` PAGE_TITLES already has `"/admin/staff": "Staff"` and `"/admin/settings": "System Settings"` — no layout changes needed
- For settings, `saving` state per section to show per-section spinner on each Save button
- Password strength bar: 4 `div` segments with conditional `bg-red-500 / orange / yellow / green-500`
- Collapsible permissions note uses shadcn `Collapsible` already imported in the project
