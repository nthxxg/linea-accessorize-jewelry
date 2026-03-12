# Orders

**Route:** `/dashboard/orders`
**Access:** ADMIN + STAFF

## Overview

View and manage customer orders throughout their lifecycle.

## Order Status Machine

```
PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED
                                              ↓
                                   RETURN_REQUESTED → RETURNED
PENDING/CONFIRMED → CANCELLED (force-cancel: ADMIN only)
```

## Features

- **List view** — paginated, filterable by status, date range, customer search
- **Order detail** — line items, shipping address, payment info, status history
- **Status update** — Staff can advance status; CANCELLED via `hasActionPermission("order:force-cancel", role)` is ADMIN-only
- **Export** — CSV export of filtered order set (ADMIN only)

## Key Components

- `src/pages/admin/AdminOrders.tsx`
- `src/services/orderService.ts`
