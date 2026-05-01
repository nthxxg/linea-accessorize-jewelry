# Sơ đồ lớp Thiết kế — Linea Jewelry

> **Tài liệu này phục vụ:** Mục 4 (Thiết kế hệ thống) — "Sơ đồ lớp thiết kế, mô hình dữ liệu" trong đề cương `requirement/A08_VuVanVinh.pdf`.
>
> **Đọc kèm với:** `class-diagram-analysis.md` (sơ đồ phân tích — chỉ tầng Entity).
>
> **Quyết định thiết kế đã chốt:** Sơ đồ này **chỉ vẽ tầng backend** (Controller + Service + Entity). Frontend (React pages, Zustand stores, frontend services) được mô tả ngắn ở Mục 6 nhưng KHÔNG xuất hiện như class trên sơ đồ.

---

## 1. Phân biệt Sơ đồ Phân tích vs Sơ đồ Thiết kế

| | Sơ đồ Phân tích (đã có) | Sơ đồ Thiết kế (file này) |
|---|---|---|
| **Trả lời câu hỏi** | "Hệ thống có những khái niệm nghiệp vụ nào?" | "Code thật được tổ chức thành những lớp nào?" |
| **Mức chi tiết** | Cao — chỉ tên lớp + thuộc tính chính | Đầy đủ — kiểu dữ liệu, method, visibility |
| **Giai đoạn** | Phân tích yêu cầu (đầu dự án) | Thiết kế hệ thống (sau Use-case + Activity diagram) |
| **Số lớp** | 22 (Entity only) | ~70 (3 tầng BCE) |
| **Có method?** | Hầu như không | Có — đầy đủ signature |
| **Khán giả** | Khách hàng / GVHD nghiệp vụ | Lập trình viên / GVPB kỹ thuật |

---

## 2. Mô hình Boundary–Control–Entity (BCE)

Đây là một mô hình kiến trúc 3 tầng được giáo trình UML khuyến nghị (theo *Phạm Nguyễn Cương et al. 2016, Chương 8*). Mỗi lớp trong hệ thống thuộc một trong 3 vai trò:

| Tầng | Tên tiếng Việt | Vai trò | Triển khai trong dự án |
|---|---|---|---|
| **Boundary** | Lớp biên | Giao tiếp với người dùng / hệ thống ngoài | **Controllers** (Express route handlers) — nhận HTTP request, parse body, gọi service, trả response JSON |
| **Control** | Lớp điều khiển | Xử lý logic nghiệp vụ, điều phối luồng | **Services** — chứa transaction, validation, business rules |
| **Entity** | Lớp thực thể | Lưu trữ dữ liệu | **Prisma models** — đã có trong sơ đồ phân tích |

### 2.1 Quy ước ký hiệu

Trên sơ đồ thiết kế:

```
┌────────────── Boundary (Controllers) ──────────────┐  ← Tầng trên
│  AuthController  ProductController  OrderController │
└──────────────────────┬─────────────────────────────┘
                       │  dependency  (- - ->)
┌──────────────────────▼─────────────────────────────┐
│              Control (Services)                     │  ← Tầng giữa
│  AuthService     ProductService    OrderService     │
└──────────────────────┬─────────────────────────────┘
                       │  dependency  (- - ->)
┌──────────────────────▼─────────────────────────────┐
│              Entity (Prisma models)                 │  ← Tầng dưới
│  User    Product   Order   OrderItem   Voucher     │
└────────────────────────────────────────────────────┘
```

- **Mũi tên đứt nét (- - ->)** giữa các tầng = quan hệ **Dependency** ("A tạm thời dùng B"). Controller phụ thuộc Service, Service phụ thuộc Entity.
- Quan hệ giữa các Entity (composition, aggregation, association) được giữ nguyên từ sơ đồ phân tích.
- Đôi khi Service A gọi Service B → vẽ thêm dependency arrow ngang giữa hai service (vd `OrderService` ⤍ `EmailService`).

### 2.2 Vì sao cần 3 tầng?

> Đây là điểm GVPB hay hỏi.

**Trả lời:** Phân tách 3 tầng giúp:
1. **Tách concerns** — Controller chỉ lo HTTP, Service chỉ lo business logic, Entity chỉ lo dữ liệu. Mỗi lớp có 1 lý do thay đổi (Single Responsibility Principle).
2. **Test dễ hơn** — Có thể mock service khi test controller, mock entity khi test service.
3. **Thay đổi tầng trên không ảnh hưởng tầng dưới** — Đổi từ REST sang GraphQL chỉ cần viết lại Controller, giữ nguyên Service và Entity.
4. **Khớp với kiến trúc Express + Prisma thật** — Đây không phải lý thuyết suông; codebase của Linea đang theo đúng pattern này.

---

## 3. Inventory tầng Boundary — Controllers

> Mỗi Controller là một file trong `backend/src/controllers/`. Vai trò: nhận HTTP request, validate input, gọi Service tương ứng, trả response.
>
> Trên sơ đồ, mỗi Controller được vẽ là một class với **2–3 method tiêu biểu** (không cần ghi hết).

| Module | Controller | Method tiêu biểu | Endpoint mẫu |
|---|---|---|---|
| Tài khoản | `AuthController` | `register(req, res)`, `login(req, res)`, `refresh(req, res)`, `logout(req, res)` | POST /api/auth/login |
| Tài khoản | `UserController` | `getProfile(req, res)`, `updateProfile(req, res)`, `listUsers(req, res)` | GET /api/users/me |
| Tài khoản | `AddressController` | `createAddress(req, res)`, `setDefault(req, res)` | POST /api/addresses |
| Sản phẩm | `ProductController` | `createProduct(req, res)`, `listProducts(req, res)`, `updateStatus(req, res)` | GET /api/products |
| Sản phẩm | `CategoryController` | `createCategory(req, res)`, `listCategories(req, res)` | GET /api/categories |
| Sản phẩm | `MaterialController`, `SizeController`, `VariantController` | CRUD chuẩn | — |
| Mua bán | `CartController` | `addToCart(req, res)`, `updateItem(req, res)`, `clearCart(req, res)` | POST /api/cart/items |
| Mua bán | `OrderController` | `createOrder(req, res)`, `getMyOrders(req, res)`, `adminUpdateStatus(req, res)` | POST /api/orders |
| Mua bán | `PaymentController` | `recordPayment(req, res)`, `handleVnPayCallback(req, res)` | POST /api/payments/vnpay-callback |
| Mua bán | `ReturnController` | `requestReturn(req, res)`, `approveReturn(req, res)` | POST /api/orders/:id/returns |
| Đánh giá | `ReviewController` | `createReview(req, res)`, `reportReview(req, res)` | POST /api/reviews |
| Wishlist | `WishlistController` | `addToWishlist(req, res)`, `removeFromWishlist(req, res)` | POST /api/wishlist |
| Khuyến mãi | `VoucherController` | `createVoucher(req, res)`, `validateVoucher(req, res)` | POST /api/vouchers/validate |
| Kho | `InventoryController` | `recordTransaction(req, res)`, `getStockOverview(req, res)` | GET /api/inventory/overview |
| Kho | `GrnController` | `createGrn(req, res)`, `confirmGrn(req, res)`, `rejectGrn(req, res)` | POST /api/grns |
| Kho | `SupplierController` | `createSupplier(req, res)`, `listSuppliers(req, res)` | GET /api/suppliers |
| Báo cáo | `ReportController` | `getRevenueReport(req, res)`, `getInventoryReport(req, res)` | GET /api/reports/revenue |
| Hệ thống | `NotificationController`, `AuditLogController`, `BannerController`, `SystemSettingController`, `EmailTemplateController`, `BlogController` | CRUD + truy vấn nội bộ | — |

→ **Tổng: 22 Controllers.**

> Lưu ý: `(req, res)` là cú pháp Express tiêu chuẩn. Trong sơ đồ thiết kế UML, chỉ cần ghi `register(input): AuthResponse` (kiểu trả về sau khi mapping JSON).

---

## 4. Inventory tầng Control — Services

> Mỗi Service nằm trong `backend/src/services/`. Vai trò: thực thi business logic, dùng Prisma transaction nếu cần, gọi Service khác để phối hợp.
>
> Phong cách codebase: services export **functions** (functional style), không phải class. Trên sơ đồ UML, ta gom mỗi file thành 1 "static class" với các function là static method.

### 4.1 Bảng tổng hợp Service + method then chốt

| Module | Service | Method then chốt | Mô tả ngắn |
|---|---|---|---|
| Auth | `AuthService` | `login(email, pw): {user, accessToken, refreshToken}` | Xác thực, sinh JWT |
| | | `register(input): User` | Tạo user, gửi email verify |
| | | `refresh(token): tokens` | Cấp lại access token |
| | | `resetPassword(token, pw): void` | Đổi mật khẩu qua token |
| User | `UserService` | `getProfile(userId): User` | |
| | | `updateProfile(userId, input): User` | |
| | | `changeRole(adminId, userId, role): User` | Admin thay đổi quyền |
| Address | `AddressService` | `createAddress(userId, input): UserAddress` | |
| | | `setDefault(userId, addressId): void` | |
| Product | `ProductService` | `createProduct(input): Product` | Có duyệt 2 cấp (DRAFT → PENDING → ACTIVE) |
| | | `updateStatus(id, status): Product` | |
| | | `listProducts(query): PaginatedResponse<Product>` | |
| | | `deleteProduct(id): void` | Soft-delete (status=DELETED) |
| Category | `CategoryService` | `createCategory(input): Category`, `listCategoriesTree(): Category[]` | |
| Variant | `VariantService` | `createVariant(productId, input): ProductVariant` | |
| | | `rollupProductStock(productId): void` | Tính tổng stock từ variants |
| Cart | `CartService` | `addToCart(userId, productId, qty, variantId?): ServerCart` | |
| | | `updateItem(userId, productId, qty): ServerCart` | |
| | | `clearCart(userId): void` | |
| **Order** | **`OrderService`** | **`createOrder(userId, input): Order`** | **Method quan trọng nhất — transaction phức tạp:** kiểm tồn kho → áp voucher → tạo Order + OrderItems + Payment + InventoryTransactions → gửi email |
| | | `cancelMyOrder(userId, orderId): Order` | Hoàn tồn kho |
| | | `adminConfirmOrder(adminId, orderId): Order` | |
| | | `shipOrder(adminId, orderId, tracking): Order` | |
| Payment | `PaymentService` | `recordPayment(orderId, method, txnId): Payment` | |
| | | `handleVnPayCallback(query): {ok, payment}` | Verify HMAC |
| Return | `ReturnService` | `requestReturn(userId, orderId, input): ReturnRequest` | |
| | | `approveReturn(adminId, returnId, refundAmount): ReturnRequest` | Hoàn tiền + cộng kho |
| Review | `ReviewService` | `createReview(userId, productId, input): Review` | Check `isVerifiedPurchase` |
| | | `reportReview(reviewId, reason): void` | |
| Wishlist | `WishlistService` | `addToWishlist(userId, productId): void` | |
| Voucher | `VoucherService` | `validateVoucher(userId, code, subtotal): {voucher, discount}` | Check expiry, usage limits, applicability |
| | | `applyVoucher(orderId, voucherId): void` | Tạo VoucherUsage |
| **Inventory** | **`InventoryService`** | **`createTransaction(input): InventoryTransaction`** | Method chung cho mọi giao dịch tồn kho |
| | | `getStockOverview(query): StockReport` | |
| | | `checkAndNotifyLowStock(productId): void` | Tạo Notification cho admin nếu < minStockLevel |
| **GRN** | **`GrnService`** | **`createGrn(staffId, input): GoodsReceiptNote`** | Staff tạo phiếu trạng thái DRAFT |
| | | **`confirmGrn(adminId, grnId, items): GoodsReceiptNote`** | Admin xác nhận → sinh InventoryTransactions IMPORT, cộng stock |
| | | `rejectGrn(adminId, grnId, reason): GoodsReceiptNote` | |
| Supplier | `SupplierService` | `createSupplier(input): Supplier`, `listSuppliers(query): Supplier[]` | |
| Report | `ReportService` | `getRevenueReport(from, to): RevenueReport` | Tổng doanh thu, theo ngày, theo phương thức |
| | | `getInventoryReport(): InventoryReport` | Tổng tồn, low-stock, value |
| | | `getProductSalesReport(from, to): ProductSales[]` | Top sản phẩm |
| Notification | `NotificationService` | `createNotification(userId, type, title, message, linkUrl?): void` | |
| | | `markAsRead(userId, notifId): void` | |
| Email | `EmailService` | `sendOrderConfirmation(orderId): void` | Render template + gửi qua Gmail SMTP |
| | | `sendShippingUpdate(orderId): void` | |
| AuditLog | `AuditLogService` | `log(userId, action, entity, entityId, details): void` | Append-only log |
| Banner / SystemSetting / EmailTemplate / Blog | tương ứng | CRUD chuẩn | — |

→ **Tổng: 25 Services** (nhiều hơn Controller vì một số service hỗ trợ là `EmailService`, `NotificationService`, `AuditLogService` không có route HTTP riêng — chỉ được gọi nội bộ).

### 4.2 Service phụ thuộc Service (cross-service)

Trong sơ đồ thiết kế, vẽ thêm dependency arrow ngang giữa các service. Đây là chỗ thể hiện kiến trúc thực sự:

| Service nguồn | Service đích | Tại sao? |
|---|---|---|
| `OrderService` | `InventoryService` | `createOrder` cần trừ tồn kho qua `createTransaction` |
| `OrderService` | `VoucherService` | Cần `validateVoucher` + `applyVoucher` |
| `OrderService` | `PaymentService` | Tạo Payment khi đặt đơn |
| `OrderService` | `EmailService` | Gửi email xác nhận đơn |
| `OrderService` | `NotificationService` | Thông báo cho admin có đơn mới |
| `OrderService` | `AuditLogService` | Ghi log mỗi lần đổi status |
| `GrnService` | `InventoryService` | Khi confirm GRN, sinh InventoryTransaction IMPORT |
| `GrnService` | `NotificationService` | Báo admin có GRN mới cần duyệt |
| `ReturnService` | `InventoryService` | Khi approve return, cộng lại tồn kho |
| `ReturnService` | `PaymentService` | Hoàn tiền (refund) |
| `InventoryService` | `NotificationService` | Cảnh báo low-stock |
| `ProductService` | `NotificationService` | Báo khi sản phẩm bị duyệt/từ chối |
| `AuthService` | `EmailService` | Gửi email verify, reset password |
| Hầu hết services | `AuditLogService` | Ghi nhật ký |

→ **`OrderService` là service "trung tâm"** — phụ thuộc nhiều service khác. Đây là điểm nên highlight khi bảo vệ với GVPB.

---

## 5. Inventory tầng Entity — Prisma Models

> Đã có đầy đủ trong `class-diagram-analysis.md` Mục 3. Trên sơ đồ thiết kế, **vẽ lại các entity này** với thuộc tính ĐẦY ĐỦ kiểu dữ liệu (không cắt ngắn như sơ đồ phân tích) và thêm các method quan trọng nếu có.

### 5.1 Khác biệt giữa entity ở sơ đồ phân tích vs thiết kế

| Trên sơ đồ phân tích | Trên sơ đồ thiết kế |
|---|---|
| `Order` với 4 thuộc tính cốt lõi | `Order` với toàn bộ ~25 thuộc tính, kèm kiểu dữ liệu cụ thể (`String`, `Decimal(12,2)`, `OrderStatus`, `DateTime?`, …) |
| Không có method | Method `calculateTotal(): Decimal` (nếu cần) |
| Soft-delete chỉ ghi chú | Field `status: ProductStatus` được hiện đầy đủ với các giá trị enum |

### 5.2 Quy ước hiển thị thuộc tính

Trên ngăn 2 của class box:

```
+ id: String                      ← public, có kiểu cụ thể
+ orderCode: String               ← format ORD-YYYYMMDD-NNN
+ userId: String?                 ← nullable (guest checkout)
+ subtotal: Decimal(12,2)         ← Prisma type
+ status: OrderStatus              ← enum
+ deliveredAt: DateTime?           ← nullable
+ createdAt: DateTime              ← timestamp
```

### 5.3 Method trên Entity (nếu có)

Đa phần Entity của Prisma là plain data (không có method). Nhưng có thể bổ sung method tính toán nghiệp vụ nếu muốn. Ví dụ:

- `Order.calculateTotal(): Decimal` — tính `subtotal + shippingFee - discountAmount`
- `Voucher.isValid(now: Date, subtotal: Decimal): Boolean` — kiểm tra hiệu lực, đơn tối thiểu
- `Product.isLowStock(): Boolean` — `stockQuantity < minStockLevel`

Trong thực tế codebase, các logic này nằm ở Service (vd `VoucherService.validateVoucher`), không phải Entity. Vì vậy trong sơ đồ thiết kế **có thể bỏ qua method ở Entity** — gán vào Service tương ứng.

---

## 6. Frontend — Mô tả ngắn (KHÔNG vẽ trên sơ đồ thiết kế)

Theo quyết định, sơ đồ thiết kế chỉ vẽ tầng backend. Phía frontend được tóm gọn ở đây để báo cáo có nhắc tới:

- **Frontend Boundary (≈ 50 page components):** gom thành 7 module — `Home`, `Catalog`, `Product`, `Cart&Checkout`, `Account`, `Auth`, `About`, `Admin`, `Notifications&Wishlist`.
- **Frontend Control (Services + Stores):**
  - 13 services trong `src/services/*.ts` (`apiClient`, `authService`, `productService`, `orderService`, `cartService`, `userService`, `addressService`, `reviewService`, `wishlistService`, `notificationService`, `blogService`, `healthService`, `adminService`)
  - 3 Zustand stores trong `src/stores/*.ts` (`authStore`, `cartStore`, `userStore`)
- **Frontend Entity (DTO types):** các interface trong `src/types/*.ts` chính là bản sao kiểu dữ liệu của Prisma model — dùng để binding type-safe khi nhận response từ API.

Khi bảo vệ với GVPB, có thể nói: *"Frontend được xây dựng theo SPA bằng React functional component, không hoàn toàn theo OOP nên không phù hợp đặt trên cùng sơ đồ class với backend. Nhưng kiến trúc 3 tầng vẫn được giữ qua các pattern: Page (boundary) → Service/Store (control) → DTO type (entity)."*

---

## 7. Layout đề xuất khi vẽ Excalidraw

Sơ đồ thiết kế lớn hơn nhiều so với phân tích (~70 lớp + nhiều dependency arrow). Đề xuất layout 3 hàng ngang:

```
┌────────────────────────────────────────────────────────────────────────────┐
│           HÀNG 1 — BOUNDARY (Controllers, ~22 lớp)                          │
│  AuthCtrl  UserCtrl  ProductCtrl  OrderCtrl  GrnCtrl  ReportCtrl  ...      │
└────────────────────────────────────────────────────────────────────────────┘
                            │ dependency (- - ->)
┌────────────────────────────▼───────────────────────────────────────────────┐
│           HÀNG 2 — CONTROL (Services, ~25 lớp)                              │
│  AuthSrv  UserSrv  ProductSrv  OrderSrv  InventorySrv  GrnSrv  ReportSrv    │
│           ↕ dependency ngang giữa services (vd OrderSrv ⤍ EmailSrv)        │
└────────────────────────────┬───────────────────────────────────────────────┘
                            │ dependency (- - ->)
┌────────────────────────────▼───────────────────────────────────────────────┐
│           HÀNG 3 — ENTITY (Prisma models, 22 lớp)                           │
│  User Order OrderItem Product Voucher InventoryTransaction GRN ...         │
│  (giữ quan hệ composition / aggregation từ sơ đồ phân tích)                │
└────────────────────────────────────────────────────────────────────────────┘
```

**Quy ước màu (giữ nhất quán với sơ đồ phân tích):**
- Boundary: nền xanh dương đậm (#a5d8ff)
- Control: nền tím (#d0bfff)
- Entity: nền cam (#ffd8a8) — giống sơ đồ phân tích
- Dependency arrow giữa các tầng: xám đứt nét
- Dependency ngang giữa services: xám liền nét
- Quan hệ entity-entity: giữ nguyên màu (đỏ comp / xanh agg / xám assoc)

**Lưu ý kích thước:** Vì có ~70 lớp, sơ đồ sẽ là panorama. Dùng camera XXL (1600×1200). Khi nhúng vào báo cáo Word, có thể chia 2 trang A3 ngang hoặc xuất SVG có thể zoom.

---

## 8. Verification — Làm sao biết sơ đồ thiết kế "đúng"?

1. **Đối chiếu file thật:**
   - Mỗi `*Controller.ts` trong `backend/src/controllers/` → 1 lớp Boundary trên sơ đồ.
   - Mỗi `*Service.ts` trong `backend/src/services/` → 1 lớp Control trên sơ đồ.
   - Mỗi `model` trong `schema.prisma` → 1 lớp Entity (đã verify trong sơ đồ phân tích).
2. **Đối chiếu activity diagram:** mỗi action box trong activity diagram (vd "Tạo đơn hàng", "Trừ tồn kho", "Gửi email xác nhận") phải có 1 method trong service tương ứng.
3. **Đối chiếu use-case:** mỗi system use-case (`UC-Tạo đơn hàng`, `UC-Duyệt phiếu nhập`) phải dò ra được Controller method + Service method tương ứng.
4. **Cross-check với báo cáo:** Mở `docs/business-logic-toan-bo-he-thong.md` → mọi luồng nghiệp vụ phải có dấu vết qua 3 tầng.
5. **Đọc thử dependency:** chọn 5 dependency arrow ngẫu nhiên, đọc thành câu: "Khi `OrderController.createOrder()` được gọi, nó dùng `OrderService.createOrder()`, service này lại dùng `InventoryService.createTransaction()` để trừ kho và `EmailService.sendOrderConfirmation()` để báo khách." Câu đọc xuôi → đúng.

---

## 9. Bước tiếp theo

Sau khi bạn duyệt nội dung file này:
1. Mình sẽ vẽ Sơ đồ thiết kế bằng Excalidraw MCP, lưu vào `UML-images/Class-Diagram-Design.excalidraw` + xuất PNG.
2. Cập nhật báo cáo Word ở `my-word-report/` thêm 2 mục: "Sơ đồ lớp phân tích" + "Sơ đồ lớp thiết kế".

Tham khảo:
- `class-diagram-analysis.md` — sơ đồ phân tích (đã hoàn tất).
- `backend/src/controllers/`, `backend/src/services/` — code thực tế làm nguồn cho thiết kế.
- `business-logic-toan-bo-he-thong.md` — luồng nghiệp vụ để cross-check.
- `database-design-analysis.md` — phân tích DB chi tiết.
