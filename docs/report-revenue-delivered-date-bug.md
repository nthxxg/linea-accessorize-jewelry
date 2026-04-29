# Phân tích lỗi: Doanh thu báo cáo không hiển thị đúng ngày giao đơn

## 1. Tóm tắt vấn đề

Trang **Báo cáo & Thống kê** (`/quan-tri/bao-cao`) trả về `Tổng doanh thu = ₫0` khi user lọc khoảng ngày là **chính ngày mà admin vừa cập nhật đơn sang trạng thái "Đã giao hàng"**.

Cụ thể, kịch bản test do user thực hiện ngày 27/04/2026:

| Bước | Hành động | Kết quả |
|------|-----------|---------|
| 1 | Đơn `ORD-20260409-002` được khách đặt ngày `09/04/2026 17:15`, tổng tiền `₫5,560,000` | Đơn ở trạng thái `PENDING` |
| 2 | Hôm nay `27/04/2026`, admin chuyển đơn qua: `PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED` (cuối cùng lúc `17:41 27/04`) | Đơn chuyển sang `DELIVERED` |
| 3 | Vào `/quan-tri/bao-cao` → lọc khoảng `27/04/2026 → 27/04/2026` | **Tổng doanh thu = ₫0** (sai — kỳ vọng `₫5,560,000`) |
| 4 | Bấm "Xuất báo cáo" XLSX | File không có dòng doanh thu cho tháng 4 |

**Kỳ vọng nghiệp vụ của user**: Doanh thu chỉ phát sinh khi đơn được giao thành công → ngày 27/04 (ngày giao) phải có doanh thu `₫5,560,000`, không phải ngày 09/04 (ngày khách đặt).

## 2. Phân tích luồng hiện tại

### 2.1 Đơn được set `deliveredAt` đúng khi giao

Khi staff/admin chuyển đơn sang `DELIVERED`, hàm `adminUpdateOrderStatus` trong `backend/src/services/orderService.ts:480-486` set:

```ts
if (data.status === 'DELIVERED') {
  updateData.deliveredAt = new Date();   // ← timestamp giao đơn
  await tx.payment.update({
    where: { orderId },
    data: { status: 'PAID', paidAt: new Date() },
  });
}
```

Như vậy đơn `ORD-20260409-002` sau khi user thực hiện kịch bản test sẽ có:
- `createdAt = 2026-04-09 17:15`
- `deliveredAt = 2026-04-27 17:41`
- `status = 'DELIVERED'`
- `Payment.status = 'PAID'`, `Payment.paidAt = 2026-04-27 17:41`

→ Module Order hoạt động **đúng** kỳ vọng.

### 2.2 Truy vấn báo cáo — KHÔNG dùng `deliveredAt`

Tất cả các truy vấn doanh thu trong `backend/src/services/reportService.ts` hiện đang dùng `Order.createdAt` để filter và group, mặc dù đã filter `status = 'DELIVERED'`.

Ví dụ điển hình — `getRevenueByDay` (`reportService.ts:84-104`):

```ts
const result = await prisma.$queryRaw<Array<{ date: string; revenue: number }>>`
  SELECT
    DATE("createdAt")::text AS date,
    COALESCE(SUM("totalAmount"), 0)::float AS revenue
  FROM orders
  WHERE "createdAt" >= ${startDate}
    AND "createdAt" <= ${endDate}
    AND status = 'DELIVERED'
  GROUP BY DATE("createdAt")
  ORDER BY date ASC
`;
```

Bảng tổng hợp các truy vấn bị ảnh hưởng:

| # | Truy vấn | File:line | Filter status | Field ngày dùng |
|---|----------|-----------|---------------|-----------------|
| 1 | `getDashboardCounts` (curMonth) | `reportService.ts:50-53` | `DELIVERED` | `createdAt` ❌ |
| 2 | `getDashboardCounts` (prevMonth) | `reportService.ts:54-57` | `DELIVERED` | `createdAt` ❌ |
| 3 | `getRevenueByDay` | `reportService.ts:84-104` | `DELIVERED` | `createdAt` ❌ |
| 4 | `getRevenueByMonth` | `reportService.ts:106-134` | `DELIVERED` | `createdAt` ❌ |
| 5 | `revenueForRange` (so sánh kỳ) | `reportService.ts:138-168` | `DELIVERED` | `createdAt` ❌ |
| 6 | `getRevenueByCategory` | `reportService.ts:244-270` | `DELIVERED` | `createdAt` ❌ |
| 7 | `getCustomerAnalytics` (lastOrderDate) | `reportService.ts:350-381` | `DELIVERED` | `createdAt` ❌ |
| 8 | `getTopSellingProducts` | `reportService.ts:317-346` | **(KHÔNG filter)** ⚠️ | (không filter ngày) |

### 2.3 Vì sao kết quả là `₫0` cho ngày 27/04

Với truy vấn `getRevenueByDay` lọc `27/04 → 27/04`:
- `WHERE "createdAt" >= '2026-04-27' AND "createdAt" <= '2026-04-27 23:59:59' AND status = 'DELIVERED'`
- Đơn `ORD-20260409-002` có `createdAt = 2026-04-09` ← **không thoả** điều kiện ngày
- Đơn bị loại → tổng SUM = 0

Nếu user lọc `09/04 → 09/04`, đơn sẽ xuất hiện (vì `createdAt = 09/04`) — nhưng đó cũng không đúng nghiệp vụ vì ngày 09/04 chưa giao xong.

## 3. So sánh với kỳ vọng nghiệp vụ

| Khía cạnh | Hiện tại | Kỳ vọng của user | Đúng/Sai |
|-----------|----------|------------------|----------|
| Chỉ tính đơn `DELIVERED` | ✅ | ✅ | Đúng |
| Doanh thu rơi vào ngày giao | ❌ (rơi vào ngày tạo đơn) | ✅ | **Sai** |
| Đơn `PENDING` không có doanh thu | ✅ | ✅ | Đúng |
| Cập nhật ngay khi đổi trạng thái | ✅ | ✅ | Đúng (chỉ là sai ngày) |

**Kết luận**: Logic hiện tại là **hybrid lai gây nhầm lẫn** — filter `status = DELIVERED` (đúng) nhưng group/filter ngày theo `createdAt` (sai). Logic này:
- Không phản ánh dòng tiền thực tế (đơn tháng 1 giao tháng 4 sẽ tính doanh thu vào tháng 1)
- Không nhất quán với hành vi e-commerce phổ biến (Shopee/Tiki/Shopify đều ghi nhận doanh thu khi đơn hoàn thành)
- Khiến báo cáo doanh thu hằng ngày bị "lệch ngày" một cách không thể đoán trước

## 4. Có liên quan đến thay đổi giảm giá/khuyến mãi gần đây không?

**KHÔNG.**

Các file đang sửa trong working tree:
- `src/lib/price.ts`, `backend/src/utils/pricing.ts` — logic tính giá hiển thị/đặt đơn mới
- `DiscountBadge.tsx`, `PriceDisplay.tsx`, `MaterialSwatchRow.tsx` — UI hiển thị giá
- `productService.ts`, `productController.ts`, `productValidation.ts` — quản lý sản phẩm
- `orderService.ts` (chỉ phần tạo đơn, không phần cập nhật trạng thái)

Tất cả những thay đổi này chỉ ảnh hưởng tới:
1. **Cách hiển thị giá** ở storefront (frontend)
2. **Cách tính `Order.totalAmount`** khi tạo đơn mới (backend)

`Order.totalAmount` của đơn `ORD-20260409-002` đã được snapshot vào DB ngày 09/04 (`₫5,560,000`) và **không bị ảnh hưởng** bởi bất kỳ thay đổi nào sau đó. Nếu xem chi tiết đơn (Image 2), giá tiền vẫn hiển thị đúng `₫5,560,000`.

Bug nằm hoàn toàn ở **truy vấn báo cáo** (`reportService.ts`), không phải ở logic giá/khuyến mãi.

## 5. Giải pháp đề xuất

### 5.1 Hướng tiếp cận

**Đổi tất cả truy vấn doanh thu từ `Order.createdAt` sang `Order.deliveredAt`** (chỉ áp dụng cho các truy vấn đã filter `status = 'DELIVERED'`).

### 5.2 Vì sao đây là cách tốt nhất

| Tiêu chí | Lý do |
|----------|-------|
| **Đúng nghiệp vụ** | Doanh thu chỉ phát sinh khi giao hàng thành công, đặc biệt với COD (chiếm phần lớn ở VN) |
| **Tận dụng field có sẵn** | `Order.deliveredAt` đã có trong schema và được set chính xác bởi `orderService.adminUpdateOrderStatus`. Không cần migration mới |
| **Đơn giản, ít rủi ro** | Chỉ thay tên cột trong query. Không thay đổi schema/API contract. Frontend không cần sửa |
| **Nhất quán UI** | `OrderStatusHistory` đã hiển thị "Đã giao hàng — 17:41 27 thg 4" → user kỳ vọng doanh thu rơi vào 27/04 |
| **Theo chuẩn ngành** | Shopee, Tiki, Shopify đều dùng thời điểm đơn hoàn thành để ghi nhận doanh thu |

### 5.3 Files cần sửa

**`backend/src/services/reportService.ts`** — Sửa 7 truy vấn (#1–#7 trong bảng ở mục 2.2):
- Đổi `WHERE "createdAt" >=/<=` → `WHERE "deliveredAt" >=/<=`
- Đổi `DATE("createdAt")` → `DATE("deliveredAt")`
- Đổi `EXTRACT(... FROM "createdAt")` → `EXTRACT(... FROM "deliveredAt")`
- Đổi `MAX(o."createdAt") AS "lastOrderDate"` → `MAX(o."deliveredAt") AS "lastOrderDate"` (trong `getCustomerAnalytics`)

**`backend/src/services/reportService.ts`** — Sửa thêm bug phụ #8 (`getTopSellingProducts`):
- Đổi từ `prisma.orderItem.groupBy` (không filter trạng thái đơn) sang raw SQL có JOIN `orders` để lọc `o.status = 'DELIVERED'`

### 5.4 Vẫn giữ `createdAt` cho

- `prisma.order.count()` đếm đơn theo tháng (`reportService.ts:58-59`) — KPI "Số đơn tháng này" tính theo ngày tạo (đúng)
- Sheet "Đơn hàng" trong export (`reportService.ts:400-419`) — danh sách tất cả đơn, không phải doanh thu

### 5.5 Trade-off / rủi ro

1. **Đơn `DELIVERED` có `deliveredAt = NULL`** (đơn giao trước khi field này được thêm vào):
   - Sau fix sẽ bị loại khỏi báo cáo
   - **Pre-flight check bắt buộc** trước khi sửa code:
     ```sql
     SELECT COUNT(*) FROM orders
     WHERE status = 'DELIVERED' AND "deliveredAt" IS NULL;
     ```
   - Nếu kết quả `> 0` → chạy backfill: `UPDATE orders SET "deliveredAt" = "updatedAt" WHERE status = 'DELIVERED' AND "deliveredAt" IS NULL;`

2. **Múi giờ**: `parseDateRange` parse `"2026-04-27"` thành UTC midnight. Đơn giao lúc 17:41 VN = 10:41 UTC, **vẫn nằm trong** khoảng UTC `[27/04 00:00, 27/04 23:59]` → fix hôm nay đủ để giải quyết test case của user. Vấn đề múi giờ chính xác (đơn lúc 23:00–06:59 VN bị chệch 1 ngày) là **scope tách biệt**, sẽ follow-up sau bằng `AT TIME ZONE 'Asia/Ho_Chi_Minh'`.

3. **Đơn `RETURNED`**: Tự động bị loại khỏi doanh thu vì `status` không còn là `'DELIVERED'` — đây là hành vi đúng (không thu được tiền hoàn trả). **Không thay đổi trong scope này.**

## 6. Cách kiểm thử

Sau khi fix:

1. **Test A — Lặp lại scenario user**: Lọc `27/04 → 27/04` → kỳ vọng `Tổng doanh thu = ₫5,560,000`, biểu đồ có cột tại 27/04, doanh thu theo danh mục có 2 dòng (Bông tai + Lắc tay).
2. **Test B — Đơn DELIVERED khác**: Tạo/chuyển đơn `DELIVERED` ngày 20/04 → lọc `20/04 → 20/04` → kỳ vọng đơn xuất hiện.
3. **Test C — Đơn chưa giao không được tính**: Đơn `PENDING/CONFIRMED/SHIPPING` → kỳ vọng không có doanh thu.
4. **Test D — Export XLSX**: File phải có dòng doanh thu khớp UI.
5. **Test E — Cross-check**: Số đơn DELIVERED ở dashboard khớp tab "Đã giao hàng" trong Quản lý đơn hàng.
6. **Test F — Type check**: `cd backend && npx tsc --noEmit` không lỗi.

## 7. Tóm tắt 1 dòng

**Bug**: Báo cáo doanh thu lọc theo `createdAt` thay vì `deliveredAt` → đơn tạo `09/04` giao `27/04` không xuất hiện khi lọc `27/04`.

**Fix**: Đổi 7 truy vấn trong `backend/src/services/reportService.ts` từ `createdAt` sang `deliveredAt` (field này đã được set sẵn chính xác bởi `orderService.adminUpdateOrderStatus`). Kèm sửa bug phụ ở `getTopSellingProducts` (thiếu filter `status = 'DELIVERED'`).

---

## 8. Mở rộng XLSX export (28/04/2026)

Sau khi fix doanh thu, sheet **"Đơn hàng"** trong file XLSX cũng cần đồng bộ — trước đó nó lọc theo `createdAt` nên khi user lọc `27/04 → 27/04` thì sheet rỗng, dù có 3 đơn được giao trong ngày đó.

### Đã thực hiện

**Backfill 1 đơn cũ** — `ORD-20260408-004` có `status = 'DELIVERED'` nhưng `deliveredAt = NULL`. Đã set `deliveredAt = updatedAt` (= `19/04/2026 07:33`) để đơn này còn xuất hiện trong báo cáo doanh thu sau khi đổi sang lọc theo `deliveredAt`.

**Sheet "Đơn hàng"** — đổi filter sang **OR**:
```ts
where.OR = [
  { createdAt: { gte: from, lte: to } },
  { deliveredAt: { gte: from, lte: to } },
];
```
→ Bao gồm đơn được TẠO trong kỳ HOẶC đơn được GIAO trong kỳ (không double-count vì query trên cùng bảng `orders`, mỗi `id` xuất hiện 1 lần).

**Mở rộng từ 5 cột → 17 cột**:
1. Mã đơn
2. Khách hàng (`recipientName`)
3. SĐT (`recipientPhone`)
4. Email (`user.email ?? guestEmail`)
5. Số SP (`SUM(items.quantity)`)
6. Tạm tính (`subtotal`)
7. Giảm giá (`discountAmount`)
8. Mã voucher (`voucher.code ?? ''`)
9. Phí vận chuyển (`shippingFee`)
10. Tổng tiền (`totalAmount`)
11. Trạng thái (đã dịch VN)
12. TT thanh toán (`payment.status`, đã dịch VN)
13. Phương thức TT (`payment.method`, đã dịch VN)
14. Ngày tạo (`createdAt`, format `DD/MM/YYYY HH:mm`)
15. Ngày giao (`deliveredAt`, có thể rỗng nếu chưa giao)
16. Mã vận đơn (`trackingNumber`)
17. Địa chỉ giao (gộp 4 trường: số nhà, phường, quận, tỉnh)

**Format chung áp dụng tất cả sheet**:
- Tiền tệ: `numFmt = '#,##0 ₫'` (giá trị số gốc giữ nguyên để Excel sort/sum, hiển thị có dấu phẩy + ký hiệu ₫)
- Ngày: `numFmt = 'dd/mm/yyyy'` hoặc `'dd/mm/yyyy hh:mm'`
- Trạng thái đơn / TT thanh toán / Phương thức TT / Trạng thái sản phẩm: dịch sang tiếng Việt qua map hardcode trong `reportService.ts`

**Helpers thêm vào `reportService.ts`**:
- `ORDER_STATUS_VI`, `PAYMENT_STATUS_VI`, `PAYMENT_METHOD_VI`, `PRODUCT_STATUS_VI` — bản dịch
- `applyColumnFormat(ws, colIndex, numFmt)` — áp format cho mọi cell data trong cột
- `formatAddress(parts)` — gộp địa chỉ
- `toDate(d)` — chuyển string/Date về Date object để Excel áp date format

### Edge cases đã xử lý

- Đơn guest (`userId = NULL`) → email lấy từ `guestEmail`
- Đơn không có voucher → cột "Mã voucher" rỗng, "Giảm giá" = 0
- Đơn không có Payment record (defensive) → hiển thị "—"
- Đơn `DELIVERED` chưa có `deliveredAt` → đã backfill 1 đơn duy nhất; sau fix mọi đơn delivered đều có
- Đơn cả tạo và giao trong kỳ → hiện 1 lần (không double)

### Edge cases còn lại (out of scope)

- Múi giờ UTC vs VN cho ranh giới ngày — chưa fix, scope tách biệt
- Nếu `> 1000` đơn trong kỳ → bị cắt, hiện không có cảnh báo (theo lựa chọn của user)

