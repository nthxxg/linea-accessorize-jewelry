# Module 04: Print Documents

## 1. Overview & Business Purpose

Linea Jewelry's order fulfillment process requires printed documents: invoices for customers and accounting, delivery/packing slips for warehouse staff, and shipping labels for courier handoff. The Print Documents module provides on-demand generation and printing of these documents directly from the admin order management interface. This streamlines fulfillment operations and ensures consistent, branded document formatting.

## 2. Current State

### Existing code

| Layer | File | What it does |
|-------|------|--------------|
| Frontend | `src/components/admin/PrintDocuments.tsx` | Dropdown menu with three options (Invoice, Delivery Slip, Shipping Label). Opens a preview dialog with the selected document rendered as a React component. Uses `window.print()` for printing. Contains three full template components: `InvoiceTemplate`, `DeliverySlipTemplate`, `ShippingLabelTemplate`. |

### What works today

**Frontend (`PrintDocuments.tsx`):**
- Triggered via a "Print" dropdown button (used in the admin orders page).
- Accepts a `PrintableOrder` prop with full order data: customer info, line items (product name, variant, quantity, unit price, subtotal), totals breakdown (subtotal, shipping, discount, total), payment method/status.
- **Invoice template**: Company header (LINEA JEWELRY), invoice number, date, due date (order date + 30 days), bill-to section, itemized table with line numbers, totals breakdown, payment info, thank-you footer with return policy.
- **Delivery slip template**: Company header, order number, date, ship-to address block (bordered), items-to-pack checklist with checkbox column, special instructions area, signature lines (received by / date).
- **Shipping label template**: FROM/TO addresses, barcode placeholder (visual bars), order number, FRAGILE warning box. Sized at 4:6 aspect ratio.
- All templates use inline Tailwind classes with print-friendly styling (white background, proper font sizes).
- Preview dialog adjusts max-width based on document type (420px for labels, 680px for invoices/slips).
- Print button calls `window.print()` — relies on browser print dialog and `@media print` CSS.

### What is missing

- Backend PDF generation (server-side rendering for reliable output).
- Proper `@media print` CSS to isolate the document area (hide dialog chrome, header, sidebar).
- Batch printing (print documents for multiple orders at once).
- Download as PDF option (in addition to browser print).
- Customizable document templates (admin-editable company info, logo, footer text).
- Backend endpoint to generate and return PDF files.

## 3. Workflow

### Single order print (current)

```
Admin views order detail → clicks "Print" dropdown
       |
       ├─ Invoice
       ├─ Delivery Slip
       └─ Shipping Label
              |
              v
     Preview dialog opens with rendered document
              |
              ├─ "Print" button → window.print() → browser print dialog
              └─ "Cancel" → close dialog
```

### Enhanced workflow (target)

```
Admin views order detail → clicks "Print" dropdown
       |
       ├─ Invoice → preview → Print / Download PDF
       ├─ Delivery Slip → preview → Print / Download PDF
       └─ Shipping Label → preview → Print / Download PDF
              |
              v
     [Option A] Browser print via window.print()
     [Option B] GET /api/orders/:id/documents/:type → streams PDF → browser downloads

Admin views order list → selects multiple orders → "Batch Print"
       |
       v
  POST /api/orders/documents/batch
       |
       v
  Backend generates combined PDF (all invoices, or all labels) → streams to browser
```

## 4. Data Model

No new Prisma models are required. Documents are generated on-the-fly from existing `Order`, `OrderItem`, `User`, and `Payment` data.

### Company settings (for customizable headers/footers)

The existing `SystemSetting` model can store company details used in document templates:

| Key | Example Value |
|-----|---------------|
| `company.name` | LINEA JEWELRY |
| `company.address` | 123 Dong Khoi, Quan 1, TP. Ho Chi Minh |
| `company.phone` | +84 28 1234 5678 |
| `company.email` | hello@lineajewelry.com |
| `company.logoUrl` | /logo.png |
| `company.returnPolicy` | Items may be returned within 30 days... |

Currently these values are hardcoded in the `COMPANY` constant in `PrintDocuments.tsx`.

## 5. API Endpoints

All endpoints require `verifyToken` + `authorize('ADMIN', 'STAFF')`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/orders/:id/documents/:type` | Generate and stream a single PDF document. `:type` is `invoice`, `delivery-slip`, or `shipping-label`. |
| `POST` | `/api/orders/documents/batch` | Generate a combined PDF for multiple orders. Body: `{ orderIds: string[], documentType: "invoice" \| "delivery-slip" \| "shipping-label" }` |

### Request/Response examples

**GET `/api/orders/clxyz.../documents/invoice`**
```
// Response: binary PDF stream
// Headers:
//   Content-Type: application/pdf
//   Content-Disposition: attachment; filename="invoice-ORD-20260311-001.pdf"
```

**POST `/api/orders/documents/batch`**
```json
// Request body
{
  "orderIds": ["clxyz1...", "clxyz2...", "clxyz3..."],
  "documentType": "shipping-label"
}

// Response: binary PDF stream (all labels in one document, one per page)
// Headers:
//   Content-Type: application/pdf
//   Content-Disposition: attachment; filename="shipping-labels-batch-2026-03-11.pdf"
```

## 6. Frontend Components

| Component | Path | Status |
|-----------|------|--------|
| `PrintDocuments` | `src/components/admin/PrintDocuments.tsx` | Exists — works for browser print; needs PDF download option |
| `InvoiceTemplate` | `src/components/admin/PrintDocuments.tsx` (internal) | Exists — complete |
| `DeliverySlipTemplate` | `src/components/admin/PrintDocuments.tsx` (internal) | Exists — complete |
| `ShippingLabelTemplate` | `src/components/admin/PrintDocuments.tsx` (internal) | Exists — complete |
| Batch print UI | TBD (admin orders list) | Needs implementation |

### Integration tasks

1. Add a "Download PDF" button alongside the existing "Print" button in the dialog footer.
2. "Download PDF" calls `GET /api/orders/:id/documents/:type` with `responseType: 'blob'` and triggers a file download.
3. Add `@media print` CSS rules to `src/index.css` that hide everything except `#print-document-root` content when printing.
4. Add multi-select checkboxes to the admin orders table and a "Batch Print" action that opens a confirmation dialog, then calls the batch endpoint.
5. Consider extracting `InvoiceTemplate`, `DeliverySlipTemplate`, and `ShippingLabelTemplate` into separate files if they grow in complexity.

### Print CSS addition needed in `src/index.css`

```css
@media print {
  body > *:not(#print-document-root) { display: none !important; }
  #print-document-root { position: absolute; top: 0; left: 0; width: 100%; }
}
```

## 7. Dependencies

| Dependency | Purpose | Already installed? |
|------------|---------|-------------------|
| React Query | Server state for batch operations | Yes |
| Axios | HTTP client (blob download) | Yes |
| `puppeteer` or `playwright` | Server-side HTML-to-PDF rendering (preserves CSS styling) | No — needs installation |
| `pdfkit` | Alternative: programmatic PDF generation without browser engine | No — needs installation |
| `@react-pdf/renderer` | Alternative: React-based PDF generation (could reuse component structure) | No — needs evaluation |

### Recommendation

Since the document templates are already built as React components with detailed styling, using **Puppeteer** (headless Chrome) on the backend to render the same HTML/CSS to PDF would produce the most consistent output. Alternatively, `@react-pdf/renderer` could be used to create React-based PDF templates that mirror the existing components.

## 8. Priority

**Tier 3 — Lower Priority**

The current browser `window.print()` approach works for basic needs. The frontend templates are complete and visually polished. Backend PDF generation and batch printing are enhancements that improve operational efficiency but are not blockers. The print CSS fix (hiding non-document elements) should be addressed sooner as a quick win.
