
## Context Summary

**AdminOrders.tsx (655 lines):**
- Has `AdminOrder` interface with: `id, orderNumber, customerName, customerEmail, phone, date, status, paymentMethod, items (OrderItem[]), shippingAddress, subtotal, shippingFee, discount, total, statusHistory`
- `OrderItem` has: `name, variant, qty, price, imageUrl`
- Toolbar at line 496–546 has an "Export CSV" button (ghost) at the far right — **this is where the Print button goes**, right next to it
- Table row "Action" column at line 602–611 only has a "View" button — the **PrintDocuments** component can also be wired into the `OrderDetailSheet`

**AdminReports.tsx (532 lines):**
- Has an existing `Download` icon import and no export button
- The Tabs are at line 16 — component uses `Tabs` with `activeTab` state
- The toolbar area will need an "Export Report" button to trigger `ReportExportDialog`

**Key technical notes:**
- `--gold: 36 47% 61%` CSS var available
- No `@media print` styles in `index.css` — must be added
- `AdminOrder.items[].name` but prompt needs `productName` — will map
- `AdminOrder` doesn't have `customer.email/phone` as nested — it has `customerEmail` and `phone` flat — will adapt the `PrintableOrder` mapping
- Toast: `useToast` from `@/hooks/use-toast` (sonner is also available but admin pages use shadcn toast per AdminOrders)
- Actually, AdminOrders doesn't use toast at all. AdminReports uses no toast either. Will use `sonner`'s `toast` per project convention.

---

## Files to Create / Modify

### 1. `src/components/product/PrintDocuments.tsx` — **NEW** (wrong path, should be admin)
Actually: `src/components/admin/PrintDocuments.tsx` — NEW

**Interfaces (local):**
```ts
interface PrintableOrder { id, orderNumber, orderedAt, customer: {fullName, email, phone, address}, items: [{productName, variant?, quantity, unitPrice, subtotal}], subtotal, shippingFee, discount, total, paymentMethod, paymentStatus }
interface PrintDocumentsProps { order: PrintableOrder }
```

**State:** `open: boolean`, `docType: 'invoice' | 'delivery' | 'label' | null`

**Trigger:** `DropdownMenu` with outline Button "Print" + Printer icon + ChevronDown:
- FileText + "Invoice"
- Package + "Delivery Slip"
- Tag + "Shipping Label"
- Each `DropdownMenuItem` sets `docType` and `open(true)`

**Dialog:** max-width depends on docType (`max-w-[640px]` for invoice/delivery, `max-w-[400px]` for label)

**Three document templates** (rendered inside the dialog ScrollArea):

**Invoice template** (white, A4-like proportions):
```
LINEA JEWELRY (gold serif) | 123 Đồng Khởi, Q1, HCMC | +84 28 1234 5678 | hello@lineajewelry.com
                                                                    INVOICE (right-aligned, uppercase)
Invoice #: INV-{orderNumber} | Date: {orderedAt} | Due: {orderedAt + 30 days}
Bill To: {customer.fullName}, {customer.address}, {customer.phone}, {customer.email}
[Table: # | Description | Qty | Unit Price | Amount]
[Subtotal row] [Shipping row] [Discount row] [Total row — bold, gold text]
Payment: {paymentMethod} — {paymentStatus}
"Thank you for your purchase!" + return policy
```

**Delivery Slip template:**
```
LINEA JEWELRY header (same)
DELIVERY SLIP (centered title)
Order # + Date
Ship To: fullName, address, phone
[Checklist table: # | Product | Variant | Qty | □]
Special instructions area
Signature lines
```

**Shipping Label template** (compact 4×6 proportion, ~380px wide):
```
FROM: LINEA JEWELRY | 123 Đồng Khởi, Q1, TP. HCM
TO: (large bold) fullName | address | phone
[barcode placeholder — striped div]
[FRAGILE — Handle with Care box — red border]
Order # {orderNumber}
```

**Print button calls `window.print()`**

**@media print styles** — add to `src/index.css`:
```css
@media print {
  body > *:not(#print-root) { display: none !important; }
  #print-root { display: block !important; position: fixed; inset: 0; background: white; }
  .print-document { box-shadow: none !important; border: none !important; }
}
```

Actually simpler approach: use a `print:` Tailwind variant + `@media print` CSS to hide the dialog chrome and show only the document. Add a `id="print-document-content"` to the scrollable area and CSS to isolate it.

Best approach: add `@media print { body * { visibility: hidden; } #print-document-root, #print-document-root * { visibility: visible; } #print-document-root { position: absolute; left: 0; top: 0; width: 100%; } }` to `index.css`.

---

### 2. `src/components/admin/ReportExportDialog.tsx` — **NEW**

**Props:** `isOpen: boolean; onClose: () => void; currentTab?: string`

**State:**
- `format: 'xlsx' | 'csv' | 'pdf'` (default: 'xlsx')
- `dateFrom: string`, `dateTo: string` (default: last 30 days via `new Date()` formatting)
- `sections: { revenue, orders, products, customers, inventory }` (default: revenue/orders/products/customers = true, inventory = false)
- `generating: boolean`

**Format Select:**
Label "Export Format" + `<Select>` with 3 options (FileSpreadsheet for xlsx, FileText for csv, red FileText for pdf)

**Date range:**
Two `<Input type="date">` side by side. Quick preset buttons: "7 days" | "30 days" | "90 days" | "This Year" — each sets dateFrom/dateTo via `new Date()` arithmetic.

**Checkboxes:**
5 checkboxes using shadcn `<Checkbox>` + `<Label>`. At least one required (validate on submit).

**Preview summary Card:**
```
Format: Excel (.xlsx) | Period: Jan 1 – Feb 7, 2026 | Sections: 4 selected
Estimated file size: ~2.4 MB
```
Derived from current state, no extra state needed.

**handleGenerate:**
```ts
async function handleGenerate() {
  setGenerating(true);
  await new Promise(r => setTimeout(r, 2000));
  const content = `LINEA JEWELRY REPORT\nExport Date: ${new Date().toISOString()}\n...mock data...`;
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `linea-report-${format}-${new Date().toISOString().split('T')[0]}.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success('Report exported successfully');
  setGenerating(false);
  onClose();
}
```

**Validation:** `generateDisabled = !Object.values(sections).some(Boolean)`

---

### 3. `src/pages/admin/AdminOrders.tsx` — **EDIT**

**Map `AdminOrder` to `PrintableOrder`** inline (no new interface needed at file level):

At the Action column (line 602–611), add `PrintDocuments` next to "View" button:
```tsx
<PrintDocuments order={{
  id: order.id,
  orderNumber: order.orderNumber,
  orderedAt: order.date,
  customer: {
    fullName: order.customerName,
    email: order.customerEmail,
    phone: order.phone,
    address: order.shippingAddress,
  },
  items: order.items.map(i => ({
    productName: i.name,
    variant: i.variant,
    quantity: i.qty,
    unitPrice: i.price,
    subtotal: i.price * i.qty,
  })),
  subtotal: order.subtotal,
  shippingFee: order.shippingFee,
  discount: order.discount,
  total: order.total,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.status === 'delivered' ? 'paid' : order.status === 'cancelled' ? 'refunded' : 'pending',
}} />
```

Also add it inside the `OrderDetailSheet` near the top action area for convenience.

---

### 4. `src/pages/admin/AdminReports.tsx` — **EDIT**

Import `ReportExportDialog` and add state `exportOpen: boolean`.

Replace the dead `Download` button at line ~3 (it's imported but check where it's used) with:
```tsx
<Button onClick={() => setExportOpen(true)} className="gap-2" style={{background: 'hsl(var(--gold))', color:'white'}}>
  <Download size={14} /> Export Report
</Button>
```

Place this button in the page header area of the Tabs component. Looking at the file, AdminReports renders `<Tabs>` starting at the top — add a header row above the tabs with a title and the export button.

Add `<ReportExportDialog isOpen={exportOpen} onClose={() => setExportOpen(false)} currentTab={activeTab} />` at the bottom.

---

### 5. `src/index.css` — **EDIT**

Add print media query at end of file:
```css
@media print {
  body * { visibility: hidden; }
  #print-document-root,
  #print-document-root * { visibility: visible; }
  #print-document-root {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    background: white;
  }
}
```

The `PrintDocuments` component wraps the document content in a `<div id="print-document-root">`.

---

## Implementation Notes

- `PrintDocuments` is a self-contained component — dialog opens, user sees preview, clicks Print → `window.print()` triggers the CSS to show only `#print-document-root`
- The Dialog overlay/buttons are `visibility: hidden` on print via the cascade (since `body *` hides everything not in `#print-document-root`)
- `ReportExportDialog` uses `<Dialog>` (controlled via `isOpen`/`onClose` props)
- Format display name map: `{ xlsx: 'Excel (.xlsx)', csv: 'CSV (.csv)', pdf: 'PDF (.pdf)' }`
- Ext map: `{ xlsx: 'xlsx', csv: 'csv', pdf: 'pdf' }`
- Estimated file size is static mock: `~2.4 MB` for xlsx, `~0.8 MB` for csv, `~3.1 MB` for pdf
- The `currentTab` prop on `ReportExportDialog` can pre-check relevant sections (e.g., if `currentTab === 'products'`, pre-check only Products Performance)
- Date inputs default: `dateTo = today`, `dateFrom = 30 days ago` using `new Date()` and `format(subDays(new Date(), 29), 'yyyy-MM-dd')` (date-fns already imported in AdminReports)
- `toast` from `sonner` for export success (consistent with project convention)
