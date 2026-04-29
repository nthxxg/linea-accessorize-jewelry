# Phân tích lỗi: Giá khuyến mãi không hiển thị trên Product Detail / Cart / Checkout

**Ngày phân tích:** 2026-04-27  
**Người báo cáo:** ThongNg (manual UI test)  
**Phạm vi ảnh hưởng:** Module Product (display + add-to-cart), Module Order (snapshot giá khi đặt hàng), Module Cart (subtotal hiển thị)

---

## 1. Triệu chứng

| Trang | Hiển thị | Đúng / Sai |
|---|---|---|
| Trang danh mục `/danh-muc/vong-tay` | `₫4,899,000` + `₫5,390,000` gạch ngang + badge `-9%` | ✅ Đúng |
| Admin `/quan-tri/san-pham` | `₫4,899,000` + `₫5,390,000` gạch ngang | ✅ Đúng |
| Trang chi tiết `/san-pham/vong-tay-saige-...` | Chỉ `₫5,390,000` | ❌ Sai |
| Cart drawer (Giỏ Hàng) | Chỉ `₫5,390,000` | ❌ Sai |
| Checkout `/thanh-toan` | Chỉ `₫5,390,000`, Tạm tính `₫5,390,000` | ❌ Sai |
| Khi đặt hàng, `OrderItem.unitPrice` lưu trong DB | `5,390,000.00` | ❌ Sai (đáng lẽ là `4,899,000.00`) |

**Sản phẩm test:** "Vòng tay Saige – 14K Solid Gold & Lab-Grown Diamonds"  
- `product.price = 5,390,000`  
- `product.discountPrice = 4,899,000`  
- Có nhiều variants (kết hợp Material × Size: Vàng/Vàng trắng × {36, 38, 40, 42, 44, 46})

---

## 2. Trạng thái hiện tại — Vì sao có "discount cấp variant" trong codebase?

> Đây là phần quan trọng để hiểu vì sao lỗi xảy ra. Bạn (chủ project) chỉ muốn discount ở cấp product, nhưng codebase hiện tại có một mâu thuẫn nội tại.

### 2.1. Database schema có cột `discountPrice` ở **CẢ HAI** model

File: `backend/prisma/schema.prisma`

```prisma
model Product {                                  // Tầng 1: cấp sản phẩm
  ...
  price          Decimal     @db.Decimal(12, 2)
  discountPrice  Decimal?    @db.Decimal(12, 2)  // ← cột TỒN TẠI
  ...
}

model ProductVariant {                           // Tầng 2: cấp biến thể
  ...
  price          Decimal     @db.Decimal(12, 2)
  discountPrice  Decimal?    @db.Decimal(12, 2)  // ← cột CŨNG TỒN TẠI
  ...
}
```

**Lý do tại sao schema có 2 tầng:** Người thiết kế ban đầu (có thể) tính tới khả năng tương lai sẽ cho phép giảm giá riêng từng variant (ví dụ: chỉ giảm size 36 màu Vàng, các size khác giữ giá gốc). **Tuy nhiên tính năng đó chưa bao giờ được triển khai.**

### 2.2. Admin UI hiện tại CHỈ cho nhập discount ở **cấp Product**

| File | Dòng | Chức năng |
|---|---|---|
| `src/pages/admin/AdminProductForm.tsx` | 197 | Đọc `product.discountPrice` vào state `salePrice` |
| `src/pages/admin/AdminProductForm.tsx` | 425, 477 | Ghi `salePrice` thành `discountPrice` khi tạo/cập nhật product |
| `src/components/admin/VariantManager.tsx` | (toàn file) | **Không có** input nào cho `variant.discountPrice` |

**Kết quả thực tế:** Mọi `variant.discountPrice` trong DB đều `null`. **Đúng như bạn hiểu — business hiện tại là "discount ở cấp product".**

### 2.3. Lỗi nằm ở code đọc giá (read code)

Code đọc giá được viết với **giả định sai**: "Khi sản phẩm có variants, biến thể chịu trách nhiệm hoàn toàn về giá; product-level chỉ là fallback khi không có variant." Giả định này khớp với schema 2 tầng nhưng **mâu thuẫn với UI một tầng**.

#### Vị trí lỗi 1 — Frontend display

`src/components/product/ProductInfo.tsx:141-146`

```ts
const originalPrice = hasVariants && selectedVariant
  ? selectedVariant.price
  : product.price;
const variantDiscountPrice = hasVariants && selectedVariant
  ? selectedVariant.discountPrice    // ← luôn null
  : product.discountPrice;
```

**Diễn giải:** Khi user vào trang chi tiết, một variant được auto-select (Material đầu + Size đầu). Vì `hasVariants && selectedVariant` đều `true`, code đọc `selectedVariant.discountPrice` (= `null`) và **không hề fallback** xuống `product.discountPrice`. Kết quả: `<PriceDisplay>` không nhận được giá khuyến mãi → chỉ render giá đơn.

#### Vị trí lỗi 2 — Frontend add-to-cart

`src/components/product/ProductInfo.tsx:177-178`

```ts
return {
  ...
  price: hasVariants && selectedVariant ? selectedVariant.price : product.price,
  discountPrice: hasVariants && selectedVariant ? selectedVariant.discountPrice : product.discountPrice,
  // ← lưu null vào cart store
  ...
};
```

**Diễn giải:** Cùng kiểu logic với vị trí 1. Cart store (`linea-cart` trong localStorage) lưu `discountPrice = null`. Cart drawer và Checkout đọc từ cart → không có giá khuyến mãi để hiển thị.

#### Vị trí lỗi 3 — Backend snapshot khi tạo đơn

`backend/src/services/orderService.ts:76-79`

```ts
const unitPrice = variant
  ? (variant.discountPrice ?? variant.price)   // ← null ?? 5,390,000 = 5,390,000
  : (product.discountPrice ?? product.price);
const totalPrice = unitPrice.mul(quantity);
```

**Diễn giải — đây là lỗi nghiêm trọng nhất:** Khi backend nhận POST `/api/orders`, nó truy vấn variant từ DB, thấy `variant.discountPrice = null`, nên fallback xuống `variant.price = 5,390,000`. **`OrderItem.unitPrice` trong DB lưu `5,390,000` — khách hàng bị tính giá gốc dù listing quảng cáo `4,899,000`.** Đây là vấn đề business chứ không chỉ UI.

### 2.4. Vì sao trang danh mục lại đúng?

`src/components/category/ProductGrid.tsx`, `ProductCarousel.tsx`, `RelatedProductsGrid.tsx`, admin list — tất cả các trang này **không bao giờ "select variant"**. Chúng chỉ render dữ liệu Product cấp sản phẩm (`product.price`, `product.discountPrice`) qua `<PriceDisplay>` và `<DiscountBadge>`. Vì vậy UI hiển thị đúng. Lỗi chỉ xuất hiện ở các trang/flow có "selected variant".

---

## 3. Yêu cầu nghiệp vụ (sau fix)

**Quy tắc duy nhất, dễ hiểu:**

> *"Discount chỉ ở cấp product. Mọi variant của product đều được hưởng cùng một mức giá khuyến mãi đó, miễn là discount nhỏ hơn giá variant."*

### 3.1. Logic resolve giá

Cho input: `productPrice`, `productDiscountPrice`, `variantPrice` (optional)

1. `basePrice = variantPrice ?? productPrice` — giá gốc hiển thị (variant override product nếu có)
2. `candidate = productDiscountPrice` — **luôn lấy từ cấp product, BỎ QUA `variant.discountPrice`**
3. Nếu `candidate != null && candidate > 0 && candidate < basePrice` → áp dụng discount
4. Ngược lại → không có discount

### 3.2. Ví dụ cụ thể

| Variant | variant.price | product.discountPrice | Kết quả |
|---|---|---|---|
| Saige size 36 Vàng | 5,390,000 | 4,899,000 | ✅ Discount 4,899,000 (vì 4,899,000 < 5,390,000) |
| Saige size 46 (giả sử lớn hơn) | 6,000,000 | 4,899,000 | ✅ Discount 4,899,000 (vì 4,899,000 < 6,000,000) |
| Saige size đặc biệt (giả sử nhỏ hơn) | 4,000,000 | 4,899,000 | ❌ Không apply (vì 4,899,000 > 4,000,000, sẽ là phản tác dụng) |
| Saige bất kỳ variant | 5,390,000 | null | ❌ Không apply (không có discount) |

### 3.3. Validate đầu vào (Zod backend)

Khi admin nhập product:
- Nếu cả `price` và `discountPrice` đều có giá trị: bắt buộc `discountPrice < price`
- Lỗi tiếng Việt: `"Giá khuyến mãi phải nhỏ hơn giá gốc"`

---

## 4. Module liên quan & rủi ro chéo

| Module | Ảnh hưởng | Có cần sửa? |
|---|---|---|
| **Product (display)** — `ProductInfo.tsx` | Trực tiếp hiển thị giá trên trang chi tiết | ✅ Sửa logic dòng 141-146 |
| **Cart (frontend)** — `cartStore.ts`, `Cart.tsx` | Lưu `discountPrice` từ ProductInfo, hiển thị qua `<PriceDisplay>` | Không sửa code; tự đúng khi `buildCartItem` đúng |
| **Cart (backend)** — `cartService.ts` | Chỉ trả raw fields (`price`, `discountPrice`) cho frontend, không tính total | ❌ Không cần sửa |
| **Checkout** — `Checkout.tsx` | Đọc cart store, hiển thị qua `<PriceDisplay>` | Không sửa code |
| **Order (backend)** — `orderService.ts:76-79` | Snapshot `unitPrice` vào `OrderItem` | ✅ Sửa logic resolve giá |
| **Voucher** — `voucherService.ts` | Tính discount voucher dựa trên `OrderItem.unitPrice` (đã subtotal). Sau fix, `unitPrice` đúng → voucher tự động áp dụng đúng | ❌ Không cần sửa |
| **Email xác nhận đơn** — `emailService.ts` + templates | Đọc từ `OrderItem.unitPrice` | ❌ Không cần sửa template |
| **Báo cáo doanh thu** (`reportService.ts`) | `SUM(unitPrice × qty)` | ❌ Không cần sửa code, nhưng các đơn cũ đã tạo trước fix sẽ phản ánh số tiền khách bị tính sai |
| **Inventory** | Chỉ liên quan stockQuantity | ❌ Không ảnh hưởng |
| **Validation** — `productValidation.ts` | Hiện không chặn `discountPrice >= price` | ✅ Thêm Zod refinement |

---

## 5. Edge cases đã rà

| Tình huống | Hành vi mong đợi | Cách xử lý |
|---|---|---|
| Sản phẩm không có variants (`hasVariants = false`) | Dùng `product.price` / `product.discountPrice` như cũ | Helper xử lý: `variantPrice = null` → `basePrice = productPrice` |
| Variant có price lớn hơn product.price | Vẫn được hưởng product.discountPrice (nếu < variant.price) | `isValid = candidate < basePrice` |
| Variant có price nhỏ hơn product.discountPrice | Không apply (sẽ phản tác dụng) | `isValid = false` |
| Admin nhập discountPrice ≥ price | Form reject | Zod refinement |
| product.discountPrice = null | Không có discount UI | Helper trả `discountPrice: null` |
| Cart cũ trong localStorage (có thể có `discountPrice = null` lưu trước fix) | Hiển thị giá gốc, không có gạch ngang | Acceptable — fix chỉ áp dụng cho cart payload mới. User có thể xoá cart cũ nếu muốn (hoặc đặt hàng — backend sẽ tính lại đúng) |
| Đơn hàng cũ tạo trước fix | `unitPrice` giữ nguyên giá đã lưu, không retroactive | Báo cáo doanh thu các đơn cũ phản ánh giá khách bị tính sai. Không backfill |

---

## 6. Files thay đổi

**Frontend:**
- `src/lib/price.ts` — thêm export `resolveProductPricing()`
- `src/components/product/ProductInfo.tsx` — dùng helper

**Backend:**
- `backend/src/utils/pricing.ts` — file mới
- `backend/src/services/orderService.ts:76-79` — dùng helper
- `backend/src/validations/productValidation.ts` — thêm Zod refinement

**Không sửa:**
- `backend/src/services/cartService.ts` — chỉ trả raw fields
- `src/stores/cartStore.ts` — đã đúng
- `src/components/product/PriceDisplay.tsx`, `DiscountBadge.tsx`, `src/lib/price.ts (getPriceInfo)` — đã đúng
- `src/pages/Cart.tsx`, `src/pages/Checkout.tsx` — đã dùng `<PriceDisplay>` đúng

---

## 7. Verification plan

### Smoke test thủ công

1. `npm run dev` → mở `localhost:8080/danh-muc/vong-tay` → ✅ thấy `-9%`, gạch ngang `₫5,390,000`, hiển thị `₫4,899,000`
2. Click "Vòng tay Saige" → trang chi tiết phải hiển thị: `₫4,899,000` (brand color) + `₫5,390,000` (gạch ngang) + dòng "Tiết kiệm ₫491,000 (9%)"
3. Đổi material `Vàng → Vàng trắng` (variant khác): giá khuyến mãi vẫn hiển thị
4. "Thêm vào giỏ hàng" → cart drawer: line item `₫4,899,000` + `₫5,390,000` gạch ngang. Tạm tính = `₫4,899,000` × qty
5. "Tiến hành thanh toán" → Checkout summary: line item có discount, Tạm tính = `₫4,899,000` × qty
6. Đặt hàng (COD) → kiểm tra DB:
   ```sql
   SELECT "unitPrice" FROM "order_items" WHERE "orderId" = '<order_vừa_tạo>';
   ```
   Phải bằng `4899000.00`
7. Admin form: thử nhập `discountPrice = 6,000,000` (lớn hơn `price = 5,390,000`) → form phải hiện lỗi: "Giá khuyến mãi phải nhỏ hơn giá gốc"

### Regression check

- Sản phẩm không có discount: trang chi tiết chỉ 1 giá ✅
- Sản phẩm không có variants: discount vẫn đúng ✅
- Đơn hàng cũ: `unitPrice` không bị thay đổi ✅

### Code-level

- `npm run lint` không warning mới
- `npm run build` (frontend) thành công
- `cd backend && npm run build` thành công

---

## 8. Lưu ý tương lai

Nếu sau này muốn cho phép giảm giá riêng từng variant:
1. Thêm input `discountPrice` cho mỗi variant trong `VariantManager.tsx`
2. Đổi `resolveProductPricing()` để cho phép `variant.discountPrice` override khi có giá trị, fallback về `product.discountPrice`
3. Schema DB đã sẵn sàng — không cần migration

Tuy nhiên trong scope hiện tại, **chỉ fix lỗi hiển thị + lỗi snapshot giá đơn hàng**, không mở rộng scope.
