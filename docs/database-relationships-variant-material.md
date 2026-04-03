# Quan hệ giữa Product, Variant, Material, Size trong Database

## Tổng quan: 2 tầng dữ liệu hoạt động KHÁC NHAU

### Tầng 1: Bảng cấu hình (Configuration/Catalog)

```
Category (Danh mục)
  ├── materials[]  →  Material table   (danh sách chất liệu CÓ THỂ dùng cho danh mục này)
  └── sizes[]      →  Size table       (danh sách kích cỡ CÓ THỂ dùng cho danh mục này)
```

**`Material` và `Size`** là bảng **cấu hình theo danh mục** — chúng định nghĩa "danh mục Dây Chuyền có thể có những chất liệu nào, kích cỡ nào". Chúng phục vụ cho **giao diện admin** (hiển thị dropdown/tag để admin chọn khi tạo sản phẩm).

- `Material` thuộc về `Category` (1 Category → nhiều Material)
- `Size` thuộc về `Category` (1 Category → nhiều Size)
- **Chúng KHÔNG liên kết trực tiếp với Product hay Variant**

### Tầng 2: Dữ liệu sản phẩm thực tế

```
Product
  ├── material: String?          (VD: "Vàng, Vàng hồng, Vàng trắng" — plain text)
  └── variants[] → ProductVariant
                      └── attributes[] → ProductVariantAttribute
                                           (name: "Material", value: "Vàng")
                                           (name: "Size", value: "36")
```

---

## Câu 1: `ProductVariantAttribute` dùng để làm gì?

`ProductVariantAttribute` lưu các **thuộc tính phân biệt** giữa các biến thể. Mỗi biến thể là một tổ hợp cụ thể, ví dụ:

| Variant (SKU)            | Attribute 1          | Attribute 2     |
| ------------------------ | -------------------- | --------------- |
| `V24K-001-VANG-36`      | Material: "Vàng"     | Size: "36"      |
| `V24K-001-VANG-38`      | Material: "Vàng"     | Size: "38"      |
| `V24K-001-VANGHONG-36`  | Material: "Vàng hồng"| Size: "36"      |

Nó là **EAV pattern** (Entity-Attribute-Value) — linh hoạt, cho phép thêm thuộc tính bất kỳ mà không cần sửa schema.

**Quan trọng:** `ProductVariantAttribute` **KHÔNG được cập nhật tự động** từ `Product.material`. Chúng được tạo khi admin nhấn "Tạo tổ hợp" (generate variants). Sau đó chúng **tồn tại độc lập** — đó chính là nguyên nhân bug "Kim Cương" mà ta vừa sửa.

---

## Câu 2: Mối quan hệ Product — Variant — Material có phải 1-to-many không?

**Không đơn giản là 1-to-many.** Đây là thiết kế hiện tại:

```
Category ──1:N──▶ Material    (bảng cấu hình, KHÔNG liên kết trực tiếp với Product)
Category ──1:N──▶ Size        (bảng cấu hình, KHÔNG liên kết trực tiếp với Product)
Category ──1:N──▶ Product

Product  ──1:N──▶ ProductVariant
ProductVariant ──1:N──▶ ProductVariantAttribute  (name/value pairs)
```

### `Material` table vs `Product.material` field — 2 thứ hoàn toàn khác nhau

|                  | `Material` table                                                         | `Product.material` field                            |
| ---------------- | ------------------------------------------------------------------------ | --------------------------------------------------- |
| **Kiểu**         | Bảng riêng trong DB                                                      | Cột `String?` trên bảng `products`                  |
| **Chức năng**    | Danh sách gợi ý cho admin (dropdown)                                     | Lưu chất liệu mà sản phẩm THỰC SỰ có              |
| **Ví dụ**        | Category "Dây chuyền" có: Vàng, Vàng hồng, Vàng trắng, Kim Cương, Bạc  | Product "Dây chuyền vàng" có: `"Vàng, Vàng hồng, Vàng trắng"` |
| **Quan hệ**      | Thuộc về Category                                                        | Thuộc về Product                                    |

---

## Câu 3: Sơ đồ quan hệ đầy đủ

```
┌──────────┐
│ Category │
└────┬─────┘
     │ 1:N (cấu hình)
     ├──────────────▶ Material table   (gợi ý chất liệu cho admin UI)
     ├──────────────▶ Size table       (gợi ý kích cỡ cho admin UI)
     │
     │ 1:N (sản phẩm)
     ▼
┌──────────┐
│ Product  │
│          │─── material: String?  ◄── lưu plain text "Vàng, Vàng hồng"
│          │                           (KHÔNG có FK tới Material table)
└────┬─────┘
     │ 1:N
     ▼
┌─────────────────┐
│ ProductVariant   │  (mỗi tổ hợp cụ thể: Vàng + Size 36)
│                  │─── price, stock, sku...
└────┬─────────────┘
     │ 1:N
     ▼
┌──────────────────────────┐
│ ProductVariantAttribute   │  (name: "Material", value: "Vàng")
│                           │  (name: "Size", value: "36")
└───────────────────────────┘
```

**Điểm quan trọng:** Giữa `Material` table và `ProductVariantAttribute` **không có Foreign Key**. Chúng liên kết "ngầm" qua giá trị text (value). Đây là thiết kế EAV — linh hoạt nhưng đòi hỏi logic đồng bộ thủ công (chính là bug vừa sửa).

---

## Flow khi admin tạo sản phẩm

1. Admin chọn Category "Dây Chuyền"
2. UI load `Material` table → hiển thị tag: Vàng, Vàng hồng, Vàng trắng, Kim Cương
3. Admin chọn 3 chất liệu → lưu vào `Product.material = "Vàng, Vàng hồng, Vàng trắng"`
4. Admin chọn sizes → nhấn "Tạo tổ hợp"
5. Backend tạo `ProductVariant` cho mỗi tổ hợp, mỗi variant có `ProductVariantAttribute` records

> **Bước 3 và bước 5 là 2 hành động độc lập**, nên khi admin sửa bước 3 (xóa chất liệu), bước 5 (variants) không tự cập nhật — đó là bug đã được fix bằng cách thêm logic đồng bộ trong `productService.updateProduct()`.

---

## Schema tham chiếu (trích từ `backend/prisma/schema.prisma`)

### Material (bảng cấu hình — thuộc Category)

```prisma
model Material {
  id           String   @id @default(cuid())
  categoryId   String
  category     Category @relation(fields: [categoryId], references: [id])
  value        String                    // VD: "Vàng"
  label        String                    // VD: "Vàng 24K"
  colorHex     String?                   // VD: "#FFD700"
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)

  @@unique([categoryId, value])
  @@map("materials")
}
```

### Size (bảng cấu hình — thuộc Category)

```prisma
model Size {
  id           String   @id @default(cuid())
  categoryId   String
  category     Category @relation(fields: [categoryId], references: [id])
  value        String                    // VD: "36"
  unit         String   @default("mm")   // VD: "mm"
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)

  @@unique([categoryId, value])
  @@map("sizes")
}
```

### Product (trường material là plain text)

```prisma
model Product {
  // ...
  material      String?                  // Plain text: "Vàng, Vàng hồng, Vàng trắng"
  hasVariants   Boolean  @default(false)
  variants      ProductVariant[]
  // ...
}
```

### ProductVariant → ProductVariantAttribute (EAV)

```prisma
model ProductVariant {
  id            String                    @id @default(cuid())
  productId     String
  product       Product                   @relation(fields: [productId], references: [id], onDelete: Cascade)
  sku           String                    @unique
  price         Decimal                   @db.Decimal(12, 2)
  stockQuantity Int                       @default(0)
  isActive      Boolean                   @default(true)
  attributes    ProductVariantAttribute[]
  // ...
}

model ProductVariantAttribute {
  id        String         @id @default(cuid())
  variantId String
  variant   ProductVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)
  name      String                       // "Size" hoặc "Material"
  value     String                       // "36" hoặc "Vàng"

  @@unique([variantId, name])
}
```
