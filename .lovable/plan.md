
## Module 3 — Manage Addresses + Module 4 — Change Password

### Context
- `AccountLayout` + `AccountSidebar` are complete; sidebar already has `/account/addresses` and `/account/password` links
- `App.tsx` needs two new child routes added under `/account`
- `PasswordInput` component exists at `src/components/ui/password-input.tsx` with eye-toggle — reuse it for Change Password
- Gold CSS var `--gold: 36 47% 61%` available; `toast` from `@/hooks/use-toast`
- ShadcnUI: Dialog, Select, Checkbox, Alert, Skeleton, Badge, Separator all installed

---

### Files to Create / Modify

**1. `src/pages/account/ManageAddresses.tsx`** — new page

**Mock data:**
```ts
const MOCK_ADDRESSES: Address[] = [
  { id: "a1", recipientName: "Sophia Laurent", phone: "+84 901 234 567", street: "12 Nguyen Hue Blvd", ward: "Ben Nghe Ward", district: "District 1", city: "Ho Chi Minh City", isDefault: true },
  { id: "a2", recipientName: "Sophia Laurent", phone: "+84 901 234 567", street: "45 Hang Bai Street", ward: "Trang Tien Ward", district: "Hoan Kiem", city: "Hanoi", isDefault: false },
]
```

**Address Card layout:**
- 2-col grid (`grid-cols-1 md:grid-cols-2 gap-4`)
- Each Card: `rounded-2xl shadow-sm`
  - Header: bold name + phone, optional "Default" Badge (`bg-[hsl(var(--gold))] text-white text-xs`)
  - Body: full address lines
  - Footer (Separator above): "Set as Default" link (gold text) | "Edit" Button (outline, sm) | "Delete" Button (ghost, sm, red text)
- Delete inline confirmation: `useState<string | null>(confirmDeleteId)` — clicking Delete sets `confirmDeleteId = address.id`; button text becomes "Confirm?" in red; auto-resets after 3s via `setTimeout`; second click executes delete from state

**Add/Edit Dialog** (`Dialog` from ShadcnUI):
- `useState<Address | null>(editingAddress)` — null = adding new, non-null = editing
- Form fields with `react-hook-form` + zod:
  - recipientName: required string
  - phone: required string
  - street: required string
  - ward: required string  
  - district: required string
  - city: required (Select with 5 Vietnamese cities: Ho Chi Minh City, Hanoi, Da Nang, Can Tho, Hai Phong)
  - isDefault: Checkbox
- Save = update state array, close dialog, show success toast

**Empty state:** centered MapPin icon (gold circle bg) + text + "Add Your First Address" button

**Page header:** `"My Addresses"` serif h1 + `"Add New Address"` Button top-right (gold bg)

---

**2. `src/pages/account/ChangePassword.tsx`** — new page

**Layout:** centered card `max-w-[420px]`, page header "Change Password"

**Form with react-hook-form + zod:**
```ts
z.object({
  currentPassword: z.string().min(1, "Required"),
  newPassword: z.string().min(8, "Min 8 characters"),
  confirmPassword: z.string(),
}).refine(d => d.newPassword !== d.currentPassword, { message: "New password must differ", path: ["newPassword"] })
 .refine(d => d.newPassword === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] })
```

**All 3 fields** use the existing `PasswordInput` component (has eye-toggle built-in), wrapped in `FormField` with `FormMessage`.

**Password strength bar** (below New Password field, derived during render — no state):
```ts
function getStrength(password: string): { level: 0|1|2|3; label: string; color: string; width: string }
// 0: empty, 1: weak (red 33%), 2: medium (yellow 66%), 3: strong (green 100%)
// Logic: count char types (lowercase, uppercase, digit, symbol) + length >= 8
```
Rendered as: `<div className="h-1 rounded-full transition-all" style={{ width, background: color }}>`

**Error Alert:** `useState<string|null>(serverError)` — shown above form with `<Alert variant="destructive">` when set

**Submit:** 1.5s delay → success toast + `form.reset()` + clear serverError. Mock always succeeds.

**Spinner:** `Loader2 animate-spin` inside gold submit button when `saving === true`

---

**3. `src/App.tsx`** — add two child routes:
```tsx
<Route path="addresses" element={<ManageAddresses />} />
<Route path="password" element={<ChangePassword />} />
```

Note: sidebar uses `/account/password` so the route path must be `password` not `change-password`.

---

### Key Patterns (consistent with existing pages)
- Page padding: `px-10 py-10`
- Card style: `rounded-2xl shadow-sm`
- Gold button: `style={{ background: "hsl(var(--gold))", color: "white" }}`
- Toast: `toast()` from `@/hooks/use-toast`
- PasswordInput already handles eye-toggle — just pass `className="rounded-xl h-11"` and forward ref via FormControl
