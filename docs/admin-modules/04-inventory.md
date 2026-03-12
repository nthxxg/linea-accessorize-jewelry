# Inventory

**Route:** `/dashboard/inventory`
**Access:** ADMIN + STAFF

## Overview

Track stock levels across all product variants and record stock movements.

## Features

- **Stock list** — current quantity per product variant with low-stock highlighting
- **Transaction types** — `IN` (restock), `OUT` (manual deduction), `ADJUSTMENT` (correction)
- **Low-stock threshold** — configurable; items below threshold appear in the dashboard widget
- **Stock history** — audit trail of all IN/OUT/ADJUSTMENT transactions per SKU

## Low Stock Rules

| Quantity | Badge |
|----------|-------|
| < 5 | Red — critical |
| 5–10 | Yellow — warning |
| > 10 | Normal |

## Key Components

- Inventory list page
- Stock transaction form
- `src/hooks/useAdminQueries.ts` — `useLowStock()`
