# Prompt cho draw.io "Generate" — Sơ đồ lớp phân tích Linea Jewelry

> **File này phục vụ:** đối chiếu nhanh trước khi paste vào draw.io. Plan gốc nằm ở `~/.claude/plans/image-1-image-2-sparkling-summit.md` (ngoài repo); file này là bản sạch hơn để review trong dự án.
>
> **Nguồn dữ liệu:** `backend/prisma/schema.prisma`, `docs/class-diagram-analysis.md`, `docs/class-diagram-design.md`.

---

## 1. Bối cảnh — vì sao có file này

Bạn đã thử "Generate" trong draw.io (Image 3) với hai file XML thủ công:
- `UML-images/Class-Diagram-Analysis.drawio.xml`
- `UML-images/Class-Diagram-Design.drawio.xml`

→ Kết quả: sơ đồ ra **dạng cột Boundary/Control/Entity** (Image 1) — sai vì trộn tầng kiến trúc với thực thể nghiệp vụ.

→ Kỳ vọng: **sơ đồ lớp UML truyền thống** giống Image 2 — chỉ Entity, có đủ thuộc tính + kiểu dữ liệu + enum stereotype + kim cương đặc/rỗng + multiplicity.

**Quyết định đã chốt** (qua AskUserQuestion):
- Phạm vi: **Entity-only** (không vẽ Controller/Service).
- Thuộc tính: **đầy đủ field nghiệp vụ** từ `schema.prisma` (đã rút bỏ timestamp + metadata kỹ thuật để vừa 10 000 ký tự của draw.io).
- Một prompt duy nhất, paste thẳng.

**Phạm vi class:**
- 26 entity — đã loại `RefreshToken`, `PasswordResetToken`, `EmailVerificationToken`, `Banner`, `SystemSetting`, `EmailTemplate`, `AuditLog`, `BlogPost`.
- 10 enum — đã loại `BlogPostStatus`.
- ~50 quan hệ (composition / aggregation / association).

---

## 2. Vì sao prompt này khác lần trước

| Lần trước | Lần này |
|---|---|
| Dán XML 388 dòng vào Generate | Dán mô tả nội dung — để LLM của draw.io tự sinh XML |
| Trộn Boundary/Control/Entity (Image 1) | Chỉ Entity (Image 2) |
| Không vừa 10K ký tự (Error: Prompt too long) | **8 416 ký tự** — vừa giới hạn (đã đo bằng `wc -c`) |
| Quan hệ mơ hồ "dashed line" | Notation Mermaid `*--` / `o--` / `--` (mọi LLM đều nhận) |
| Mũi tên dependency tới enum gây rối | Bỏ — enum đứng độc lập như Image 2; binding thấy qua `+status: OrderStatus` |
| Stereotype `«enumeration»` | `«enum»` — match Image 2 |

---

## 3. Hướng dẫn dán

1. Mở `app.diagrams.net`.
2. Chỉnh **Paper Size → Custom 4200 × 2600 pt** (Image 3 mặc định 4200 × 1800 — không đủ chỗ cho 36 ô).
3. Bật ô **Generate** (nút sparkles ✨ trên toolbar hoặc Extras → Generate).
4. Chọn dropdown **"Create Diagram (draw.io)"**.
5. Copy toàn bộ phần trong khối ` ```prompt … ``` ` ở mục 4 → paste vào ô "Describe your diagram" → Send.

---

## 4. Prompt (copy nguyên khối — đã đo 8 416 / 10 000 ký tự)

```prompt
Generate a UML class diagram (entity-only, NO controllers/services/boundary/control layers) titled "Linea Jewelry — Sơ đồ lớp phân tích".

Each class = 3-compartment box (name in bold | attributes prefixed "+" | empty methods compartment). "?" suffix = nullable. Use orthogonal edges with rounded corners. Cluster fill colors:
- USER #dae8fc: User, UserAddress, Notification
- PRODUCT #ffe6cc: Category, Product, Material, Size, ProductVariant, ProductVariantAttribute, ProductImage
- CART #fff2cc: CartItem, WishlistItem
- ORDER #d5e8d4: Order, OrderItem, Payment, OrderStatusHistory, ReturnRequest
- VOUCHER #f8cecc: Voucher, VoucherUsage, VoucherCategory, VoucherProduct
- INVENTORY #e1d5e7: Supplier, GoodsReceiptNote, GoodsReceiptNoteItem, InventoryTransaction
- REVIEW #f5f5f5: Review

CLASSES:

User { +id:String; +email:String; +username:String; +firstName:String; +lastName:String; +phone:String?; +role:Role; +isActive:Boolean }
UserAddress { +id:String; +userId:String; +recipientName:String; +phone:String; +province:String; +district:String; +ward:String; +addressDetail:String; +isDefault:Boolean }
Notification { +id:String; +userId:String; +type:NotificationType; +title:String; +message:String; +linkUrl:String?; +isRead:Boolean }
Category { +id:String; +name:String; +slug:String; +parentId:String?; +displayOrder:Int; +isActive:Boolean }
Product { +id:String; +name:String; +slug:String; +description:String?; +categoryId:String; +price:Decimal; +discountPrice:Decimal?; +costPrice:Decimal?; +sku:String?; +stockQuantity:Int; +minStockLevel:Int; +status:ProductStatus; +isFeatured:Boolean; +hasVariants:Boolean }
Material { +id:String; +productId:String; +value:String; +label:String; +colorHex:String?; +displayOrder:Int; +isActive:Boolean }
Size { +id:String; +productId:String; +value:String; +unit:String; +displayOrder:Int; +isActive:Boolean }
ProductVariant { +id:String; +productId:String; +sku:String; +price:Decimal; +discountPrice:Decimal?; +costPrice:Decimal?; +stockQuantity:Int; +isActive:Boolean }
ProductVariantAttribute { +id:String; +variantId:String; +name:String; +value:String }
ProductImage { +id:String; +productId:String; +variantId:String?; +materialId:String?; +url:String; +isPrimary:Boolean; +displayOrder:Int }
CartItem { +id:String; +userId:String; +productId:String; +variantId:String?; +quantity:Int }
WishlistItem { +id:String; +userId:String; +productId:String }
Order { +id:String; +orderCode:String; +userId:String?; +guestEmail:String?; +subtotal:Decimal; +discountAmount:Decimal; +shippingFee:Decimal; +totalAmount:Decimal; +voucherId:String?; +recipientName:String; +recipientPhone:String; +shippingAddress:String; +status:OrderStatus; +notes:String?; +trackingNumber:String?; +deliveredAt:DateTime? }
OrderItem { +id:String; +orderId:String; +productId:String; +variantId:String?; +productName:String; +productImage:String?; +variantAttributes:String?; +quantity:Int; +unitPrice:Decimal; +totalPrice:Decimal }
Payment { +id:String; +orderId:String; +method:PaymentMethod; +status:PaymentStatus; +amount:Decimal; +transactionId:String?; +paidAt:DateTime? }
OrderStatusHistory { +id:String; +orderId:String; +fromStatus:OrderStatus?; +toStatus:OrderStatus; +note:String?; +changedBy:String? }
ReturnRequest { +id:String; +orderId:String; +userId:String; +reason:String; +evidence:String[]; +status:ReturnStatus; +adminNotes:String?; +refundAmount:Decimal?; +refundMethod:String? }
Voucher { +id:String; +code:String; +type:VoucherType; +value:Decimal; +minOrderValue:Decimal?; +maxDiscount:Decimal?; +usageLimit:Int?; +usageLimitPerUser:Int?; +usedCount:Int; +validFrom:DateTime; +validTo:DateTime; +isActive:Boolean }
VoucherUsage { +id:String; +voucherId:String; +userId:String; +orderId:String; +usedAt:DateTime }
VoucherCategory { +id:String; +voucherId:String; +categoryId:String }
VoucherProduct { +id:String; +voucherId:String; +productId:String }
Supplier { +id:String; +name:String; +taxCode:String?; +address:String?; +phone:String?; +email:String?; +contactPerson:String?; +paymentTerms:String?; +isActive:Boolean }
GoodsReceiptNote { +id:String; +grnCode:String; +supplierId:String; +staffId:String; +status:GrnStatus; +receiptDate:DateTime; +totalCost:Decimal; +confirmedAt:DateTime?; +confirmedById:String?; +rejectedAt:DateTime?; +rejectedById:String?; +rejectedReason:String? }
GoodsReceiptNoteItem { +id:String; +grnId:String; +productId:String; +variantId:String?; +quantity:Int; +receivedQuantity:Int?; +unitCost:Decimal }
InventoryTransaction { +id:String; +productId:String; +variantId:String?; +type:InventoryType; +quantity:Int; +costPrice:Decimal?; +reason:String?; +supplierId:String?; +staffId:String?; +grnId:String?; +orderId:String?; +orderItemId:String? }
Review { +id:String; +productId:String; +userId:String; +rating:Int; +comment:String?; +images:String[]; +isVerifiedPurchase:Boolean; +isReported:Boolean; +reportReason:String?; +reportDismissed:Boolean }

ENUMS (standalone «enum» boxes, fill #fafafa, NO arrows pointing to them — binding is shown by attribute lines like "+status: OrderStatus"):

«enum» Role { CUSTOMER; STAFF; ADMIN }
«enum» OrderStatus { PENDING; CONFIRMED; PACKAGING; SHIPPING; DELIVERED; CANCELLED; RETURN_REQUESTED; RETURNED }
«enum» PaymentMethod { COD; VNPAY; BANK_TRANSFER }
«enum» PaymentStatus { PENDING; PAID; FAILED; REFUNDED }
«enum» ProductStatus { DRAFT; PENDING_APPROVAL; ACTIVE; INACTIVE; DELETED }
«enum» VoucherType { PERCENTAGE; FIXED_AMOUNT; FREE_SHIPPING }
«enum» InventoryType { IMPORT; EXPORT; ADJUSTMENT; ORDER_DEDUCT; RETURN_ADD }
«enum» NotificationType { ORDER_STATUS; NEW_ORDER; LOW_STOCK; PROMOTION; SYSTEM }
«enum» ReturnStatus { PENDING; APPROVED; REJECTED; REFUND_PROCESSING; COMPLETED }
«enum» GrnStatus { DRAFT; CONFIRMED; REJECTED }

RELATIONSHIPS (Mermaid notation; multiplicities at each end):

# Composition (filled diamond on parent side, cascade delete)
User "1" *-- "0..*" UserAddress
User "1" *-- "0..*" CartItem
User "1" *-- "0..*" WishlistItem
User "1" *-- "0..*" Notification
Product "1" *-- "0..*" Material
Product "1" *-- "0..*" Size
Product "1" *-- "0..*" ProductImage
Product "1" *-- "0..*" ProductVariant
ProductVariant "1" *-- "1..*" ProductVariantAttribute
Order "1" *-- "1..*" OrderItem
Order "1" *-- "0..1" Payment
Order "1" *-- "0..*" OrderStatusHistory
Order "1" *-- "0..*" ReturnRequest
Order "1" *-- "0..*" InventoryTransaction
Voucher "1" *-- "0..*" VoucherUsage
Voucher "1" *-- "0..*" VoucherCategory
Voucher "1" *-- "0..*" VoucherProduct
GoodsReceiptNote "1" *-- "1..*" GoodsReceiptNoteItem

# Aggregation (hollow diamond on parent side, child survives parent)
Category "1" o-- "0..*" Product
User "1" o-- "0..*" Order
Product "1" o-- "0..*" OrderItem
ProductVariant "0..1" o-- "0..*" OrderItem
Product "1" o-- "0..*" CartItem
ProductVariant "0..1" o-- "0..*" CartItem
Product "1" o-- "0..*" WishlistItem
Product "1" o-- "0..*" Review
Product "1" o-- "0..*" InventoryTransaction
ProductVariant "0..1" o-- "0..*" InventoryTransaction
Product "1" o-- "0..*" GoodsReceiptNoteItem
ProductVariant "0..1" o-- "0..*" GoodsReceiptNoteItem
ProductVariant "0..1" o-- "0..*" ProductImage
Material "0..1" o-- "0..*" ProductImage
Supplier "1" o-- "0..*" GoodsReceiptNote
Supplier "0..1" o-- "0..*" InventoryTransaction
Category "1" o-- "0..*" VoucherCategory
Product "1" o-- "0..*" VoucherProduct

# Association (plain solid line, no diamond)
Order "0..*" -- "0..1" Voucher : applies
Category "0..*" -- "0..1" Category : parent
OrderStatusHistory "0..*" -- "0..1" User : changedBy
GoodsReceiptNote "0..*" -- "1" User : staff
GoodsReceiptNote "0..*" -- "0..1" User : confirmedBy
GoodsReceiptNote "0..*" -- "0..1" User : rejectedBy
Review "0..*" -- "1" User : author
ReturnRequest "0..*" -- "1" User : submittedBy
InventoryTransaction "0..*" -- "0..1" User : staff
VoucherUsage "0..*" -- "1" User
VoucherUsage "1" -- "1" Order
GoodsReceiptNote "0..1" -- "0..*" InventoryTransaction : produces IMPORT
OrderItem "0..1" -- "0..*" InventoryTransaction : triggers ORDER_DEDUCT

LAYOUT: User cluster top-left; Order cluster top-center; Product cluster top-right; Cart bridges User↔Product; Voucher middle-left; Inventory bottom-center; Review bottom-right; all 10 enum boxes stacked in a vertical column on the far right with «enum» stereotype, NO arrows to them. Orthogonal connectors, min 80pt spacing, avoid edge crossings.
```

---

## 5. Verification — sau khi Generate xong

1. **Đếm ô:** sơ đồ phải có đúng **26 entity + 10 enum = 36 ô**. Thiếu/thừa → dán lại prompt.
2. **Đối chiếu cluster màu:** mỗi cụm phải đúng màu đã khai báo. Nếu Order nằm chung Product → kéo lại tay.
3. **Đọc 5 quan hệ ngẫu nhiên thành câu tiếng Việt** (theo `class-diagram-analysis.md` mục 4). Câu nào nghe lạ → notation sai (kim cương đặc/rỗng), mở edge style sửa.
4. **Kiểm 4 quan hệ "tinh tế"** — đây là điểm GVPB hay vặn:
   - `User ◇— Order` (aggregation, **không** composition — vì xoá user phải giữ lịch sử đơn).
   - `Product ◇— OrderItem` (aggregation — OrderItem snapshot productName/Image).
   - `Order ♦— OrderItem` (composition — `onDelete: Cascade`).
   - 3 association `User → GoodsReceiptNote` với 3 nhãn **staff / confirmedBy / rejectedBy**.
5. **Kiểm 10 ô enum:** đứng độc lập ở cột phải, **không** có mũi tên nào trỏ vào (giống Image 2). Nếu Generate vẽ thêm dashed arrow → xoá tay hoặc generate lại nhấn mạnh "no arrows to enums".

---

## 6. Nếu kết quả vẫn xấu — các phương án dự phòng

### Plan B — Chia 2 lượt Generate
1. Lượt 1: chỉ paste phần `CLASSES` + `ENUMS` (không có RELATIONSHIPS) → AI vẽ box gọn trước.
2. Lượt 2: paste phần `RELATIONSHIPS` riêng và yêu cầu *"add the following edges to the existing diagram"*.

### Plan C — Generate theo cluster
Chạy Generate 7 lần, mỗi lần một cluster (USER / PRODUCT / ORDER / VOUCHER / INVENTORY / REVIEW / ENUMS). Sau đó gộp tab thủ công. Layout sạch hơn nhưng tốn thời gian.

### Plan D — Mermaid Live Editor (đường thoát chắc chắn nhất)
1. Mở https://mermaid.live.
2. Bọc nội dung CLASSES + RELATIONSHIPS trong khối ```​mermaid\nclassDiagram\n…\n``` (đổi `«enum»` thành `class X { <<enumeration>> ... }`).
3. Export PNG/SVG, nhúng thẳng vào báo cáo Word — không cần qua draw.io.

Đây là đường deterministic nhất vì Mermaid render theo cú pháp chuẩn, không phụ thuộc LLM.

---

## 7. Trim — đã bỏ những trường nào so với schema thật

Để vừa 10 000 ký tự, prompt đã loại các trường sau (vẫn có thể bổ sung tay sau khi Generate xong):

| Class | Field đã bỏ | Lý do |
|---|---|---|
| Mọi class | `createdAt`, `updatedAt` | Timestamp kỹ thuật, Image 2 cũng không có |
| User | `passwordHash`, `avatarUrl`, `avatarId`, `emailVerifiedAt` | Auth/upload chi tiết |
| UserAddress | `provinceCode`, `districtCode`, `wardCode` | Code map ngoài, không nghiệp vụ |
| Product | `shortDescription`, `barcode`, `weight`, `metaTitle`, `metaDescription` | SEO/cân nặng phụ |
| ProductVariant | `barcode`, `weight` | Phụ |
| ProductImage | `publicId`, `altText` | Cloudinary technical |
| Order | `internalNotes`, `shippingProvince/District/Ward` (gộp vào `shippingAddress`) | Notes nội bộ + đã có `recipientName/Phone` |
| OrderItem | `costPrice` | Đã có `unitPrice` + `totalPrice` |
| ReturnRequest | `processedBy`, `processedAt` | Audit phụ |
| GoodsReceiptNote | `referenceNumber`, `notes` | Optional |
| Review | `reportDetails`, `reportedAt` | Audit báo cáo phụ |

Nếu cần bản **đầy đủ 100% field** (ví dụ để bảo vệ với GVPB), dùng Plan D (Mermaid) — không bị giới hạn 10K.
