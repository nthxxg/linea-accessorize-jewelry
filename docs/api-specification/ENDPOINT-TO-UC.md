# Endpoint → Use Case Mapping

> Bảng tra ngược: với mỗi endpoint biết được thuộc UC nào. Đối ứng với [UC-ENDPOINT-MAPPING.md](./UC-ENDPOINT-MAPPING.md).

**Tổng:** 160 endpoint trên 26 module.

## Health (1 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/health` | **UC32** Health check | Health check |

## Auth (10 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `POST` | `/auth/signup` | **UC01** Đăng ký tài khoản | Đăng ký tài khoản mới |
| `POST` | `/auth/signin` | **UC02** Đăng nhập | Đăng nhập |
| `POST` | `/auth/logout` | **UC02** Đăng nhập | Đăng xuất |
| `POST` | `/auth/refresh-token` | **UC02** Đăng nhập | Làm mới access token |
| `POST` | `/auth/forgot-password` | **UC02** Đăng nhập | Quên mật khẩu — gửi email đặt lại |
| `POST` | `/auth/reset-password` | **UC02** Đăng nhập | Đặt lại mật khẩu bằng token |
| `POST` | `/auth/verify-email` | **UC01** Đăng ký tài khoản | Xác thực email bằng token |
| `POST` | `/auth/resend-verification-by-email` | **UC01** Đăng ký tài khoản | Gửi lại email xác thực (chưa đăng nhập) |
| `POST` | `/auth/resend-verification` | **UC02** Đăng nhập | Gửi lại email xác thực (đã đăng nhập) |
| `GET` | `/auth/me` | **UC02** Đăng nhập | Lấy thông tin profile hiện tại |

## Users (14 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `PUT` | `/users/me` | **UC14** Hồ sơ cá nhân | Cập nhật profile của mình |
| `PUT` | `/users/me/password` | **UC14** Hồ sơ cá nhân | Đổi mật khẩu |
| `POST` | `/users/me/uploadAvatar` | **UC14** Hồ sơ cá nhân | Upload ảnh đại diện |
| `GET` | `/users/me/addresses` | **UC11** Địa chỉ giao hàng | Danh sách địa chỉ của mình |
| `POST` | `/users/me/addresses` | **UC11** Địa chỉ giao hàng | Thêm địa chỉ mới |
| `PUT` | `/users/me/addresses/{id}` | **UC11** Địa chỉ giao hàng | Cập nhật địa chỉ |
| `DELETE` | `/users/me/addresses/{id}` | **UC11** Địa chỉ giao hàng | Xoá địa chỉ |
| `PUT` | `/users/me/addresses/{id}/default` | **UC11** Địa chỉ giao hàng | Đặt làm địa chỉ mặc định |
| `GET` | `/users` | **UC20** Quản lý tài khoản | Danh sách user (Admin/Staff) |
| `POST` | `/users` | **UC20** Quản lý tài khoản | Tạo user mới (Admin Only) |
| `GET` | `/users/{id}` | **UC20** Quản lý tài khoản | Chi tiết user (Admin/Staff) |
| `PUT` | `/users/{id}` | **UC20** Quản lý tài khoản | Cập nhật user (Admin Only) |
| `DELETE` | `/users/{id}` | **UC20** Quản lý tài khoản | Vô hiệu hoá user (Admin Only) |
| `GET` | `/users/{id}/analytics` | **UC20** Quản lý tài khoản | Phân tích khách hàng (Admin Only) |

## Categories (6 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/categories` | **UC03** Xem sản phẩm | Danh sách danh mục (public) |
| `POST` | `/categories` | **UC23** Quản lý danh mục | Tạo danh mục mới (Admin/Staff) |
| `GET` | `/categories/tree` | **UC03** Xem sản phẩm | Danh mục dạng cây phân cấp (public) |
| `GET` | `/categories/{id}` | **UC03** Xem sản phẩm | Chi tiết danh mục theo ID |
| `PUT` | `/categories/{id}` | **UC23** Quản lý danh mục | Cập nhật danh mục (Admin/Staff) |
| `DELETE` | `/categories/{id}` | **UC23** Quản lý danh mục | Xoá danh mục (Admin Only) |

## Products (13 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/products/autocomplete` | **UC04** Tìm kiếm & lọc | Gợi ý sản phẩm khi gõ thanh tìm kiếm (public) |
| `GET` | `/products` | **UC03** Xem sản phẩm, **UC04** Tìm kiếm & lọc | Danh sách sản phẩm cho storefront (public) |
| `POST` | `/products` | **UC15** Quản lý sản phẩm | Tạo sản phẩm mới (Admin/Staff) |
| `GET` | `/products/slug/{slug}` | **UC03** Xem sản phẩm | Chi tiết sản phẩm theo slug (public) |
| `GET` | `/products/by-id/{id}` | **UC03** Xem sản phẩm, **UC05** Giỏ hàng & yêu thích | Lấy sản phẩm theo ID (giỏ hàng / wishlist) |
| `GET` | `/products/related/{slug}` | **UC03** Xem sản phẩm | Sản phẩm liên quan (public) |
| `GET` | `/products/admin` | **UC15** Quản lý sản phẩm | Danh sách sản phẩm cho admin panel (Admin/Staff) |
| `POST` | `/products/images/upload` | **UC15** Quản lý sản phẩm | Upload 1 ảnh sản phẩm (Admin/Staff) |
| `DELETE` | `/products/images` | **UC15** Quản lý sản phẩm | Xoá ảnh sản phẩm (Admin/Staff) |
| `PATCH` | `/products/bulk-status` | **UC15** Quản lý sản phẩm | Cập nhật status hàng loạt (Admin Only) |
| `GET` | `/products/{id}` | **UC15** Quản lý sản phẩm | Chi tiết sản phẩm theo ID (Admin/Staff) |
| `PUT` | `/products/{id}` | **UC15** Quản lý sản phẩm | Cập nhật sản phẩm (Admin/Staff) |
| `DELETE` | `/products/{id}` | **UC15** Quản lý sản phẩm | Xoá sản phẩm (Admin Only — soft delete) |

## Product Variants (6 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/products/{productId}/variants` | **UC03** Xem sản phẩm | Danh sách variants của 1 sản phẩm (public) |
| `GET` | `/products/{productId}/variants/admin` | **UC15** Quản lý sản phẩm | Danh sách variants cho admin (Admin/Staff) |
| `POST` | `/products/{productId}/variants/generate` | **UC15** Quản lý sản phẩm | Tự động sinh variants từ Material × Size (Admin/Staff) |
| `PUT` | `/products/{productId}/variants/{variantId}` | **UC15** Quản lý sản phẩm | Cập nhật 1 variant (Admin/Staff) |
| `DELETE` | `/products/{productId}/variants/{variantId}` | **UC15** Quản lý sản phẩm | Xoá 1 variant (Admin Only) |
| `DELETE` | `/products/{productId}/variants/bulk` | **UC15** Quản lý sản phẩm | Xoá hàng loạt variants (Admin Only) |

## Materials (6 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/materials/distinct` | **UC03** Xem sản phẩm, **UC04** Tìm kiếm & lọc | Danh sách chất liệu unique (public) |
| `GET` | `/materials` | **UC03** Xem sản phẩm | Danh sách chất liệu (public) |
| `POST` | `/materials` | **UC26** Quản lý material/size | Tạo chất liệu (Admin/Staff) |
| `GET` | `/materials/{id}` | **UC26** Quản lý material/size | Chi tiết chất liệu |
| `PUT` | `/materials/{id}` | **UC26** Quản lý material/size | Cập nhật chất liệu (Admin/Staff) |
| `DELETE` | `/materials/{id}` | **UC26** Quản lý material/size | Xoá chất liệu (Admin/Staff) |

## Sizes (5 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/sizes` | **UC03** Xem sản phẩm | Danh sách kích cỡ (public) |
| `POST` | `/sizes` | **UC26** Quản lý material/size | Tạo kích cỡ (Admin/Staff) |
| `GET` | `/sizes/{id}` | **UC26** Quản lý material/size | Chi tiết kích cỡ (Admin/Staff) |
| `PUT` | `/sizes/{id}` | **UC26** Quản lý material/size | Cập nhật kích cỡ (Admin/Staff) |
| `DELETE` | `/sizes/{id}` | **UC26** Quản lý material/size | Xoá kích cỡ (Admin/Staff) |

## Cart (5 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/cart` | **UC05** Giỏ hàng & yêu thích | Lấy giỏ hàng hiện tại |
| `POST` | `/cart` | **UC05** Giỏ hàng & yêu thích | Thêm sản phẩm vào giỏ |
| `DELETE` | `/cart` | **UC05** Giỏ hàng & yêu thích | Xoá toàn bộ giỏ hàng |
| `PUT` | `/cart/{productId}` | **UC05** Giỏ hàng & yêu thích | Cập nhật quantity của 1 SP trong giỏ |
| `DELETE` | `/cart/{productId}` | **UC05** Giỏ hàng & yêu thích | Xoá 1 SP khỏi giỏ |

## Wishlist (3 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/wishlist` | **UC05** Giỏ hàng & yêu thích | Lấy wishlist của mình |
| `POST` | `/wishlist/{productId}` | **UC05** Giỏ hàng & yêu thích | Thêm sản phẩm vào wishlist |
| `DELETE` | `/wishlist/{productId}` | **UC05** Giỏ hàng & yêu thích | Xoá khỏi wishlist |

## Orders (9 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `POST` | `/orders` | **UC06** Đặt hàng | Tạo đơn hàng (Authenticated hoặc Guest) |
| `GET` | `/orders` | **UC16** Quản lý đơn hàng | Danh sách đơn hàng (Admin/Staff) |
| `GET` | `/orders/me` | **UC08** Đơn hàng cá nhân | Đơn hàng của tôi |
| `GET` | `/orders/me/{id}` | **UC08** Đơn hàng cá nhân | Chi tiết đơn hàng của tôi |
| `PUT` | `/orders/me/{id}/cancel` | **UC08** Đơn hàng cá nhân | Khách tự huỷ đơn (chỉ khi PENDING) |
| `POST` | `/orders/me/{id}/return` | **UC12** Đổi/trả hàng (KH) | Khách yêu cầu đổi trả |
| `GET` | `/orders/{id}` | **UC16** Quản lý đơn hàng | Chi tiết đơn hàng (Admin/Staff) |
| `PUT` | `/orders/{id}/status` | **UC16** Quản lý đơn hàng | Cập nhật trạng thái đơn (Admin/Staff) |
| `PUT` | `/orders/{id}/cancel` | **UC16** Quản lý đơn hàng | Admin huỷ đơn (Admin Only) |

## Reviews (7 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/reviews/product/{productId}` | **UC03** Xem sản phẩm, **UC09** Đánh giá sản phẩm | Danh sách review của 1 sản phẩm (public) |
| `GET` | `/reviews` | **UC15** Quản lý sản phẩm | Danh sách review toàn hệ thống (Admin/Staff) |
| `POST` | `/reviews` | **UC09** Đánh giá sản phẩm | Tạo review cho sản phẩm đã mua |
| `PUT` | `/reviews/{id}` | **UC09** Đánh giá sản phẩm | Cập nhật review của mình (trong 24h) |
| `DELETE` | `/reviews/{id}` | **UC09** Đánh giá sản phẩm | Xoá review của mình |
| `POST` | `/reviews/{id}/report` | **UC09** Đánh giá sản phẩm | Báo cáo review không phù hợp |
| `PUT` | `/reviews/{id}/dismiss-report` | **UC15** Quản lý sản phẩm | Bỏ qua báo cáo review (Admin Only) |

## Payments (7 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `POST` | `/payments/vnpay/create-url` | **UC07** Thanh toán VNPay, **UC06** Đặt hàng | Tạo URL thanh toán VNPay |
| `GET` | `/payments/vnpay/ipn` | **UC07** Thanh toán VNPay, **UC33** VNPay callback | IPN từ VNPay (server-to-server callback) |
| `GET` | `/payments/vnpay/verify-return` | **UC07** Thanh toán VNPay | Verify return URL từ VNPay (browser callback) |
| `GET` | `/payments/vnpay/callback` | **UC07** Thanh toán VNPay, **UC33** VNPay callback | Callback URL (alias của IPN) |
| `PUT` | `/payments/{orderId}/manual` | **UC30** Đối soát thanh toán | Manual update payment (Admin/Staff) |
| `GET` | `/payments/reconcile` | **UC30** Đối soát thanh toán | Đối soát thanh toán (Admin Only) |
| `PUT` | `/payments/{orderId}/confirm-refund` | **UC30** Đối soát thanh toán | Xác nhận hoàn tiền (Admin Only) |

## Notifications (4 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/notifications` | **UC13** Thông báo cá nhân | Danh sách thông báo của tôi |
| `PUT` | `/notifications/{id}/read` | **UC13** Thông báo cá nhân | Đánh dấu đã đọc 1 thông báo |
| `PUT` | `/notifications/read-all` | **UC13** Thông báo cá nhân | Đánh dấu đã đọc tất cả |
| `DELETE` | `/notifications/{id}` | **UC13** Thông báo cá nhân | Xoá 1 thông báo |

## Vouchers (7 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/vouchers/public` | **UC10** Mã khuyến mãi (sử dụng) | Danh sách voucher public (public) |
| `POST` | `/vouchers/validate` | **UC10** Mã khuyến mãi (sử dụng), **UC06** Đặt hàng | Kiểm tra mã giảm giá ở checkout |
| `GET` | `/vouchers` | **UC21** Quản lý voucher | Danh sách voucher (Admin Only) |
| `POST` | `/vouchers` | **UC21** Quản lý voucher | Tạo voucher mới (Admin Only) |
| `GET` | `/vouchers/{id}` | **UC21** Quản lý voucher | Chi tiết voucher (Admin Only) |
| `PUT` | `/vouchers/{id}` | **UC21** Quản lý voucher | Cập nhật voucher (Admin Only) |
| `DELETE` | `/vouchers/{id}` | **UC21** Quản lý voucher | Xoá voucher (Admin Only) |

## Reports (10 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/reports/dashboard` | **UC22** Báo cáo thống kê | KPI tổng quan dashboard |
| `GET` | `/reports/revenue` | **UC22** Báo cáo thống kê | Doanh thu theo tháng |
| `GET` | `/reports/revenue-comparison` | **UC22** Báo cáo thống kê | So sánh doanh thu kỳ này vs kỳ trước |
| `GET` | `/reports/revenue-by-category` | **UC22** Báo cáo thống kê | Doanh thu theo danh mục |
| `GET` | `/reports/orders-by-status` | **UC22** Báo cáo thống kê | Phân bổ đơn theo trạng thái |
| `GET` | `/reports/products-by-status` | **UC22** Báo cáo thống kê | Phân bổ sản phẩm theo trạng thái |
| `GET` | `/reports/products-by-category` | **UC22** Báo cáo thống kê | Phân bổ sản phẩm theo danh mục |
| `GET` | `/reports/top-selling` | **UC22** Báo cáo thống kê | Top sản phẩm bán chạy |
| `GET` | `/reports/customer-analytics` | **UC22** Báo cáo thống kê | Phân tích khách hàng (RFM, AOV, retention) |
| `GET` | `/reports/export` | **UC22** Báo cáo thống kê | Xuất báo cáo Excel |

## Inventory (5 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/inventory/stats` | **UC17** Quản lý tồn kho | Thống kê tồn kho tổng quan |
| `GET` | `/inventory` | **UC17** Quản lý tồn kho | Danh sách tồn kho sản phẩm |
| `POST` | `/inventory` | **UC17** Quản lý tồn kho | Tạo giao dịch tồn kho (nhập/xuất/điều chỉnh) |
| `GET` | `/inventory/transactions` | **UC17** Quản lý tồn kho | Lịch sử giao dịch tồn kho |
| `GET` | `/inventory/low-stock` | **UC17** Quản lý tồn kho | Sản phẩm sắp hết hàng |

## Banners (5 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/banners` | **UC03** Xem sản phẩm | Banner đang active (public) |
| `POST` | `/banners` | **UC24** Quản lý banner | Tạo banner mới (Admin Only) |
| `GET` | `/banners/all` | **UC24** Quản lý banner | Tất cả banner kể cả inactive (Admin Only) |
| `PUT` | `/banners/{id}` | **UC24** Quản lý banner | Cập nhật banner (Admin Only) |
| `DELETE` | `/banners/{id}` | **UC24** Quản lý banner | Xoá banner (Admin Only) |

## Settings (4 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/settings` | **UC28** System settings | Lấy tất cả settings |
| `GET` | `/settings/{key}` | **UC28** System settings | Lấy 1 setting theo key |
| `PUT` | `/settings/{key}` | **UC28** System settings | Upsert setting (tạo mới hoặc cập nhật) |
| `DELETE` | `/settings/{key}` | **UC28** System settings | Xoá setting |

## Suppliers (5 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/suppliers` | **UC19** Nhà cung cấp | Danh sách nhà cung cấp (Admin/Staff) |
| `POST` | `/suppliers` | **UC19** Nhà cung cấp | Tạo nhà cung cấp (Admin/Staff) |
| `GET` | `/suppliers/{id}` | **UC19** Nhà cung cấp | Chi tiết nhà cung cấp |
| `PUT` | `/suppliers/{id}` | **UC19** Nhà cung cấp | Cập nhật nhà cung cấp (Admin/Staff) |
| `DELETE` | `/suppliers/{id}` | **UC19** Nhà cung cấp | Xoá nhà cung cấp (Admin Only) |

## Audit Logs (1 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/audit-logs` | **UC29** Nhật ký hoạt động | Danh sách nhật ký hoạt động |

## VNPay Logs (1 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/vnpay-logs` | **UC29** Nhật ký hoạt động | Danh sách log VNPay |

## Email Templates (3 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/email-templates` | **UC27** Email template | Danh sách email template |
| `GET` | `/email-templates/{slug}` | **UC27** Email template | Chi tiết template theo slug |
| `PUT` | `/email-templates/{slug}` | **UC27** Email template | Cập nhật template |

## Returns (8 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/returns/upload-signature` | **UC12** Đổi/trả hàng (KH) | Lấy chữ ký Cloudinary để upload trực tiếp |
| `POST` | `/returns/upload-evidence` | **UC12** Đổi/trả hàng (KH) | Upload bằng chứng qua proxy (fallback) |
| `GET` | `/returns` | **UC31** Duyệt đổi trả | Danh sách yêu cầu đổi trả (Admin/Staff) |
| `GET` | `/returns/{id}` | **UC31** Duyệt đổi trả | Chi tiết yêu cầu đổi trả (Admin/Staff) |
| `PUT` | `/returns/{id}/approve` | **UC31** Duyệt đổi trả | Duyệt yêu cầu đổi trả (Admin/Staff) |
| `PUT` | `/returns/{id}/reject` | **UC31** Duyệt đổi trả | Từ chối yêu cầu đổi trả (Admin/Staff) |
| `POST` | `/returns/{id}/refund` | **UC31** Duyệt đổi trả | Xử lý hoàn tiền (Admin/Staff) |
| `PUT` | `/returns/{id}/cancel` | **UC31** Duyệt đổi trả | Huỷ yêu cầu đổi trả (Admin/Staff) |

## GRN (8 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/grn` | **UC18** Phiếu nhập kho (GRN) | Danh sách phiếu nhập (Admin/Staff) |
| `POST` | `/grn` | **UC18** Phiếu nhập kho (GRN) | Tạo phiếu nhập (Admin/Staff) |
| `GET` | `/grn/{id}` | **UC18** Phiếu nhập kho (GRN) | Chi tiết phiếu nhập |
| `PUT` | `/grn/{id}` | **UC18** Phiếu nhập kho (GRN) | Cập nhật phiếu nhập (DRAFT only) |
| `DELETE` | `/grn/{id}` | **UC18** Phiếu nhập kho (GRN) | Xoá phiếu nhập (Admin Only) |
| `PUT` | `/grn/{id}/confirm` | **UC18** Phiếu nhập kho (GRN) | Xác nhận phiếu nhập (Admin Only) |
| `PUT` | `/grn/{id}/reject` | **UC18** Phiếu nhập kho (GRN) | Từ chối phiếu nhập (Admin Only) |
| `POST` | `/grn/bulk-import` | **UC18** Phiếu nhập kho (GRN) | Import nhiều phiếu nhập từ Excel (Admin Only) |

## Blog (7 endpoint)

| Method | Path | UC liên quan | Mô tả |
|---|---|---|---|
| `GET` | `/blog` | **UC03** Xem sản phẩm | Danh sách blog đã publish (public) |
| `POST` | `/blog` | **UC25** Quản lý blog | Tạo bài viết (Admin/Staff) |
| `GET` | `/blog/slug/{slug}` | **UC03** Xem sản phẩm | Chi tiết bài viết theo slug (public) |
| `GET` | `/blog/admin` | **UC25** Quản lý blog | Danh sách blog cho admin (kể cả draft) |
| `GET` | `/blog/admin/{id}` | **UC25** Quản lý blog | Chi tiết blog cho admin theo ID |
| `PUT` | `/blog/{id}` | **UC25** Quản lý blog | Cập nhật blog (Admin/Staff) |
| `DELETE` | `/blog/{id}` | **UC25** Quản lý blog | Xoá blog (Admin Only) |

## ✅ Tất cả endpoint đều đã map vào UC
