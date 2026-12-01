# UC ↔ Endpoint Mapping — Linea Jewelry

> Bảng tra **Use Case → API endpoint nào được gọi**. Dùng khi GVHD hỏi "UC X gọi những API nào?" để trả lời trong 5 giây.
>
> Mở rộng từ 23 UC chính thức trong `docs/HUONG_DAN_THUC_HIEN.md` lên **33 UC** để phủ kín toàn bộ 160 endpoint trong dự án.

---

## Mục lục theo nhóm Actor

- [Customer UC (UC01-UC14)](#nhóm-customer)
- [Staff UC (UC15-UC19)](#nhóm-staff)
- [Admin UC (UC20-UC31)](#nhóm-admin)
- [System UC (UC32-UC33)](#nhóm-system)
- [Bảng tổng quan](#bảng-tổng-quan)

---

## Nhóm Customer

### UC01 — Đăng ký tài khoản

**Actor:** Khách (chưa đăng nhập) · **Goal:** Tạo tài khoản mới và kích hoạt email

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/auth/signup` | Tạo bản ghi User mới (status `isEmailVerified=false`), gửi email kích hoạt |
| `POST` | `/api/auth/verify-email` | Xác minh token email → set `isEmailVerified=true` |
| `POST` | `/api/auth/resend-verification-by-email` | Gửi lại email kích hoạt nếu chưa nhận |

---

### UC02 — Đăng nhập / Đăng xuất / Quên mật khẩu

**Actor:** Khách / Nhân viên / Admin · **Goal:** Lấy access token để gọi API có quyền

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/auth/signin` | Đăng nhập, cấp JWT access + refresh |
| `POST` | `/api/auth/logout` | Xoá refresh token cookie |
| `POST` | `/api/auth/refresh-token` | Cấp access token mới khi sắp hết hạn |
| `POST` | `/api/auth/forgot-password` | Gửi email reset password |
| `POST` | `/api/auth/reset-password` | Đặt password mới bằng token email |
| `POST` | `/api/auth/resend-verification` | Gửi lại email xác thực (đã đăng nhập) |
| `GET`  | `/api/auth/me` | Lấy profile của user đang đăng nhập |

---

### UC03 — Xem sản phẩm

**Actor:** Khách (không cần đăng nhập) · **Goal:** Duyệt sản phẩm theo danh mục, xem chi tiết

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/categories` | Danh sách danh mục để render menu |
| `GET` | `/api/categories/tree` | Cây danh mục phân cấp |
| `GET` | `/api/products` | List SP (filter theo category, paginate) |
| `GET` | `/api/products/slug/{slug}` | Chi tiết SP từ URL thân thiện |
| `GET` | `/api/products/by-id/{id}` | Lấy SP theo ID (cart/wishlist không filter category.isActive) |
| `GET` | `/api/products/related/{slug}` | Sản phẩm liên quan ở trang detail |
| `GET` | `/api/products/{productId}/variants` | Biến thể của SP |
| `GET` | `/api/materials/distinct` | Filter chất liệu |
| `GET` | `/api/materials?productId=...` | Chất liệu của 1 SP cụ thể |
| `GET` | `/api/sizes?productId=...` | Kích cỡ của 1 SP cụ thể |
| `GET` | `/api/reviews/product/{productId}` | Review của SP |
| `GET` | `/api/banners` | Banner trang chủ |
| `GET` | `/api/blog` | Blog cho header link |
| `GET` | `/api/blog/slug/{slug}` | Chi tiết blog |

---

### UC04 — Tìm kiếm & lọc sản phẩm

**Actor:** Khách · **Goal:** Tìm SP theo từ khoá, lọc theo giá/chất liệu/danh mục

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/products/autocomplete?q=...` | Gợi ý khi gõ ô tìm |
| `GET` | `/api/products?search=&categoryId=&minPrice=&maxPrice=&material=&onSale=&sort=&order=` | Search với filter đầy đủ |

---

### UC05 — Quản lý giỏ hàng & yêu thích

**Actor:** Khách đã đăng nhập · **Goal:** Lưu SP muốn mua + lưu SP yêu thích

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/cart` | Lấy giỏ hàng + tổng tiền |
| `POST` | `/api/cart` | Thêm SP vào giỏ |
| `PUT` | `/api/cart/{productId}` | Cập nhật quantity |
| `DELETE` | `/api/cart/{productId}` | Xoá 1 SP |
| `DELETE` | `/api/cart` | Xoá toàn bộ giỏ |
| `GET` | `/api/wishlist` | Danh sách yêu thích |
| `POST` | `/api/wishlist/{productId}` | Thêm vào wishlist |
| `DELETE` | `/api/wishlist/{productId}` | Xoá khỏi wishlist |

---

### UC06 — Đặt hàng

**Actor:** Khách (có thể guest hoặc đã đăng nhập) · **Goal:** Tạo đơn hàng từ giỏ
**Quan hệ:** `<<include>>` UC05 (Giỏ hàng), `<<include>>` UC07 (Thanh toán), `<<extend>>` UC10 (Voucher)

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/vouchers/validate` | (Optional) Validate mã khuyến mãi trước khi đặt |
| `POST` | `/api/orders` | Tạo đơn hàng (trừ tồn kho ngay), trả về orderId |

---

### UC07 — Thanh toán VNPay

**Actor:** Khách · **Goal:** Thanh toán đơn hàng qua VNPay

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/payments/vnpay/create-url` | Tạo URL VNPay sandbox để redirect |
| `GET` | `/api/payments/vnpay/verify-return` | Frontend xác minh status sau khi VNPay redirect về |
| `GET` | `/api/payments/vnpay/ipn` | (Server-to-server) VNPay gọi callback xác nhận giao dịch |
| `GET` | `/api/payments/vnpay/callback` | Alias của IPN |

---

### UC08 — Xem & quản lý đơn hàng cá nhân

**Actor:** Khách đã đăng nhập · **Goal:** Theo dõi đơn của mình, huỷ khi cần

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/orders/me` | Danh sách đơn của tôi |
| `GET` | `/api/orders/me/{id}` | Chi tiết đơn của tôi |
| `PUT` | `/api/orders/me/{id}/cancel` | Khách tự huỷ (chỉ khi PENDING) |

---

### UC09 — Đánh giá sản phẩm

**Actor:** Khách đã mua SP · **Goal:** Cho điểm + viết review

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/reviews` | Tạo review mới (validate đã mua SP) |
| `PUT` | `/api/reviews/{id}` | Sửa review của mình (trong 24h) |
| `DELETE` | `/api/reviews/{id}` | Xoá review của mình |
| `POST` | `/api/reviews/{id}/report` | Báo cáo review không phù hợp |
| `GET` | `/api/reviews/product/{productId}` | Xem reviews (public) |

---

### UC10 — Sử dụng mã khuyến mãi

**Actor:** Khách · **Goal:** Áp dụng voucher để giảm giá đơn hàng

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/vouchers/public` | Danh sách voucher đang khuyến mãi (trang Khuyến mãi) |
| `POST` | `/api/vouchers/validate` | Validate mã + tính số tiền giảm |

---

### UC11 — Quản lý địa chỉ giao hàng

**Actor:** Khách đã đăng nhập · **Goal:** CRUD sổ địa chỉ

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/users/me/addresses` | Danh sách địa chỉ của tôi |
| `POST` | `/api/users/me/addresses` | Thêm địa chỉ mới |
| `PUT` | `/api/users/me/addresses/{id}` | Cập nhật |
| `DELETE` | `/api/users/me/addresses/{id}` | Xoá |
| `PUT` | `/api/users/me/addresses/{id}/default` | Đặt mặc định |

---

### UC12 — Yêu cầu đổi/trả hàng

**Actor:** Khách (đã có đơn COMPLETED) · **Goal:** Gửi yêu cầu trả hàng + chứng cứ

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/orders/me/{id}/return` | Tạo yêu cầu đổi trả |
| `GET` | `/api/returns/upload-signature` | Lấy signature Cloudinary để upload trực tiếp |
| `POST` | `/api/returns/upload-evidence` | Upload qua proxy (fallback) |

---

### UC13 — Quản lý thông báo cá nhân

**Actor:** Khách đã đăng nhập · **Goal:** Xem thông báo, đánh dấu đã đọc

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/notifications` | Danh sách thông báo + unreadCount |
| `PUT` | `/api/notifications/{id}/read` | Đánh dấu 1 thông báo đã đọc |
| `PUT` | `/api/notifications/read-all` | Đánh dấu tất cả đã đọc |
| `DELETE` | `/api/notifications/{id}` | Xoá thông báo |

---

### UC14 — Quản lý hồ sơ cá nhân

**Actor:** Khách đã đăng nhập · **Goal:** Cập nhật profile, password, avatar

| Method | Endpoint | Mục đích |
|---|---|---|
| `PUT` | `/api/users/me` | Cập nhật firstName/lastName/phone |
| `PUT` | `/api/users/me/password` | Đổi mật khẩu (yêu cầu password hiện tại) |
| `POST` | `/api/users/me/uploadAvatar` | Upload avatar lên Cloudinary |

---

## Nhóm Staff

### UC15 — Quản lý sản phẩm & biến thể

**Actor:** Staff/Admin · **Goal:** CRUD sản phẩm + ảnh + biến thể

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/products/admin` | Danh sách admin (kể cả DRAFT/INACTIVE) |
| `GET` | `/api/products/{id}` | Chi tiết SP (admin) |
| `POST` | `/api/products` | Tạo SP mới (multipart, có ảnh) |
| `PUT` | `/api/products/{id}` | Cập nhật SP |
| `DELETE` | `/api/products/{id}` | Soft delete (Admin only) |
| `POST` | `/api/products/images/upload` | Upload 1 ảnh |
| `DELETE` | `/api/products/images` | Xoá ảnh |
| `PATCH` | `/api/products/bulk-status` | Đổi status nhiều SP cùng lúc (Admin only) |
| `GET` | `/api/products/{productId}/variants/admin` | List variants |
| `POST` | `/api/products/{productId}/variants/generate` | Sinh variants từ Material × Size |
| `PUT` | `/api/products/{productId}/variants/{variantId}` | Cập nhật variant |
| `DELETE` | `/api/products/{productId}/variants/{variantId}` | Xoá variant (Admin only) |
| `DELETE` | `/api/products/{productId}/variants/bulk` | Xoá nhiều variant (Admin only) |
| `GET` | `/api/reviews` | Quản lý reviews toàn hệ thống |
| `PUT` | `/api/reviews/{id}/dismiss-report` | Bỏ qua báo cáo review (Admin only) |

---

### UC16 — Quản lý đơn hàng

**Actor:** Staff/Admin · **Goal:** Xem, duyệt, cập nhật trạng thái đơn hàng

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/orders` | Danh sách đơn (filter status, paymentStatus, search) |
| `GET` | `/api/orders/{id}` | Chi tiết đơn |
| `PUT` | `/api/orders/{id}/status` | Cập nhật status (PENDING → CONFIRMED → PROCESSING → COMPLETED) |
| `PUT` | `/api/orders/{id}/cancel` | Admin huỷ đơn (Admin only) |

---

### UC17 — Quản lý tồn kho

**Actor:** Staff/Admin · **Goal:** Theo dõi tồn kho, điều chỉnh, cảnh báo

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/inventory/stats` | Tổng quan inventory |
| `GET` | `/api/inventory` | Danh sách SP với tồn kho |
| `GET` | `/api/inventory/transactions` | Lịch sử nhập/xuất/điều chỉnh |
| `GET` | `/api/inventory/low-stock` | SP sắp hết hàng |
| `POST` | `/api/inventory` | Tạo giao dịch tồn kho thủ công |

---

### UC18 — Tạo & quản lý phiếu nhập kho (GRN)

**Actor:** Staff (tạo DRAFT) + Admin (confirm) · **Goal:** Nhập hàng từ NCC

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/grn` | Danh sách phiếu nhập |
| `POST` | `/api/grn` | Tạo phiếu (DRAFT) |
| `GET` | `/api/grn/{id}` | Chi tiết phiếu |
| `PUT` | `/api/grn/{id}` | Cập nhật phiếu (DRAFT) |
| `PUT` | `/api/grn/{id}/confirm` | Confirm → cộng tồn kho (Admin only) |
| `PUT` | `/api/grn/{id}/reject` | Từ chối phiếu (Admin only) |
| `DELETE` | `/api/grn/{id}` | Xoá phiếu (Admin only) |
| `POST` | `/api/grn/bulk-import` | Import Excel + auto-confirm (Admin only) |

---

### UC19 — Quản lý nhà cung cấp

**Actor:** Staff/Admin · **Goal:** CRUD danh sách NCC

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/suppliers` | Danh sách NCC |
| `GET` | `/api/suppliers/{id}` | Chi tiết |
| `POST` | `/api/suppliers` | Tạo mới |
| `PUT` | `/api/suppliers/{id}` | Cập nhật |
| `DELETE` | `/api/suppliers/{id}` | Xoá (Admin only) |

---

## Nhóm Admin

### UC20 — Quản lý tài khoản người dùng

**Actor:** Admin (Staff đọc thôi) · **Goal:** CRUD user, khoá/mở khoá

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/users` | Danh sách user (Admin/Staff) |
| `GET` | `/api/users/{id}` | Chi tiết user (Admin/Staff) |
| `GET` | `/api/users/{id}/analytics` | Phân tích KH (Admin only) |
| `POST` | `/api/users` | Tạo user (Admin only) |
| `PUT` | `/api/users/{id}` | Cập nhật user (Admin only) |
| `DELETE` | `/api/users/{id}` | Vô hiệu hoá user (Admin only) |

---

### UC21 — Quản lý mã khuyến mãi

**Actor:** Admin · **Goal:** CRUD voucher

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/vouchers` | Danh sách voucher |
| `GET` | `/api/vouchers/{id}` | Chi tiết |
| `POST` | `/api/vouchers` | Tạo voucher mới |
| `PUT` | `/api/vouchers/{id}` | Cập nhật |
| `DELETE` | `/api/vouchers/{id}` | Xoá |

---

### UC22 — Xem báo cáo & thống kê

**Actor:** Staff/Admin · **Goal:** Xem KPI, doanh thu, top SP

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/reports/dashboard` | KPI dashboard chính |
| `GET` | `/api/reports/revenue` | Doanh thu theo tháng |
| `GET` | `/api/reports/revenue-comparison` | So sánh kỳ |
| `GET` | `/api/reports/revenue-by-category` | Theo category |
| `GET` | `/api/reports/orders-by-status` | Phân bổ đơn |
| `GET` | `/api/reports/products-by-status` | Phân bổ SP |
| `GET` | `/api/reports/products-by-category` | SP theo category |
| `GET` | `/api/reports/top-selling` | Top SP bán chạy |
| `GET` | `/api/reports/customer-analytics` | RFM, AOV |
| `GET` | `/api/reports/export` | Export Excel |

---

### UC23 — Quản lý danh mục

**Actor:** Staff (tạo/sửa) + Admin (xoá) · **Goal:** CRUD danh mục

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/categories` | Tạo |
| `PUT` | `/api/categories/{id}` | Cập nhật |
| `DELETE` | `/api/categories/{id}` | Xoá (Admin only) |

---

### UC24 — Quản lý banner trang chủ

**Actor:** Admin · **Goal:** CRUD banner

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/banners/all` | Tất cả banner (kể cả inactive) |
| `POST` | `/api/banners` | Tạo |
| `PUT` | `/api/banners/{id}` | Cập nhật |
| `DELETE` | `/api/banners/{id}` | Xoá |

---

### UC25 — Quản lý bài viết blog

**Actor:** Staff/Admin · **Goal:** CRUD blog post

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/blog/admin` | Danh sách blog cho admin |
| `GET` | `/api/blog/admin/{id}` | Chi tiết blog (admin) |
| `POST` | `/api/blog` | Tạo bài viết |
| `PUT` | `/api/blog/{id}` | Cập nhật |
| `DELETE` | `/api/blog/{id}` | Xoá (Admin only) |

---

### UC26 — Quản lý chất liệu & kích cỡ

**Actor:** Staff/Admin · **Goal:** CRUD material/size cho từng product

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/materials/{id}` | Chi tiết material |
| `POST` | `/api/materials` | Tạo material |
| `PUT` | `/api/materials/{id}` | Cập nhật |
| `DELETE` | `/api/materials/{id}` | Xoá |
| `GET` | `/api/sizes/{id}` | Chi tiết size |
| `POST` | `/api/sizes` | Tạo size |
| `PUT` | `/api/sizes/{id}` | Cập nhật |
| `DELETE` | `/api/sizes/{id}` | Xoá |

---

### UC27 — Quản lý email template

**Actor:** Admin · **Goal:** Sửa subject + HTML body của email tự động gửi

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/email-templates` | Danh sách template |
| `GET` | `/api/email-templates/{slug}` | Chi tiết template |
| `PUT` | `/api/email-templates/{slug}` | Cập nhật |

---

### UC28 — Cấu hình hệ thống (System Settings)

**Actor:** Admin · **Goal:** Quản lý key-value config

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/settings` | Tất cả settings |
| `GET` | `/api/settings/{key}` | 1 setting cụ thể |
| `PUT` | `/api/settings/{key}` | Upsert setting |
| `DELETE` | `/api/settings/{key}` | Xoá setting |

---

### UC29 — Xem nhật ký hoạt động

**Actor:** Staff/Admin · **Goal:** Audit log + VNPay log để truy vết

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/audit-logs` | Nhật ký mọi POST/PUT/DELETE |
| `GET` | `/api/vnpay-logs` | Log VNPay (IPN, return, callback) |

---

### UC30 — Đối soát & xác nhận thanh toán thủ công

**Actor:** Staff/Admin · **Goal:** Manual update payment (COD) + đối soát + xác nhận hoàn tiền

| Method | Endpoint | Mục đích |
|---|---|---|
| `PUT` | `/api/payments/{orderId}/manual` | Admin xác nhận đã nhận tiền COD (Staff được phép) |
| `GET` | `/api/payments/reconcile` | Đối soát VNPay vs DB (Admin only) |
| `PUT` | `/api/payments/{orderId}/confirm-refund` | Xác nhận đã hoàn tiền (Admin only) |

---

### UC31 — Duyệt yêu cầu đổi/trả (admin)

**Actor:** Staff/Admin · **Goal:** Quản lý workflow return request

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/returns` | Danh sách return requests |
| `GET` | `/api/returns/{id}` | Chi tiết + history |
| `PUT` | `/api/returns/{id}/approve` | Duyệt |
| `PUT` | `/api/returns/{id}/reject` | Từ chối |
| `POST` | `/api/returns/{id}/refund` | Xử lý hoàn tiền |
| `PUT` | `/api/returns/{id}/cancel` | Huỷ yêu cầu |

---

## Nhóm System

### UC32 — Health check

**Actor:** Load balancer / Monitor · **Goal:** Kiểm tra server alive

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/health` | Trả về `{ status: 'ok', timestamp }` |

---

### UC33 — VNPay callback (Server-to-Server)

**Actor:** VNPay Sandbox · **Goal:** Cập nhật paymentStatus sau khi xử lý giao dịch
**Lưu ý:** Endpoint này đã được liệt kê trong UC07 nhưng là dạng inbound — system actor.

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/payments/vnpay/ipn` | Inbound từ VNPay |
| `GET` | `/api/payments/vnpay/callback` | Alias |

---

## Bảng tổng quan

### Phân bổ endpoint theo UC

| UC | Tên | Endpoint count |
|---|---|---|
| UC01 | Đăng ký tài khoản | 3 |
| UC02 | Đăng nhập / Đăng xuất | 7 |
| UC03 | Xem sản phẩm | 14 |
| UC04 | Tìm kiếm & lọc | 2 |
| UC05 | Giỏ hàng & yêu thích | 8 |
| UC06 | Đặt hàng | 2 |
| UC07 | Thanh toán VNPay | 4 |
| UC08 | Đơn hàng cá nhân | 3 |
| UC09 | Đánh giá sản phẩm | 5 |
| UC10 | Mã khuyến mãi (sử dụng) | 2 |
| UC11 | Địa chỉ giao hàng | 5 |
| UC12 | Đổi/trả hàng (KH) | 3 |
| UC13 | Thông báo cá nhân | 4 |
| UC14 | Hồ sơ cá nhân | 3 |
| UC15 | Quản lý sản phẩm | 15 |
| UC16 | Quản lý đơn hàng | 4 |
| UC17 | Quản lý tồn kho | 5 |
| UC18 | Phiếu nhập kho (GRN) | 8 |
| UC19 | Nhà cung cấp | 5 |
| UC20 | Quản lý tài khoản | 6 |
| UC21 | Quản lý voucher | 5 |
| UC22 | Báo cáo thống kê | 10 |
| UC23 | Quản lý danh mục | 3 |
| UC24 | Quản lý banner | 4 |
| UC25 | Quản lý blog | 5 |
| UC26 | Quản lý material/size | 8 |
| UC27 | Email template | 3 |
| UC28 | System settings | 4 |
| UC29 | Nhật ký hoạt động | 2 |
| UC30 | Đối soát thanh toán | 3 |
| UC31 | Duyệt đổi trả | 6 |
| UC32 | Health check | 1 |
| UC33 | VNPay callback | 2 |
| **Tổng** | | **160** |

> Một endpoint có thể xuất hiện trong nhiều UC (vd `/vouchers/validate` ở UC06 + UC10). Tổng count 160 là số endpoint duy nhất trên backend.

---

## Cách sử dụng bảng này

**Khi GVHD hỏi:** *"Use Case Đặt hàng (UC06) gọi những API nào?"*
→ Mở UC06 ở trên → trả lời ngay:
> "UC06 gọi `POST /vouchers/validate` (nếu có mã khuyến mãi) và `POST /orders` để tạo đơn. Sau đó nếu thanh toán VNPay thì kết hợp với UC07 gọi `POST /payments/vnpay/create-url`."

**Khi GVHD hỏi ngược:** *"Endpoint `POST /api/inventory` thuộc UC nào?"*
→ Mở [ENDPOINT-TO-UC.md](./ENDPOINT-TO-UC.md) → tra ngược.

**Khi GVHD hỏi tại sao có endpoint đó:**
→ Mở file module spec tương ứng (vd `17-inventory.md`) để xem business logic.
