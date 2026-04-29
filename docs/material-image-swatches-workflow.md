# Workflow: Hiển thị Swatch Chất liệu kèm Đổi Ảnh trên Sản phẩm

> **Mục tiêu:** Giúp khách hàng nhìn thấy ngay từng phiên bản chất liệu (Vàng, Vàng trắng, Bạc…) của một sản phẩm bằng cách thêm các "swatch" (chấm màu nhỏ) ngay dưới giá. Khi khách bấm vào swatch:
> - **Trên trang danh sách (home, danh mục, sản phẩm liên quan):** ảnh trên thẻ đổi sang ảnh của chất liệu đó, không chuyển trang.
> - **Trên trang chi tiết sản phẩm:** ảnh chính trong gallery "nhảy" (jump) đến ảnh đầu tiên gắn với chất liệu đang chọn. Thumbnail bên cạnh giữ nguyên thứ tự.
>
> **Đối chiếu:** Tham khảo lolovivijewelry.com — họ dùng đúng pattern này. Đây là chuẩn UX phổ biến của các shop trang sức quốc tế.

---

## 1. Hiện trạng (Trước khi làm)

### 1.1. Trang danh sách sản phẩm (home, danh mục, related)

Hiện ba component đang hiển thị thẻ sản phẩm là:

| File | Mục đích |
|---|---|
| `src/components/category/ProductGrid.tsx` | Lưới sản phẩm trên trang danh mục |
| `src/components/content/ProductCarousel.tsx` | Carousel "Sản Phẩm Nổi Bật" trên trang chủ |
| `src/components/product/RelatedProductsGrid.tsx` | "Có thể bạn cũng thích" dưới chi tiết |

**Cả ba đều:**
- Hiển thị **một ảnh chính** (`isPrimary`) và **một ảnh phụ** (hover sẽ đổi sang).
- **KHÔNG hiển thị thông tin chất liệu** — khách không biết sản phẩm này có Vàng / Vàng trắng / Bạc ngay từ trang danh sách.
- API `GET /api/products` (list) **không trả về `materials`** — chỉ trả `images, category, price...`. Nên muốn thêm swatch phải bổ sung field này.

### 1.2. Trang chi tiết sản phẩm

- File: `src/pages/ProductDetail.tsx`
- Gallery: `src/components/product/ProductImageGallery.tsx` — hiển thị tất cả ảnh, click thumbnail để đổi ảnh chính.
- Selector chất liệu: `src/components/product/ProductInfo.tsx` (dòng 217–242) — đã có sẵn các nút chọn chất liệu kèm chấm màu, **nhưng nút này chỉ đổi giá / kho theo biến thể, không đổi ảnh.**

### 1.3. Database hiện tại

```prisma
model ProductImage {
  id         String          @id
  productId  String
  variantId  String?         // có sẵn — nhưng KHÔNG được set ở đâu trong code
  url        String
  publicId   String?
  altText    String?
  isPrimary  Boolean
  displayOrder Int
}

model Material {
  id        String  @id
  productId String  // chất liệu thuộc về 1 sản phẩm
  value     String  // "Yellow Gold" — giá trị nội bộ
  label     String  // "Vàng" — nhãn hiển thị
  colorHex  String? // "#D4AF37" — màu chấm hiển thị
  displayOrder Int
  isActive  Boolean
}
```

**Vấn đề:** Không có cách nào để nói "ảnh này là ảnh của chất liệu Vàng". Ảnh và Chất liệu là hai danh sách rời rạc.

---

## 2. Workflow Mới (Cách Hoạt Động)

### 2.1. Luồng dành cho Admin/Staff (quản lý sản phẩm)

```
Bước 1: Admin/Staff vào /admin/products/<id>/edit
   |
Bước 2: Trong tab "Chất liệu", thêm các chất liệu cho sản phẩm như cũ
        (Vàng, Vàng trắng, Bạc...)
   |
Bước 3: Trong tab "Ảnh sản phẩm", upload các ảnh như cũ
   |
Bước 4: [MỚI] Cạnh mỗi ảnh có dropdown "Chất liệu":
        - "(Không gán)" — ảnh dùng chung, không thuộc chất liệu nào
        - "Vàng"
        - "Vàng trắng"
        - "Bạc"
        Admin chọn chất liệu phù hợp cho từng ảnh
   |
Bước 5: Nhấn "Lưu" — payload gửi lên backend chứa thông tin
        (imageId hoặc URL, materialId)
   |
Bước 6: Backend lưu vào cột mới `product_images.materialId`
```

**Ví dụ cụ thể với sản phẩm "Dây chuyền Lane":**
- Ảnh 1: Vàng → `materialId = mat_yellow_gold_id`
- Ảnh 2: Vàng trắng → `materialId = mat_white_gold_id`
- Ảnh 3: Mặt đeo cận → `materialId = null` (ảnh chung, hiển thị mặc định)
- Ảnh 4: Hộp đóng gói → `materialId = null`

### 2.2. Luồng dành cho Khách hàng (storefront)

#### Trang danh sách (home / danh mục)

```
Bước 1: Khách vào trang chủ → API GET /api/products trả về:
        { images: [...], materials: [{id, value, label, colorHex, displayOrder}] }
        — list bây giờ có thêm `materials` (mảng nhẹ chỉ vài field cần thiết)
   |
Bước 2: ProductGrid render mỗi card:
        - Ảnh chính = ảnh primary (như cũ)
        - Dưới giá: hiển thị chấm màu cho mỗi material
   |
Bước 3: Khách bấm chấm màu "Vàng trắng" trên 1 card
   |
Bước 4: React component:
        - e.preventDefault() / e.stopPropagation()
          (để KHÔNG kích hoạt Link wrapping)
        - Tìm trong product.images ảnh đầu tiên có
          materialId === clickedMaterialId
        - Nếu có → đổi src của <img> chính sang ảnh đó
        - Nếu không → giữ nguyên (graceful fallback)
   |
Bước 5: URL không đổi, không reload, chỉ ảnh swap
   |
(Khi khách bấm vào ảnh hoặc tên sản phẩm, KHÔNG bấm vào swatch)
   → Link đưa khách sang /san-pham/<slug> như bình thường
```

#### Trang chi tiết sản phẩm

```
Bước 1: Khách vào /san-pham/<slug> → API GET /api/products/slug/<slug>
        trả về Product đầy đủ:
        { images: [{url, materialId, ...}, ...], materials: [...] }
   |
Bước 2: ProductDetail.tsx render:
        - <ProductImageGallery images={...} selectedMaterialId={...} />
        - <ProductInfo product={...}
                       selectedMaterialId={...}
                       onMaterialChange={...} />
        — state selectedMaterialId được lift lên page level
   |
Bước 3: Khách bấm nút chất liệu "Vàng trắng" trong ProductInfo
   |
Bước 4: ProductInfo gọi onMaterialChange(materialId)
        → ProductDetail cập nhật state
        → ProductImageGallery nhận prop mới selectedMaterialId
   |
Bước 5: Trong ProductImageGallery, useEffect theo dõi selectedMaterialId:
        - Tìm index của ảnh đầu tiên có materialId === selectedMaterialId
        - Nếu có → setCurrentImageIndex(idx)
          → Ảnh chính nhảy sang ảnh đó
        - Thumbnails giữ nguyên thứ tự, không bị filter / reorder
   |
Bước 6: Đồng thời, ProductInfo vẫn cập nhật giá / kho theo
        biến thể (Material × Size) như logic cũ
```

---

## 3. Tại Sao Chọn Cách Này?

### 3.1. Quyết định kỹ thuật chính: Thêm cột `materialId` vào `ProductImage`

**Có 3 phương án từng được cân nhắc:**

| Phương án | Mô tả | Đánh giá |
|---|---|---|
| **A. Thêm `materialId` vào `ProductImage`** | Mỗi ảnh có thể gắn 0 hoặc 1 chất liệu | ✅ **Chọn** |
| B. Tận dụng `variantId` có sẵn | Ảnh → Variant → ProductVariantAttribute name='Material' | ❌ Loại |
| C. Tạo bảng nối `MaterialImage` | Many-to-many giữa Material và ProductImage | ❌ Loại |

**Vì sao chọn A:**
- **Đơn giản, trực tiếp:** Một field, dễ query, dễ hiểu cho người mới.
- **Hoạt động cho cả sản phẩm có và không có biến thể (`hasVariants`).** Phương án B chỉ chạy được nếu sản phẩm có variant. Hiện tại seed data có `hasVariants: false` nên B sẽ vô dụng.
- **Tránh trùng ảnh:** Phương án B yêu cầu mỗi ảnh "Vàng trắng" phải gắn với từng variant (Vàng trắng + Size 6, Vàng trắng + Size 7…) → trùng lặp.
- **Suy thoái mềm (graceful degradation):** Sản phẩm cũ chưa gắn ảnh-chất liệu vẫn hiển thị bình thường (`materialId = NULL` = ảnh dùng chung). Swatch hiển thị nhưng click không đổi ảnh — hợp lý.
- **Không xung đột với `variantId` đang ngủ:** `ProductImage.variantId` đã có sẵn nhưng chưa được set ở bất kỳ đâu (chỉ dùng làm filter `where: variantId: null` trong inventoryService). Cột mới `materialId` độc lập với cột này.

**So sánh thực tế:**
- **Lolovivi Jewelry:** Dùng đúng pattern click swatch → đổi ảnh. Code họ public không xem được nhưng UX mô tả khớp với phương án A.
- **Shopify:** Hỗ trợ nhiều biến thể có ảnh riêng (`variant.featured_image`). Chúng ta đơn giản hơn vì Material là khái niệm sản phẩm, không phải biến thể.
- **Tiki / Shopee:** Thường dùng image gallery của variant (như phương án B), nhưng những shop này có ngân sách lớn về dữ liệu và mỗi variant có ảnh riêng. Project capstone này không cần phức tạp như vậy.

### 3.2. Quyết định UX

| Quyết định | Lựa chọn | Lý do |
|---|---|---|
| **Trang chi tiết — gallery xử lý thế nào khi đổi chất liệu?** | **Jump only** — ảnh chính nhảy, thumbnail giữ nguyên | Đơn giản, ít gây giật. Khách vẫn thấy được tất cả ảnh. Tránh phức tạp filter. |
| **Trang danh sách — bấm swatch thì sao?** | **Chỉ đổi ảnh, KHÔNG chuyển trang** | Khớp với Lolovivi. Khách so sánh nhanh các phiên bản chất liệu của nhiều sản phẩm cùng lúc. Cần `e.preventDefault()` vì card đang được bọc trong `<Link>`. |
| **Liên kết vật lý: 1 ảnh → 1 chất liệu hay nhiều?** | **1 ảnh → 0 hoặc 1 chất liệu** (1:1) | Trường hợp chia sẻ ảnh giữa nhiều chất liệu hiếm. Nếu cần thì duplicate row. Sau này nếu thật sự cần mới lên bảng nối. |

### 3.3. Ưu / Nhược

**Ưu điểm:**
- Hiển thị thông tin chất liệu sớm hơn → giảm "cú click" cho khách hàng.
- Tăng tỉ lệ chuyển đổi (conversion) ở trang danh sách.
- Gia tăng nhận thức về sự đa dạng chất liệu của sản phẩm.
- Backend ít thay đổi — chỉ thêm 1 cột, sửa 2-3 service, không có endpoint mới.
- Frontend tận dụng pattern chấm màu đã có sẵn trong `ProductInfo.tsx`.

**Nhược điểm:**
- Admin phải làm thêm 1 bước (gán chất liệu cho từng ảnh).
- Ảnh không được gán chất liệu vẫn hiển thị, swatch click không có hiệu ứng → cần training admin để gán đầy đủ.
- Payload API danh sách (list) tăng nhẹ vì có thêm `materials` array.

---

## 4. Tác Động Liên Module (Cross-Module Impact)

Liệt kê tất cả các module có thể bị ảnh hưởng. **Tất cả đã được xem xét:**

- [x] **Module Material (chất liệu):** Khi xoá Material, `ProductImage.materialId` sẽ tự động về `NULL` nhờ `onDelete: SetNull`. Ảnh không bị mất, chỉ trở thành "ảnh dùng chung". → **Không cần sửa logic xoá material.**

- [x] **Module Variant:** Cột `ProductImage.variantId` đang ngủ (declared trong schema nhưng không bao giờ được set). Cột mới `materialId` độc lập, không xung đột. → **Không cần sửa logic variant.**

- [x] **Module Inventory (kho):** `inventoryService.ts:47, 126, 373, 389` đang dùng filter `where: { variantId: null }` để lấy ảnh chính của sản phẩm cho dashboard tồn kho thấp. Filter này không liên quan đến `materialId`, nên ảnh chính của sản phẩm vẫn được trả về đúng. → **Không cần sửa, nhưng phải verify dashboard sau khi migrate.**

- [x] **Module Order / Cart:** `OrderItem.productImage` và `CartItem.image` lưu URL tại thời điểm thêm vào giỏ / thanh toán (snapshot). Không bị ảnh hưởng bởi schema change. → **Không cần sửa.**

- [x] **Module Filter sản phẩm:** Bộ lọc theo material trong `listProducts` (`productService.ts:424–436`) đang lọc theo `Material.value`, không dùng ảnh. → **Không cần sửa.**

- [x] **Sản phẩm cũ chưa gán material-image:** Tất cả ảnh hiện có sẽ có `materialId = NULL` sau migrate. Trang danh sách vẫn hiển thị swatch (vì có `materials` array), nhưng click không đổi ảnh được — fallback về primary. → **Hành vi chấp nhận được. Staff cần backfill qua admin UI.**

- [x] **Test:** Hiện tại project không có e2e test cho luồng này. Verify thủ công bằng cách: chạy migrate, seed lại, chạy `npm run dev`, kiểm tra UI ở 4 nơi (home / danh mục / chi tiết / admin form).

**Rủi ro logic tiềm tàng:** Không có. Đây là tính năng additive — thêm cột nullable, thêm field optional vào response, không thay đổi behavior của bất kỳ flow đang chạy nào.

---

## 5. Danh Sách File Sẽ Thay Đổi

### Backend
- `backend/prisma/schema.prisma` — thêm `materialId` + relation
- `backend/prisma/migrations/<TIMESTAMP>_add_material_id_to_product_image/migration.sql` *(mới)*
- `backend/src/validations/productValidation.ts` — thêm `materialId` vào image schema
- `backend/src/services/productService.ts` — thread `materialId` qua create/update; thêm `materials` vào list response
- `backend/prisma/seed.ts` — gán `materialId` cho ảnh seed (demo data)

### Frontend — types & service
- `src/types/api.types.ts` — thêm `materialId` vào `ProductImage`, thêm `materials` vào `ProductListItem`

### Frontend — customer-facing
- `src/components/product/MaterialSwatchRow.tsx` *(mới — component nhỏ tái sử dụng được)*
- `src/components/category/ProductGrid.tsx` — wire swatch + image swap
- `src/components/content/ProductCarousel.tsx` — wire swatch + image swap
- `src/components/product/RelatedProductsGrid.tsx` — wire swatch + image swap
- `src/pages/ProductDetail.tsx` — lift state `selectedMaterialId`
- `src/components/product/ProductInfo.tsx` — chuyển `selectedMaterial` thành controlled prop
- `src/components/product/ProductImageGallery.tsx` — nhận prop `selectedMaterialId`, jump khi đổi

### Frontend — admin
- `src/pages/admin/AdminProductForm.tsx` — thêm dropdown chất liệu cho mỗi ảnh

---

## 6. Quy Trình Triển Khai (Build Sequence)

1. **Sau khi user duyệt doc này** → bắt đầu implement.
2. Schema + migration (Prisma).
3. Validation + service backend.
4. Cập nhật seed.
5. Cập nhật types frontend.
6. Tạo component `MaterialSwatchRow`.
7. Wire vào 3 listing component.
8. Wire vào trang chi tiết.
9. Cập nhật admin form.
10. Verification end-to-end (run migrate, seed, lint, build, kiểm tra UI thủ công).

---

## 7. Yêu Cầu Phê Duyệt

> **Quan trọng:** Theo quy tắc trong `CLAUDE.md` (mục "New Module Workflow"), Claude phải dừng lại **TẠI ĐÂY** và **chờ sự đồng ý rõ ràng từ user** trước khi viết bất kỳ dòng code nào.
>
> Nếu user có thắc mắc / muốn thay đổi cách tiếp cận, doc này sẽ được cập nhật trước. Nếu user OK, Claude sẽ tiến hành theo đúng "Quy Trình Triển Khai" ở mục 6.
