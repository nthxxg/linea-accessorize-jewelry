# Giải thích "Cảnh báo sắp hết hàng" — Từ đầu đến cuối

> Tài liệu này giải thích vì sao bạn thấy những con số **có vẻ mâu thuẫn** trong phần "Cảnh báo sắp hết hàng" trên Dashboard admin. Đọc theo thứ tự từ trên xuống, không cần bỏ qua phần nào.

---

## Phần 1 — Câu chuyện bạn đang gặp

Bạn đang nhìn hai màn hình và thấy một điều lạ:

| Ở đâu | Bạn thấy gì |
|-------|------------|
| **Hình 2** — Dashboard > "Cảnh báo sắp hết hàng" | Sản phẩm *"Lắc tay Bạc đính đá STYLE XMXMW060465"* → Material: Rose Gold → **Còn 0** |
| **Hình 3** — Trang quản lý sản phẩm (lọc danh mục "Lắc tay") | Cũng là sản phẩm *"Lắc tay Bạc đính đá STYLE XMXMW060465"* → Tồn kho **6** → Trạng thái **Đang hoạt động** |

Câu hỏi tự nhiên của bạn: *"Tại sao một sản phẩm đang có trạng thái hoạt động, tồn kho 6 cái, lại xuất hiện trong cảnh báo với số 0?"*

**Trả lời ngắn (một câu):** Số **6** và số **0** đang nói về **hai thứ khác nhau** — một cái là "tổng kho toàn sản phẩm", một cái là "kho của một phân loại cụ thể bên trong sản phẩm đó".

Phần tiếp theo sẽ giải thích rõ "phân loại bên trong sản phẩm" nghĩa là gì.

---

## Phần 2 — Hãy tưởng tượng một tiệm quần áo (ví dụ dễ hình dung)

Trước khi nói về trang sức, hãy dùng một ví dụ đời thường: **một tiệm quần áo bán áo thun**.

Giả sử tiệm bán **1 mẫu áo thun "Basic Tee"**, nhưng mẫu áo này có nhiều **phân loại** khác nhau:

```
Áo thun "Basic Tee"
├── Size S, Màu Đỏ    → còn 2 cái trong kho
├── Size S, Màu Xanh  → còn 0 cái  ← hết hàng phân loại này
├── Size M, Màu Đỏ    → còn 3 cái
└── Size M, Màu Xanh  → còn 1 cái
──────────────────────────────────
Tổng cộng áo "Basic Tee" trong tiệm: 2 + 0 + 3 + 1 = 6 cái
```

Bây giờ, giả sử bạn là chủ tiệm và đứng trước hai câu hỏi:

**Câu 1:** *"Tiệm tôi còn bao nhiêu áo Basic Tee?"*
→ Trả lời: **6 cái.** (Tổng của tất cả phân loại)

**Câu 2:** *"Có phân loại nào đã hết hàng, cần nhập thêm không?"*
→ Trả lời: **Có — "Size S, Màu Xanh" đã còn 0 cái.**

**Cả hai câu trả lời đều đúng**, nhưng chúng trả lời hai câu hỏi khác nhau:
- Câu 1 quan tâm tổng số lượng → nhìn vào **cột "Tổng"**
- Câu 2 quan tâm từng phân loại cụ thể → nhìn vào **từng dòng chi tiết**

Nếu ai đó chỉ nhìn "Tổng = 6" rồi bảo *"còn 6 cái thôi mà, không cần nhập thêm"*, họ sẽ bỏ sót: khách muốn mua size S màu xanh sẽ không mua được. Vậy nên **cảnh báo sắp hết hàng phải kiểm tra từng phân loại**, không thể chỉ nhìn tổng.

---

## Phần 3 — Áp dụng vào sản phẩm trang sức của bạn

Quay lại sản phẩm *"Lắc tay Bạc đính đá STYLE XMXMW060465"* trong hình của bạn:

```
Sản phẩm: "Lắc tay Bạc đính đá STYLE XMXMW060465"
├── Material: Rose Gold    → stockQuantity = 0   ← biến thể hết hàng
├── Material: Silver       → stockQuantity = 3
└── Material: Yellow Gold  → stockQuantity = 3
──────────────────────────────────────────────
Tổng (lưu ở Product.stockQuantity) = 0 + 3 + 3 = 6
```

Từ "biến thể" (variant) trong hệ thống chính là "phân loại" trong ví dụ tiệm áo thun ở Phần 2.

Bây giờ ta có thể giải thích rõ hai màn hình:

### Hình 3 — Trang quản lý sản phẩm hiển thị "6"

Trang này hiển thị **tổng kho của sản phẩm** (= 6). Nó trả lời câu hỏi "Sản phẩm này còn tổng cộng bao nhiêu cái?". Số này được hệ thống tự động tính lại mỗi khi một biến thể thay đổi kho.

### Hình 2 — Cảnh báo sắp hết hàng hiển thị "Còn 0"

Cảnh báo này duyệt qua **từng biến thể** và liệt kê biến thể nào sắp hết. Biến thể "Material: Rose Gold" có kho = 0 → xuất hiện với số "0". Các biến thể khác (Silver = 3, Yellow Gold = 3) có thể cũng xuất hiện nếu kho ≤ 5 (sẽ giải thích ở Phần 5).

→ **Cả "6" và "0" đều đúng** — chúng chỉ nói về hai cấp độ khác nhau của cùng một sản phẩm.

---

## Phần 4 — Nhìn vào database: hai chỗ lưu tồn kho

Để hiểu sâu hơn, đây là cách database tổ chức dữ liệu (`backend/prisma/schema.prisma`):

### Bảng `products` (sản phẩm)

| Cột | Ý nghĩa | Giá trị ví dụ |
|-----|---------|--------------|
| `id` | Mã định danh sản phẩm | `clx123...` |
| `name` | Tên sản phẩm | "Lắc tay Bạc đính đá STYLE XMXMW060465" |
| `stockQuantity` | **Tổng kho** (được tự động tính, KHÔNG phải nhập tay) | 6 |
| `minStockLevel` | Ngưỡng để kích hoạt cảnh báo | 5 (mặc định) |
| `hasVariants` | Sản phẩm này có biến thể hay không | `true` |
| `status` | DRAFT / PENDING_APPROVAL / ACTIVE / INACTIVE / DELETED | `ACTIVE` |

### Bảng `product_variants` (biến thể, mỗi dòng = một phân loại)

| `productId` | Attributes | `stockQuantity` | `isActive` |
|-------------|-----------|-----------------|-----------|
| `clx123...` | Material: Rose Gold | **0** | true |
| `clx123...` | Material: Silver | 3 | true |
| `clx123...` | Material: Yellow Gold | 3 | true |

**Điểm quan trọng:**
- `Product.stockQuantity` (6) **không phải là con số kho "thật"** mà admin nhập vào. Nó là **kết quả cộng** từ các biến thể.
- `ProductVariant.stockQuantity` (0, 3, 3) mới là con số kho **thật của từng phân loại**.

### Cơ chế "rollup" tự động cộng

File `backend/src/services/variantService.ts` dòng 26–38 có hàm `rollupProductStock()`. Mỗi khi một biến thể bị thay đổi kho (vì nhập hàng, bán hàng, chỉnh sửa tay), hệ thống sẽ:

1. Cộng tất cả `stockQuantity` của các biến thể có `isActive = true`.
2. Ghi tổng đó vào `Product.stockQuantity`.

**Ví dụ:** Nếu admin nhập thêm 5 cái Rose Gold, biến thể Rose Gold chuyển từ 0 → 5. Hệ thống tự động tính lại tổng: 5 + 3 + 3 = 11, rồi ghi 11 vào `Product.stockQuantity`. Admin không cần làm gì thêm.

---

## Phần 5 — Cảnh báo quyết định "xuất hiện" hay "không" như thế nào?

File `backend/src/services/inventoryService.ts`, hàm `getLowStockAlerts()` (dòng 355–411), chạy **hai câu truy vấn** tùy theo loại sản phẩm:

### Trường hợp A — Sản phẩm KHÔNG có biến thể (`hasVariants = false`)

Ví dụ: một mẫu nhẫn chỉ có một loại duy nhất, không phân theo size hay material.

```sql
-- Giả lược
SELECT ... FROM products p
WHERE p.status != 'DELETED'
  AND p."hasVariants" = false
  AND p."stockQuantity" <= p."minStockLevel"  -- kho sản phẩm ≤ ngưỡng
```

→ So sánh **kho sản phẩm** với **ngưỡng sản phẩm**. Đơn giản.

### Trường hợp B — Sản phẩm CÓ biến thể (`hasVariants = true`)

Ví dụ: mẫu lắc tay có nhiều biến thể màu sắc như trong Hình 2.

```sql
-- Giả lược
SELECT ... FROM products p
JOIN product_variants v ON v."productId" = p.id
WHERE p.status != 'DELETED'
  AND p."hasVariants" = true
  AND v."isActive" = true
  AND v."stockQuantity" <= p."minStockLevel"  -- kho BIẾN THỂ ≤ ngưỡng SẢN PHẨM
```

→ So sánh **kho của từng biến thể** với **ngưỡng của sản phẩm**. Mỗi biến thể thỏa điều kiện sẽ xuất hiện thành **một dòng riêng** trong danh sách cảnh báo.

### Minh họa với sản phẩm của bạn

Ngưỡng `minStockLevel = 5` (giá trị mặc định trong `schema.prisma` dòng 280). Ta kiểm tra từng biến thể:

| Biến thể | Kho | Kho ≤ 5? | Xuất hiện trong cảnh báo? |
|----------|-----|----------|---------------------------|
| Rose Gold | 0 | ✅ | **Có** — hiển thị "Còn 0" |
| Silver | 3 | ✅ | **Có** — hiển thị "Còn 3" |
| Yellow Gold | 3 | ✅ | **Có** — hiển thị "Còn 3" |

Nếu biến thể nào đó có kho = 10, nó sẽ KHÔNG xuất hiện trong cảnh báo (10 > 5).

---

## Phần 6 — Tại sao lại thiết kế như vậy?

### Mục đích chính

Cảnh báo tồn kho tồn tại để **admin biết khi nào cần nhập thêm hàng**. Nếu cảnh báo chỉ nhìn tổng kho, nó sẽ bỏ sót trường hợp **một phân loại hết nhưng tổng vẫn cao**. Thiết kế hiện tại đảm bảo:

- Biết **chính xác** biến thể nào cần nhập lại (ví dụ: "cần nhập thêm Rose Gold", không phải "cần nhập thêm Lắc tay STYLE XMXMW060465" chung chung).
- Không bỏ lỡ tình trạng hết hàng ở từng phân loại.
- Giúp ra quyết định nhập hàng chính xác hơn.

### So sánh với thực tế (Shopee, Tiki)

Shopee và Tiki cũng theo dõi tồn kho theo **từng phân loại** (màu sắc, dung lượng, size...), không phải theo tổng. Khi bạn vào xem một sản phẩm trên Shopee và chọn "màu đỏ, size M", họ kiểm tra chính xác phân loại đó còn hàng không — không kiểm tra tổng sản phẩm.

### Ưu điểm

- **Chi tiết:** Admin biết chính xác phân loại nào cần nhập thêm.
- **Thực tế nghiệp vụ:** Khách mua phân loại cụ thể, không mua "bất kỳ phân loại nào".
- **Không bỏ sót:** Ngay cả khi tổng kho nhiều, vẫn phát hiện được phân loại hết.

### Nhược điểm (đây là cái gây nhầm lẫn cho bạn)

- **Số trên cảnh báo không khớp số trên trang sản phẩm:** Bạn thấy "0" ở cảnh báo và "6" ở trang sản phẩm → dễ hiểu nhầm rằng hệ thống đang hiển thị sai.
- **Một sản phẩm xuất hiện nhiều lần:** Sản phẩm có 3 biến thể cùng sắp hết sẽ chiếm 3 dòng trong cảnh báo → có thể gây cảm giác "sao nhiều cảnh báo lặp vậy".
- **Không có ngưỡng riêng cho biến thể:** `minStockLevel` chỉ tồn tại ở sản phẩm, không ở biến thể (`schema.prisma` dòng 280 vs dòng 327–350). Tất cả biến thể của cùng sản phẩm phải dùng chung một ngưỡng.

---

## Phần 7 — "Sản phẩm không tồn tại" trong cảnh báo là chuyện gì?

Bạn nói *"có những sản phẩm trong danh mục thực ra không tồn tại nhưng vẫn hiển thị trong cảnh báo"*. Đây là lý do:

### Bộ lọc trạng thái hiện tại

Trong câu SQL của cảnh báo, điều kiện duy nhất về trạng thái là:

```sql
WHERE p.status != 'DELETED'
```

Hệ thống có **5 trạng thái sản phẩm** (`ProductStatus` enum trong `schema.prisma`):

| Trạng thái | Ý nghĩa | Admin thường nghĩ | Có xuất hiện trong cảnh báo không? |
|-----------|---------|-------------------|-----------------------------------|
| `DRAFT` | Đang soạn thảo, chưa công bố | "chưa phải sản phẩm thật" | **Có** |
| `PENDING_APPROVAL` | Chờ duyệt | "chưa phát hành" | **Có** |
| `ACTIVE` | Đang bán | "sản phẩm chính thức" | **Có** |
| `INACTIVE` | Đã tắt/ngừng bán | "không còn bán nữa" | **Có** |
| `DELETED` | Đã xoá mềm | "đã xoá" | Không |

Vì bộ lọc hiện tại **chỉ loại trừ `DELETED`**, các sản phẩm `INACTIVE` (đã ngừng bán) và `DRAFT` (còn đang soạn) vẫn xuất hiện trong cảnh báo. Trong mắt bạn, những sản phẩm này "không tồn tại nữa" — nhưng với database, chúng vẫn là bản ghi hợp lệ (chưa bị xoá mềm).

### Ví dụ: "Bông tay 56788" trong Hình 2

Nếu sản phẩm "Bông tay 56788" có trạng thái `INACTIVE`:
- Nó **không hiển thị cho khách hàng** (storefront chỉ lấy `status = 'ACTIVE'`).
- Nó **có hiển thị trong trang quản lý sản phẩm** (admin xem được tất cả trạng thái trừ DELETED).
- Nó **vẫn xuất hiện trong cảnh báo sắp hết hàng** vì bộ lọc chỉ loại `DELETED`.

Đây là lý do bạn thấy "sản phẩm không tồn tại" — thực ra chúng vẫn tồn tại trong database, chỉ là đã bị tắt. Nếu muốn chúng biến mất khỏi cảnh báo, cần sửa SQL thành `WHERE p.status = 'ACTIVE'` thay vì `!= 'DELETED'`.

---

## Phần 8 — Tóm tắt cuối

Để trả lời chính xác câu hỏi ban đầu của bạn:

**Q: Tại sao sản phẩm hiển thị "Còn 0" trong cảnh báo nhưng trang sản phẩm ghi là 6?**
A: Vì sản phẩm đó có **biến thể**. Số "6" là **tổng kho** của tất cả biến thể cộng lại. Số "0" là **kho của đúng biến thể Rose Gold** — một phân loại cụ thể bên trong sản phẩm đó đã hết, trong khi các phân loại khác vẫn còn hàng.

**Q: Có phải cảnh báo đang hiển thị sản phẩm đã xoá không?**
A: **Không.** Sản phẩm đã xoá mềm (`status = DELETED`) đã bị loại khỏi cảnh báo. Nhưng cảnh báo **có** hiển thị sản phẩm ở trạng thái `INACTIVE` (đã tắt) hoặc `DRAFT` (đang soạn) — những sản phẩm mà admin có thể tưởng là "không tồn tại".

**Q: Có cần sửa lỗi không?**
A: Về mặt **kỹ thuật, không có lỗi** — hệ thống đang chạy đúng thiết kế. Về mặt **trải nghiệm người dùng**, có hai chỗ nên cải thiện:
1. Thêm chú thích nhỏ trong UI cảnh báo để phân biệt "kho biến thể" vs "tổng kho sản phẩm" (tránh nhầm lẫn).
2. Cân nhắc chỉ hiển thị sản phẩm `ACTIVE` trong cảnh báo (bỏ qua `INACTIVE` và `DRAFT`).

Những cải thiện này **không phải bug**, chỉ là quyết định thiết kế — bạn có thể thảo luận thêm nếu muốn tôi làm.

---

## Phụ lục — File và dòng cụ thể để tra cứu

| Nội dung | File | Dòng |
|----------|------|------|
| Schema sản phẩm (stockQuantity, minStockLevel) | `backend/prisma/schema.prisma` | 279–284 |
| Schema biến thể (stockQuantity, isActive) | `backend/prisma/schema.prisma` | 327–350 |
| Enum ProductStatus (DRAFT, ACTIVE, INACTIVE...) | `backend/prisma/schema.prisma` | 66–72 |
| Hàm rollup tự động cộng kho | `backend/src/services/variantService.ts` | 26–38 |
| Truy vấn cảnh báo sắp hết hàng | `backend/src/services/inventoryService.ts` | 355–411 |
| Filter `status != 'DELETED'` | `backend/src/services/inventoryService.ts` | 376, 393 |
| Component render cảnh báo trên Dashboard | `src/pages/admin/AdminDashboard.tsx` | 350–400 |
