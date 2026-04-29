# Phân tích bug: Material selection trên trang chi tiết — vòng lặp re-render vô hạn + state stale

> **Tham chiếu:**
> - Image 4 — Trang `/san-pham/lac-tay-bac-dinh-da-style-xmxmw060465`. Cả hai nút "Bạc" và "Vàng hồng" đều ở trạng thái không-được-chọn (không có border đậm).
> - Image 5 — Trang `/san-pham/day-chuyen-vang-lane-...`. Click "Vàng trắng" gây UI nhấp nháy giữa hai material, console phình 1490+ messages "Maximum update depth exceeded".
> - Log: `error-log/localhost-1777187742444.log` — stack trace chỉ thẳng vào `ProductInfo.tsx:35` và `ProductDetail.tsx:38`.

Hai bug có **cùng một root cause**: vòng lặp feedback giữa hai useEffect ngược chiều. Tùy vào timing và trạng thái cache mà React halt loop ở vị trí nào, user thấy biểu hiện khác nhau.

---

## 1. Hành vi mong muốn

- Khi mở trang chi tiết sản phẩm bất kỳ, **chất liệu đầu tiên** (theo `displayOrder`, `isActive=true`) được pre-select.
- Click sang chất liệu khác → highlight đổi sang chất liệu vừa click.
- Click không gây log error, không nhấp nháy, không spike CPU.
- Hành vi nhất quán giữa: hard load, SPA navigation tới fresh product, SPA navigation tới product đã được cache.

---

## 2. Root cause

`ProductInfo` lưu state material **bằng giá trị (value)** trong `useState`; `ProductDetail` lưu state material **bằng id** ở parent. Hai cái nối nhau bằng **hai useEffect đồng thời chạy ngược chiều**:

**`ProductInfo.tsx` (trước fix) — sync xuống từ controlled prop:**
```ts
useEffect(() => {
  if (controlledMaterialId === undefined) return;
  const newValue = controlledMaterialId ? idToValueMap.get(controlledMaterialId) ?? null : null;
  if (newValue !== selectedMaterial) setSelectedMaterial(newValue);
}, [controlledMaterialId, idToValueMap]);
```

**`ProductInfo.tsx` (trước fix) — notify ngược lên parent:**
```ts
useEffect(() => {
  if (!onMaterialChange) return;
  const id = selectedMaterial ? valueToIdMap.get(selectedMaterial) ?? null : null;
  onMaterialChange(id);
}, [selectedMaterial, onMaterialChange, valueToIdMap]);
```

### Trace mount Lane (parent state = null)

| Render | `selectedMaterial` (child) | `controlledMaterialId` (parent) | Effect A queue | Effect B queue |
|---|---|---|---|---|
| 1 | `"Yellow Gold"` (initial) | `null` | `setSelectedMaterial(null)` | `setSelectedMaterialId(yellowId)` |
| 2 | `null` | `yellowId` | `setSelectedMaterial("Yellow Gold")` | `setSelectedMaterialId(null)` |
| 3 | `"Yellow Gold"` | `null` | `setSelectedMaterial(null)` | `setSelectedMaterialId(yellowId)` |
| 4 | `null` | `yellowId` | … (lặp lại) |

→ React halt sau ~50 vòng → `Maximum update depth exceeded`. State settle ở render bất kỳ trong cycle:
- Halt ở render 1/3 → render thấy "Vàng" highlighted (giả-OK).
- Halt ở render 2/4 → render thấy không có gì highlighted (Image 4 bug).
- User click → kích lại loop với value mới → ping-pong giữa hai material (Image 5 bug).

**Hai useEffect mỗi cái giải quyết một mục tiêu hợp lý (sync xuống vs notify lên), nhưng vì cả hai đều `setState`, chúng tạo thành chu trình đóng kín không có điều kiện thoát.**

---

## 3. Vì sao yêu cầu của user hợp lý

Đây là behavior chuẩn của mọi e-commerce: trang chi tiết phải có **một** chất liệu được pre-select. Không có chất liệu nào được chọn = bug rõ ràng (UX mơ hồ). Click ping-pong = lỗi nghiêm trọng (CPU spike). Cả hai đều phải sửa triệt để chứ không patch.

---

## 4. Fix Đã Áp Dụng — Lift state lên parent (single source of truth)

**Thay đổi 1 — `src/components/product/ProductInfo.tsx`:**
- Bỏ `useState` cho `selectedMaterial`.
- Bỏ cả hai useEffect oscillating.
- Bỏ biến `initialMaterial`.
- Derive `selectedMaterial` (giá trị value) từ `controlledMaterialId` qua `idToValueMap`, fallback `materials[0]`:

```ts
const selectedMaterial: string | null = useMemo(() => {
  if (controlledMaterialId) {
    const fromMap = idToValueMap.get(controlledMaterialId);
    if (fromMap !== undefined) return fromMap;
  }
  return materials[0] ?? null;
}, [controlledMaterialId, idToValueMap, materials]);
```

- Button `onClick` gọi `onMaterialChange` thay vì `setSelectedMaterial`:

```tsx
onClick={() => {
  if (!onMaterialChange) return;
  onMaterialChange(valueToIdMap.get(m) ?? null);
}}
```

**Thay đổi 2 — `src/pages/ProductDetail.tsx`:** Thêm useEffect khởi tạo `selectedMaterialId` về material đầu tiên active mỗi khi `product?.id` đổi:

```ts
useEffect(() => {
  if (!product) return;
  const firstId = product.materials?.find((m) => m.isActive)?.id ?? null;
  setSelectedMaterialId(firstId);
}, [product?.id]);
```

### State flow một chiều (sau fix)

```
product loads / changes → parent useEffect → parent state = firstId
                                                  ↓
                                        ProductInfo derives value
                                                  ↓
                                         Render highlighted button
                                                  ↓
                                    User click → onMaterialChange(newId)
                                                  ↓
                                            parent state = newId
                                              (cycle ends here)
```

**Không có closed-loop. Không có khả năng oscillation.**

---

## 5. Tác động liên module

- [x] **`ProductImageGallery`:** chỉ đọc `selectedMaterialId` qua prop, không đổi. → Không sửa.
- [x] **Cart / Checkout:** `selectedVariant` và `variantAttributes` derived từ `selectedMaterial` value (vẫn đúng). → Không regression.
- [x] **Variant matching, size availability:** dùng `selectedMaterial` value (derived) → vẫn đúng.
- [x] **`MaterialSwatchRow`** (listing cards): component khác hoàn toàn, internal state riêng cho từng card. → Không liên quan.
- [x] **Backend / DB / API:** không động vào.

---

## 6. Verification (đã thực hiện sau fix)

1. **Hard load Lane** → "Vàng" highlighted, console **clean** (không còn "Maximum update depth").
2. **Click "Vàng trắng"** → highlight chuyển ngay sang "Vàng trắng", **không có nhấp nháy**, console clean.
3. **SPA navigate Lane → Lăc tay → Lane** → mỗi product có material đầu tiên highlighted, **không có "trống"**.
4. **Image gallery jump:** click chất liệu có ảnh tagged → ảnh chính nhảy đúng index.
5. **Lint + build:** `npm run lint`, `npm run build` pass (không thêm warning ở 2 file đã sửa).
