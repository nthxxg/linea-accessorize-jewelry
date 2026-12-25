# Endpoint index

161 endpoints in 26 groups. Generated from the Swagger document by `npm run docs:index` (in `backend/`). Do not edit by hand.

Request and response details are in Swagger: see [README.md](README.md). Summaries are in Vietnamese, like the rest of the Swagger document.

## Health

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/openapi.json` | Public | Tài liệu OpenAPI dạng JSON |

## Auth

| Method | Path | Access | Summary |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Public | Đăng ký tài khoản mới |
| `POST` | `/api/auth/signin` | Public | Đăng nhập |
| `POST` | `/api/auth/logout` | Public | Đăng xuất |
| `POST` | `/api/auth/refresh-token` | Public | Làm mới access token |
| `POST` | `/api/auth/forgot-password` | Public | Quên mật khẩu — gửi email đặt lại |
| `POST` | `/api/auth/reset-password` | Public | Đặt lại mật khẩu bằng token |
| `POST` | `/api/auth/verify-email` | Public | Xác thực email bằng token |
| `POST` | `/api/auth/resend-verification-by-email` | Public | Gửi lại email xác thực (chưa đăng nhập) |
| `POST` | `/api/auth/resend-verification` | Signed in | Gửi lại email xác thực (đã đăng nhập) |
| `GET` | `/api/auth/me` | Signed in | Lấy thông tin profile hiện tại |

## Users

| Method | Path | Access | Summary |
|---|---|---|---|
| `PUT` | `/api/users/me` | Signed in | Cập nhật profile của mình |
| `PUT` | `/api/users/me/password` | Signed in | Đổi mật khẩu |
| `POST` | `/api/users/me/uploadAvatar` | Signed in | Upload ảnh đại diện |
| `GET` | `/api/users/me/addresses` | Signed in | Danh sách địa chỉ của mình |
| `POST` | `/api/users/me/addresses` | Signed in | Thêm địa chỉ mới |
| `PUT` | `/api/users/me/addresses/{id}` | Signed in | Cập nhật địa chỉ |
| `DELETE` | `/api/users/me/addresses/{id}` | Signed in | Xoá địa chỉ |
| `PUT` | `/api/users/me/addresses/{id}/default` | Signed in | Đặt làm địa chỉ mặc định |
| `GET` | `/api/users` | Admin, Staff | Danh sách user (Admin/Staff) |
| `POST` | `/api/users` | Admin | Tạo user mới (Admin Only) |
| `GET` | `/api/users/{id}` | Admin, Staff | Chi tiết user (Admin/Staff) |
| `PUT` | `/api/users/{id}` | Admin | Cập nhật user (Admin Only) |
| `DELETE` | `/api/users/{id}` | Admin | Vô hiệu hoá user (Admin Only) |
| `GET` | `/api/users/{id}/analytics` | Admin | Phân tích khách hàng (Admin Only) |

## Categories

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/categories` | Public | Danh sách danh mục (public) |
| `POST` | `/api/categories` | Admin, Staff | Tạo danh mục mới (Admin/Staff) |
| `GET` | `/api/categories/tree` | Public | Danh mục dạng cây phân cấp (public) |
| `GET` | `/api/categories/{id}` | Public | Chi tiết danh mục theo ID |
| `PUT` | `/api/categories/{id}` | Admin, Staff | Cập nhật danh mục (Admin/Staff) |
| `DELETE` | `/api/categories/{id}` | Admin | Xoá danh mục (Admin Only) |

## Products

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/products/autocomplete` | Public | Gợi ý sản phẩm khi gõ thanh tìm kiếm (public) |
| `GET` | `/api/products` | Public | Danh sách sản phẩm cho storefront (public) |
| `POST` | `/api/products` | Admin, Staff | Tạo sản phẩm mới (Admin/Staff) |
| `GET` | `/api/products/slug/{slug}` | Public | Chi tiết sản phẩm theo slug (public) |
| `GET` | `/api/products/by-id/{id}` | Public | Lấy sản phẩm theo ID (giỏ hàng / wishlist) |
| `GET` | `/api/products/related/{slug}` | Public | Sản phẩm liên quan (public) |
| `GET` | `/api/products/admin` | Admin, Staff | Danh sách sản phẩm cho admin panel (Admin/Staff) |
| `POST` | `/api/products/images/upload` | Admin, Staff | Upload 1 ảnh sản phẩm (Admin/Staff) |
| `DELETE` | `/api/products/images` | Admin, Staff | Xoá ảnh sản phẩm (Admin/Staff) |
| `PATCH` | `/api/products/bulk-status` | Admin | Cập nhật status hàng loạt (Admin Only) |
| `GET` | `/api/products/{id}` | Admin, Staff | Chi tiết sản phẩm theo ID (Admin/Staff) |
| `PUT` | `/api/products/{id}` | Admin, Staff | Cập nhật sản phẩm (Admin/Staff) |
| `DELETE` | `/api/products/{id}` | Admin | Xoá sản phẩm (Admin Only) |

## Product Variants

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/products/{productId}/variants` | Public | Danh sách variants của 1 sản phẩm (public) |
| `GET` | `/api/products/{productId}/variants/admin` | Admin, Staff | Danh sách variants cho admin (Admin/Staff) |
| `POST` | `/api/products/{productId}/variants/generate` | Admin, Staff | Tự động sinh variants từ Material × Size (Admin/Staff) |
| `PUT` | `/api/products/{productId}/variants/{variantId}` | Admin, Staff | Cập nhật 1 variant (Admin/Staff) |
| `DELETE` | `/api/products/{productId}/variants/{variantId}` | Admin | Xoá 1 variant (Admin Only) |
| `DELETE` | `/api/products/{productId}/variants/bulk` | Admin | Xoá hàng loạt variants (Admin Only) |

## Materials

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/materials/distinct` | Public | Danh sách chất liệu unique (public) |
| `GET` | `/api/materials` | Public | Danh sách chất liệu (public) |
| `POST` | `/api/materials` | Admin, Staff | Tạo chất liệu (Admin/Staff) |
| `GET` | `/api/materials/{id}` | Admin, Staff | Chi tiết chất liệu (Admin/Staff) |
| `PUT` | `/api/materials/{id}` | Admin, Staff | Cập nhật chất liệu (Admin/Staff) |
| `DELETE` | `/api/materials/{id}` | Admin, Staff | Xoá chất liệu (Admin/Staff) |

## Sizes

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/sizes` | Public | Danh sách kích cỡ (public) |
| `POST` | `/api/sizes` | Admin, Staff | Tạo kích cỡ (Admin/Staff) |
| `GET` | `/api/sizes/{id}` | Admin, Staff | Chi tiết kích cỡ (Admin/Staff) |
| `PUT` | `/api/sizes/{id}` | Admin, Staff | Cập nhật kích cỡ (Admin/Staff) |
| `DELETE` | `/api/sizes/{id}` | Admin, Staff | Xoá kích cỡ (Admin/Staff) |

## Cart

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/cart` | Signed in | Lấy giỏ hàng hiện tại |
| `POST` | `/api/cart` | Signed in | Thêm sản phẩm vào giỏ |
| `DELETE` | `/api/cart` | Signed in | Xoá toàn bộ giỏ hàng |
| `PUT` | `/api/cart/{productId}` | Signed in | Cập nhật quantity của 1 SP trong giỏ |
| `DELETE` | `/api/cart/{productId}` | Signed in | Xoá 1 SP khỏi giỏ |

## Orders

| Method | Path | Access | Summary |
|---|---|---|---|
| `POST` | `/api/orders` | Public | Tạo đơn hàng (Authenticated hoặc Guest) |
| `GET` | `/api/orders` | Admin, Staff | Danh sách đơn hàng (Admin/Staff) |
| `GET` | `/api/orders/me` | Signed in | Đơn hàng của tôi |
| `GET` | `/api/orders/me/{id}` | Signed in | Chi tiết đơn hàng của tôi |
| `PUT` | `/api/orders/me/{id}/cancel` | Signed in | Khách tự huỷ đơn (khi PENDING, CONFIRMED hoặc PACKAGING) |
| `POST` | `/api/orders/me/{id}/return` | Signed in | Khách yêu cầu đổi trả |
| `GET` | `/api/orders/{id}` | Admin, Staff | Chi tiết đơn hàng (Admin/Staff) |
| `PUT` | `/api/orders/{id}/status` | Admin, Staff | Cập nhật trạng thái đơn (Admin/Staff) |
| `PUT` | `/api/orders/{id}/cancel` | Admin | Admin huỷ đơn (Admin Only) |

## Payments

| Method | Path | Access | Summary |
|---|---|---|---|
| `POST` | `/api/payments/vnpay/create-url` | Public | Tạo URL thanh toán VNPay |
| `GET` | `/api/payments/vnpay/ipn` | Public | IPN từ VNPay (server-to-server callback) |
| `GET` | `/api/payments/vnpay/verify-return` | Public | Verify return URL từ VNPay (browser callback) |
| `GET` | `/api/payments/vnpay/callback` | Public | Callback URL (alias của IPN) |
| `PUT` | `/api/payments/{orderId}/manual` | Admin, Staff | Manual update payment (Admin/Staff) |
| `GET` | `/api/payments/reconcile` | Admin | Đối soát thanh toán (Admin Only) |
| `PUT` | `/api/payments/{orderId}/confirm-refund` | Admin | Xác nhận hoàn tiền (Admin Only) |

## Notifications

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/notifications` | Signed in | Danh sách thông báo của tôi |
| `PUT` | `/api/notifications/{id}/read` | Signed in | Đánh dấu đã đọc 1 thông báo |
| `PUT` | `/api/notifications/read-all` | Signed in | Đánh dấu đã đọc tất cả |
| `DELETE` | `/api/notifications/{id}` | Signed in | Xoá 1 thông báo |

## Vouchers

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/vouchers/public` | Public | Danh sách voucher public (public) |
| `POST` | `/api/vouchers/validate` | Public | Kiểm tra mã giảm giá ở checkout |
| `GET` | `/api/vouchers` | Admin | Danh sách voucher (Admin Only) |
| `POST` | `/api/vouchers` | Admin | Tạo voucher mới (Admin Only) |
| `GET` | `/api/vouchers/{id}` | Admin | Chi tiết voucher (Admin Only) |
| `PUT` | `/api/vouchers/{id}` | Admin | Cập nhật voucher (Admin Only) |
| `DELETE` | `/api/vouchers/{id}` | Admin | Xoá voucher (Admin Only) |

## Reports

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/reports/dashboard` | Admin, Staff | KPI tổng quan dashboard (Admin/Staff) |
| `GET` | `/api/reports/revenue` | Admin, Staff | Doanh thu theo tháng (Admin/Staff) |
| `GET` | `/api/reports/revenue-comparison` | Admin, Staff | So sánh doanh thu kỳ này vs kỳ trước (Admin/Staff) |
| `GET` | `/api/reports/revenue-by-category` | Admin, Staff | Doanh thu theo danh mục (Admin/Staff) |
| `GET` | `/api/reports/orders-by-status` | Admin, Staff | Phân bổ đơn theo trạng thái (Admin/Staff) |
| `GET` | `/api/reports/products-by-status` | Admin, Staff | Phân bổ sản phẩm theo trạng thái (Admin/Staff) |
| `GET` | `/api/reports/products-by-category` | Admin, Staff | Phân bổ sản phẩm theo danh mục (Admin/Staff) |
| `GET` | `/api/reports/top-selling` | Admin, Staff | Top sản phẩm bán chạy (Admin/Staff) |
| `GET` | `/api/reports/customer-analytics` | Admin, Staff | Phân tích khách hàng (RFM, AOV, retention) (Admin/Staff) |
| `GET` | `/api/reports/export` | Admin, Staff | Xuất báo cáo Excel (Admin/Staff) |

## Inventory

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/inventory/stats` | Admin, Staff | Thống kê tồn kho tổng quan (Admin/Staff) |
| `GET` | `/api/inventory` | Admin, Staff | Danh sách tồn kho sản phẩm (Admin/Staff) |
| `POST` | `/api/inventory` | Admin, Staff | Tạo giao dịch tồn kho (nhập/xuất/điều chỉnh) (Admin/Staff) |
| `GET` | `/api/inventory/transactions` | Admin, Staff | Lịch sử giao dịch tồn kho (Admin/Staff) |
| `GET` | `/api/inventory/low-stock` | Admin, Staff | Sản phẩm sắp hết hàng (Admin/Staff) |

## Suppliers

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/suppliers` | Admin, Staff | Danh sách nhà cung cấp (Admin/Staff) |
| `POST` | `/api/suppliers` | Admin, Staff | Tạo nhà cung cấp (Admin/Staff) |
| `GET` | `/api/suppliers/{id}` | Admin, Staff | Chi tiết nhà cung cấp (Admin/Staff) |
| `PUT` | `/api/suppliers/{id}` | Admin, Staff | Cập nhật nhà cung cấp (Admin/Staff) |
| `DELETE` | `/api/suppliers/{id}` | Admin | Xoá nhà cung cấp (Admin Only) |

## VNPay Logs

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/vnpay-logs` | Admin, Staff | Danh sách log VNPay (Admin/Staff) |

## Email Templates

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/email-templates` | Admin | Danh sách email template (Admin Only) |
| `GET` | `/api/email-templates/{slug}` | Admin | Chi tiết template theo slug (Admin Only) |
| `PUT` | `/api/email-templates/{slug}` | Admin | Cập nhật template (Admin Only) |

## Returns

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/returns/upload-signature` | Signed in | Lấy chữ ký Cloudinary để upload trực tiếp |
| `POST` | `/api/returns/upload-evidence` | Signed in | Upload bằng chứng qua proxy (fallback) |
| `GET` | `/api/returns` | Admin, Staff | Danh sách yêu cầu đổi trả (Admin/Staff) |
| `GET` | `/api/returns/{id}` | Admin, Staff | Chi tiết yêu cầu đổi trả (Admin/Staff) |
| `PUT` | `/api/returns/{id}/approve` | Admin, Staff | Duyệt yêu cầu đổi trả (Admin/Staff) |
| `PUT` | `/api/returns/{id}/reject` | Admin, Staff | Từ chối yêu cầu đổi trả (Admin/Staff) |
| `POST` | `/api/returns/{id}/refund` | Admin, Staff | Xử lý hoàn tiền (Admin/Staff) |
| `PUT` | `/api/returns/{id}/cancel` | Admin, Staff | Huỷ yêu cầu đổi trả (Admin/Staff) |

## GRN

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/grn` | Admin, Staff | Danh sách phiếu nhập (Admin/Staff) |
| `POST` | `/api/grn` | Admin, Staff | Tạo phiếu nhập (Admin/Staff) |
| `GET` | `/api/grn/{id}` | Admin, Staff | Chi tiết phiếu nhập (Admin/Staff) |
| `PUT` | `/api/grn/{id}` | Admin, Staff | Cập nhật phiếu nhập DRAFT (Admin/Staff) |
| `DELETE` | `/api/grn/{id}` | Admin | Xoá phiếu nhập (Admin Only) |
| `PUT` | `/api/grn/{id}/confirm` | Admin | Xác nhận phiếu nhập (Admin Only) |
| `PUT` | `/api/grn/{id}/reject` | Admin | Từ chối phiếu nhập (Admin Only) |
| `POST` | `/api/grn/bulk-import` | Admin | Import nhiều phiếu nhập từ Excel (Admin Only) |

## Wishlist

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/wishlist` | Signed in | Danh sách yêu thích của tôi |
| `POST` | `/api/wishlist/{productId}` | Signed in | Thêm sản phẩm vào danh sách yêu thích |
| `DELETE` | `/api/wishlist/{productId}` | Signed in | Bỏ sản phẩm khỏi danh sách yêu thích |

## Reviews

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/reviews/product/{productId}` | Public | Đánh giá của một sản phẩm (public) |
| `GET` | `/api/reviews` | Admin, Staff | Danh sách mọi đánh giá (Admin/Staff) |
| `POST` | `/api/reviews` | Signed in | Tạo đánh giá |
| `PUT` | `/api/reviews/{id}` | Signed in | Sửa đánh giá của mình |
| `DELETE` | `/api/reviews/{id}` | Signed in | Xoá đánh giá |
| `POST` | `/api/reviews/{id}/report` | Signed in | Báo cáo đánh giá |
| `PUT` | `/api/reviews/{id}/dismiss-report` | Admin | Bỏ qua báo cáo đánh giá (Admin Only) |

## Banners

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/banners` | Public | Banner đang hiển thị (public) |
| `POST` | `/api/banners` | Admin | Tạo banner (Admin Only) |
| `GET` | `/api/banners/all` | Admin | Mọi banner (Admin Only) |
| `PUT` | `/api/banners/{id}` | Admin | Cập nhật banner (Admin Only) |
| `DELETE` | `/api/banners/{id}` | Admin | Xoá banner (Admin Only) |

## Settings

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/settings` | Admin | Mọi cài đặt (Admin Only) |
| `GET` | `/api/settings/{key}` | Admin | Một cài đặt theo key (Admin Only) |
| `PUT` | `/api/settings/{key}` | Admin | Tạo hoặc cập nhật cài đặt (Admin Only) |
| `DELETE` | `/api/settings/{key}` | Admin | Xoá cài đặt (Admin Only) |

## Audit Logs

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/audit-logs` | Admin, Staff | Danh sách nhật ký (Admin/Staff) |

## Blog

| Method | Path | Access | Summary |
|---|---|---|---|
| `GET` | `/api/blog` | Public | Bài viết đã đăng (public) |
| `POST` | `/api/blog` | Admin, Staff | Tạo bài viết (Admin/Staff) |
| `GET` | `/api/blog/slug/{slug}` | Public | Chi tiết bài viết đã đăng (public) |
| `GET` | `/api/blog/admin` | Admin, Staff | Mọi bài viết, kể cả bản nháp (Admin/Staff) |
| `GET` | `/api/blog/admin/{id}` | Admin, Staff | Chi tiết bài viết theo id (Admin/Staff) |
| `PUT` | `/api/blog/{id}` | Admin, Staff | Cập nhật bài viết (Admin/Staff) |
| `DELETE` | `/api/blog/{id}` | Admin | Xoá bài viết (Admin Only) |
