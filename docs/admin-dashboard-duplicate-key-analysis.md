# Phân Tích Lỗi: "Encountered two children with the same key" trên Admin Dashboard

> **Trạng thái:** Đang chờ user xác nhận trước khi triển khai.
> **Ngày phân tích:** 2026-05-04
> **File code liên quan:**
> - Frontend: `src/pages/admin/AdminDashboard.tsx`, `src/services/adminService.ts`, `src/hooks/useAdminQueries.ts`
> - Backend: `backend/src/services/inventoryService.ts`, `backend/src/controllers/inventoryController.ts`, `backend/src/routes/inventoryRoute.ts`

---

## 1. Triệu chứng (User đã báo cáo)

Khi đăng nhập admin/staff và mở `localhost:8080/quan-tri`, DevTools Console liên tục hiển thị:

> ```
> Warning: Encountered two children with the same key, `cmogx8jp0005ezuqh30at5ajq`.
> Keys should be unique so that components maintain their identity across updates.
> at div ... at AdminDashboard (AdminDashboard.tsx:134:17)
> ```

Mỗi lần navigate hoặc refetch, số lỗi tăng nhanh (user thấy 225+ errors sau vài tương tác).

Key trong warning có format **CUID2** (vd: `cmogx8jp0005ezuqh30at5ajq`) — đúng định dạng `@default(cuid())` mà Prisma sinh ra cho tất cả primary key trong schema. Tức là **giá trị key đến từ một row trong database**.

---

## 2. Quy trình hiện tại (đã trace từ DOM ngược về DB)

### Bước 1 — Frontend render

`src/pages/admin/AdminDashboard.tsx:371-403`:
```tsx
lowStockData.map((item, i) => (
  <div key={item.id}>            // ← React key dùng item.id
    <div>... {item.productName} ... {item.variantInfo} ... {item.stockQuantity}</div>
    {i < lowStockData.length - 1 && <Separator />}
  </div>
))
```

Đây là widget "Cảnh báo tồn kho thấp" ở cột phải dashboard.

### Bước 2 — Hook gọi API
`src/hooks/useAdminQueries.ts:360-365`:
```ts
export function useLowStock() {
  return useQuery({
    queryKey: ['admin', 'low-stock'],
    queryFn: adminService.getLowStock,
  });
}
```

### Bước 3 — Service gọi backend
`src/services/adminService.ts:677-680`:
```ts
async getLowStock(): Promise<InventoryItem[]> {
  const { data } = await apiClient.get<ApiSuccessResponse<InventoryItem[]>>('/inventory/low-stock');
  return data.data;
}
```

### Bước 4 — Backend route + controller
`backend/src/routes/inventoryRoute.ts:13`:
```ts
router.get('/low-stock', inventoryController.lowStockAlerts);
```

`backend/src/controllers/inventoryController.ts:34-41` → gọi service `getLowStockAlerts()`.

### Bước 5 — DB query (đây là vùng có bug)
`backend/src/services/inventoryService.ts:355-411`:

Hàm chạy **2 raw SQL** rồi nối lại:

**Query A — sản phẩm không có biến thể (1 row mỗi product):**
```sql
SELECT p.id, p.name, p.sku, p."stockQuantity", p."minStockLevel", p."hasVariants",
       NULL as "variantSku", NULL as "variantInfo",
       (SELECT url FROM product_images WHERE "productId" = p.id AND "variantId" IS NULL LIMIT 1) AS "imageUrl"
FROM products p
WHERE p.status != 'DELETED' AND p."hasVariants" = false
  AND p."stockQuantity" <= p."minStockLevel"
```

**Query B — biến thể của sản phẩm có biến thể (1 row mỗi variant):**
```sql
SELECT p.id, p.name, p.sku, v."stockQuantity", p."minStockLevel", p."hasVariants",
       v.sku as "variantSku",
       (SELECT string_agg(pva.name || ': ' || pva.value, ', ')
        FROM product_variant_attributes pva WHERE pva."variantId" = v.id) as "variantInfo",
       (SELECT url FROM product_images WHERE "productId" = p.id AND "variantId" IS NULL LIMIT 1) AS "imageUrl"
FROM products p
JOIN product_variants v ON v."productId" = p.id
WHERE p.status != 'DELETED' AND p."hasVariants" = true
  AND v."isActive" = true
  AND v."stockQuantity" <= p."minStockLevel"
```

**Mapping (dòng 400-410):**
```ts
return [...productAlerts, ...variantAlerts].map((r) => ({
  id: r.id,           // ← BUG: đối với row variant, r.id là p.id (product id), KHÔNG phải v.id
  productId: r.id,
  productName: r.name,
  ...
}));
```

---

## 3. Nguyên nhân gốc (Root cause)

**Trong Query B (variant alerts), SQL `SELECT p.id, ...` lấy ID của sản phẩm cha — không lấy `v.id` (variant id).** Khi mapping, cả `id` và `productId` đều bằng `p.id`. Hậu quả:

- Nếu một sản phẩm có **N biến thể đều dưới ngưỡng**, danh sách trả về sẽ chứa **N row giống nhau về `id`** (tất cả là `product.id`), chỉ khác nhau ở `variantInfo`/`stockQuantity`.
- Frontend dùng `<div key={item.id}>` → React phát hiện trùng key → warning.

**Đây không phải lỗi UI thuần túy.** Đây là **lỗi data integrity ở tầng backend SQL** — định danh row sai. Bất kỳ consumer nào của API này (hiện tại chỉ có dashboard, nhưng có thể có thêm) đều gặp cùng vấn đề.

**Tại sao số lỗi tăng nhanh khi click?**
- React DevTools / StrictMode (dev mode) double-render → mỗi render in 1 lần warning.
- React Query có thể refetch khi window/tab refocus → trigger re-render.
- Mỗi render với N duplicate produce N warnings → tích lũy nhanh nhưng tuyến tính (không phải exponential theo nghĩa toán học).
- Một dataset có 5 product cùng có 3 variant low-stock → mỗi render produce 5 × (3-1) = 10 warnings × 22 renders → ~200+ warnings.

---

## 4. Quan sát 401 lúc /auth/me trong stack trace

Stack trace user cung cấp có dòng `at (anonymous) authService.ts:74` và `authStore.ts:158` — đây là dòng `authService.getProfile()` được gọi từ `hydrate()`. Đó **không phải** một lỗi mới — chỉ là thứ tự thời gian: hydrate vẫn đang gọi `/auth/me` thì query lowStock cũng đang trả data và render dashboard. Hai chuyện không liên quan trực tiếp đến nhau, đã sửa ở patch trước (pre-check JWT exp).

---

## 5. Các phương án sửa

### Phương án A (KHUYẾN NGHỊ) — Sửa backend: trả `id` đúng nghĩa "row identifier"

**Ý tưởng:** giữ nguyên thiết kế hiện tại "1 row mỗi variant low-stock" (rất hữu ích — admin thấy được CHÍNH XÁC variant nào cần restock), chỉ đổi cho `id` là định danh duy nhất của row đó:
- Row product (không variant): `id = product.id` (giữ nguyên)
- Row variant: `id = variant.id` (sửa)
- Field `productId` luôn là product.id (cho navigation)
- Thêm field `variantId` (nullable) cho frontend nếu sau này cần điều hướng đến variant

**Diff dự kiến (~10 dòng backend):**
```ts
// inventoryService.ts:355-411 — sửa SQL + mapping
type RawAlert = {
  id: string;
  variantId: string | null;   // ← thêm
  ...
};

// Query A — product alerts: thêm dòng này vào SELECT
//   NULL::text as "variantId",

// Query B — variant alerts: thêm dòng này vào SELECT
//   v.id as "variantId",

// Mapping
return [...productAlerts, ...variantAlerts].map((r) => ({
  id: r.variantId ?? r.id,   // ← variant.id cho variant, product.id cho product
  productId: r.id,
  variantId: r.variantId,    // ← optional, expose cho frontend
  ...
}));
```

**Frontend (~2 dòng):**
- `src/services/adminService.ts:204` — thêm `variantId?: string | null` vào `InventoryItem`.
- AdminDashboard không cần đổi: `<div key={item.id}>` đã đúng (sẽ tự nhận key duy nhất từ backend).

**Ưu điểm:**
- Sửa đúng chỗ root cause (data shape).
- Không ảnh hưởng `getStockOverview` (endpoint khác, mỗi product 1 row, không chia variant).
- Không đổi ngữ nghĩa hiển thị: dashboard vẫn show 1 row mỗi variant low-stock.
- Mở đường cho future: nếu sau này muốn link sang trang variant detail thì có sẵn `variantId`.

**Nhược điểm:**
- "Phá vỡ contract cũ" của API về mặt ngữ nghĩa `id`: trước đây `id === productId`, giờ `id` có thể là variant.id. Nhưng:
  - Hiện tại chỉ dashboard dùng API này, dashboard không dùng `item.id` cho navigation.
  - Tên field `id` chuẩn hơn về mặt REST: định danh row, không phải định danh entity con.

**Tác động chéo (đã kiểm tra):**
- `AdminInventory.tsx`, `GrnProductBrowserDialog.tsx`, `BulkProductPickerDialog.tsx`, `ProductPickerCombobox.tsx` đều dùng `getInventory()` (endpoint `/inventory` — paginated overview, 1 row/product), KHÔNG dùng `/inventory/low-stock`. Không bị ảnh hưởng.
- `useLowStock` chỉ được dùng ở `AdminDashboard`. Sửa shape không break component nào khác.

---

### Phương án B — Sửa frontend (band-aid)

Đổi `key={item.id}` thành `key={`${item.productId}-${item.sku}`}` hoặc tương tự.

**Ưu điểm:** không đụng backend, sửa nhanh.

**Nhược điểm:**
- Chỉ giấu warning, không sửa root cause. Bất kỳ API consumer mới nào (admin app khác, mobile app, dashboard 3rd party) đều sẽ gặp lại.
- `item.id` mang ý nghĩa lỏng lẻo, không chuẩn REST.

**KHÔNG khuyến nghị.** Đây là bug logic dữ liệu, không phải bug render.

---

### Phương án C — Đổi ngữ nghĩa: 1 row mỗi product (gộp variant)

Nếu user muốn dashboard chỉ hiển thị 1 dòng cho mỗi sản phẩm (không tách variant), gộp tất cả variant low-stock thành 1 row tóm tắt.

**Ưu điểm:** danh sách ngắn gọn, không trùng key vì mỗi row = 1 product.

**Nhược điểm:**
- Mất chi tiết — admin không biết variant nào đang thấp tồn.
- Phải design thêm: variantInfo gộp như nào? Hiển thị "3 biến thể thấp tồn"? Nhiều thay đổi UI.

**Không khuyến nghị** trừ khi user muốn đổi UX.

---

## 6. Phương án được đề xuất

**Phương án A.** Đây là sửa minimal, đúng root cause, không thay đổi UX hiện tại, không ảnh hưởng các module khác.

### Files sẽ sửa
| File | Thay đổi |
|------|----------|
| `backend/src/services/inventoryService.ts` | Trong `getLowStockAlerts`: thêm `variantId` vào type + 2 SQL + mapping |
| `src/services/adminService.ts` | Thêm `variantId?: string \| null` vào interface `InventoryItem` |

Tổng: ~12 dòng thay đổi. Không migration DB. Không thư viện mới.

### Verification end-to-end

1. **Setup test data:** chọn 1 product có >= 2 variant với `stockQuantity <= minStockLevel`.
2. **Trước fix:** Mở `/quan-tri` → Console hiện duplicate-key warning với key = `<product.id>` đó.
3. **Sau fix:**
   - Mở `/quan-tri` → Console **sạch** (không còn warning).
   - Widget "Cảnh báo tồn kho thấp" hiển thị mỗi variant 1 dòng, có `variantInfo` đầy đủ ("Màu: Vàng, Kích cỡ: M" v.v.).
   - Network tab: response của `/inventory/low-stock` có field `variantId` ngoài `id` và `productId`.
4. **Regression checks:**
   - Trang `/quan-tri/kho-hang` (AdminInventory) hiển thị bình thường, không lỗi.
   - GRN dialog (chọn sản phẩm cho phiếu nhập) hoạt động bình thường.
5. **Lint + build:**
   - `npm run lint` (frontend) — pass.
   - `npm run build` (frontend) — pass.
   - Backend TS build — pass.

---

## 7. Câu hỏi cần xác nhận

Trước khi triển khai, mình cần user xác nhận:

1. **Có giữ thiết kế "1 row mỗi variant low-stock" không?** (Recommended: có — variant-level alert hữu ích cho restock decision)
2. **Có chấp nhận thay đổi ngữ nghĩa `InventoryItem.id` trong endpoint `/inventory/low-stock`?** (Hiện tại chỉ dashboard dùng → backward-compat không vấn đề)

Sau khi user confirm, mình triển khai Phương án A.
