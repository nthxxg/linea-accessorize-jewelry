# Dashboard

**Route:** `/dashboard`
**Access:** ADMIN + STAFF

## Overview

The main landing page after login. Provides a real-time snapshot of store health.

## KPI Cards

Four top-level metrics fetched from `GET /api/admin/dashboard`:

| Card | Field | Format |
|------|-------|--------|
| Total Revenue | `totalRevenue` | VND (₫) |
| Total Orders | `totalOrders` | Number |
| Total Customers | `totalCustomers` | Number |
| Total Products | `totalProducts` | Number |

Cards show skeleton loaders while fetching. All numeric fields are null-coalesced to `0` to prevent crashes when the API returns `null`.

## Revenue Chart

Area chart rendered with Recharts. Period selector (7d / 30d / 90d) queries `GET /api/admin/revenue?range=<period>`. Y-axis is formatted in millions (₫XM).

## Recent Orders Table

Last 8 orders sorted by `createdAt DESC`. Columns: Order #, Customer, Date, Total, Status, Action (links to `/dashboard/orders`).

Status badges use colour-coded styles defined in `STATUS_CONFIG` (Pending=yellow, Confirmed=blue, Delivered=green, Cancelled=red, etc.).

## Low Stock Alerts

Widget showing inventory items below threshold, fetched from `GET /api/admin/inventory/low-stock`. Items with fewer than 5 units show a red badge; 5–10 show yellow.

## Data Hooks

All data is fetched via React Query hooks in `src/hooks/useAdminQueries.ts`:
- `useAdminDashboard()`
- `useRevenue(range)`
- `useLowStock()`
- `useAdminOrders({ limit, sort, order })`
