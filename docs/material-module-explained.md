# Module Chất liệu (Material) — Giải thích chi tiết

## 1. Bảng `materials` trong Database

Bảng `materials` lưu trữ danh sách các chất liệu trang sức (ví dụ: Vàng, Vàng trắng, Vàng hồng) theo từng danh mục sản phẩm. Đây là schema Prisma:

```prisma
model Material {
  id           String   @id @default(cuid())
  categoryId   String                          // Thuộc danh mục nào
  category     Category @relation(...)         // Liên kết đến bảng categories
  value        String                          // Tên (EN) — giá trị nội bộ
  label        String                          // Nhãn (VI) — tên hiển thị
  colorHex     String?                         // Mã màu HEX
  displayOrder Int      @default(0)            // Thứ tự hiển thị
  isActive     Boolean  @default(true)         // Đang sử dụng hay không

  @@unique([categoryId, value])                // Mỗi danh mục không được trùng value
  @@map("materials")                           // Tên bảng thực tế trong DB
}
```

---

## 2. Ý nghĩa từng trường trên form "Thêm chất liệu"

### 2.1. Tên (EN) → cột `value`

| Thuộc tính | Chi tiết |
|---|---|
| **Cột trong DB** | `materials.value` |
| **Kiểu dữ liệu** | `String` (bắt buộc) |
| **Ví dụ** | `"Vàng"`, `"Vàng trắng"`, `"Rose Gold"`, `"18k Gold Plated Sterling Silver"` |

**Mục đích:**
- Đây là **giá trị nội bộ (internal key)** dùng để **định danh** chất liệu trong toàn bộ hệ thống.
- Khi tạo biến thể sản phẩm (ProductVariant), giá trị này được lưu vào bảng `product_variant_attributes` với `name = "Material"` và `value = "Vàng"`.
- Khi lưu sản phẩm, các chất liệu được chọn sẽ nối lại thành chuỗi CSV lưu vào cột `products.material`, ví dụ: `"Vàng,Vàng hồng,Vàng trắng"`.
- Trường này cũng được dùng để **so khớp (matching)** giữa các bảng: khi frontend cần tìm biến thể phù hợp với chất liệu đang chọn, nó so sánh `value` của Material với `value` trong ProductVariantAttribute.

**Tại sao gọi là "Tên (EN)"?**
Ban đầu hệ thống thiết kế để `value` lưu tên tiếng Anh (ví dụ: `"Rose Gold"`) và `label` lưu tên tiếng Việt (ví dụ: `"Vàng hồng"`). Tuy nhiên trong thực tế, admin có thể nhập tiếng Việt vào cả hai trường — điều quan trọng là `value` phải **duy nhất** trong mỗi danh mục (ràng buộc `@@unique([categoryId, value])`).

**Ràng buộc quan trọng:**
- `@@unique([categoryId, value])` — trong cùng một danh mục (ví dụ: Dây Chuyền), không được có 2 chất liệu cùng `value`. Nhưng 2 danh mục khác nhau (Dây Chuyền và Nhẫn) có thể đều có chất liệu `value = "Vàng"`.

---

### 2.2. Nhãn (VI) → cột `label`

| Thuộc tính | Chi tiết |
|---|---|
| **Cột trong DB** | `materials.label` |
| **Kiểu dữ liệu** | `String` (bắt buộc) |
| **Ví dụ** | `"Vàng"`, `"Vàng trắng"`, `"Vàng hồng"` |

**Mục đích:**
- Đây là **tên hiển thị cho khách hàng** trên giao diện cửa hàng (storefront).
- Khi khách hàng vào trang sản phẩm, các nút chọn chất liệu sẽ hiển thị `label`, không phải `value`.

**Cách hoạt động trên frontend:**

```
Dữ liệu trong DB:        value = "Rose Gold",  label = "Vàng hồng"
                                   ↓                      ↓
Dùng để matching:         ProductVariantAttribute.value = "Rose Gold"
Hiển thị cho khách:       Nút bấm "Vàng hồng" trên trang sản phẩm
```

Frontend xây dựng 2 lookup maps từ danh sách Material API trả về:

```typescript
// Map: value → label (để hiển thị tên)
materialLabelMap = { "Rose Gold" → "Vàng hồng", "Yellow Gold" → "Vàng", ... }

// Map: value → colorHex (để hiển thị chấm màu)
materialColorMap = { "Rose Gold" → "#B76E79", "Yellow Gold" → "#D4AF37", ... }
```

Khi render nút chất liệu:

```tsx
// getMaterialLabel("Rose Gold") → "Vàng hồng"
// getMaterialColor("Rose Gold") → "#B76E79"
<button>
  <div style={{ backgroundColor: getMaterialColor(m) }} />  // Chấm tròn màu
  {getMaterialLabel(m)}                                      // Tên hiển thị
</button>
```

**Tại sao tách `value` và `label`?**
- **Tính nhất quán kỹ thuật:** `value` dùng làm key nội bộ — không đổi dù giao diện thay đổi ngôn ngữ. Nếu sau này muốn hỗ trợ đa ngôn ngữ (i18n), chỉ cần thêm bảng dịch cho `label`, còn `value` giữ nguyên.
- **Tránh lỗi khi đổi tên hiển thị:** Nếu admin đổi `label` từ "Vàng hồng" thành "Rose Gold (Vàng hồng)", tất cả biến thể sản phẩm vẫn khớp đúng vì chúng so sánh bằng `value`, không bằng `label`.
- **Đây là pattern phổ biến** trong phát triển phần mềm, gọi là **value/label pattern** (hoặc key/display pattern). Shopify, WooCommerce, và hầu hết các nền tảng e-commerce đều dùng cách này.

---

### 2.3. Mã màu → cột `colorHex`

| Thuộc tính | Chi tiết |
|---|---|
| **Cột trong DB** | `materials.colorHex` |
| **Kiểu dữ liệu** | `String?` (tùy chọn — có thể `null`) |
| **Ví dụ** | `"#D4AF37"` (vàng), `"#B76E79"` (vàng hồng), `"#C0C0C0"` (bạc/vàng trắng) |

**Mục đích:**
- Hiển thị **chấm tròn màu sắc** bên cạnh tên chất liệu trên trang sản phẩm, giúp khách hàng nhận diện nhanh bằng mắt mà không cần đọc chữ.
- Ví dụ thực tế trên giao diện:

```
  ⚪ Vàng trắng    🟡 Vàng    🩷 Vàng hồng
  ↑                 ↑          ↑
  #C0C0C0          #D4AF37    #B76E79
```

**Tại sao dùng mã HEX?**
- Mã HEX (ví dụ: `#D4AF37`) là chuẩn biểu diễn màu sắc trong web. Trình duyệt hiểu trực tiếp mã này qua CSS `background-color`.
- Admin có thể nhập mã HEX bất kỳ hoặc dùng color picker trên form.

**Tại sao `colorHex` là tùy chọn (`String?`)?**
- Không phải chất liệu nào cũng có màu đặc trưng (ví dụ: "Kim Cương" không có màu rõ ràng). Trong trường hợp `colorHex = null`, frontend sẽ tra cứu fallback từ bảng hằng số cứng (`src/constants/materials.ts`).

---

### 2.4. Thứ tự → cột `displayOrder`

| Thuộc tính | Chi tiết |
|---|---|
| **Cột trong DB** | `materials.displayOrder` |
| **Kiểu dữ liệu** | `Int` (mặc định `0`) |
| **Ví dụ** | `0`, `1`, `2` |

**Mục đích:**
- Quyết định **thứ tự hiển thị** các chất liệu trên giao diện.
- Ví dụ: Nếu admin muốn "Vàng" hiển thị trước "Vàng trắng", đặt `displayOrder` của "Vàng" = `0` và "Vàng trắng" = `1`.

---

## 3. Mối quan hệ giữa Material và các bảng khác

### 3.1. Sơ đồ quan hệ tổng thể

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────────────────┐
│  categories  │──1:N──│    materials      │       │  product_variant_        │
│              │       │                  │       │  attributes              │
│  id          │       │  id              │       │                          │
│  name        │       │  categoryId (FK) │       │  id                      │
│  slug        │       │  value ─────────────────────→ value                 │
└──────┬───────┘       │  label           │       │  name = "Material"       │
       │               │  colorHex        │       │  variantId (FK)          │
       │               │  displayOrder    │       └──────────┬───────────────┘
       │               └──────────────────┘                  │
       │                                                     │
       │ 1:N           ┌──────────────────┐                  │
       └───────────────│    products       │       ┌─────────┴────────┐
                       │                  │──1:N──│ product_variants  │
                       │  id              │       │                  │
                       │  categoryId (FK) │       │  id              │
                       │  material (CSV)──────────│  productId (FK)  │
                       │  hasVariants     │       │  price           │
                       └──────────────────┘       │  stockQuantity   │
                                                  └──────────────────┘
```

### 3.2. Bảng `materials` → Bảng `products` (quan hệ gián tiếp)

- Bảng `products` có cột `material` kiểu `String?`, lưu danh sách chất liệu dưới dạng **chuỗi CSV** (phân tách bằng dấu phẩy).
- Ví dụ: `products.material = "Vàng,Vàng hồng,Vàng trắng"`.
- Đây là **quan hệ gián tiếp** — không có foreign key. Giá trị trong chuỗi CSV khớp với `materials.value`.
- Cột này được gọi là **legacy field** vì ban đầu hệ thống chưa có bảng `materials` riêng, mà lưu chất liệu trực tiếp vào sản phẩm.

### 3.3. Bảng `materials` → Bảng `product_variant_attributes` (quan hệ gián tiếp)

- Khi sản phẩm có biến thể (`hasVariants = true`), mỗi biến thể có thể có thuộc tính chất liệu.
- Bảng `product_variant_attributes` lưu dạng key-value: `name = "Material"`, `value = "Vàng"`.
- Giá trị `value` ở đây khớp với `materials.value`.
- Đây cũng là **quan hệ gián tiếp** — không có foreign key, chỉ khớp bằng giá trị chuỗi.

### 3.4. Bảng `materials` → Bảng `categories` (quan hệ trực tiếp)

- Mỗi chất liệu thuộc **một danh mục** (1 Category → nhiều Materials).
- Liên kết qua foreign key `materials.categoryId → categories.id`.
- Mục đích: Mỗi danh mục (Nhẫn, Dây Chuyền, Vòng Tay) có thể có **bộ chất liệu riêng**, phù hợp với thực tế kinh doanh trang sức (ví dụ: Dây Chuyền có thể có "Kim Cương" nhưng Nhẫn thì không).

---

## 4. Luồng dữ liệu: Từ admin tạo chất liệu → khách hàng nhìn thấy trên web

```
Bước 1: Admin mở form "Thêm chất liệu"
         Nhập: Tên (EN) = "Vàng", Nhãn (VI) = "Vàng", Mã màu = "#D4AF37"
                              ↓
Bước 2: Frontend gửi POST /api/materials
         Body: { categoryId: "xxx", value: "Vàng", label: "Vàng", colorHex: "#D4AF37" }
                              ↓
Bước 3: Backend tạo record trong bảng materials
         materials: { id: "abc", categoryId: "xxx", value: "Vàng", label: "Vàng", colorHex: "#D4AF37" }
                              ↓
Bước 4: Admin chỉnh sửa sản phẩm, chọn chất liệu "Vàng" trong tab "Thông Tin Cơ Bản"
         Khi lưu → products.material = "Vàng,Vàng hồng" (CSV)
                              ↓
Bước 5: Khách hàng mở trang sản phẩm
         Frontend gọi GET /api/products/slug/day-chuyen-vang-24k
         → Nhận product.material = "Vàng,Vàng hồng"
         Frontend gọi GET /api/materials?categoryId=xxx&active=true
         → Nhận danh sách materials với label và colorHex
                              ↓
Bước 6: Frontend render nút chất liệu:
         - Parse CSV: ["Vàng", "Vàng hồng"]
         - Tra label: "Vàng" → "Vàng", "Vàng hồng" → "Vàng hồng"  (từ API materials)
         - Tra màu:   "Vàng" → "#D4AF37", "Vàng hồng" → "#B76E79"  (từ API materials)
         - Render:   🟡 Vàng    🩷 Vàng hồng
```

---

## 5. Câu hỏi phỏng vấn thường gặp và gợi ý trả lời

**Q: Tại sao không dùng foreign key từ `product_variant_attributes` trỏ đến `materials`?**
> A: Vì `product_variant_attributes` là bảng key-value linh hoạt — nó lưu nhiều loại thuộc tính (Size, Material, Color...). Nếu dùng FK, mỗi loại thuộc tính cần một bảng liên kết riêng, làm phức tạp schema. Thay vào đó, hệ thống dùng **soft reference** (khớp bằng giá trị chuỗi) để giữ tính linh hoạt. Đây là trade-off giữa **tính toàn vẹn dữ liệu (integrity)** và **tính linh hoạt (flexibility)**.

**Q: Tại sao lưu chất liệu vào `products.material` dạng CSV thay vì bảng liên kết nhiều-nhiều?**
> A: Đây là **legacy field** (trường cũ) từ giai đoạn đầu phát triển khi chưa có bảng `materials`. CSV đơn giản, dễ truy vấn nhanh mà không cần JOIN. Nhược điểm là không đảm bảo tính toàn vẹn tham chiếu — nếu xóa chất liệu khỏi bảng `materials`, CSV trong `products` không tự động cập nhật (đây chính là bug đã gặp). Trong thực tế, các hệ thống lớn (Shopify) dùng bảng liên kết nhiều-nhiều, nhưng đối với dự án quy mô nhỏ, CSV là giải pháp chấp nhận được.

**Q: `value` và `label` khác nhau như thế nào? Tại sao cần cả hai?**
> A: `value` là **định danh kỹ thuật** dùng để so khớp trong code và database. `label` là **tên hiển thị** cho người dùng. Tách riêng hai trường này giúp: (1) đổi tên hiển thị mà không ảnh hưởng dữ liệu liên kết, (2) hỗ trợ đa ngôn ngữ trong tương lai, (3) tránh lỗi khi label chứa ký tự đặc biệt. Đây là **value/label pattern**, một pattern rất phổ biến trong phát triển phần mềm.

**Q: Tại sao mỗi danh mục có bộ chất liệu riêng?**
> A: Vì mỗi loại trang sức có chất liệu phù hợp khác nhau. Ví dụ: Dây chuyền có thể làm từ "Vàng 24K" nhưng nhẫn thường dùng "Vàng 18K" vì cần độ cứng cao hơn. Ràng buộc `@@unique([categoryId, value])` cho phép cùng một tên chất liệu ("Vàng") xuất hiện ở nhiều danh mục mà không xung đột.
