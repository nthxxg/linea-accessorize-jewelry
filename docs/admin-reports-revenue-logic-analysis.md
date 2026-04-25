# Phân tích logic tính doanh thu trang Báo cáo (Admin)

> **Tài liệu điều tra — KHÔNG phải bug report.**
> Người dùng test: đặt đơn ngày 20/04/2026 → admin xác nhận (`CONFIRMED`) → lọc báo cáo 20/04–20/04 thì `Top 5 ngày doanh thu cao nhất` hiện **0 VND**.
> Kết luận sau khi quét mã + xác nhận nghiệp vụ với người dùng: **đúng thiết kế**, không phải bug chính. Nhưng trong quá trình điều tra phát hiện **4 vấn đề phụ** cần được ghi lại.

---

## Mục lục

1. [Tóm tắt điều tra](#1-tóm-tắt-điều-tra)
2. [Quy tắc nghiệp vụ đã xác nhận](#2-quy-tắc-nghiệp-vụ-đã-xác-nhận)
3. [Vòng đời đơn hàng & thời điểm ghi nhận](#3-vòng-đời-đơn-hàng--thời-điểm-ghi-nhận)
4. [Logic tính doanh thu từng thành phần UI](#4-logic-tính-doanh-thu-từng-thành-phần-ui)
5. [Phân tích kịch bản test 20/04/2026](#5-phân-tích-kịch-bản-test-20042026)
6. [Các vấn đề phụ phát hiện được](#6-các-vấn-đề-phụ-phát-hiện-được)
7. [Câu hỏi mở để thảo luận](#7-câu-hỏi-mở-để-thảo-luận)

---

## 1. Tóm tắt điều tra

### Hiện tượng ban đầu
Đơn `ORD-20260420-001` (7,790,000 ₫), đặt 20:38 ngày 20/04, admin xác nhận lúc 20:40. Trang `/quan-tri/bao-cao` lọc khoảng `20/04/2026 – 20/04/2026` nhưng **"Tổng doanh thu" = 0₫**, **"Top 5 ngày" hiện "20/04 = 0₫"**.

### Nguyên nhân cơ học
Mọi query doanh thu trong `backend/src/services/reportService.ts` đều có điều kiện cứng:
```sql
WHERE status = 'DELIVERED'
```
Đơn test của người dùng đang ở trạng thái `CONFIRMED` → không match → không được tính.

### Kết luận
- **Đây là hành vi đúng thiết kế** — người dùng đã xác nhận quy tắc nghiệp vụ "chỉ ghi nhận doanh thu khi đơn `DELIVERED`".
- Để doanh thu của đơn `ORD-20260420-001` hiện lên: admin cần chuyển đơn qua `PACKAGING → SHIPPING → DELIVERED`.

### Các vấn đề phụ phát hiện (thực sự là bug/gap, xem mục 6)
1. Query "Top selling" **không lọc trạng thái đơn** → đếm cả đơn bị huỷ.
2. Query "Doanh thu theo danh mục" dùng `OrderItem.totalPrice` thay vì phân bổ theo `Order.totalAmount` → **không trừ discount cấp đơn** → số tổng không khớp với "Tổng doanh thu".
3. Múi giờ: frontend gửi `"2026-04-20"`, backend parse thành UTC → **sai lệch 1 ngày** cho đơn đặt 00:00–06:59 giờ VN.
4. Transition `DELIVERED` **ghi đè `Payment.paidAt`** → mất dấu vết thời điểm thực tế VNPay callback thanh toán.
5. UX: trang Báo cáo **không có chú thích** "Doanh thu chỉ tính đơn đã giao" → user dễ hiểu nhầm là bug.

---

## 2. Quy tắc nghiệp vụ đã xác nhận

> **Doanh thu chỉ được ghi nhận khi đơn hàng đạt trạng thái `DELIVERED` (đã giao thành công).**

### Tại sao chọn cách này?

**Nguyên tắc kế toán (revenue recognition):** Doanh thu chỉ được công nhận khi **nghĩa vụ thực hiện đã hoàn tất** — tức là hàng đã đến tay khách. Trước đó, đơn vẫn có thể huỷ, trả, thất bại giao hàng → nếu tính DT sớm thì báo cáo bị thổi phồng và phải điều chỉnh hồi tố.

### So sánh với thực tế

| Hệ thống | Cách ghi nhận DT |
|---|---|
| **Dự án này** | Chỉ `DELIVERED` |
| **Shopee Seller Center** | Hiển thị 2 bảng: "Doanh thu thực nhận" (đơn đã hoàn tất) + "Doanh thu đang xử lý" (đơn đang vận chuyển) |
| **Tiki Seller** | Tính từ khi đơn được giao hàng thành công (giống dự án) |
| **Shopify** | Cho merchant cấu hình — mặc định tính từ khi payment = paid |

### Ưu & nhược điểm

- **Ưu:** Con số ổn định, không bị dao động khi khách huỷ/trả đơn. Không có "điều chỉnh âm" cuối tháng. Dễ đối soát với kế toán.
- **Nhược:** Admin **không thấy được doanh thu tiềm năng** trong ngày (đơn đang CONFIRMED/SHIPPING không xuất hiện). Muốn theo dõi realtime phải nhìn tab "Đơn hàng" (group theo status) để đếm thủ công.
- **Hệ quả UX:** User mới có thể hiểu nhầm, nghĩ rằng đơn CONFIRMED đã phải hiện DT. Nên thêm chú thích trên UI (xem vấn đề #5, mục 6).

---

## 3. Vòng đời đơn hàng & thời điểm ghi nhận

### Enum trạng thái

**`OrderStatus`** (`backend/prisma/schema.prisma:41-50`):
```
PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED
                                              ↓
                                         RETURN_REQUESTED → RETURNED
PENDING/CONFIRMED → CANCELLED
```

**`PaymentStatus`** (`schema.prisma:58-63`): `PENDING`, `PAID`, `FAILED`, `REFUNDED`

**`ProductStatus`**: `DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `INACTIVE`, `DELETED` — **KHÔNG có trạng thái "SOLD"**. Sản phẩm không bao giờ được đánh dấu là "đã bán"; thay vào đó hệ thống quản lý qua `stockQuantity` và số lượng trên `OrderItem`.

### Bảng thời điểm các trường được set

| Sự kiện | `Order.status` | `Order.deliveredAt` | `Payment.status` | `Payment.paidAt` | `stockQuantity` | Email gửi? |
|---|---|---|---|---|---|---|
| Khách đặt đơn (COD) | `PENDING` | null | `PENDING` | null | **Trừ ngay** | `order-confirmation` |
| Khách đặt đơn (VNPay) | `PENDING` | null | `PENDING` | null | **Trừ ngay** | — |
| VNPay callback thành công | `CONFIRMED` (auto) | null | `PAID` | **now()** | — | `vnpay-payment-success` |
| VNPay callback thất bại | `PENDING` | null | `FAILED` | null | — | — |
| Admin click "Xác nhận" (COD) | `CONFIRMED` | null | `PENDING` (**không đổi**) | null | — | — |
| Admin thanh toán thủ công (`/manual`) | `CONFIRMED` (nếu đang PENDING) | null | `PAID` | now() | — | — |
| Admin click "Đóng gói" | `PACKAGING` | null | — | — | — | — |
| Admin click "Gửi đi" | `SHIPPING` | null | — | — | — | — |
| Admin click "Đã giao" | `DELIVERED` | **now()** | `PAID` (auto) | **now()** (ghi đè!) | — | `delivery-confirmed` |
| Khách huỷ đơn (PENDING) | `CANCELLED` | null | không đổi | không đổi | **Hoàn lại** | `order-cancelled` |
| Admin huỷ đơn | `CANCELLED` | null | không đổi | không đổi | **Hoàn lại** | `order-cancelled` |

**Tham khảo mã nguồn:**
- Tạo đơn: `backend/src/services/orderService.ts:31-288`
  - Set `status: 'PENDING'` ở dòng 163
  - Trừ tồn kho ở dòng 194-214
- Transition status: `orderService.ts:432-507`
  - Ma trận hợp lệ ở dòng 432-441
  - Set `deliveredAt` + auto-PAID ở dòng 475-480
- VNPay callback: `backend/src/services/paymentService.ts:82-168`
  - Set `Payment.paidAt` + chuyển `Order.status = CONFIRMED` ở dòng 122-158

---

## 4. Logic tính doanh thu từng thành phần UI

Trang `/quan-tri/bao-cao` render bởi `src/pages/admin/AdminReports.tsx`. Có 4 tab chính: **Doanh thu / Sản phẩm / Đơn hàng / Khách hàng**.

### Bảng tra cứu tổng hợp

| Thành phần UI | Endpoint | Hàm service | Filter status | Field ngày | Field tiền | Kết luận |
|---|---|---|---|---|---|---|
| Card "Tổng doanh thu" | `/reports/revenue-comparison` | `getRevenueByDayWithComparison` | `DELIVERED` | `createdAt` | `Order.totalAmount` | ✓ Đúng |
| Card "Giá trị đơn TB" | `/reports/revenue-comparison` | — (tính từ tổng) | `DELIVERED` | `createdAt` | `totalAmount / count` | ✓ Đúng |
| Card "Tăng trưởng DT" | `/reports/revenue-comparison` | — (compare mode) | `DELIVERED` | `createdAt` | `Order.totalAmount` | ✓ Đúng |
| Chart "Doanh thu theo ngày" | `/reports/revenue-comparison` | `revenueForRange` | `DELIVERED` | `createdAt` | `Order.totalAmount` | ✓ Đúng (fill 0 ngày trống) |
| Bảng "Top 5 ngày DT cao nhất" | `/reports/revenue-comparison` (sort client-side) | — (FE sort `current[]`) | `DELIVERED` | `createdAt` | `Order.totalAmount` | ✓ Đúng |
| Chart "Doanh thu theo danh mục" | `/reports/revenue-by-category` | `getRevenueByCategory` | `o.status = 'DELIVERED'` | `o.createdAt` | **`oi.totalPrice`** ⚠️ | **Vấn đề #2** |
| Tab "Sản phẩm" > Top selling | `/reports/top-selling` | `getTopSellingProducts` | **(không có)** ⚠️ | — | `oi.totalPrice` | **Vấn đề #1** |
| Tab "Đơn hàng" | `/reports/orders-by-status` | `getOrdersByStatus` | group-by mọi status | — | count | ✓ Đúng |
| Tab "Khách hàng" | `/reports/customer-analytics` | `getCustomerAnalytics` | `o.status = 'DELIVERED'` | `o.createdAt` | `o.totalAmount` | ✓ Đúng |

### Trích đoạn query quan trọng

#### 4.1 "Doanh thu theo ngày" + "Top 5 ngày" (dùng chung endpoint)

**File:** `backend/src/services/reportService.ts:139-151`
```sql
SELECT
  DATE("createdAt")::text AS date,
  COALESCE(SUM("totalAmount"), 0)::float AS revenue,
  COUNT(id)::int AS "orderCount"
FROM orders
WHERE "createdAt" >= ${start}
  AND "createdAt" <= ${end}
  AND status = 'DELIVERED'
GROUP BY DATE("createdAt")
ORDER BY date ASC
```

**Frontend** (`src/pages/admin/AdminReports.tsx:252-258`) sort client-side để lấy Top 5:
```tsx
const top5Days = useMemo(() => {
  const curr = revenueComparison?.current ?? [];
  return [...curr]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((d) => ({ date: toDisplay(d.date), revenue: d.revenue }));
}, [revenueComparison]);
```
→ **Top 5 dùng cùng dữ liệu với "Doanh thu theo ngày"**, không phải query riêng.

#### 4.2 "Doanh thu theo danh mục"

**File:** `backend/src/services/reportService.ts:250-268`
```sql
SELECT
  c.id, c.name,
  COALESCE(SUM(oi."totalPrice"), 0)::float AS revenue,
  COUNT(DISTINCT o.id)::int AS orderCount
FROM categories c
LEFT JOIN products p ON p."categoryId" = c.id
LEFT JOIN order_items oi ON oi."productId" = p.id
LEFT JOIN orders o ON o.id = oi."orderId"
  AND o.status = 'DELIVERED'
  AND o."createdAt" >= ${startDate}
  AND o."createdAt" <= ${endDate}
GROUP BY c.id, c.name
HAVING COALESCE(SUM(oi."totalPrice"), 0) > 0
```
**⚠️ Chú ý**: dùng `oi.totalPrice` (= `unitPrice × quantity` của từng dòng item) **không trừ** `Order.discountAmount`. Xem vấn đề #2 ở mục 6.

#### 4.3 "Top selling sản phẩm"

**File:** `reportService.ts:318-324`
```typescript
prisma.orderItem.groupBy({
  by: ['productId'],
  _sum: { quantity: true, totalPrice: true },
  orderBy: { _sum: { quantity: 'desc' } },
  take: limit,
});
```
**⚠️ Không có `where`** → tính cả OrderItem từ đơn `PENDING`, `CANCELLED`, `RETURNED`. Xem vấn đề #1.

#### 4.4 "Customer analytics"

**File:** `reportService.ts:363-379`
```sql
FROM users u
LEFT JOIN orders o ON o."userId" = u.id AND o.status = 'DELIVERED'
WHERE u.role = 'CUSTOMER' AND u."isActive" = true
```
✓ Đúng — chỉ tính đơn DELIVERED khi tính `totalSpending` và `lastOrderDate`.

### Luồng dữ liệu (tóm tắt)

```
User chọn ngày 20/04/2026 trên UI
         ↓
AdminReports.tsx:66 → toIsoDate() → "2026-04-20"
         ↓
useRevenueComparison({dateFrom: "2026-04-20", dateTo: "2026-04-20"})
         ↓ HTTP GET
/api/reports/revenue-comparison?dateFrom=2026-04-20&dateTo=2026-04-20&compare=false
         ↓
reportService.ts:8-12 → parseDateRange()
  from = new Date("2026-04-20")              → 2026-04-20T00:00:00.000Z UTC
  to   = new Date("2026-04-20T23:59:59.999Z") → 2026-04-20T23:59:59.999Z UTC
         ↓ SQL
SELECT ... WHERE createdAt BETWEEN :from AND :to AND status = 'DELIVERED'
         ↓
Trả về: current = []  (vì đơn 20/04 đang ở CONFIRMED, không match)
         ↓
Frontend: top5Days = [] → UI hiện "20/04 | 0₫" (do chart fill ngày trống = 0)
```

---

## 5. Phân tích kịch bản test 20/04/2026

### Diễn biến thực tế

1. **20:38 ngày 20/04/2026 (giờ VN)** — Khách đặt đơn qua Checkout
   - `POST /api/orders`
   - Order tạo với: `status = 'PENDING'`, `totalAmount = 7,790,000`, `createdAt = 2026-04-20T13:38:00Z` (UTC)
   - Payment tạo với: `method = 'COD'`, `status = 'PENDING'`, `paidAt = null`
   - Stock sản phẩm `XMXMH000170` bị trừ 1
   - Email `order-confirmation` được gửi

2. **20:40 ngày 20/04/2026** — Admin click "Xác nhận" trên trang quản lý đơn
   - `PUT /api/orders/cmo78qge5000rzu925m1k3q24/status` với body `{ status: 'CONFIRMED' }`
   - Order update: `status = 'CONFIRMED'`, **`deliveredAt` vẫn null**, **`Payment.paidAt` vẫn null**
   - `OrderStatusHistory` tạo record `PENDING → CONFIRMED`

3. **Admin mở `/quan-tri/bao-cao` lọc 20/04–20/04**
   - Frontend gửi `GET /reports/revenue-comparison?dateFrom=2026-04-20&dateTo=2026-04-20`
   - Backend parse: `from = 2026-04-20T00:00:00Z`, `to = 2026-04-20T23:59:59.999Z`
   - SQL thực thi:
     ```sql
     SELECT DATE("createdAt"), SUM("totalAmount") FROM orders
     WHERE "createdAt" BETWEEN '2026-04-20T00:00:00Z' AND '2026-04-20T23:59:59.999Z'
       AND status = 'DELIVERED'
     GROUP BY DATE("createdAt")
     ```
   - Đơn test có `createdAt = 2026-04-20T13:38:00Z` → **nằm trong khoảng ngày** ✓
   - Nhưng `status = 'CONFIRMED'` → **không pass filter** ✗
   - Kết quả query: `rows = []`

4. **Backend fill ngày trống** (`reportService.ts:153-168`)
   - Trả về `current = [{ date: "2026-04-20", revenue: 0, orderCount: 0 }]`

5. **Frontend hiển thị**
   - Chart "Doanh thu theo ngày": điểm 20/04 = 0₫
   - Card "Tổng doanh thu": `currentTotal = 0` → hiện **đ0**
   - Bảng "Top 5 ngày": `top5Days = [{date: "20/04", revenue: 0}]` → hiện **"20/04 | đ0"**

### Để DT hiện đúng, admin cần:
1. `CONFIRMED → PACKAGING` (`PUT /api/orders/:id/status` với `status: 'PACKAGING'`)
2. `PACKAGING → SHIPPING` (kèm `trackingNumber`)
3. `SHIPPING → DELIVERED` → lúc này `Order.deliveredAt = now()`, `Payment.status = PAID`, query report sẽ match và hiện **7,790,000₫**.

---

## 6. Các vấn đề phụ phát hiện được

### Vấn đề #1 — Top selling sản phẩm không lọc trạng thái đơn
- **Hiện trạng**: `reportService.ts:318-324` — `prisma.orderItem.groupBy` không có `where` clause nào liên quan đến `order.status`.
- **Hệ quả cụ thể**: Nếu có 10 đơn PENDING đặt sản phẩm A mỗi đơn 2 cái (sau đó bị khách huỷ hết), bảng "Top selling" vẫn sẽ hiện sản phẩm A đứng đầu với `totalQuantity = 20`. Không nhất quán với quy tắc "chỉ DELIVERED tính" của các thành phần khác trên cùng trang.
- **Mức độ**: 🟠 Medium — không sai số DT nhưng làm decision về hàng hoá sai lệch.
- **Khuyến nghị**: Thêm filter `where: { order: { status: 'DELIVERED' } }` vào `groupBy`. Hoặc viết raw SQL join với bảng `orders` để lọc status.

### Vấn đề #2 — DT theo danh mục dùng `OrderItem.totalPrice`, không trừ discount
- **Hiện trạng**: `reportService.ts:256` — `SUM(oi."totalPrice")` trong khi các query khác dùng `Order.totalAmount`.
  - `OrderItem.totalPrice` = `unitPrice × quantity` của 1 dòng item
  - `Order.totalAmount` = `subtotal + shippingFee - discountAmount`
- **Hệ quả cụ thể**:
  > Ngày 20/04 có 1 đơn DELIVERED:
  > - 1 sản phẩm, `unitPrice = 10,000,000`, `quantity = 1`
  > - `subtotal = 10,000,000`, `discount = 2,000,000` (voucher), `shippingFee = 0`, `totalAmount = 8,000,000`
  >
  > - Card "Tổng doanh thu" hiện: **8,000,000₫**
  > - Chart "DT theo danh mục" hiện (cho danh mục đó): **10,000,000₫**
  >
  > → Lệch 2M, người đọc báo cáo bối rối vì tổng 2 view không đối soát được.
- **Mức độ**: 🔴 High — sai lệch con số khi có đơn dùng voucher.
- **Khuyến nghị**: Phân bổ `Order.discountAmount` theo tỷ lệ `oi.totalPrice / Order.subtotal` cho từng OrderItem, rồi tính DT = `oi.totalPrice - allocated_discount`. Hoặc đơn giản hơn: dùng subtotal ở cả 2 view để nhất quán (chấp nhận cả 2 đều không trừ discount, miễn là giống nhau).

### Vấn đề #3 — Múi giờ UTC vs Việt Nam (UTC+7)
- **Hiện trạng**: `reportService.ts:8-12`
  ```typescript
  function parseDateRange(dateFrom?: string, dateTo?: string) {
    return {
      from: dateFrom ? new Date(dateFrom) : undefined,
      to: dateTo ? new Date(dateTo + 'T23:59:59.999Z') : undefined,
    };
  }
  ```
  Frontend gửi `"2026-04-20"` (string local). `new Date("2026-04-20")` được parse thành `2026-04-20T00:00:00.000Z` UTC (nghĩa là **07:00 giờ VN**).
- **Hệ quả cụ thể**: Đơn đặt lúc 03:00 ngày 20/04 giờ VN = `2026-04-19T20:00:00Z` UTC. User lọc "20/04–20/04" thì range là `2026-04-20T00Z – 2026-04-20T23:59:59Z`. Đơn này có `createdAt = 2026-04-19T20Z` → **nằm ngoài range** → không được tính mặc dù theo thời gian thực VN nó là ngày 20/04.
  - Ngược lại: đơn đặt 02:00 ngày 21/04 VN = `2026-04-20T19:00Z` UTC → bị tính vào ngày 20/04.
- **May mắn trong kịch bản test**: đơn đặt 20:38 VN = 13:38 UTC ngày 20/04 → vẫn nằm trong range UTC ngày 20/04.
- **Mức độ**: 🟠 Medium — sai 1 ngày cho ~29% giờ trong ngày (0:00–06:59 VN).
- **Khuyến nghị**: Dùng `AT TIME ZONE 'Asia/Ho_Chi_Minh'` trong SQL, hoặc cộng offset ở backend khi parse (`new Date(dateFrom + 'T00:00:00+07:00')`).

### Vấn đề #4 — VNPay `paidAt` bị ghi đè khi DELIVERED
- **Hiện trạng**: `orderService.ts:475-480`
  ```typescript
  if (data.status === 'DELIVERED') {
    updateData.deliveredAt = new Date();
    await tx.payment.update({
      where: { orderId },
      data: { status: 'PAID', paidAt: new Date() },
    });
  }
  ```
  Logic này chạy cho **mọi phương thức thanh toán**, kể cả VNPay đã `PAID` từ trước.
- **Hệ quả cụ thể**: Đơn VNPay thanh toán lúc 10:00, giao hàng thành công lúc 15:00. `Payment.paidAt` ban đầu là `10:00`, sau DELIVERED bị ghi đè thành `15:00` → **mất dấu vết thời điểm thực tế khách đã trả tiền**. Ảnh hưởng: đối soát ngân hàng VNPay khó, báo cáo AR/cashflow sai.
- **Mức độ**: 🔴 High — mất dữ liệu, ảnh hưởng kế toán.
- **Khuyến nghị**: Kiểm tra `payment.status !== 'PAID'` trước khi update, chỉ set `paidAt` nếu đang PENDING. Hoặc thêm điều kiện `payment.method === 'COD'` vì chỉ COD cần auto-PAID khi DELIVERED.

### Vấn đề #5 — UI thiếu chú thích về quy tắc ghi nhận DT
- **Hiện trạng**: `src/pages/admin/AdminReports.tsx` không có tooltip/helper text nào giải thích "Doanh thu chỉ tính đơn đã giao thành công (DELIVERED)".
- **Hệ quả**: User (cả admin thật lẫn reviewer capstone) dễ nhìn ra "0 VND" và nghĩ đây là bug. Tốn thời gian debug cho những thứ đúng thiết kế.
- **Mức độ**: 🟡 Low — chỉ là UX, không ảnh hưởng số liệu.
- **Khuyến nghị**: Thêm 1 dòng chú thích ngay dưới date picker, ví dụ:
  > *"Doanh thu được ghi nhận khi đơn hàng đã giao thành công. Đơn đang xử lý không được tính."*

---

## 7. Câu hỏi mở để thảo luận

Trước khi quyết định sửa hay không sửa các vấn đề ở mục 6, cần thảo luận với người dùng:

1. **Có muốn thêm card "Đơn đang xử lý" hiển thị doanh thu tiềm năng không?**
   Ví dụ: card mới hiển thị tổng `totalAmount` của các đơn `CONFIRMED + PACKAGING + SHIPPING` trong ngày — giúp admin theo dõi realtime, không ảnh hưởng card "Tổng doanh thu" chính.

2. **Có muốn fix vấn đề #1 (Top selling không filter status)?**
   Trade-off: nếu fix, báo cáo trong tháng đầu có thể rỗng (chưa có đơn DELIVERED nào). Nên thêm dropdown "Tính đơn đã giao / Tính tất cả đơn" để user chọn.

3. **Có muốn fix vấn đề #2 (DT theo danh mục không trừ discount)?**
   Nếu có, cần quyết định: (a) phân bổ chính xác theo tỷ lệ, hoặc (b) đơn giản hoá cả 2 view cùng dùng subtotal (chấp nhận cả 2 đều không trừ discount).

4. **Có muốn fix vấn đề #3 (múi giờ)?**
   Việc này cần cân nhắc vì nó ảnh hưởng tất cả các query report. Cần test cẩn thận với data hiện có để không làm thay đổi lịch sử báo cáo.

5. **Vấn đề #4 (VNPay paidAt overwrite) có gấp không?**
   Nếu dự án chưa có đơn VNPay nào thật hoặc chỉ test, có thể để sau. Nếu đã/sắp go-live, nên fix ngay trước khi có đơn thật.

6. **Vấn đề #5 (UI chú thích) — có muốn thêm ngay không?**
   Đây là fix nhanh (1 dòng `<p>` trong JSX), không rủi ro nghiệp vụ. Khuyến nghị làm luôn.

---

## Phụ lục — File & dòng tham chiếu

### Backend
| Chức năng | File | Dòng |
|---|---|---|
| `parseDateRange` | `backend/src/services/reportService.ts` | 8-12 |
| `dateFilter` | `backend/src/services/reportService.ts` | 15-23 |
| `getDashboardCounts` (Tổng DT all-time) | `backend/src/services/reportService.ts` | 34-50 |
| `revenueForRange` (core query) | `backend/src/services/reportService.ts` | 139-169 |
| `getRevenueByDayWithComparison` | `backend/src/services/reportService.ts` | 186-243 |
| `getRevenueByCategory` | `backend/src/services/reportService.ts` | 245-271 |
| `getOrdersByStatus` | `backend/src/services/reportService.ts` | 273-283 |
| `getTopSellingProducts` (⚠️ không filter) | `backend/src/services/reportService.ts` | 318-347 |
| `getCustomerAnalytics` | `backend/src/services/reportService.ts` | 351-382 |
| `createOrder` (set PENDING) | `backend/src/services/orderService.ts` | 31-288 |
| `VALID_TRANSITIONS` matrix | `backend/src/services/orderService.ts` | 432-441 |
| DELIVERED auto-PAID (⚠️ ghi đè) | `backend/src/services/orderService.ts` | 475-480 |
| VNPay callback set paidAt | `backend/src/services/paymentService.ts` | 122-158 |
| Enum `OrderStatus` | `backend/prisma/schema.prisma` | 41-50 |
| Enum `PaymentStatus` | `backend/prisma/schema.prisma` | 58-63 |
| Model `Order` | `backend/prisma/schema.prisma` | 451-492 |

### Frontend
| Chức năng | File | Dòng |
|---|---|---|
| Component trang Báo cáo | `src/pages/admin/AdminReports.tsx` | toàn file |
| `toIsoDate` (format yyyy-MM-dd) | `src/pages/admin/AdminReports.tsx` | 66 |
| State date range | `src/pages/admin/AdminReports.tsx` | 196-203 |
| `top5Days` logic | `src/pages/admin/AdminReports.tsx` | 252-258 |
| Render "Top 5 ngày" | `src/pages/admin/AdminReports.tsx` | 449-477 |
| `adminService.getRevenueComparison` | `src/services/adminService.ts` | 429-439 |
| `adminService.getRevenueByCategory` | `src/services/adminService.ts` | 441-450 |
| `useRevenueComparison` hook | `src/hooks/useAdminQueries.ts` | 60-69 |

### Tài liệu liên quan
- `docs/reporting-statistics-analysis.md` — phân tích trang Thống kê trước đây
- `docs/admin-reports-compare-period-analysis.md` — phân tích tính năng "So sánh kỳ trước"
- `docs/demo-order-cod-workflow.md` — kịch bản demo đơn COD
