# 40 — Product, Variant, Material, Category

> 🎯 **Mục tiêu:** Hiểu data model phức tạp nhất — Product có nhiều variant, material, image. Cố vấn dễ hỏi "Variant khác Material thế nào?".

---

## ⏱️ 5 phút hiểu nhanh

```
                    Product
              (Nhẫn vàng đính kim cương)
                       │
       ┌───────────────┼───────────────┐
       ▼               ▼               ▼
  Materials        Sizes          Variants
  (vàng/bạc)       (5,6,7,8,9)    (SKU bán được)
       │                                │
       └────────────────┬───────────────┘
                        ▼
                  ProductImage
              (link material/variant)
```

🔑 **Concept khác nhau:**

| Khái niệm | Mục đích | Ví dụ |
|-----------|----------|-------|
| **Material** | UI filter (color swatch) | Vàng, Bạc, Bạch kim |
| **Size** | UI option (dropdown) | Cỡ 5, 6, 7, 8 |
| **Variant** | SKU thực bán | Vàng-cỡ-7, Bạc-cỡ-7, Vàng-cỡ-8 |
| **Image** | Ảnh gallery | URL Cloudinary |

---

## 📦 Phần 1 — Model Product

**📁 `backend/prisma/schema.prisma:271-312`**

```prisma
model Product {
  id                String           @id @default(cuid())
  name              String
  slug              String           @unique          # SEO URL
  description       String?
  shortDescription  String?
  categoryId        String
  category          Category         @relation(...)
  
  # Pricing
  price             Decimal          @db.Decimal(12, 2)
  discountPrice     Decimal?         @db.Decimal(12, 2)
  costPrice         Decimal?         @db.Decimal(12, 2)
  
  # Stock
  sku               String?          @unique
  barcode           String?
  stockQuantity     Int              @default(0)        # 🔑 Cho non-variant
  minStockLevel     Int              @default(5)
  weight            Decimal?         @db.Decimal(8, 2)
  
  # Flags
  status            ProductStatus    @default(DRAFT)    # DRAFT/PENDING/ACTIVE/INACTIVE/DELETED
  isFeatured        Boolean          @default(false)
  hasVariants       Boolean          @default(false)    # 🔑 TRUE → dùng Variant stock
  metaTitle         String?
  metaDescription   String?
  
  # Relations
  materials         Material[]
  sizes             Size[]
  images            ProductImage[]
  variants          ProductVariant[]
  orderItems        OrderItem[]
  reviews           Review[]
  # ... 
  
  @@index([categoryId])
  @@index([status])
  @@index([price])
}
```

🔑 **Workflow status**:
```
DRAFT → PENDING_APPROVAL → ACTIVE → INACTIVE/DELETED
 (Staff)    (Staff)         (Admin)    (Admin)
```

---

## 🎨 Phần 2 — Material

**📁 `schema.prisma:121-137`**

```prisma
model Material {
  id           String         @id @default(cuid())
  productId    String                             # 🔑 PRODUCT-SCOPED, không global
  product      Product        @relation(...)
  value        String                             # vd: "rose-gold"
  label        String                             # vd: "Rose Gold"
  colorHex     String?                            # vd: "#B76E79" (swatch color)
  displayOrder Int            @default(0)
  isActive     Boolean        @default(true)
  images       ProductImage[]                     # Ảnh link material này
  
  @@unique([productId, value])
  @@index([productId])
}
```

🔑 **Migration history** (20260403): trước đó Material là **global** (1 bảng cho cả app). Sau refactor thành **product-scoped** (mỗi product có material riêng).

**Lý do scope theo product:**
- Mỗi nhẫn có material set khác nhau (nhẫn cưới chỉ vàng+bạch kim, vòng tay có thêm da).
- Display order khác nhau cho mỗi product.

### Hiển thị UI

```
[Material swatches row]
  ●  ●  ●
  Vàng  Bạc  Bạch kim
```

User click swatch → gallery filter ảnh theo `materialId`.

---

## 📏 Phần 3 — Size

**📁 `schema.prisma:139-153`**

```prisma
model Size {
  id           String   @id @default(cuid())
  productId    String                          # Cũng product-scoped
  product      Product  @relation(...)
  value        String                          # "7", "8", "9"
  unit         String   @default("mm")
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  
  @@unique([productId, value])
}
```

🔑 **Tại sao Size không link Image như Material?**
- Size không quyết định visual — nhẫn cỡ 7 và 8 có ảnh giống nhau.
- Material quyết định visual — vàng vs bạc nhìn khác hẳn.

---

## 🔄 Phần 4 — ProductVariant (SKU bán được)

**📁 `schema.prisma:335-358`**

```prisma
model ProductVariant {
  id              String                    @id @default(cuid())
  productId       String
  product         Product                   @relation(...)
  sku             String                    @unique
  barcode         String?
  price           Decimal                   @db.Decimal(12, 2)
  discountPrice   Decimal?                  @db.Decimal(12, 2)
  costPrice       Decimal?                  @db.Decimal(12, 2)
  stockQuantity   Int                       @default(0)        # 🔑 Stock PER VARIANT
  weight          Decimal?                  @db.Decimal(8, 2)
  isActive        Boolean                   @default(true)
  attributes      ProductVariantAttribute[]
  images          ProductImage[]
  
  @@index([productId])
}

model ProductVariantAttribute {
  id        String         @id @default(cuid())
  variantId String
  variant   ProductVariant @relation(...)
  name      String                                   # "Size" / "Material"
  value     String                                   # "7" / "Rose Gold"
  
  @@unique([variantId, name])
}
```

🔑 **Variant = combination cụ thể có giá + stock riêng:**

| Product | Variant | Attributes | Stock |
|---------|---------|------------|-------|
| Nhẫn Aura | SKU001 | Size=7, Material=Vàng | 10 |
| Nhẫn Aura | SKU002 | Size=8, Material=Vàng | 5 |
| Nhẫn Aura | SKU003 | Size=7, Material=Bạc | 15 |

---

## 🖼️ Phần 5 — ProductImage

**📁 `schema.prisma:314-331`**

```prisma
model ProductImage {
  id           String          @id @default(cuid())
  productId    String
  product      Product         @relation(...)
  variantId    String?                              # Optional: link variant
  variant      ProductVariant? @relation(...)
  materialId   String?                              # 🔑 Optional: link material
  material     Material?       @relation(...)
  url          String
  publicId     String?                              # Cloudinary public ID
  altText      String?
  isPrimary    Boolean         @default(false)      # 🔑 Ảnh đại diện
  displayOrder Int             @default(0)
  
  @@index([productId, materialId])
}
```

🔑 **3 cách link:**

| Link | Mục đích |
|------|----------|
| `productId` (always) | Ảnh thuộc product |
| `materialId` (optional) | Ảnh hiện khi chọn material này |
| `variantId` (optional) | Ảnh hiện khi chọn variant cụ thể |

**Filter logic:**
```typescript
// User chọn material "rose-gold"
const filteredImages = images.filter(img =>
  img.materialId === selectedMaterialId ||
  img.materialId === null  // 👉 Ảnh chung cho mọi material
);
```

---

## 🌳 Phần 6 — Category (cây cha-con)

**📁 `schema.prisma:102-119`**

```prisma
model Category {
  id           String     @id @default(cuid())
  name         String                              # "Nhẫn", "Vòng tay"
  slug         String     @unique                  # "nhan", "vong-tay"
  description  String?
  imageUrl     String?
  parentId     String?                             # 🔑 NULL = root
  parent       Category?  @relation("CategoryTree", fields: [parentId], references: [id])
  children     Category[] @relation("CategoryTree")
  displayOrder Int        @default(0)
  isActive     Boolean    @default(true)           # 🔑 Tắt → ẩn cả con
  products     Product[]
}
```

🔑 **Self-reference qua relation `"CategoryTree"`** — parent + children là cùng 1 quan hệ.

**Cây thực tế:**
```
Nhẫn (parent, isActive=true)
├─ Nhẫn cưới
├─ Nhẫn đính hôn
└─ Nhẫn nam

Vòng tay
├─ Vòng tay vàng
└─ Vòng tay bạc

Phụ kiện cũ (isActive=false)
└─ (children of inactive parent → ẩn)
```

---

## 🔍 Phần 7 — Rule "ACTIVE + isActive" (Cực quan trọng)

**Từ `CLAUDE.md` Data Consistency Rules:**

### Quy tắc

Mọi public query phải lọc CẢ HAI:
```typescript
where: {
  status: 'ACTIVE',
  category: { isActive: true },
}
```

### Vì sao?

| Tình huống | Kết quả mong muốn |
|-----------|-------------------|
| Admin tắt category "Phụ kiện cũ" | Mọi product trong đó BIẾN MẤT khỏi storefront |
| Admin set product status=INACTIVE | Product BIẾN MẤT khỏi storefront |
| Cart có sản phẩm thuộc category inactive | Vẫn hiển thị (qua `getActiveProductById` riêng) |

### Áp dụng:

| Endpoint | Filter |
|----------|--------|
| `/api/products` (list public) | ACTIVE + category.isActive |
| `/api/products/slug/:slug` | ACTIVE + category.isActive (404 nếu inactive) |
| `/api/products/by-id/:id` (cart self-heal) | **KHÔNG filter** — cart giữ nguyên |
| `/api/products` (admin) | **KHÔNG filter** — admin xem all |

---

## 📌 Tóm tắt 4 ý chính

1. **Material + Size** = UI options (swatch, dropdown). **Variant** = SKU thực bán (có giá + stock riêng).
2. **2 cấp stock**: Non-variant `Product.stockQuantity`, có variant `ProductVariant.stockQuantity`.
3. **ProductImage link material** để gallery filter theo color.
4. **Rule public query**: ALWAYS lọc `status: 'ACTIVE' AND category.isActive: true`.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Variant khác Material thế nào?"

> - **Material**: UI display, không bán trực tiếp. Vd: nhẫn này có "vàng" và "bạc".
> - **Variant**: SKU bán được, có giá+stock riêng. Vd: SKU001 = vàng cỡ 7 stock 10.
>
> 1 product có nhiều material → nhiều variant kết hợp với size.

### 2. "Sao em scope Material theo Product?"

> Migration 20260403 refactor từ global → product-scoped. Lý do:
> - Mỗi product có material set khác nhau.
> - Display order khác nhau per product.
> - Tránh global pool material không liên quan.
>
> Trade-off: duplicate Material entry cho nhiều product (vd: "Vàng 14K" có 5 product → 5 row).

### 3. "Stock của em quản lý 2 cấp thế nào?"

> - **`Product.hasVariants = false`**: stock ở `Product.stockQuantity`. Đặt hàng trừ Product.
> - **`Product.hasVariants = true`**: stock ở `ProductVariant.stockQuantity`. Đặt hàng trừ Variant + rollup tổng vào Product.
>
> Rollup function `rollupProductStock(tx, productId)` chạy sau update variant.

### 4. "Sao có cả Material + Size LẪN Variant?"

> Đây là **2 concept khác nhau**:
> - Material/Size cho UI filter/select.
> - Variant cho transactional (giá, stock, SKU).
>
> Product có thể có:
> - Chỉ Material+Size (UI only) + hasVariants=false → single SKU.
> - Material+Size + Variants → mỗi combo 1 SKU bán riêng.

### 5. "Admin tắt category, sản phẩm còn ai mua được không?"

> Storefront listing/search/detail: KHÔNG hiển thị (filter `category.isActive: true`).
>
> Cart/wishlist/order cũ: VẪN hiển thị (dùng `getActiveProductById` riêng, không filter category).
>
> User add to cart trước, admin tắt sau → cart giữ nguyên, checkout sẽ check ACTIVE.

### 6. "Sao em không xoá hẳn sản phẩm? Soft delete có lợi gì?"

> Status = DELETED thay vì DELETE row. Lý do:
> - Đơn cũ tham chiếu product DELETED vẫn hiển thị (qua snapshot OrderItem).
> - Có thể restore nếu admin nhỡ tay.
> - Audit trail không mất.

### 7. "ProductImage link cả productId, variantId, materialId — có dư thừa không?"

> Không dư:
> - `productId` always (ảnh thuộc product).
> - `materialId`: optional, link material → user chọn material thấy ảnh tương ứng.
> - `variantId`: optional, link variant cụ thể.
>
> Index `[productId, materialId]` cho query nhanh.

### 8. "Em filter material thế nào trong gallery?"

> ```typescript
> const filtered = images.filter(img =>
>   img.materialId === selectedMaterialId ||
>   img.materialId === null  // Ảnh chung
> );
> ```
>
> NULL = ảnh không link material (hiển thị mọi material).

### 9. "Category cha tắt, con vẫn ACTIVE thì sao?"

> Hiện tại em chỉ check direct `category.isActive`. Nếu cha tắt nhưng con bật, product trong con VẪN hiện.
>
> Improve: query đệ quy check toàn bộ chain parent. Capstone không cần.

### 10. "Em có virtual category 'Tất cả' không?"

> Có virtual slugs:
> - `/danh-muc/cua-hang` = tất cả ACTIVE product.
> - `/danh-muc/hang-moi-trong-tuan` = product 7 ngày qua.
>
> Frontend handle special slug, fall-through "show all".

---

> **Tiếp theo:** [`41-product-listing-filter.md`](./41-product-listing-filter.md)
