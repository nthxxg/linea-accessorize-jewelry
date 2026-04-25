# Phân tích lỗi: "Tên chất liệu đã tồn tại trong sản phẩm này" khi lưu sản phẩm vừa tạo qua QuickAdd

_Ngày tạo: 2026-04-24. Tác giả: Claude Code (Opus 4.7). Đối tượng đọc: sinh viên đồ án thương mại điện tử._

---

## 1. Bối cảnh & triệu chứng

**Kịch bản tái hiện (đúng thứ tự bạn đã mô tả):**

1. Staff vào **Kho hàng → Phiếu nhập hàng (GRN)** → bấm **"Tạo sản phẩm mới"** → mở `QuickAddProductDialog`.
2. Nhập: tên sản phẩm, danh mục, giá bán, giá nhập, SKU. Submit → sản phẩm được tạo ở trạng thái `DRAFT`, KHÔNG có chất liệu, KHÔNG có biến thể.
3. Staff tạo xong phiếu nhập → Admin duyệt phiếu nhập → tồn kho tăng.
4. Staff vào **Quản lý sản phẩm → Chỉnh sửa sản phẩm vừa tạo** để bổ sung mô tả, ảnh, chất liệu, biến thể.
5. Trên form sửa, staff thấy ô **"Chất liệu (tùy chọn)"** đã có sẵn 4 chip: **Vàng, Vàng trắng, Vàng hồng, Bạc** (mỗi chip có icon × và ✏️). Staff tưởng đó là "gợi ý" → bấm chọn **Vàng trắng**.
6. Staff sang tab **Biến thể & Giá**, tạo biến thể (ví dụ biến thể theo Size + Material "White Gold").
7. Staff bấm **Lưu nháp** (hoặc **Lưu & Gửi duyệt**) → nhận 2 thông báo đỏ:
   - Text đỏ cạnh nút Lưu: `Lưu sản phẩm thất bại. Vui lòng thử lại.`
   - Toast: **`Tên chất liệu đã tồn tại trong sản phẩm này`**

**Mong đợi của bạn:** Lưu thành công, không có chip "gợi ý" gây nhiễu.

**Đồng thời bạn đặt câu hỏi:** "Đáng lý các gợi ý hardcode dữ liệu liên quan tới chất liệu và size phải bị bỏ đi rồi chứ?" — hàm ý bạn nhớ có một kế hoạch trước đây đã định bỏ các preset hardcode, nhưng dường như chưa làm xong.

---

## 2. Luồng nghiệp vụ đúng (bạn muốn thế nào?)

Trước khi phân tích code, ta thống nhất **lần cuối** hành vi đúng (để Claude và bạn cùng nhìn một đích):

- Khi tạo sản phẩm nhanh qua GRN, sản phẩm được tạo ở trạng thái `DRAFT` với dữ liệu tối thiểu. Chất liệu và biến thể phải trống — đúng như hiện tại. ✅
- Khi admin duyệt GRN, tồn kho tăng. Không được tự động thêm chất liệu vào sản phẩm. ✅ (hiện tại đã đúng)
- Khi staff mở form sửa của sản phẩm này, ô "Chất liệu" phải hiển thị **đúng những gì đang thực sự được lưu trong DB cho sản phẩm này**. Nếu DB trống thì ô phải **trống**, không hiện 4 chip giả.
- Muốn thêm chất liệu → hoặc bấm nút **"+ Thêm chất liệu"** để tự nhập (Vàng 14K, Vàng 18K, Bạc 925, Thép không gỉ…), hoặc (tuỳ chọn) chọn nhanh từ một list gợi ý rõ ràng, có khả năng phân biệt với phần "đã chọn".
- Khi bấm **Lưu / Lưu & Gửi duyệt**, form phải lưu thành công dù người dùng có thao tác nhanh (click chip rồi qua tab khác tạo biến thể rồi quay lại lưu).

---

## 3. Phân tích luồng hiện tại (tại sao lỗi xảy ra)

### 3.1. Nguồn của 4 chip hiển thị trên form sửa

Có một **hằng số hardcoded ở frontend** (`src/constants/materials.ts:1-6`):

```ts
export const MATERIAL_OPTIONS = [
  { value: "Yellow Gold", label: "Vàng",       color: "#D4AF37" },
  { value: "White Gold",  label: "Vàng trắng", color: "#E5E4E2" },
  { value: "Rose Gold",   label: "Vàng hồng",  color: "#B76E79" },
  { value: "Silver",      label: "Bạc",        color: "#AAA9AD" },
] as const;
```

Trong `src/pages/admin/AdminProductForm.tsx:152-168`, biến `materialOptions` có một **nhánh fallback** hiển thị 4 chip này NHƯ THỂ chúng là chất liệu của sản phẩm:

```ts
const materialOptions: Material[] = isEdit
  ? (apiMaterials.length > 0
      ? apiMaterials                         // (A) đã có record trong DB → hiển thị cái đó
      : variantDerivedMaterials.length > 0
        ? variantDerivedMaterials            // (B) suy ra từ variant attributes
        : MATERIAL_OPTIONS.map((m) => ({     // (C) ⚠️ FALLBACK — hiển thị 4 chip cứng
            id: m.value, productId: id || "",
            value: m.value, label: m.label, colorHex: m.color,
            displayOrder: 0, isActive: true,
            createdAt: "", updatedAt: "",
          })))
  : localMaterials;
```

→ Với sản phẩm vừa tạo qua QuickAdd (DB rỗng, không variant), nhánh (C) chạy → **4 chip giả xuất hiện** dù không được lưu trong DB.

### 3.2. Click chip → biến đổi state `materials` cục bộ

`AdminProductForm.tsx:603-608`:
```tsx
onClick={() =>
  setMaterials((prev) =>
    prev.includes(opt.value)
      ? prev.filter((v) => v !== opt.value)
      : [...prev, opt.value],
  )
}
```

→ Click "Vàng trắng" → `materials` state = `["White Gold"]` (chỉ thêm vào state React, chưa gọi API).

### 3.3. Tạo biến thể → backend lặng lẽ tự thêm Material record

Khi bạn vào tab **Biến thể & Giá** và tạo biến thể có trục "Material", hàm `generateVariants` ở backend (`backend/src/services/variantService.ts:299-312`) sẽ **tự động `createMany` Material record** với `skipDuplicates: true`:

```ts
const materialValues = axes['Material'] ?? [];
if (materialValues.length > 0) {
  await tx.material.createMany({
    data: materialValues.map((value, i) => ({
      productId, value,
      label: MATERIAL_DEFAULTS[value]?.label ?? value,
      colorHex: MATERIAL_DEFAULTS[value]?.colorHex ?? null,
      displayOrder: i,
    })),
    skipDuplicates: true,
  });
}
```

→ Giờ DB đã có `Material { productId, value:"White Gold" }`.

### 3.4. Hook `useGenerateVariants` KHÔNG invalidate cache `materials`

`src/hooks/useAdminQueries.ts:214-225` — `onSuccess` chỉ invalidate `admin/variants`, `admin/product`, `admin/products`. **KHÔNG invalidate `['materials']`.**

→ `useMaterials(id)` (dùng key `['materials', productId, active]`) giữ nguyên kết quả cũ = `[]`. Biến `apiMaterials` trong form vẫn là mảng rỗng.

### 3.5. Bấm Lưu → loop tạo Material — đụng unique constraint

`AdminProductForm.tsx:441-456`:
```ts
if (isEdit && id) {
  for (const value of materials) {             // materials = ["White Gold"]
    const existsInApi = apiMaterials.some((m) => m.value === value);  // false (cache cũ)
    if (!existsInApi) {
      await createMaterialMut.mutateAsync({     // gọi POST /api/materials
        productId: id, value,
        label: constant?.label ?? value,
        colorHex: constant?.color ?? null,
        displayOrder: MATERIAL_OPTIONS.findIndex((m) => m.value === value),
      });
    }
  }
  await updateProduct.mutateAsync(...);
}
```

Backend `materialService.ts:13-22`:
```ts
const existing = await prisma.material.findUnique({
  where: { productId_value: { productId: data.productId, value: data.value } },
});
if (existing) throw ApiError.badRequest('Tên chất liệu đã tồn tại trong sản phẩm này');
```

→ **Record đã tồn tại do bước 3.3 → throw → toast đỏ xuất hiện → cả lệnh `updateProduct` phía sau cũng không chạy → người dùng thấy "Lưu sản phẩm thất bại".**

### 3.6. DB ràng buộc (schema)

`backend/prisma/schema.prisma:120-135` — model `Material` có:
```prisma
@@unique([productId, value])
```
Ràng buộc này đúng về mặt dữ liệu (không cho trùng tên chất liệu trong cùng 1 sản phẩm). **Backend không sai**, nhưng frontend đang tạo ra tình huống trùng không đáng có.

---

## 4. Các nguyên nhân gốc (root cause) theo thứ tự ảnh hưởng

| # | Nguyên nhân | File & dòng | Mức độ |
|---|-------------|-------------|--------|
| **R1** | Fallback render `MATERIAL_OPTIONS` giả thành chất liệu của sản phẩm → người dùng tưởng đã chọn/gợi ý, click vào gây duplicate với backend tự-insert khi tạo biến thể | `AdminProductForm.tsx:152-168` | Cao — là gốc bug UX |
| **R2** | `useGenerateVariants` không invalidate cache `['materials']` → `apiMaterials` lỗi thời ngay sau khi sinh biến thể | `useAdminQueries.ts:214-225` | Cao — là gốc bug kỹ thuật |
| **R3** | Flow Lưu gọi `createMaterial` trong vòng lặp với kiểm tra duplicate dựa vào cache cũ, không có try/catch cho lỗi duplicate | `AdminProductForm.tsx:441-456` | Cao — biến lỗi tạm thành lỗi chặn toàn bộ save |
| **R4** | Hai nguồn tạo Material song song (frontend click + backend `generateVariants.createMany`) không đồng bộ ý niệm | `AdminProductForm.tsx` + `variantService.ts:299-312` | Vừa — kiến trúc hơi lộn xộn |
| **R5** | Tương tự ở Size — `SIZE_PRESETS` trong `src/constants/sizes.ts` cũng được VariantManager dùng như preset. Hiện tại chưa gây crash, nhưng có cùng tính chất "hardcode gợi ý" mà bạn muốn rà soát | `VariantManager.tsx:46, 409-415` | Thấp — chưa crash, nhưng UX cần thống nhất |

---

## 5. Các edge cases liên quan

1. **Người dùng click chip rồi bấm Lưu ngay (chưa tạo biến thể):** Vẫn an toàn — `apiMaterials=[]`, `createMaterial` tạo lần đầu OK. Lưu thành công.
2. **Người dùng bấm Lưu 2 lần liên tiếp (double-click):** Lần 1 thành công; nếu cache chưa kịp invalidate, lần 2 sẽ duplicate → cùng lỗi. Cần làm nút Lưu idempotent/disabled khi `uploading`.
3. **Người dùng thao tác: click chip → đổi status → bấm Lưu:** Không có variant sinh ra → OK.
4. **Người dùng đã có 1 chất liệu trong DB, click thêm 1 chất liệu khác rồi Lưu:** Loop tạo chất liệu mới bỏ qua cái đã tồn tại (đúng). OK — với điều kiện cache không lỗi thời.
5. **Người dùng xoá chất liệu (bấm ×):** Mở dialog confirm xoá → OK. Không liên quan bug này.
6. **Người dùng sửa nhãn chất liệu (bấm ✏️):** Mở dialog sửa. Nếu đổi `value` sang tên đã có → cũng gặp `Tên chất liệu đã tồn tại`. Đúng logic, không phải bug.
7. **Người dùng dùng Size Preset trong VariantManager:** Chọn preset → danh sách size hiện ra. Hiện tại chưa thấy duplicate error tương tự, vì Size không có model riêng mà gắn vào variant attributes. Nhưng cùng triết lý UX "hardcode preset" → cần đánh giá sau khi fix Material.

---

## 6. Brainstorm các giải pháp

### Phương án A — Vá tối thiểu (chỉ fix lỗi, không đụng UX)

- **A1.** Thêm invalidate `['materials']` vào `useGenerateVariants.onSuccess`.
- **A2.** Bọc từng `createMaterialMut.mutateAsync` trong try/catch. Nếu lỗi là `"Tên chất liệu đã tồn tại"` → nuốt lỗi, tiếp tục.
- **A3.** Không đụng tới fallback render.

✅ Pros: 2 dòng code, fix ngay.
❌ Cons: Không giải quyết gốc UX — 4 chip hardcode vẫn gây hiểu nhầm. Người khác vẫn mắc cùng lỗi nhận thức.

### Phương án B — Bỏ hardcode fallback + rõ ràng UX "Gợi ý" vs "Đã chọn" (khuyến nghị)

- **B1.** Xoá nhánh fallback `MATERIAL_OPTIONS.map(...)` trong `materialOptions` (`AdminProductForm.tsx:157-167`). Khi DB rỗng và không có variant, ô "Chất liệu" sẽ trống (đúng thực tế).
- **B2.** Dưới ô "Đã chọn" hiển thị thêm một hàng **"Gợi ý phổ biến"** (tiêu đề rõ ràng, dashed border, màu muted) hiển thị các chất liệu trong `MATERIAL_OPTIONS` **nhưng đã lọc bỏ những giá trị đã có trong `apiMaterials`**. Bấm vào một gợi ý → gọi `createMaterialMut` ngay tức thì → chip nhảy sang hàng "Đã chọn" sau khi cache invalidate.
- **B3.** Thêm invalidate `['materials']` vào `useGenerateVariants.onSuccess` (giữ lại A1).
- **B4.** Bỏ vòng lặp create-material ở save handler (dòng 443-455). Materials được quản lý qua tương tác trực tiếp (click gợi ý / nút +Thêm / pencil / ×) chứ không gộp vào payload của `updateProduct`. Nếu click gợi ý đã tạo record thì khi Lưu chỉ cần gọi `updateProduct` — không lặp, không duplicate, không stale.
- **B5.** Nếu `createMaterialMut` vẫn lỗi duplicate (do race hiếm gặp), bọc try/catch nuốt đúng 1 loại lỗi đó.
- **B6.** `QuickAddProductDialog` giữ nguyên (không gửi materials), đúng thiết kế.

✅ Pros: Giải quyết gốc UX + gốc kỹ thuật. Sạch, truyền đạt đúng ý nghĩa "thứ bạn thấy = thứ trong DB".
✅ Đáp đúng ý người dùng ("các gợi ý hardcode phải bỏ đi rồi chứ" — ta không bỏ hoàn toàn, chỉ làm chúng rõ ràng là gợi ý).
❌ Cons: Thay đổi cấu trúc form 1 chút, cần test lại chức năng thêm/sửa/xoá chất liệu.

### Phương án C — Bỏ hẳn hardcode, làm master data ở backend

- Dời `MATERIAL_OPTIONS` thành bảng DB `MaterialPreset` (id, value, label, colorHex).
- Tạo endpoint `GET /api/material-presets` public (hoặc admin).
- Frontend fetch presets khi mở form, hiển thị như phương án B.
- Admin có thể quản lý presets ở một trang riêng.

✅ Pros: Kiến trúc chuẩn master data. Mở rộng dễ (thêm "Platinum", "Titanium").
❌ Cons: Phạm vi lớn hơn, phải làm migration, seed, trang quản lý, trong khi đồ án đang cần nộp. Giữ lại ý tưởng này cho giai đoạn sau.

---

## 7. Đề xuất chọn **Phương án B** — chi tiết kế hoạch

### 7.1. Phạm vi

| Lớp | File | Thay đổi |
|------|------|---------|
| Frontend — form state | `src/pages/admin/AdminProductForm.tsx` | Xoá nhánh fallback `MATERIAL_OPTIONS.map(...)` tại dòng 157-167; tách `materialOptions` thành 2 danh sách `selectedMaterials` (từ `apiMaterials`/`variantDerivedMaterials`) và `suggestedMaterials` (từ `MATERIAL_OPTIONS` đã lọc trùng); thay vòng lặp save dòng 443-455 bằng không-làm-gì (materials đã được lưu lúc click) + wrap `createMaterialMut` với try/catch nuốt lỗi duplicate |
| Frontend — UI chips | `src/pages/admin/AdminProductForm.tsx` | Render 2 hàng chip tách biệt với tiêu đề nhỏ "Đã chọn" và "Gợi ý phổ biến". Click gợi ý → `createMaterialMut.mutateAsync(...)` trực tiếp, đợi xong mới enable lại chip. |
| Frontend — cache | `src/hooks/useAdminQueries.ts` | Thêm `qc.invalidateQueries({ queryKey: ['materials'] })` vào `useGenerateVariants.onSuccess` (dòng 219-223) |
| Backend | _(không đổi)_ | Không cần sửa — ràng buộc unique và lỗi trả về đang đúng |
| DB | _(không đổi)_ | Không cần migration |

### 7.2. Thiết kế UI chi tiết (lớp `AdminProductForm.tsx`)

```
Chất liệu (tùy chọn)
┌─ Đã chọn ─────────────────────────────────────────────┐
│  [● Vàng trắng ✏ ×]  [● Vàng hồng ✏ ×]                 │   ← từ apiMaterials (hoặc variantDerivedMaterials)
└────────────────────────────────────────────────────────┘
Gợi ý phổ biến (click để thêm):
[○ Vàng]   [○ Bạc]                                         ← MATERIAL_OPTIONS lọc bỏ những giá trị đã "Đã chọn"

[+ Thêm chất liệu khác]                                     ← mở dialog tự nhập
```

- Phần "Đã chọn" **rỗng** = không hiện hàng nào (không giả).
- Phần "Gợi ý" **rỗng** (vì đã chọn hết 4 preset) → ẩn hàng gợi ý.
- Khi click gợi ý → disable chip đó, gọi API, sau `onSuccess` thì chip sẽ xuất hiện bên "Đã chọn" nhờ cache invalidate.

### 7.3. Hành vi khi Lưu nháp / Lưu & Gửi duyệt

- Không còn vòng lặp tạo materials ở save handler.
- Chỉ gọi `updateProduct.mutateAsync({ id, payload, imageFiles })`.
- `payload` KHÔNG chứa trường `materials` — materials đã được lưu bất đồng bộ ở các lần click chip trước.
- Nếu người dùng click gợi ý ngay trước khi bấm Lưu, chờ `createMaterialMut` kết thúc (đã có `.mutateAsync` trả Promise → await).

### 7.4. Xử lý race condition với variant generation

- Sau khi `useGenerateVariants` chạy xong, cache `['materials']` được invalidate → `useMaterials` refetch → `apiMaterials` cập nhật → hàng "Đã chọn" tự thêm các chất liệu do backend sinh ra từ variants.
- Hàng "Gợi ý" tự lọc bỏ những giá trị đó → không còn chip trùng để click nhầm.

### 7.5. try/catch an toàn cho click gợi ý

Dù đã lọc trùng ở UI, vẫn có thể có race (2 tab, double-click). Bọc:

```ts
const addSuggestion = async (value: string) => {
  const preset = MATERIAL_OPTIONS.find(m => m.value === value)!;
  try {
    await createMaterialMut.mutateAsync({
      productId: id!, value,
      label: preset.label, colorHex: preset.color,
      displayOrder: apiMaterials.length,
    });
  } catch (err) {
    // Nếu trùng, có nghĩa là đã tồn tại rồi → toast info nhẹ, không coi là lỗi
    const msg = getErrorMessage(err);
    if (msg.includes("đã tồn tại")) {
      toast.info("Chất liệu đã được thêm");
    } else {
      toast.error(msg);
    }
  }
};
```

### 7.6. Vấn đề Size (R5) — đề xuất **tạm hoãn**

Không sửa trong scope bug này. Đánh dấu TODO để làm riêng một round sau:
- Đánh giá lại `SIZE_PRESETS` khi xử lý biến thể có trục Size.
- Áp dụng cùng nguyên tắc: preset là gợi ý nhanh, không phải "đã chọn" giả.

**Lý do hoãn:** Hiện tại Size preset không gây lỗi chặn save, chỉ là UX. Để tập trung fix đúng bug, sẽ ghi chú ở docs để tiếp tục ở PR sau.

---

## 8. Kế hoạch thực thi (nếu bạn duyệt Phương án B)

### Bước 1 — Cập nhật cache invalidation sau khi sinh biến thể
**File:** `src/hooks/useAdminQueries.ts:214-225`
Thêm `qc.invalidateQueries({ queryKey: ['materials'] })` vào `onSuccess` của `useGenerateVariants`.

### Bước 2 — Refactor `AdminProductForm.tsx`
1. Xoá nhánh `MATERIAL_OPTIONS.map(...)` fallback (dòng 157-167).
2. Đổi `materialOptions` thành logic "đã chọn":
   ```ts
   const selectedMaterials: Material[] = apiMaterials.length > 0
     ? apiMaterials
     : variantDerivedMaterials;
   ```
3. Thêm biến mới `suggestedMaterials`:
   ```ts
   const suggestedMaterials = MATERIAL_OPTIONS.filter(
     opt => !selectedMaterials.some(m => m.value === opt.value)
   );
   ```
4. Đổi block render (dòng 589-640) thành 2 hàng tách biệt, mỗi hàng có tiêu đề nhỏ.
5. Click chip gợi ý → gọi `addSuggestion(opt.value)` async (định nghĩa như 7.5).
6. Xoá vòng lặp tạo material ở save handler (dòng 441-455). Chỉ giữ `updateProduct.mutateAsync(...)`.

### Bước 3 — Đảm bảo `useEffect` populate đúng
Dòng 187-232 hiện đã đọc từ `product.materials` rồi gán vào state `materials`. Vì state này không còn được dùng để "tạo mới material lúc save", có thể giữ nó hoặc đơn giản hoá:
- Thực ra state `materials` không còn cần thiết ở chế độ edit — hàng "Đã chọn" render trực tiếp từ `selectedMaterials` (API).
- Tuy nhiên, chế độ `isEdit=false` (tạo mới) vẫn cần `materials` state để đính kèm vào payload `createProduct` (dòng 427-438). Giữ state này cho create-mode; ở edit-mode chỉ không dùng vào save.

### Bước 4 — Kiểm thử

1. **Kịch bản tái hiện gốc (kịch bản của bạn):**
   - Tạo sản phẩm qua GRN QuickAdd.
   - Admin duyệt GRN.
   - Vào sửa sản phẩm → KHÔNG thấy 4 chip giả, ô "Đã chọn" trống, hàng "Gợi ý" hiện 4 preset.
   - Click "Vàng trắng" gợi ý → chip nhảy sang "Đã chọn" + gợi ý mất "Vàng trắng".
   - Sang tab Biến thể → tạo biến thể `Size 14 × Material White Gold`, `Size 15 × Material White Gold`.
   - Sau khi lưu biến thể, quay lại tab Thông tin cơ bản → "Đã chọn" vẫn đúng 1 chip "Vàng trắng".
   - Bấm Lưu nháp → **thành công**.
   - Bấm Lưu & Gửi duyệt → **thành công** (chuyển sang status PENDING_APPROVAL).

2. **Trường hợp không có biến thể:** tạo sản phẩm mới qua QuickAdd → vào sửa → click 2 gợi ý → Lưu → OK.

3. **Trường hợp sản phẩm seed (đã có 3 materials):** mở form → "Đã chọn" hiện 3 chip từ DB, "Gợi ý" hiện "Bạc" (đã lọc 3 preset trùng).

4. **Trường hợp race (double-click gợi ý):** lần đầu thành công, lần 2 hiện toast info "Đã được thêm", không chặn save.

5. **Trường hợp lỗi mạng:** click gợi ý → fail → toast error → chip không nhảy, trạng thái DB nguyên vẹn.

### Bước 5 — Regression test
- Edit sản phẩm cũ (seed) → thêm/bớt/sửa chất liệu vẫn hoạt động.
- Xoá chất liệu đang được biến thể dùng → backend vẫn cascade xoá variant (logic ở `materialService.ts:54-81` không đổi).

### Bước 6 — Lint + typecheck
`npm run lint` (chỉ file thay đổi) + `npx tsc --noEmit` frontend.

---

## 9. Những cái sẽ KHÔNG làm (để rõ phạm vi)

- Không sửa backend `materialService`, `variantService`, hay `productService`.
- Không migration DB.
- Không sửa Size preset (R5) — để round sau.
- Không đổi `QuickAddProductDialog` (vẫn không gửi materials — đúng thiết kế).
- Không thay `MATERIAL_OPTIONS` thành data server-driven (phương án C) — để round sau.

---

## 10. Rủi ro & trade-offs

- **Mất tiện lợi tạm thời:** Sau khi xoá fallback, sản phẩm quick-add sẽ hiện ô chất liệu trống. Đổi lại là trung thực (thứ thấy = thứ có). Đây là điều bạn mong muốn theo mô tả.
- **Thay đổi hành vi Save:** Không gộp create-material vào flow Save → nếu người dùng quen pattern "chọn rồi Lưu mới có hiệu lực", có thể bỡ ngỡ. Giải pháp: UI hiển thị chip ngay khi click → cảm nhận tức thì.
- **Chặt chẽ hơn nhưng cần test kỹ:** Cần kiểm tra mọi flow admin về material (add via gợi ý, add via dialog +Thêm, edit pencil, delete ×).

---

## 11. Bạn cần quyết định gì trước khi tui code?

1. **Chọn Phương án A (vá tối thiểu 2-3 dòng) hay B (khuyến nghị) hay C (master data, làm sau)?**
2. Nếu chọn B: có muốn hiển thị tiêu đề **"Đã chọn" / "Gợi ý phổ biến"** như thiết kế ở mục 7.2, hay tuỳ biến khác (ví dụ chỉ hiện gợi ý khi user bấm nút "Xem gợi ý")?
3. Có muốn cùng round này fix luôn Size preset (R5) không, hay để sau?

Sau khi bạn trả lời, tui sẽ triển khai đúng theo các bước ở mục 8.

---

**Tham chiếu file & dòng (dùng cho phiên thực thi):**
- `src/constants/materials.ts:1-30` — preset hardcode
- `src/constants/sizes.ts:1-35` — size preset (để round sau)
- `src/pages/admin/AdminProductForm.tsx:115-168` — state materials & fallback
- `src/pages/admin/AdminProductForm.tsx:186-232` — populate effect
- `src/pages/admin/AdminProductForm.tsx:441-456` — save loop (sẽ bị xoá)
- `src/pages/admin/AdminProductForm.tsx:584-649` — render chips
- `src/hooks/useAdminQueries.ts:214-225` — useGenerateVariants (cần invalidate thêm)
- `src/hooks/useAdminQueries.ts:624-661` — hooks material
- `backend/src/services/materialService.ts:5-45` — nguồn error message
- `backend/src/services/variantService.ts:299-312` — auto-insert material khi generate variants
- `backend/prisma/schema.prisma:120-135` — model Material + unique constraint
