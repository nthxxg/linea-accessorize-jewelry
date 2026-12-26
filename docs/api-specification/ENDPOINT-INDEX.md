# Endpoint index

161 endpoints in 26 groups. Generated from the Swagger document by `npm run docs:index` (in `backend/`). Do not edit by hand.

Request and response details are in Swagger: see [README.md](README.md).

## Health

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/openapi.json` | Public | OpenAPI document as JSON |

## Auth

| Method | Path | Access | Summary |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Public | Register a new account |
| `POST` | `/api/auth/signin` | Public | Sign in |
| `POST` | `/api/auth/logout` | Public | Sign out |
| `POST` | `/api/auth/refresh-token` | Public | Get a new access token |
| `POST` | `/api/auth/forgot-password` | Public | Request a password reset email |
| `POST` | `/api/auth/reset-password` | Public | Reset the password with a token |
| `POST` | `/api/auth/verify-email` | Public | Verify the email with a token |
| `POST` | `/api/auth/resend-verification-by-email` | Public | Send the verification email again (signed out) |
| `POST` | `/api/auth/resend-verification` | Signed in | Send the verification email again (signed in) |
| `GET` | `/api/auth/me` | Signed in | Get my account |

## Users

| Method | Path | Access | Summary |
|---|---|---|---|
| `PUT` | `/api/users/me` | Signed in | Update my account |
| `PUT` | `/api/users/me/password` | Signed in | Change my password |
| `POST` | `/api/users/me/uploadAvatar` | Signed in | Upload my avatar |
| `GET` | `/api/users/me/addresses` | Signed in | List my addresses |
| `POST` | `/api/users/me/addresses` | Signed in | Add an address |
| `PUT` | `/api/users/me/addresses/{id}` | Signed in | Update an address |
| `DELETE` | `/api/users/me/addresses/{id}` | Signed in | Delete an address |
| `PUT` | `/api/users/me/addresses/{id}/default` | Signed in | Set the default address |
| `GET` | `/api/users` | Admin, Staff | List users (Admin/Staff) |
| `POST` | `/api/users` | Admin | Create a user (Admin Only) |
| `GET` | `/api/users/{id}` | Admin, Staff | Get a user (Admin/Staff) |
| `PUT` | `/api/users/{id}` | Admin | Update a user (Admin Only) |
| `DELETE` | `/api/users/{id}` | Admin | Deactivate a user (Admin Only) |
| `GET` | `/api/users/{id}/analytics` | Admin | Get statistics of a customer (Admin Only) |

## Categories

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/categories` | Public | List categories |
| `POST` | `/api/categories` | Admin, Staff | Create a category (Admin/Staff) |
| `GET` | `/api/categories/tree` | Public | Get the category tree |
| `GET` | `/api/categories/{id}` | Public | Get a category by ID |
| `PUT` | `/api/categories/{id}` | Admin, Staff | Update a category (Admin/Staff) |
| `DELETE` | `/api/categories/{id}` | Admin | Delete a category (Admin Only) |

## Products

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/products/autocomplete` | Public | Suggest products while typing |
| `GET` | `/api/products` | Public | List products in the shop |
| `POST` | `/api/products` | Admin, Staff | Create a product (Admin/Staff) |
| `GET` | `/api/products/slug/{slug}` | Public | Get a product by slug |
| `GET` | `/api/products/by-id/{id}` | Public | Get a product by ID (cart and wishlist) |
| `GET` | `/api/products/related/{slug}` | Public | List related products |
| `GET` | `/api/products/admin` | Admin, Staff | List products in the admin site (Admin/Staff) |
| `POST` | `/api/products/images/upload` | Admin, Staff | Upload a product image (Admin/Staff) |
| `DELETE` | `/api/products/images` | Admin, Staff | Delete a product image (Admin/Staff) |
| `PATCH` | `/api/products/bulk-status` | Admin | Change the status of several products (Admin Only) |
| `GET` | `/api/products/{id}` | Admin, Staff | Get a product by ID (Admin/Staff) |
| `PUT` | `/api/products/{id}` | Admin, Staff | Update a product (Admin/Staff) |
| `DELETE` | `/api/products/{id}` | Admin | Delete a product (Admin Only) |

## Product Variants

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/products/{productId}/variants` | Public | List variants of a product |
| `GET` | `/api/products/{productId}/variants/admin` | Admin, Staff | List variants in the admin site (Admin/Staff) |
| `POST` | `/api/products/{productId}/variants/generate` | Admin, Staff | Generate variants from materials and sizes (Admin/Staff) |
| `PUT` | `/api/products/{productId}/variants/{variantId}` | Admin, Staff | Update a variant (Admin/Staff) |
| `DELETE` | `/api/products/{productId}/variants/{variantId}` | Admin | Delete a variant (Admin Only) |
| `DELETE` | `/api/products/{productId}/variants/bulk` | Admin | Delete several variants (Admin Only) |

## Materials

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/materials/distinct` | Public | List distinct materials |
| `GET` | `/api/materials` | Public | List materials |
| `POST` | `/api/materials` | Admin, Staff | Create a material (Admin/Staff) |
| `GET` | `/api/materials/{id}` | Admin, Staff | Get a material (Admin/Staff) |
| `PUT` | `/api/materials/{id}` | Admin, Staff | Update a material (Admin/Staff) |
| `DELETE` | `/api/materials/{id}` | Admin, Staff | Delete a material (Admin/Staff) |

## Sizes

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/sizes` | Public | List sizes |
| `POST` | `/api/sizes` | Admin, Staff | Create a size (Admin/Staff) |
| `GET` | `/api/sizes/{id}` | Admin, Staff | Get a size (Admin/Staff) |
| `PUT` | `/api/sizes/{id}` | Admin, Staff | Update a size (Admin/Staff) |
| `DELETE` | `/api/sizes/{id}` | Admin, Staff | Delete a size (Admin/Staff) |

## Cart

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/cart` | Signed in | Get my cart |
| `POST` | `/api/cart` | Signed in | Add a product to the cart |
| `DELETE` | `/api/cart` | Signed in | Empty the cart |
| `PUT` | `/api/cart/{productId}` | Signed in | Change the quantity of a cart item |
| `DELETE` | `/api/cart/{productId}` | Signed in | Remove a product from the cart |

## Orders

| Method | Path | Access | Summary |
|---|---|---|---|
| `POST` | `/api/orders` | Public | Create an order (signed in or guest) |
| `GET` | `/api/orders` | Admin, Staff | List orders (Admin/Staff) |
| `GET` | `/api/orders/me` | Signed in | List my orders |
| `GET` | `/api/orders/me/{id}` | Signed in | Get one of my orders |
| `PUT` | `/api/orders/me/{id}/cancel` | Signed in | Cancel my order (while PENDING, CONFIRMED or PACKAGING) |
| `POST` | `/api/orders/me/{id}/return` | Signed in | Request a return |
| `GET` | `/api/orders/{id}` | Admin, Staff | Get an order (Admin/Staff) |
| `PUT` | `/api/orders/{id}/status` | Admin, Staff | Update the order status (Admin/Staff) |
| `PUT` | `/api/orders/{id}/cancel` | Admin | Cancel an order (Admin Only) |

## Payments

| Method | Path | Access | Summary |
|---|---|---|---|
| `POST` | `/api/payments/vnpay/create-url` | Public | Create a VNPay payment link |
| `GET` | `/api/payments/vnpay/ipn` | Public | Receive the payment result from VNPay (IPN) |
| `GET` | `/api/payments/vnpay/verify-return` | Public | Check the VNPay return URL |
| `GET` | `/api/payments/vnpay/callback` | Public | Callback URL (same as the IPN) |
| `PUT` | `/api/payments/{orderId}/manual` | Admin, Staff | Update a payment by hand (Admin/Staff) |
| `GET` | `/api/payments/reconcile` | Admin | Reconcile payments (Admin Only) |
| `PUT` | `/api/payments/{orderId}/confirm-refund` | Admin | Confirm a refund (Admin Only) |

## Notifications

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/notifications` | Signed in | List my notifications |
| `PUT` | `/api/notifications/{id}/read` | Signed in | Mark a notification as read |
| `PUT` | `/api/notifications/read-all` | Signed in | Mark all notifications as read |
| `DELETE` | `/api/notifications/{id}` | Signed in | Delete a notification |

## Vouchers

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/vouchers/public` | Public | List public vouchers |
| `POST` | `/api/vouchers/validate` | Public | Check a voucher at checkout |
| `GET` | `/api/vouchers` | Admin | List vouchers (Admin Only) |
| `POST` | `/api/vouchers` | Admin | Create a voucher (Admin Only) |
| `GET` | `/api/vouchers/{id}` | Admin | Get a voucher (Admin Only) |
| `PUT` | `/api/vouchers/{id}` | Admin | Update a voucher (Admin Only) |
| `DELETE` | `/api/vouchers/{id}` | Admin | Delete a voucher (Admin Only) |

## Reports

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/reports/dashboard` | Admin, Staff | Get dashboard figures (Admin/Staff) |
| `GET` | `/api/reports/revenue` | Admin, Staff | Revenue by month (Admin/Staff) |
| `GET` | `/api/reports/revenue-comparison` | Admin, Staff | Compare revenue with the previous period (Admin/Staff) |
| `GET` | `/api/reports/revenue-by-category` | Admin, Staff | Revenue by category (Admin/Staff) |
| `GET` | `/api/reports/orders-by-status` | Admin, Staff | Orders by status (Admin/Staff) |
| `GET` | `/api/reports/products-by-status` | Admin, Staff | Products by status (Admin/Staff) |
| `GET` | `/api/reports/products-by-category` | Admin, Staff | Products by category (Admin/Staff) |
| `GET` | `/api/reports/top-selling` | Admin, Staff | Best-selling products (Admin/Staff) |
| `GET` | `/api/reports/customer-analytics` | Admin, Staff | Customer analysis: RFM, average order value, retention (Admin/Staff) |
| `GET` | `/api/reports/export` | Admin, Staff | Export reports to Excel (Admin/Staff) |

## Inventory

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/inventory/stats` | Admin, Staff | Get stock statistics (Admin/Staff) |
| `GET` | `/api/inventory` | Admin, Staff | List product stock (Admin/Staff) |
| `POST` | `/api/inventory` | Admin, Staff | Create a stock transaction (import, export or adjustment) (Admin/Staff) |
| `GET` | `/api/inventory/transactions` | Admin, Staff | List stock transactions (Admin/Staff) |
| `GET` | `/api/inventory/low-stock` | Admin, Staff | List products low in stock (Admin/Staff) |

## Suppliers

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/suppliers` | Admin, Staff | List suppliers (Admin/Staff) |
| `POST` | `/api/suppliers` | Admin, Staff | Create a supplier (Admin/Staff) |
| `GET` | `/api/suppliers/{id}` | Admin, Staff | Get a supplier (Admin/Staff) |
| `PUT` | `/api/suppliers/{id}` | Admin, Staff | Update a supplier (Admin/Staff) |
| `DELETE` | `/api/suppliers/{id}` | Admin | Delete a supplier (Admin Only) |

## VNPay Logs

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/vnpay-logs` | Admin, Staff | List VNPay logs (Admin/Staff) |

## Email Templates

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/email-templates` | Admin | List email templates (Admin Only) |
| `GET` | `/api/email-templates/{slug}` | Admin | Get a template by slug (Admin Only) |
| `PUT` | `/api/email-templates/{slug}` | Admin | Update a template (Admin Only) |

## Returns

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/returns/upload-signature` | Signed in | Get a Cloudinary signature for direct upload |
| `POST` | `/api/returns/upload-evidence` | Signed in | Upload evidence through the server |
| `GET` | `/api/returns` | Admin, Staff | List return requests (Admin/Staff) |
| `GET` | `/api/returns/{id}` | Admin, Staff | Get a return request (Admin/Staff) |
| `PUT` | `/api/returns/{id}/approve` | Admin, Staff | Approve a return request (Admin/Staff) |
| `PUT` | `/api/returns/{id}/reject` | Admin, Staff | Reject a return request (Admin/Staff) |
| `POST` | `/api/returns/{id}/refund` | Admin, Staff | Record a refund (Admin/Staff) |
| `PUT` | `/api/returns/{id}/cancel` | Admin, Staff | Cancel a return request (Admin/Staff) |

## GRN

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/grn` | Admin, Staff | List goods receipts (Admin/Staff) |
| `POST` | `/api/grn` | Admin, Staff | Create a goods receipt (Admin/Staff) |
| `GET` | `/api/grn/{id}` | Admin, Staff | Get a goods receipt (Admin/Staff) |
| `PUT` | `/api/grn/{id}` | Admin, Staff | Update a DRAFT goods receipt (Admin/Staff) |
| `DELETE` | `/api/grn/{id}` | Admin | Delete a goods receipt (Admin Only) |
| `PUT` | `/api/grn/{id}/confirm` | Admin | Confirm a goods receipt (Admin Only) |
| `PUT` | `/api/grn/{id}/reject` | Admin | Reject a goods receipt (Admin Only) |
| `POST` | `/api/grn/bulk-import` | Admin | Import goods receipts from Excel (Admin Only) |

## Wishlist

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/wishlist` | Signed in | Get my wishlist |
| `POST` | `/api/wishlist/{productId}` | Signed in | Add a product to my wishlist |
| `DELETE` | `/api/wishlist/{productId}` | Signed in | Remove a product from my wishlist |

## Reviews

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/reviews/product/{productId}` | Public | List reviews of a product |
| `GET` | `/api/reviews` | Admin, Staff | List all reviews (Admin/Staff) |
| `POST` | `/api/reviews` | Signed in | Create a review |
| `PUT` | `/api/reviews/{id}` | Signed in | Update my review |
| `DELETE` | `/api/reviews/{id}` | Signed in | Delete a review |
| `POST` | `/api/reviews/{id}/report` | Signed in | Report a review |
| `PUT` | `/api/reviews/{id}/dismiss-report` | Admin | Dismiss a review report (Admin Only) |

## Banners

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/banners` | Public | List visible banners |
| `POST` | `/api/banners` | Admin | Create a banner (Admin Only) |
| `GET` | `/api/banners/all` | Admin | List all banners (Admin Only) |
| `PUT` | `/api/banners/{id}` | Admin | Update a banner (Admin Only) |
| `DELETE` | `/api/banners/{id}` | Admin | Delete a banner (Admin Only) |

## Settings

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/settings` | Admin | List all settings (Admin Only) |
| `GET` | `/api/settings/{key}` | Admin | Get a setting by key (Admin Only) |
| `PUT` | `/api/settings/{key}` | Admin | Create or update a setting (Admin Only) |
| `DELETE` | `/api/settings/{key}` | Admin | Delete a setting (Admin Only) |

## Audit Logs

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/audit-logs` | Admin, Staff | List audit logs (Admin/Staff) |

## Blog

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/blog` | Public | List published posts |
| `POST` | `/api/blog` | Admin, Staff | Create a post (Admin/Staff) |
| `GET` | `/api/blog/slug/{slug}` | Public | Get a published post |
| `GET` | `/api/blog/admin` | Admin, Staff | List all posts, drafts included (Admin/Staff) |
| `GET` | `/api/blog/admin/{id}` | Admin, Staff | Get a post by ID (Admin/Staff) |
| `PUT` | `/api/blog/{id}` | Admin, Staff | Update a post (Admin/Staff) |
| `DELETE` | `/api/blog/{id}` | Admin | Delete a post (Admin Only) |
