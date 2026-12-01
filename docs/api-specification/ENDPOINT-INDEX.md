# Linea Jewelry — Endpoint Index

> Bảng tổng hợp **160 endpoint** trên 26 module.

Để xem chi tiết từng endpoint (body, response, error case), mở file module tương ứng trong cùng thư mục.

## Bảng tổng

| # | Module | Method | Path | Quyền | Mô tả |
|---|---|---|---|---|---|
| 1 | Health | `GET` | `/health` | Public | Health check |
| 2 | Auth | `POST` | `/auth/signup` | Public | Đăng ký tài khoản mới |
| 3 | Auth | `POST` | `/auth/signin` | Public | Đăng nhập |
| 4 | Auth | `POST` | `/auth/logout` | Public | Đăng xuất |
| 5 | Auth | `POST` | `/auth/refresh-token` | Public | Làm mới access token |
| 6 | Auth | `POST` | `/auth/forgot-password` | Public | Quên mật khẩu — gửi email đặt lại |
| 7 | Auth | `POST` | `/auth/reset-password` | Public | Đặt lại mật khẩu bằng token |
| 8 | Auth | `POST` | `/auth/verify-email` | Public | Xác thực email bằng token |
| 9 | Auth | `POST` | `/auth/resend-verification-by-email` | Public | Gửi lại email xác thực (chưa đăng nhập) |
| 10 | Auth | `POST` | `/auth/resend-verification` | Authenticated | Gửi lại email xác thực (đã đăng nhập) |
| 11 | Auth | `GET` | `/auth/me` | Authenticated | Lấy thông tin profile hiện tại |
| 12 | Users | `PUT` | `/users/me` | Authenticated | Cập nhật profile của mình |
| 13 | Users | `PUT` | `/users/me/password` | Authenticated | Đổi mật khẩu |
| 14 | Users | `POST` | `/users/me/uploadAvatar` | Authenticated | Upload ảnh đại diện |
| 15 | Users | `GET` | `/users/me/addresses` | Authenticated | Danh sách địa chỉ của mình |
| 16 | Users | `POST` | `/users/me/addresses` | Authenticated | Thêm địa chỉ mới |
| 17 | Users | `PUT` | `/users/me/addresses/{id}` | Authenticated | Cập nhật địa chỉ |
| 18 | Users | `DELETE` | `/users/me/addresses/{id}` | Authenticated | Xoá địa chỉ |
| 19 | Users | `PUT` | `/users/me/addresses/{id}/default` | Authenticated | Đặt làm địa chỉ mặc định |
| 20 | Users | `GET` | `/users` | Admin/Staff | Danh sách user (Admin/Staff) |
| 21 | Users | `POST` | `/users` | Admin Only | Tạo user mới (Admin Only) |
| 22 | Users | `GET` | `/users/{id}` | Admin/Staff | Chi tiết user (Admin/Staff) |
| 23 | Users | `PUT` | `/users/{id}` | Admin Only | Cập nhật user (Admin Only) |
| 24 | Users | `DELETE` | `/users/{id}` | Admin Only | Vô hiệu hoá user (Admin Only) |
| 25 | Users | `GET` | `/users/{id}/analytics` | Admin Only | Phân tích khách hàng (Admin Only) |
| 26 | Categories | `GET` | `/categories` | Public | Danh sách danh mục (public) |
| 27 | Categories | `POST` | `/categories` | Admin/Staff | Tạo danh mục mới (Admin/Staff) |
| 28 | Categories | `GET` | `/categories/tree` | Public | Danh mục dạng cây phân cấp (public) |
| 29 | Categories | `GET` | `/categories/{id}` | Public | Chi tiết danh mục theo ID |
| 30 | Categories | `PUT` | `/categories/{id}` | Admin/Staff | Cập nhật danh mục (Admin/Staff) |
| 31 | Categories | `DELETE` | `/categories/{id}` | Admin Only | Xoá danh mục (Admin Only) |
| 32 | Products | `GET` | `/products/autocomplete` | Public | Gợi ý sản phẩm khi gõ thanh tìm kiếm (public) |
| 33 | Products | `GET` | `/products` | Public | Danh sách sản phẩm cho storefront (public) |
| 34 | Products | `POST` | `/products` | Admin/Staff | Tạo sản phẩm mới (Admin/Staff) |
| 35 | Products | `GET` | `/products/slug/{slug}` | Public | Chi tiết sản phẩm theo slug (public) |
| 36 | Products | `GET` | `/products/by-id/{id}` | Public | Lấy sản phẩm theo ID (giỏ hàng / wishlist) |
| 37 | Products | `GET` | `/products/related/{slug}` | Public | Sản phẩm liên quan (public) |
| 38 | Products | `GET` | `/products/admin` | Admin/Staff | Danh sách sản phẩm cho admin panel (Admin/Staff) |
| 39 | Products | `POST` | `/products/images/upload` | Admin/Staff | Upload 1 ảnh sản phẩm (Admin/Staff) |
| 40 | Products | `DELETE` | `/products/images` | Admin/Staff | Xoá ảnh sản phẩm (Admin/Staff) |
| 41 | Products | `PATCH` | `/products/bulk-status` | Admin Only | Cập nhật status hàng loạt (Admin Only) |
| 42 | Products | `GET` | `/products/{id}` | Admin/Staff | Chi tiết sản phẩm theo ID (Admin/Staff) |
| 43 | Products | `PUT` | `/products/{id}` | Admin/Staff | Cập nhật sản phẩm (Admin/Staff) |
| 44 | Products | `DELETE` | `/products/{id}` | Admin Only | Xoá sản phẩm (Admin Only — soft delete) |
| 45 | Product Variants | `GET` | `/products/{productId}/variants` | Public | Danh sách variants của 1 sản phẩm (public) |
| 46 | Product Variants | `GET` | `/products/{productId}/variants/admin` | Admin/Staff | Danh sách variants cho admin (Admin/Staff) |
| 47 | Product Variants | `POST` | `/products/{productId}/variants/generate` | Admin/Staff | Tự động sinh variants từ Material × Size (Admin/Staff) |
| 48 | Product Variants | `PUT` | `/products/{productId}/variants/{variantId}` | Admin/Staff | Cập nhật 1 variant (Admin/Staff) |
| 49 | Product Variants | `DELETE` | `/products/{productId}/variants/{variantId}` | Admin Only | Xoá 1 variant (Admin Only) |
| 50 | Product Variants | `DELETE` | `/products/{productId}/variants/bulk` | Admin Only | Xoá hàng loạt variants (Admin Only) |
| 51 | Materials | `GET` | `/materials/distinct` | Public | Danh sách chất liệu unique (public) |
| 52 | Materials | `GET` | `/materials` | Public | Danh sách chất liệu (public) |
| 53 | Materials | `POST` | `/materials` | Admin/Staff | Tạo chất liệu (Admin/Staff) |
| 54 | Materials | `GET` | `/materials/{id}` | Authenticated | Chi tiết chất liệu |
| 55 | Materials | `PUT` | `/materials/{id}` | Admin/Staff | Cập nhật chất liệu (Admin/Staff) |
| 56 | Materials | `DELETE` | `/materials/{id}` | Admin/Staff | Xoá chất liệu (Admin/Staff) |
| 57 | Sizes | `GET` | `/sizes` | Public | Danh sách kích cỡ (public) |
| 58 | Sizes | `POST` | `/sizes` | Admin/Staff | Tạo kích cỡ (Admin/Staff) |
| 59 | Sizes | `GET` | `/sizes/{id}` | Admin/Staff | Chi tiết kích cỡ (Admin/Staff) |
| 60 | Sizes | `PUT` | `/sizes/{id}` | Admin/Staff | Cập nhật kích cỡ (Admin/Staff) |
| 61 | Sizes | `DELETE` | `/sizes/{id}` | Admin/Staff | Xoá kích cỡ (Admin/Staff) |
| 62 | Cart | `GET` | `/cart` | Authenticated | Lấy giỏ hàng hiện tại |
| 63 | Cart | `POST` | `/cart` | Authenticated | Thêm sản phẩm vào giỏ |
| 64 | Cart | `DELETE` | `/cart` | Authenticated | Xoá toàn bộ giỏ hàng |
| 65 | Cart | `PUT` | `/cart/{productId}` | Authenticated | Cập nhật quantity của 1 SP trong giỏ |
| 66 | Cart | `DELETE` | `/cart/{productId}` | Authenticated | Xoá 1 SP khỏi giỏ |
| 67 | Wishlist | `GET` | `/wishlist` | Authenticated | Lấy wishlist của mình |
| 68 | Wishlist | `POST` | `/wishlist/{productId}` | Authenticated | Thêm sản phẩm vào wishlist |
| 69 | Wishlist | `DELETE` | `/wishlist/{productId}` | Authenticated | Xoá khỏi wishlist |
| 70 | Orders | `GET` | `/orders` | Admin/Staff | Danh sách đơn hàng (Admin/Staff) |
| 71 | Orders | `POST` | `/orders` | Public | Tạo đơn hàng (Authenticated hoặc Guest) |
| 72 | Orders | `GET` | `/orders/me` | Authenticated | Đơn hàng của tôi |
| 73 | Orders | `GET` | `/orders/me/{id}` | Authenticated | Chi tiết đơn hàng của tôi |
| 74 | Orders | `PUT` | `/orders/me/{id}/cancel` | Authenticated | Khách tự huỷ đơn (chỉ khi PENDING) |
| 75 | Orders | `POST` | `/orders/me/{id}/return` | Authenticated | Khách yêu cầu đổi trả |
| 76 | Orders | `GET` | `/orders/{id}` | Admin/Staff | Chi tiết đơn hàng (Admin/Staff) |
| 77 | Orders | `PUT` | `/orders/{id}/status` | Admin/Staff | Cập nhật trạng thái đơn (Admin/Staff) |
| 78 | Orders | `PUT` | `/orders/{id}/cancel` | Admin Only | Admin huỷ đơn (Admin Only) |
| 79 | Reviews | `GET` | `/reviews/product/{productId}` | Public | Danh sách review của 1 sản phẩm (public) |
| 80 | Reviews | `GET` | `/reviews` | Admin/Staff | Danh sách review toàn hệ thống (Admin/Staff) |
| 81 | Reviews | `POST` | `/reviews` | Authenticated | Tạo review cho sản phẩm đã mua |
| 82 | Reviews | `PUT` | `/reviews/{id}` | Authenticated | Cập nhật review của mình (trong 24h) |
| 83 | Reviews | `DELETE` | `/reviews/{id}` | Authenticated | Xoá review của mình |
| 84 | Reviews | `POST` | `/reviews/{id}/report` | Authenticated | Báo cáo review không phù hợp |
| 85 | Reviews | `PUT` | `/reviews/{id}/dismiss-report` | Admin Only | Bỏ qua báo cáo review (Admin Only) |
| 86 | Payments | `POST` | `/payments/vnpay/create-url` | Public | Tạo URL thanh toán VNPay |
| 87 | Payments | `GET` | `/payments/vnpay/ipn` | Public | IPN từ VNPay (server-to-server callback) |
| 88 | Payments | `GET` | `/payments/vnpay/verify-return` | Public | Verify return URL từ VNPay (browser callback) |
| 89 | Payments | `GET` | `/payments/vnpay/callback` | Public | Callback URL (alias của IPN) |
| 90 | Payments | `PUT` | `/payments/{orderId}/manual` | Admin/Staff | Manual update payment (Admin/Staff) |
| 91 | Payments | `GET` | `/payments/reconcile` | Admin Only | Đối soát thanh toán (Admin Only) |
| 92 | Payments | `PUT` | `/payments/{orderId}/confirm-refund` | Admin Only | Xác nhận hoàn tiền (Admin Only) |
| 93 | Notifications | `GET` | `/notifications` | Authenticated | Danh sách thông báo của tôi |
| 94 | Notifications | `PUT` | `/notifications/{id}/read` | Authenticated | Đánh dấu đã đọc 1 thông báo |
| 95 | Notifications | `PUT` | `/notifications/read-all` | Authenticated | Đánh dấu đã đọc tất cả |
| 96 | Notifications | `DELETE` | `/notifications/{id}` | Authenticated | Xoá 1 thông báo |
| 97 | Vouchers | `GET` | `/vouchers/public` | Public | Danh sách voucher public (public) |
| 98 | Vouchers | `POST` | `/vouchers/validate` | Public | Kiểm tra mã giảm giá ở checkout |
| 99 | Vouchers | `GET` | `/vouchers` | Admin Only | Danh sách voucher (Admin Only) |
| 100 | Vouchers | `POST` | `/vouchers` | Admin Only | Tạo voucher mới (Admin Only) |
| 101 | Vouchers | `GET` | `/vouchers/{id}` | Admin Only | Chi tiết voucher (Admin Only) |
| 102 | Vouchers | `PUT` | `/vouchers/{id}` | Admin Only | Cập nhật voucher (Admin Only) |
| 103 | Vouchers | `DELETE` | `/vouchers/{id}` | Admin Only | Xoá voucher (Admin Only) |
| 104 | Reports | `GET` | `/reports/dashboard` | Admin/Staff | KPI tổng quan dashboard |
| 105 | Reports | `GET` | `/reports/revenue` | Authenticated | Doanh thu theo tháng |
| 106 | Reports | `GET` | `/reports/revenue-comparison` | Authenticated | So sánh doanh thu kỳ này vs kỳ trước |
| 107 | Reports | `GET` | `/reports/revenue-by-category` | Authenticated | Doanh thu theo danh mục |
| 108 | Reports | `GET` | `/reports/orders-by-status` | Authenticated | Phân bổ đơn theo trạng thái |
| 109 | Reports | `GET` | `/reports/products-by-status` | Authenticated | Phân bổ sản phẩm theo trạng thái |
| 110 | Reports | `GET` | `/reports/products-by-category` | Authenticated | Phân bổ sản phẩm theo danh mục |
| 111 | Reports | `GET` | `/reports/top-selling` | Authenticated | Top sản phẩm bán chạy |
| 112 | Reports | `GET` | `/reports/customer-analytics` | Authenticated | Phân tích khách hàng (RFM, AOV, retention) |
| 113 | Reports | `GET` | `/reports/export` | Authenticated | Xuất báo cáo Excel |
| 114 | Inventory | `GET` | `/inventory/stats` | Authenticated | Thống kê tồn kho tổng quan |
| 115 | Inventory | `GET` | `/inventory` | Authenticated | Danh sách tồn kho sản phẩm |
| 116 | Inventory | `POST` | `/inventory` | Authenticated | Tạo giao dịch tồn kho (nhập/xuất/điều chỉnh) |
| 117 | Inventory | `GET` | `/inventory/transactions` | Authenticated | Lịch sử giao dịch tồn kho |
| 118 | Inventory | `GET` | `/inventory/low-stock` | Authenticated | Sản phẩm sắp hết hàng |
| 119 | Banners | `GET` | `/banners` | Public | Banner đang active (public) |
| 120 | Banners | `POST` | `/banners` | Admin Only | Tạo banner mới (Admin Only) |
| 121 | Banners | `GET` | `/banners/all` | Admin Only | Tất cả banner kể cả inactive (Admin Only) |
| 122 | Banners | `PUT` | `/banners/{id}` | Admin Only | Cập nhật banner (Admin Only) |
| 123 | Banners | `DELETE` | `/banners/{id}` | Admin Only | Xoá banner (Admin Only) |
| 124 | Settings | `GET` | `/settings` | Authenticated | Lấy tất cả settings |
| 125 | Settings | `GET` | `/settings/{key}` | Authenticated | Lấy 1 setting theo key |
| 126 | Settings | `PUT` | `/settings/{key}` | Authenticated | Upsert setting (tạo mới hoặc cập nhật) |
| 127 | Settings | `DELETE` | `/settings/{key}` | Authenticated | Xoá setting |
| 128 | Suppliers | `GET` | `/suppliers` | Admin/Staff | Danh sách nhà cung cấp (Admin/Staff) |
| 129 | Suppliers | `POST` | `/suppliers` | Admin/Staff | Tạo nhà cung cấp (Admin/Staff) |
| 130 | Suppliers | `GET` | `/suppliers/{id}` | Authenticated | Chi tiết nhà cung cấp |
| 131 | Suppliers | `PUT` | `/suppliers/{id}` | Admin/Staff | Cập nhật nhà cung cấp (Admin/Staff) |
| 132 | Suppliers | `DELETE` | `/suppliers/{id}` | Admin Only | Xoá nhà cung cấp (Admin Only) |
| 133 | Audit Logs | `GET` | `/audit-logs` | Authenticated | Danh sách nhật ký hoạt động |
| 134 | VNPay Logs | `GET` | `/vnpay-logs` | Authenticated | Danh sách log VNPay |
| 135 | Email Templates | `GET` | `/email-templates` | Authenticated | Danh sách email template |
| 136 | Email Templates | `GET` | `/email-templates/{slug}` | Authenticated | Chi tiết template theo slug |
| 137 | Email Templates | `PUT` | `/email-templates/{slug}` | Authenticated | Cập nhật template |
| 138 | Returns | `GET` | `/returns/upload-signature` | Authenticated | Lấy chữ ký Cloudinary để upload trực tiếp |
| 139 | Returns | `POST` | `/returns/upload-evidence` | Authenticated | Upload bằng chứng qua proxy (fallback) |
| 140 | Returns | `GET` | `/returns` | Admin/Staff | Danh sách yêu cầu đổi trả (Admin/Staff) |
| 141 | Returns | `GET` | `/returns/{id}` | Admin/Staff | Chi tiết yêu cầu đổi trả (Admin/Staff) |
| 142 | Returns | `PUT` | `/returns/{id}/approve` | Admin/Staff | Duyệt yêu cầu đổi trả (Admin/Staff) |
| 143 | Returns | `PUT` | `/returns/{id}/reject` | Admin/Staff | Từ chối yêu cầu đổi trả (Admin/Staff) |
| 144 | Returns | `POST` | `/returns/{id}/refund` | Admin/Staff | Xử lý hoàn tiền (Admin/Staff) |
| 145 | Returns | `PUT` | `/returns/{id}/cancel` | Admin/Staff | Huỷ yêu cầu đổi trả (Admin/Staff) |
| 146 | GRN | `GET` | `/grn` | Admin/Staff | Danh sách phiếu nhập (Admin/Staff) |
| 147 | GRN | `POST` | `/grn` | Admin/Staff | Tạo phiếu nhập (Admin/Staff) |
| 148 | GRN | `GET` | `/grn/{id}` | Authenticated | Chi tiết phiếu nhập |
| 149 | GRN | `PUT` | `/grn/{id}` | Authenticated | Cập nhật phiếu nhập (DRAFT only) |
| 150 | GRN | `DELETE` | `/grn/{id}` | Admin Only | Xoá phiếu nhập (Admin Only) |
| 151 | GRN | `PUT` | `/grn/{id}/confirm` | Admin Only | Xác nhận phiếu nhập (Admin Only) |
| 152 | GRN | `PUT` | `/grn/{id}/reject` | Admin Only | Từ chối phiếu nhập (Admin Only) |
| 153 | GRN | `POST` | `/grn/bulk-import` | Admin Only | Import nhiều phiếu nhập từ Excel (Admin Only) |
| 154 | Blog | `GET` | `/blog` | Public | Danh sách blog đã publish (public) |
| 155 | Blog | `POST` | `/blog` | Admin/Staff | Tạo bài viết (Admin/Staff) |
| 156 | Blog | `GET` | `/blog/slug/{slug}` | Public | Chi tiết bài viết theo slug (public) |
| 157 | Blog | `GET` | `/blog/admin` | Admin/Staff | Danh sách blog cho admin (kể cả draft) |
| 158 | Blog | `GET` | `/blog/admin/{id}` | Admin/Staff | Chi tiết blog cho admin theo ID |
| 159 | Blog | `PUT` | `/blog/{id}` | Admin/Staff | Cập nhật blog (Admin/Staff) |
| 160 | Blog | `DELETE` | `/blog/{id}` | Admin Only | Xoá blog (Admin Only) |

## Thống kê theo quyền

| Quyền | Số endpoint |
|---|---|
| Public | 32 |
| Authenticated | 59 |
| Admin/Staff | 41 |
| Admin Only | 28 |
