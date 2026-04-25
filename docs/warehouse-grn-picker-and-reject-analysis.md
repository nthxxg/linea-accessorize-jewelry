# Cải thiện Module Kho — Product Picker & Luồng duyệt Phiếu nhập (GRN)

> Route: `/quan-tri/kho-hang` — Tab "Phiếu nhập hàng (GRN)"
>
> Phạm vi: 2 cải tiến mới phát sinh trong lần kiểm thử thủ công, **bổ sung** cho kế hoạch đang triển khai dở ở `docs/warehouse-grn-improvements.md` (tách role ADMIN/STAFF, thêm "Người duyệt"). Tài liệu này KHÔNG ghi đè kế hoạch cũ.

---

## 1. Bối cảnh (Context)

Trong lần kiểm thử thủ công module Kho, user phát hiện thêm 2 vấn đề:

1. **UX của bước chọn sản phẩm khi tạo phiếu nhập quá sơ sài** — dropdown nhỏ, hiện rất ít thông tin (chỉ tên + SKU + tồn), khó dùng khi shop đông sản phẩm. User muốn giống trang **Sản phẩm** (route `/quan-tri/san-pham`) — danh sách đầy đủ kèm **ảnh, danh mục, giá, tồn, trạng thái**, có bộ lọc và phân trang.
   - Quan trọng: picker phải thấy sản phẩm ở **cả 3 trạng thái** ACTIVE + INACTIVE + DRAFT (loại trừ DELETED), lý do: nhập kho theo nghiệp vụ thực tế thường phát sinh cho **sản phẩm mới chưa public** (còn DRAFT/INACTIVE) — ví dụ bộ sưu tập sắp tung, nhập hàng trước rồi mới đẩy ACTIVE.

2. **Nghi ngờ logic nghiệp vụ: tạo phiếu nhập có cộng trực tiếp vào `stockQuantity` hay không?** — User nghĩ rằng khi tạo GRN, tồn kho bị cập nhật ngay; muốn có **bước duyệt** trước khi tồn kho thay đổi.
   - **Phát hiện sau khi rà code**: backend **đã có** gate duyệt. Tạo GRN chỉ đẻ bản ghi trạng thái `DRAFT`, **không** động vào `stockQuantity`. Chỉ khi `PUT /grn/:id/confirm` (hiện ADMIN-only theo kế hoạch cũ) thì mới cộng tồn kho. Vấn đề thực sự nằm ở UX không làm rõ điều này + thiếu đường thoát "từ chối phiếu" (REJECTED) cho Admin.

**Mục tiêu của tài liệu này:**
- Làm rõ hiểu nhầm ở vấn đề #2 bằng sơ đồ luồng thực tế từ code.
- Đề xuất redesign product picker cho GRN (vấn đề #1).
- Đề xuất cải tiến UX + (tuỳ chọn) mở rộng state machine cho luồng duyệt (vấn đề #2).
- Liệt kê trade-offs, edge cases, cross-module impact để user review trước khi code.

---

## 2. Kết quả rà soát code (grounding)

### 2.1 Product picker hiện tại

| Thành phần | File | Dòng | Ghi chú |
|---|---|---|---|
| Combobox inline trong form | `src/components/admin/ProductPickerCombobox.tsx` | 19-81 | Popover + Command (shadcn). Hiện ảnh rất nhỏ, tên, SKU, tồn. |
| Dialog "Chọn nhiều" | `src/components/admin/BulkProductPickerDialog.tsx` | 21-126 | Bảng 4 cột (check / Sản phẩm / SKU / Tồn), có checkbox "Hiển thị sản phẩm Nháp". |
| Nút "+ Tạo sản phẩm mới" | `src/components/admin/QuickAddProductDialog.tsx` | — | Form rút gọn tạo sản phẩm inline. |
| Hook fetch | `src/hooks/useAdminQueries.ts` | 354-365 (`useGrnProductPicker`) | Gọi `adminService.getInventory({ limit: 500, status: includeDraft ? 'ACTIVE,DRAFT' : 'ACTIVE' })`. **Không** bao gồm INACTIVE. |
| Endpoint backend | `adminService.getInventory` | — | Trả list inventory items (productId, productName, sku, stockQuantity, hasVariants, ...). |

**Lỗ hổng so với yêu cầu user:**
- Thiếu **INACTIVE** trong filter (chỉ có ACTIVE, hoặc ACTIVE + DRAFT nếu tick checkbox).
- Thiếu cột **ảnh**, **danh mục**, **giá**, **chip trạng thái**.
- Không có phân trang chuẩn (dùng `limit: 500` cứng — tải nhiều + không scale nếu shop > 500 SKU).
- Không có filter theo danh mục.

### 2.2 Trang tham chiếu `AdminProducts`

- File: `src/pages/admin/AdminProducts.tsx`
- Columns: Ảnh · Sản phẩm/Tên · Danh mục · Giá · Tồn kho · Trạng thái · Thao tác
- Filters: Search · Dropdown danh mục · Dropdown trạng thái (`Tất cả trạng thái` / ACTIVE / INACTIVE / DRAFT / PENDING / OUT_OF_STOCK)
- Hook: `useAdminProducts` — có pagination, sort, search, categoryId, status.

→ **Kiến trúc có sẵn để tái dùng**: hook `useAdminProducts` + các shadcn primitives Table/Badge. Chỉ cần bọc trong dialog hoặc panel mới cho GRN.

### 2.3 Luồng GRN hiện tại (BACKEND — sự thật về "direct stock update")

Sơ đồ thực tế (đã đối chiếu source):

```
┌────────── CREATE (POST /grn) ──────────┐      ┌──── CONFIRM (PUT /grn/:id/confirm) ────┐
│                                         │      │                                         │
│ grnController.create                    │      │ grnController.confirm                   │
│   → grnService.createGrn                │      │   → grnService.confirmGrn               │
│        (grnService.ts:32-100)           │      │        (grnService.ts:196-252)          │
│                                         │      │                                         │
│ Việc thực hiện trong transaction:       │      │ Việc thực hiện trong transaction:       │
│  1. Validate supplier + items           │      │  1. Load GRN (status phải = DRAFT)      │
│  2. Gen grnCode unique                  │      │  2. For each item:                      │
│  3. Insert GoodsReceiptNote             │      │     - variant.stockQuantity += qty      │
│     status = 'DRAFT'   ← KHÔNG cộng tồn │      │       → rollupProductStock (parent)     │
│  4. Insert GoodsReceiptNoteItems        │      │     - HOẶC product.stockQuantity += qty │
│                                         │      │     - Insert InventoryTransaction       │
│ ⇒ stockQuantity KHÔNG đổi               │      │       (type = 'IMPORT')                 │
│                                         │      │  3. Update GRN: status='CONFIRMED',    │
│                                         │      │     confirmedAt, confirmedById          │
│                                         │      │                                         │
│                                         │      │ ⇒ stockQuantity cộng dồn TẠI đây        │
└─────────────────────────────────────────┘      └─────────────────────────────────────────┘
```

**Kết luận:** user **hiểu nhầm** — backend đã có bước duyệt. Nhưng nhận xét "UX không rõ" là **chính xác**: toast tạo phiếu chỉ ghi "Tạo phiếu nhập hàng thành công", không báo "tồn kho chưa thay đổi, chờ Admin duyệt".

### 2.4 Trạng thái hiện tại của state machine

| Enum `GrnStatus` | Nghĩa | Trigger |
|---|---|---|
| `DRAFT` | Vừa tạo, chưa duyệt, tồn kho chưa đổi | POST /grn |
| `CONFIRMED` | Đã duyệt, tồn kho đã cộng | PUT /grn/:id/confirm |

**Thiếu:**
- Trạng thái **REJECTED** — Admin phát hiện phiếu sai (sai số lượng, sai NCC, chứng từ không khớp) thì hiện chỉ có thể **xoá**. Xoá làm mất dấu vết audit → nên lưu lại lịch sử reject.
- Field **lý do từ chối** (`rejectedReason`) để Admin ghi chú khi reject.
- Audit log cho mỗi transition (hiện chỉ middleware `auditLogger` tự động log HTTP — nhưng log đó không chứa context nghiệp vụ).

---

## 3. Đề xuất Giải pháp

### PHẦN A — Redesign Product Picker cho GRN (Vấn đề #1)

**Quyết định thiết kế:** thay `BulkProductPickerDialog` hiện tại bằng một **dialog full list** mô phỏng 90% UI của trang `AdminProducts`, giữ UX chọn nhanh 1 sản phẩm (combobox inline) làm lối tắt.

#### A.1 Cấu trúc UX đề xuất

Trong tab "Phiếu nhập hàng (GRN)", khu vực "Sản phẩm" có 3 nút/hành động:

```
┌─ Sản phẩm ─────────────────────────────────────────────────────────────────┐
│ [🔍 Gõ tên sản phẩm để tìm nhanh...]  [📋 Duyệt danh sách]  [+ Tạo mới]   │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Gõ nhanh**: giữ nguyên `ProductPickerCombobox` hiện có — cho trường hợp staff biết rõ tên/SKU, muốn thêm 1 sản phẩm trong 2 giây.
- **📋 Duyệt danh sách** (thay nút "Chọn nhiều" hiện tại, đổi nhãn cho đúng ngữ nghĩa): mở dialog full list.
- **+ Tạo mới**: giữ nguyên.

#### A.2 Dialog "Duyệt danh sách sản phẩm"

Layout dialog (rộng `max-w-5xl`, cao `h-[85vh]`, flex column):

```
┌─ Chọn sản phẩm để thêm vào phiếu nhập ────────────────────────────── [x] ┐
│                                                                            │
│  [🔍 Tìm theo tên/SKU...]  [Danh mục ▾]  [Trạng thái ▾]  Đã chọn: 3       │
│                                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │ ☐  Ảnh   Sản phẩm/Tên           Danh mục   Giá       Tồn   Trạng thái│ │
│  ├──────────────────────────────────────────────────────────────────────┤ │
│  │ ☑  🖼️   Bông tai Bạc XM00K...   Bông Tai   ₫799,000   12  🟢 ACTIVE │ │
│  │    slug: bong-tai-bac-dinh-da-silver-hinh-ngoi-sao-xm00k000102          │
│  ├──────────────────────────────────────────────────────────────────────┤ │
│  │ ☐  🖼️   Bông tai Vàng 1234567    Bông Tai   ₫3,390,000  10  🟡 NHÁP  │ │
│  │    slug: bong-tai-vang-1234567                                          │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                                                            │
│  Hiển thị 1-10 trong 23 kết quả                        [< 1 2 3 >]         │
│                                                                            │
│                          [Huỷ]         [Thêm 3 sản phẩm đã chọn]           │
└────────────────────────────────────────────────────────────────────────────┘
```

**Cột**: Checkbox · Ảnh (40×40) · Tên + slug (muted) · Danh mục (badge) · Giá · Tồn · Trạng thái (badge màu).

**Filters:**
- Search (tên hoặc SKU)
- Dropdown Danh mục (lấy từ `useAdminCategories`)
- Dropdown Trạng thái — **mặc định "Tất cả trạng thái"** (ACTIVE + INACTIVE + DRAFT), các option: `Tất cả` / `ACTIVE` / `INACTIVE` / `DRAFT` — **loại trừ `DELETED` khỏi UI hoàn toàn** (không có option).

**Pagination**: dùng chuẩn của `useAdminProducts` (mặc định 10/trang, có chuyển trang). KHÔNG dùng `limit: 500` nữa.

**Selection state**: giữ trong component state (Set<productId>), survive khi đổi page/filter — để staff có thể filter theo danh mục, tick vài món, đổi sang danh mục khác, tick tiếp, rồi bấm "Thêm".

**Variant picker**: **giữ nguyên cơ chế hiện có** — sau khi Thêm vào form, nếu sản phẩm có `hasVariants=true`, cột "Biến thể" trong bảng items của form sẽ hiện dropdown chọn variant (code `GrnVariantCell` ở `AdminInventory.tsx:65-95`). Không chọn variant trong dialog list vì:
- UX cleaner: list dialog chỉ chọn sản phẩm → form nhập mới chọn variant + SL + giá.
- Giữ logic hiện tại, giảm bug regression.

#### A.3 Backend side — có cần đổi không?

**Không cần migration.** Tái dùng `AdminProductParams` (đã hỗ trợ `status`, `categoryId`, `search`, `page`, `limit`) + endpoint `GET /admin/products` (đã có).

Chỉ cần: trong hook mới `useGrnFullProductPicker`, **đảm bảo status mặc định là `ACTIVE,INACTIVE,DRAFT`** (hoặc gọi với `status=undefined` + backend filter `status: { not: 'DELETED' }` — cần xem kỹ `adminService.getProducts` xử lý status string như nào; nếu không hỗ trợ CSV thì phải fetch 3 lần rồi merge, hoặc thêm option `excludeDeleted: true` ở backend).

→ **Cần verify trong Phase thực thi**: `backend` service `getProducts` có chấp nhận `status` dạng CSV `"ACTIVE,INACTIVE,DRAFT"` không. Nếu không, có 2 hướng:
- Thêm tham số `excludeDeleted=true` đơn giản hơn.
- Hoặc mở rộng parse CSV trong service.

Ưu tiên hướng đầu (thêm `excludeDeleted`), vì đây mới là **nghiệp vụ** thật (lấy mọi sản phẩm chưa xoá).

#### A.4 Ưu/nhược so với các lựa chọn khác

| Phương án | Ưu | Nhược |
|---|---|---|
| **(Chọn)** Dialog full list (mô phỏng AdminProducts) | Quen thuộc (staff đã biết UI AdminProducts) · Đầy đủ filter · Không rời khỏi tab GRN · Nhanh pick hàng loạt | Dialog cao, mobile cần scroll · Phải duplicate một phần UI table |
| Điều hướng sang trang mới `/quan-tri/kho-hang/tao-phieu/chon-san-pham` | Không gian rộng · Có thể bookmark · Full features | Break flow "đang tạo phiếu"; phải persist form state qua router; rủi ro mất data giỏ |
| Giữ combobox + mở rộng rows hiển thị + thêm cột | Ít thay đổi · Ít risk | Vẫn bó buộc trong popover · Không phân trang · Không filter danh mục/trạng thái dễ dàng |

### PHẦN B — Clarify & gia cố luồng Approval (Vấn đề #2)

**Nguyên tắc chung:** backend **đã đúng** (stock không update trên tạo). Gap nằm ở UX + thiếu đường REJECTED. Đề xuất chia 2 option để user chọn scope.

#### B.1 Option nhẹ (khuyến nghị) — UX clarification + REJECTED path

**Mục tiêu:** giữ state machine 2 trạng thái (`DRAFT` ↔ `CONFIRMED`) + thêm `REJECTED` làm trạng thái đóng. Minh bạch với user rằng tạo phiếu KHÔNG cộng tồn kho.

**UX changes:**
1. **Banner rõ ở đầu form tạo GRN**: "ℹ️ Phiếu sau khi tạo sẽ ở trạng thái **Nháp (Chờ duyệt)**. Tồn kho chỉ cập nhật khi Admin xác nhận phiếu."
2. **Toast sau khi tạo thành công** đổi từ "Tạo phiếu nhập hàng thành công" → "Đã tạo phiếu nhập (Nháp). Đang chờ Admin duyệt để cập nhật tồn kho."
3. **Tab "Lịch sử nhập hàng" thêm filter theo trạng thái** (DRAFT / CONFIRMED / REJECTED) để Admin dễ thấy phiếu chờ duyệt của mình.
4. **Badge trạng thái ở mỗi row** rõ màu: DRAFT (vàng) · CONFIRMED (xanh) · REJECTED (đỏ).
5. **Dialog chi tiết GRN thêm action "Từ chối phiếu"** (ADMIN only) bên cạnh nút "Xác nhận", kèm ô nhập `rejectedReason` bắt buộc.

**Backend changes:**
- Mở rộng `GrnStatus` enum: `DRAFT | CONFIRMED | REJECTED`.
- Thêm field: `rejectedAt DateTime?`, `rejectedById String?`, `rejectedReason String?` vào `GoodsReceiptNote`.
- Thêm endpoint `PUT /grn/:id/reject` (ADMIN only) — service function `rejectGrn(id, adminUserId, reason)`:
  - Validate status === DRAFT.
  - Update status='REJECTED', rejectedAt=now, rejectedById=adminUserId, rejectedReason=reason.
  - **KHÔNG động vào stock** (vì stock chưa cộng).
  - Không cần transaction vì chỉ update 1 row.
  - (Tuỳ chọn) log audit entry với context `{ grnId, reason }`.
- Migration: chỉ thêm cột nullable + extend enum → **an toàn**, không mất data.

**Tại sao không dùng DELETE để reject?** Vì:
- DELETE xoá bản ghi → mất audit trail "phiếu bị từ chối vì sao".
- Reject giữ lịch sử, có thể đối soát sau.
- Shopify/Odoo/SAP đều có "cancel" hoặc "void" mà không xoá.

#### B.2 Option nặng — mở rộng thành state machine 4-5 trạng thái (KHÔNG khuyến nghị lần này)

State machine kiểu return-request pattern: `DRAFT` (save WIP) → `PENDING_APPROVAL` (submit) → `APPROVED` (= CONFIRMED + stock up) / `REJECTED` (+reason), hoặc `CANCELLED` bởi creator.

**Ưu:**
- Rõ ràng phân biệt "nháp riêng của staff" vs "đã submit chờ admin".
- Staff có thể lưu phiếu còn thiếu thông tin mà không submit.

**Nhược:**
- Thêm migration phức tạp hơn (enum + nhiều field transition date).
- Nhiều UI state → học curve cao cho user capstone.
- Dữ liệu 9 GRN hiện tại phải migrate: hiện DRAFT → nên map sang PENDING_APPROVAL hay giữ DRAFT? Chưa rõ đúng nghiệp vụ.
- YAGNI: shop hiện nhỏ, staff tạo là submit luôn — không cần "save nháp chưa submit".

→ **Đề xuất chọn Option B.1.** Nếu sau này thực sự cần "save nháp chưa submit", mở đề xuất riêng.

#### B.3 (Bonus) Audit log cho mỗi transition

Hiện middleware `auditLogger` đã log HTTP request. Ta có thể bổ sung:
- Khi `confirmGrn` → gọi thủ công `auditLogService.log({ userId, action: 'GRN_CONFIRM', entity: 'GoodsReceiptNote', entityId: grnId, details: { itemCount, totalCost } })`.
- Tương tự cho `rejectGrn` với `action: 'GRN_REJECT', details: { reason }`.

**Low priority** — có thể để out-of-scope nếu muốn giữ scope nhỏ.

#### B.4 Low stock alert on confirm (gap phát hiện khi rà)

`checkAndNotifyLowStock` (`inventoryService.ts:156-184`) hiện chỉ trigger sau order deduct, **không** trigger sau GRN confirm (cộng tồn). Điều này có nghĩa: nếu một sản phẩm đang ở trạng thái "sắp hết" rồi được restock qua GRN, hệ thống không clear alert hiện có hoặc recompute.

→ **Đề xuất thêm lời gọi `checkAndNotifyLowStock(productId)` cuối mỗi vòng lặp trong `confirmGrn`.** (Hàm hiện chỉ notify khi xuống thấp, không clear alert cũ — có thể cải sau; lần này chỉ cần đảm bảo được gọi để re-evaluate.)

---

## 4. Trade-offs & Cross-module impact

| Module / Khía cạnh | Ảnh hưởng | Cần sửa? |
|---|---|---|
| **Trang AdminProducts** | Không đổi | Không |
| **`useAdminProducts` hook** | Có thể tái dùng nguyên — thêm param `excludeDeleted` nếu chưa có | Sửa nhẹ nếu thiếu |
| **`adminService.getProducts` (BE)** | Có thể cần mở rộng filter (hoặc thêm `excludeDeleted=true`) | Có khả năng — verify trong thực thi |
| **Kế hoạch `warehouse-grn-improvements.md` (đang dở)** | Không xung đột; kế hoạch cũ thêm `confirmedById` + tách role, kế hoạch này thêm `rejectedBy*` + UI picker | Phối hợp: merge 2 migration nếu chưa applied |
| **Migration `20260423013958_add_grn_confirmed_by` (untracked)** | Đã có trong filesystem nhưng chưa commit; cần apply trước migration mới này | Xác nhận tình trạng applied |
| **`InventoryTransaction`** | REJECTED không tạo transaction (vì không động stock) | Không |
| **Reports / Statistics** | Báo cáo thống kê chỉ nên tính CONFIRMED. Cần verify mọi query GRN trong báo cáo có filter `status: 'CONFIRMED'` | Check từng query |
| **Bulk import (`POST /grn/bulk-import`)** | Hiện auto-confirm ngay → tồn kho cộng luôn. Không cần đổi vì đây là endpoint đặc thù (seed/data import). | Không |
| **9 GRN hiện tại (DRAFT/CONFIRMED)** | Không đụng vì cột mới nullable | Không |
| **i18n** | Thêm key mới cho UI | Có — file `src/locales/vi/admin.json` |
| **Permissions FE** | Thêm `grn:reject` (nếu option B1) → ADMIN_ONLY | Có |

**Rủi ro logic:**
- Race condition 2 admin cùng duyệt 1 phiếu: `confirmGrn` đã trong transaction; sẽ có 1 thành công, 1 fail với "status đã không còn DRAFT". OK.
- Admin bấm reject xong muốn xác nhận lại: theo design REJECTED là terminal — phải tạo phiếu mới. Giữ đơn giản. (Có thể cho re-open sau nếu cần.)
- Dữ liệu lịch sử trước khi có REJECTED: tất cả phiếu cũ ở DRAFT/CONFIRMED → enum mở rộng không breaking.
- Picker mới dùng `GET /admin/products` thay vì `/inventory` → payload khác nhau. Field `hasVariants`, `stockQuantity` phải đảm bảo cả 2 endpoint trả đủ cho `GrnVariantCell` và cost calculation. **Phải verify mapping.**

---

## 5. Edge cases

1. **Sản phẩm `INACTIVE` được nhập kho rồi lại bị deactivate** trong lúc GRN còn DRAFT → khi Admin duyệt, stock vẫn cộng; không có rule cấm. OK — nghiệp vụ thực tế như vậy.
2. **Sản phẩm bị DELETED sau khi GRN created (DRAFT)** → `confirmGrn` query product, nếu product `status='DELETED'` thì sao? Hiện code không block; nên **thêm guard**: nếu bất kỳ item nào có product.status=DELETED → reject confirm với thông báo rõ.
3. **Variant bị DELETED tương tự** → cần guard tương tự.
4. **`unitCost` thay đổi giữa create và confirm** → phiếu snapshot `unitCost` khi create (đã đúng, item có `unitCost` riêng). Không phải edge case lo ngại.
5. **Staff reject phiếu của Admin hoặc Staff khác** → không được (middleware `authorize('ADMIN')`).
6. **Mất kết nối giữa chừng khi Admin bấm "Xác nhận"** → transaction rollback, phiếu vẫn DRAFT, không inconsistency. OK.
7. **Picker chọn sản phẩm DRAFT rồi Admin duyệt khi sản phẩm vẫn DRAFT**: không chặn. Nghiệp vụ: shop có thể restock trước khi public sản phẩm. Đúng với ý user.
8. **Phiếu REJECTED rồi người tạo muốn xoá**: cho phép. DELETE route hiện chấp nhận status=DRAFT only (theo kế hoạch cũ). Cần mở rộng: DELETE cũng chấp nhận REJECTED.

---

## 6. Files sẽ chỉnh sửa (checklist)

### Backend
- [ ] `backend/prisma/schema.prisma`
  - Mở rộng `enum GrnStatus { DRAFT, CONFIRMED, REJECTED }`.
  - Thêm `rejectedAt DateTime?`, `rejectedById String?`, `rejectedReason String?` vào `GoodsReceiptNote`.
  - Thêm relation `rejectedBy User? @relation("GrnRejecter", ...)`.
  - Thêm reverse relation ở `User`: `rejectedGoodsReceiptNotes GoodsReceiptNote[] @relation("GrnRejecter")`.
- [ ] `backend/prisma/migrations/<timestamp>_add_grn_reject_fields/migration.sql` — tạo bằng `prisma migrate dev`.
- [ ] `backend/src/routes/grnRoute.ts` — thêm `PUT /:id/reject` với `authorize('ADMIN')`.
- [ ] `backend/src/controllers/grnController.ts` — thêm `reject` handler.
- [ ] `backend/src/services/grnService.ts`:
  - Thêm `rejectGrn(id, adminUserId, reason)`.
  - (Guard) Trong `confirmGrn`: chặn khi bất kỳ item có product/variant `status='DELETED'`.
  - (Bonus) Gọi `checkAndNotifyLowStock(productId)` trong vòng lặp của `confirmGrn`.
  - `listGrns` + `getGrnById`: include `rejectedBy`, `rejectedReason`, `rejectedAt`.
  - `deleteGrn`: mở rộng condition `status in ('DRAFT', 'REJECTED')`.
- [ ] `backend/src/services/adminProductService.ts` (hoặc tương đương, tên thật sẽ verify): đảm bảo param `excludeDeleted` hoặc accept `status` CSV.

### Frontend
- [ ] `src/services/adminService.ts` — mở rộng `GrnListItem`, `GrnDetail` với `rejectedBy`, `rejectedReason`, `rejectedAt`; thêm `rejectGrn(id, reason)` mutation.
- [ ] `src/hooks/useAdminQueries.ts` — thêm `useRejectGrn`; thêm hook `useGrnFullProductPicker` dùng `useAdminProducts` với filter mặc định `status` = tất cả trừ DELETED.
- [ ] `src/config/permissions.ts` — thêm `"grn:reject": ADMIN_ONLY`.
- [ ] `src/components/admin/GrnProductBrowserDialog.tsx` — **component mới** thay thế `BulkProductPickerDialog` (hoặc đổi tên `BulkProductPickerDialog` và rewrite). Dùng shadcn Table + filter row + pagination.
- [ ] `src/pages/admin/AdminInventory.tsx`:
  - Form tạo GRN: banner "Phiếu sẽ ở trạng thái Nháp..." (góc trên).
  - Nút "Chọn nhiều" → đổi label "Duyệt danh sách" + mở dialog mới.
  - Tab Lịch sử: thêm filter trạng thái (dropdown).
  - Badge trạng thái: thêm case REJECTED (màu đỏ).
  - Dialog chi tiết: thêm action "Từ chối phiếu" (ADMIN only, DRAFT only) + input lý do; thêm section hiển thị REJECTED info.
  - Toast `grnCreated` đổi thông điệp.
- [ ] `src/locales/vi/admin.json` — thêm key mới cho banner, toast, labels, REJECTED status, reject dialog.

### Tests (out of scope cho lần này trừ khi user yêu cầu)
- Backend test cho `rejectGrn`, `confirmGrn` guard product DELETED.

---

## 7. Thứ tự triển khai (build sequence)

1. **Xác nhận tình trạng commit của `warehouse-grn-improvements.md`** (kế hoạch cũ) — đảm bảo migration `20260423013958_add_grn_confirmed_by` đã applied và code tách-role đã xong. Nếu chưa, **hoàn thành kế hoạch cũ trước**, rồi làm kế hoạch này.
2. **Backend — Phần B**:
   - Schema + migration (thêm reject fields + enum).
   - Service `rejectGrn` + guard product DELETED trong `confirmGrn`.
   - Route `PUT /:id/reject`.
   - (Bonus) gọi `checkAndNotifyLowStock` trong confirmGrn.
3. **Backend — Phần A** (nếu cần): mở rộng `getProducts` filter (`excludeDeleted`).
4. **Frontend types + permissions + hooks**:
   - `GrnListItem` / `GrnDetail` mở rộng.
   - `useRejectGrn`, `useGrnFullProductPicker`.
   - `ActionKey` thêm `grn:reject`.
5. **Frontend — Product Picker dialog mới**:
   - Tạo `GrnProductBrowserDialog.tsx`.
   - Thay thế trigger trong `AdminInventory.tsx`.
6. **Frontend — UX duyệt**:
   - Banner form + toast.
   - Filter trạng thái + badge REJECTED.
   - Reject dialog + section detail.
7. **i18n** — add keys.
8. **Verification** (mục 8).

---

## 8. Kế hoạch kiểm thử (Verification)

### 8.1 Setup
- 2 tài khoản: ADMIN, STAFF.
- Chuẩn bị: vài sản phẩm mỗi trạng thái (ACTIVE, INACTIVE, DRAFT, và 1 DELETED).
- Chạy `npm run dev` (FE 8080) + backend.

### 8.2 Test Phần A — Product Picker
- [ ] Vào tab GRN, bấm "Duyệt danh sách" → dialog mở.
- [ ] Mặc định thấy cả ACTIVE, INACTIVE, DRAFT; **không thấy** sản phẩm DELETED.
- [ ] Filter "Trạng thái": chọn ACTIVE → chỉ còn ACTIVE; tương tự INACTIVE, DRAFT.
- [ ] Filter "Danh mục": chọn "Bông Tai" → chỉ còn bông tai.
- [ ] Search: gõ "XM00K" → lọc theo SKU; gõ "bông tai vàng" → lọc theo tên.
- [ ] Pagination: > 10 sản phẩm thì có nút prev/next hoạt động.
- [ ] Tick 3 sản phẩm qua nhiều page khác nhau → state giữ đúng. Bấm "Thêm 3 sản phẩm" → cả 3 xuất hiện trong bảng items form GRN.
- [ ] Combobox "Gõ nhanh" vẫn hoạt động (không bị break khi refactor).
- [ ] Nút "+ Tạo mới" vẫn hoạt động.
- [ ] Mobile viewport (≤ 768px): dialog vẫn usable (scroll, nút bấm được).

### 8.3 Test Phần B — Reject flow
- [ ] ADMIN mở phiếu DRAFT → thấy cả 2 nút "Xác nhận" + "Từ chối".
- [ ] Bấm "Từ chối" → dialog yêu cầu nhập lý do; bỏ trống → disable submit.
- [ ] Nhập lý do "Sai đơn giá" → submit → toast "Đã từ chối phiếu"; status badge đỏ "Đã từ chối".
- [ ] **Tồn kho KHÔNG đổi** (kiểm tra 1 sản phẩm trong phiếu bị reject, stock trước = stock sau).
- [ ] Dialog chi tiết phiếu REJECTED: hiện "Từ chối bởi: <admin name> lúc <time>", "Lý do: Sai đơn giá".
- [ ] STAFF mở phiếu DRAFT: chỉ thấy badge "Chờ Admin duyệt", không có nút Reject.
- [ ] STAFF gọi thẳng `PUT /grn/:id/reject` qua fetch → 403.
- [ ] Admin xác nhận phiếu DRAFT thứ hai (happy path) → status CONFIRMED, stock tăng đúng — verify không regression so với kế hoạch cũ.
- [ ] Tạo phiếu có sản phẩm bị DELETED trước đó → Admin bấm xác nhận → nhận lỗi rõ ràng ("Sản phẩm X đã bị xoá, không thể duyệt").
- [ ] Tab Lịch sử: filter trạng thái "Đã từ chối" → hiện đúng phiếu REJECTED.

### 8.4 Regression
- [ ] `npm run lint` + `npm run build` pass.
- [ ] Tab "Tổng quan tồn kho" hiển thị bình thường.
- [ ] Tạo sản phẩm, tạo đơn hàng — không ảnh hưởng.
- [ ] Query `/admin/stats` (báo cáo nhập hàng) — số liệu chỉ đếm CONFIRMED, không đếm REJECTED/DRAFT.

---

## 9. Out of scope (lần này)

Để giữ scope vừa phải cho capstone:

- Bulk reject nhiều phiếu cùng lúc.
- Cho phép re-open phiếu REJECTED (chuyển về DRAFT).
- Email/in-app notification cho Staff khi phiếu bị reject (có thể làm sau, dùng `notificationService` sẵn có).
- Ghi audit log chi tiết cho mỗi transition (middleware HTTP đã log, đủ minimum).
- Role MANAGER trung gian.
- Multi-warehouse (phiếu nhập cho kho cụ thể).
- Lưu attachment (ảnh chứng từ) lên phiếu.

---

## 10. Câu hỏi mở (cần user trả lời trước khi code)

1. **Scope Phần B**: chọn **B.1 (nhẹ: thêm REJECTED)** hay **B.2 (nặng: full PENDING/APPROVED state machine)**? — Khuyến nghị B.1.
2. **Thứ tự vs kế hoạch cũ**: user đã commit xong `warehouse-grn-improvements.md` chưa? Nếu chưa, nên hoàn thành nó trước, hay merge cả 2 migration thành 1?
3. **Bonus `checkAndNotifyLowStock` trong `confirmGrn`**: include lần này hay tách riêng?
4. **Audit log nghiệp vụ (Phần B.3)**: include lần này hay out-of-scope?
5. **Picker dialog — thay thế hẳn `BulkProductPickerDialog`** hay **giữ làm 2 nút "Chọn nhanh (bảng đơn giản)" vs "Duyệt danh sách (full)"**? Khuyến nghị thay thế hẳn, tránh 2 UI trùng chức năng.
