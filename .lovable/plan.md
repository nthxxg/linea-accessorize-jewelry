
## Modules 12 & 13: Product Approval Workflow + Customer Marketing Tools

### Codebase Context
- `AdminProducts.tsx` (722 lines): currently a single `export default function AdminProducts()` with no `Tabs` wrapper. Must wrap existing content in a `TabsContent` for "All Products", then add a second `TabsContent` for "Pending Approval".
- `AdminLayout.tsx` NAV_SECTIONS and PAGE_TITLES: needs "Marketing" entry added under COMMERCE section + route `/admin/marketing`.
- `App.tsx`: needs `import AdminMarketing` + `<Route path="marketing" element={<AdminMarketing />} />` inside the admin `<Route>`.
- Style conventions: `rounded-none` on most inputs/buttons, `hsl(var(--gold))` for gold, `font-serif font-light` for dialog titles, `shadow-sm border border-border rounded-2xl` for table containers.
- `formatVND`: already in AdminProducts, will replicate in new files.
- Imports pattern: direct lucide imports, shadcn components, `useToast` from `@/hooks/use-toast`, `toast` from `sonner`.

---

### Files to Create / Modify

**1. `src/pages/admin/AdminProducts.tsx` — EDIT**

Wrap existing return JSX in a `Tabs` component:
```tsx
<Tabs defaultValue="all" className="space-y-4">
  <div className="flex items-center justify-between">
    <TabsList className="rounded-none h-9">
      <TabsTrigger value="all" className="rounded-none text-sm">All Products</TabsTrigger>
      <TabsTrigger value="pending" className="rounded-none text-sm gap-2">
        Pending Approval
        {pendingProducts.length > 0 && (
          <span className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
            style={{ background: "hsl(var(--gold))" }}>
            {pendingProducts.length}
          </span>
        )}
      </TabsTrigger>
    </TabsList>
  </div>
  <TabsContent value="all">
    {/* existing toolbar + table JSX unchanged */}
  </TabsContent>
  <TabsContent value="pending">
    <ProductApprovalWorkflow
      initialProducts={MOCK_PENDING_PRODUCTS}
    />
  </TabsContent>
</Tabs>
```

Move `MOCK_PENDING_PRODUCTS` array to the file (5 items). Import `ProductApprovalWorkflow` from `@/components/admin/ProductApprovalWorkflow`.

**2. `src/components/admin/ProductApprovalWorkflow.tsx` — NEW**

Self-contained component. Props: `initialProducts: PendingProduct[]`.

State: `products`, `reviewTarget: PendingProduct | null`, `reviewOpen`, `rejectMode`, `rejectReason`, `loading`, `activeImageIdx`, `approveAlertOpen`.

**Pending table** (`rounded-2xl shadow-sm border border-border`):
- Columns: 48×48 img | Name+SKU | Category Badge (outline) | Price | Submitted By (Avatar 24px + name) | Submitted Date (relative) | "Review" Button (outline, gold border+text, h-8 text-xs)
- Relative time helper: `formatRelativeTime(isoString)` — computes hours/days ago using `Date.now()`
- Empty state: `CheckCircle` (green 48px) + "All products have been reviewed" centered

**Review Dialog** (`max-w-[720px]`):
- `ScrollArea` wrapping body content (max-h-[75vh])
- Two-col top section (50/50):
  - Left: main image (`rounded-xl aspect-square object-cover`) + 4 thumbnail row (click → swap `activeImageIdx`)
  - Right: Name h3, Brand+Category badges, price large gold + strikethrough original if discountPrice, SKU/Material/Weight grid (key-value), Stock, Status badge amber "Pending Approval"
- Full-width below separator: Description, Variants table (if any), Submitted by row
- Footer:
  - Default state: "Reject" (destructive outline, left) + "Approve" (green bg white text + CheckCircle, right)
  - Reject mode: Textarea for reason (min 10 chars) + "Cancel" (ghost) + "Confirm Rejection" (destructive) — both with 1s spinner

**Approve flow**: opens `AlertDialog` ("Approve this product? It will be visible to customers.") → confirms → 1s loading → `toast.success("Product approved and published")` → removes from list, closes dialog.

**Reject flow**: rejectMode replaces footer → fills reason (min 10 chars validates) → "Confirm Rejection" → 1s loading → `toast.success("Product rejected")` → removes from list, closes dialog, resets rejectMode.

**Mock data** (5 products using `/earrings-collection.png`, `/rings-collection.png`, `/arcus-bracelet.png`, `/span-bracelet.png`, `/placeholder.svg` as image arrays):
```ts
const MOCK_PENDING: PendingProduct[] = [5 items with realistic jewelry names, SKUs, prices, variants]
```

**3. `src/pages/admin/AdminMarketing.tsx` — NEW** (large file, ~600 lines)

Three tabs: Campaigns | Create Campaign | Segments.

**Tab 1 — Campaigns**:
- Toolbar: Search input + Status filter Select (All/Draft/Scheduled/Active/Completed/Paused)
- Table with `useMemo` filtered list:
  - Campaign Name + type badge (Email=blue, Push=purple, SMS=green — all small pill below name)
  - Status badge color map: draft=gray, scheduled=blue, active=green, completed=purple, paused=amber
  - Target Segment text
  - Sent/Delivered: `{stats.sent.toLocaleString()} / {stats.delivered.toLocaleString()}`
  - Open Rate: `{pct}%` — green if >20%, amber if 10–20%, red if <10%
  - Click Rate: `{pct}%`
  - Date (scheduled or sent)
  - Actions: `DropdownMenu` with View Stats | Duplicate | Pause/Resume | Delete
- Pagination 10/page
- Empty state: Megaphone icon + "No campaigns yet"
- 6 mock campaigns

**Tab 2 — Create Campaign (4-step wizard)**:

Step indicator: horizontal row of 4 circles connected by `<div className="flex-1 h-0.5 bg-border">` lines. Completed = gold filled + CheckIcon white. Current = gold ring with `animate-pulse`. Future = gray ring.

State: `wizardStep: 1|2|3|4`, `campaignName`, `campaignType: 'email'|'push'|'sms'`, `description`, `segmentId`, `content: {subject, body, previewText}`, `sendNow: boolean`, `scheduledAt`.

Step 1: Name Input + Type RadioGroup (3 cards with icons) + Description Textarea.

Step 2: Segment RadioGroup — 5 fixed segment cards + "Custom Filter" card that expands filter inputs (minOrders, minSpent, registeredAfter). "Preview Count" button shows amber badge "~245 customers match". Back + Next.

Step 3: Conditional rendering based on `campaignType`:
- Email: Subject Input, Preview Text Input, Body Textarea (10 rows), variable insertion Select (`{{customerName}}` etc.) + button to "Insert" — appends to body textarea via ref.
- Push: Title (50 char counter) + Body (200 char counter) + Image URL Input.
- SMS: Message Textarea (160 char counter).
- Right 40%: Preview panel — mock device frame. For email: simple white card with "From: LINEA JEWELRY" header + subject + body preview. For push: phone notification card (white bg, app icon, title, body). For SMS: chat bubble (right-aligned gray bubble).

Step 4: Send Now vs Schedule RadioGroup. If schedule: date Input + time Select (hourly slots). Review summary Card. "Send Campaign"/"Schedule Campaign" gold button → AlertDialog confirm → `toast.success(...)` → resets wizard to step 1, switches tab to "campaigns".

**Tab 3 — Segments**:
- "Create Segment" gold button top-right opens Dialog with filter inputs
- 3-col responsive grid of segment Cards (name, description, count badge, campaign count, View Customers ghost + Edit outline buttons)
- 5 mock segments

**Mock data** (6 campaigns, 5 segments):
```ts
const MOCK_CAMPAIGNS: Campaign[] = [...]  // statuses spread across all types
const MOCK_SEGMENTS: CustomerSegment[] = [...]
```

**4. `src/pages/admin/AdminLayout.tsx` — EDIT**

Add to NAV_SECTIONS under COMMERCE:
```ts
{ label: "Marketing", icon: Megaphone, href: "/admin/marketing" },
```

Add to PAGE_TITLES:
```ts
"/admin/marketing": "Marketing",
```

Import `Megaphone` from lucide-react.

**5. `src/App.tsx` — EDIT**

Add:
```tsx
import AdminMarketing from "./pages/admin/AdminMarketing";
// inside admin Route:
<Route path="marketing" element={<AdminMarketing />} />
```

---

### Implementation Notes
- `ProductApprovalWorkflow` is a standalone component in `src/components/admin/` — imported into `AdminProducts.tsx`
- `AdminMarketing.tsx` is a full page component in `src/pages/admin/`
- Use `toast` from `sonner` (consistent with project convention used in reports/orders)
- Relative time: `const diffH = Math.floor((Date.now() - new Date(date).getTime()) / 3600000); return diffH < 24 ? diffH + ' hours ago' : Math.floor(diffH/24) + ' days ago'`
- Avatar initials fallback: `<div className="w-6 h-6 rounded-full bg-[hsl(var(--gold)/0.15)] text-[hsl(var(--gold))] flex items-center justify-center text-[10px] font-medium">{name[0]}</div>`
- Marketing wizard preview panel uses a fixed `div` with `sticky top-0` inside step 3's grid layout
- All mock data declared at module level (outside components) for performance
