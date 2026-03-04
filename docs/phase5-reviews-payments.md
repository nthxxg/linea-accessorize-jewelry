# Phase 5: Reviews & Payments

## Files Created (6)
- `backend/src/validations/reviewValidation.ts`
- `backend/src/services/reviewService.ts`
- `backend/src/controllers/reviewController.ts`
- `backend/src/routes/reviewRoute.ts`
- `backend/src/services/paymentService.ts`
- `backend/src/controllers/paymentController.ts`
- `backend/src/routes/paymentRoute.ts`

## Review System
- One review per user per product (unique constraint)
- Verified purchase flag: auto-detected from delivered orders
- Owner can edit/delete their own reviews
- ADMIN can delete any review
- Product reviews include rating summary (average + count)

## VNPay Integration
- HMAC-SHA512 signature generation
- Payment URL generation with sorted params
- IPN callback handler: verifies signature → updates Payment + Order status
- On successful payment: order auto-transitions to CONFIRMED
- Environment variables: VNPAY_TMN_CODE, VNPAY_SECRET_KEY, VNPAY_URL, VNPAY_RETURN_URL

## Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/reviews/product/:productId | Public | Paginated reviews + summary |
| GET | /api/reviews | ADMIN, STAFF | All reviews |
| POST | /api/reviews | Authenticated | Create review |
| PUT | /api/reviews/:id | Authenticated | Update own review |
| DELETE | /api/reviews/:id | Authenticated | Delete (owner or ADMIN) |
| POST | /api/payments/vnpay/create-url | Authenticated | Generate payment URL |
| GET | /api/payments/vnpay/callback | Public | VNPay IPN callback |
