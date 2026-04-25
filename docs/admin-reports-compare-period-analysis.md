# Phân tích & kế hoạch khắc phục — Tính năng "So sánh kỳ trước" (Admin Báo cáo)

> **Mã module:** Admin Reports — tab Doanh thu
> **Ngày lập tài liệu:** 20/04/2026
> **Người yêu cầu:** User (admin testing)
> **Phạm vi đã chốt với user:**
> 1. Chỉ tab **Doanh thu** (3 tab còn lại giữ nguyên).
> 2. Cơ chế so sánh: **Kỳ trước cùng độ dài**.
> 3. Thay thế KPI "Tăng trưởng doanh thu" cứng (tháng hiện tại vs tháng trước) bằng chỉ số tính theo kỳ người dùng chọn.

---

## 1. Bối cảnh — Vì sao cần phân tích?

Trong lúc thực hiện demo/kiểm thử module `admin/reports`:

1. User đăng nhập tài khoản admin → mở trang `localhost:8080/quan-tri/bao-cao`.
2. User chọn ngày bắt đầu (13/04/2026), ngày kết thúc (14/04/2026).
3. User tích checkbox "So sánh kỳ trước".
4. **Kỳ vọng:** Giao diện hiển thị dữ liệu so sánh giữa 13–14/04 và kỳ liền trước (ví dụ 11–12/04).
5. **Thực tế:** Giao diện **không thay đổi gì**. Checkbox bật hay tắt đều cho UI giống nhau.

User muốn biết:
- Vì sao tính năng này được thiết kế? Nó dùng để làm gì?
- Tại sao test không ra kết quả? Tính năng đã được implement đầy đủ chưa?
- Có cách nào khắc phục tối ưu?

---

## 2. Hiện trạng — Tính năng hoạt động thực sự như thế nào?

### 2.1 Trace từng hành động của user

| Hành động user | Điều thực sự xảy ra trong code |
|---|---|
| Chọn ngày 13/04 | State React `dateFrom` cập nhật → **không được truyền đi đâu cả** |
| Chọn ngày 14/04 | State `dateTo` cập nhật → **không được truyền đi đâu cả** |
| Tích "So sánh kỳ trước" | State `comparePrev` cập nhật → **không được đọc ở bất kỳ chỗ nào khác** |
| Bỏ tích checkbox | UI **y hệt** — không refetch, không đổi component |

### 2.2 Điểm gây hiểu nhầm quan trọng

Trong ảnh chụp màn hình user gửi, thẻ KPI "Tổng doanh thu" vẫn hiển thị dòng `+100.0% so với kỳ trước`. Người đọc dễ tưởng đó là kết quả so sánh giữa 13–14/04 và 11–12/04. **Nhưng không phải.**

Con số `+100.0%` này được backend tính theo logic **cố định**:
- Lấy doanh thu **tháng hiện tại** (01/04/2026 → hôm nay)
- So với doanh thu **tháng trước** (01/03/2026 → 31/03/2026)
- Không quan tâm user đã chọn ngày nào ở date picker

Vị trí code cứng: `backend/src/services/reportService.ts:23–72` (function `getDashboardCounts`).

→ **Vấn đề kép:**
- (a) Checkbox "So sánh kỳ trước" hoàn toàn vô tác dụng.
- (b) Số % đang hiển thị lại **không khớp với khoảng ngày user chọn** → dễ dẫn đến hiểu nhầm số liệu.

---

## 3. Vì sao tính năng được thiết kế? Mục đích là gì?

Đây là **pattern chuẩn** trong hầu hết hệ thống e-commerce analytics. Ví dụ thực tế:

- **Shopify Analytics:** Có ô "Compared to: Previous period / Previous year / No comparison".
- **Google Analytics 4:** Khi chọn khoảng thời gian, có toggle "Compare" để đối chiếu kỳ trước cùng độ dài.
- **Shopee Seller Center, WooCommerce, Tiki Mall:** Đều có chức năng tương tự.

### 3.1 Dùng để làm gì trong nghiệp vụ?

1. **Đánh giá hiệu quả chiến dịch** — ví dụ admin Linea chạy khuyến mãi 15–22/04, muốn biết doanh thu 8 ngày đó có cao hơn 8 ngày liền trước (07–14/04) không.
2. **Phát hiện xu hướng bất thường nhanh** — biểu đồ hai đường (kỳ hiện tại + kỳ trước) giúp phát hiện sụt giảm đột ngột.
3. **Ra quyết định vận hành** — có nên gia hạn khuyến mãi? Có sản phẩm nào doanh thu sụt bất thường?

### 3.2 Ví dụ minh hoạ cho capstone

> Giả sử Linea có một đợt giảm giá 15–22/04 (8 ngày). Admin mở tab Doanh thu, chọn `from = 15/04`, `to = 22/04`, tích "So sánh kỳ trước".
>
> Hệ thống tự động tính kỳ đối chiếu: `07/04 → 14/04` (8 ngày liền trước).
>
> Kết quả mong muốn:
> - Thẻ KPI: "Tổng doanh thu 25.000.000đ, **+32% so với kỳ trước** (07/04 – 14/04: 18.900.000đ)"
> - Biểu đồ: hai đường, đường đậm là 15–22/04, đường mờ là 07–14/04.
> - → Admin kết luận: chiến dịch hiệu quả, doanh thu tăng 32%.

---

## 4. Nguyên nhân cụ thể — Tại sao tính năng không chạy?

Tính năng **chưa bao giờ được implement xuyên suốt** cả 3 lớp. Chi tiết:

### 4.1 Frontend — `src/pages/admin/AdminReports.tsx`

| Dòng | Nội dung | Vấn đề |
|---|---|---|
| 153–156 | Khai báo 3 state (`dateFrom`, `dateTo`, `comparePrev`) | State mồ côi — không hook nào phụ thuộc |
| 160 | `useRevenue("30d")` | **Hardcode** `"30d"` → không truyền ngày user chọn |
| 161 | `useAdminDashboard()` | Không nhận tham số |
| 227–230 | Render `<Checkbox checked={comparePrev} ...>` | UI có, nhưng value không đi đâu |
| 261–263 | Hiển thị `revenueGrowth` | Lấy từ `dashboard.revenueGrowth` (MoM cứng) |
| 273–287 | `<AreaChart>` chỉ có **một** `<Area dataKey="revenue">` | Không có series thứ hai cho kỳ trước |

### 4.2 Lớp hook & service client

- `src/hooks/useAdminQueries.ts:18–58` — không hook nào nhận ngày hay flag compare.
- `src/services/adminService.ts:350–388` — không method nào gửi tham số compare lên backend.
- `src/types/api.types.ts` — kiểu `RevenueDataPoint` chỉ có `{ date, revenue }` — không có chỗ chứa dữ liệu kỳ trước.

### 4.3 Backend — `backend/src/controllers/reportController.ts` + `reportService.ts`

- `GET /reports/dashboard` — không nhận tham số.
- `GET /reports/revenue` — nhận `range`, `dateFrom`, `dateTo` nhưng **không** có `compare`.
- `reportService.getRevenueByDay()` (dòng 74–94) — chỉ query một kỳ duy nhất.
- `reportService.getDashboardCounts()` (dòng 23–72) — tính `revenueGrowth` cứng theo tháng.
- **Không có helper** nào để tính "kỳ trước cùng độ dài" trong toàn bộ backend.

### 4.4 Kết luận

Đây **không phải bug logic**. Đây là **feature gap** — UI đã vẽ xong nhưng chưa có một dòng code nào nối nó với dữ liệu thật. Toàn bộ đường truyền: `frontend state → API client → backend service → database` đều thiếu.

---

## 5. Phương án đề xuất

### 5.1 Nguyên tắc chung

Implement **end-to-end** cho tab Doanh thu: wire toàn bộ chuỗi `checkbox → state → hook → service → API → backend service → Prisma`.

### 5.2 Cách tính "kỳ trước cùng độ dài"

Nếu user chọn:
- `from = 2026-04-13`
- `to = 2026-04-14`

Thuật toán:
- `duration = to - from + 1 ngày = 2 ngày`
- `prevTo = from - 1 ngày = 2026-04-12`
- `prevFrom = prevTo - (duration - 1) = 2026-04-11`

Công thức tổng quát (tính theo millisecond):
```
prevEnd   = from - 1ms
prevStart = prevEnd - (to - from)
```

### 5.3 Thay đổi chi tiết theo từng file

#### Backend

**1. `backend/src/services/reportService.ts`**

- Thêm helper:
  ```typescript
  function getPreviousPeriodRange(from: Date, to: Date): { prevFrom: Date; prevTo: Date } {
    const duration = to.getTime() - from.getTime();
    const prevTo = new Date(from.getTime() - 1);
    const prevFrom = new Date(prevTo.getTime() - duration);
    return { prevFrom, prevTo };
  }
  ```

- Thêm method mới `getRevenueByDayWithComparison`:
  - Input: `{ dateFrom, dateTo, compare }`.
  - Gọi query doanh thu cho kỳ hiện tại và (nếu `compare = true`) kỳ trước **song song** bằng `Promise.all` để tránh waterfall (theo CLAUDE.md → React Performance Rules).
  - Trả về:
    ```typescript
    {
      current: Array<{ date: string; revenue: number }>;
      previous?: Array<{ date: string; revenue: number }>;
      summary: {
        currentTotal: number;
        previousTotal: number | null;
        growthPct: number | null;
        currentOrders: number;
        previousOrders: number | null;
        avgOrderValue: number;
      };
    }
    ```
  - Áp dụng filter `status = 'DELIVERED'` nhất quán với code cũ (dòng 88).

**2. `backend/src/controllers/reportController.ts`**

- Sửa handler `revenueByMonth` (dòng 13–36):
  - Parse thêm `compare` (string `"true"`) từ `req.query`.
  - Nếu có `dateFrom`/`dateTo` → gọi method mới, trả `RevenueComparisonResponse`.
  - Nếu chỉ có `range` (để nguyên hành vi cũ) → vẫn trả mảng `RevenueDataPoint[]` để không phá chỗ khác (ví dụ widget Dashboard overview).

**3. `backend/src/routes/reportRoute.ts`** — không sửa (query param tự động pass-through).

#### Frontend

**4. `src/types/api.types.ts` (hoặc nơi định nghĩa type trong `adminService.ts`)**

- Thêm `RevenueComparisonResponse` như trên.
- Giữ nguyên `RevenueDataPoint` để không phá các chỗ đang dùng `range`.

**5. `src/services/adminService.ts`**

- Sửa signature `getRevenue(params: { range?: string; dateFrom?: string; dateTo?: string; compare?: boolean })`.
- Khi có `dateFrom`/`dateTo` → truyền query string tương ứng, parse theo `RevenueComparisonResponse`.
- Khi chỉ có `range` → giữ nguyên.

**6. `src/hooks/useAdminQueries.ts`**

- Sửa `useRevenue` nhận object `{ dateFrom, dateTo, compare }`.
- `queryKey` gồm cả 3 field → cache React Query tự invalidate khi user đổi ngày hoặc toggle checkbox.

**7. `src/pages/admin/AdminReports.tsx` (thay đổi chính)**

- Dòng 160: thay
  ```tsx
  const { data: revenueData } = useRevenue("30d");
  ```
  bằng:
  ```tsx
  const { data: revenueData } = useRevenue({
    dateFrom: dateFrom?.toISOString(),
    dateTo: dateTo?.toISOString(),
    compare: comparePrev,
  });
  ```

- Logic `revenueGrowth` (dòng 171): đọc từ `revenueData.summary.growthPct` thay vì `dashboard.revenueGrowth`.

- Thẻ KPI (dòng 260–264):
  - Khi `comparePrev = false` → ẩn/đổi sub-text (không hiển thị % so sánh gây hiểu nhầm).
  - Khi `comparePrev = true` → hiển thị ví dụ "+32,4% so với kỳ trước (11/04 – 12/04)".

- Biểu đồ `<AreaChart>`:
  - Khi `comparePrev = true` → merge `current` và `previous` theo index ngày (Ngày 1, Ngày 2, …) và render **hai `<Area>`**:
    - Đường đậm: kỳ hiện tại (màu brand).
    - Đường mờ/dashed: kỳ trước (màu xám).
  - Thêm `<Legend>` để phân biệt.
  - Tooltip custom: hiển thị cả hai giá trị khi compare bật.

- File i18n `src/locales/vi/admin.json`: thêm khoá mới (ví dụ `reports.revenue.previousPeriod`, `reports.revenue.compareHint`, `reports.revenue.periodLabel`).

### 5.4 Các tình huống biên cần xử lý

- **User không chọn ngày** → default 30 ngày gần nhất (giữ nguyên default `subDays(new Date(), 29)` tại dòng 153–154). Khi compare bật → kỳ trước là 30 ngày trước đó.
- **Kỳ trước không có dữ liệu** → `previous = []`, `growthPct = null` → UI hiển thị "—" thay vì "+Infinity%".
- **`from === to`** (chọn 1 ngày duy nhất) → kỳ trước là đúng 1 ngày liền trước.
- **Múi giờ** → backend đã append `T23:59:59.999Z` ở `parseDateRange` (dòng 9). Cần test kỹ với dữ liệu biên để tránh lệch ngày giữa UTC và Asia/Ho_Chi_Minh.

---

## 6. Ảnh hưởng các module liên quan (Checklist)

- [ ] **Module Orders:** chỉ đọc orders `status = 'DELIVERED'` — **không ảnh hưởng**.
- [ ] **Module Products:** **không ảnh hưởng** (scope chỉ tab Doanh thu).
- [ ] **Module Dashboard** (`GET /reports/dashboard`): **giữ nguyên** để widget overview dashboard vẫn dùng được.
- [ ] **Module Export Report** (`GET /reports/export`): gọi `getRevenueByMonth` — **không đụng**.
- [ ] **Ba tab khác** (Sản phẩm, Đơn hàng, Khách hàng): **giữ nguyên** — nhưng UX sẽ hơi lạ (date picker hiển thị ở tab nhưng không lọc). Xem mục 9.

---

## 7. Trade-offs (Lợi — Hại)

| Quyết định | Ưu | Nhược |
|---|---|---|
| Chỉ sửa tab Doanh thu | Phạm vi nhỏ, triển khai nhanh, ít rủi ro regression | UX 3 tab còn lại không đổi khi user chọn ngày → có thể gây hiểu nhầm |
| Thay KPI MoM bằng % theo kỳ chọn | Nhất quán với date picker, loại bỏ số liệu misleading | Mất chỉ số MoM mặc định |
| Biểu đồ 2 đường cùng trục X | Dễ nhìn, so sánh trực quan | Phải căn trục (dùng "Ngày 1, 2, ...") vì ngày của 2 kỳ khác nhau |
| Backend response polymorphic (2 format) | Ít code, ít endpoint | TypeScript cần discriminated union để parse đúng |

---

## 8. Kế hoạch kiểm thử (Verification)

### 8.1 Unit test (backend)
- `getPreviousPeriodRange(2026-04-13, 2026-04-14)` → `{ prevFrom: 2026-04-11, prevTo: 2026-04-12 }`.
- `getRevenueByDayWithComparison({ compare: false })` → `previous = undefined`.

### 8.2 Manual end-to-end
1. Mở `/quan-tri/bao-cao` → chọn 01/04 – 07/04, **không** tích so sánh → biểu đồ 7 ngày, 1 đường; thẻ KPI không có % tăng trưởng (hoặc hiển thị ghi chú trung tính).
2. Tích "So sánh kỳ trước" → biểu đồ thêm đường thứ hai cho 25/03 – 31/03; thẻ KPI hiện `±X% so với kỳ trước (25/03 – 31/03)`.
3. Đổi sang 13/04 – 14/04 → UI refetch, đường kỳ trước chuyển sang 11/04 – 12/04.
4. Chọn khoảng không có đơn DELIVERED → biểu đồ phẳng 0; KPI hiện "—".

### 8.3 Data consistency (theo CLAUDE.md Data Consistency Rules)
- So sánh `summary.currentTotal` với tổng đơn DELIVERED ở `/quan-tri/don-hang` lọc cùng khoảng → phải khớp.

### 8.4 Regression
- 3 tab còn lại và Export vẫn hoạt động bình thường.
- Widget dashboard overview vẫn dùng `revenueGrowth` (MoM) như cũ.

---

## 9. Khuyến nghị mở (không block implement)

- **UX date picker ở 3 tab còn lại:** khi user đang đứng ở tab "Sản phẩm"/"Đơn hàng"/"Khách hàng", nên **ẩn hoặc disable** date picker + checkbox (vì không có effect). Làm rõ với user: dữ liệu ở các tab này là **tổng/tất cả** thời gian.
- **Mở rộng compare cho 3 tab còn lại** — nếu còn thời gian capstone, có thể mở rộng cùng pattern (khó nhất: top-selling + orders-by-status).

---

## 10. Files sẽ sửa (Critical Files)

### Backend
- `backend/src/services/reportService.ts` — thêm helper + method mới.
- `backend/src/controllers/reportController.ts` — mở rộng handler `revenueByMonth`.

### Frontend
- `src/pages/admin/AdminReports.tsx`
- `src/hooks/useAdminQueries.ts`
- `src/services/adminService.ts`
- `src/types/api.types.ts` (hoặc inline trong adminService.ts)
- `src/locales/vi/admin.json`

---

## 11. Các bước tiếp theo

1. **User đọc và phản hồi tài liệu này** — đồng ý / chỉnh sửa / loại bỏ mục nào.
2. Sau khi user duyệt → bắt đầu implement theo plan ở Mục 5.
3. Sau khi code xong → chạy kiểm thử ở Mục 8 → demo cho user.

> **Ghi chú:** theo `CLAUDE.md` → Troubleshooting & Debugging Workflow, không được implement trước khi user duyệt tài liệu này. Chờ phản hồi.
