
## Modules 16 & 17: Email Template Manager + Audit Logs Viewer

### Codebase Context

**AdminSystemSettings.tsx (441 lines):**
- Email tab: lines 287–326 — renders a basic table with a simple `Dialog` for subject editing. Will be replaced by `<EmailTemplateManager />`.
- Existing state for email: `templates`, `customizeTemplate`, `editSubject`, and handlers (`openCustomize`, `saveCustomize`) at lines 131–144. These can be removed since `EmailTemplateManager` is self-contained.
- The `Dialog` at lines 399–438 ("Email Customize Dialog") also needs removal.
- Pattern: other tabs (payment, shipping) just render `<PaymentGatewayConfig />` and `<ShippingConfig />` — same approach for email.

**AdminLayout.tsx (319 lines):**
- SETTINGS section (lines 84–89): has "System Settings" and "Content". Need to add "Audit Logs" with `Shield` icon at `/admin/audit-logs`.
- PAGE_TITLES (lines 92–107): add `"/admin/audit-logs": "Audit Logs"`.

**App.tsx (162 lines):**
- Admin routes (lines 106–121): add `<Route path="audit-logs" element={<AdminAuditLogs />} />`.

---

### Files to Create / Modify

**1. `src/components/admin/EmailTemplateManager.tsx` — NEW**

Props: none (self-contained)

**Interfaces:**
```ts
interface EmailTemplate {
  id: string; name: string; slug: string;
  triggerEvent: 'order_confirmation' | 'shipping_notification' | 'delivery_confirmed' | 'password_reset' | 'welcome' | 'order_cancelled';
  subject: string; body: string; isActive: boolean; lastEditedAt?: string;
}
```

**Mock data** — 6 templates with realistic body content (multi-line, uses `{{customerName}}` etc.):
- Order Confirmation (green/CheckCircle), Shipping Notification (blue/Truck), Delivery Confirmed (purple/Package), Password Reset (amber/Lock), Welcome Email (gold/UserPlus), Order Cancelled (red/XCircle)

**State:** `templates`, `editingTemplate: EmailTemplate | null`, `sheetOpen`, `editSubject`, `editBody`, `deviceMode: 'desktop'|'mobile'`, `saving`, `discardAlertOpen`, `disableAlertTarget`

**Template Cards Grid** (`grid-cols-1 md:grid-cols-2 gap-4`):

Each Card (`rounded-2xl shadow-sm border`):
- Left: 48px colored circle + icon
- Center: name (bold), trigger description (muted), last edited (muted xs)
- Right: Status Badge (green "Active" / gray "Draft") + Switch (→ AlertDialog on disable) + "Edit" outline Button (Pencil icon)

**Edit Template Sheet** (`side="right"` , sheet className `w-[640px] max-w-full`):
- Header: template name + "Edit Template" subtitle
- Two-col body (`grid-cols-[55%_45%] gap-4`):
  - **Left — Editor:**
    - Subject Input + char counter `{count}/100`
    - Variable insertion: `<Select>` "Insert Variable" + "Insert" Button — on insert: appends `{{variable}}` to body textarea at cursor pos via `textareaRef.current.setRangeText(...)`
    - Email Body `<Textarea rows={12} className="font-mono text-xs">`
    - "Formatting help" `<Collapsible>`: variable syntax reference
  - **Right — Preview** (`sticky top-0`):
    - Label "Preview" + device toggle (Monitor / Smartphone icons, toggle sets `deviceMode`)
    - Mock email frame with gold top bar "LINEA JEWELRY", "From: Linea Jewelry <hello@linea.vn>", subject rendered bold, body with variables substituted by sample values — frame width: `deviceMode === 'mobile' ? 'max-w-[320px]' : 'max-w-[600px]'` with `mx-auto transition-all`
- Sheet Footer: "Discard Changes" ghost → AlertDialog "You have unsaved changes. Discard?" | "Save Template" gold → 1s spinner → `toast.success("Template saved successfully")` → updates template in state, closes sheet

**Variable substitution map** (`SAMPLE_VALUES`):
```ts
{ customerName: "Nguyễn Thị Mai", orderNumber: "#ORD-2026-001", orderTotal: "₫1,250,000", trackingNumber: "VN123456789", deliveryDate: "March 15, 2026", storeName: "Linea Jewelry", supportEmail: "care@linea.vn" }
```
Regex replace in preview: `body.replace(/\{\{(\w+)\}\}/g, (_, k) => SAMPLE_VALUES[k] ?? `{{k}}`)`

---

**2. `src/pages/admin/AdminAuditLogs.tsx` — NEW** (~380 lines)

**Interfaces:**
```ts
interface AuditLog { id; userId; userName; userRole: 'admin'|'staff'; userAvatarUrl?; action; entity; entityId; details; ipAddress; createdAt; }
```

**Mock data** — 20 entries spread across varied action types, entities, users

**State:** `searchQuery`, `actionFilter`, `entityFilter`, `dateFrom`, `dateTo`, `expandedId: string|null`, `refreshing`, `page`

**Page header:** `Shield` icon + "Audit Logs" h2 + muted subtitle

**Toolbar** (flex-wrap, gap-3):
- Search Input (Search icon)
- Action Type Select: All | CREATE | UPDATE | DELETE | LOGIN | EXPORT
- Entity Type Select: All | Product | Order | Customer | Voucher | Settings | Staff
- Date From/To Inputs (`type="date"`)
- "Refresh" ghost Button (RefreshCw, spin animation when `refreshing`) → 1s skeleton
- "Export Logs" ghost Button (Download) → mock CSV Blob download

**Stats row** (4 Cards, `grid-cols-2 md:grid-cols-4`):
- Total Actions (all), Today (filter by today's date), Unique Users (unique userNames), Alerts (DELETE actions count — red badge if > 0)

**Table** (`rounded-2xl shadow-sm border`):

Columns: Timestamp | User | Action | Entity | Description | IP Address | Expand

- **Timestamp**: `<span className="font-mono text-xs">{formatted date}</span>` + relative time muted below
- **User**: `Avatar` 28px (initials fallback, gold bg) + name bold + role Badge (Admin=gold, Staff=blue)
- **Action Badge** color map: CREATE=green, UPDATE=blue, DELETE=red, LOGIN=purple, EXPORT=amber
- **Entity**: entity type + `<span className="font-mono text-xs text-muted-foreground">{entityId?.slice(0,8)}...</span>`
- **Description**: 1-line truncate
- **IP**: `<span className="font-mono text-xs text-muted-foreground">`
- **Expand**: `<Button variant="ghost" size="icon">` ChevronDown (rotates 180° when expanded)

**Expandable row** (only one open at a time — `expandedId`):
- Rendered as a second `<tr>` with `colspan={7}`
- Light gray bg `bg-gray-50 dark:bg-gray-900/30` + gold left border `border-l-4 border-[hsl(var(--gold))]`
- JSON block: `<pre className="text-xs font-mono bg-background rounded p-3 overflow-auto max-h-[200px]">` with simple syntax coloring via regex (keys=blue, strings=green, numbers=gold) applied via `dangerouslySetInnerHTML` with escaped HTML
- "Copy JSON" Button (top-right, Clipboard icon) → `navigator.clipboard.writeText(...)` → `toast.success("JSON copied to clipboard")`

**Pagination**: 20/page, "Showing 1–20 of N entries"

**Refresh simulation**: `setRefreshing(true)` → 1s → `setRefreshing(false)` — table rows show `<Skeleton>` during refresh

**Filtering**: `useMemo` on mock data with all active filters

---

**3. `src/pages/admin/AdminSystemSettings.tsx` — EDIT**

- Add import: `import { EmailTemplateManager } from "@/components/admin/EmailTemplateManager";`
- Replace email tab block (lines 287–326) with: `<EmailTemplateManager />`
- Remove now-dead state: `templates`, `customizeTemplate`, `editSubject`, `openCustomize`, `saveCustomize` (lines 131–144)
- Remove dead `INITIAL_TEMPLATES` constant (lines 44–50)
- Remove dead `EmailTemplate` interface (lines 26–31) — or keep if harmless
- Remove the "Email Customize Dialog" (lines 399–438)

**4. `src/pages/admin/AdminLayout.tsx` — EDIT**

- Import `Shield` from lucide-react
- Add to SETTINGS nav section:
```ts
{ label: "Audit Logs", icon: Shield, href: "/admin/audit-logs" },
```
- Add to PAGE_TITLES: `"/admin/audit-logs": "Audit Logs"`

**5. `src/App.tsx` — EDIT**

```tsx
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
// inside admin Route:
<Route path="audit-logs" element={<AdminAuditLogs />} />
```

---

### Implementation Notes

- `Sheet` from `@/components/ui/sheet` for the Edit Template side panel — `side="right"` with explicit `className="w-[640px] max-w-full sm:max-w-[640px]"`
- Variable insertion uses `textareaRef.current.setRangeText(variable, start, end, 'end')` then `dispatchEvent(new Event('input'))` to trigger React's synthetic onChange
- `Collapsible` for formatting help — already installed (`@radix-ui/react-collapsible`)
- JSON syntax highlight: simple regex replace on the JSON string — wrap keys in `<span class="text-blue-500">`, strings in `<span class="text-green-600">`, numbers in `<span class="text-amber-600">`, then set via `dangerouslySetInnerHTML`
- `toast` from `sonner` throughout
- Relative time: same helper as ProductApprovalWorkflow (diffH < 24 → "X hours ago", else "X days ago")
- Action badge colors as `cn()` map: `{ CREATE: 'bg-green-100 text-green-700', UPDATE: 'bg-blue-100 text-blue-700', DELETE: 'bg-red-100 text-red-700', LOGIN: 'bg-purple-100 text-purple-700', EXPORT: 'bg-amber-100 text-amber-700' }`
- Mock 20 audit logs: include admins "Minh Tran" and "Linh Nguyen", staff "Hoa Le" and "Nam Pham", varied timestamps (last 7 days), IPs like `192.168.1.xxx`
- The `details` field is a JSON string: `JSON.stringify({...})` — when rendering, `JSON.parse(log.details)` then `JSON.stringify(parsed, null, 2)` for pretty print
