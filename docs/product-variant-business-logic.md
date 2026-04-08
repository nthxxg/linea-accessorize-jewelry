# Business Logic: Biến thể sản phẩm (Product Variants) — Chất liệu & Kích cỡ

## 1. Tổng quan quy trình

### Luồng tạo biến thể sản phẩm (Admin/Staff)

1. Admin/Staff vào trang **Chỉnh sửa sản phẩm** → Tab **"Biến Thể & Giá"**
2. Bật toggle **"Sản phẩm này có biến thể"**
3. Hệ thống hiển thị 2 phần:
   - **Chất liệu** — chọn từ 4 loại có sẵn (Vàng, Vàng trắng, Vàng hồng, Bạc)
   - **Kích cỡ** — chọn từ gợi ý (Nhẫn/Vòng tay/Dây chuyền) hoặc thêm thủ công
4. Admin/Staff chọn chất liệu (bắt buộc) và kích cỡ (tùy chọn)
5. Nhấn **"Tạo tổ hợp"** → hệ thống sinh ra các biến thể (Material × Size)
6. Mỗi biến thể có SKU riêng, giá riêng, tồn kho riêng

### Ví dụ cụ thể

> **Sản phẩm: Nhẫn Classic**
> 1. Admin chọn chất liệu: Vàng, Bạc
> 2. Admin chọn nhóm kích cỡ gợi ý: "Nhẫn" → hệ thống điền sẵn size 6-20
> 3. Admin chọn size 7, 8, 9
> 4. Nhấn "Tạo tổ hợp (6)" → sinh ra 6 biến thể:
>    - Vàng · Size 7, Vàng · Size 8, Vàng · Size 9
>    - Bạc · Size 7, Bạc · Size 8, Bạc · Size 9

> **Sản phẩm: Bông tai Pantheon**
> 1. Admin chọn chất liệu: Vàng, Vàng hồng, Bạc
> 2. Bông tai không cần kích cỡ → Admin bỏ qua phần kích cỡ
> 3. Nhấn "Tạo tổ hợp (3)" → sinh ra 3 biến thể:
>    - Vàng, Vàng hồng, Bạc

---

## 2. Quy tắc kinh doanh (Business Rules)

### Quy tắc chính

| # | Quy tắc | Giải thích |
|---|---------|-----------|
| 1 | **Danh mục KHÔNG ràng buộc chất liệu/kích cỡ** | Danh mục chỉ dùng để phân loại, không quyết định sản phẩm có chất liệu/kích cỡ hay không |
| 2 | **Chất liệu/kích cỡ là quyết định theo từng sản phẩm** | Admin/Staff tự quyết định mỗi sản phẩm cần biến thể gì |
| 3 | **Sản phẩm có biến thể phải có ít nhất 1 chất liệu** | Trang sức luôn cần xác định chất liệu |
| 4 | **Kích cỡ là tùy chọn** | Có sản phẩm cần size (nhẫn, vòng tay), có sản phẩm không cần (bông tai, charm) |
| 5 | **Kích cỡ yêu cầu chất liệu** | Không thể có size mà không có chất liệu — vì mỗi biến thể cần xác định "chất liệu gì + size mấy" |

### Tổ hợp biến thể hợp lệ

| Chất liệu | Kích cỡ | Hợp lệ? | Ví dụ |
|-----------|---------|---------|-------|
| ✅ Có | ✅ Có | ✅ | Nhẫn Vàng size 7 |
| ✅ Có | ❌ Không | ✅ | Bông tai Bạc |
| ❌ Không | ✅ Có | ❌ | Không hợp lệ — size mấy nhưng làm bằng gì? |
| ❌ Không | ❌ Không | ✅ | Sản phẩm đơn, không có biến thể |

### Tại sao kích cỡ phải tùy thuộc vào sản phẩm, không phải danh mục?

| Sản phẩm | Danh mục | Cần kích cỡ? | Lý do |
|----------|---------|-------------|-------|
| Bông tai Pantheon | Bông tai | ❌ | One-size-fits-all |
| Nhẫn Classic | Nhẫn | ✅ | Cần chọn size ngón tay |
| Dây chuyền Choker | Dây chuyền | ❌ | Choker cố định chiều dài |
| Dây chuyền Adjustable | Dây chuyền | ✅ | Có nhiều chiều dài (40cm, 45cm, 50cm) |
| Charm đơn | Phụ kiện | ❌ | Mặt dây bán riêng |

→ **Cùng 1 danh mục "Dây chuyền"**, có sản phẩm cần size, có sản phẩm không. Nên quyết định ở cấp danh mục là sai.

---

## 3. Thiết kế kỹ thuật

### Database (Prisma Schema)

- `Material` có FK `productId` → thuộc về sản phẩm, KHÔNG thuộc danh mục ✅
- `Size` có FK `productId` → thuộc về sản phẩm, KHÔNG thuộc danh mục ✅
- `Category` không có trường nào liên quan đến chất liệu/kích cỡ ✅

### Frontend

- **Chất liệu** — 4 loại cố định trong `src/constants/materials.ts`, Admin/Staff chọn loại nào áp dụng cho sản phẩm
- **Kích cỡ** — gợi ý theo nhóm (Nhẫn/Vòng tay/Dây chuyền) trong `src/constants/sizes.ts`, Admin/Staff có thể CRUD thêm size tùy ý
- **VariantManager** (`src/components/admin/VariantManager.tsx`) — luôn hiển thị cả Chất liệu và Kích cỡ, không phụ thuộc vào danh mục

### Backend

- `createProduct` trong `backend/src/services/productService.ts` — validate: nếu có `sizes` thì phải có `materials`
- Không có validation nào ở backend ràng buộc chất liệu/kích cỡ theo danh mục

---

## 4. So sánh với hệ thống thực tế

| Hệ thống | Cách xử lý |
|----------|-----------|
| **Shopify** | Variant attributes hoàn toàn do merchant tự định nghĩa — không ràng buộc theo collection/category |
| **Shopee** | Thuộc tính biến thể tự do — người bán chọn "Màu" + "Size" hoặc chỉ "Màu" |
| **Tiki** | Tương tự Shopee — thuộc tính biến thể do người bán quyết định |
| **Linea (sau fix)** | Chất liệu cố định 4 loại + kích cỡ tùy chọn — đơn giản hơn Shopify nhưng đủ cho cửa hàng trang sức |

### Ưu điểm thiết kế mới
- ✅ Admin/Staff có thể tạo danh mục mới mà không cần sửa code
- ✅ Sản phẩm trong cùng danh mục có thể có cấu hình biến thể khác nhau
- ✅ Quy tắc "chất liệu bắt buộc, kích cỡ tùy chọn" phản ánh đúng thực tế trang sức

### Nhược điểm / Trade-offs
- ⚠ Chất liệu giới hạn 4 loại cố định — nếu cần thêm loại mới (ví dụ: Platinum) phải sửa code
- ⚠ Không có template biến thể theo danh mục — mỗi sản phẩm phải cấu hình riêng (nhưng có gợi ý kích cỡ để giảm thao tác)

---

## 5. Các file liên quan

| File | Vai trò |
|------|--------|
| `src/constants/sizes.ts` | Gợi ý kích cỡ theo nhóm (Nhẫn/Vòng tay/Dây chuyền) |
| `src/constants/materials.ts` | 4 loại chất liệu cố định |
| `src/components/admin/VariantManager.tsx` | UI quản lý biến thể |
| `src/components/admin/ProductApprovalWorkflow.tsx` | UI duyệt sản phẩm |
| `src/pages/admin/AdminProductForm.tsx` | Form tạo/sửa sản phẩm |
| `backend/src/services/productService.ts` | Backend tạo sản phẩm + validation |
| `backend/prisma/schema.prisma` | Schema database (Material, Size, Product) |
