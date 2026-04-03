# Chuyển Material & Size từ phạm vi Category sang phạm vi Product

## 1. Vấn đề hiện tại (Bug Logic)

### Mô tả lỗi

Hiện tại, Material (chất liệu) và Size (kích thước) được gắn với **Category** (danh mục) — tức là tất cả sản phẩm trong cùng một danh mục **chia sẻ chung** một bộ material/size.

**Ví dụ thực tế cho thấy lỗi:**

1. Danh mục "Dây chuyền" → Admin thêm sản phẩm SP1 với 3 chất liệu: Yellow Gold, White Gold, Rose Gold
2. SP1 được kích hoạt → Trang sản phẩm hiển thị đúng 3 chất liệu + size + variant
3. Admin nhập thêm sản phẩm SP2 (lô hàng mới không có White Gold) → Admin xoá White Gold khỏi danh mục
4. **Kết quả sai:** White Gold biến mất khỏi SP1 → khách hàng không thể chọn White Gold cho SP1 nữa, dù SP1 vẫn còn hàng White Gold trong kho

**Gốc rễ kỹ thuật:**
- Bảng `materials` có cột `categoryId` (FK → categories) — material thuộc về category
- Bảng `sizes` có cột `categoryId` (FK → categories) — size thuộc về category  
- Khi xoá material → cascade xoá variant attribute + cập nhật product.material CSV cho **toàn bộ** sản phẩm trong category
- Constraint: `@@unique([categoryId, value])` — ngăn trùng material trong category

---

## 2. Logic nghiệp vụ mới (Đề xuất)

### Nguyên tắc cốt lõi

> **Mỗi sản phẩm sở hữu riêng bộ material và size của mình. Sản phẩm A và sản phẩm B hoàn toàn độc lập — thêm/sửa/xoá material của SP-A không ảnh hưởng gì đến SP-B.**

### Cách hoạt động mới — từng bước

#### Bước 1: Admin tạo sản phẩm SP1 (Dây chuyền Ngọc Trai)
1. Admin chọn danh mục "Dây chuyền"
2. Trong tab "Chất liệu", admin thêm 3 material **cho riêng SP1**: Yellow Gold, White Gold, Rose Gold
3. Trong tab "Kích thước", admin thêm size **cho riêng SP1**: 40cm, 45cm, 50cm
4. Hệ thống lưu: `materials` → 3 record với `productId = SP1`
5. Hệ thống lưu: `sizes` → 3 record với `productId = SP1`

#### Bước 2: Admin tạo sản phẩm SP2 (Dây chuyền Bạc)
1. Admin chọn danh mục "Dây chuyền" (cùng danh mục với SP1)
2. Trong tab "Chất liệu", admin thêm 2 material **cho riêng SP2**: Silver, Rose Gold
3. Trong tab "Kích thước", admin thêm size **cho riêng SP2**: 42cm, 45cm
4. Hệ thống lưu: `materials` → 2 record với `productId = SP2`
5. Hệ thống lưu: `sizes` → 2 record với `productId = SP2`

#### Bước 3: Admin xoá material "Silver" của SP2
1. Admin mở SP2 → tab "Chất liệu" → xoá Silver
2. Hệ thống xoá **CHỈ** material Silver của SP2
3. Variant của SP2 có attribute Material="Silver" → bị xoá kèm
4. **SP1 không bị ảnh hưởng gì** — SP1 vẫn giữ nguyên Yellow Gold, White Gold, Rose Gold

#### Bước 4: Khách hàng xem SP1 trên web
1. Trang sản phẩm load material và size **của riêng SP1** (không load từ category)
2. Hiển thị đúng 3 chất liệu: Yellow Gold, White Gold, Rose Gold
3. Hiển thị đúng 3 kích thước: 40cm, 45cm, 50cm
4. Variant matching hoạt động bình thường theo product-scoped data

### So sánh với thực tế

| Hệ thống | Cách quản lý material/size |
|-----------|---------------------------|
| **Shopee** | Mỗi sản phẩm tự định nghĩa "phân loại hàng" (variation) riêng biệt — seller nhập tên + giá trị cho từng sản phẩm |
| **Shopify** | Mỗi sản phẩm có options riêng (Color, Size, Material) — tối đa 3 option, mỗi option có giá trị riêng |
| **Tiki** | Seller cấu hình "thuộc tính biến thể" (variant attribute) cho từng sản phẩm |
| **Đề xuất của chúng ta** | Tương tự Shopee/Shopify — mỗi sản phẩm sở hữu riêng material & size |

---

## 3. Thay đổi Database Schema

### Bảng `materials` — TRƯỚC vs SAU

| Cột | TRƯỚC (sai) | SAU (đúng) |
|-----|------------|-----------|
| FK chính | `categoryId` → categories | `productId` → products |
| Unique constraint | `(categoryId, value)` | `(productId, value)` |

```prisma
// SAU — Material thuộc về Product
model Material {
  id           String   @id @default(cuid())
  productId    String                          // ← thay categoryId
  product      Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  value        String
  label        String
  colorHex     String?
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@unique([productId, value])                // ← thay (categoryId, value)
  @@index([productId])
  @@map("materials")
}
```

### Bảng `sizes` — TRƯỚC vs SAU

| Cột | TRƯỚC (sai) | SAU (đúng) |
|-----|------------|-----------|
| FK chính | `categoryId` → categories | `productId` → products |
| Unique constraint | `(categoryId, value)` | `(productId, value)` |

```prisma
// SAU — Size thuộc về Product
model Size {
  id           String   @id @default(cuid())
  productId    String                          // ← thay categoryId
  product      Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  value        String
  unit         String   @default("mm")
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@unique([productId, value])                // ← thay (categoryId, value)
  @@index([productId])
  @@map("sizes")
}
```

### Bảng `products` — Thêm relation

```prisma
model Product {
  // ... existing fields ...
  materials Material[]    // ← thêm relation
  sizes     Size[]        // ← thêm relation
}
```

### Bảng `categories` — Xoá relation

```prisma
model Category {
  // ... existing fields ...
  // XOÁ: sizes     Size[]
  // XOÁ: materials Material[]
}
```

---

## 4. Ưu điểm & Nhược điểm

### Ưu điểm
- **Đúng logic nghiệp vụ**: Mỗi sản phẩm độc lập — thêm/xoá material của SP-A không ảnh hưởng SP-B
- **Giống hệ thống thực tế**: Shopee, Shopify, Tiki đều cho mỗi sản phẩm tự quản lý thuộc tính
- **Cascade delete an toàn**: Xoá sản phẩm → tự động xoá material + size + variant (chỉ ảnh hưởng sản phẩm đó)
- **Linh hoạt**: SP1 có thể có 5 material, SP2 chỉ có 2 — không bị ràng buộc

### Nhược điểm
- **Trùng lặp dữ liệu**: "Yellow Gold" có thể xuất hiện 50 lần (một lần cho mỗi sản phẩm dùng Yellow Gold) — nhưng đây là trade-off chấp nhận được vì:
  - Dữ liệu nhỏ (vài KB)
  - Đổi lại sự độc lập hoàn toàn giữa các sản phẩm
  - Shopee/Shopify cũng lưu trùng như vậy
- **Admin phải nhập lại material cho mỗi sản phẩm**: Giải pháp → khi tạo sản phẩm mới, hệ thống có thể gợi ý (suggest) material phổ biến trong cùng category, nhưng không tự động gắn — admin chọn thủ công

---

## 5. Ảnh hưởng đến các module liên quan

### Checklist tác động

- [ ] **Product (Backend — `productService.ts`):**
  - API tạo/sửa product cần hỗ trợ tạo material/size inline (hoặc riêng endpoint)
  - Trường `product.material` (CSV legacy) có thể giữ lại hoặc loại bỏ vì giờ đã có bảng `materials` thuộc product — **đề xuất loại bỏ** để tránh dữ liệu trùng

- [ ] **Material Service (`materialService.ts`):**
  - `createMaterial()` → nhận `productId` thay vì `categoryId`
  - `deleteMaterial()` → cascade chỉ ảnh hưởng variant **của product đó**
  - `listMaterials()` → filter theo `productId` thay vì `categoryId`

- [ ] **Size Service (`sizeService.ts`):**
  - Tương tự Material Service — đổi từ `categoryId` sang `productId`

- [ ] **Validation (`materialValidation.ts`, `sizeValidation.ts`):**
  - Đổi `categoryId` → `productId` trong schema validation

- [ ] **Admin Product Form (`AdminProductForm.tsx`):**
  - Tab chất liệu: load material theo `productId`, không phải `categoryId`
  - CRUD material trong context của product hiện tại
  - Khi tạo sản phẩm mới (chưa có productId): tạo material sau khi product được lưu lần đầu, hoặc tạo product trước rồi thêm material

- [ ] **VariantManager (`VariantManager.tsx`):**
  - `loadMaterials(productId)` thay vì `loadMaterials(categoryId)`
  - `loadSizes(productId)` thay vì `loadSizes(categoryId)`
  - Generate variant logic không đổi (vẫn là material × size)

- [ ] **Frontend Product Page (`ProductInfo.tsx`):**
  - `useMaterials(productId)` thay vì `useMaterials(categoryId)`
  - `useSizes(productId)` thay vì `useSizes(categoryId)`

- [ ] **Frontend Query Hooks (`useAdminQueries.ts`):**
  - Đổi parameter từ `categoryId` sang `productId`
  - Cache key thay đổi tương ứng

- [ ] **Material/Size Dialog (`MaterialDialog.tsx`, `SizeDialog.tsx`):**
  - Đổi dropdown "Chọn danh mục" → "Chọn sản phẩm" hoặc ẩn nếu đã trong context product

- [ ] **Seed Data (`seed.ts`):**
  - Cập nhật seed để tạo material/size gắn với product thay vì category

- [ ] **Migration:**
  - Tạo migration chuyển dữ liệu từ `categoryId` → `productId` (map material → product dựa trên variant attribute hiện có)

### Rủi ro logic cần lưu ý

1. **Sản phẩm mới chưa có ID**: Khi admin tạo sản phẩm mới, product chưa tồn tại trong DB → không thể tạo material/size ngay. Giải pháp: tạo product trước (bước 1: lưu thông tin cơ bản), rồi thêm material/size/variant (bước 2)
2. **Dữ liệu cũ**: Cần migration script để chuyển material/size từ category-scoped sang product-scoped dựa trên variant attribute đang có

---

## 6. Tóm tắt thay đổi

| Thành phần | Thay đổi |
|-----------|----------|
| Prisma Schema | Material/Size: `categoryId` → `productId`, cập nhật relation + unique constraint |
| Material/Size Service | Filter/CRUD theo `productId` |
| Material/Size Validation | `categoryId` → `productId` |
| Material/Size Routes | Không đổi cấu trúc endpoint, chỉ đổi logic bên trong |
| Admin Product Form | Load/CRUD material & size theo product context |
| VariantManager | Load material & size theo `productId` |
| ProductInfo (frontend) | Query material & size theo `productId` |
| Query Hooks | Đổi parameter + cache key |
| Dialog components | Context chuyển từ category sang product |
| Seed data | Gắn material/size vào product thay vì category |
| Migration | Script chuyển đổi dữ liệu cũ |
