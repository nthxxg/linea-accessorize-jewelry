# Phân Tích Chi Tiết Thiết Kế Cơ Sở Dữ Liệu — LINEA Jewelry E-Commerce

> Tài liệu này giải thích chi tiết **34 bảng (model)** và **8 enum** trong hệ thống LINEA Accessorize Jewelry, bao gồm: lý do tồn tại của từng bảng, thực thể nghiệp vụ mà bảng đại diện, và mối quan hệ giữa các bảng với nhau.

---

## Mục lục

1. [Tổng quan kiến trúc CSDL](#1-tổng-quan-kiến-trúc-csdl)
2. [Nhóm 1: Nền tảng (Foundation)](#nhóm-1-nền-tảng-foundation)
3. [Nhóm 2: Người dùng & Xác thực (User & Auth)](#nhóm-2-người-dùng--xác-thực-user--auth)
4. [Nhóm 3: Sản phẩm (Product)](#nhóm-3-sản-phẩm-product)
5. [Nhóm 4: Giỏ hàng (Cart)](#nhóm-4-giỏ-hàng-cart)
6. [Nhóm 5: Đơn hàng & Thanh toán (Order & Payment)](#nhóm-5-đơn-hàng--thanh-toán-order--payment)
7. [Nhóm 6: Đánh giá & Yêu thích (Review & Wishlist)](#nhóm-6-đánh-giá--yêu-thích-review--wishlist)
8. [Nhóm 7: Kho hàng (Inventory)](#nhóm-7-kho-hàng-inventory)
9. [Nhóm 8: Hệ thống (System)](#nhóm-8-hệ-thống-system)
10. [Câu hỏi trọng tâm: InventoryTransaction ↔ Order](#câu-hỏi-trọng-tâm-inventorytransaction--order)
11. [Bảng tổng hợp quan hệ FK](#bảng-tổng-hợp-quan-hệ-fk)

---

## 1. Tổng quan kiến trúc CSDL

### 1.1. Quy mô

| Thành phần | Số lượng |
|------------|----------|
| Model (bảng) | 34 |
| Enum | 8 |
| Nhóm logic | 8 |

### 1.2. Danh sách 8 Enum

| Enum | Giá trị | Mục đích |
|------|---------|----------|
| `Role` | CUSTOMER, STAFF, ADMIN | Phân quyền người dùng (3 cấp) |
| `OrderStatus` | PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED / CANCELLED / RETURN_REQUESTED → RETURNED | Vòng đời đơn hàng (8 trạng thái) |
| `PaymentMethod` | COD, VNPAY, BANK_TRANSFER | Phương thức thanh toán |
| `PaymentStatus` | PENDING, PAID, FAILED, REFUNDED | Trạng thái thanh toán |
| `ProductStatus` | DRAFT → PENDING_APPROVAL → ACTIVE / INACTIVE / DELETED | Quy trình duyệt sản phẩm (5 trạng thái) |
| `VoucherType` | PERCENTAGE, FIXED_AMOUNT, FREE_SHIPPING | Loại mã giảm giá |
| `InventoryType` | IMPORT, EXPORT, ADJUSTMENT, ORDER_DEDUCT, RETURN_ADD | Loại giao dịch kho (5 loại) |
| `NotificationType` | ORDER_STATUS, NEW_ORDER, LOW_STOCK, PROMOTION, SYSTEM | Loại thông báo trong hệ thống |
| `ReturnStatus` | PENDING, APPROVED, REJECTED, REFUND_PROCESSING, COMPLETED | Trạng thái yêu cầu trả hàng |
| `GrnStatus` | DRAFT, CONFIRMED | Trạng thái phiếu nhập kho |
| `BlogPostStatus` | DRAFT, PUBLISHED | Trạng thái bài viết blog |

### 1.3. Sơ đồ quan hệ cấp cao giữa 8 nhóm

```
┌─────────────────┐      ┌──────────────────────┐
│  1. Foundation   │◄────►│   3. Product          │
│  (Category,      │      │  (Product, Image,     │
│   Material,      │      │   Variant, Attribute) │
│   Size, Supplier)│      └──────┬───────┬────────┘
└─────────────────┘             │       │
                                │       │
┌─────────────────┐      ┌──────▼──┐  ┌─▼────────────────┐
│  2. User & Auth  │◄────►│ 4. Cart │  │ 6. Review &      │
│  (User, Address, │      │(CartItem)│  │    Wishlist       │
│   Tokens x3)     │      └──────┬──┘  └──────────────────┘
└───────┬─────────┘             │
        │                       │
        │               ┌───────▼──────────────────┐
        ├──────────────►│ 5. Order & Payment        │
        │               │ (Order, OrderItem, Payment,│
        │               │  Voucher*, StatusHistory,  │
        │               │  ReturnRequest)            │
        │               └───────┬──────────────────┘
        │                       │
        │               ┌───────▼──────────────┐
        ├──────────────►│ 7. Inventory          │
        │               │ (Transaction, GRN,    │
        │               │  GRN Item)            │
        │               └──────────────────────┘
        │
        │               ┌──────────────────────┐
        └──────────────►│ 8. System             │
                        │ (Banner, Setting,     │
                        │  AuditLog, Notification│
                        │  EmailTemplate, Blog) │
                        └──────────────────────┘
```

> **Ghi chú:** Mũi tên biểu thị hướng có quan hệ Foreign Key (FK). `User` là bảng trung tâm — liên kết với hầu hết các nhóm khác.

---

## Nhóm 1: Nền tảng (Foundation)

### 1.1. Category (categories)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Phân loại sản phẩm trang sức theo danh mục (nhẫn, vòng tay, dây chuyền...). Hỗ trợ cấu trúc cây cha-con để tạo danh mục đa cấp. |
| **Thực thể nghiệp vụ** | Danh mục sản phẩm — là đơn vị tổ chức chính trên trang web, hiển thị trên thanh điều hướng và trang danh sách. |
| **Quan hệ** | • `Category` → `Category` (tự tham chiếu qua `parentId`, quan hệ **cha-con**, 1:N) — cho phép danh mục con lồng nhau |
| | • `Category` ← `Product` (1:N) — mỗi sản phẩm thuộc **một** danh mục |
| | • `Category` ← `Size` (1:N) — mỗi kích thước gắn với danh mục cụ thể (nhẫn có size khác vòng tay) |
| | • `Category` ← `VoucherCategory` (N:M qua bảng trung gian) — voucher áp dụng cho danh mục |

### 1.2. Material (materials)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý danh sách chất liệu trang sức (Vàng 24K, Bạc 925, Vàng hồng...) một cách tập trung. Admin có thể thêm/sửa/xóa chất liệu mà không cần sửa code. |
| **Thực thể nghiệp vụ** | Chất liệu sản phẩm — một thuộc tính đặc trưng của ngành trang sức, ảnh hưởng đến giá và hiển thị trên trang sản phẩm. |
| **Quan hệ** | • Không có FK trực tiếp đến bảng khác trong schema |
| | • Liên kết **gián tiếp** qua `ProductVariantAttribute.value` — khi tạo biến thể sản phẩm với `name: "Material"`, giá trị `value` khớp với `Material.value`. Đây là quan hệ ở mức ứng dụng (application-level), không phải FK. |
| **Lý do không dùng FK:** | Bảng `ProductVariantAttribute` dùng kiểu EAV (Entity-Attribute-Value) — linh hoạt để lưu nhiều loại thuộc tính khác nhau (Size, Material, Color...) mà không cần tạo bảng riêng cho mỗi loại. |

### 1.3. Size (sizes)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý danh sách kích thước theo từng danh mục. Nhẫn có size 5-13, vòng tay có size 15-21cm, dây chuyền có size 40-60cm — mỗi danh mục cần bộ size riêng. |
| **Thực thể nghiệp vụ** | Kích thước sản phẩm — quan trọng trong ngành trang sức vì khách hàng cần chọn đúng size. |
| **Quan hệ** | • `Size` → `Category` (N:1 qua `categoryId`) — mỗi size thuộc một danh mục |
| | • Ràng buộc `@@unique([categoryId, value])` — không trùng value trong cùng danh mục |
| | • Liên kết gián tiếp qua `ProductVariantAttribute.value` (tương tự Material) |

### 1.4. Supplier (suppliers)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý thông tin nhà cung cấp nguyên liệu/sản phẩm. Cần thiết cho nghiệp vụ nhập kho — mỗi phiếu nhập kho (GRN) phải gắn với nhà cung cấp cụ thể. |
| **Thực thể nghiệp vụ** | Nhà cung cấp — đối tác cung cấp hàng hóa cho cửa hàng. |
| **Quan hệ** | • `Supplier` ← `InventoryTransaction` (1:N qua `supplierId`) — giao dịch nhập kho ghi nhận nguồn cung cấp |
| | • `Supplier` ← `GoodsReceiptNote` (1:N qua `supplierId`) — phiếu nhập kho gắn với nhà cung cấp |

---

## Nhóm 2: Người dùng & Xác thực (User & Auth)

### 2.1. User (users)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Bảng trung tâm của hệ thống — lưu thông tin tất cả người dùng (khách hàng, nhân viên, quản trị viên). Phân quyền bằng enum `Role` (CUSTOMER, STAFF, ADMIN). |
| **Thực thể nghiệp vụ** | Người dùng — bao gồm 3 vai trò: khách hàng mua sắm, nhân viên quản lý đơn hàng/sản phẩm, admin quản trị toàn hệ thống. |
| **Quan hệ (tổng: 15 quan hệ)** | |
| | • `User` ← `UserAddress` (1:N) — nhiều địa chỉ giao hàng |
| | • `User` ← `RefreshToken` (1:N) — token làm mới phiên đăng nhập |
| | • `User` ← `PasswordResetToken` (1:N) — token đặt lại mật khẩu |
| | • `User` ← `EmailVerificationToken` (1:N) — token xác thực email |
| | • `User` ← `Order` (1:N) — đơn hàng của khách |
| | • `User` ← `Review` (1:N) — đánh giá sản phẩm |
| | • `User` ← `WishlistItem` (1:N) — sản phẩm yêu thích |
| | • `User` ← `CartItem` (1:N) — sản phẩm trong giỏ hàng |
| | • `User` ← `InventoryTransaction` (1:N, relation "StaffTransactions") — nhân viên thực hiện giao dịch kho |
| | • `User` ← `OrderStatusHistory` (1:N) — nhân viên thay đổi trạng thái đơn |
| | • `User` ← `AuditLog` (1:N) — nhật ký hành động |
| | • `User` ← `VoucherUsage` (1:N) — lịch sử sử dụng voucher |
| | • `User` ← `Notification` (1:N) — thông báo gửi đến người dùng |
| | • `User` ← `ReturnRequest` (1:N) — yêu cầu trả hàng |
| | • `User` ← `GoodsReceiptNote` (1:N, relation "GrnStaff") — nhân viên xác nhận phiếu nhập kho |
| | • `User` ← `BlogPost` (1:N, relation "BlogAuthor") — tác giả bài viết blog |

> **Nhận xét:** `User` có 15+ quan hệ FK — đây là bảng có nhiều quan hệ nhất vì mọi hành động trong hệ thống đều cần biết "ai thực hiện".

### 2.2. UserAddress (user_addresses)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Khách hàng có thể lưu **nhiều** địa chỉ giao hàng (nhà, văn phòng, người thân...) và chọn địa chỉ mặc định. Tách riêng thay vì nhúng vào `User` vì quan hệ 1:N. |
| **Thực thể nghiệp vụ** | Địa chỉ giao hàng — bao gồm tên người nhận, SĐT, tỉnh/huyện/xã, địa chỉ chi tiết. |
| **Quan hệ** | • `UserAddress` → `User` (N:1 qua `userId`, `onDelete: Cascade`) — xóa user → xóa tất cả địa chỉ |
| **Lưu ý quan trọng:** | Khi tạo đơn hàng, thông tin địa chỉ được **snapshot** (sao chép) vào bảng `Order` — không dùng FK đến `UserAddress`. Lý do: nếu khách sửa địa chỉ sau khi đặt hàng, đơn hàng cũ vẫn giữ đúng địa chỉ ban đầu. |

### 2.3. RefreshToken (refresh_tokens)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Triển khai cơ chế **dual-token authentication**: Access Token (15 phút, lưu trong memory) + Refresh Token (7 ngày, lưu trong HttpOnly cookie). Khi Access Token hết hạn, Refresh Token được dùng để lấy token mới mà không cần đăng nhập lại. |
| **Thực thể nghiệp vụ** | Phiên đăng nhập kéo dài — cho phép "Remember me" an toàn. |
| **Quan hệ** | • `RefreshToken` → `User` (N:1 qua `userId`, `onDelete: Cascade`) — xóa user → xóa tất cả refresh token |
| **Lý do lưu trong DB:** | Để có thể **thu hồi** (revoke) — nếu chỉ lưu token ở client, server không thể buộc logout. Lưu trong DB cho phép admin vô hiệu hóa phiên đăng nhập của bất kỳ user nào. |

### 2.4. PasswordResetToken (password_reset_tokens)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Hỗ trợ chức năng "Quên mật khẩu" — khi khách hàng quên mật khẩu, hệ thống gửi email chứa link đặt lại mật khẩu với token ngẫu nhiên. Token có thời hạn (`expiresAt`) và trạng thái đã sử dụng (`usedAt`). |
| **Thực thể nghiệp vụ** | Token đặt lại mật khẩu — sử dụng một lần, có thời hạn. |
| **Quan hệ** | • `PasswordResetToken` → `User` (N:1 qua `userId`, `onDelete: Cascade`) |
| **Tại sao tách riêng khỏi User?** | Mỗi user có thể yêu cầu đặt lại nhiều lần (các token cũ cần giữ lại cho audit), và cần `expiresAt` + `usedAt` riêng cho mỗi lần. |

### 2.5. EmailVerificationToken (email_verification_tokens)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Xác thực email sau khi đăng ký. Hệ thống gửi email chứa link xác nhận — khi click, `usedAt` được cập nhật và `User.emailVerifiedAt` được set. |
| **Thực thể nghiệp vụ** | Token xác thực email — sử dụng một lần, có thời hạn. |
| **Quan hệ** | • `EmailVerificationToken` → `User` (N:1 qua `userId`, `onDelete: Cascade`) |
| **Tại sao 3 bảng token riêng biệt?** | Mỗi loại token có vòng đời (lifecycle) khác nhau: thời hạn khác nhau, logic xử lý khác nhau, và cần audit trail riêng. Gộp chung sẽ phức tạp hóa query và business logic. |

---

## Nhóm 3: Sản phẩm (Product)

### 3.1. Product (products)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Bảng chính lưu thông tin sản phẩm trang sức — là đối tượng kinh doanh cốt lõi. Chứa thông tin chung (tên, giá, mô tả, SEO) và hỗ trợ 2 chế độ: sản phẩm đơn (không biến thể) và sản phẩm có biến thể (flag `hasVariants`). |
| **Thực thể nghiệp vụ** | Sản phẩm trang sức — nhẫn, vòng tay, dây chuyền, bông tai... |
| **Quan hệ (tổng: 11 quan hệ)** | |
| | • `Product` → `Category` (N:1 qua `categoryId`) — mỗi sản phẩm thuộc 1 danh mục |
| | • `Product` ← `ProductImage` (1:N) — nhiều ảnh cho 1 sản phẩm |
| | • `Product` ← `ProductVariant` (1:N) — nhiều biến thể (kích thước × chất liệu) |
| | • `Product` ← `OrderItem` (1:N) — sản phẩm xuất hiện trong nhiều đơn hàng |
| | • `Product` ← `Review` (1:N) — nhiều đánh giá từ khách hàng |
| | • `Product` ← `WishlistItem` (1:N) — nhiều khách yêu thích |
| | • `Product` ← `CartItem` (1:N) — nhiều khách thêm vào giỏ |
| | • `Product` ← `InventoryTransaction` (1:N) — lịch sử xuất/nhập kho |
| | • `Product` ← `GoodsReceiptNoteItem` (1:N) — chi tiết phiếu nhập kho |
| | • `Product` ← `VoucherProduct` (N:M qua bảng trung gian) — voucher áp dụng cho sản phẩm |
| **Các trường đáng chú ý** | |
| | • `status` (ProductStatus) — quy trình duyệt: Staff tạo → Admin duyệt → Hiển thị |
| | • `hasVariants` — flag quyết định giá/tồn kho lấy từ Product hay ProductVariant |
| | • `stockQuantity` — tồn kho tổng (nếu có biến thể, = tổng stock của tất cả variant active) |
| | • `costPrice` — giá nhập, dùng tính lãi trong báo cáo |

### 3.2. ProductImage (product_images)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Mỗi sản phẩm cần **nhiều** ảnh (ảnh chính, ảnh góc khác, ảnh chi tiết). Tách riêng vì quan hệ 1:N — không thể lưu mảng ảnh hiệu quả trong 1 cột. |
| **Thực thể nghiệp vụ** | Hình ảnh sản phẩm — bao gồm URL ảnh (lưu trên Cloudinary), thứ tự hiển thị, ảnh chính (`isPrimary`). |
| **Quan hệ** | • `ProductImage` → `Product` (N:1 qua `productId`, `onDelete: Cascade`) — xóa sản phẩm → xóa tất cả ảnh |
| | • `ProductImage` → `ProductVariant` (N:1 qua `variantId`, optional, `onDelete: SetNull`) — ảnh có thể gắn với biến thể cụ thể |

### 3.3. ProductVariant (product_variants)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Một sản phẩm trang sức có thể có nhiều biến thể khác nhau (VD: Nhẫn X có 3 chất liệu × 5 size = 15 biến thể). Mỗi biến thể có **giá riêng**, **tồn kho riêng**, **SKU riêng**. |
| **Thực thể nghiệp vụ** | Biến thể sản phẩm — đơn vị bán hàng thực tế (SKU). VD: "Nhẫn Eternal — Vàng 24K — Size 7". |
| **Quan hệ** | • `ProductVariant` → `Product` (N:1 qua `productId`, `onDelete: Cascade`) |
| | • `ProductVariant` ← `ProductVariantAttribute` (1:N) — các thuộc tính của biến thể |
| | • `ProductVariant` ← `ProductImage` (1:N) — ảnh riêng cho biến thể |
| | • `ProductVariant` ← `CartItem` (1:N) — giỏ hàng tham chiếu biến thể cụ thể |
| | • `ProductVariant` ← `OrderItem` (1:N) — đơn hàng tham chiếu biến thể cụ thể |
| | • `ProductVariant` ← `InventoryTransaction` (1:N) — giao dịch kho theo biến thể |
| | • `ProductVariant` ← `GoodsReceiptNoteItem` (1:N) — nhập kho theo biến thể |
| **Ví dụ thực tế** | Sản phẩm "Nhẫn Eternal" có biến thể: `{sku: "ETERNAL-G24K-7", price: 5.500.000, stockQuantity: 3}` |

### 3.4. ProductVariantAttribute (product_variant_attributes)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Lưu các thuộc tính của biến thể theo mô hình **EAV** (Entity-Attribute-Value). Thay vì tạo cột cứng `size`, `material` trong bảng Variant, dùng cặp `(name, value)` linh hoạt — dễ mở rộng thêm thuộc tính mới mà không cần migration DB. |
| **Thực thể nghiệp vụ** | Thuộc tính biến thể — VD: `{name: "Size", value: "7"}`, `{name: "Material", value: "Gold 24K"}`. |
| **Quan hệ** | • `ProductVariantAttribute` → `ProductVariant` (N:1 qua `variantId`, `onDelete: Cascade`) |
| | • Ràng buộc `@@unique([variantId, name])` — mỗi biến thể chỉ có 1 giá trị cho mỗi tên thuộc tính |
| **Mô hình EAV** | Đây là pattern phổ biến trong e-commerce (dùng bởi Magento, Shopify, WooCommerce) — cho phép thêm thuộc tính mới (VD: "Màu đá", "Kiểu khóa") mà không cần ALTER TABLE. |

---

## Nhóm 4: Giỏ hàng (Cart)

### 4.1. CartItem (cart_items)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Lưu giỏ hàng **phía server** cho khách đã đăng nhập. Khi khách đăng nhập trên thiết bị khác, giỏ hàng vẫn giữ nguyên (khác với giỏ hàng localStorage chỉ lưu trên 1 thiết bị). |
| **Thực thể nghiệp vụ** | Mục trong giỏ hàng — khách hàng chọn sản phẩm + biến thể + số lượng. |
| **Quan hệ** | • `CartItem` → `User` (N:1 qua `userId`, `onDelete: Cascade`) — xóa user → xóa giỏ hàng |
| | • `CartItem` → `Product` (N:1 qua `productId`) — tham chiếu sản phẩm |
| | • `CartItem` → `ProductVariant` (N:1 qua `variantId`, optional) — tham chiếu biến thể (null nếu sản phẩm không có biến thể) |
| | • Ràng buộc `@@unique([userId, productId, variantId])` — mỗi khách chỉ có 1 dòng cho mỗi cặp sản phẩm+biến thể |
| **Lưu ý:** | Hệ thống LINEA hiện dùng **Zustand + localStorage** cho giỏ hàng ở frontend. Bảng `CartItem` trong DB dùng cho đồng bộ giỏ hàng phía server (khi khách đăng nhập trên nhiều thiết bị). |

---

## Nhóm 5: Đơn hàng & Thanh toán (Order & Payment)

### 5.1. Voucher (vouchers)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý mã giảm giá — công cụ marketing quan trọng. Hỗ trợ 3 loại: giảm %, giảm số tiền cố định, miễn phí ship. Có giới hạn sử dụng tổng và giới hạn theo user. |
| **Thực thể nghiệp vụ** | Mã giảm giá (coupon) — VD: "SALE20" giảm 20%, áp dụng cho đơn tối thiểu 500K, tối đa giảm 200K. |
| **Quan hệ** | • `Voucher` ← `Order` (1:N qua `voucherId`) — nhiều đơn dùng cùng 1 mã |
| | • `Voucher` ← `VoucherUsage` (1:N) — lịch sử sử dụng chi tiết |
| | • `Voucher` ← `VoucherCategory` (1:N) — danh mục áp dụng (rỗng = tất cả) |
| | • `Voucher` ← `VoucherProduct` (1:N) — sản phẩm áp dụng (rỗng = tất cả) |

### 5.2. VoucherUsage (voucher_usages)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Theo dõi **ai** dùng **mã nào** cho **đơn nào** và **khi nào**. Cần thiết để enforce `usageLimitPerUser` — VD: mỗi khách chỉ được dùng mã "WELCOME" 1 lần. |
| **Thực thể nghiệp vụ** | Lịch sử sử dụng voucher — bảng audit để kiểm soát lạm dụng mã giảm giá. |
| **Quan hệ** | • `VoucherUsage` → `Voucher` (N:1 qua `voucherId`) |
| | • `VoucherUsage` → `User` (N:1 qua `userId`) |
| | • `VoucherUsage` → `Order` (1:1 qua `orderId`, `@unique`) — mỗi đơn chỉ dùng 1 voucher |

### 5.3. VoucherCategory (voucher_categories)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Bảng trung gian N:M giữa Voucher và Category. VD: mã "RING20" chỉ áp dụng cho danh mục "Nhẫn". Nếu bảng rỗng cho 1 voucher → voucher đó áp dụng cho **tất cả** danh mục. |
| **Thực thể nghiệp vụ** | Phạm vi danh mục áp dụng của voucher. |
| **Quan hệ** | • `VoucherCategory` → `Voucher` (N:1, `onDelete: Cascade`) |
| | • `VoucherCategory` → `Category` (N:1) |
| | • Ràng buộc `@@unique([voucherId, categoryId])` |

### 5.4. VoucherProduct (voucher_products)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Bảng trung gian N:M giữa Voucher và Product. Tương tự VoucherCategory nhưng cho phạm vi sản phẩm. VD: mã "NEWRING" chỉ áp dụng cho 3 sản phẩm nhẫn mới. |
| **Thực thể nghiệp vụ** | Phạm vi sản phẩm áp dụng của voucher. |
| **Quan hệ** | • `VoucherProduct` → `Voucher` (N:1, `onDelete: Cascade`) |
| | • `VoucherProduct` → `Product` (N:1) |
| | • Ràng buộc `@@unique([voucherId, productId])` |

> **Tại sao cần 3 bảng cho Voucher (Usage + Category + Product)?**
> - `VoucherUsage` — kiểm soát **ai dùng bao nhiêu lần**
> - `VoucherCategory` — kiểm soát **áp dụng cho danh mục nào**
> - `VoucherProduct` — kiểm soát **áp dụng cho sản phẩm nào**
> Nếu gộp vào bảng Voucher → sẽ cần dùng JSON/Array, mất khả năng query và ràng buộc FK.

### 5.5. Order (orders)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Bảng cốt lõi lưu đơn đặt hàng — là đối tượng kinh doanh quan trọng nhất (trực tiếp tạo doanh thu). |
| **Thực thể nghiệp vụ** | Đơn hàng — chứa thông tin tổng: tổng tiền, phí ship, giảm giá, trạng thái, địa chỉ giao hàng (snapshot). |
| **Quan hệ** | • `Order` → `User` (N:1 qua `userId`) — khách hàng đặt đơn |
| | • `Order` → `Voucher` (N:1 qua `voucherId`, optional) — mã giảm giá đã áp dụng |
| | • `Order` ← `OrderItem` (1:N) — chi tiết từng sản phẩm trong đơn |
| | • `Order` ← `Payment` (1:1) — thông tin thanh toán |
| | • `Order` ← `OrderStatusHistory` (1:N) — lịch sử thay đổi trạng thái |
| | • `Order` ← `VoucherUsage` (1:1) — ghi nhận sử dụng voucher |
| | • `Order` ← `ReturnRequest` (1:N) — yêu cầu trả hàng/hoàn tiền |
| **Snapshot pattern** | Các trường `recipientName`, `recipientPhone`, `shippingProvince/District/Ward/Address` là **bản sao** từ `UserAddress` tại thời điểm đặt hàng — không dùng FK đến UserAddress. Lý do: đơn hàng phải giữ nguyên địa chỉ ban đầu dù khách sửa địa chỉ sau đó. |

### 5.6. OrderItem (order_items)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Chi tiết từng dòng sản phẩm trong đơn hàng. Mỗi đơn có N sản phẩm, mỗi sản phẩm có số lượng, đơn giá, thành tiền riêng. |
| **Thực thể nghiệp vụ** | Dòng sản phẩm trong đơn — VD: "2x Nhẫn Eternal (Vàng 24K, Size 7) @ 5.500.000 = 11.000.000". |
| **Quan hệ** | • `OrderItem` → `Order` (N:1 qua `orderId`, `onDelete: Cascade`) |
| | • `OrderItem` → `Product` (N:1 qua `productId`) — tham chiếu sản phẩm gốc |
| | • `OrderItem` → `ProductVariant` (N:1 qua `variantId`, optional) — tham chiếu biến thể |
| **Snapshot pattern** | Các trường `productName`, `productImage`, `unitPrice`, `variantAttributes` (JSON) là **bản sao** tại thời điểm mua. Nếu admin đổi tên/giá sản phẩm sau đó, đơn hàng cũ vẫn hiển thị đúng thông tin ban đầu. |

### 5.7. Payment (payments)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Lưu thông tin thanh toán riêng biệt với đơn hàng. Một đơn hàng có thể PENDING (chưa thanh toán), PAID (đã thanh toán), FAILED (thanh toán lỗi), REFUNDED (đã hoàn tiền) — đây là vòng đời riêng, không trùng với vòng đời đơn hàng. |
| **Thực thể nghiệp vụ** | Giao dịch thanh toán — bao gồm phương thức (COD, VNPay, chuyển khoản), trạng thái, mã giao dịch từ cổng thanh toán. |
| **Quan hệ** | • `Payment` → `Order` (1:1 qua `orderId`, `@unique`) — mỗi đơn có đúng 1 payment |
| **Tại sao tách khỏi Order?** | Đơn hàng và thanh toán có **vòng đời khác nhau**: đơn hàng đi từ PENDING → DELIVERED, còn thanh toán đi từ PENDING → PAID. Tách riêng giúp: (1) quản lý trạng thái thanh toán độc lập, (2) lưu `transactionId` từ VNPay, (3) dễ mở rộng cho multi-payment sau này. |

### 5.8. OrderStatusHistory (order_status_history)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Ghi lại **toàn bộ lịch sử** thay đổi trạng thái đơn hàng: ai thay đổi, từ trạng thái nào sang trạng thái nào, khi nào, ghi chú gì. Thiếu bảng này thì chỉ biết trạng thái hiện tại, không biết lịch sử. |
| **Thực thể nghiệp vụ** | Nhật ký vòng đời đơn hàng — cần cho truy vết và giải quyết tranh chấp. |
| **Quan hệ** | • `OrderStatusHistory` → `Order` (N:1 qua `orderId`, `onDelete: Cascade`) |
| | • `OrderStatusHistory` → `User` (N:1 qua `changedBy`, optional) — nhân viên thực hiện |
| **Ví dụ** | `{fromStatus: "PENDING", toStatus: "CONFIRMED", changedBy: "staff_123", note: "Đã xác nhận thanh toán"}` |

### 5.9. ReturnRequest (return_requests)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý quy trình trả hàng/hoàn tiền. Khách hàng có thể yêu cầu trả hàng cho đơn đã giao (DELIVERED), kèm lý do và ảnh bằng chứng. |
| **Thực thể nghiệp vụ** | Yêu cầu trả hàng/hoàn tiền — có quy trình riêng: PENDING → APPROVED/REJECTED → REFUND_PROCESSING → COMPLETED. |
| **Quan hệ** | • `ReturnRequest` → `Order` (N:1 qua `orderId`) — đơn hàng liên quan |
| | • `ReturnRequest` → `User` (N:1 qua `userId`) — khách hàng yêu cầu |
| **Tại sao tách khỏi Order?** | Trả hàng có vòng đời riêng (5 trạng thái), cần lưu thêm: lý do, bằng chứng ảnh, số tiền hoàn, phương thức hoàn, nhân viên xử lý, ngày xử lý. Nhúng vào Order sẽ phình bảng không cần thiết. |

---

## Nhóm 6: Đánh giá & Yêu thích (Review & Wishlist)

### 6.1. Review (reviews)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Cho phép khách hàng đánh giá sản phẩm (1-5 sao) kèm bình luận và ảnh. Hỗ trợ tính năng "Verified Purchase" (xác nhận đã mua) và báo cáo đánh giá vi phạm. |
| **Thực thể nghiệp vụ** | Đánh giá sản phẩm — công cụ social proof quan trọng trong e-commerce. |
| **Quan hệ** | • `Review` → `Product` (N:1 qua `productId`) — đánh giá cho sản phẩm nào |
| | • `Review` → `User` (N:1 qua `userId`) — ai đánh giá |
| | • Ràng buộc `@@unique([productId, userId])` — mỗi khách chỉ đánh giá 1 lần cho 1 sản phẩm |

### 6.2. WishlistItem (wishlist_items)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Cho phép khách hàng lưu sản phẩm yêu thích để xem lại sau. Tính năng quan trọng trong e-commerce trang sức — khách thường browse nhiều lần trước khi quyết định mua. |
| **Thực thể nghiệp vụ** | Danh sách yêu thích — bookmark sản phẩm. |
| **Quan hệ** | • `WishlistItem` → `User` (N:1 qua `userId`, `onDelete: Cascade`) |
| | • `WishlistItem` → `Product` (N:1 qua `productId`) |
| | • Ràng buộc `@@unique([userId, productId])` — không trùng lặp |

---

## Nhóm 7: Kho hàng (Inventory)

### 7.1. InventoryTransaction (inventory_transactions)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | **Sổ cái kho hàng** (inventory ledger) — ghi lại MỌI biến động tồn kho: nhập hàng, xuất hàng, điều chỉnh, trừ kho khi bán, hoàn kho khi trả. Đây là bảng quan trọng nhất trong quản lý kho. |
| **Thực thể nghiệp vụ** | Giao dịch kho — mỗi dòng = 1 lần thay đổi tồn kho. `quantity > 0` = nhập, `quantity < 0` = xuất. |
| **5 loại giao dịch (`InventoryType`)** | |
| | • `IMPORT` — nhập hàng từ nhà cung cấp (qua GRN) |
| | • `EXPORT` — xuất kho thủ công (hàng hỏng, mẫu trưng bày...) |
| | • `ADJUSTMENT` — điều chỉnh kiểm kê (chênh lệch thực tế vs hệ thống) |
| | • `ORDER_DEDUCT` — **tự động trừ kho** khi tạo đơn hàng |
| | • `RETURN_ADD` — **tự động hoàn kho** khi hủy đơn hoặc hoàn trả |
| **Quan hệ** | • `InventoryTransaction` → `Product` (N:1 qua `productId`) — sản phẩm nào |
| | • `InventoryTransaction` → `ProductVariant` (N:1 qua `variantId`, optional) — biến thể nào |
| | • `InventoryTransaction` → `Supplier` (N:1 qua `supplierId`, optional) — nhà cung cấp (cho IMPORT) |
| | • `InventoryTransaction` → `User` (N:1 qua `staffId`, relation "StaffTransactions", optional) — nhân viên thực hiện |
| | • `InventoryTransaction` → `GoodsReceiptNote` (N:1 qua `grnId`, optional) — phiếu nhập kho liên quan |
| | • **KHÔNG CÓ FK đến Order/OrderItem** — xem phần giải thích chi tiết bên dưới |

### 7.2. GoodsReceiptNote (goods_receipt_notes) — Phiếu nhập kho

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý quy trình nhập kho chính thức. Mỗi lần nhận hàng từ nhà cung cấp, staff tạo phiếu nhập kho (GRN) → liệt kê các sản phẩm/số lượng/đơn giá → Admin/Staff xác nhận → hệ thống tự động cập nhật tồn kho và tạo InventoryTransaction. |
| **Thực thể nghiệp vụ** | Phiếu nhập kho — chứng từ kế toán ghi nhận hàng nhập. |
| **Quan hệ** | • `GoodsReceiptNote` → `Supplier` (N:1 qua `supplierId`) — nhà cung cấp |
| | • `GoodsReceiptNote` → `User` (N:1 qua `staffId`, relation "GrnStaff") — nhân viên tạo phiếu |
| | • `GoodsReceiptNote` ← `GoodsReceiptNoteItem` (1:N) — chi tiết các dòng sản phẩm nhập |
| | • `GoodsReceiptNote` ← `InventoryTransaction` (1:N qua `grnId`) — giao dịch kho được tạo khi xác nhận |
| **Quy trình** | DRAFT (nhân viên đang nhập liệu) → CONFIRMED (xác nhận → tự động cập nhật stock) |

### 7.3. GoodsReceiptNoteItem (goods_receipt_note_items) — Chi tiết phiếu nhập

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Chi tiết từng dòng sản phẩm trong phiếu nhập kho. Mỗi dòng ghi: sản phẩm nào, biến thể nào, số lượng bao nhiêu, đơn giá nhập bao nhiêu. |
| **Thực thể nghiệp vụ** | Dòng chi tiết phiếu nhập — VD: "50x Nhẫn Eternal (Vàng 24K, Size 7) @ 3.200.000/chiếc". |
| **Quan hệ** | • `GoodsReceiptNoteItem` → `GoodsReceiptNote` (N:1 qua `grnId`, `onDelete: Cascade`) |
| | • `GoodsReceiptNoteItem` → `Product` (N:1 qua `productId`) |
| | • `GoodsReceiptNoteItem` → `ProductVariant` (N:1 qua `variantId`, optional) |

---

## Nhóm 8: Hệ thống (System)

### 8.1. Banner (banners)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý banner quảng cáo trên trang chủ. Admin có thể thêm/sửa/xóa banner, đặt thứ tự hiển thị, lên lịch hiển thị (startDate/endDate). |
| **Thực thể nghiệp vụ** | Banner quảng cáo — hình ảnh + link trên trang chủ. |
| **Quan hệ** | Không có FK — bảng độc lập, chỉ chứa nội dung hiển thị. |

### 8.2. SystemSetting (system_settings)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Lưu cấu hình hệ thống dạng key-value. VD: `{key: "shipping_fee", value: "30000"}`, `{key: "store_name", value: "LINEA Jewelry"}`. Admin có thể thay đổi mà không cần sửa code hay restart server. |
| **Thực thể nghiệp vụ** | Cài đặt hệ thống — cấu hình linh hoạt. |
| **Quan hệ** | Không có FK — bảng cấu hình độc lập. |

### 8.3. AuditLog (audit_logs)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Ghi nhật ký mọi hành động quan trọng trong hệ thống: tạo/sửa/xóa sản phẩm, xác nhận đơn, thay đổi quyền... Cần cho bảo mật, truy vết, và tuân thủ quy định. |
| **Thực thể nghiệp vụ** | Nhật ký kiểm toán — ai làm gì, lúc nào, với đối tượng nào. |
| **Quan hệ** | • `AuditLog` → `User` (N:1 qua `userId`, optional) — người thực hiện hành động |
| **Các trường** | `action`: "CREATE_PRODUCT", `entity`: "Product", `entityId`: "clx...", `details`: JSON bổ sung, `ipAddress` |

### 8.4. Notification (notifications)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Hệ thống thông báo trong ứng dụng (in-app notification). Gửi thông báo cho khách (trạng thái đơn hàng, khuyến mãi) và cho staff/admin (đơn mới, cảnh báo hết hàng). |
| **Thực thể nghiệp vụ** | Thông báo — hiển thị trong UI, đánh dấu đã đọc/chưa đọc. |
| **Quan hệ** | • `Notification` → `User` (N:1 qua `userId`, `onDelete: Cascade`) — gửi cho ai |

### 8.5. EmailTemplate (email_templates)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Cho phép admin tùy chỉnh nội dung email giao dịch (xác nhận đơn hàng, thông báo giao hàng, reset mật khẩu...) mà không cần sửa code. Hỗ trợ placeholder `{{variable}}` để chèn dữ liệu động. |
| **Thực thể nghiệp vụ** | Mẫu email — VD: `{slug: "order-confirmation", subject: "Đơn hàng {{orderCode}} đã được xác nhận"}`. |
| **Quan hệ** | Không có FK — bảng cấu hình nội dung. Liên kết qua `slug`/`triggerEvent` ở mức ứng dụng. |

### 8.6. BlogPost (blog_posts)

| Thuộc tính | Chi tiết |
|------------|----------|
| **Tại sao tồn tại?** | Quản lý bài viết blog — nội dung marketing, hướng dẫn chọn trang sức, tin tức cửa hàng. Blog giúp SEO và xây dựng thương hiệu. |
| **Thực thể nghiệp vụ** | Bài viết blog — bao gồm tiêu đề, nội dung rich text, ảnh bìa, danh mục, tác giả. |
| **Quan hệ** | • `BlogPost` → `User` (N:1 qua `authorId`, relation "BlogAuthor") — tác giả bài viết |
| **Quy trình** | DRAFT (nháp) → PUBLISHED (đã xuất bản, có `publishedAt`) |

---

## Câu hỏi trọng tâm: InventoryTransaction ↔ Order

### Câu hỏi:

> Tại sao bảng `InventoryTransaction` không có FK (khóa ngoại) đến `Order` hoặc `OrderItem`? Nếu vậy, khi khách mua hàng thì kho xuất như thế nào?

### Trả lời:

#### 1. Thiết kế này là **CÓ CHỦ ĐÍCH**, không phải thiếu sót

`InventoryTransaction` là **sổ cái kho hàng đa năng** (general-purpose inventory ledger), xử lý **5 loại giao dịch khác nhau**:

| Loại | Liên quan đến Order? | Liên quan đến GRN? | Liên quan đến Supplier? |
|------|----------------------|---------------------|------------------------|
| `IMPORT` | ❌ Không | ✅ Có (`grnId`) | ✅ Có (`supplierId`) |
| `EXPORT` | ❌ Không | ❌ Không | ❌ Không |
| `ADJUSTMENT` | ❌ Không | ❌ Không | ❌ Không |
| `ORDER_DEDUCT` | ✅ Có (gián tiếp) | ❌ Không | ❌ Không |
| `RETURN_ADD` | ✅ Có (gián tiếp) | ❌ Không | ❌ Không |

Chỉ **2 trong 5 loại** liên quan đến đơn hàng. Nếu thêm cột `orderId` FK:
- 3 loại còn lại (IMPORT, EXPORT, ADJUSTMENT) sẽ luôn có `orderId = NULL`
- Vi phạm nguyên tắc thiết kế DB: FK không nên NULL phần lớn thời gian

#### 2. Cách kho xuất khi khách mua hàng — Quy trình chi tiết

**Bước 1:** Khách đặt hàng → hệ thống gọi `orderService.createOrder()`

**Bước 2:** Trong cùng 1 transaction (Prisma `$transaction`):

```
┌─ Với MỖI sản phẩm trong đơn hàng: ──────────────────────┐
│                                                            │
│  a) Trừ tồn kho:                                          │
│     - Nếu có biến thể: ProductVariant.stockQuantity -= N   │
│       + Cập nhật Product.stockQuantity = SUM(variants)     │
│     - Nếu không biến thể: Product.stockQuantity -= N       │
│                                                            │
│  b) Tạo InventoryTransaction:                              │
│     {                                                      │
│       productId: "...",                                     │
│       variantId: "..." (nếu có),                           │
│       type: "ORDER_DEDUCT",                                │
│       quantity: -N,                ← số âm = xuất kho      │
│       reason: "Order ORD-20260331-001" ← mã đơn hàng      │
│       staffId: userId              ← người đặt hàng        │
│     }                                                      │
└────────────────────────────────────────────────────────────┘
```

**File nguồn:** `backend/src/services/orderService.ts`, hàm `createOrder()`, dòng 178-211.

**Bước 3:** Nếu đơn bị hủy → `cancelOrderTransaction()` tạo giao dịch ngược:

```
{
  type: "RETURN_ADD",
  quantity: +N,                ← số dương = nhập kho lại
  reason: "Cancelled order ORD-20260331-001"
}
```

**File nguồn:** `backend/src/services/orderService.ts`, hàm `cancelOrderTransaction()`, dòng 464-496.

**Bước 4:** Nếu khách trả hàng → `returnService.processRefund()` cũng tạo `RETURN_ADD`.

**File nguồn:** `backend/src/services/returnService.ts`, hàm `processRefund()`, dòng 253-284.

#### 3. Truy vết (Traceability)

Mặc dù không có FK trực tiếp, mỗi giao dịch kho liên quan đến đơn hàng đều ghi `reason` chứa **mã đơn hàng** (`"Order ORD-20260331-001"` hoặc `"Cancelled order ORD-xxx"`). Để tìm tất cả giao dịch kho của 1 đơn hàng:

```sql
SELECT * FROM inventory_transactions
WHERE reason LIKE '%ORD-20260331-001%';
```

#### 4. Đây là mô hình chuẩn trong ngành (Industry-standard pattern)

Mô hình **Inventory Ledger** (sổ cái kho) được sử dụng rộng rãi trong:
- **ERP systems** (SAP, Oracle, Odoo) — bảng `stock.move` trong Odoo cũng không FK trực tiếp đến sales order
- **Warehouse Management Systems** (WMS) — sổ cái kho là bảng chung cho mọi loại biến động
- **Accounting systems** — tương tự sổ cái kế toán (general ledger) ghi nhận mọi loại giao dịch

**Ưu điểm:**
- Một bảng duy nhất cho mọi loại biến động kho → dễ query tổng hợp, báo cáo
- Không cần bảng riêng cho mỗi loại giao dịch (import_log, order_deduct_log, adjustment_log...)
- Linh hoạt mở rộng: thêm loại giao dịch mới chỉ cần thêm giá trị vào enum `InventoryType`

---

## Bảng tổng hợp quan hệ FK

> Bảng dưới đây liệt kê **tất cả** các quan hệ Foreign Key trong schema. Ký hiệu: `→` = bảng con trỏ đến bảng cha.

| Bảng con | FK Field | → Bảng cha | Loại quan hệ | onDelete |
|----------|----------|------------|---------------|----------|
| Category | parentId | Category | N:1 (tự tham chiếu) | — |
| Size | categoryId | Category | N:1 | — |
| UserAddress | userId | User | N:1 | Cascade |
| RefreshToken | userId | User | N:1 | Cascade |
| PasswordResetToken | userId | User | N:1 | Cascade |
| EmailVerificationToken | userId | User | N:1 | Cascade |
| Product | categoryId | Category | N:1 | — |
| ProductImage | productId | Product | N:1 | Cascade |
| ProductImage | variantId | ProductVariant | N:1 | SetNull |
| ProductVariant | productId | Product | N:1 | Cascade |
| ProductVariantAttribute | variantId | ProductVariant | N:1 | Cascade |
| CartItem | userId | User | N:1 | Cascade |
| CartItem | productId | Product | N:1 | — |
| CartItem | variantId | ProductVariant | N:1 | — |
| Voucher | — | — | (không có FK) | — |
| VoucherUsage | voucherId | Voucher | N:1 | — |
| VoucherUsage | userId | User | N:1 | — |
| VoucherUsage | orderId | Order | 1:1 | — |
| VoucherCategory | voucherId | Voucher | N:1 | Cascade |
| VoucherCategory | categoryId | Category | N:1 | — |
| VoucherProduct | voucherId | Voucher | N:1 | Cascade |
| VoucherProduct | productId | Product | N:1 | — |
| Order | userId | User | N:1 | — |
| Order | voucherId | Voucher | N:1 | — |
| OrderItem | orderId | Order | N:1 | Cascade |
| OrderItem | productId | Product | N:1 | — |
| OrderItem | variantId | ProductVariant | N:1 | — |
| Payment | orderId | Order | 1:1 | — |
| OrderStatusHistory | orderId | Order | N:1 | Cascade |
| OrderStatusHistory | changedBy | User | N:1 | — |
| Review | productId | Product | N:1 | — |
| Review | userId | User | N:1 | — |
| WishlistItem | userId | User | N:1 | Cascade |
| WishlistItem | productId | Product | N:1 | — |
| InventoryTransaction | productId | Product | N:1 | — |
| InventoryTransaction | variantId | ProductVariant | N:1 | — |
| InventoryTransaction | supplierId | Supplier | N:1 | — |
| InventoryTransaction | staffId | User | N:1 | — |
| InventoryTransaction | grnId | GoodsReceiptNote | N:1 | — |
| GoodsReceiptNote | supplierId | Supplier | N:1 | — |
| GoodsReceiptNote | staffId | User | N:1 | — |
| GoodsReceiptNoteItem | grnId | GoodsReceiptNote | N:1 | Cascade |
| GoodsReceiptNoteItem | productId | Product | N:1 | — |
| GoodsReceiptNoteItem | variantId | ProductVariant | N:1 | — |
| AuditLog | userId | User | N:1 | — |
| Notification | userId | User | N:1 | Cascade |
| ReturnRequest | orderId | Order | N:1 | — |
| ReturnRequest | userId | User | N:1 | — |
| BlogPost | authorId | User | N:1 | — |
| Banner | — | — | (không có FK) | — |
| SystemSetting | — | — | (không có FK) | — |
| EmailTemplate | — | — | (không có FK) | — |
| Material | — | — | (không có FK) | — |

**Tổng cộng: 45 quan hệ FK** trong 34 bảng.

---

> **Tài liệu này được tạo dựa trên phân tích file `backend/prisma/schema.prisma` và các service files trong `backend/src/services/`. Mọi thắc mắc xin liên hệ để được giải đáp chi tiết.**
