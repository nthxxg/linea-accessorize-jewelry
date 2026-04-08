# Tài liệu Business Logic — Hệ thống Linea Jewelry

> **Mục đích:** Mô tả chi tiết nghiệp vụ (business logic) của toàn bộ hệ thống bán hàng phụ kiện trực tuyến Linea Jewelry. Tài liệu được viết cho sinh viên đồ án, giúp hiểu rõ **"tại sao"** và **"như thế nào"** cho mỗi module — từ giao diện (UI), API, backend cho đến cơ sở dữ liệu.
>
> **Đề tài:** A08 — Xây dựng Website Bán Hàng Phụ Kiện Online  
> **Timeline:** 10 tuần (02/02/2026 – 10/05/2026)  
> **Tech stack:** React 18 + TypeScript (Frontend) | Express + Prisma + PostgreSQL (Backend)

---

## Mục lục

1. [Tổng quan hệ thống](#1-tổng-quan-hệ-thống)
2. [Quản lý Tài khoản (1.0đ)](#2-quản-lý-tài-khoản-10đ)
3. [Quản lý Danh mục / Sản phẩm / Tìm kiếm (0.5đ)](#3-quản-lý-danh-mục--sản-phẩm--tìm-kiếm-05đ)
4. [Quản lý Bán hàng — Giỏ hàng, Hóa đơn, Thanh toán (0.5đ)](#4-quản-lý-bán-hàng--giỏ-hàng-hóa-đơn-thanh-toán-05đ)
5. [Quản lý Giao hàng (0.5đ)](#5-quản-lý-giao-hàng-05đ)
6. [Quản lý Trạng thái đơn hàng + Lịch sử mua hàng (0.5đ)](#6-quản-lý-trạng-thái-đơn-hàng--lịch-sử-mua-hàng-05đ)
7. [Quản lý Kho — Nhập/Xuất kho (0.5đ)](#7-quản-lý-kho--nhậpxuất-kho-05đ)
8. [Nhà cung cấp + Phiếu nhập hàng GRN (0.25đ)](#8-nhà-cung-cấp--phiếu-nhập-hàng-grn-025đ)
9. [Khuyến mãi / Voucher (0.25đ)](#9-khuyến-mãi--voucher-025đ)
10. [Đổi / Trả hàng](#10-đổi--trả-hàng)
11. [Báo cáo Doanh thu (0.25đ)](#11-báo-cáo-doanh-thu-025đ)
12. [Báo cáo Tồn kho (0.25đ)](#12-báo-cáo-tồn-kho-025đ)
13. [Biểu mẫu / Templates (0.25đ)](#13-biểu-mẫu--templates-025đ)
14. [Bảng tổng hợp: Yêu cầu → Module → File → Điểm](#14-bảng-tổng-hợp)
15. [Sơ đồ Cross-Module Dependencies](#15-sơ-đồ-cross-module-dependencies)

---

## 1. Tổng quan hệ thống

### 1.1 Kiến trúc tổng thể

```
┌─────────────────────┐    HTTP/REST    ┌──────────────────────┐    Prisma ORM    ┌──────────────┐
│   Frontend (React)  │ ──────────────> │   Backend (Express)  │ ──────────────> │  PostgreSQL  │
│   Vite + TypeScript │ <────────────── │   Node.js + TS       │ <────────────── │  Database    │
└─────────────────────┘    JSON         └──────────────────────┘    SQL           └──────────────┘
        │                                        │
        │                                        ├── Cloudinary (ảnh sản phẩm)
        │                                        ├── SMTP / Ethereal (email)
        └── Zustand (state)                      └── VNPay (thanh toán online)
```

**Giải thích đơn giản:**
- **Frontend** là phần người dùng nhìn thấy (trang web). Dùng React để xây dựng giao diện, Zustand để lưu trạng thái (giỏ hàng, đăng nhập).
- **Backend** là "bộ não" xử lý nghiệp vụ. Nhận request từ frontend, kiểm tra logic, truy vấn database, trả kết quả.
- **Database (PostgreSQL)** là nơi lưu trữ tất cả dữ liệu: sản phẩm, đơn hàng, khách hàng, tồn kho...
- **Prisma** là công cụ giúp backend giao tiếp với database bằng TypeScript thay vì viết SQL thuần.

### 1.2 Danh sách Database Models (24 models)

| Nhóm | Models | Mô tả |
|------|--------|-------|
| **Người dùng & Xác thực** | User, UserAddress, RefreshToken, PasswordResetToken, EmailVerificationToken | Tài khoản, địa chỉ, token đăng nhập |
| **Sản phẩm** | Product, ProductImage, ProductVariant, ProductVariantAttribute, Category, Material, Size | Sản phẩm, biến thể, danh mục, chất liệu, kích cỡ |
| **Giỏ hàng** | CartItem | Sản phẩm trong giỏ hàng |
| **Đơn hàng & Thanh toán** | Order, OrderItem, OrderStatusHistory, Payment | Đơn hàng, chi tiết đơn, lịch sử trạng thái, thanh toán |
| **Khuyến mãi** | Voucher, VoucherUsage, VoucherCategory, VoucherProduct | Mã giảm giá, lịch sử sử dụng, phạm vi áp dụng |
| **Đổi trả** | ReturnRequest | Yêu cầu trả hàng/hoàn tiền |
| **Kho hàng** | InventoryTransaction, GoodsReceiptNote, GoodsReceiptNoteItem, Supplier | Giao dịch kho, phiếu nhập, nhà cung cấp |
| **Hệ thống** | Review, WishlistItem, Banner, SystemSetting, AuditLog, Notification, EmailTemplate, BlogPost | Đánh giá, yêu thích, banner, cài đặt, nhật ký, thông báo, email, blog |

### 1.3 Roles (Phân quyền)

Hệ thống có 3 vai trò:

| Role | Quyền hạn |
|------|-----------|
| **CUSTOMER** | Mua hàng, quản lý tài khoản, xem đơn hàng, yêu cầu đổi trả |
| **STAFF** | Tất cả quyền Customer + Quản lý đơn hàng, kho hàng, sản phẩm (tạo/sửa, không duyệt), nhập hàng |
| **ADMIN** | Tất cả quyền Staff + Duyệt sản phẩm, quản lý nhân viên, khách hàng, voucher, danh mục, nhà cung cấp, báo cáo, cài đặt |

---

## 2. Quản lý Tài khoản (1.0đ)

### 2.1 Quản lý Nhân viên / Admin (0.5đ)

#### Giao diện (UI)

**Trang Admin → Nhân viên** (`src/pages/admin/AdminStaff.tsx`):
- Bảng danh sách nhân viên/quản lý (tên, email, vai trò, trạng thái hoạt động)
- Nút "Thêm nhân viên" mở form tạo tài khoản mới
- Nút sửa thông tin / vô hiệu hóa từng nhân viên
- Tìm kiếm theo tên, email
- Lọc theo role (STAFF / ADMIN) và trạng thái (active / inactive)

#### Luồng hoạt động chi tiết

**Ví dụ: Admin tạo tài khoản nhân viên mới**

1. Admin đăng nhập và vào trang `/quan-tri/nhan-vien`
2. Admin nhấn "Thêm nhân viên", nhập: email, username, mật khẩu, họ tên, SĐT, vai trò (STAFF hoặc ADMIN)
3. Frontend gửi `POST /api/users` với thông tin nhân viên (có kèm header `Authorization: Bearer <token>`)
4. Backend middleware kiểm tra token → xác nhận role = ADMIN → cho phép tiếp tục
5. Backend kiểm tra email và username chưa tồn tại → hash mật khẩu bằng bcrypt → tạo bản ghi User trong database
6. Backend trả về thông tin nhân viên (không bao gồm mật khẩu)
7. Frontend hiển thị thông báo thành công, cập nhật danh sách

**Ví dụ: Admin vô hiệu hóa nhân viên**

1. Admin nhấn nút "Vô hiệu hóa" trên hàng nhân viên cần xử lý
2. Frontend gửi `DELETE /api/users/:id`
3. Backend đặt `isActive = false` (soft delete) và xóa toàn bộ refresh token của nhân viên đó (buộc đăng xuất)
4. Nhân viên bị vô hiệu hóa sẽ không thể đăng nhập lại

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| GET | `/api/users` | ADMIN | Danh sách users (phân trang, lọc role, tìm kiếm) |
| POST | `/api/users` | ADMIN | Tạo tài khoản nhân viên/admin mới |
| GET | `/api/users/:id` | ADMIN | Chi tiết user |
| PUT | `/api/users/:id` | ADMIN | Cập nhật thông tin (tên, SĐT, role, trạng thái) |
| DELETE | `/api/users/:id` | ADMIN | Vô hiệu hóa tài khoản (soft delete) |
| GET | `/api/users/:id/analytics` | ADMIN | Thống kê hoạt động (số đơn xử lý, giao dịch kho) |

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/userService.ts`

- **Tạo tài khoản (`adminCreateUser`):** Kiểm tra trùng email → kiểm tra trùng username → hash mật khẩu (bcrypt) → tạo User với role được chỉ định
- **Vô hiệu hóa (`adminDeactivateUser`):** Đặt `isActive = false` → xóa toàn bộ `RefreshToken` → nhân viên bị buộc đăng xuất khỏi mọi thiết bị
- **Analytics nhân viên (`getStaffAnalytics`):** Đếm số `OrderStatusHistory` do nhân viên tạo (= số đơn hàng đã xử lý), số `InventoryTransaction` và `GoodsReceiptNote` do nhân viên tạo

#### Cơ sở dữ liệu

**Model `User`:**
```
User {
  id            String    (CUID, primary key)
  email         String    (unique)
  username      String    (unique)
  passwordHash  String    (bcrypt hash)
  firstName     String
  lastName      String
  phone         String?
  avatarUrl     String?
  role          Role      (CUSTOMER | STAFF | ADMIN)
  isActive      Boolean   (default: true — dùng cho soft delete)
  emailVerifiedAt DateTime?
  createdAt     DateTime
  updatedAt     DateTime
}
```

#### Tại sao chọn cách này + Trade-offs

**Tại sao dùng soft delete (isActive = false) thay vì xóa hẳn?**
- Nếu xóa hẳn user → tất cả đơn hàng, lịch sử kho, audit log liên quan sẽ mất reference → lỗi foreign key hoặc dữ liệu "mồ côi"
- Shopee, Tiki cũng dùng cách tương tự: vô hiệu hóa tài khoản chứ không xóa dữ liệu
- **Ưu điểm:** Bảo toàn dữ liệu lịch sử, có thể kích hoạt lại tài khoản
- **Nhược điểm:** Database tích lũy tài khoản không sử dụng

**Tại sao xóa refresh token khi vô hiệu hóa?**
- Đảm bảo nhân viên bị đăng xuất ngay lập tức trên mọi thiết bị — không có "cửa hậu" để tiếp tục truy cập

**Module liên quan:**
- [x] **Order (Đơn hàng):** `OrderStatusHistory.changedBy` tham chiếu đến User → nếu xóa hẳng User sẽ mất thông tin ai đã xử lý đơn
- [x] **Inventory (Kho):** `InventoryTransaction.staffId` tham chiếu đến User
- [x] **AuditLog:** Ghi lại mọi hành động của nhân viên

---

### 2.2 Quản lý Khách hàng (0.5đ)

#### Giao diện (UI)

**Phía Admin** (`src/pages/admin/AdminCustomers.tsx`):
- Bảng danh sách khách hàng (tên, email, SĐT, ngày đăng ký, số đơn hàng)
- Tìm kiếm theo tên, email
- Xem chi tiết: thông tin cá nhân + thống kê mua hàng (tổng đơn, tổng chi tiêu, giá trị trung bình)

**Phía khách hàng:**
- **Đăng ký** (`src/pages/auth/SignUp.tsx`): Form nhập email, username, mật khẩu, họ tên
- **Đăng nhập** (`src/pages/auth/SignIn.tsx`): Form nhập username + mật khẩu
- **Sửa hồ sơ** (`src/pages/account/EditProfile.tsx`): Đổi tên, SĐT, upload ảnh đại diện
- **Đổi mật khẩu** (`src/pages/account/ChangePassword.tsx`): Nhập mật khẩu cũ + mới
- **Quản lý địa chỉ** (`src/pages/account/ManageAddresses.tsx`): Thêm/sửa/xóa địa chỉ giao hàng, đặt mặc định

#### Luồng hoạt động chi tiết

**Ví dụ: Khách hàng đăng ký tài khoản**

1. Khách vào trang đăng ký, nhập: email, username, mật khẩu, họ tên, SĐT
2. Frontend gửi `POST /api/auth/signup`
3. Backend kiểm tra email chưa tồn tại → kiểm tra username chưa tồn tại → hash mật khẩu (bcrypt)
4. Backend tạo bản ghi `User` với role = `CUSTOMER`
5. Backend tạo `EmailVerificationToken` (hết hạn sau 24 giờ) → gửi email xác minh (fire-and-forget, không block response)
6. Backend tạo access token (JWT, 15 phút) + refresh token (lưu DB + HTTP-only cookie, 7 ngày)
7. Frontend lưu access token vào localStorage, redirect về trang chủ
8. Khách mở email, nhấn link xác minh → Frontend gửi `POST /api/auth/verify-email` → Backend đặt `emailVerifiedAt = now()`

**Ví dụ: Khách hàng đăng nhập**

1. Khách nhập username + mật khẩu
2. Frontend gửi `POST /api/auth/signin`
3. Backend tìm User theo username → so sánh mật khẩu (bcrypt) → kiểm tra `isActive` → kiểm tra `emailVerifiedAt`
4. Nếu email chưa xác minh: trả lỗi 403 + tự động gửi lại email xác minh (nếu token cũ đã hết hạn)
5. Nếu thành công: xóa refresh token cũ (token rotation) → tạo token mới → trả access token + user info

**Ví dụ: Quên mật khẩu**

1. Khách nhấn "Quên mật khẩu", nhập email
2. Frontend gửi `POST /api/auth/forgot-password`
3. Backend **luôn trả thành công** (dù email có tồn tại hay không — tránh lộ thông tin tài khoản)
4. Nếu email tồn tại: xóa token reset cũ → tạo `PasswordResetToken` mới (hết hạn 15 phút) → gửi email chứa link reset
5. Khách nhấn link → nhập mật khẩu mới → `POST /api/auth/reset-password`
6. Backend kiểm tra token hợp lệ → hash mật khẩu mới → đánh dấu token đã dùng → xóa tất cả refresh token (buộc đăng nhập lại trên mọi thiết bị)

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| POST | `/api/auth/signup` | Public | Đăng ký |
| POST | `/api/auth/signin` | Public | Đăng nhập |
| POST | `/api/auth/logout` | Public | Đăng xuất |
| POST | `/api/auth/refresh-token` | Cookie | Làm mới access token |
| GET | `/api/auth/me` | Customer+ | Lấy thông tin user hiện tại |
| POST | `/api/auth/forgot-password` | Public | Yêu cầu reset mật khẩu |
| POST | `/api/auth/reset-password` | Public | Reset mật khẩu bằng token |
| POST | `/api/auth/verify-email` | Public | Xác minh email |
| POST | `/api/auth/resend-verification` | Customer+ | Gửi lại email xác minh |
| PUT | `/api/users/me` | Customer+ | Cập nhật hồ sơ (tên, SĐT) |
| PUT | `/api/users/me/password` | Customer+ | Đổi mật khẩu |
| POST | `/api/users/me/uploadAvatar` | Customer+ | Upload ảnh đại diện |
| GET | `/api/users/me/addresses` | Customer+ | Danh sách địa chỉ giao hàng |
| POST | `/api/users/me/addresses` | Customer+ | Thêm địa chỉ |
| PUT | `/api/users/me/addresses/:id` | Customer+ | Sửa địa chỉ |
| DELETE | `/api/users/me/addresses/:id` | Customer+ | Xóa địa chỉ |
| PUT | `/api/users/me/addresses/:id/default` | Customer+ | Đặt địa chỉ mặc định |

#### Logic nghiệp vụ Backend

**File:** `backend/src/controllers/authController.ts`, `backend/src/services/userService.ts`

- **Token rotation:** Mỗi lần refresh, token cũ bị xóa và tạo token mới → nếu token bị đánh cắp, chỉ dùng được 1 lần
- **Password hash:** Dùng bcrypt (không lưu mật khẩu dạng plaintext)
- **Đổi mật khẩu (`changePassword`):** Kiểm tra mật khẩu cũ đúng → hash mật khẩu mới → xóa tất cả refresh token (buộc đăng nhập lại)
- **Luôn trả 200 cho forgot-password:** Ngăn kẻ tấn công dò xem email nào đã đăng ký trong hệ thống

#### Cơ sở dữ liệu

**Model `UserAddress`:**
```
UserAddress {
  id             String
  userId         String    (FK → User)
  recipientName  String
  phone          String
  province       String
  district       String
  ward           String
  addressDetail  String
  isDefault      Boolean   (default: false)
}
```

#### Tại sao chọn cách này + Trade-offs

**Tại sao dùng JWT access token + refresh token thay vì session?**
- JWT là stateless — backend không cần lưu session trong memory → dễ scale khi thêm nhiều server
- Access token ngắn hạn (15 phút) giảm thiểu rủi ro nếu bị lộ
- Refresh token dài hạn (7 ngày) lưu trong HTTP-only cookie → không bị JavaScript đọc được (chống XSS)
- **So sánh thực tế:** Shopee dùng cơ chế tương tự (JWT + refresh). Tiki dùng OAuth2
- **Ưu điểm:** An toàn, scalable, chuẩn công nghiệp
- **Nhược điểm:** Phức tạp hơn session đơn giản; access token đã phát không thể thu hồi ngay (phải đợi hết hạn)

**Module liên quan:**
- [x] **Order:** User.id là FK trong Order → mỗi đơn hàng liên kết đến 1 khách
- [x] **Cart:** CartItem.userId liên kết giỏ hàng với khách
- [x] **Review:** Review.userId liên kết đánh giá với khách
- [x] **Address:** Khi checkout, hệ thống lấy địa chỉ từ UserAddress nhưng **copy (snapshot)** vào Order — không dùng FK

---

## 3. Quản lý Danh mục / Sản phẩm / Tìm kiếm (0.5đ)

### Giao diện (UI)

**Phía Admin:**
- **Danh mục** (`src/pages/admin/AdminCategories.tsx`): CRUD danh mục dạng cây (parent-child), có displayOrder
- **Sản phẩm** (`src/pages/admin/AdminProducts.tsx`): Bảng sản phẩm với lọc trạng thái, tìm kiếm, phân trang
- **Form sản phẩm** (`src/pages/admin/AdminProductForm.tsx`): Tạo/sửa sản phẩm với biến thể, upload ảnh, chất liệu, kích cỡ

**Phía khách hàng:**
- **Danh mục** (`src/pages/Category.tsx`): Lưới sản phẩm theo danh mục, bộ lọc (giá, chất liệu, màu), sắp xếp
- **Chi tiết sản phẩm** (`src/pages/ProductDetail.tsx`): Ảnh, mô tả, giá, chọn biến thể, thêm giỏ hàng
- **Tìm kiếm** (`src/pages/SearchResults.tsx`): Tìm kiếm sản phẩm theo tên

#### Luồng hoạt động chi tiết

**Ví dụ: Staff tạo sản phẩm mới → Admin duyệt**

1. Staff vào `/quan-tri/san-pham/them-moi`, nhập thông tin: tên, slug, mô tả, danh mục, giá bán, giá vốn, SKU, upload ảnh
2. Staff chọn trạng thái `DRAFT` hoặc `PENDING_APPROVAL` → nhấn Lưu
3. Frontend gửi `POST /api/products` kèm multipart form (ảnh + JSON data)
4. Backend kiểm tra: tên chưa trùng, slug chưa trùng, SKU chưa trùng, danh mục tồn tại
5. Backend upload ảnh lên Cloudinary → tạo `Product` + `ProductImage` + `Material` + `Size`
6. Nếu Staff chọn `PENDING_APPROVAL` → sản phẩm xuất hiện trong hàng đợi duyệt
7. Admin vào trang sản phẩm → lọc trạng thái "Chờ duyệt" → xem chi tiết → nhấn "Duyệt" (chuyển sang `ACTIVE`) hoặc "Từ chối" (chuyển về `DRAFT`)
8. Chỉ sản phẩm `ACTIVE` mới hiển thị trên trang khách hàng

**Quy tắc chuyển trạng thái sản phẩm:**

```
DRAFT ──→ PENDING_APPROVAL ──→ ACTIVE ──→ INACTIVE
  ↑              │                          │
  └──────────────┘                          │
  ↑                                         │
  └─────────────────────────────────────────┘
```

- `DRAFT → ACTIVE`: Chỉ ADMIN được phép (bỏ qua bước duyệt)
- `PENDING_APPROVAL → ACTIVE`: Chỉ ADMIN (duyệt sản phẩm)
- `PENDING_APPROVAL → DRAFT`: Chỉ ADMIN (từ chối, trả về để sửa)
- `ACTIVE → INACTIVE`: Ngừng bán
- `INACTIVE → ACTIVE/DRAFT`: Kích hoạt lại hoặc chỉnh sửa

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| GET | `/api/products` | Public | Danh sách sản phẩm (lọc: category, price, search, material, color, isFeatured) |
| GET | `/api/products/slug/:slug` | Public | Chi tiết sản phẩm theo slug |
| GET | `/api/products/related/:slug` | Public | Sản phẩm liên quan |
| GET | `/api/products/autocomplete` | Public | Gợi ý tìm kiếm |
| GET | `/api/products/admin` | Staff+ | Danh sách tất cả sản phẩm (bao gồm DRAFT, INACTIVE) |
| POST | `/api/products` | Staff+ | Tạo sản phẩm mới |
| PUT | `/api/products/:id` | Staff+ | Sửa sản phẩm |
| DELETE | `/api/products/:id` | Admin | Xóa sản phẩm |
| PATCH | `/api/products/bulk-status` | Admin | Duyệt/từ chối hàng loạt |
| GET | `/api/categories` | Public | Danh sách danh mục |
| GET | `/api/categories/tree` | Public | Cây danh mục (đã sắp xếp) |
| POST | `/api/categories` | Admin | Tạo danh mục |
| PUT | `/api/categories/:id` | Admin | Sửa danh mục |
| DELETE | `/api/categories/:id` | Admin | Xóa danh mục |

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/productService.ts`, `backend/src/services/variantService.ts`

- **Tạo sản phẩm:** Kiểm tra trùng tên (case-insensitive), slug, SKU → tạo Product + images + materials + sizes trong 1 transaction
- **Biến thể (Variants):** Mỗi sản phẩm có thể có nhiều biến thể (VD: Nhẫn vàng size 7, Nhẫn bạc size 8). Mỗi biến thể có SKU, giá, tồn kho riêng
- **Stock rollup (`rollupProductStock`):** Khi tồn kho biến thể thay đổi → tự động cập nhật `Product.stockQuantity = SUM(tất cả variant đang active)`. Đảm bảo tồn kho ở product level luôn phản ánh đúng tổng các biến thể
- **Ảnh sản phẩm:** Upload lên Cloudinary, lưu URL + publicId. Hỗ trợ đánh dấu ảnh chính (isPrimary)

#### Cơ sở dữ liệu

```
Product ──1:N──→ ProductImage
        ──1:N──→ ProductVariant ──1:N──→ ProductVariantAttribute
        ──1:N──→ Material
        ──1:N──→ Size
        ──N:1──→ Category (tree: Category.parentId → Category.id)
```

#### Tại sao chọn cách này + Trade-offs

**Tại sao cần biến thể (Variant) thay vì tạo nhiều sản phẩm riêng?**
- 1 chiếc nhẫn có thể có 3 chất liệu × 5 kích cỡ = 15 biến thể. Nếu tạo 15 sản phẩm riêng → khách thấy 15 kết quả trùng nhau trên trang danh mục
- Shopee, Amazon đều dùng mô hình Parent Product + Variants — khách chọn biến thể trên cùng 1 trang chi tiết
- **Ưu điểm:** Giao diện gọn, tồn kho chính xác theo từng biến thể, giá khác nhau theo biến thể
- **Nhược điểm:** Logic phức tạp hơn (phải rollup stock, query phải join với variants)

**Tại sao sản phẩm cần duyệt (approval workflow)?**
- Trong cửa hàng lớn, Staff tạo sản phẩm nhưng Admin kiểm tra trước khi hiển thị — tránh sai sót (giá sai, ảnh sai, mô tả không phù hợp)
- **So sánh:** Shopee Seller Center cũng yêu cầu duyệt sản phẩm trước khi xuất bản

**Module liên quan:**
- [x] **Cart:** CartItem tham chiếu đến productId + variantId → khi xóa sản phẩm cần xử lý giỏ hàng
- [x] **Order:** OrderItem snapshot giá sản phẩm tại thời điểm đặt hàng → giá thay đổi sau không ảnh hưởng đơn cũ
- [x] **Inventory:** Mọi thay đổi tồn kho đều qua InventoryTransaction → đảm bảo truy vết

---

## 4. Quản lý Bán hàng — Giỏ hàng, Hóa đơn, Thanh toán (0.5đ)

> **Đây là module quan trọng nhất — trọng tâm Tuần 5**

### 4.1 Giỏ hàng (Cart)

#### Giao diện (UI)

**Trang giỏ hàng** (`src/pages/Cart.tsx`):
- Danh sách sản phẩm đã thêm: ảnh, tên, biến thể, giá, số lượng (nút +/−), thành tiền
- Nhập mã giảm giá (voucher) → validate → hiển thị số tiền giảm
- Tóm tắt: tạm tính, phí vận chuyển (miễn phí nếu ≥ 2.000.000₫, ngược lại 30.000₫), giảm giá, tổng cộng
- Nút "Tiếp tục mua hàng" và "Thanh toán"

#### Luồng hoạt động chi tiết

**Ví dụ: Khách thêm sản phẩm vào giỏ hàng**

1. Khách xem chi tiết sản phẩm → chọn biến thể (nếu có) → nhấn "Thêm vào giỏ"
2. **Nếu chưa đăng nhập:** Zustand store (`cartStore.ts`) lưu vào localStorage
3. **Nếu đã đăng nhập:** Frontend gửi `POST /api/cart` với `{ productId, quantity, variantId }`
4. Backend kiểm tra: sản phẩm `ACTIVE` → nếu có variant, kiểm tra variant tồn tại + active + đủ hàng → nếu không có variant, kiểm tra tồn kho product
5. Backend kiểm tra item đã có trong giỏ chưa:
   - **Đã có:** Cộng thêm quantity (`increment`)
   - **Chưa có:** Tạo CartItem mới
6. Frontend cập nhật icon giỏ hàng (số lượng)

**Cơ chế đồng bộ giỏ hàng (offline → online):**
- Khi khách chưa đăng nhập: giỏ hàng lưu trong localStorage
- Khi khách đăng nhập: Frontend gọi `GET /api/cart` để lấy giỏ hàng server, đồng bộ với giỏ local

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| GET | `/api/cart` | Customer+ | Lấy giỏ hàng (kèm thông tin sản phẩm + biến thể) |
| POST | `/api/cart` | Customer+ | Thêm sản phẩm vào giỏ |
| PUT | `/api/cart/:productId` | Customer+ | Cập nhật số lượng |
| DELETE | `/api/cart/:productId` | Customer+ | Xóa sản phẩm khỏi giỏ |
| DELETE | `/api/cart` | Customer+ | Xóa toàn bộ giỏ hàng |

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/cartService.ts`

- **Unique constraint:** `(userId, productId, variantId)` — cùng 1 sản phẩm + biến thể chỉ có 1 dòng trong giỏ
- **Stock validation:** Mỗi lần thêm/cập nhật đều kiểm tra tồn kho. Nếu variant → check `ProductVariant.stockQuantity`. Nếu không → check `Product.stockQuantity`
- **Xử lý null variantId:** Sản phẩm không có variant, `variantId = null`. Prisma không hỗ trợ null trong compound unique → dùng `findFirst` thay vì `findUnique`

#### Tại sao chọn cách này + Trade-offs

**Tại sao lưu giỏ hàng cả ở client (localStorage) lẫn server (database)?**
- **Client-side:** Cho phép khách xem/sửa giỏ hàng mà không cần đăng nhập → tăng tỷ lệ chuyển đổi
- **Server-side:** Khi đăng nhập, giỏ hàng được persist → khách đổi thiết bị vẫn thấy giỏ hàng
- **So sánh:** Shopee lưu giỏ hàng cả 2 nơi, đồng bộ khi đăng nhập. Tiki cũng tương tự
- **Nhược điểm:** Cần logic đồng bộ phức tạp hơn. Giỏ hàng local có thể chứa sản phẩm đã hết hàng

---

### 4.2 Tạo Đơn hàng (Hóa đơn)

#### Giao diện (UI)

**Trang checkout** (`src/pages/Checkout.tsx`):
- Form thông tin khách: email, họ tên, SĐT
- Form địa chỉ giao hàng: tỉnh/thành, quận/huyện, phường/xã, địa chỉ chi tiết (auto-fill từ địa chỉ đã lưu)
- Tùy chọn địa chỉ thanh toán khác
- Chọn hình thức vận chuyển (tiêu chuẩn, nhanh, hỏa tốc)
- Chọn phương thức thanh toán (COD, VNPay, chuyển khoản)
- Nhập mã giảm giá
- Tóm tắt đơn hàng: danh sách sản phẩm, tạm tính, phí ship, giảm giá, tổng thanh toán
- Nút "Đặt hàng"

#### Luồng hoạt động chi tiết

**⭐ Ví dụ: Khách đặt hàng (đây là luồng nghiệp vụ quan trọng nhất)**

1. Khách điền thông tin trên trang Checkout → nhấn "Đặt hàng"
2. Frontend gửi `POST /api/orders` với payload:
   ```json
   {
     "items": [{ "productId": "abc", "quantity": 2, "variantId": "xyz" }],
     "paymentMethod": "COD",
     "recipientName": "Nguyễn Văn A",
     "recipientPhone": "0901234567",
     "shippingProvince": "TP. Hồ Chí Minh",
     "shippingDistrict": "Quận 1",
     "shippingWard": "Phường Bến Nghé",
     "shippingAddress": "123 Lê Lợi",
     "voucherCode": "GIAM10",
     "shippingFee": 30000
   }
   ```
3. Backend thực hiện **8 bước trong 1 transaction** (tất cả thành công hoặc tất cả rollback):

| Bước | Hành động | Mô tả |
|------|-----------|-------|
| 1 | **Validate sản phẩm & tồn kho** | Kiểm tra từng sản phẩm: status = ACTIVE, tồn kho đủ. Nếu có variant → kiểm tra variant active + đủ hàng |
| 2 | **Tạo mã đơn hàng** | `generateOrderCode()` tạo mã dạng `ORD-20260405-0001` |
| 3 | **Tính giá** | `subtotal = Σ(unitPrice × quantity)`. unitPrice lấy giá khuyến mãi nếu có, ngược lại lấy giá gốc. Snapshot `costPrice` vào OrderItem |
| 4 | **Áp dụng voucher** | Kiểm tra: code hợp lệ, isActive, trong thời hạn, chưa vượt giới hạn sử dụng, đủ giá trị tối thiểu, chưa quá giới hạn/user. Tính giảm giá theo loại (%, cố định, miễn ship) |
| 5 | **Tạo Order** | Tạo bản ghi Order + OrderItem (snapshot giá) + Payment (PENDING) + OrderStatusHistory (→ PENDING) |
| 6 | **Trừ tồn kho** | `decrement` stockQuantity từng sản phẩm/variant. Nếu variant → rollup product stock. Tạo `InventoryTransaction` loại `ORDER_DEDUCT` cho mỗi item |
| 7 | **Xóa giỏ hàng** | Xóa các CartItem đã đặt hàng |
| 8 | **Ghi nhận voucher** | Tạo VoucherUsage + increment `Voucher.usedCount` |

4. **Nếu race condition** (2 khách đặt cùng lúc, tồn kho không đủ): Database CHECK constraint `stock_non_negative` sẽ reject transaction → backend trả lỗi "Insufficient stock — please refresh and try again"
5. **Sau transaction thành công:** Gửi email xác nhận đơn hàng (fire-and-forget — không block response)
6. Frontend nhận response → xóa giỏ hàng local → chuyển đến trang xác nhận đơn hàng

#### Logic nghiệp vụ Backend (chi tiết)

**File:** `backend/src/services/orderService.ts` — hàm `createOrder()` (dòng 27–259)

**Tại sao dùng `$transaction`?**
Giả sử hệ thống KHÔNG dùng transaction:
1. Bước 5 (tạo Order) thành công ✅
2. Bước 6 (trừ tồn kho) thất bại ❌ → đơn hàng được tạo nhưng tồn kho KHÔNG bị trừ
3. → Sai lệch dữ liệu: khách đặt hàng nhưng kho không giảm → bán quá số lượng!

Transaction đảm bảo: **tất cả bước thành công hoặc tất cả bị hủy** (ACID: Atomicity).

**Tại sao snapshot giá vào OrderItem?**
- Giá sản phẩm có thể thay đổi sau khi khách đặt hàng
- OrderItem lưu `unitPrice`, `totalPrice`, `costPrice` tại thời điểm đặt → đơn hàng cũ không bị ảnh hưởng
- **Giống Shopee:** Khi bạn mua hàng giá 100k, dù sau đó shop tăng giá lên 150k, đơn hàng bạn vẫn là 100k

**Tại sao tách `shippingAddress` trong Order (không dùng FK đến UserAddress)?**
- Nếu dùng FK: khách sửa địa chỉ sau khi đặt hàng → đơn hàng cũ sẽ hiển thị địa chỉ mới → sai!
- Order copy (snapshot) địa chỉ tại thời điểm đặt → đảm bảo lịch sử chính xác
- **Pattern này gọi là "Address Snapshot" — tiêu chuẩn trong e-commerce**

#### Cơ sở dữ liệu

```
Order {
  id              String
  orderCode       String        (unique, human-readable: "ORD-20260405-0001")
  userId          String        (FK → User)
  subtotal        Decimal       (tạm tính)
  discountAmount  Decimal       (giảm giá từ voucher)
  shippingFee     Decimal       (phí vận chuyển)
  totalAmount     Decimal       (= subtotal + shippingFee - discountAmount)
  voucherId       String?       (FK → Voucher, optional)
  recipientName   String        (tên người nhận — snapshot)
  recipientPhone  String        (SĐT — snapshot)
  shippingProvince/District/Ward/Address  String  (địa chỉ — snapshot)
  notes           String?
  trackingNumber  String?
  status          OrderStatus   (PENDING, CONFIRMED, PACKAGING, SHIPPING, DELIVERED, CANCELLED, RETURN_REQUESTED, RETURNED)
}

OrderItem {
  id              String
  orderId         String        (FK → Order)
  productId       String        (FK → Product)
  variantId       String?       (FK → ProductVariant)
  productName     String        (snapshot tên)
  productImage    String?       (snapshot ảnh)
  variantAttributes String?     (snapshot biến thể: '{"Material":"Vàng","Size":"7"}')
  quantity        Int
  unitPrice       Decimal       (snapshot giá đơn vị)
  costPrice       Decimal?      (snapshot giá vốn — dùng tính lợi nhuận)
  totalPrice      Decimal       (= unitPrice × quantity)
}
```

#### Tại sao chọn cách này + Trade-offs

**So sánh với Shopee/Tiki:**
- Shopee: Trừ tồn kho ngay khi đặt hàng (giống hệ thống này). Nếu không thanh toán trong 24h → tự động hủy đơn + hoàn kho
- Tiki: Giữ hàng 30 phút → nếu không thanh toán → hủy + hoàn kho
- **Hệ thống này:** Trừ tồn kho ngay, chưa có cơ chế tự hủy đơn chưa thanh toán (có thể bổ sung bằng cron job)

**Ưu điểm:** Đơn giản, đảm bảo 2 khách không mua cùng 1 sản phẩm cuối cùng
**Nhược điểm:** Nếu khách đặt nhưng không thanh toán (COD), tồn kho bị "khóa" → cần cơ chế hủy đơn tự động

**Module liên quan:**
- [x] **Cart:** Sau khi đặt hàng thành công, các CartItem liên quan bị xóa
- [x] **Inventory:** Mỗi OrderItem tạo 1 InventoryTransaction loại `ORDER_DEDUCT`
- [x] **Voucher:** Ghi nhận VoucherUsage, tăng usedCount
- [x] **Email:** Gửi email xác nhận đơn hàng
- [x] **Payment:** Tạo bản ghi Payment kèm đơn hàng

---

### 4.3 Xác nhận Địa chỉ giao hàng

#### Luồng hoạt động

1. Khi vào trang Checkout, Frontend gọi `GET /api/users/me/addresses`
2. Nếu có địa chỉ mặc định → auto-fill vào form giao hàng
3. Khách có thể:
   - Chọn từ danh sách địa chỉ đã lưu
   - Nhập địa chỉ mới trực tiếp
   - Tick "Địa chỉ thanh toán khác" để nhập riêng
4. Khi đặt hàng, địa chỉ được **copy vào Order** (không phải FK) → xem phần Address Snapshot ở trên

---

### 4.4 Thanh toán (Payment)

#### Giao diện (UI)

Trên trang Checkout:
- Radio buttons chọn phương thức: **COD** (thanh toán khi nhận hàng), **VNPay** (online), **Chuyển khoản ngân hàng**

#### Luồng hoạt động chi tiết

**Phương thức 1: COD (Cash on Delivery)**

1. Khách chọn COD → đặt hàng
2. Order được tạo với Payment `{ method: 'COD', status: 'PENDING' }`
3. Khi shipper giao hàng thành công → Admin/Staff cập nhật trạng thái `DELIVERED`
4. Backend tự động đổi Payment status → `PAID` (logic trong `adminUpdateOrderStatus`)

**Phương thức 2: VNPay (Online Payment)**

1. Khách chọn VNPay → đặt hàng → Order được tạo với Payment `{ method: 'VNPAY', status: 'PENDING' }`
2. Frontend gửi `POST /api/payments/vnpay/create` với `{ orderId }`
3. Backend tạo VNPay payment URL:
   - Sắp xếp tham số theo thứ tự alphabet
   - Tạo chữ ký HMAC-SHA512 bằng secret key
   - Trả URL thanh toán cho frontend
4. Frontend redirect khách đến trang VNPay
5. Khách thanh toán trên VNPay → VNPay callback về `GET /api/payments/vnpay/return`
6. Backend xác thực chữ ký (timing-safe comparison để chống timing attack):
   - Xóa hash params → sắp xếp lại → tạo HMAC → so sánh với hash VNPay gửi
   - Nếu khớp + response code = "00" → cập nhật Payment = `PAID`, Order = `CONFIRMED`
   - Nếu sai chữ ký → trả lỗi `97`

**Phương thức 3: Chuyển khoản ngân hàng (Bank Transfer)**

1. Khách chọn chuyển khoản → đặt hàng → hiển thị thông tin tài khoản ngân hàng
2. Khách tự chuyển khoản (ngoài hệ thống)
3. Admin/Staff vào trang quản lý đơn hàng → xác nhận thanh toán thủ công
4. `PUT /api/payments/manual-update` với `{ orderId, status: 'PAID' }` → cập nhật Payment + tự động chuyển Order sang `CONFIRMED`

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| POST | `/api/payments/vnpay/create` | Customer+ | Tạo URL thanh toán VNPay |
| GET | `/api/payments/vnpay/return` | Public (IPN) | Callback từ VNPay |
| PUT | `/api/payments/manual-update` | Admin | Xác nhận thanh toán thủ công |
| GET | `/api/payments/reconciliation` | Admin | Đối soát thanh toán |

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/paymentService.ts`

- **VNPay HMAC-SHA512:** `crypto.createHmac('sha512', secretKey)` → tạo chữ ký bảo mật. VNPay sẽ gửi lại chữ ký trong callback — backend so sánh bằng `crypto.timingSafeEqual` (chống timing attack)
- **Đối soát (`getReconciliation`):** Liệt kê tất cả payments, flag những mismatch:
  - Đơn đã giao (`DELIVERED`) nhưng chưa thanh toán (`PENDING`)
  - Đã thanh toán (`PAID`) nhưng đơn bị hủy (`CANCELLED`)

#### Cơ sở dữ liệu

```
Payment {
  id            String
  orderId       String          (unique, FK → Order — mỗi đơn hàng chỉ có 1 payment)
  method        PaymentMethod   (COD | VNPAY | BANK_TRANSFER)
  status        PaymentStatus   (PENDING | PAID | FAILED | REFUNDED)
  amount        Decimal
  transactionId String?         (mã giao dịch VNPay)
  paidAt        DateTime?
}
```

#### Tại sao chọn cách này + Trade-offs

**Tại sao dùng timing-safe comparison cho VNPay?**
- Nếu dùng `===` để so sánh hash: kẻ tấn công có thể đo thời gian phản hồi → dần dần đoán ra chữ ký đúng (timing attack)
- `timingSafeEqual` luôn mất cùng 1 khoảng thời gian dù đúng hay sai → chống được timing attack

**Tại sao mỗi Order chỉ có 1 Payment?**
- Đơn giản hóa logic cho đồ án. Hệ thống thực tế (Shopee) cho phép thử thanh toán nhiều lần
- **Ưu điểm:** Dễ implement, dễ đối soát
- **Nhược điểm:** Nếu thanh toán VNPay thất bại, khách phải tạo request mới

**Module liên quan:**
- [x] **Order:** Payment.orderId 1:1 với Order. Khi VNPay thành công → tự động confirm Order
- [x] **Return:** Khi hoàn tiền → Payment status chuyển sang `REFUNDED`

---

## 5. Quản lý Giao hàng (0.5đ)

#### Giao diện (UI)

**Phía Admin** (`src/pages/admin/AdminOrders.tsx`):
- Bảng đơn hàng: lọc theo trạng thái, tìm kiếm theo mã đơn/tên khách
- Xem chi tiết đơn hàng → nút chuyển trạng thái (VD: PACKAGING → SHIPPING)
- Nhập mã tracking number khi chuyển sang SHIPPING

**Phía khách** (`src/pages/account/OrderDetail.tsx`):
- Timeline hiển thị trạng thái đơn hàng (PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED)
- Hiển thị tracking number khi đã có

#### Luồng hoạt động chi tiết

**Ví dụ: Admin xử lý giao hàng**

1. Admin vào trang quản lý đơn hàng → lọc trạng thái "PACKAGING" (đang đóng gói)
2. Admin nhấn vào đơn hàng → nhấn "Giao hàng" → nhập mã tracking number
3. Frontend gửi `PUT /api/orders/:id/status` với `{ status: 'SHIPPING', trackingNumber: 'VN123456' }`
4. Backend kiểm tra: trạng thái hiện tại = `PACKAGING`, chuyển sang `SHIPPING` hợp lệ (theo bảng VALID_TRANSITIONS)
5. Backend cập nhật: `Order.status = 'SHIPPING'`, `Order.trackingNumber = 'VN123456'`, tạo OrderStatusHistory
6. Backend gửi email thông báo giao hàng (chứa tracking number) cho khách

**Khi shipper giao thành công:**

1. Admin cập nhật trạng thái `SHIPPING → DELIVERED`
2. Backend tự động: đặt `Payment.status = 'PAID'` + `Payment.paidAt = now()` (đặc biệt quan trọng cho COD)
3. Backend gửi email xác nhận giao hàng cho khách

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/orderService.ts` — hàm `adminUpdateOrderStatus()` (dòng 390–448)

**Bảng chuyển trạng thái (State Machine):**

```
PENDING ──→ CONFIRMED ──→ PACKAGING ──→ SHIPPING ──→ DELIVERED
   │            │
   ↓            ↓
CANCELLED  CANCELLED
                                         ↓ (khách yêu cầu)
                                    RETURN_REQUESTED ──→ RETURNED
```

| Từ trạng thái | Có thể chuyển sang |
|----------|----------|
| PENDING | CONFIRMED, CANCELLED |
| CONFIRMED | PACKAGING, CANCELLED |
| PACKAGING | SHIPPING |
| SHIPPING | DELIVERED |
| DELIVERED | *(khách yêu cầu trả → RETURN_REQUESTED)* |
| CANCELLED | *(kết thúc)* |
| RETURN_REQUESTED | RETURNED |
| RETURNED | *(kết thúc)* |

**Side effects khi chuyển trạng thái:**
- `→ DELIVERED`: Auto-mark Payment = PAID (COD tự thanh toán)
- `→ CANCELLED`: Hoàn lại tồn kho + tạo InventoryTransaction `RETURN_ADD`
- `→ SHIPPING`: Gửi email + lưu tracking number
- `→ DELIVERED`: Gửi email xác nhận giao hàng

#### Tại sao chọn cách này + Trade-offs

**Tại sao dùng state machine (bảng chuyển trạng thái)?**
- Ngăn chặn trạng thái vô lý: VD đơn hàng đang "Đang giao" không thể nhảy thẳng về "Chờ xác nhận"
- Mỗi chuyển trạng thái tạo 1 bản ghi `OrderStatusHistory` → biết ai thay đổi, lúc nào, ghi chú gì
- **So sánh:** Shopee, Lazada đều dùng state machine cho đơn hàng — đây là pattern chuẩn
- **Ưu điểm:** Đảm bảo logic nhất quán, dễ debug, có audit trail
- **Nhược điểm:** Thêm trạng thái mới cần sửa bảng VALID_TRANSITIONS

**Tại sao không tích hợp API đơn vị vận chuyển (GHN, GHTK)?**
- Scope đồ án đã đủ phức tạp với state machine + tracking number thủ công
- Có thể mở rộng sau: gọi API GHN để tạo phiếu gửi, tự động cập nhật trạng thái

**Module liên quan:**
- [x] **Payment:** Auto-mark PAID khi DELIVERED
- [x] **Inventory:** Khi hủy đơn → hoàn tồn kho
- [x] **Email:** Gửi email theo từng trạng thái
- [x] **Return:** Chỉ đơn DELIVERED mới được yêu cầu đổi trả

---

## 6. Quản lý Trạng thái đơn hàng + Lịch sử mua hàng (0.5đ)

### 6.1 Trạng thái đơn hàng (OrderStatusHistory)

#### Giao diện (UI)

**Phía khách** (`src/pages/account/OrderDetail.tsx`):
- Timeline trực quan: mỗi trạng thái là 1 điểm trên timeline, highlight trạng thái hiện tại
- Hiển thị: thời gian, người thay đổi, ghi chú (nếu có)

**Phía Admin** (`src/pages/admin/AdminOrders.tsx`):
- Chi tiết đơn hàng hiển thị toàn bộ lịch sử chuyển trạng thái
- Mỗi entry: thời gian, từ trạng thái nào → sang trạng thái nào, ai thay đổi, ghi chú

#### Cơ sở dữ liệu

```
OrderStatusHistory {
  id          String
  orderId     String        (FK → Order)
  fromStatus  OrderStatus?  (null cho entry đầu tiên: "→ PENDING")
  toStatus    OrderStatus
  note        String?
  changedBy   String        (FK → User — khách hoặc admin/staff)
  createdAt   DateTime
}
```

#### Logic nghiệp vụ

- Mỗi lần gọi `adminUpdateOrderStatus()`, `cancelMyOrder()`, `createReturnRequest()` → tự động tạo 1 bản ghi OrderStatusHistory
- `changedBy` lưu userId của người thay đổi → biết là khách tự hủy hay admin xử lý
- Truy vấn: `statusHistory: { orderBy: { createdAt: 'asc' } }` → timeline từ cũ → mới

### 6.2 Lịch sử mua hàng (Customer)

#### Giao diện (UI)

**Trang lịch sử đơn hàng** (`src/pages/account/OrderHistory.tsx`):
- Tabs lọc theo trạng thái: Tất cả | Chờ xác nhận | Đã xác nhận | Đang đóng gói | Đang giao | Đã giao | Đã hủy | Yêu cầu trả | Đã trả
- Tìm kiếm theo mã đơn hàng (client-side filter)
- Phân trang (8 đơn/trang)
- Bảng desktop / card mobile (responsive)
- Nút "Mua lại" (re-add tất cả items vào giỏ hàng)

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| GET | `/api/orders/me` | Customer+ | Danh sách đơn hàng của khách (phân trang, lọc status) |
| GET | `/api/orders/me/:id` | Customer+ | Chi tiết 1 đơn hàng |
| PUT | `/api/orders/me/:id/cancel` | Customer+ | Khách tự hủy đơn (chỉ PENDING) |

#### Logic nghiệp vụ

- **Lọc multi-status:** Query parameter `status=PENDING|CONFIRMED` → backend parse thành `{ status: { in: ['PENDING', 'CONFIRMED'] } }`
- **Hủy đơn hàng (khách):** Chỉ cho phép khi status = `PENDING`. Backend gọi `cancelOrderTransaction()` → hoàn kho + tạo InventoryTransaction `RETURN_ADD` + gửi email hủy đơn
- **Mua lại:** Frontend lấy items từ đơn cũ → gọi `addItem()` từng sản phẩm vào cart

#### Tại sao chọn cách này + Trade-offs

**Tại sao chỉ cho khách hủy khi PENDING?**
- Sau khi đơn đã được xác nhận (CONFIRMED), cửa hàng có thể đã bắt đầu chuẩn bị hàng → hủy gây thiệt hại
- Shopee cho hủy đến khi "Đang xử lý" (tương đương CONFIRMED). Tiki cho hủy đến khi "Đang giao"
- **Hệ thống này chọn cách bảo thủ hơn** (chỉ PENDING) — Admin vẫn có thể hủy CONFIRMED
- **Ưu điểm:** Giảm rủi ro cho cửa hàng
- **Nhược điểm:** Khách cần liên hệ admin để hủy đơn đã xác nhận

---

## 7. Quản lý Kho — Nhập/Xuất kho (0.5đ)

#### Giao diện (UI)

**Trang quản lý kho** (`src/pages/admin/AdminInventory.tsx`):
- **Tab Giao dịch kho:** Bảng lịch sử giao dịch (sản phẩm, loại, số lượng, lý do, nhân viên, thời gian). Lọc theo loại giao dịch, sản phẩm, nhà cung cấp
- **Tab Cảnh báo hết hàng:** Danh sách sản phẩm có tồn kho ≤ mức tối thiểu (minStockLevel)
- **Tab Phiếu nhập hàng (GRN):** Danh sách phiếu nhập (xem Module 8)
- Nút "Tạo giao dịch mới" → form nhập: sản phẩm, biến thể, loại, số lượng, giá vốn, lý do

#### Luồng hoạt động chi tiết

**Ví dụ: Staff điều chỉnh tồn kho (kiểm kê thực tế)**

1. Staff vào trang quản lý kho → nhấn "Tạo giao dịch mới"
2. Chọn sản phẩm, loại = `ADJUSTMENT`, số lượng = -5 (tồn kho thực tế ít hơn hệ thống 5 cái), lý do = "Kiểm kê tháng 4"
3. Frontend gửi `POST /api/inventory` với `{ productId, type: 'ADJUSTMENT', quantity: -5, reason: '...' }`
4. Backend trong transaction:
   - Nếu có variant: `productVariant.stockQuantity += (-5)` → `rollupProductStock()` cập nhật product
   - Nếu không variant: `product.stockQuantity += (-5)`
   - Tạo bản ghi `InventoryTransaction`
5. Nếu stock giảm xuống dưới 0 → CHECK constraint `stock_non_negative` bắt lỗi → rollback

**5 loại giao dịch kho:**

| Loại | Ý nghĩa | Quantity | Trigger |
|------|---------|----------|---------|
| `IMPORT` | Nhập kho từ nhà cung cấp | + (dương) | Xác nhận GRN |
| `EXPORT` | Xuất kho (không qua đơn hàng) | − (âm) | Thủ công |
| `ADJUSTMENT` | Điều chỉnh kiểm kê | +/− | Thủ công |
| `ORDER_DEDUCT` | Trừ kho khi đặt hàng | − (âm) | Tự động khi tạo Order |
| `RETURN_ADD` | Hoàn kho khi hủy/trả đơn | + (dương) | Tự động khi hủy Order hoặc hoàn tiền Return |

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| POST | `/api/inventory` | Staff+ | Tạo giao dịch kho (IMPORT/EXPORT/ADJUSTMENT) |
| GET | `/api/inventory` | Staff+ | Danh sách giao dịch (phân trang, lọc type/product/supplier) |
| GET | `/api/inventory/low-stock` | Staff+ | Cảnh báo hết hàng (product + variant level) |

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/inventoryService.ts`

- **`createTransaction()`:** Tính `stockChange` dựa trên type:
  - `IMPORT` / `RETURN_ADD` → `+Math.abs(quantity)` (luôn dương)
  - `EXPORT` / `ORDER_DEDUCT` → `-Math.abs(quantity)` (luôn âm)
  - `ADJUSTMENT` → giữ nguyên dấu (có thể +/−)
- **`getLowStockAlerts()`:** Dùng raw SQL để query cả product-level (sản phẩm không có variant) và variant-level → trả danh sách gộp

#### Cơ sở dữ liệu

```
InventoryTransaction {
  id          String
  productId   String          (FK → Product)
  variantId   String?         (FK → ProductVariant, optional)
  type        InventoryType   (IMPORT | EXPORT | ADJUSTMENT | ORDER_DEDUCT | RETURN_ADD)
  quantity    Int             (+ hoặc −)
  costPrice   Decimal?        (giá vốn tại thời điểm giao dịch)
  reason      String?         (VD: "Order ORD-20260405-0001", "GRN GRN-2026-0003")
  supplierId  String?         (FK → Supplier, cho giao dịch nhập)
  staffId     String          (FK → User, nhân viên thực hiện)
  orderId     String?         (FK → Order, cho ORDER_DEDUCT và RETURN_ADD)
  orderItemId String?         (FK → OrderItem)
  grnId       String?         (FK → GoodsReceiptNote)
  createdAt   DateTime
}
```

#### Tại sao chọn cách này + Trade-offs

**Tại sao ghi nhận mọi thay đổi kho qua InventoryTransaction?**
- Đây là pattern "Audit Log cho kho hàng" — biết chính xác tồn kho thay đổi khi nào, do ai, vì lý do gì
- Nếu chỉ lưu con số tồn kho hiện tại mà không có lịch sử → không thể truy vết khi số liệu sai
- **So sánh:** Mọi phần mềm quản lý kho chuyên nghiệp (ERP) đều dùng pattern này
- **Ưu điểm:** Truy vết 100%, có thể tính lại tồn kho bất kỳ thời điểm nào
- **Nhược điểm:** Bảng InventoryTransaction lớn dần theo thời gian → cần index tốt

**Tại sao dùng CHECK constraint `stock_non_negative`?**
- Ngăn tồn kho âm ở **tầng database** (tầng cuối cùng), bất kể lỗi logic ở application layer
- Khi 2 request trừ kho đồng thời (race condition) → 1 trong 2 sẽ bị database reject
- **Đây là "safety net" — dù application code bỏ sót kiểm tra, database vẫn bảo vệ**

**Module liên quan:**
- [x] **Order:** Tạo ORDER_DEDUCT khi đặt hàng, RETURN_ADD khi hủy đơn
- [x] **Return:** RETURN_ADD khi hoàn tiền
- [x] **GRN:** IMPORT khi xác nhận phiếu nhập hàng
- [x] **Product:** stockQuantity luôn được rollup từ variants

---

## 8. Nhà cung cấp + Phiếu nhập hàng GRN (0.25đ)

### 8.1 Nhà cung cấp (Supplier)

#### Giao diện (UI)

**Trang quản lý nhà cung cấp** (`src/pages/admin/AdminSuppliers.tsx`):
- Bảng danh sách: tên, liên hệ, email, SĐT, mã số thuế, điều khoản thanh toán
- CRUD: thêm, sửa, xóa nhà cung cấp

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| GET | `/api/suppliers` | Staff+ | Danh sách NCC |
| POST | `/api/suppliers` | Admin | Tạo NCC |
| PUT | `/api/suppliers/:id` | Admin | Sửa NCC |
| DELETE | `/api/suppliers/:id` | Admin | Xóa NCC |

### 8.2 Phiếu nhập hàng — GRN (Goods Receipt Note)

#### Luồng hoạt động chi tiết

**Ví dụ: Staff nhập hàng từ nhà cung cấp**

1. Staff vào trang quản lý kho → tab "Phiếu nhập hàng" → nhấn "Tạo phiếu nhập"
2. Chọn nhà cung cấp, ngày nhập, số tham chiếu (optional)
3. Thêm từng dòng sản phẩm: chọn sản phẩm, biến thể (nếu có), số lượng nhập, giá vốn/đơn vị
4. Frontend gửi `POST /api/grn`
5. Backend validate: NCC tồn tại, tất cả sản phẩm tồn tại, sản phẩm có variant phải có variantId
6. Backend tạo mã phiếu: `GRN-2026-0001` (năm-số tự tăng)
7. Backend tạo GRN ở trạng thái **DRAFT** (chưa ảnh hưởng tồn kho)

**Xác nhận phiếu nhập (DRAFT → CONFIRMED):**

8. Staff kiểm tra lại phiếu → nhấn "Xác nhận"
9. Frontend gửi `PUT /api/grn/:id/confirm`
10. Backend trong transaction:
    - Mỗi dòng sản phẩm: `stockQuantity += quantity` → rollup nếu variant
    - Mỗi dòng: tạo `InventoryTransaction` loại `IMPORT` với `grnId`
    - Đổi GRN status → `CONFIRMED`, ghi `confirmedAt`
11. Tồn kho được cập nhật!

**Nhập hàng loạt (Bulk Import):**
- Upload file CSV chứa cột: SKU, quantity, costPrice
- Backend resolve SKU → productId/variantId → tự động tạo GRN + confirm luôn

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| POST | `/api/grn` | Staff+ | Tạo phiếu nhập (DRAFT) |
| GET | `/api/grn` | Staff+ | Danh sách phiếu nhập |
| GET | `/api/grn/:id` | Staff+ | Chi tiết phiếu nhập |
| PUT | `/api/grn/:id/confirm` | Staff+ | Xác nhận phiếu nhập (cập nhật kho) |

#### Cơ sở dữ liệu

```
GoodsReceiptNote {
  id              String
  grnCode         String    (unique: "GRN-2026-0001")
  supplierId      String    (FK → Supplier)
  staffId         String    (FK → User)
  status          String    (DRAFT | CONFIRMED)
  receiptDate     DateTime
  referenceNumber String?   (số hóa đơn NCC)
  notes           String?
  totalCost       Decimal   (tổng giá trị nhập)
  confirmedAt     DateTime?
}

GoodsReceiptNoteItem {
  id          String
  grnId       String    (FK → GoodsReceiptNote)
  productId   String    (FK → Product)
  variantId   String?   (FK → ProductVariant)
  quantity    Int
  unitCost    Decimal   (giá vốn/đơn vị)
}
```

#### Tại sao chọn cách này + Trade-offs

**Tại sao phiếu nhập có 2 bước (DRAFT → CONFIRMED)?**
- **Bước DRAFT:** Staff nhập liệu → kiểm tra lại → sửa nếu sai
- **Bước CONFIRMED:** Xác nhận → tồn kho được cập nhật
- Nếu nhập liệu sai mà cập nhật kho ngay → phải tạo giao dịch điều chỉnh ngược (phức tạp)
- **So sánh:** SAP, Odoo đều dùng quy trình 2 bước cho phiếu nhập kho

**Module liên quan:**
- [x] **Inventory:** Xác nhận GRN tạo InventoryTransaction loại IMPORT
- [x] **Product:** stockQuantity tăng sau khi xác nhận GRN
- [x] **Supplier:** GRN liên kết đến Supplier → biết hàng nhập từ NCC nào

---

## 9. Khuyến mãi / Voucher (0.25đ)

#### Giao diện (UI)

**Trang quản lý voucher** (`src/pages/admin/AdminVouchers.tsx`):
- Bảng danh sách: mã code, loại, giá trị, ngày hiệu lực, lượt dùng, trạng thái
- Form tạo/sửa: nhập code, chọn loại, giá trị, min order, max discount, giới hạn lượt dùng, chọn danh mục/sản phẩm áp dụng

**Phía khách** (trang Cart + Checkout):
- Ô nhập mã giảm giá → nhấn "Áp dụng" → hiển thị số tiền giảm

#### Luồng hoạt động chi tiết

**Ví dụ: Khách áp dụng voucher giảm 10%**

1. Khách nhập mã "GIAM10" vào ô voucher trên trang giỏ hàng
2. Frontend gửi `POST /api/vouchers/validate` với `{ code: 'GIAM10', subtotal: 500000 }`
3. Backend kiểm tra:
   - ✅ Code tồn tại và `isActive = true`
   - ✅ Trong thời hạn (`validFrom ≤ now ≤ validTo`)
   - ✅ Chưa vượt giới hạn sử dụng tổng (`usedCount < usageLimit`)
   - ✅ Đủ giá trị tối thiểu (`subtotal ≥ minOrderValue`)
   - ✅ Khách chưa dùng quá giới hạn/người (`VoucherUsage count < usageLimitPerUser`)
4. Backend tính giảm giá:
   - `PERCENTAGE`: `500000 × 10 / 100 = 50000`. Nếu có `maxDiscount = 30000` → chỉ giảm 30000
   - `FIXED_AMOUNT`: Giảm cố định (VD: 50000₫)
   - `FREE_SHIPPING`: Giảm bằng phí ship
5. Frontend hiển thị số tiền giảm, cập nhật tổng thanh toán

**3 loại voucher:**

| Loại | Ý nghĩa | Ví dụ |
|------|---------|-------|
| `PERCENTAGE` | Giảm theo % (có cap) | Giảm 10%, tối đa 50.000₫ |
| `FIXED_AMOUNT` | Giảm số tiền cố định | Giảm 100.000₫ |
| `FREE_SHIPPING` | Miễn phí vận chuyển | Miễn ship |

#### Cơ sở dữ liệu

```
Voucher {
  id                String
  code              String    (unique, VD: "GIAM10")
  type              VoucherType
  value             Decimal   (% hoặc số tiền)
  minOrderValue     Decimal?  (giá trị đơn tối thiểu)
  maxDiscount       Decimal?  (giảm tối đa — chỉ cho PERCENTAGE)
  usageLimit        Int?      (giới hạn tổng lượt dùng)
  usageLimitPerUser Int?      (giới hạn/khách hàng)
  usedCount         Int       (đếm lượt đã dùng)
  validFrom         DateTime
  validTo           DateTime
  isActive          Boolean
}

VoucherCategory { voucherId, categoryId }   // Áp dụng cho danh mục cụ thể
VoucherProduct   { voucherId, productId }   // Áp dụng cho sản phẩm cụ thể
VoucherUsage     { voucherId, userId, orderId }  // Ghi nhận lượt dùng
```

**Lưu ý:** Nếu `VoucherCategory` và `VoucherProduct` đều rỗng → voucher áp dụng cho TẤT CẢ sản phẩm.

#### Tại sao chọn cách này + Trade-offs

**Tại sao cần `usageLimitPerUser`?**
- Tránh 1 khách dùng mã giảm giá nhiều lần → thua lỗ
- Shopee giới hạn mỗi voucher chỉ dùng 1 lần/khách

**Tại sao validate voucher 2 lần (ở Cart và ở createOrder)?**
- Lần 1 (Cart): Cho khách xem trước số tiền giảm
- Lần 2 (createOrder): Kiểm tra lại tại thời điểm đặt hàng (voucher có thể hết hạn hoặc hết lượt trong khoảng giữa)

**Module liên quan:**
- [x] **Order:** createOrder validate + áp dụng voucher, tạo VoucherUsage
- [x] **Cart:** Frontend hiển thị giảm giá khi validate thành công

---

## 10. Đổi / Trả hàng

#### Giao diện (UI)

**Phía khách** (`src/pages/account/OrderDetail.tsx`):
- Nút "Yêu cầu trả hàng" chỉ hiện khi đơn hàng có status = `DELIVERED` và trong vòng 7 ngày
- Dialog nhập lý do trả hàng

**Phía Admin** (qua `adminService.ts` — returns endpoints):
- Danh sách yêu cầu trả hàng (lọc theo status)
- Chi tiết yêu cầu: thông tin đơn hàng, lý do khách, ảnh chứng cứ
- Nút Duyệt (nhập số tiền hoàn) / Từ chối (nhập lý do)
- Sau khi duyệt: nút "Xử lý hoàn tiền"

#### Luồng hoạt động chi tiết

**Ví dụ: Khách trả hàng → Admin duyệt → Hoàn tiền**

1. Khách vào chi tiết đơn hàng (đã giao) → nhấn "Yêu cầu trả hàng" → nhập lý do: "Sản phẩm bị lỗi"
2. Frontend gửi `POST /api/orders/me/:id/return` với `{ reason: 'Sản phẩm bị lỗi' }`
3. Backend kiểm tra:
   - ✅ Đơn hàng tồn tại, thuộc về khách này
   - ✅ Status = `DELIVERED`
   - ✅ Trong vòng 7 ngày từ ngày giao (tính từ `Order.updatedAt`)
   - ✅ Chưa có yêu cầu trả hàng đang xử lý
4. Backend tạo `ReturnRequest` (status = `PENDING`) + chuyển Order status → `RETURN_REQUESTED`
5. Admin xem yêu cầu trả hàng → nhấn "Duyệt" → nhập số tiền hoàn = 450000₫
6. `PUT /api/returns/:id/approve` → ReturnRequest status → `APPROVED`, lưu refundAmount
7. Admin nhấn "Xử lý hoàn tiền" → chọn phương thức hoàn (chuyển khoản)
8. `POST /api/returns/:id/refund` → Backend trong transaction:
   - ReturnRequest status → `COMPLETED`
   - Payment status → `REFUNDED`
   - Hoàn tồn kho: mỗi OrderItem → `stockQuantity += quantity` → rollup variant → tạo InventoryTransaction `RETURN_ADD`
   - Order status → `RETURNED`

**Nếu Admin từ chối:**
- `PUT /api/returns/:id/reject` → ReturnRequest status → `REJECTED`
- Order status quay về `DELIVERED` (khách vẫn giữ hàng)

#### Trạng thái Return Request

```
PENDING ──→ APPROVED ──→ COMPLETED
   │
   ↓
REJECTED (Order quay về DELIVERED)
```

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| POST | `/api/orders/me/:id/return` | Customer+ | Tạo yêu cầu trả hàng |
| GET | `/api/returns` | Staff+ | Danh sách yêu cầu trả hàng |
| GET | `/api/returns/:id` | Staff+ | Chi tiết yêu cầu |
| PUT | `/api/returns/:id/approve` | Admin | Duyệt (nhập refundAmount) |
| PUT | `/api/returns/:id/reject` | Admin | Từ chối (nhập adminNotes) |
| POST | `/api/returns/:id/refund` | Admin | Xử lý hoàn tiền |

#### Cơ sở dữ liệu

```
ReturnRequest {
  id           String
  orderId      String        (FK → Order)
  userId       String        (FK → User)
  reason       String
  evidence     String[]      (URLs ảnh chứng cứ)
  status       ReturnStatus  (PENDING | APPROVED | REJECTED | REFUND_PROCESSING | COMPLETED)
  refundAmount Decimal?
  refundMethod String?       (ORIGINAL | STORE_CREDIT | BANK_TRANSFER)
  adminNotes   String?
  processedBy  String?       (FK → User — admin/staff xử lý)
  processedAt  DateTime?
}
```

#### Tại sao chọn cách này + Trade-offs

**Tại sao giới hạn 7 ngày?**
- Theo Luật Bảo vệ Quyền lợi Người tiêu dùng Việt Nam, khách hàng có quyền trả hàng trong vòng 7 ngày
- Shopee: 7-15 ngày tùy loại hàng. Tiki: 30 ngày
- Con số 7 ngày hardcode trong code → có thể đưa vào SystemSetting để admin tùy chỉnh

**Tại sao trả hàng ở mức đơn hàng (không phải từng sản phẩm)?**
- Đơn giản hóa cho scope đồ án. Thực tế Shopee cho trả từng sản phẩm
- **Ưu điểm:** Logic đơn giản, 1 return request = 1 order
- **Nhược điểm:** Khách muốn trả 1 trong 3 sản phẩm phải trả cả đơn. Admin có thể workaround bằng cách chỉ hoàn tiền 1 phần (refundAmount < totalAmount)

**Module liên quan:**
- [x] **Order:** Status chuyển DELIVERED → RETURN_REQUESTED → RETURNED
- [x] **Payment:** Status chuyển PAID → REFUNDED
- [x] **Inventory:** Hoàn kho tất cả items khi refund

---

## 11. Báo cáo Doanh thu (0.25đ)

#### Giao diện (UI)

**Trang Dashboard** (`src/pages/admin/AdminDashboard.tsx`):
- KPI cards: tổng doanh thu, tổng đơn hàng, tổng khách hàng, tổng sản phẩm
- Biểu đồ doanh thu theo tháng (line/bar chart)
- Đơn hàng theo trạng thái (pie chart)
- Top sản phẩm bán chạy

**Trang Báo cáo** (`src/pages/admin/AdminReports.tsx`):
- Lọc theo khoảng thời gian (dateFrom, dateTo)
- Chọn sections xuất: revenue, orders, products, customers, inventory
- Nút "Xuất CSV" → tải file CSV

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| GET | `/api/reports/dashboard` | Admin | KPI tổng quan (users, products, orders, reviews, revenue) |
| GET | `/api/reports/revenue` | Admin | Doanh thu theo tháng (raw SQL aggregation) |
| GET | `/api/reports/orders-by-status` | Admin | Đơn hàng phân nhóm theo trạng thái |
| GET | `/api/reports/top-selling` | Admin | Top sản phẩm bán chạy |
| GET | `/api/reports/customers` | Admin | Phân tích khách hàng (tổng chi tiêu, giá trị trung bình) |
| POST | `/api/reports/export` | Admin | Xuất báo cáo CSV |

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/reportService.ts`

- **Doanh thu (`getRevenueByMonth`):** Chỉ tính đơn hàng `DELIVERED` (đã giao thành công). Dùng raw SQL:
  ```sql
  SELECT EXTRACT(MONTH FROM "createdAt") AS month,
         EXTRACT(YEAR FROM "createdAt") AS year,
         SUM("totalAmount") AS total
  FROM orders
  WHERE status = 'DELIVERED'
  GROUP BY year, month
  ```
- **Top bán chạy (`getTopSellingProducts`):** Group OrderItem theo productId → SUM quantity → sort DESC → join Product info
- **Phân tích khách hàng (`getCustomerAnalytics`):** Raw SQL join User + Order → tính orderCount, totalSpending, avgOrderValue, lastOrderDate → sort by totalSpending DESC
- **CSV export (`exportToCsv`):** Chuyển data thành format CSV với sections: Revenue, Orders, Top Selling, Customers, Inventory

#### Tại sao chọn cách này

- Dùng raw SQL (`$queryRaw`) cho aggregation phức tạp vì Prisma không hỗ trợ `GROUP BY` + `EXTRACT` natively
- Chỉ tính `DELIVERED` orders cho doanh thu → phản ánh doanh thu thực tế (không tính đơn hủy/trả)
- CSV format vì đơn giản, mở được bằng Excel — phù hợp cho cửa hàng nhỏ

---

## 12. Báo cáo Tồn kho (0.25đ)

#### Giao diện (UI)

**Trang quản lý kho** (`src/pages/admin/AdminInventory.tsx`) — tab "Cảnh báo hết hàng":
- Bảng: tên sản phẩm, SKU, SKU biến thể, thông tin biến thể, tồn kho hiện tại, mức tối thiểu
- Badge màu: đỏ (< 5), vàng (5-10), xanh (> 10)

**Trang Báo cáo** → section "Inventory":
- Xuất CSV danh sách sản phẩm: tên, SKU, tồn kho, giá bán, giá vốn

#### API Endpoints

| Method | URL | Auth | Mô tả |
|--------|-----|------|--------|
| GET | `/api/inventory/low-stock` | Staff+ | Cảnh báo hết hàng (product + variant) |
| POST | `/api/reports/export` (section: inventory) | Admin | Xuất tồn kho dạng CSV |

#### Logic nghiệp vụ Backend

**File:** `backend/src/services/inventoryService.ts` — hàm `getLowStockAlerts()`

- **Product-level alerts:** Sản phẩm KHÔNG có variant, `stockQuantity ≤ minStockLevel`
- **Variant-level alerts:** Sản phẩm CÓ variant, mỗi variant active có `stockQuantity ≤ product.minStockLevel`
- Dùng raw SQL vì cần JOIN + điều kiện khác nhau cho 2 loại

**Export tồn kho** (`reportService.ts` → `getExportData` section "inventory"):
```
Product.findMany({ select: { name, sku, stockQuantity, price, costPrice } })
```

---

## 13. Biểu mẫu / Templates (0.25đ)

#### Giao diện (UI)

**Trang nội dung** (`src/pages/admin/AdminContent.tsx`):
- Tab "Email Templates": danh sách templates (tên, slug, trigger event, trạng thái)
- Sửa nội dung template (subject + body) với biến `{{variable}}`

#### Các biểu mẫu trong hệ thống

| Template | Trigger | Biến {{}} |
|----------|---------|-----------|
| Order Confirmation | Đặt hàng thành công | customerName, orderNumber, orderTotal |
| Shipping Notification | Đơn chuyển sang SHIPPING | customerName, orderNumber, trackingNumber |
| Delivery Confirmed | Đơn chuyển sang DELIVERED | customerName, orderNumber |
| Order Cancelled | Đơn bị hủy | customerName, orderNumber, orderTotal |
| Password Reset | Quên mật khẩu | customerName, resetUrl |
| Welcome | Đăng ký thành công | customerName |

#### Logic nghiệp vụ Backend

**Files:** `backend/src/services/emailService.ts`, `backend/src/utils/emailTemplates.ts`

- **Template engine:** `renderTemplate()` thay thế `{{variable}}` bằng giá trị thực
- **buildEmailFromTemplate():** Lấy template từ database → render → wrap trong HTML layout branded
- **Fallback:** Nếu template không tồn tại hoặc `isActive = false` → silent fail (không gửi email)
- **SMTP:** Dùng Nodemailer. Nếu không có SMTP config → tự tạo Ethereal test account (email không gửi thật, chỉ preview)

#### Biểu mẫu khác

- **Mã đơn hàng:** `ORD-YYYYMMDD-XXXX` (file: `backend/src/utils/orderCode.ts`)
- **Mã phiếu nhập:** `GRN-YYYY-XXXX` (file: `backend/src/services/grnService.ts`)
- **CSV export:** Format header + data rows cho revenue, orders, products, customers, inventory (file: `backend/src/services/reportService.ts`)

---

## 14. Bảng tổng hợp

| # | Yêu cầu CLO3 | Điểm | Module | Frontend Key Files | Backend Key Files |
|---|--------------|------|--------|-------------------|-------------------|
| 1 | QL nhân viên/quản lý | 0.5 | Account-Staff | `AdminStaff.tsx` | `userService.ts` |
| 2 | QL khách hàng | 0.5 | Account-Customer | `EditProfile.tsx`, `ManageAddresses.tsx`, `SignUp/SignIn.tsx` | `authController.ts`, `userService.ts`, `addressService.ts` |
| 3 | QL danh mục, sản phẩm, tìm kiếm | 0.5 | Products & Categories | `AdminProducts.tsx`, `AdminProductForm.tsx`, `Category.tsx` | `productService.ts`, `variantService.ts`, `categoryService.ts` |
| 4 | QL mua bán (giỏ hàng, hóa đơn, thanh toán) | 0.5 | Sales | `Cart.tsx`, `Checkout.tsx` | `cartService.ts`, `orderService.ts`, `paymentService.ts` |
| 5 | QL giao hàng | 0.5 | Shipping | `AdminOrders.tsx` | `orderService.ts` (adminUpdateOrderStatus) |
| 6 | QL trạng thái đơn hàng + lịch sử | 0.5 | Order Status & History | `OrderHistory.tsx`, `OrderDetail.tsx` | `orderService.ts` (getMyOrders, VALID_TRANSITIONS) |
| 7 | QL kho, nhập xuất kho | 0.5 | Inventory | `AdminInventory.tsx` | `inventoryService.ts`, `grnService.ts` |
| 8 | QL nhà cung cấp + nhập hàng | 0.25 | Suppliers & GRN | `AdminSuppliers.tsx` | `supplierService.ts`, `grnService.ts` |
| 9 | QL khuyến mãi | 0.25 | Vouchers | `AdminVouchers.tsx` | `voucherService.ts` |
| 10 | Đổi/trả hàng | — | Returns | `OrderDetail.tsx` (return dialog) | `returnService.ts` |
| 11 | Thống kê doanh thu | 0.25 | Revenue Reports | `AdminDashboard.tsx`, `AdminReports.tsx` | `reportService.ts` |
| 12 | Thống kê tồn kho | 0.25 | Inventory Reports | `AdminInventory.tsx` (low-stock tab) | `inventoryService.ts` (getLowStockAlerts) |
| 13 | Biểu mẫu | 0.25 | Templates | `AdminContent.tsx` (email templates) | `emailService.ts`, `emailTemplates.ts`, `reportService.ts` (CSV) |

**Tổng: 4.75đ / CLO3**

---

## 15. Sơ đồ Cross-Module Dependencies

```
                          ┌─────────────┐
                          │   PRODUCT   │
                          │  (Sản phẩm) │
                          └──────┬──────┘
                     ┌───────────┼───────────┐
                     ↓           ↓           ↓
              ┌──────────┐ ┌──────────┐ ┌──────────┐
              │   CART   │ │ INVENTORY│ │ CATEGORY │
              │ (Giỏ)   │ │  (Kho)   │ │(Danh mục)│
              └────┬─────┘ └────┬─────┘ └──────────┘
                   ↓            ↑
              ┌──────────┐      │
              │  ORDER   │──────┘ (ORDER_DEDUCT / RETURN_ADD)
              │(Đơn hàng)│
              └──┬───┬───┘
                 │   │
        ┌────────┘   └────────┐
        ↓                     ↓
  ┌──────────┐          ┌──────────┐
  │ PAYMENT  │          │  RETURN  │
  │(Thanh toán│          │ (Trả hàng│
  └──────────┘          └──────────┘
        ↑                     │
        │    (REFUNDED)       │ (RETURN_ADD → Inventory)
        └─────────────────────┘

  ┌──────────┐     ┌──────────┐     ┌──────────┐
  │ VOUCHER  │────→│  ORDER   │     │ SUPPLIER │
  │(Khuyến mãi)    │(áp dụng) │     │ (NCC)    │
  └──────────┘     └──────────┘     └────┬─────┘
                                         ↓
                                   ┌──────────┐
                                   │   GRN    │──→ INVENTORY (IMPORT)
                                   │(Phiếu nhập)
                                   └──────────┘

  ┌──────────┐     ┌──────────┐
  │   USER   │────→│  ORDER   │ (userId)
  │(Tài khoản)────→│  CART    │ (userId)
  │          │────→│ REVIEW   │ (userId)
  │          │────→│ WISHLIST │ (userId)
  └──────────┘     └──────────┘

  ┌──────────┐
  │  EMAIL   │ ← triggered by: Order status changes, Auth events
  │(Templates)│
  └──────────┘

  ┌──────────┐
  │ AUDIT LOG│ ← tracks all POST/PUT/PATCH/DELETE by Staff/Admin
  └──────────┘
```

### Tóm tắt quan hệ chính

1. **Order là trung tâm:** Kết nối Product, Cart, Payment, Inventory, Voucher, Return, User, Email
2. **Inventory là audit trail:** Mọi thay đổi tồn kho (đặt hàng, hủy, nhập, trả, điều chỉnh) đều tạo InventoryTransaction
3. **Product có 2 lớp stock:** Product.stockQuantity (tổng) và ProductVariant.stockQuantity (chi tiết) — luôn được rollup đồng bộ
4. **Address Snapshot:** Order copy địa chỉ, không FK — đảm bảo lịch sử chính xác
5. **Price Snapshot:** OrderItem lưu giá tại thời điểm mua — không bị ảnh hưởng khi giá thay đổi sau

---

> **Ghi chú cuối:** Tài liệu này phản ánh trạng thái codebase tại ngày 05/04/2026 (Tuần 5). Mọi module CLO3 đã được implement đầy đủ. Sinh viên nên review kỹ phần **Tại sao chọn cách này + Trade-offs** để chuẩn bị cho buổi báo cáo — đây là phần giảng viên thường hỏi sâu.
