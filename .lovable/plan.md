
## Modules 16 & 17: Admin Brands + Admin Customers

### Context
- Existing admin pages follow a consistent pattern: types at top, mock data array, `useMemo` for filtering, `useState` for dialog/delete/pagination, shadcn components throughout
- `AdminLayout.tsx` already has `/admin/brands` and `/admin/customers` in both `NAV_SECTIONS` and `PAGE_TITLES` — just need the page files + route registration
- `App.tsx` currently has routes for `products`, `orders`, `categories` — need to add `brands` and `customers`
- Patterns to match: `DropdownMenu` for actions, `AlertDialog` for delete, `Dialog` with form for add/edit, `Badge` for status, `useRef` for file inputs, pagination with `ChevronLeft/ChevronRight`

---

### Files to Create/Modify

**1. `src/pages/admin/AdminBrands.tsx` — NEW**

Types:
```ts
interface Brand {
  id: string; name: string; country?: string; websiteUrl?: string;
  logoUrl?: string; description?: string;
  productCount: number; isActive: boolean;
}
```

Mock data: 10 brands (Linea, Pandora, Swarovski, Tiffany & Co, Cartier, Bvlgari, Van Cleef, Chopard, Harry Winston, Mikimoto) with countries, product counts, active flags.

State:
- `brands`, `search`, `page` (pagination 10/page)
- `dialogOpen`, `editingBrand: Brand | null`, `deleteTarget: Brand | null`
- `saving` (spinner on submit)
- Form fields: `name`, `country`, `websiteUrl`, `description`, `logoPreview`, `isActive`

Table layout:
```
Toolbar: "Brands" h1 + badge(total count) | [Search input] | [Add Brand button gold]

Table columns:
1. Logo: 40x40 rounded — if logoUrl show img, else gold initials circle (first letter of name)
2. Brand Name: bold
3. Country: muted text (or "—")
4. Products: Badge outline with count
5. Status: Badge green "Active" / gray "Inactive"
6. Actions: DropdownMenu → Edit | Delete
```

Add/Edit Dialog (max-w-[480px]):
- Brand Name Input (required)
- Country of Origin Input (optional)
- Website URL Input (optional)
- Description Textarea (optional)
- Logo upload: dashed 80x80 drop zone, `<input type="file" accept="image/*" ref>`, preview with × remove
- Status Switch (Active/Inactive)
- Footer: Cancel (ghost) + Save (gold, spinner)

Delete AlertDialog: "This will remove the brand from all associated products. Continue?"

Logo placeholder for table rows without logo:
```tsx
<div className="w-10 h-10 rounded-full bg-[hsl(var(--gold)/0.15)] flex items-center justify-center">
  <span className="text-[hsl(var(--gold))] font-semibold text-sm">{brand.name[0]}</span>
</div>
```

---

**2. `src/pages/admin/AdminCustomers.tsx` — NEW**

Types:
```ts
interface CustomerAddress { fullAddress: string; isDefault: boolean; }
interface CustomerOrder { orderNumber: string; date: string; total: number; status: string; }
interface CustomerReview { productName: string; rating: number; comment: string; date: string; }
interface Customer {
  id: string; fullName: string; email: string; phone?: string;
  avatarUrl?: string; status: 'active' | 'locked';
  registeredAt: string; lastLoginAt?: string;
  totalOrders: number; totalSpent: number;
  addresses: CustomerAddress[];
  recentOrders: CustomerOrder[];
  reviews: CustomerReview[];
}
```

Mock data: 12 customers with varied data (some locked, mix of order counts/spend).

State:
- `customers`, `search`, `statusFilter`, `page`
- `detailCustomer: Customer | null` (opens dialog)
- `lockTarget: Customer | null` (AlertDialog for lock action)
- `activeTab` inside detail dialog: `'overview' | 'orders' | 'reviews'`

Toolbar:
```
"Customers" h1 + badge(total) | [Search input] | [Status Select: All/Active/Locked] | [Export button ghost]
```

Table columns:
```
1. Avatar(32px initials or img) + Full Name bold + Email muted stacked
2. Phone (muted "—" if none)
3. Registration Date (formatted)
4. Total Orders (number)
5. Total Spent (₫ formatted)
6. Status Badge: green "Active" / red "Locked"
7. Actions: "View" Button (outline, sm) + lock/unlock IconButton
```

Avatar initials:
```tsx
<div className="w-8 h-8 rounded-full bg-[hsl(var(--gold)/0.15)] flex items-center justify-center text-xs font-semibold text-[hsl(var(--gold))]">
  {customer.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
</div>
```

Customer Detail Dialog (max-w-[600px]):
- Header: 64px avatar circle + name + email + registered date + status Badge
- Tabs: Overview | Orders | Reviews
  - **Overview tab**: phone, addresses list (with "Default" badge), member since, last login
  - **Orders tab**: compact table — Order #, Date, Total, Status badge — last 5
  - **Reviews tab**: list cards — product name, ★★★★☆ stars, comment snippet, date
- Footer:
  - Active → "Lock Account" Button (destructive outline) → AlertDialog "This will prevent the customer from logging in."
  - Locked → "Unlock Account" Button (outline green)

Lock/Unlock: updates local `customers` state (`status` toggle).

---

**3. `src/App.tsx` — add 2 routes**

```tsx
import AdminBrands from "./pages/admin/AdminBrands";
import AdminCustomers from "./pages/admin/AdminCustomers";

// Inside <Route path="/admin" element={<AdminLayout />}>:
<Route path="brands" element={<AdminBrands />} />
<Route path="customers" element={<AdminCustomers />} />
```

---

### Notes
- Format ₫ amounts: `new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)` — consistent with existing admin pages
- Stars display in review tab: map rating 1-5 → filled/empty `★` characters with gold color
- Lock icon: `Lock` from lucide; Unlock: `LockOpen`; both as `size=16` icon buttons with tooltip
- Pagination: same chevron pattern as `AdminOrders.tsx` and `AdminCategories.tsx`
- No routing changes needed in `AdminLayout.tsx` — hrefs already configured
