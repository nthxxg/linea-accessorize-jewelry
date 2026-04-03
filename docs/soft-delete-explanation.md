# Giải thích Soft Delete (Xóa mềm) trong dự án Linea Jewelry

## Mục lục
1. [Soft Delete là gì?](#1-soft-delete-là-gì)
2. [Tại sao cần Soft Delete?](#2-tại-sao-cần-soft-delete)
3. [Mục đích của Soft Delete trong dự án này](#3-mục-đích-của-soft-delete-trong-dự-án-này)
4. [Các model liên quan đến Product sử dụng Soft Delete hay Hard Delete?](#4-các-model-liên-quan-đến-product-sử-dụng-soft-delete-hay-hard-delete)
5. [Bug hiện tại: Soft Delete chặn slug tái sử dụng](#5-bug-hiện-tại-soft-delete-chặn-slug-tái-sử-dụng)

---

## 1. Soft Delete là gì?

### Định nghĩa

Có 2 cách xóa dữ liệu trong database:

| | Hard Delete (Xóa cứng) | Soft Delete (Xóa mềm) |
|---|---|---|
| **Hành động** | Xóa hoàn toàn bản ghi khỏi database | Chỉ **đánh dấu** bản ghi là "đã xóa", dữ liệu vẫn còn trong database |
| **SQL** | `DELETE FROM products WHERE id = '123'` | `UPDATE products SET status = 'DELETED' WHERE id = '123'` |
| **Khôi phục được không?** | Không (trừ khi có backup) | Có — chỉ cần đổi status lại |
| **Dữ liệu trong DB** | Biến mất hoàn toàn | Vẫn còn nguyên, chỉ bị ẩn khỏi giao diện |

### Ví dụ trực quan

Hãy tưởng tượng bạn có một trang giấy ghi danh sách sản phẩm:

- **Hard Delete** = dùng tẩy xóa sạch dòng đó khỏi trang giấy → không còn dấu vết
- **Soft Delete** = dùng bút gạch ngang dòng đó → vẫn đọc được nội dung, nhưng ai nhìn vào cũng biết "dòng này đã bị xóa"

### Trong code của dự án

**Soft Delete** — chỉ đổi `status` thành `DELETED`:
```typescript
// backend/src/services/productService.ts — dòng 269-277
export const deleteProduct = async (id: string) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw ApiError.notFound('Product not found');

  // Soft delete — bản ghi VẪN CÒN trong database
  return prisma.product.update({
    where: { id },
    data: { status: 'DELETED' },
  });
};
```

**Hard Delete** — xóa hoàn toàn bản ghi:
```typescript
// backend/src/services/categoryService.ts — dòng 60
return prisma.category.delete({ where: { id } });
// → Bản ghi biến mất khỏi database
```

---

## 2. Tại sao cần Soft Delete?

### 2.1. Bảo toàn lịch sử đơn hàng (Lý do quan trọng nhất)

Đây là lý do **số 1** mà mọi hệ thống e-commerce đều dùng soft delete cho sản phẩm.

**Bài toán:** Khách hàng A đã mua "Dây chuyền vàng 24K" vào tháng 1. Đến tháng 3, admin quyết định xóa sản phẩm này khỏi cửa hàng.

- **Nếu Hard Delete:** Bản ghi Product bị xóa → bảng `OrderItem` có `productId` trỏ đến sản phẩm đã xóa → Khi khách hàng A mở lịch sử đơn hàng, hệ thống không tìm được thông tin sản phẩm → **lỗi hoặc hiển thị trống**
- **Nếu Soft Delete:** Bản ghi Product vẫn còn (status = DELETED) → đơn hàng cũ vẫn truy xuất được đầy đủ tên, giá, hình ảnh → **lịch sử đơn hàng nguyên vẹn**

> **So sánh thực tế:** Shopee, Tiki, Shopify đều dùng soft delete cho sản phẩm. Khi shop xóa sản phẩm, bạn vẫn thấy được tên + hình sản phẩm trong lịch sử mua hàng.

### 2.2. Phục hồi khi xóa nhầm

Admin hoặc staff xóa nhầm sản phẩm có 50 đánh giá, 200 đơn hàng liên quan. Với soft delete, chỉ cần đổi status từ `DELETED` về `DRAFT` là khôi phục toàn bộ. Với hard delete, dữ liệu mất vĩnh viễn.

### 2.3. Báo cáo và thống kê

Hệ thống báo cáo cần dữ liệu lịch sử để phân tích:
- "Tháng trước có bao nhiêu sản phẩm trong kho?" — cần đếm cả sản phẩm đã xóa
- "Doanh thu từ sản phẩm X qua các tháng" — nếu sản phẩm bị hard delete, không tính được
- "Tỷ lệ hoàn trả theo sản phẩm" — cần liên kết đơn hàng với sản phẩm

### 2.4. Ràng buộc Foreign Key (Khóa ngoại)

Trong database, nhiều bảng liên kết với Product qua `productId`:

```
Product ← OrderItem      (đơn hàng đã mua sản phẩm này)
Product ← Review          (đánh giá về sản phẩm này)
Product ← InventoryTransaction (lịch sử nhập/xuất kho)
Product ← GoodsReceiptNoteItem (phiếu nhập hàng)
```

Nếu hard delete Product, có 2 lựa chọn xấu:
1. **CASCADE** — xóa luôn tất cả đơn hàng, đánh giá, lịch sử kho → mất dữ liệu nghiêm trọng
2. **RESTRICT** — database từ chối xóa vì còn bản ghi liên kết → admin không xóa được sản phẩm nào đã có đơn hàng

Soft delete giải quyết cả hai: không xóa gì cả, chỉ đánh dấu.

---

## 3. Mục đích của Soft Delete trong dự án này

Trong dự án Linea Jewelry, soft delete được dùng cho **2 model**:

### 3.1. Product — `status: 'DELETED'`

```prisma
// backend/prisma/schema.prisma — dòng 66-72
enum ProductStatus {
  DRAFT              // Staff đang soạn
  PENDING_APPROVAL   // Chờ admin duyệt
  ACTIVE             // Đang bán trên website
  INACTIVE           // Tạm ẩn
  DELETED            // Xóa mềm ← đây
}
```

**Cách hoạt động:**
- Khi admin bấm "Xóa sản phẩm" → `status` đổi thành `DELETED`
- Trang admin chỉ hiển thị sản phẩm có status `DRAFT | PENDING_APPROVAL | ACTIVE | INACTIVE` → sản phẩm DELETED bị ẩn
- Trang khách hàng chỉ hiển thị `ACTIVE` → càng không thấy
- Nhưng bản ghi **vẫn còn trong database** → đơn hàng cũ vẫn tham chiếu được

### 3.2. User — `isActive: false`

```typescript
// backend/src/services/userService.ts — dòng 104-108
await prisma.refreshToken.deleteMany({ where: { userId: id } });
return prisma.user.update({
  where: { id },
  data: { isActive: false },  // Vô hiệu hóa tài khoản, không xóa
});
```

**Lý do:** User có liên kết với Order, Review, AuditLog. Xóa User sẽ mất toàn bộ lịch sử.

---

## 4. Các model liên quan đến Product sử dụng Soft Delete hay Hard Delete?

Dưới đây là **tất cả model liên quan trực tiếp đến Product** và cách xóa của từng model:

| Model | Cách xóa | Lệnh trong code | Giải thích |
|-------|----------|------------------|------------|
| **Product** | **Soft Delete** | `status: 'DELETED'` | Bảo toàn lịch sử đơn hàng, đánh giá, kho |
| **ProductImage** | Hard Delete | `prisma.productImage.deleteMany()` | Hình ảnh không có ý nghĩa lịch sử riêng. OrderItem đã lưu snapshot `productImage` |
| **ProductVariant** | Hard Delete | `prisma.productVariant.delete()` | Variant bị xóa khi admin tái tạo bộ variant. OrderItem đã lưu snapshot `variantAttributes` |
| **ProductVariantAttribute** | Hard Delete | `prisma.productVariantAttribute.deleteMany()` | Thuộc tính variant (Size, Material) — đi kèm variant |
| **Material** | Hard Delete | `prisma.material.delete()` | Chất liệu thuộc về product, không liên kết với đơn hàng |
| **Size** | Hard Delete | `prisma.size.delete()` | Kích cỡ thuộc về product, không liên kết với đơn hàng |
| **CartItem** | Hard Delete | `prisma.cartItem.delete()` | Giỏ hàng là dữ liệu tạm thời, không cần lưu lịch sử |
| **Review** | Hard Delete | `prisma.review.delete()` | Đánh giá bị xóa bởi user hoặc admin (vi phạm nội quy) |
| **WishlistItem** | Hard Delete | `prisma.wishlistItem.delete()` | Danh sách yêu thích là dữ liệu cá nhân tạm thời |
| **InventoryTransaction** | Không xóa | _(không có hàm delete)_ | Lịch sử kho chỉ được tạo, không bao giờ bị xóa |
| **OrderItem** | Không xóa | _(không có hàm delete)_ | Mục đơn hàng không bao giờ bị xóa |

### Tại sao ProductImage và ProductVariant dùng Hard Delete mà không sợ mất dữ liệu?

Vì bảng **OrderItem** đã lưu **snapshot** (bản sao) tại thời điểm đặt hàng:

```prisma
// backend/prisma/schema.prisma — dòng 488-506
model OrderItem {
  productName       String    // ← Snapshot tên sản phẩm
  productImage      String?   // ← Snapshot hình ảnh
  variantAttributes String?   // ← Snapshot: {"Size":"7","Material":"Rose Gold"}
  unitPrice         Decimal   // ← Snapshot giá tại thời điểm mua
}
```

Nhờ snapshot này, dù Product, ProductImage, hay ProductVariant bị xóa (hard delete) hay thay đổi giá, đơn hàng cũ vẫn hiển thị đúng thông tin gốc.

> **Ví dụ thực tế:** Bạn mua "Dây chuyền vàng" giá 2.850.000đ. Sau đó shop tăng giá lên 3.200.000đ. Khi bạn xem lại đơn hàng, vẫn thấy giá 2.850.000đ — vì OrderItem lưu snapshot, không phải tham chiếu trực tiếp.

---

## 5. Bug hiện tại: Soft Delete chặn slug tái sử dụng

### Vấn đề

Khi soft delete một Product, bản ghi vẫn còn trong database → cột `slug` (có ràng buộc `@unique`) **vẫn bị chiếm**:

```
┌───────────────────┬───────────────────────┬───────────┐
│ name              │ slug                  │ status    │
├───────────────────┼───────────────────────┼───────────┤
│ Dây chuyền vàng   │ day-chuyen-vang       │ DELETED   │  ← Slug vẫn bị chiếm!
│ Dây chuyền vàng   │ dy-chuyn-vng          │ DRAFT     │  ← Không thể đổi sang day-chuyen-vang
└───────────────────┴───────────────────────┴───────────┘
```

Đây chính là lý do bạn gặp lỗi **"Product slug already exists"** khi sửa slug.

### Cách các hệ thống thực tế xử lý

- **Shopify:** Khi xóa sản phẩm, slug được giải phóng ngay để tái sử dụng
- **WordPress:** Khi bài viết vào Trash, slug được thêm suffix `__trashed` → giải phóng slug gốc
- **Laravel (framework PHP):** Khi soft delete, thêm timestamp vào slug: `day-chuyen-vang_deleted_1712150400`

### Giải pháp đề xuất

Khi soft delete Product, đổi slug để giải phóng slug gốc:

```typescript
// Thay vì:
data: { status: 'DELETED' }

// Đổi thành:
data: {
  status: 'DELETED',
  slug: `${product.slug}_deleted_${Date.now()}`,   // day-chuyen-vang_deleted_1712150400
  sku: product.sku ? `${product.sku}_deleted_${Date.now()}` : null,  // SKU cũng có @unique
}
```

---

## Tóm tắt

| Câu hỏi | Trả lời ngắn |
|----------|-------------|
| Soft Delete là gì? | Đánh dấu bản ghi là "đã xóa" thay vì xóa thật khỏi DB |
| Tại sao cần? | Bảo toàn lịch sử đơn hàng, cho phép phục hồi, tránh lỗi foreign key |
| Dùng ở đâu trong dự án? | Product (`status: DELETED`) và User (`isActive: false`) |
| Tất cả dữ liệu liên quan Product đều soft delete? | **Không** — chỉ Product dùng soft delete. Các model con (Image, Variant, Material, Size, CartItem, Review, Wishlist) đều dùng **hard delete** vì OrderItem đã lưu snapshot |
