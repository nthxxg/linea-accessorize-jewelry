# Products

**Route:** `/dashboard/products`
**Access:** ADMIN + STAFF

## Overview

Manages the product catalog. Staff can create and edit products; only admins can delete them.

## Features

- **List view** — paginated table with search, category filter, brand filter, and status filter
- **Create product** — form with name, description, price, category, brand, images, variants (size/color), stock
- **Edit product** — same form pre-populated with existing data
- **Delete product** — action restricted to ADMIN via `hasActionPermission("product:delete", role)`
- **Approval workflow** — Staff submit products for review; Admin approves/rejects before the product goes live

## Approval Workflow

| Actor | Action |
|-------|--------|
| Staff | Create product → status `PENDING_APPROVAL` |
| Admin | Approve → status `ACTIVE` |
| Admin | Reject → status `REJECTED` with reason |

## Key Components

- `src/pages/admin/AdminProducts.tsx` — list page
- Product form (modal or dedicated page)
- `src/services/productService.ts` — API calls
