# Kế hoạch cải thiện Module Quản lý Kho (Warehouse / GRN)

> Route: `/quan-tri/kho-hang` — Tab "Phiếu nhập hàng (GRN)" và "Lịch sử nhập hàng"

---

## 1. Bối cảnh (Context)

Trong quá trình kiểm thử thủ công module Quản lý Kho, phát hiện 3 điểm yếu ảnh hưởng đến tính chuyên nghiệp và độ chính xác nghiệp vụ:

1. **Trường "Mã tham chiếu" không rõ mục đích** — người dùng không biết vì sao phải nhập khi đã có `grnCode` tự sinh (`GRN-2026-0001`). Placeholder "VD: PO-1234" chỉ gợi ý mờ, không có tooltip/giải thích.
2. **Nhân viên (STAFF) có thể duyệt phiếu nhập** — backend `grnRoute.ts` gắn middleware `authorize('ADMIN', 'STAFF')` chung cho toàn bộ route, bao gồm cả `PUT /grn/:id/confirm` và `DELETE /grn/:id`. Điều này trái với quy định nghiệp vụ thực tế: Staff tạo phiếu, Admin duyệt và chịu trách nhiệm.
3. **Không ghi nhận "Người duyệt"** — model `GoodsReceiptNote` chỉ có `confirmedAt` nhưng không có `confirmedById`. Bảng "Lịch sử nhập hàng" chỉ hiển thị "Người tạo", không biết ai đã duyệt từng phiếu — thiếu dấu vết audit.

**Mục tiêu:**
- Làm rõ ý nghĩa của "Mã tham chiếu" thay vì xóa bỏ (vì trường này có giá trị nghiệp vụ thực).
- Thắt chặt phân quyền: STAFF chỉ **tạo**, ADMIN toàn quyền (tạo + duyệt + xoá).
- Bổ sung trường "Người duyệt" lưu và hiển thị trên UI để phục vụ audit/đối soát.

---

## 2. Tham khảo thực tế (Internet research)

Các hệ thống quản lý kho thương mại lớn đều phân biệt rõ 2 loại mã trên phiếu nhập:

| Hệ thống | Mã nội bộ (tự sinh) | Mã tham chiếu (nhập tay) |
|---|---|---|
| **Shopify** (POS/Inventory) | `Transfer #1234` | `Reference number` — số PO của nhà cung cấp |
| **Odoo** | `WH/IN/00012` | `Vendor Reference` — số hóa đơn hoặc PO ngoài |
| **SAP Business One** | `GRPO Doc No.` | `Vendor Ref. No.` |
| **Sapo / KiotViet (VN)** | `PN00012` | `Mã đơn đặt hàng NCC` |

**Kết luận:** Trường thứ 2 là chuẩn ngành. Nó KHÔNG thừa — nó đối chiếu **chứng từ giấy** từ nhà cung cấp (PO, invoice, bill) với bản ghi điện tử. Khi kế toán cần kiểm tra hóa đơn gốc hoặc khi nhà cung cấp gọi hỏi "đơn PO-1234 sao chưa nhập kho", staff tra được ngay.

→ **Không xoá trường này**, chỉ đổi tên label + thêm tooltip để người dùng hiểu mục đích.

Về phân quyền duyệt GRN: Shopify, Odoo, SAP đều tách quyền "Create Receipt" và "Approve/Post Receipt" — thường chỉ Warehouse Manager/Admin mới có quyền post (thay đổi tồn kho thật). Đây là maker-checker control chuẩn trong kế toán/kho vận.

---

## 3. Phân tích & kết quả quét code

### 3.1 Vấn đề 1 — Trường "Mã tham chiếu"

**Vị trí code liên quan:**

| Lớp | File | Dòng | Ghi chú |
|---|---|---|---|
| Prisma schema | `backend/prisma/schema.prisma` | 612-631 (model `GoodsReceiptNote`), 621 (`referenceNumber String?`) | **Đã tồn tại, nullable** |
| Sinh `grnCode` | `backend/src/services/grnService.ts` | 55-68 | Atomic, pattern `GRN-{YEAR}-{SEQ}` |
| Backend create | `backend/src/services/grnService.ts` | 76 | Lưu `referenceNumber` nguyên văn |
| Search filter | `backend/src/services/grnService.ts` | 266 | `referenceNumber: { contains: query.search }` |
| Frontend form | `src/pages/admin/AdminInventory.tsx` | 212 (`grnReference` state), 555-558 (Input) | Label "Mã tham chiếu", placeholder "VD: PO-1234" |
| Payload gửi API | `src/pages/admin/AdminInventory.tsx` | 307 | `referenceNumber: grnReference \|\| undefined` |
| Hiển thị detail | `src/pages/admin/AdminInventory.tsx` | 773 | Đã hiển thị trong dialog chi tiết |

**Phân biệt 2 mã:**
- `grnCode`: định danh **nội bộ** của Linea (tự sinh, unique, dùng trong hệ thống).
- `referenceNumber`: **chứng từ bên ngoài** (PO của nhà cung cấp, số hóa đơn, email xác nhận đặt hàng).

**Giải pháp đề xuất — KHÔNG xoá, chỉ làm rõ:**
- Đổi label từ **"Mã tham chiếu"** → **"Mã đơn đặt hàng NCC (PO/Invoice)"**.
- Đổi placeholder từ `"VD: PO-1234"` → `"VD: PO-1234 hoặc số hoá đơn NCC"`.
- Thêm tooltip hoặc helper text dưới ô input:
  > "Số đơn đặt hàng hoặc hoá đơn bên ngoài do nhà cung cấp cấp. Dùng để đối chiếu với chứng từ giấy khi kế toán kiểm tra. Không bắt buộc."
- Giữ nguyên optional (không ép nhập).

**Trade-offs nếu xoá hoàn toàn:**
- ❌ Mất khả năng đối chiếu với chứng từ giấy → khi NCC gọi hỏi "đơn PO-1234 của anh đã nhập chưa?", staff phải mở từng phiếu xem thủ công.
- ❌ Mất dữ liệu lịch sử (8+ phiếu hiện tại đã có PB-001, PN-002, PO-123, PBBC-001, PBAC-001).
- ❌ Migration rủi ro (drop column = mất data).
- ❌ Không theo chuẩn ngành (Shopify/Odoo/Sapo đều có).

**Trade-offs giữ như hiện tại (không đổi label):**
- ❌ Staff mới không hiểu mục đích, nhập bừa hoặc bỏ trống.
- ❌ Nhập dữ liệu rác (user từng nhập `PB-001`, `PBBC-001`, `PBAC-001` — không rõ là mã gì).

---

### 3.2 Vấn đề 2 — Phân quyền Staff/Admin cho duyệt phiếu

**Tình trạng hiện tại:**

Backend `backend/src/routes/grnRoute.ts` dòng 8:
```typescript
router.use(verifyToken, authorize('ADMIN', 'STAFF'));  // Áp cho TẤT CẢ route GRN
```
→ Staff có thể gọi `PUT /grn/:id/confirm` và `DELETE /grn/:id` thành công.

Frontend `src/pages/admin/AdminInventory.tsx` dòng 719-741: nút **"Xác nhận"** (màu xanh) và **"Xoá"** render cho **mọi** user khi `g.status === "DRAFT"` — không check role.

**Hạ tầng phân quyền đã có sẵn** (chỉ cần mở rộng, không xây mới):

| Thành phần | File | Dùng để |
|---|---|---|
| Role enum | `backend/prisma/schema.prisma:34-38` | `CUSTOMER`, `STAFF`, `ADMIN` |
| Middleware factory | `backend/src/middlewares/authorize.ts:21-34` | `authorize(...allowedRoles)` |
| Hook FE | `src/hooks/usePermission.ts` | `can("action:key")` |
| Config FE | `src/config/permissions.ts:43-66` | `ACTION_PERMISSIONS` map |

**Giải pháp đề xuất:**

**Quy tắc cuối cùng (đã chốt với user):**

| Hành động | STAFF | ADMIN |
|---|---|---|
| Tạo GRN (`POST /`) | ✅ | ✅ |
| Xem list/detail | ✅ | ✅ |
| Sửa DRAFT (`PUT /:id`) | ✅ | ✅ |
| **Duyệt** (`PUT /:id/confirm`) | ❌ | ✅ |
| **Xoá DRAFT** (`DELETE /:id`) | ✅ chỉ phiếu **của mình** (creator) | ✅ bất kỳ |

**Backend** — `backend/src/routes/grnRoute.ts`:
```typescript
// Bỏ: router.use(verifyToken, authorize('ADMIN', 'STAFF'));
router.use(verifyToken);   // Tất cả đều cần đăng nhập

router.get('/',         authorize('ADMIN', 'STAFF'), grnController.list);
router.get('/:id',      authorize('ADMIN', 'STAFF'), grnController.getById);
router.post('/',        authorize('ADMIN', 'STAFF'), grnController.create);       // STAFF được tạo
router.put('/:id',      authorize('ADMIN', 'STAFF'), grnController.update);       // Sửa DRAFT
router.put('/:id/confirm', authorize('ADMIN'),       grnController.confirm);       // CHỈ ADMIN
router.delete('/:id',   authorize('ADMIN', 'STAFF'), grnController.delete);        // role check ở service
```

**Backend** — `backend/src/services/grnService.ts` `deleteGrn()`: thêm ownership guard:
```typescript
export async function deleteGrn(id: string, userId: string, userRole: 'ADMIN' | 'STAFF') {
  const grn = await prisma.goodsReceiptNote.findUnique({ where: { id }, select: { id: true, status: true, staffId: true }});
  if (!grn) throw ApiError.notFound('GRN không tồn tại');
  if (grn.status !== 'DRAFT') throw ApiError.badRequest('Chỉ phiếu DRAFT mới được xoá');
  // STAFF chỉ xoá được phiếu của chính mình
  if (userRole === 'STAFF' && grn.staffId !== userId) {
    throw ApiError.forbidden('Bạn chỉ có thể xoá phiếu nhập do mình tạo');
  }
  await prisma.goodsReceiptNote.delete({ where: { id }});
}
```
Controller cần truyền cả `userRole` từ `req.user.role` xuống service.

**Frontend** — `src/config/permissions.ts`: chỉ thêm `grn:approve` (delete là contextual nên không cờ qua action key cố định):
```typescript
export type ActionKey =
  | ...existing...
  | "grn:approve";

const ACTION_PERMISSIONS: Record<ActionKey, readonly Role[]> = {
  ...,
  "grn:approve": ADMIN_ONLY,
};
```

**Frontend** — `src/pages/admin/AdminInventory.tsx` dòng ~719-741: helper inline cho delete dựa trên ownership + status:
```tsx
const { can, role } = usePermission();
const currentUserId = useAuthStore((s) => s.user?.id);

const canDeleteGrn = (g: GrnListItem) =>
  g.status === "DRAFT" && (role === "ADMIN" || g.staff.id === currentUserId);

...

<TableCell className="text-right space-x-1">
  <Button>Xem</Button>
  {g.status === "DRAFT" && (
    <>
      {can("grn:approve") ? (
        <Button onClick={() => confirmGrnMutation.mutate(g.id)}>Xác nhận</Button>
      ) : (
        <Badge variant="outline" className="text-xs">{t("inventory.grn.pendingApprovalBadge")}</Badge>
      )}
      {canDeleteGrn(g) && <Button variant="destructive" onClick={() => deleteGrnMutation.mutate(g.id)}>Xoá</Button>}
    </>
  )}
</TableCell>
```

Logic UX cuối cùng cho STAFF khi xem phiếu DRAFT:
- Nếu phiếu do STAFF tạo: thấy badge **"Chờ Admin duyệt"** + nút **"Xoá"** (xoá phiếu của mình).
- Nếu phiếu do người khác tạo (Admin hoặc Staff khác): chỉ thấy badge **"Chờ Admin duyệt"**, không thấy nút Xoá.

**Defense in depth:**
- Backend middleware là **tuyến phòng thủ chính** (STAFF dù chỉnh DOM vẫn bị API chặn 403).
- Frontend chỉ là UX (ẩn nút để tránh user nhấn rồi nhận lỗi).

---

### 3.3 Vấn đề 3 — Trường "Người duyệt" (Approver)

**Hiện trạng:**
- Model `GoodsReceiptNote` có `confirmedAt DateTime?` nhưng **KHÔNG** có `confirmedById`.
- Service `grnService.confirmGrn(id, staffId)` đã **nhận** `staffId` tham số (dòng 191) nhưng **không lưu** → thông tin bị vứt bỏ.
- Bảng lịch sử chỉ có cột "Người tạo" (`g.staff.firstName + lastName`).
- Dialog chi tiết không có section "Đã duyệt bởi".

**Giải pháp đề xuất — 3 phần:**

#### A) Database migration (an toàn, chỉ thêm cột nullable)

`backend/prisma/schema.prisma` — model `GoodsReceiptNote`:
```prisma
model GoodsReceiptNote {
  ...existing fields...
  confirmedAt       DateTime?
  confirmedById     String?     // MỚI
  confirmedBy       User?       @relation("GrnConfirmer", fields: [confirmedById], references: [id])  // MỚI
  ...
}
```

`backend/prisma/schema.prisma` — model `User` (thêm reverse relation):
```prisma
model User {
  ...
  goodsReceiptNotes           GoodsReceiptNote[] @relation("GrnStaff")        // Đã có
  confirmedGoodsReceiptNotes  GoodsReceiptNote[] @relation("GrnConfirmer")    // MỚI
  ...
}
```

Chạy: `npx prisma migrate dev --name add_grn_confirmed_by`.

→ **An toàn**: cột mới nullable, migration không reset/mất data. 9 phiếu GRN hiện tại sẽ có `confirmedById = NULL` → UI hiển thị "—" hoặc "Không rõ" cho phiếu cũ.

**Không backfill tự động** vì suy đoán "người tạo = người duyệt" có thể sai (với dữ liệu thực: Staff A tạo, Admin duyệt). Để null rõ ràng hơn là gán sai.

#### B) Backend updates

`backend/src/services/grnService.ts`:

1. **`confirmGrn`** dòng 191-246: thêm `confirmedById: staffId` vào `prisma.goodsReceiptNote.update`:
```typescript
data: {
  status: 'CONFIRMED',
  confirmedAt: new Date(),
  confirmedById: staffId,   // MỚI — staffId ở đây thực ra là userId của người đang đăng nhập
},
```
(Lưu ý: biến `staffId` hiện đặt tên hơi sai — nó là `userId` lấy từ JWT `req.user.userId` trong controller. Không cần đổi tên biến, chỉ là note cho maintainer.)

2. **`listGrns`** dòng 276-280 (include block): thêm `confirmedBy`:
```typescript
include: {
  supplier: { select: { id: true, name: true } },
  staff:    { select: { id: true, firstName: true, lastName: true } },
  confirmedBy: { select: { id: true, firstName: true, lastName: true } },  // MỚI
  _count: { select: { items: true } },
}
```

3. **`getGrnById`**: bổ sung `confirmedBy` tương tự vào include.

#### C) Frontend updates

1. `src/services/adminService.ts` — mở rộng `GrnListItem`:
```typescript
export interface GrnListItem {
  ...
  confirmedAt?: string;
  confirmedBy?: { id: string; firstName: string; lastName: string } | null;  // MỚI
  ...
}
```

2. `src/pages/admin/AdminInventory.tsx` — bảng Lịch sử nhập hàng (dòng ~688-743):

Thêm header column sau "Người tạo":
```tsx
<TableHead>{t("inventory.grn.listColApprover")}</TableHead>
```

Thêm cell tương ứng:
```tsx
<TableCell className="text-muted-foreground text-sm">
  {g.confirmedBy ? `${g.confirmedBy.firstName} ${g.confirmedBy.lastName}` : "—"}
</TableCell>
```

3. `src/pages/admin/AdminInventory.tsx` — Dialog chi tiết (dòng ~760-822): thêm section "Đã duyệt":
```tsx
{grnDetail.status === "CONFIRMED" && grnDetail.confirmedBy && (
  <div className="rounded-md bg-green-50 dark:bg-green-950/20 p-3 border border-green-200">
    <div className="text-xs text-muted-foreground">Đã duyệt bởi</div>
    <div className="text-sm font-medium">
      {grnDetail.confirmedBy.firstName} {grnDetail.confirmedBy.lastName}
      {grnDetail.confirmedAt && (
        <span className="text-muted-foreground ml-2">
          · {format(new Date(grnDetail.confirmedAt), "dd/MM/yyyy HH:mm")}
        </span>
      )}
    </div>
  </div>
)}
```

4. i18n keys cần thêm trong `src/locales/vi/admin.json` (đã xác nhận file này chứa các key `inventory.grn.*` hiện có — chỉ có tiếng Việt, không có folder en):
```json
"inventory": {
  "grn": {
    "listColApprover": "Người duyệt",
    "detailApprovedBy": "Đã duyệt bởi",
    "pendingApprovalBadge": "Chờ Admin duyệt",
    "referenceLabel": "Mã đơn đặt hàng NCC (PO/Invoice)",
    "referencePlaceholder": "VD: PO-1234 hoặc số hoá đơn NCC",
    "referenceHelp": "Số đơn đặt hàng hoặc hoá đơn bên ngoài do nhà cung cấp cấp. Dùng để đối chiếu với chứng từ giấy khi kế toán kiểm tra. Không bắt buộc."
  }
}
```

**Quan trọng — đổi label "Mã tham chiếu" ở TẤT CẢ nơi hiển thị** (không chỉ form tạo):
- Form tạo GRN (`AdminInventory.tsx` dòng 555-558)
- Dialog chi tiết GRN (dòng 773)
- Bất kỳ placeholder/search/column nào khác dùng label này

---

## 4. Files sẽ chỉnh sửa (checklist)

### Backend

- [ ] `backend/prisma/schema.prisma` — thêm `confirmedById` + relation `confirmedBy`
- [ ] `backend/prisma/migrations/<timestamp>_add_grn_confirmed_by/migration.sql` — migration mới
- [ ] `backend/src/routes/grnRoute.ts` — tách `authorize` theo từng route, `confirm`/`delete` = ADMIN only
- [ ] `backend/src/services/grnService.ts`:
  - `confirmGrn()` lưu `confirmedById`
  - `listGrns()` include `confirmedBy`
  - `getGrnById()` include `confirmedBy`
  - `deleteGrn()` thêm ownership guard (STAFF chỉ xoá phiếu của mình)
- [ ] `backend/src/controllers/grnController.ts` — `delete()` truyền thêm `req.user.role` vào `deleteGrn`

### Frontend

- [ ] `src/config/permissions.ts` — thêm `grn:approve` vào `ActionKey` + `ACTION_PERMISSIONS` (delete dùng helper inline, không phải action key)
- [ ] `src/services/adminService.ts` — thêm `confirmedBy` vào interface `GrnListItem` và `GrnDetail`
- [ ] `src/pages/admin/AdminInventory.tsx`:
  - Form "Tạo phiếu nhập": đổi label "Mã tham chiếu" → "Mã đơn đặt hàng NCC (PO/Invoice)" + helper text
  - Bảng lịch sử: thêm cột "Người duyệt" (header + cell)
  - Dialog chi tiết: thêm section "Đã duyệt bởi"
  - Nút Confirm/Delete: gắn `can("grn:approve")` / `can("grn:delete")`
  - Badge "Chờ Admin duyệt" cho STAFF xem phiếu DRAFT
- [ ] i18n files (`src/locales/vi/*.json`, hoặc file tương ứng): thêm key mới

---

## 5. Ảnh hưởng đa module (cross-module impact)

| Module bị ảnh hưởng | Tác động | Cần chỉnh sửa? |
|---|---|---|
| **User (`User` model)** | Thêm reverse relation `confirmedGoodsReceiptNotes` | Có — 1 dòng trong schema, không breaking |
| **Permissions (`permissions.ts`)** | Thêm 2 action key | Có — thuần additive |
| **InventoryTransaction** | Không đổi — vẫn ghi `staffId` như cũ | Không |
| **Product / stockQuantity** | Không đổi — logic `confirmGrn` cộng tồn kho giữ nguyên | Không |
| **Supplier** | Không liên quan | Không |
| **Activity Log** (nếu có) | Có thể log `grn_confirmed` thêm thông tin approver | Tuỳ chọn — nâng cao sau |
| **Notification** | Có thể thông báo staff khi admin duyệt phiếu của họ | Tuỳ chọn — nâng cao sau |
| **Báo cáo / Reports** | Không đổi — báo cáo chỉ dùng CONFIRMED GRN | Không |
| **9 GRN hiện có (CONFIRMED)** | `confirmedById = NULL` → UI hiển thị "—" | Chấp nhận; không backfill (để đảm bảo chính xác) |

**Rủi ro logic đã xem xét:**
- ✅ Race condition khi duyệt đồng thời: `confirmGrn` đã dùng transaction Prisma (dòng 201-228) — an toàn.
- ✅ Staff cũ đã có thói quen duyệt phiếu: sau thay đổi họ sẽ nhận lỗi 403 → cần truyền thông nội bộ trước khi deploy.
- ✅ Hiển thị "—" cho phiếu cũ: không gây nhầm lẫn, vì user hiểu đây là dữ liệu lịch sử.
- ⚠️ Nếu ADMIN bị xoá tài khoản trong tương lai và có phiếu đã duyệt → Prisma relation mặc định không cascade; `confirmedById` sẽ trỏ tới user đã xoá. Frontend đã handle `confirmedBy?.firstName` qua optional chaining → an toàn.

---

## 6. Thứ tự triển khai (build sequence)

Thực hiện theo thứ tự này để tránh UI hiển thị field chưa tồn tại ở DB:

1. **Prisma schema + migration** (thêm `confirmedById`) → chạy `prisma migrate dev`
2. **Backend service/controller/route** (lưu `confirmedById`, include trong list/detail, siết route authorize)
3. **Frontend types** (`GrnListItem`, `GrnDetail` thêm `confirmedBy`)
4. **Frontend permissions** (`ActionKey`, `ACTION_PERMISSIONS`)
5. **Frontend UI**:
   - Đổi label "Mã tham chiếu"
   - Gắn `can("grn:approve")`/`can("grn:delete")` vào nút
   - Thêm cột "Người duyệt"
   - Thêm section trong detail dialog
6. **i18n** keys mới
7. **Verification** (xem mục 7)

---

## 7. Kế hoạch kiểm thử (verification)

### 7.1 Setup

- Cần 2 tài khoản test: 1 `ADMIN`, 1 `STAFF` (đã có trong DB seed).
- Chạy `npm run dev` (frontend 8080) + backend.

### 7.2 Test cases

**Issue 1 — Mã tham chiếu**
- [ ] Mở tab "Phiếu nhập hàng (GRN)" → label mới hiển thị "Mã đơn đặt hàng NCC (PO/Invoice)".
- [ ] Hover tooltip (hoặc helper text) → thấy giải thích tiếng Việt rõ.
- [ ] Tạo GRN **không** nhập trường này → vẫn tạo được (vẫn optional).
- [ ] Tạo GRN có nhập `PO-9999` → lưu đúng, dialog chi tiết hiển thị `PO-9999`.
- [ ] Dữ liệu cũ (`PB-001`, `PN-002`, …) vẫn hiển thị bình thường.

**Issue 2 — Phân quyền**
- [ ] Đăng nhập **STAFF** → tạo GRN thành công (201).
- [ ] STAFF nhìn phiếu DRAFT **do mình tạo** → **KHÔNG** thấy nút "Xác nhận", thấy badge "Chờ Admin duyệt", **thấy** nút "Xoá".
- [ ] STAFF nhìn phiếu DRAFT **do Admin hoặc Staff khác tạo** → chỉ thấy badge "Chờ Admin duyệt", **KHÔNG** thấy nút "Xoá".
- [ ] STAFF mở DevTools gửi `PUT /grn/:id/confirm` qua curl/fetch → nhận `403 Forbidden`.
- [ ] STAFF gửi `DELETE /grn/:id` với phiếu của **người khác** → `403 Forbidden` ("Bạn chỉ có thể xoá phiếu nhập do mình tạo").
- [ ] STAFF gửi `DELETE /grn/:id` với phiếu của **chính mình** → `200 OK`, xoá thành công.
- [ ] Đăng nhập **ADMIN** → thấy cả nút "Xác nhận" và "Xoá" trên mọi phiếu DRAFT (kể cả phiếu do Staff tạo).
- [ ] ADMIN bấm "Xác nhận" → phiếu chuyển CONFIRMED, tồn kho tăng đúng.
- [ ] ADMIN bấm "Xoá" phiếu DRAFT của Staff → xoá thành công.

**Issue 3 — Người duyệt**
- [ ] Sau khi ADMIN duyệt phiếu mới → bảng lịch sử cột "Người duyệt" hiển thị tên ADMIN.
- [ ] Mở dialog chi tiết phiếu mới → section "Đã duyệt bởi" hiện tên ADMIN + timestamp.
- [ ] 9 phiếu cũ (CONFIRMED trước migration) → cột "Người duyệt" hiển thị `—`.
- [ ] Phiếu đang ở trạng thái DRAFT → cột "Người duyệt" hiển thị `—`.
- [ ] Kiểm tra DB: `SELECT grnCode, confirmedById FROM GoodsReceiptNote` → phiếu mới có userId của ADMIN, phiếu cũ NULL.

### 7.3 Regression checks

- [ ] Tab "Tổng quan tồn kho" vẫn load bình thường (không bị ảnh hưởng).
- [ ] Tạo sản phẩm / đơn hàng / khác — không bị ảnh hưởng.
- [ ] Query stats / báo cáo nhập hàng — không bị ảnh hưởng.
- [ ] Lint + TypeScript check pass: `npm run lint`, `npm run build`.

---

## 8. Phần KHÔNG nằm trong kế hoạch (out of scope)

Để tránh phình scope, các phần sau **KHÔNG** làm trong lần này:

- Thông báo email/in-app khi ADMIN duyệt phiếu.
- Log "ai đã duyệt" vào module Nhật ký hoạt động.
- Thêm trạng thái trung gian `PENDING_APPROVAL` (hiện tại DRAFT → CONFIRMED là đủ).
- Backfill `confirmedById` cho 9 phiếu cũ (giữ NULL để đảm bảo dữ liệu chính xác).
- Role MANAGER (nếu muốn phân cấp sâu hơn trong tương lai, thêm sau).
- Bulk approve nhiều phiếu cùng lúc.

Các phần này có thể mở đề xuất riêng nếu cần.
