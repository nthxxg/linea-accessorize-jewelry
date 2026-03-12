# Module 12: Tax Management

## 1. Overview & Business Purpose

Handles VAT (Value Added Tax) calculation, display, and reporting for the Vietnamese market. Vietnam applies 10% VAT on most goods. This module adds tax calculation to the order flow and provides tax reporting for accounting compliance.

## 2. Current State

**Existing code:**
- `backend/prisma/schema.prisma` — No tax fields on any model
- `src/pages/Checkout.tsx` — Order summary shows subtotal, discount, shipping, total (no tax line)
- `backend/src/services/orderService.ts` — Order creation calculates `totalAmount` without tax
- Product prices stored as `Decimal(12,2)` — unclear if tax-inclusive or exclusive

**What's missing:**
- No tax rate configuration
- No tax calculation in order flow
- No tax line item in order summary
- No tax invoice generation
- No tax reporting for accounting

## 3. Workflow

```
Admin configures tax rules
  └─> Tax rate per category (default 10% VAT)
      └─> Product prices displayed tax-inclusive (Vietnamese standard)
          └─> At checkout: tax amount calculated and displayed
              └─> Order stores tax breakdown
                  └─> Monthly/quarterly tax reports generated
```

## 4. Data Model

### New Model: `TaxRate`
```prisma
model TaxRate {
  id         String   @id @default(cuid())
  name       String   // "VAT", "Exempt"
  rate       Decimal  @db.Decimal(5, 4) // 0.1000 = 10%
  categoryId String?  // null = default rate
  category   Category? @relation(fields: [categoryId], references: [id])
  isActive   Boolean  @default(true)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@map("tax_rates")
}
```

### Modified: `Order`
- Add `taxAmount Decimal @default(0) @db.Decimal(12, 2)`

### Modified: `OrderItem`
- Add `taxRate Decimal? @db.Decimal(5, 4)` — snapshot of applied tax rate
- Add `taxAmount Decimal? @db.Decimal(12, 2)`

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/tax/rates` | ADMIN | List tax rates |
| POST | `/tax/rates` | ADMIN | Create tax rate |
| PUT | `/tax/rates/:id` | ADMIN | Update tax rate |
| DELETE | `/tax/rates/:id` | ADMIN | Delete tax rate |
| GET | `/tax/report` | ADMIN | Tax report (period-based) |

## 6. Frontend Components

- `src/components/admin/TaxSettings.tsx` — Tax rate management in system settings
- Update `src/pages/Checkout.tsx` — Show tax line in order summary
- `src/pages/admin/TaxReport.tsx` — Tax reporting view (or integrate into AdminReports)

## 7. Dependencies

- Vietnamese tax regulation compliance (VAT law)
- Accounting software export format (optional)

## 8. Priority

**Tier 3 — Growth Feature.** Tax is usually embedded in displayed prices in Vietnam (tax-inclusive pricing). Explicit tax tracking becomes important for B2B sales and accounting compliance at scale.
