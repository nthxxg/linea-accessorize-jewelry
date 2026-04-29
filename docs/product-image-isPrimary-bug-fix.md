# Bản vá: Bug ảnh chính & xoá ảnh trong AdminProductForm

> **Tham chiếu:** Image 6 (trang `/quan-tri/san-pham/them-moi`) và Image 7 (trang `/quan-tri/san-pham/<id>/chinh-sua`) trong báo cáo kiểm thử thủ công ngày 2026-04-26.
>
> **Phạm vi:** Hai bug độc lập, cả hai đều nằm trong luồng Admin chỉnh sửa ảnh sản phẩm. Sửa cùng lúc vì chúng chia sẻ chung file payload/controller/service.

---

## 1. Hành vi mong muốn

| Hành động | Kết quả mong muốn |
|---|---|
| Tạo sản phẩm mới có 1 ảnh chính + N ảnh bộ sưu tập | DB lưu N+1 dòng `product_images`, đúng 1 dòng có `isPrimary = true` (ảnh chính) |
| Mở chỉnh sửa, click vào ô ảnh chính, chọn file khác, lưu | Ảnh chính cũ biến mất, ảnh chính mới đứng ở ô "Hình ảnh chính"; gallery không bị ảnh hưởng |
| Mở chỉnh sửa, gán chất liệu cho ảnh chính (qua dropdown), lưu | `materialId` được lưu, `isPrimary` không thay đổi, ảnh chính giữ nguyên vị trí |
| Mở chỉnh sửa, bấm X trên ảnh bộ sưu tập, lưu | Ảnh đó bị xoá khỏi DB và Cloudinary |
| Mở chỉnh sửa, bấm X trên ảnh **cuối cùng** (ảnh duy nhất còn lại), lưu | Sản phẩm còn 0 ảnh trong DB |
| Mở chỉnh sửa nhưng không động tới ảnh, đổi tên/giá rồi lưu | Ảnh giữ nguyên, scalar fields cập nhật |

## 2. Hành vi thực tế (trước fix)

### 2.1. Bug 1 — "Ảnh chính nhảy xuống bộ sưu tập"

**Kịch bản tái hiện** (đã xác nhận với user qua AskUserQuestion):

1. Tạo sản phẩm có ảnh chính + 2 ảnh gallery → Lưu → DB lưu đúng (đợt CREATE đặt `isPrimary: true` cho file đầu tiên upload).
2. Vào trang chỉnh sửa → ảnh chính hiển thị đúng vị trí.
3. **Click vào ô ảnh chính, chọn lại file** (cùng file hoặc file khác).
4. (Tuỳ chọn) Gán chất liệu, hoặc cứ thế lưu.
5. Lưu → toast "Cập nhật thành công" → quay lại danh sách.
6. Mở lại chỉnh sửa → ô "Hình ảnh chính" trống, **3 ảnh đều xuất hiện trong "Hình ảnh bộ sưu tập"**.

**Truy nguyên qua mã nguồn:**

| # | File | Dòng | Hành vi |
|---|---|---|---|
| 1 | `AdminProductForm.tsx` | 444-454 | Khi `mainFile` được set, file đẩy vào `newFiles`; `mainPreview` (blob URL) **không** đẩy vào `existingImages` |
| 2 | `adminService.ts` | 386-394 | Gửi multipart: `existingImages` (gallery cũ) + files `images` (file mới) |
| 3 | `productController.ts` | 146-159 | Backend gộp `kept = existingImages` với uploaded files, **hard-code `isPrimary: false` cho mọi file mới** |
| 4 | `productService.ts` | 230 | Delete-and-replace: `deleteMany` xoá hết ảnh cũ → ảnh chính cũ biến mất |
| 5 | `productService.ts` | 232 | `createMany` insert ảnh mới với `isPrimary: false` (do controller hard-code) |
| 6 | DB sau lưu | — | Không còn dòng nào `isPrimary = true` |
| 7 | `AdminProductForm.tsx` | 222 | Khi load lại: `find(img => img.isPrimary)` → `undefined` → `mainPreview = null` |
| 8 | `AdminProductForm.tsx` | 228 | `filter(!img.isPrimary)` → tất cả ảnh đổ vào `galleryItems` |

**Bản chất:** Controller `update` phá vỡ invariant "đúng 1 ảnh `isPrimary: true`". Controller `create` ở dòng 76 thì giữ invariant đúng (`isPrimary: existingImages.length === 0 && i === 0`).

### 2.2. Bug 2 — "Xoá ảnh nhưng không xoá được"

**Kịch bản tái hiện** (đã xác nhận với user qua AskUserQuestion):

1. Sản phẩm có 1 ảnh trong bộ sưu tập (không có ảnh chính, ví dụ là nạn nhân của Bug 1).
2. Bấm X trên ảnh đó → ảnh biến mất khỏi UI.
3. Lưu → toast "Cập nhật thành công".
4. Mở lại chỉnh sửa → ảnh vẫn còn nguyên.
5. Truy DB: dòng `product_images` đó vẫn tồn tại.

**Truy nguyên qua mã nguồn:**

| # | File | Dòng | Hành vi |
|---|---|---|---|
| 1 | `AdminProductForm.tsx` | 275-277 | `removeGallery(i)` chỉ xoá khỏi state, không gọi API |
| 2 | `AdminProductForm.tsx` | 490 | `images: existingImages.length > 0 ? existingImages : undefined` — mảng rỗng → `undefined` |
| 3 | `adminService.ts` | 386 | `if (images && images.length > 0)` — `undefined` (hoặc `[]`) **không** append vào FormData |
| 4 | `productController.ts` | 117-119 | Backend không nhận field → `existingImages = undefined` |
| 5 | `productController.ts` | 148 | `if (existingImages !== undefined || uploadedImages.length > 0)` → `false` |
| 6 | `productService.ts` | 204 | `if (images)` ở service → `false` → **bỏ qua nhánh đồng bộ ảnh** |
| 7 | DB | — | Ảnh không bị xoá. Toast vẫn báo thành công vì các trường khác (scalar) update bình thường |

**Bản chất:** Frontend tối ưu "không gửi mảng rỗng" làm mất tín hiệu "user đã xoá hết ảnh". Backend không phân biệt được "user không động ảnh" với "user xoá hết ảnh".

## 3. Bản vá đã áp dụng

### 3.1. `backend/src/controllers/productController.ts` — fix Bug 1

```diff
-    // 4. Merge images if any image data was provided
+    // 4. Merge images if any image data was provided.
+    // If `kept` has no primary (caller replaced/cleared the main image), the first
+    // newly uploaded file becomes the new primary. Frontend convention: mainFile is
+    // always pushed first into the upload list, so index 0 = the new main image.
     let images: ImageInput[] | undefined;
     if (existingImages !== undefined || uploadedImages.length > 0) {
       const kept = existingImages ?? [];
+      const hasExistingPrimary = kept.some((img) => img.isPrimary === true);
       images = [
         ...kept,
         ...uploadedImages.map((img, i) => ({
           url: img.url,
           publicId: img.publicId,
-          isPrimary: false,
+          isPrimary: !hasExistingPrimary && i === 0,
           displayOrder: kept.length + i,
         })),
       ];
     }
```

**Lý do:** Tôn trọng quy ước có sẵn "file đầu tiên trong `newFiles` = ảnh chính" (đã thực thi tự nhiên ở `AdminProductForm.tsx:444-468` — `mainFile` luôn được push trước gallery files). Nhưng chỉ "kích hoạt" khi `kept` không có primary (nghĩa là user thực sự đang thay/xoá ảnh chính).

### 3.2. `src/pages/admin/AdminProductForm.tsx` — nửa đầu fix Bug 2

```diff
-        images: existingImages.length > 0 ? existingImages : undefined,
+        // Always send the array (even empty) so the backend can distinguish
+        // "user cleared all images" from "user didn't touch images". Without this,
+        // deleting the last image would silently no-op on the server.
+        images: existingImages,
```

### 3.3. `src/services/adminService.ts` — nửa sau fix Bug 2

```diff
-  // Existing images (URLs already in Cloudinary) go as a JSON string
-  if (images && images.length > 0) {
+  // Existing images (URLs already in Cloudinary) go as a JSON string.
+  // Empty array is meaningful: signals "user cleared all images". Only skip
+  // when the caller didn't supply the field at all.
+  if (images !== undefined) {
     fd.append('existingImages', JSON.stringify(images));
   }
```

**Backend đã xử lý đúng cho mảng rỗng** (không cần đổi):
- Controller parse JSON `"[]"` → `existingImages = []` → vào nhánh merge.
- Service `if (images)` — `[]` truthy → vào transaction.
- `deleteMany` xoá hết, `if (images.length > 0)` false → bỏ qua `createMany`.
- Cloudinary cleanup tự chạy vì `newPublicIds` rỗng.

## 4. Tác động liên module — đã rà soát

| Module | Ảnh hưởng | Ghi chú |
|---|---|---|
| Luồng `createProduct` | Không | `existingImages = []` mọi lúc cho create mới; backend create giữ logic `existingImages.length === 0 && i === 0` |
| Luồng duplicate sản phẩm | Không | `existingImages` chứa ảnh từ bản gốc; `productService.ts:108` strip `materialId` (đã có trước) |
| Update không động ảnh (chỉ đổi name, price...) | Không | Frontend rebuild `existingImages` từ form state → mảng vẫn không rỗng → backend xử lý nguyên bản |
| Inventory / Order / Cart | Cải thiện | Các dashboard, thumbnail trước đây có thể "rỗng" với sản phẩm nạn nhân Bug 1; nay sẽ có lại sau lần edit kế tiếp |
| `materialService.ts` | Không | Logic CRUD material không liên quan đến isPrimary |
| Sản phẩm "nạn nhân Bug 1" trong DB | Tự chữa | Khi admin upload bất kỳ ảnh nào trong lần edit kế tiếp, fix tự gán `isPrimary: true` cho ảnh đầu tiên upload — không cần script migration |
| Sản phẩm chưa có ảnh nào | Không | `existingImages: []` + `newFiles: []` → backend xoá-rồi-tạo 0 dòng → giữ nguyên 0 |

## 5. Bài học rút ra

**Invariant phải được kiểm soát ở một nơi duy nhất.** Trong tổng thể: "đúng 1 ảnh per product có `isPrimary: true`" là invariant. Trước fix, invariant này được giữ ở luồng CREATE (controller) nhưng phá ở luồng UPDATE (controller). Hai luồng độc lập dễ lệch — phải có chung quy ước.

**Tối ưu hoá im lặng (silent optimization) là kẻ thù của tính rõ ràng.** Frontend "tốt bụng" không gửi mảng rỗng. Backend lại dùng "không có field" làm tín hiệu "không update". Hai bên hiểu khác nhau → bug. Khi field có ý nghĩa "thay thế toàn bộ", phải gửi rõ ràng — kể cả khi rỗng.

**Delete-and-replace cần một nguồn dữ liệu đúng.** Pattern xoá hết rồi tạo lại (`productService.ts:230-242`) chỉ đúng nếu payload đầu vào đầy đủ và có invariant đúng. Khi controller thượng nguồn không giữ invariant, dữ liệu xuống service đã sai → DB sai theo.

## 6. Verification — cách test

### Manual

```bash
# Khởi động backend + frontend
cd backend && npm run dev
# Tab khác:
npm run dev  # localhost:8080
```

1. **Bug 1:**
   - `/quan-tri/san-pham/them-moi` → upload ảnh chính + 2 gallery → Lưu.
   - Edit → click ô ảnh chính → chọn file khác → Lưu.
   - Mở lại edit → ✅ Ảnh chính mới ở đúng ô; 2 gallery vẫn còn.

2. **Bug 2:**
   - Sản phẩm có ít nhất 1 ảnh trong gallery → bấm X trên ảnh cuối cùng → Lưu.
   - Mở lại edit → ✅ Form trống, không còn ảnh.
   - Truy DB: `SELECT * FROM product_images WHERE "productId" = '<id>'` → 0 dòng.

3. **Regression:**
   - Tạo + edit nhiều ảnh, gán chất liệu, thêm/xoá gallery (không phải ảnh cuối) → tất cả phải giữ đúng `isPrimary` và `materialId`.
   - Storefront `/san-pham/<slug>` hiển thị ảnh chính, gallery, swatch material đúng.

### Automated

- `cd backend && npm run build` — pass
- `npm run build` (frontend) — pass
- `npm run lint` — chỉ còn các lỗi pre-existing không liên quan; 3 file vừa sửa sạch.

---

> **Hoàn thành theo CLAUDE.md "Troubleshooting & Debugging Workflow":**
> - Step 1 (hiểu intent): xác nhận hành vi mong muốn qua AskUserQuestion về 2 bug.
> - Step 2 (phân tích flow): mục 2.1 và 2.2 trên đây — trace dữ liệu qua các tầng.
> - Step 3 (đồng thuận): plan đã được user duyệt qua ExitPlanMode trước khi code.
