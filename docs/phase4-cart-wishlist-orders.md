# Phase 4: Cart, Wishlist & Orders

## Files Created (13)
- `backend/src/validations/cartValidation.ts`
- `backend/src/validations/wishlistValidation.ts`
- `backend/src/validations/orderValidation.ts`
- `backend/src/services/cartService.ts`
- `backend/src/services/wishlistService.ts`
- `backend/src/services/orderService.ts`
- `backend/src/controllers/cartController.ts`
- `backend/src/controllers/wishlistController.ts`
- `backend/src/controllers/orderController.ts`
- `backend/src/routes/cartRoute.ts`
- `backend/src/routes/wishlistRoute.ts`
- `backend/src/routes/orderRoute.ts`
- `backend/src/utils/orderCode.ts`

## Order Creation Transaction Flow
1. Validate all products exist and have sufficient stock
2. Generate order code (ORD-YYYYMMDD-NNN)
3. Snapshot product data (name, image, price) into OrderItem rows
4. Calculate subtotal, apply voucher if provided, compute shipping
5. Create Order, OrderItem[], Payment, OrderStatusHistory (initial PENDING)
6. Deduct stock via `prisma.product.update({ stockQuantity: { decrement } })`
7. Record InventoryTransaction (ORDER_DEDUCT) per item
8. Clear ordered items from cart
9. If voucher: create VoucherUsage, increment Voucher.usedCount

## Order Status Machine
```
PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED
PENDING → CANCELLED (customer or admin)
CONFIRMED → CANCELLED (admin only)
```
On cancel: restore stock, record InventoryTransaction (RETURN_ADD)

## Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/cart | Authenticated | Get cart items |
| POST | /api/cart | Authenticated | Add/increment item |
| PUT | /api/cart/:productId | Authenticated | Set quantity |
| DELETE | /api/cart/:productId | Authenticated | Remove item |
| DELETE | /api/cart | Authenticated | Clear cart |
| GET | /api/wishlist | Authenticated | List wishlist |
| POST | /api/wishlist/:productId | Authenticated | Add to wishlist |
| DELETE | /api/wishlist/:productId | Authenticated | Remove from wishlist |
| POST | /api/orders | Authenticated | Create order |
| GET | /api/orders/me | Authenticated | My orders |
| GET | /api/orders/me/:id | Authenticated | My order detail |
| PUT | /api/orders/me/:id/cancel | Authenticated | Cancel my order |
| GET | /api/orders | ADMIN, STAFF | All orders |
| GET | /api/orders/:id | ADMIN, STAFF | Order detail |
| PUT | /api/orders/:id/status | ADMIN, STAFF | Update status |
| PUT | /api/orders/:id/cancel | ADMIN | Force cancel |
