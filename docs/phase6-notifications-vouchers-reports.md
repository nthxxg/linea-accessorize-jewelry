# Phase 6: Notifications, Vouchers, Reports & System

## Files Created (18)
- Notifications: service, controller, route (3)
- Vouchers: validation, service, controller, route (4)
- Reports: service, controller, route (3)
- Inventory: service, controller, route (3)
- Banners: service, controller, route (3)
- System Settings: service, controller, route (3)

## Notification Model Change
- backend_new: Shared document with recipientIds[] array
- backend: Per-user Notification rows (userId, type, title, message, isRead)
- Firebase push: Dropped (in-app DB notifications instead)

## Voucher Validation Logic
1. Check voucher exists and is active
2. Check date validity (validFrom/validTo)
3. Check global usage limit (usedCount vs usageLimit)
4. Check per-user usage limit (VoucherUsage count)
5. Check minimum order value
6. Calculate discount: PERCENTAGE (with maxDiscount cap), FIXED_AMOUNT, FREE_SHIPPING

## Report Queries
- Dashboard: user/product/order/review counts + total revenue
- Revenue by month: raw SQL with EXTRACT for date grouping
- Orders/products by status: Prisma groupBy
- Products by category: category with _count
- Top selling: orderItem groupBy + product lookup

## Endpoints
| Group | Method | Path | Auth |
|---|---|---|---|
| Notifications | GET | /api/notifications | Authenticated |
| | PUT | /api/notifications/:id/read | Authenticated |
| | PUT | /api/notifications/read-all | Authenticated |
| | DELETE | /api/notifications/:id | Authenticated |
| Vouchers | POST | /api/vouchers/validate | Authenticated |
| | GET/POST/PUT/DELETE | /api/vouchers[/:id] | ADMIN |
| Reports | GET | /api/reports/dashboard | ADMIN, STAFF |
| | GET | /api/reports/revenue | ADMIN, STAFF |
| | GET | /api/reports/orders-by-status | ADMIN, STAFF |
| | GET | /api/reports/products-by-status | ADMIN, STAFF |
| | GET | /api/reports/products-by-category | ADMIN, STAFF |
| | GET | /api/reports/top-selling | ADMIN, STAFF |
| Inventory | GET | /api/inventory | ADMIN, STAFF |
| | GET | /api/inventory/low-stock | ADMIN, STAFF |
| | POST | /api/inventory | ADMIN, STAFF |
| Banners | GET | /api/banners | Public (active only) |
| | GET | /api/banners/all | ADMIN |
| | POST/PUT/DELETE | /api/banners[/:id] | ADMIN |
| Settings | GET/PUT/DELETE | /api/settings[/:key] | ADMIN |
