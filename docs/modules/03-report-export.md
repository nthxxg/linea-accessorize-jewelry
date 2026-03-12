# Module 03: Report Export

## 1. Overview & Business Purpose

Admins and staff need to export business reports for offline analysis, accounting, and stakeholder presentations. The Report Export module allows users to select a format (Excel, CSV, PDF), date range, and data sections (revenue, orders, products, customers, inventory), then generate and download the file. This supports data-driven decision-making without requiring direct database access.

## 2. Current State

### Existing code

| Layer | File | What it does |
|-------|------|--------------|
| Frontend | `src/components/admin/ReportExportDialog.tsx` | Export configuration dialog with format selector, date range picker (with 7d/30d/90d/year presets), section checkboxes, summary card with estimated file size. Generates a **mock plaintext file** client-side and triggers download via Blob URL. |
| Backend | `backend/src/routes/reportRoute.ts` | Report routes behind `verifyToken` + `authorize('ADMIN', 'STAFF')`. Exposes 6 read-only endpoints: `/dashboard`, `/revenue`, `/orders-by-status`, `/products-by-status`, `/products-by-category`, `/top-selling`. All return JSON data — no file export. |

### What works today

**Frontend (`ReportExportDialog.tsx`):**
- Modal dialog opened from admin reports page, receives optional `currentTab` prop to pre-select relevant sections.
- Format selection: Excel (.xlsx), CSV (.csv), PDF (.pdf) with corresponding icons.
- Date range: two date inputs with preset buttons (7 days, 30 days, 90 days, This Year) using `date-fns` helpers.
- Sections: 5 checkboxes — Revenue Summary, Order Details, Product Performance, Customer Analytics, Inventory Status. Smart defaults based on `currentTab`.
- Summary card shows selected format, period, section count, and estimated file size.
- On "Generate & Download": simulates 2-second delay, creates a mock CSV-like plaintext blob, triggers browser download, shows success toast.

**Backend (`reportRoute.ts`):**
- All endpoints are protected and return **JSON analytics data** (aggregations, counts, summaries).
- Controller at `backend/src/controllers/reportController.ts` contains the query logic.
- No file generation, no streaming, no export-specific endpoints.

### What is missing

- Backend endpoints that generate actual XLSX, CSV, and PDF files.
- File streaming response (proper `Content-Disposition` and `Content-Type` headers).
- Real data population in exported files (replace mock blob).
- Scheduled/automated report generation and delivery (future enhancement).
- Export history/audit trail.

## 3. Workflow

```
Admin opens Reports page → clicks "Export" button
       |
       v
  [ReportExportDialog] opens
       |
       ├─ Select format: xlsx | csv | pdf
       ├─ Set date range (manual or preset)
       ├─ Toggle data sections to include
       ├─ Review summary card
       |
       v
  Click "Generate & Download"
       |
       v
  POST /api/reports/export
       |
       ├─ Backend queries data for selected sections within date range
       ├─ Generates file in requested format
       ├─ Streams file back with proper headers
       |
       v
  Browser triggers file download
       |
       v
  AuditLog entry created (action: EXPORT_REPORT)
```

### Future: Scheduled reports

```
Admin configures schedule (e.g., weekly revenue report)
       |
       v
  Cron job triggers report generation
       |
       v
  File saved to storage (S3 or local)
       |
       v
  Email sent to admin with download link or attachment
```

## 4. Data Model

No new Prisma models are strictly required. The export is generated on-the-fly from existing data (Orders, Products, Users, InventoryTransactions).

### Optional: Scheduled report configuration

```prisma
model ScheduledReport {
  id         String   @id @default(cuid())
  name       String                       // "Weekly Revenue Summary"
  format     String                       // "xlsx" | "csv" | "pdf"
  sections   String                       // JSON array of section keys
  schedule   String                       // Cron expression, e.g. "0 8 * * 1"
  recipients String[]                     // Email addresses
  createdBy  String
  isActive   Boolean  @default(true)
  lastRunAt  DateTime?
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@map("scheduled_reports")
}
```

## 5. API Endpoints

All endpoints require `verifyToken` + `authorize('ADMIN', 'STAFF')`.

### Existing endpoints (JSON data — no changes needed)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/reports/dashboard` | Dashboard summary metrics |
| `GET` | `/api/reports/revenue` | Revenue by month |
| `GET` | `/api/reports/orders-by-status` | Order count by status |
| `GET` | `/api/reports/products-by-status` | Product count by status |
| `GET` | `/api/reports/products-by-category` | Product count by category |
| `GET` | `/api/reports/top-selling` | Top selling products |

### New endpoints (file export)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/reports/export` | Generate and stream report file |

### Request/Response

**POST `/api/reports/export`**
```json
// Request body
{
  "format": "xlsx",
  "dateFrom": "2026-02-10",
  "dateTo": "2026-03-11",
  "sections": ["revenue", "orders", "products"]
}

// Response: binary file stream
// Headers:
//   Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
//   Content-Disposition: attachment; filename="linea-report-2026-03-11.xlsx"
```

## 6. Frontend Components

| Component | Path | Status |
|-----------|------|--------|
| `ReportExportDialog` | `src/components/admin/ReportExportDialog.tsx` | Exists — needs API integration |

### Integration tasks

1. Replace the mock blob generation in `handleGenerate` with a `POST /api/reports/export` call.
2. Use Axios with `responseType: 'blob'` to receive the binary file.
3. Extract filename from `Content-Disposition` header for the download trigger.
4. Keep the existing UI (format selector, date range, section checkboxes, summary card) — it is complete.
5. Add error handling for large report generation (timeout, progress indicator).

## 7. Dependencies

| Dependency | Purpose | Already installed? |
|------------|---------|-------------------|
| React Query | Server state | Yes |
| Axios | HTTP client (blob download) | Yes |
| `date-fns` | Date manipulation for presets | Yes (used in frontend) |
| `exceljs` or `xlsx` | XLSX file generation (backend) | No — needs installation |
| `pdfkit` or `puppeteer` | PDF file generation (backend) | No — needs installation |
| `json2csv` or `csv-stringify` | CSV file generation (backend) | No — needs installation |
| `node-cron` (future) | Scheduled report execution | No — future enhancement |

## 8. Priority

**Tier 2 — Medium Priority**

The frontend dialog is fully built and the backend already has JSON report endpoints with the underlying queries. The remaining work is adding a file generation layer on top of existing data queries. This is valuable for business operations but does not block core e-commerce functionality.
