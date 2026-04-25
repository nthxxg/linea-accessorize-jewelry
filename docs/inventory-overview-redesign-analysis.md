# Phân tích redesign tab "Tổng quan tồn kho"

> **Tài liệu này trả lời 4 câu hỏi:**
> 1. Tab "Tổng quan tồn kho" hiện tại hoạt động như thế nào?
> 2. Có những edge case (trường hợp biên) nào trong thiết kế hiện tại?
> 3. Đề xuất "chuyển sang Danh mục → Sản phẩm" có hợp lý không?
> 4. Nếu triển khai, cần cân nhắc edge case gì, và có phương án nào ít rủi ro hơn không?

**Kết luận nhanh (Executive Summary):**
Yêu cầu là **hợp lý một phần**. Trực giác của người dùng đúng về mặt UX — khi số SKU tăng, lọc theo danh mục giúp thao tác nhanh hơn. Tuy nhiên, **tree view đầy đủ** (mỗi danh mục có thể mở rộng ra sản phẩm bên trong) không phù hợp với quy mô hiện tại (17 SKU) và không phải pattern chuẩn của các sàn lớn (Shopify/Shopee/Tiki đều dùng danh sách phẳng + filter theo danh mục). **Khuyến nghị Phương án A** ở mục 7: thêm dropdown filter theo danh mục, giữ nguyên layout phẳng — giải quyết ~80% nỗi đau với chi phí rất nhỏ.

---

## 1. Hiện trạng module Tổng quan tồn kho

### 1.1 Flow hoạt động (FE → API → DB)

**Bước 1 — Người dùng mở trang `/quan-tri/kho-hang` → tab "Tổng quan tồn kho"**

Frontend gọi 2 API song song:

| API | Hook | File |
|---|---|---|
| `GET /api/admin/inventory?page=1&limit=10&search=...&stockLevel=...` | `useInventory()` | `src/hooks/useAdminQueries.ts:322` |
| `GET /api/admin/inventory/stats` | `useInventoryStats()` | `src/hooks/useAdminQueries.ts:349` |

**Bước 2 — Backend xử lý**

Hàm `getStockOverview()` trong `backend/src/services/inventoryService.ts:10-145`:

- Query bảng `Product` trực tiếp (không join với Category).
- Filter hiện có: `search` (tên hoặc SKU), `status` (ACTIVE/DRAFT), `stockLevel` (`low`/`out`/`in`).
- Trả về danh sách phẳng, phân trang 10 dòng/trang.
- **Không trả về `categoryId`** trong response.

**Bước 3 — Frontend render**

`src/pages/admin/AdminInventory.tsx` dòng 365–495 render bảng với các cột:

| Cột | Mô tả |
|---|---|
| Sản phẩm / SKU | Tên sản phẩm + mã SKU |
| Tồn kho | `stockQuantity` (màu đỏ nếu = 0, vàng nếu ≤ min, xanh nếu > min) |
| Tồn kho tối thiểu | `minStockLevel` (ngưỡng cảnh báo) |
| Trạng thái | Badge "Còn hàng" / "Sắp hết" / "Hết hàng" |
| Điều chỉnh | Nút mở ô nhập số lượng inline (có biến thể nếu `hasVariants`) |

**Bộ lọc:** 1 ô search + 1 dropdown trạng thái (`Tất cả / Còn hàng / Sắp hết / Hết hàng`). **Không có filter theo danh mục.**

**KPI ở đầu trang:** Tổng SKU, Sắp hết hàng, Hết hàng, Giá trị tồn kho.

### 1.2 Quy mô hiện tại

Ảnh chụp cho thấy **17 SKU**. Đây là giai đoạn early-stage, chỉ vài chục sản phẩm. Các phân tích dưới đây sẽ xét cả quy mô hiện tại và viễn cảnh mở rộng (>500 SKU).

---

## 2. Edge case trong thiết kế HIỆN TẠI (danh sách phẳng)

Những điểm yếu đã phát hiện — một số đúng như người dùng nhận xét, một số quan trọng hơn mà người dùng chưa đề cập:

- [ ] **Không có filter theo danh mục** → buộc admin phải nhớ chính xác tên/SKU để search. Đây chính là nỗi đau người dùng phản ánh.
- [ ] **Nhãn "Tổng SKU" đang đếm sai ngữ nghĩa**: thực tế đếm số `Product`, không phải số variant-level SKU. Một sản phẩm có 3 biến thể (vàng/bạc/đồng) chỉ được đếm là 1. Cần đổi nhãn thành "Tổng sản phẩm" hoặc thay đổi cách tính.
- [ ] **Gộp stock của sản phẩm có biến thể**: 1 dòng = 1 Product. Nếu "Bông tai Bạc đính đá" có 3 biến thể, cột "Tồn kho" hiển thị tổng, admin phải click "Điều chỉnh" mới thấy chi tiết từng biến thể. Không trực quan.
- [ ] **Page size cố định 10**: với 200 SKU phải flip 20 trang. Không có tuỳ chọn đổi page size.
- [ ] **Không có thao tác hàng loạt**: không thể chọn nhiều SKU trong cùng danh mục để điều chỉnh cùng lúc (ví dụ: set minStockLevel cho mọi sản phẩm "Nhẫn" lên 5).
- [ ] **Sắp xếp cố định theo tên A→Z** (`orderBy: { name: 'asc' }` dòng 36 của `inventoryService.ts`). Không cho sắp xếp theo tồn kho, giá trị, ngày cập nhật.
- [ ] **Stock của sản phẩm DRAFT trộn lẫn với ACTIVE** trừ khi có filter `status`. Hiện UI không có lựa chọn lọc status → có thể nhầm.
- [ ] **Không có KPI rollup theo danh mục**: không biết riêng "Bông tai" có bao nhiêu SKU sắp hết.

---

## 3. Đánh giá tính hợp lý của yêu cầu

### 3.1 Những điều NGƯỜI DÙNG NÓI ĐÚNG

- ✅ Khi số SKU tăng, tìm kiếm bằng tên thật sự chậm và dễ lỗi chính tả.
- ✅ Nhóm theo danh mục phù hợp với cách tư duy của người quản lý kho (họ nghĩ "Kiểm kê nhẫn" chứ ít khi nghĩ "Kiểm kê SKU RH-001 đến RH-099").
- ✅ Việc thiếu filter theo danh mục là một thiếu sót rõ ràng.

### 3.2 Những điểm cần HIỆU CHỈNH

- ⚠️ **Hiểu nhầm thuật ngữ "warehouse"**: Người dùng nói "liệt kê theo warehouse". Hệ thống hiện tại chỉ có **1 kho duy nhất** — không tồn tại khái niệm multi-warehouse. Danh sách đang hiển thị là **danh sách SKU phẳng**, không phải "theo warehouse". Cần đính chính để tránh sai định hướng thiết kế.
- ⚠️ **Quy mô chưa biện minh cho tree view**: Với 17 SKU hiện tại, tree view interactive (mở/đóng từng danh mục) là **over-engineering**. Lợi ích chỉ rõ rệt khi >100 SKU với ít nhất 3 danh mục con.
- ⚠️ **"Tree view" đi ngược pattern thị trường**: Không có sàn lớn nào (Shopify, Shopee, Tiki, Lazada) dùng tree view cho inventory. Họ đều chọn **flat list + filter theo danh mục**. Lý do: tree view phức tạp khi tương tác với search/pagination/filter.

### 3.3 Kết luận mục 3

Yêu cầu **hợp lý ở lớp vấn đề** (thiếu filter theo danh mục) nhưng **chưa tối ưu ở lớp giải pháp** (tree view không cần thiết). Giải pháp nhẹ hơn có thể đáp ứng 80% nhu cầu với chi phí rất thấp.

---

## 4. Edge case trong đề xuất MỚI (Tree view Danh mục → Sản phẩm)

Nếu triển khai tree view đầy đủ, các rủi ro thiết kế cần giải quyết:

### 4.1 Rủi ro UX

- [ ] **Render quá nhiều dòng khi mở một danh mục lớn**: Danh mục "Bông tai" có thể có 500 sản phẩm. Mở accordion → dump 500 `<tr>` vào DOM → trang lag. **Giải pháp:** pagination lồng (pagination riêng cho mỗi danh mục đang mở) hoặc virtualization — cả hai đều phức tạp.
- [ ] **Danh mục rỗng**: Có danh mục chưa gán sản phẩm nào. Hiển thị → cây bị "trống rỗng". Ẩn → admin không thấy danh mục có tồn tại để thêm sản phẩm vào.
- [ ] **Tương tác với filter stockLevel**: Lọc "Hết hàng" → những danh mục không có sản phẩm hết hàng nên biến mất? Nếu biến mất, admin sẽ bối rối vì cây thay đổi cấu trúc. Nếu giữ lại (hiển thị "0 sản phẩm") → lãng phí không gian.
- [ ] **Global search**: Search "Bông tai vàng" — có tự mở cây đến match không? Tự mở → mất expand/collapse state hiện tại của admin. Không tự mở → kết quả search bị giấu trong cây.
- [ ] **Cây 3 cấp làm tăng click**: Từ schema, cây danh mục có thể 3 cấp (Trang sức → Bông tai → Bông tai bạc). Sản phẩm ở leaf → admin phải expand 2 lần mới thấy. Mệt khi duyệt lướt.
- [ ] **Variant adjuster inline** trở thành hierarchy 3 tầng (Category → Product → Variant selector). Màn hình hẹp (<1280px) sẽ rất khó đọc.

### 4.2 Rủi ro kỹ thuật

- [ ] **Rollup KPI theo danh mục đòi hỏi endpoint mới**: "Bông tai: 87 sắp hết" không thể tính bằng client-side sum (vì client chỉ có page hiện tại). Cần backend aggregate query mới.
- [ ] **Schema hiện tại `Product.categoryId` là 1-1** (dòng 272 `schema.prisma`, **NOT NULL**, không phải many-to-many). Nếu sau này 1 sản phẩm thuộc nhiều danh mục (ví dụ "Quà tặng Valentine" + "Bông tai"), tree view hiện tại sẽ cần refactor lớn.
- [ ] **State expand/collapse**: có nên sync với URL không để share link? Nếu có → URL scheme phức tạp (`?expanded=cat1,cat2,cat3`). Nếu không → admin mất state khi F5.

### 4.3 Rủi ro cross-module

- [ ] **Module Sản phẩm**: khi đổi danh mục của một sản phẩm, cần invalidate cache inventory theo cả 2 danh mục cũ/mới → React Query invalidation cần kỹ lưỡng hơn.
- [ ] **Module Danh mục**: khi xoá một danh mục đang có sản phẩm, tree view phải xử lý thế nào? Fall back về "Chưa phân loại"? (Hiện tại schema không cho phép `categoryId = NULL` → nếu ai đó cố xoá category đang được dùng, backend sẽ lỗi FK.)
- [ ] **Module Đơn hàng/GRN**: không ảnh hưởng trực tiếp.

---

## 5. So sánh với hệ thống thực tế

Tham khảo để biết đâu là pattern chuẩn:

| Hệ thống | Giao diện inventory | Ghi chú |
|---|---|---|
| **Shopify** | Danh sách phẳng + filter "Collection" dạng dropdown | Không có tree view |
| **Shopee Seller Center** | Danh sách phẳng + filter danh mục 3 cấp dạng cascader | Cascader khác tree — chỉ 1 dropdown |
| **Tiki MOC** | Danh sách phẳng + filter danh mục | Giống Shopee |
| **Lazada Seller Center** | Danh sách phẳng + filter danh mục | Pattern cascader |
| **Amazon Seller Central** | Danh sách phẳng + filter "Category" dạng dropdown | Đơn giản nhất |

**Không hệ thống nào dùng tree view interactive** cho inventory. Pattern phổ biến nhất là **flat list + category filter (dropdown hoặc cascader)**.

---

## 6. Pattern có sẵn trong dự án có thể tái sử dụng

Tin vui: nhiều thứ đã có sẵn, không phải viết từ đầu.

| Thứ cần | Có sẵn ở | File |
|---|---|---|
| Select filter theo `categoryId` | Trang Sản phẩm admin | `src/pages/admin/AdminProducts.tsx:146` |
| Hook load danh mục dạng tree | `useCategoryTree()` | `src/hooks/useProductQueries.ts` |
| Hook load danh mục phẳng | `useCategories()` | `src/hooks/useProductQueries.ts` |
| Accordion component | Radix UI | `src/components/ui/accordion.tsx` |
| Collapsible component | Radix UI | `src/components/ui/collapsible.tsx` |
| Endpoint backend trả cây danh mục | `GET /categories/tree` | `backend/src/controllers/categoryController.ts` |
| Flag `isActive` trên Category | Schema | `schema.prisma:111` |

---

## 7. Đề xuất 3 phương án (có trade-off)

### Phương án A — **Thêm filter Danh mục** ⭐ (KHUYẾN NGHỊ)

**Mô tả:** Thêm 1 dropdown "Danh mục" bên cạnh dropdown trạng thái hiện có. Chọn danh mục → lọc danh sách sản phẩm. Giữ nguyên layout phẳng.

**Thay đổi cần thực hiện:**
1. Backend `inventoryService.ts`: thêm tham số `categoryId?: string`, thêm 1 dòng `where.categoryId = query.categoryId` (~5 dòng code).
2. Controller `inventoryController.ts`: đọc `req.query.categoryId` truyền xuống service.
3. Frontend `adminService.ts`: thêm `categoryId` vào interface params của `getInventory()`.
4. Frontend `useAdminQueries.ts`: thêm vào query key.
5. Frontend `AdminInventory.tsx`: thêm state `filterCategoryId` + Select component (copy từ `AdminProducts.tsx:146`).

**Ưu điểm:**
- ✅ Chi phí rất nhỏ, ~5 file thay đổi, không rủi ro.
- ✅ Pattern đã có sẵn, copy gần như y hệt `AdminProducts.tsx`.
- ✅ Giải quyết 80% nỗi đau UX.
- ✅ Không đi ngược pattern Shopify/Shopee.
- ✅ Không cần thay schema.

**Nhược điểm:**
- ❌ Không có KPI rollup theo danh mục (muốn biết "Bông tai có bao nhiêu low stock" phải chọn filter rồi đọc KPI thủ công — nhưng hiện KPI là global, sẽ cần chỉnh để reflect filter).
- ❌ Vẫn là danh sách phẳng, chưa có cảm giác "phân cấp".

---

### Phương án B — **View Toggle (Flat / Theo Danh mục)**

**Mô tả:** Giữ view phẳng làm mặc định, thêm nút toggle để chuyển sang view "Theo danh mục" (accordion grouping).

**Thay đổi cần thực hiện:**
1. Toàn bộ của Phương án A.
2. Thêm endpoint backend mới: `GET /inventory/by-category` trả về `{ category, products[], totalStock, lowStockCount }` cho mỗi danh mục.
3. Frontend: thêm component `InventoryByCategory` dùng `Accordion`.
4. Thêm state toggle view (có thể lưu localStorage).

**Ưu điểm:**
- ✅ Đáp ứng cả hai workflow (SKU-first và Category-first).
- ✅ Có rollup KPI theo danh mục.

**Nhược điểm:**
- ❌ Chi phí ~3× Phương án A.
- ❌ Rủi ro một trong hai view ít được dùng → lãng phí effort.
- ❌ Phải duy trì song song 2 code path.

---

### Phương án C — **Tree view đầy đủ thay thế view hiện tại** (KHÔNG khuyến nghị)

**Mô tả:** Thay hẳn bảng phẳng bằng accordion tree. Mặc định tất cả danh mục đóng; click để mở ra danh sách sản phẩm bên trong.

**Ưu điểm:**
- ✅ Đẹp mắt, trông "chuyên nghiệp như app kế toán".

**Nhược điểm:**
- ❌ Tất cả rủi ro ở mục 4.
- ❌ Đi ngược pattern của Shopify/Shopee/Tiki.
- ❌ Không ai benchmark thành công pattern này ở quy mô >500 SKU.
- ❌ Chi phí ~5× Phương án A (cần pagination lồng, search behaviour, virtualization, rollup API).
- ❌ Nếu sau này cần multi-category per product → refactor lại.

---

## 8. Cross-module impact (cho Phương án A)

Checklist các module liên quan:

- [x] **Module Sản phẩm**: Khi admin đổi `categoryId` của một sản phẩm, React Query sẽ tự invalidate cache `['admin', 'inventory']` vì `useUpdateProduct` đã có logic invalidate. ➜ Không cần sửa.
- [x] **Module Danh mục**: `isActive` flag tồn tại (`schema.prisma:111`). Dropdown filter phải chỉ hiện `isActive = true` để tránh gợi ý danh mục đã ẩn.
- [x] **Module Backend**: `Product.categoryId` là NOT NULL → không cần xử lý trường hợp "sản phẩm không có danh mục" (bucket "Chưa phân loại").
- [x] **Module Đơn hàng/GRN**: Không ảnh hưởng.
- [x] **Migration DB**: Không cần migration — schema đủ dùng.

Rủi ro logic: **Không có.** Đây là filter đọc-only, không thay đổi dữ liệu.

---

## 9. Kết luận & Action Items

**Khuyến nghị:** Triển khai **Phương án A** (thêm filter Danh mục). Đây là bước cải thiện UX rõ rệt nhất với chi phí thấp nhất.

**Nếu số SKU tương lai vượt 200 và có ≥5 danh mục hoạt động**, có thể nâng cấp lên Phương án B. Phương án C không khuyến nghị trong mọi trường hợp vì lý do thị trường đã chứng minh flat list + filter là pattern chuẩn.

**Quyết định cần từ người dùng:**
- [ ] Chấp nhận Phương án A?
- [ ] Hay chọn Phương án B?
- [ ] Hay có hướng khác?

Sau khi người dùng chốt phương án, mới chuyển sang bước lập kế hoạch implementation chi tiết.

---

## Phụ lục: Các file sẽ đụng tới (Phương án A)

| File | Thay đổi dự kiến |
|---|---|
| `backend/src/services/inventoryService.ts` | Thêm param `categoryId` + 1 dòng filter |
| `backend/src/controllers/inventoryController.ts` | Đọc `req.query.categoryId` |
| `src/services/adminService.ts` | Thêm `categoryId?: string` vào interface |
| `src/hooks/useAdminQueries.ts` | Query key nhận thêm `categoryId` |
| `src/pages/admin/AdminInventory.tsx` | Thêm Select component + state |
| `src/locales/vi/admin.json` | Thêm label "Tất cả danh mục" |
