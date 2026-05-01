# Sơ đồ lớp phân tích — Linea Jewelry

> **Tài liệu này phục vụ:** Mục 3 (Phân tích hệ thống) — "Sơ đồ lớp" trong đề cương `requirement/A08_VuVanVinh.pdf`.
>
> **Đối tượng đọc:** sinh viên thực hiện đồ án lần đầu, chưa quen với UML class diagram. Mọi khái niệm đều được giải thích bằng tiếng Việt kèm ví dụ cụ thể trong dự án.
>
> **Cách dùng:** đọc Phần 1 để hiểu lý thuyết → đọc Phần 2–4 để biết hệ thống có những lớp gì và liên kết ra sao → mở Excalidraw (sau này) đối chiếu với hình vẽ → bê toàn bộ vào báo cáo Word.

---

## 1. Lý thuyết tối thiểu về Sơ đồ lớp UML

### 1.1 Sơ đồ lớp dùng để làm gì?

Sơ đồ lớp (Class Diagram) là một bản vẽ mô tả **cấu trúc tĩnh** của hệ thống — trả lời câu hỏi *"Hệ thống được tổ chức thành những đối tượng nào và các đối tượng đó liên hệ với nhau như thế nào?"*

Phân biệt nhanh với 2 loại sơ đồ bạn đã vẽ:

| Loại sơ đồ | Trả lời câu hỏi |
|---|---|
| Use-case | Hệ thống làm được những chức năng gì, ai dùng? |
| Activity | Một quy trình diễn ra theo trình tự nào? |
| **Class diagram** | **Hệ thống có những lớp đối tượng nào, chúng ràng buộc nhau ra sao?** |

### 1.2 Hai loại sơ đồ lớp bạn cần vẽ

Đề cương yêu cầu cả hai (mục 3 và mục 4 trong thang điểm):

| | **Sơ đồ lớp phân tích** (file này) | **Sơ đồ lớp thiết kế** (`class-diagram-design.md`) |
|---|---|---|
| Mục đích | Mô tả các *khái niệm nghiệp vụ* | Mô tả các *lớp lập trình thật* |
| Mức chi tiết | Cao — chỉ tên lớp + thuộc tính chính | Đầy đủ — kiểu dữ liệu, method, visibility |
| Có method? | Hiếm (chỉ method nghiệp vụ chính) | Có — đầy đủ signature |
| Có Boundary/Control? | Không (chỉ Entity) | Có (Controller + Service + Entity) |
| Vẽ trong giai đoạn | Phân tích yêu cầu | Thiết kế hệ thống |

→ Sơ đồ phân tích là phiên bản "gọn", tập trung vào **nghiệp vụ**. Sơ đồ thiết kế là phiên bản "đầy đủ", thể hiện **kiến trúc 3 tầng**.

### 1.3 Cú pháp một lớp trong UML

Một lớp được vẽ bằng hình chữ nhật chia 3 ngăn ngang:

```
+----------------------+
|     ClassName        |   ← Ngăn 1: Tên lớp (PascalCase)
+----------------------+
| - attribute: Type    |   ← Ngăn 2: Thuộc tính (visibility + tên + kiểu)
| + publicAttr: Type   |
+----------------------+
| + method(arg): Type  |   ← Ngăn 3: Phương thức (visibility + tên + kiểu trả về)
+----------------------+
```

**Quy ước visibility (nhìn trộm/không trộm):**

| Ký hiệu | Nghĩa | Khi nào dùng |
|---|---|---|
| `+` | public | Bên ngoài lớp dùng được |
| `-` | private | Chỉ trong lớp dùng được |
| `#` | protected | Lớp đó + lớp con dùng được |
| `~` | package | Trong cùng package dùng được (ít gặp ở dự án này) |

**Lưu ý:** Trong sơ đồ lớp phân tích, ta thường **bỏ visibility** vì chưa quan tâm chi tiết kỹ thuật. Khi qua sơ đồ thiết kế mới ghi đầy đủ.

### 1.4 Sáu loại quan hệ giữa các lớp

Đây là phần **quan trọng nhất** vì 80% điểm sơ đồ lớp nằm ở việc chọn đúng kiểu quan hệ.

| Ký hiệu | Tên (TA) | Tên (TV) | Ý nghĩa | Ví dụ trong dự án |
|---|---|---|---|---|
| `———` | Association | Liên kết | A "biết" B; vòng đời độc lập | `Order` ↔ `Voucher` |
| `——◇` | Aggregation | Thu nạp | A "chứa" B; B vẫn tồn tại độc lập | `Category` ◇— `Product` |
| `——♦` | Composition | Hợp thành | A "chứa" B; B chết khi A chết | `Order` ♦— `OrderItem` |
| `——▷` | Generalization | Tổng quát hóa | B kế thừa A | (Không dùng trong dự án này) |
| `- - ▷` | Realization | Hiện thực hóa | B implement interface A | (Hiếm dùng) |
| `- - →` | Dependency | Phụ thuộc | A "tạm thời dùng" B | `OrderService` ⤍ `EmailService` |

#### Cách phân biệt **Aggregation** vs **Composition** — câu hỏi hay bị hỏi nhất

> Đây là điểm GVHD/GVPB hay vặn. Hãy hiểu kỹ.

- **Composition (hợp thành — kim cương đặc ♦):** Khi A bị xoá thì B *cũng* bị xoá luôn. Ví dụ: xoá đơn hàng `Order` → các dòng đơn `OrderItem` không còn ý nghĩa nên cũng bị xoá. Trong Prisma thể hiện qua `onDelete: Cascade`.
- **Aggregation (thu nạp — kim cương rỗng ◇):** Khi A bị xoá thì B *vẫn còn*. Ví dụ: xoá danh mục `Category` → các sản phẩm `Product` vẫn còn (sản phẩm có thể được chuyển sang danh mục khác). Hoặc: xoá `User` → các `Order` của user đó vẫn còn vì lịch sử bán hàng phải lưu.

**Quy tắc nhớ:** ♦ = "đứa con không sống nổi nếu thiếu mẹ", ◇ = "đứa con sống độc lập được".

#### Khi nào dùng **Association** thay vì Aggregation/Composition?

Khi A và B chỉ "biết tham chiếu nhau" mà không có quan hệ "chứa". Ví dụ: `Order` có một field `voucherId` trỏ tới `Voucher`. Đơn hàng không "chứa" voucher, mà chỉ áp mã. → Vẽ Association.

### 1.5 Multiplicity (Bậc liên kết)

Ghi ở **hai đầu** của đường nối, cho biết "một bên có thể tương ứng với bao nhiêu bên kia":

| Ký hiệu | Đọc là |
|---|---|
| `1` | đúng một |
| `0..1` | không hoặc một |
| `*` hoặc `0..*` | không giới hạn |
| `1..*` | ít nhất một |
| `n..m` | từ n đến m |

**Cách đọc câu:** `User 1 ——— 0..* Order` đọc là *"Một User có 0 hoặc nhiều Order; Một Order thuộc đúng 1 User"*.

→ Khi vẽ, hãy luôn đọc thành câu tiếng Việt để kiểm tra logic. Nếu câu nghe không xuôi → quan hệ vẽ sai.

---

## 2. Tổng quan các lớp trong hệ thống Linea Jewelry

Hệ thống có **30+ lớp entity** chia thành **8 nhóm module nghiệp vụ**, thêm **11 enum** (kiểu liệt kê). Tất cả được rút trực tiếp từ `backend/prisma/schema.prisma` (795 dòng).

### 2.1 Bản đồ module ↔ yêu cầu trong đề cương

Đề cương yêu cầu các module: *quản lý sản phẩm, quản lý kho, quản lý đơn hàng, quản lý khuyến mãi, quản lý khách hàng, quản lý nhà cung cấp, quản lý nhập hàng, phân quyền, thống kê báo cáo*. Bảng dưới ánh xạ chúng vào codebase:

| Yêu cầu đề cương | Module trong codebase | Lớp chính |
|---|---|---|
| Phân quyền (admin/staff/khách) | A. Tài khoản & Phân quyền | `User` (có field `role`) |
| Quản lý khách hàng | A. Tài khoản & Phân quyền | `User` (role=CUSTOMER), `UserAddress` |
| Quản lý sản phẩm | B. Sản phẩm | `Product`, `Category`, `Material`, `Size`, `ProductVariant`, `ProductImage` |
| Quản lý kho | C. Kho & Nhập hàng | `InventoryTransaction` |
| Quản lý nhập hàng | C. Kho & Nhập hàng | `GoodsReceiptNote`, `GoodsReceiptNoteItem` |
| Quản lý nhà cung cấp | C. Kho & Nhập hàng | `Supplier` |
| Quản lý đơn hàng | D. Đơn hàng & Thanh toán | `Order`, `OrderItem`, `Payment`, `OrderStatusHistory`, `ReturnRequest` |
| Quản lý khuyến mãi | E. Khuyến mãi | `Voucher`, `VoucherUsage`, `VoucherCategory`, `VoucherProduct` |
| (Bonus) Giỏ hàng & Yêu thích | F | `CartItem`, `WishlistItem` |
| (Bonus) Đánh giá sản phẩm | G | `Review` |
| Thống kê báo cáo | H. Hệ thống | (truy vấn từ `Order`, `InventoryTransaction`, `Product`) |
| (Bonus) Hệ thống & Nội dung | H | `AuditLog`, `Notification`, `Banner`, `SystemSetting`, `EmailTemplate`, `BlogPost` |

### 2.2 Lớp **không** đưa vào sơ đồ phân tích

Để sơ đồ gọn và tập trung vào nghiệp vụ, các lớp sau **được ghi chú nhưng không vẽ**:

- `RefreshToken`, `PasswordResetToken`, `EmailVerificationToken` — chỉ là token kỹ thuật phục vụ xác thực, không phải khái niệm nghiệp vụ.
- `SystemSetting`, `Banner`, `EmailTemplate` — cấu hình hệ thống, không liên kết nghiệp vụ chính.
- `AuditLog` — bản ghi nhật ký kỹ thuật.
- `BlogPost` — phần blog phụ, không nằm trong yêu cầu chính.

→ Tổng số lớp đưa vào sơ đồ phân tích: **~22 lớp**, đủ rõ và không quá rối.

---

## 3. Chi tiết từng module — Bảng entity với thuộc tính cốt lõi

> **Quy ước:** chỉ liệt kê 3–7 thuộc tính cốt lõi cho mỗi lớp. Các trường `createdAt`, `updatedAt`, technical FK (id), index không cần vẽ trên sơ đồ phân tích.

### A. Tài khoản & Phân quyền

#### `User`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id` | String | Khóa chính (cuid) |
| `email` | String | Email đăng nhập (unique) |
| `username` | String | Tên đăng nhập (unique) |
| `firstName`, `lastName` | String | Họ tên |
| `phone` | String? | Số điện thoại |
| `role` | Role | **CUSTOMER / STAFF / ADMIN** |
| `isActive` | Boolean | Tài khoản còn hoạt động? |

> **Quan trọng:** Theo quyết định thiết kế, `User` được vẽ **phẳng 1 lớp** (không tách subclass `Customer/Staff/Admin`). Phân quyền hiện thực bằng enum `role`. Cách này khớp 1:1 với bảng `users` trong database thật. Trong các sơ đồ use-case bạn vẫn vẽ Customer/Staff/Admin là 3 actor riêng — đây là góc nhìn nghiệp vụ, không mâu thuẫn với việc 1 lớp `User` ở đây.

#### `UserAddress`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id` | String | Khóa chính |
| `recipientName`, `phone` | String | Người nhận, SĐT giao |
| `province`, `district`, `ward`, `addressDetail` | String | Địa chỉ giao 4 cấp (Tỉnh/Quận/Phường/Số nhà) |
| `isDefault` | Boolean | Có là địa chỉ mặc định? |

### B. Sản phẩm

#### `Category`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id` | String | Khóa chính |
| `name`, `slug` | String | Tên hiển thị + slug URL |
| `parentId` | String? | Tham chiếu danh mục cha (cây danh mục) |
| `displayOrder` | Int | Thứ tự sắp xếp |
| `isActive` | Boolean | Còn dùng? |

#### `Product`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id` | String | Khóa chính |
| `name`, `slug` | String | Tên + slug URL |
| `description`, `shortDescription` | String? | Mô tả |
| `price`, `discountPrice`, `costPrice` | Decimal | Giá bán / giá KM / giá vốn |
| `sku`, `barcode` | String? | Mã SKU + mã vạch |
| `stockQuantity`, `minStockLevel` | Int | Tồn kho + ngưỡng cảnh báo cạn |
| `status` | ProductStatus | DRAFT / PENDING_APPROVAL / ACTIVE / INACTIVE / DELETED |
| `isFeatured`, `hasVariants` | Boolean | Sản phẩm nổi bật? Có biến thể? |

#### `Material` (Chất liệu — Vàng/Bạc/Vàng hồng…)
Thuộc tính chính: `productId`, `value` (mã chất liệu), `label` (nhãn hiển thị), `colorHex` (màu hex để render swatch).

#### `Size` (Kích thước — đường kính nhẫn, độ dài dây…)
Thuộc tính chính: `productId`, `value` (số), `unit` (đơn vị, mặc định "mm").

#### `ProductVariant` (Biến thể — kết hợp Chất liệu + Size)
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id`, `productId` | String | Khóa chính + tham chiếu sản phẩm |
| `sku` | String | Mã biến thể (unique) |
| `price`, `discountPrice`, `costPrice` | Decimal | Giá riêng cho biến thể |
| `stockQuantity` | Int | Tồn kho riêng |
| `isActive` | Boolean | Biến thể còn bán? |

#### `ProductVariantAttribute`
Thuộc tính: `variantId`, `name` (vd "Size"), `value` (vd "7"). Mỗi biến thể có nhiều cặp name-value.

#### `ProductImage`
Thuộc tính: `productId` (bắt buộc), `variantId?` (tùy chọn — ảnh riêng cho biến thể), `materialId?` (tùy chọn — ảnh riêng cho chất liệu), `url`, `isPrimary`, `displayOrder`.

### C. Kho & Nhập hàng

#### `Supplier` (Nhà cung cấp)
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id` | String | Khóa chính |
| `name`, `taxCode` | String | Tên + MST |
| `address`, `phone`, `email` | String? | Liên hệ |
| `contactPerson`, `paymentTerms` | String? | Người liên hệ + điều khoản thanh toán |
| `isActive` | Boolean | Còn hợp tác? |

#### `GoodsReceiptNote` (Phiếu nhập kho — GRN)
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id`, `grnCode` | String | Khóa chính + mã phiếu |
| `supplierId`, `staffId` | String | NCC + nhân viên tạo phiếu |
| `status` | GrnStatus | DRAFT / CONFIRMED / REJECTED |
| `receiptDate` | DateTime | Ngày nhận hàng |
| `totalCost` | Decimal | Tổng giá trị phiếu |
| `confirmedById`, `rejectedById` | String? | Admin xác nhận / từ chối |
| `confirmedAt`, `rejectedAt`, `rejectedReason` | — | Mốc thời gian + lý do |

> **Quy trình 2 cấp:** Nhân viên (`staffId`) tạo phiếu DRAFT → Admin (`confirmedById`) xác nhận → trừ kho. Hoặc Admin (`rejectedById`) từ chối kèm lý do.

#### `GoodsReceiptNoteItem`
Thuộc tính: `grnId`, `productId`, `variantId?`, `quantity` (số dự kiến), `receivedQuantity?` (số nhận thực tế, do admin nhập khi xác nhận), `unitCost`.

#### `InventoryTransaction` (Giao dịch tồn kho)
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id` | String | Khóa chính |
| `productId`, `variantId?` | String | Sản phẩm/biến thể bị thay đổi |
| `type` | InventoryType | IMPORT / EXPORT / ADJUSTMENT / ORDER_DEDUCT / RETURN_ADD |
| `quantity` | Int | **+ : nhập kho, − : xuất kho** |
| `costPrice` | Decimal? | Giá vốn tại thời điểm giao dịch |
| `reason` | String? | Lý do (vd "Hàng hỏng") |
| `supplierId?`, `staffId?`, `grnId?`, `orderId?`, `orderItemId?` | String? | Nguồn gốc giao dịch |

→ Đây là **bảng nhật ký** ghi mọi thay đổi tồn kho. Ví dụ: 1 đơn hàng được xác nhận → tạo nhiều `InventoryTransaction` loại `ORDER_DEDUCT` (mỗi item một bản ghi).

### D. Đơn hàng & Thanh toán

#### `Order`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id`, `orderCode` | String | Khóa chính + mã đơn (vd `ORD-20260222-001`) |
| `userId?` | String? | Khách đã đăng nhập (null nếu khách vãng lai) |
| `guestEmail?` | String? | Email cho khách vãng lai |
| `subtotal`, `discountAmount`, `shippingFee`, `totalAmount` | Decimal | Bảng giá chi tiết |
| `voucherId?` | String? | Voucher áp dụng (nếu có) |
| `recipientName`, `recipientPhone` | String | Người nhận (snapshot) |
| `shippingProvince/District/Ward/Address` | String | Địa chỉ giao (snapshot tại thời điểm đặt) |
| `status` | OrderStatus | PENDING/CONFIRMED/PACKAGING/SHIPPING/DELIVERED/CANCELLED/RETURN_REQUESTED/RETURNED |
| `notes`, `internalNotes` | String? | Ghi chú khách / nội bộ |
| `trackingNumber`, `deliveredAt` | — | Mã vận đơn + thời điểm giao |

> **Snapshot:** các field địa chỉ và `recipientName/Phone` được copy lúc tạo đơn, không thay đổi nếu khách sửa địa chỉ về sau. Quan trọng cho audit.

#### `OrderItem`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `orderId`, `productId`, `variantId?` | String | Tham chiếu |
| `productName`, `productImage`, `variantAttributes` | String | **Snapshot** thông tin sản phẩm tại thời điểm mua |
| `quantity` | Int | Số lượng |
| `unitPrice`, `costPrice?`, `totalPrice` | Decimal | Giá đơn vị / giá vốn / thành tiền |

#### `Payment`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `orderId` | String (unique) | 1 đơn = 1 thanh toán |
| `method` | PaymentMethod | COD / VNPAY / BANK_TRANSFER |
| `status` | PaymentStatus | PENDING / PAID / FAILED / REFUNDED |
| `amount` | Decimal | Số tiền |
| `transactionId` | String? | Mã giao dịch ngoại bộ (VNPay) |
| `paidAt` | DateTime? | Thời điểm thanh toán thành công |

#### `OrderStatusHistory`
Thuộc tính: `orderId`, `fromStatus`, `toStatus`, `note`, `changedBy?` (User id, có thể null nếu hệ thống tự động chuyển). Là sổ ghi lịch sử mọi lần đổi status.

#### `ReturnRequest` (Yêu cầu trả hàng/hoàn tiền)
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `orderId`, `userId` | String | Đơn + khách yêu cầu trả |
| `reason` | String | Lý do |
| `evidence` | String[] | Mảng URL ảnh chứng cứ |
| `status` | ReturnStatus | PENDING/APPROVED/REJECTED/REFUND_PROCESSING/COMPLETED |
| `adminNotes` | String? | Ghi chú của admin |
| `refundAmount`, `refundMethod` | — | Số tiền + cách hoàn |

### E. Khuyến mãi

#### `Voucher`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `id`, `code` | String | Mã voucher (unique, vd "SUMMER10") |
| `type` | VoucherType | PERCENTAGE / FIXED_AMOUNT / FREE_SHIPPING |
| `value` | Decimal | % hoặc số tiền giảm |
| `minOrderValue`, `maxDiscount` | Decimal? | Đơn tối thiểu + giảm tối đa |
| `usageLimit`, `usageLimitPerUser` | Int? | Tổng lượt + lượt/khách |
| `usedCount` | Int | Đã dùng bao nhiêu lượt |
| `validFrom`, `validTo` | DateTime | Hiệu lực từ–đến |
| `isActive` | Boolean | Còn hoạt động? |

#### `VoucherUsage`
Thuộc tính: `voucherId`, `userId`, `orderId` (unique), `usedAt`. Cho phép enforce `usageLimitPerUser`.

#### `VoucherCategory` / `VoucherProduct`
Bảng liên kết M-N: voucher có thể chỉ định áp cho danh mục hoặc sản phẩm cụ thể. **Nếu rỗng = áp cho TẤT CẢ.**

### F. Giỏ hàng & Yêu thích

#### `CartItem`
Thuộc tính: `userId`, `productId`, `variantId?`, `quantity`. Unique constraint trên `(userId, productId, variantId)` → không cho trùng dòng giỏ.

#### `WishlistItem`
Thuộc tính: `userId`, `productId`. Unique trên `(userId, productId)` → mỗi khách chỉ wishlist 1 lần/sản phẩm.

### G. Đánh giá

#### `Review`
| Thuộc tính | Kiểu | Diễn giải |
|---|---|---|
| `productId`, `userId` | String | Sản phẩm + người đánh giá (unique cặp) |
| `rating` | Int | 1–5 sao |
| `comment` | String? | Bình luận |
| `images` | String[] | Mảng URL ảnh |
| `isVerifiedPurchase` | Boolean | Đã từng mua chưa? |
| `isReported`, `reportReason`, `reportDismissed` | — | Cờ báo cáo (admin xử lý) |

### H. Hệ thống & Báo cáo

#### `Notification`
Thuộc tính: `userId`, `type` (NotificationType), `title`, `message`, `linkUrl?`, `isRead`. Là thông báo in-app.

> *(Các lớp `Banner`, `SystemSetting`, `EmailTemplate`, `AuditLog`, `BlogPost` được ghi chú trong sơ đồ thiết kế, không vẽ trên sơ đồ phân tích để giữ gọn.)*

### Bảng các Enum quan trọng

| Enum | Giá trị | Ý nghĩa nghiệp vụ |
|---|---|---|
| `Role` | CUSTOMER / STAFF / ADMIN | Phân quyền |
| `OrderStatus` | PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED, hoặc CANCELLED, RETURN_REQUESTED → RETURNED | Vòng đời đơn hàng |
| `PaymentMethod` | COD / VNPAY / BANK_TRANSFER | Phương thức thanh toán |
| `PaymentStatus` | PENDING / PAID / FAILED / REFUNDED | Trạng thái thanh toán |
| `ProductStatus` | DRAFT → PENDING_APPROVAL → ACTIVE / INACTIVE / DELETED | Vòng đời sản phẩm |
| `VoucherType` | PERCENTAGE / FIXED_AMOUNT / FREE_SHIPPING | Loại voucher |
| `InventoryType` | IMPORT / EXPORT / ADJUSTMENT / ORDER_DEDUCT / RETURN_ADD | Loại giao dịch tồn kho |
| `GrnStatus` | DRAFT / CONFIRMED / REJECTED | Vòng đời phiếu nhập |
| `ReturnStatus` | PENDING / APPROVED / REJECTED / REFUND_PROCESSING / COMPLETED | Vòng đời yêu cầu trả |
| `NotificationType` | ORDER_STATUS / NEW_ORDER / LOW_STOCK / PROMOTION / SYSTEM | Loại thông báo |
| `BlogPostStatus` | DRAFT / PUBLISHED | Trạng thái bài blog |

---

## 4. Quan hệ giữa các lớp — diễn giải bằng tiếng Việt

> **Cách đọc bảng:** mỗi dòng là một quan hệ. Cột "Câu đọc" giúp bạn kiểm tra logic bằng tiếng Việt. Nếu câu nghe lạ → quan hệ vẽ sai.

### 4.1 Composition (♦ — vòng đời gắn liền)

> Vẽ kim cương đặc ♦ ở phía lớp "cha". Hiện thực trong Prisma bằng `onDelete: Cascade`.

| Quan hệ | Multiplicity | Câu đọc bằng tiếng Việt |
|---|---|---|
| `Order` ♦— `OrderItem` | 1 — 1..* | "Một đơn hàng có ít nhất 1 dòng đơn; xoá đơn → xoá luôn dòng đơn." |
| `Order` ♦— `Payment` | 1 — 0..1 | "Một đơn hàng có tối đa 1 thanh toán; xoá đơn → xoá thanh toán." |
| `Order` ♦— `OrderStatusHistory` | 1 — 0..* | "Một đơn hàng có nhiều bản ghi lịch sử đổi status; xoá đơn → xoá lịch sử." |
| `Order` ♦— `ReturnRequest` | 1 — 0..* | "Một đơn hàng có thể có nhiều yêu cầu trả; xoá đơn → xoá yêu cầu trả." |
| `Order` ♦— `InventoryTransaction` | 1 — 0..* | "Một đơn hàng sinh ra nhiều giao dịch trừ kho; xoá đơn → xoá giao dịch." |
| `Product` ♦— `ProductImage` | 1 — 0..* | "Một sản phẩm có nhiều ảnh; xoá sản phẩm → xoá ảnh." |
| `Product` ♦— `Material` | 1 — 0..* | "Một sản phẩm có nhiều chất liệu; xoá sản phẩm → xoá chất liệu." |
| `Product` ♦— `Size` | 1 — 0..* | "Một sản phẩm có nhiều kích cỡ; xoá sản phẩm → xoá kích cỡ." |
| `Product` ♦— `ProductVariant` | 1 — 0..* | "Một sản phẩm có nhiều biến thể; xoá sản phẩm → xoá biến thể." |
| `ProductVariant` ♦— `ProductVariantAttribute` | 1 — 1..* | "Một biến thể có ít nhất 1 thuộc tính; xoá biến thể → xoá thuộc tính." |
| `GoodsReceiptNote` ♦— `GoodsReceiptNoteItem` | 1 — 1..* | "Một phiếu nhập có ít nhất 1 dòng; xoá phiếu → xoá dòng." |
| `Voucher` ♦— `VoucherUsage` | 1 — 0..* | "Một voucher có nhiều lượt sử dụng; xoá voucher → xoá lượt sử dụng." |
| `Voucher` ♦— `VoucherCategory` | 1 — 0..* | "Một voucher gắn với nhiều danh mục đích; xoá voucher → xoá liên kết." |
| `Voucher` ♦— `VoucherProduct` | 1 — 0..* | "Một voucher gắn với nhiều sản phẩm đích; xoá voucher → xoá liên kết." |
| `User` ♦— `UserAddress` | 1 — 0..* | "Một user có nhiều địa chỉ; xoá user → xoá địa chỉ." |
| `User` ♦— `CartItem` | 1 — 0..* | "Một user có giỏ hàng nhiều dòng; xoá user → xoá giỏ." |
| `User` ♦— `WishlistItem` | 1 — 0..* | "Một user có wishlist nhiều dòng; xoá user → xoá wishlist." |
| `User` ♦— `Notification` | 1 — 0..* | "Một user có nhiều thông báo; xoá user → xoá thông báo." |

### 4.2 Aggregation (◇ — vòng đời chia sẻ)

> Vẽ kim cương rỗng ◇. Trong Prisma, KHÔNG có `onDelete: Cascade` (giữ nguyên hoặc dùng `SetNull`).

| Quan hệ | Multiplicity | Câu đọc bằng tiếng Việt |
|---|---|---|
| `Category` ◇— `Product` | 1 — 0..* | "Một danh mục chứa 0..n sản phẩm; xoá danh mục KHÔNG xoá sản phẩm (sản phẩm có thể chuyển danh mục khác)." |
| `User` ◇— `Order` | 1 — 0..* | "Một user có 0..n đơn hàng; xoá user KHÔNG xoá đơn (lịch sử bán hàng phải giữ)." Lưu ý: `Order.userId` nullable → cho phép guest order. |
| `Product` ◇— `OrderItem` | 1 — 0..* | "Một sản phẩm xuất hiện trong 0..n dòng đơn; xoá sản phẩm KHÔNG xoá dòng đơn (lịch sử bán hàng phải giữ — đó là lý do `OrderItem` snapshot tên/ảnh sản phẩm)." |
| `Product` ◇— `CartItem` | 1 — 0..* | "Một sản phẩm xuất hiện trong nhiều giỏ hàng; xoá sản phẩm → CartItem cũng vẫn ổn (ít nhất schema không cascade)." |
| `Product` ◇— `WishlistItem` | 1 — 0..* | "Một sản phẩm xuất hiện trong nhiều wishlist." |
| `Product` ◇— `InventoryTransaction` | 1 — 0..* | "Một sản phẩm có nhiều giao dịch kho; xoá sản phẩm KHÔNG xoá giao dịch (audit trail)." |
| `Product` ◇— `GoodsReceiptNoteItem` | 1 — 0..* | "Một sản phẩm xuất hiện trong nhiều dòng phiếu nhập." |
| `Product` ◇— `Review` | 1 — 0..* | "Một sản phẩm có nhiều đánh giá." |
| `ProductVariant` ◇— `OrderItem` | 1 — 0..* | "Tương tự với biến thể (variantId nullable trong OrderItem)." |
| `ProductVariant` ◇— `CartItem` | 1 — 0..* | "Tương tự." |
| `ProductVariant` ◇— `InventoryTransaction` | 1 — 0..* | "Tương tự." |
| `ProductVariant` ◇— `GoodsReceiptNoteItem` | 1 — 0..* | "Tương tự." |
| `Supplier` ◇— `GoodsReceiptNote` | 1 — 0..* | "Một NCC có nhiều phiếu nhập." |
| `Supplier` ◇— `InventoryTransaction` | 1 — 0..* | "Một NCC có nhiều giao dịch kho liên quan (loại IMPORT)." |

### 4.3 Association (——— — tham chiếu thuần)

> Đường thẳng đơn, không có kim cương. Dùng cho tham chiếu mà không phải "chứa" hoặc "thừa kế".

| Quan hệ | Multiplicity | Câu đọc bằng tiếng Việt |
|---|---|---|
| `Order` ——— `Voucher` | 0..1 — 1 | "Một đơn hàng có thể áp 0 hoặc 1 voucher; một voucher được áp cho 0..n đơn." |
| `Category` ——— `Category` (self) | 0..1 — 0..* | "Một danh mục có 0..1 danh mục cha và 0..n danh mục con (cây phân cấp)." |
| `OrderStatusHistory` ——— `User` | 0..* — 0..1 | "Mỗi bản ghi lịch sử có thể được thay đổi bởi 0..1 user (null = hệ thống tự đổi)." |
| `User` ——— `GoodsReceiptNote` (vai trò *staff*) | 1 — 0..* | "Một staff tạo ra 0..n phiếu nhập." |
| `User` ——— `GoodsReceiptNote` (vai trò *confirmer*) | 0..1 — 0..* | "Một admin xác nhận 0..n phiếu nhập (null nếu chưa xác nhận)." |
| `User` ——— `GoodsReceiptNote` (vai trò *rejecter*) | 0..1 — 0..* | "Một admin từ chối 0..n phiếu nhập (null nếu không bị từ chối)." |
| `User` ——— `Review` | 1 — 0..* | "Một user viết 0..n đánh giá." |
| `User` ——— `ReturnRequest` | 1 — 0..* | "Một user gửi 0..n yêu cầu trả." |
| `User` ——— `InventoryTransaction` (vai trò *staff*) | 0..1 — 0..* | "Một staff thực hiện 0..n giao dịch kho." |
| `GoodsReceiptNote` ——— `InventoryTransaction` | 0..1 — 0..* | "Khi GRN được CONFIRMED, sinh ra nhiều giao dịch kho loại IMPORT." |
| `Order` ——— `InventoryTransaction` | 0..1 — 0..* | "Khi đơn được CONFIRMED, sinh ra nhiều giao dịch loại ORDER_DEDUCT." |

> **Phân biệt:** `Supplier ◇— GoodsReceiptNote` (aggregation — vì NCC chứa các phiếu của mình) vs `User ——— GoodsReceiptNote` (association — vì user chỉ "đóng vai trò" trong phiếu, không "chứa"). Đây là điểm tinh tế.

### 4.4 Many-to-many (qua bảng trung gian)

UML cho phép vẽ M-N trực tiếp bằng `*—*`, nhưng vì Prisma yêu cầu bảng trung gian, ta vẽ tường minh:

| Quan hệ | Cách vẽ |
|---|---|
| `Voucher` *—* `Category` | `Voucher` ♦— `VoucherCategory` ◇— `Category` |
| `Voucher` *—* `Product` | `Voucher` ♦— `VoucherProduct` ◇— `Product` |

→ `VoucherCategory` và `VoucherProduct` là bảng trung gian, do `Voucher` "sở hữu" (cascade delete) và liên kết tới `Category/Product` ở dạng aggregation (không cascade).

---

## 5. Layout đề xuất khi vẽ Excalidraw

Sơ đồ ~22 lớp + ~30 quan hệ → cần layout có chủ đích. Đề xuất chia 5 cụm:

```
┌─────────────────┐    ┌──────────────────────┐   ┌────────────────────┐
│   CỤM USER      │    │   CỤM ORDER          │   │  CỤM PRODUCT       │
│  - User         │ →  │  - Order             │ ← │  - Category        │
│  - UserAddress  │    │  - OrderItem         │   │  - Product         │
│                 │    │  - Payment           │   │  - ProductVariant  │
│                 │    │  - OrderStatusHistory│   │  - VariantAttribute│
│                 │    │  - ReturnRequest     │   │  - Material, Size  │
│                 │    │                      │   │  - ProductImage    │
└─────────────────┘    └──────────────────────┘   └────────────────────┘
         │                       │                         │
         │                       │                         │
         ▼                       ▼                         ▼
┌────────────────────────────────────────────────────────────────────┐
│                        CỤM INVENTORY                               │
│   - Supplier  - GoodsReceiptNote  - GRNItem  - InventoryTransaction│
└────────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
        ┌─────────────────────────┐    ┌────────────────────────┐
        │   CỤM VOUCHER           │    │   CỤM REVIEW & CART    │
        │  - Voucher              │    │  - CartItem            │
        │  - VoucherUsage         │    │  - WishlistItem        │
        │  - VoucherCategory      │    │  - Review              │
        │  - VoucherProduct       │    │  - Notification        │
        └─────────────────────────┘    └────────────────────────┘
```

**Nguyên tắc layout:**
1. Đặt `User` ở **bên trái** (vì là điểm bắt đầu của hầu hết flow nghiệp vụ).
2. `Order` ở **giữa** (đỉnh tập trung của flow mua bán).
3. `Product` + Category/Variant ở **bên phải** (điểm tham chiếu của Order).
4. `Inventory` ở **dưới Order** (vì kho được điều khiển bởi Order và GRN).
5. Voucher, Review, Cart, Notification là các "vệ tinh" gắn vào User và Product.

**Mẹo Excalidraw:** dùng **Rectangle với 3 ngăn** cho mỗi class. Nhãn lớp ở trên, gạch ngang ngăn dưới ghi thuộc tính. Color-code theo cụm (vd User=xanh dương, Order=xanh lá, Product=cam, Inventory=tím).

---

## 6. Ghi chú các điểm tinh tế (để bảo vệ với GVPB)

Đây là các điểm GVPB hay vặn — chuẩn bị câu trả lời sẵn:

### 6.1 Vì sao `User` không tách Customer/Staff/Admin?
> **Trả lời:** Schema thực tế dùng single-table inheritance — bảng `users` có cột `role` enum. Tách subclass trên sơ đồ phân tích sẽ KHÔNG khớp với cài đặt thật. Việc phân quyền nghiệp vụ vẫn được thể hiện ở các sơ đồ Use-case (Customer/Staff/Admin là 3 actor riêng).

### 6.2 Vì sao `Order` ↔ `User` là Aggregation chứ không Composition?
> **Trả lời:** Khi xoá tài khoản khách hàng, đơn hàng *không bị xoá* (lịch sử bán hàng phải giữ cho audit, báo cáo, hoàn tiền). Đây chính là định nghĩa của Aggregation. Hơn nữa `Order.userId` nullable cho phép khách vãng lai (`guestEmail`) đặt hàng mà không cần User.

### 6.3 Vì sao `Product` ↔ `OrderItem` là Aggregation chứ không Composition?
> **Trả lời:** Khi sản phẩm bị soft-delete (`status=DELETED`), các `OrderItem` cũ vẫn phải tồn tại để lịch sử đơn hàng còn nguyên. Vì vậy `OrderItem` snapshot `productName` + `productImage` để không phụ thuộc vào việc Product có còn không.

### 6.4 Vì sao `stockQuantity` xuất hiện ở cả `Product` và `ProductVariant`?
> **Trả lời:** Khi `Product.hasVariants = false`, tồn kho được lưu trên Product. Khi `hasVariants = true`, tồn kho được lưu trên từng Variant; `Product.stockQuantity` lúc này có thể là tổng (rollup) hoặc bỏ qua. Trong sơ đồ phân tích, chỉ vẽ một field stock trên mỗi lớp và ghi chú văn bản giải thích.

### 6.5 Vì sao có 3 association `User → GoodsReceiptNote`?
> **Trả lời:** GRN có 3 vai trò người dùng — `staffId` (người tạo phiếu), `confirmedById` (admin xác nhận), `rejectedById` (admin từ chối). Mỗi vai trò là một association riêng, ghi tên vai trò (role label) cạnh đường nối: "creates", "confirms", "rejects".

### 6.6 Vì sao bảng `VoucherCategory/Product` rỗng có ý nghĩa "áp cho TẤT CẢ"?
> **Trả lời:** Đây là **null-as-wildcard pattern**. Nếu voucher không có dòng `VoucherCategory` nào → coi như áp cho mọi danh mục. Tương tự với `VoucherProduct`. Logic này được kiểm tra ở tầng service (`VoucherService.applyVoucher`), không ràng buộc ở DB. → Trong sơ đồ thiết kế sẽ thấy method `validateVoucher(voucher, order)` thực thi điều này.

---

## 7. Verification — Làm sao biết sơ đồ "đúng"?

Chạy 5 kiểm tra dưới đây trước khi đem báo cáo cho GVHD:

1. **Đối chiếu `schema.prisma`:** mọi `model` (trừ các bảng kỹ thuật ở Mục 2.2) đều có lớp tương ứng trên sơ đồ. Có thể đếm: 30 model − 8 bảng kỹ thuật = **22 lớp** trên sơ đồ phân tích.

2. **Đối chiếu Use-Case:** mọi actor trong sơ đồ Use-Case (Customer, Staff, Admin, Supplier) đều có hiện diện trong sơ đồ lớp. → Customer/Staff/Admin = `User` (qua `role`). Supplier = `Supplier`.

3. **Đối chiếu Activity diagram QT8–QT10:** các bước trong activity diagram tương tác DB phải có lớp/quan hệ tương ứng. Vd: bước "Tạo đơn hàng" → có `Order` ♦— `OrderItem` + `Order` ♦— `Payment`. Bước "Trừ tồn kho" → có `Order` ——— `InventoryTransaction`.

4. **Đọc thử 5 quan hệ ngẫu nhiên thành câu tiếng Việt:** chọn 5 đường nối, đọc theo công thức "Một X có 0..n Y; ...". Nếu nghe ngược/lạ → vẽ sai.

5. **Cross-check `docs/business-logic-toan-bo-he-thong.md`** (nếu đã có): mọi luồng nghiệp vụ chính (đặt hàng, nhập kho, hoàn tiền) phải dò ra được trên sơ đồ.

---

## 8. Bước tiếp theo

Sau khi bạn duyệt nội dung file này:

1. Mình sẽ gọi **Excalidraw MCP** vẽ sơ đồ phân tích theo layout Mục 5, lưu vào `UML-images/Class-Diagram-Analysis.excalidraw` + `.png`.
2. Tiếp theo: viết `docs/class-diagram-design.md` (sơ đồ thiết kế — Boundary–Control–Entity, chỉ tầng backend).
3. Cuối cùng: vẽ Excalidraw cho sơ đồ thiết kế.

Tham khảo:
- `backend/prisma/schema.prisma` — nguồn duy nhất của entity.
- `docs/database-design-analysis.md`, `docs/database-relationships-variant-material.md` — phân tích DB chi tiết.
- `UML-images/Business-Use-case-Diagram.jpg`, `UML-images/System-Use-Case-Diagram-*.jpg` — để đối chiếu actor.
