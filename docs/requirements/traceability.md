# Traceability

Every endpoint in `backend/src` belongs to one requirement. "UC -" means that the requirement is not part of the 18 use cases.

| FR | UC | Endpoints | Open bugs |
|---|---|---|---|
| FR-01 | UC-03 | `POST /api/auth/signup`<br>`POST /api/auth/verify-email`<br>`POST /api/auth/resend-verification`<br>`POST /api/auth/resend-verification-by-email` | LQ-28, LQ-39, LQ-40 |
| FR-02 | UC-04 | `POST /api/auth/signin`<br>`POST /api/auth/logout`<br>`POST /api/auth/refresh-token`<br>`GET /api/auth/me` | LQ-25, LQ-26, LQ-27, LQ-29 |
| FR-03 | UC-04 | `POST /api/auth/forgot-password`<br>`POST /api/auth/reset-password` | |
| FR-04 | UC-01 | `GET /api/products`<br>`GET /api/products/autocomplete`<br>`GET /api/materials/distinct` | |
| FR-05 | UC-01 | `GET /api/products/slug/:slug`<br>`GET /api/products/by-id/:id`<br>`GET /api/products/related/:slug`<br>`GET /api/products/:productId/variants`<br>`GET /api/materials`<br>`GET /api/sizes` | LQ-52, LQ-108 |
| FR-06 | UC-02 | `GET, POST, DELETE /api/cart`<br>`PUT, DELETE /api/cart/:productId` | LQ-32, LQ-36, LQ-37, LQ-38 |
| FR-07 | UC-02 | `POST /api/orders` | LQ-46, LQ-47, LQ-48, LQ-62, LQ-66 |
| FR-08 | UC-02 | `GET /api/vouchers/public`<br>`POST /api/vouchers/validate` | LQ-57, LQ-63, LQ-64, LQ-72 |
| FR-09 | UC-05 | `PUT /api/payments/:orderId/manual` | |
| FR-10 | UC-06 | `POST /api/payments/vnpay/create-url`<br>`GET /api/payments/vnpay/ipn`<br>`GET /api/payments/vnpay/callback`<br>`GET /api/payments/vnpay/verify-return` | |
| FR-11 | UC-07, UC-10 | `GET /api/orders/me`<br>`GET /api/orders/me/:id` | LQ-51, LQ-75, LQ-77, LQ-109 |
| FR-12 | UC-09 | `PUT /api/orders/me/:id/cancel` | LQ-76, LQ-78, LQ-79 |
| FR-13 | UC-08 | `GET, POST /api/reviews`<br>`GET /api/reviews/product/:productId`<br>`PUT, DELETE /api/reviews/:id`<br>`POST /api/reviews/:id/report`<br>`PUT /api/reviews/:id/dismiss-report` | |
| FR-14 | UC-11 | `POST /api/orders/me/:id/return`<br>`GET /api/returns/upload-signature`<br>`POST /api/returns/upload-evidence` | LQ-93, LQ-94, LQ-96, LQ-97 |
| FR-15 | - | `PUT /api/users/me`<br>`PUT /api/users/me/password`<br>`POST /api/users/me/uploadAvatar`<br>`GET, POST /api/users/me/addresses`<br>`PUT, DELETE /api/users/me/addresses/:id`<br>`PUT /api/users/me/addresses/:id/default` | |
| FR-16 | - | `GET /api/wishlist`<br>`POST, DELETE /api/wishlist/:productId` | |
| FR-17 | - | `GET /api/notifications`<br>`PUT /api/notifications/:id/read`<br>`PUT /api/notifications/read-all`<br>`DELETE /api/notifications/:id` | LQ-76, LQ-81, LQ-95 |
| FR-18 | - | No API, fixed pages | LQ-41 |
| FR-19 | UC-12 | `GET /api/products/admin`<br>`POST /api/products`<br>`GET, PUT, DELETE /api/products/:id`<br>`POST /api/products/images/upload`<br>`DELETE /api/products/images`<br>`GET /api/products/:productId/variants/admin`<br>`POST /api/products/:productId/variants/generate`<br>`DELETE /api/products/:productId/variants/bulk`<br>`PUT, DELETE /api/products/:productId/variants/:variantId`<br>`POST /api/materials`<br>`GET, PUT, DELETE /api/materials/:id`<br>`POST /api/sizes`<br>`GET, PUT, DELETE /api/sizes/:id` | LQ-49, LQ-50 |
| FR-20 | UC-12 | `PATCH /api/products/bulk-status` | |
| FR-21 | - | `GET, POST /api/categories`<br>`GET /api/categories/tree`<br>`GET, PUT, DELETE /api/categories/:id` | |
| FR-22 | UC-14 | `GET /api/orders`<br>`GET /api/orders/:id`<br>`PUT /api/orders/:id/status`<br>`PUT /api/orders/:id/cancel` | LQ-74, LQ-81, LQ-102 |
| FR-23 | UC-14 | Uses `GET /api/orders/:id` | |
| FR-24 | - | Not built | |
| FR-25 | UC-11 | `GET /api/returns`<br>`GET /api/returns/:id`<br>`PUT /api/returns/:id/approve`<br>`PUT /api/returns/:id/reject`<br>`PUT /api/returns/:id/cancel`<br>`POST /api/returns/:id/refund` | LQ-92, LQ-95, LQ-98, LQ-100, LQ-101 |
| FR-26 | UC-06, UC-09 | `GET /api/vnpay-logs`<br>`GET /api/payments/reconcile`<br>`PUT /api/payments/:orderId/confirm-refund` | |
| FR-27 | UC-13 | `GET, POST /api/inventory`<br>`GET /api/inventory/stats`<br>`GET /api/inventory/transactions`<br>`GET /api/inventory/low-stock` | |
| FR-28 | UC-13 | `GET, POST /api/grn`<br>`GET, PUT, DELETE /api/grn/:id`<br>`PUT /api/grn/:id/confirm`<br>`PUT /api/grn/:id/reject`<br>`POST /api/grn/bulk-import` | |
| FR-29 | UC-15 | `GET, POST /api/suppliers`<br>`GET, PUT, DELETE /api/suppliers/:id` | |
| FR-30 | - | `GET /api/users`<br>`GET, PUT, DELETE /api/users/:id`<br>`GET /api/users/:id/analytics` | LQ-73 |
| FR-31 | UC-16 | `POST /api/users`, and the endpoints of FR-30 | |
| FR-32 | UC-17 | `GET /api/reports/dashboard`<br>`GET /api/reports/revenue`<br>`GET /api/reports/revenue-comparison`<br>`GET /api/reports/revenue-by-category`<br>`GET /api/reports/orders-by-status`<br>`GET /api/reports/products-by-status`<br>`GET /api/reports/products-by-category`<br>`GET /api/reports/top-selling`<br>`GET /api/reports/customer-analytics`<br>`GET /api/reports/export` | |
| FR-33 | UC-18 | `GET, POST /api/vouchers`<br>`GET, PUT, DELETE /api/vouchers/:id` | LQ-58, LQ-59 |
| FR-34 | - | `GET, POST /api/banners`<br>`GET /api/banners/all`<br>`PUT, DELETE /api/banners/:id` | |
| FR-35 | - | `GET, POST /api/blog`<br>`GET /api/blog/slug/:slug`<br>`GET /api/blog/admin`<br>`GET /api/blog/admin/:id`<br>`PUT, DELETE /api/blog/:id` | |
| FR-36 | - | `GET /api/email-templates`<br>`GET, PUT /api/email-templates/:slug`<br>`GET /api/settings`<br>`GET, PUT, DELETE /api/settings/:key` | |
| FR-37 | - | `GET /api/audit-logs` | |
| System | - | `GET /api/health`<br>`GET /api/openapi.json` | |

Open bugs about quality, not about one feature: LQ-104 (NFR-03), LQ-105 and LQ-106 (NFR-06).
