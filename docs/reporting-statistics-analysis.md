# Phân Tích Module Báo Cáo & Thống Kê (Reporting & Statistics)

> **Ngày phân tích:** 17/04/2026  
> **Phạm vi:** Frontend (`AdminDashboard.tsx`, `AdminReports.tsx`) + Backend (`reportService.ts`, `reportController.ts`) + Database (Prisma schema)  
> **Trạng thái hiện tại:** Module đã có giao diện và API cơ bản, nhưng **toàn bộ tính năng đều bị lỗi** do tên trường dữ liệu giữa frontend và backend không khớp nhau.

---

## Mục Lục

1. [Tổng Quan Vấn Đề](#1-tổng-quan-vấn-đề)
2. [Phần A — Lỗi Nghiêm Trọng: Data Contract Mismatch](#phần-a--lỗi-nghiêm-trọng-data-contract-mismatch)
3. [Phần B — Tính Năng Có Giao Diện Nhưng Chưa Hoạt Động](#phần-b--tính-năng-có-giao-diện-nhưng-chưa-hoạt-động)
4. [Phần C — Tính Năng Phân Tích Chưa Được Xây Dựng](#phần-c--tính-năng-phân-tích-chưa-được-xây-dựng)
5. [Phần D — Cải Thiện Giao Diện (UI/UX)](#phần-d--cải-thiện-giao-diện-uiux)
6. [Ảnh Hưởng Liên Module](#5-ảnh-hưởng-liên-module)
7. [Kế Hoạch Sửa Lỗi Đề Xuất](#6-kế-hoạch-sửa-lỗi-đề-xuất)

---

## 1. Tổng Quan Vấn Đề

Module Báo cáo & Thống kê gồm 2 trang chính:

| Trang | Route | Chức năng |
|-------|-------|-----------|
| **Tổng quan** (Dashboard) | `/quan-tri` | 4 thẻ KPI, biểu đồ doanh thu, đơn hàng gần đây, cảnh báo sắp hết hàng |
| **Báo cáo** (Reports) | `/quan-tri/bao-cao` | 4 tab (Doanh thu, Sản phẩm, Đơn hàng, Khách hàng), bộ lọc ngày, so sánh kỳ trước, xuất báo cáo |

### Hiện trạng trên giao diện (từ ảnh chụp):
- **Tất cả 4 thẻ KPI hiển thị giá trị `0`** (dù database có dữ liệu)
- **Biểu đồ doanh thu trống**, trục X hiển thị `"Invalid Date"`
- **Bảng "Top 5 ngày doanh thu cao nhất"** hiển thị `₫NaN`
- **Bộ lọc ngày** có giao diện nhưng không ảnh hưởng đến dữ liệu
- **Checkbox "So sánh kỳ trước"** không hoạt động

**Nguyên nhân gốc:** Toàn bộ các endpoint API đều có **tên trường dữ liệu không khớp** giữa backend response và frontend interface. Frontend đọc các field không tồn tại → nhận `undefined` → hiển thị `0`, `NaN`, hoặc `Invalid Date`.

---

## Phần A — Lỗi Nghiêm Trọng: Data Contract Mismatch

### A1. Dashboard Stats — Tên trường không khớp

**Mức độ:** CRITICAL — Khiến tất cả 4 thẻ KPI luôn hiển thị `0`

| Backend trả về (`reportService.ts:35-41`) | Frontend đọc (`adminService.ts:25-32`) |
|---|---|
| `users` | `totalCustomers` |
| `products` | `totalProducts` |
| `orders` | `totalOrders` |
| `revenue` | `totalRevenue` |
| *(không có)* | `revenueGrowth` |
| *(không có)* | `orderGrowth` |

**Luồng lỗi:**
1. Backend `getDashboardCounts()` trả về `{ users: 50, products: 120, orders: 30, revenue: 5000000 }`
2. Frontend truy cập `dashboard.totalRevenue` → `undefined` → `formatVND(undefined ?? 0)` → hiển thị `₫0`
3. Tương tự cho `totalOrders`, `totalCustomers`, `totalProducts` — tất cả đều `undefined`

**File liên quan:**
- Backend: `backend/src/services/reportService.ts` dòng 35-41
- Frontend: `src/services/adminService.ts` dòng 25-32
- Hiển thị: `src/pages/admin/AdminDashboard.tsx` dòng 170-174

---

### A2. Revenue Data — Cấu trúc dữ liệu hoàn toàn khác nhau

**Mức độ:** CRITICAL — Khiến biểu đồ doanh thu trống và bảng hiển thị `₫NaN`

| Backend trả về (`reportService.ts:56-69`) | Frontend đọc (`adminService.ts:34-37`) |
|---|---|
| `month` (number, vd: `4`) | `date` (string, vd: `"2026-04-15"`) |
| `year` (number, vd: `2026`) | *(không có)* |
| `total` (number) | `revenue` (number) |

**Luồng lỗi trên Dashboard (`AdminDashboard.tsx:147-149`):**
```js
// Backend trả về: { month: 4, year: 2026, total: 5000000 }
// Frontend truy cập: point.date → undefined
new Date(undefined).toLocaleDateString("vi-VN", ...) → "Invalid Date"
// point.revenue → undefined → biểu đồ hiển thị NaN
```

**Luồng lỗi trên Báo cáo (`AdminReports.tsx:147-148`):**
```js
// d.date → undefined → d.date.length → TypeError hoặc empty
// d.revenue → undefined → top5Days sort by NaN → "₫NaN"
```

**File liên quan:**
- Backend: `backend/src/services/reportService.ts` dòng 56-69
- Frontend type: `src/services/adminService.ts` dòng 34-37
- Dashboard chart: `src/pages/admin/AdminDashboard.tsx` dòng 145-151
- Reports chart: `src/pages/admin/AdminReports.tsx` dòng 147-150

---

### A3. Revenue API `range` Param — Frontend gửi nhưng Backend không đọc

**Mức độ:** CRITICAL — API luôn trả về 12 tháng mặc định bất kể frontend chọn khoảng thời gian nào

| Frontend gửi | Backend nhận |
|---|---|
| `GET /reports/revenue?range=30d` | Đọc `req.query.months` (không phải `range`) |
| `range=7d`, `range=30d`, `range=90d` | `months` luôn fallback `12` |

**Luồng lỗi:**
1. Frontend gọi `adminService.getRevenue("30d")` → gửi `GET /reports/revenue?range=30d`
2. Backend `reportController.ts:15`: `const months = parseInt(req.query.months, 10) || 12` → `months` param không tồn tại → mặc định `12`
3. Parameter `range=30d` bị bỏ qua hoàn toàn

**File liên quan:**
- Frontend: `src/services/adminService.ts` dòng 383-388
- Backend: `backend/src/controllers/reportController.ts` dòng 15

---

### A4. Order Status — Case Mismatch (chữ hoa/chữ thường)

**Mức độ:** HIGH — Khiến tỷ lệ hoàn thành và tỷ lệ huỷ luôn hiển thị `0%`

| Backend trả về (Prisma enum) | Frontend so sánh |
|---|---|
| `"DELIVERED"` | `"Delivered"` |
| `"CANCELLED"` | `"Cancelled"` |
| `"PENDING"` | `"Pending"` |

**Luồng lỗi (`AdminReports.tsx:164-169`):**
```js
// Backend: [{ status: "DELIVERED", count: 15 }, { status: "CANCELLED", count: 3 }]
// Frontend:
const deliveredCount = ordersByStatus.find(o => o.status === "Delivered")?.count ?? 0;
// "DELIVERED" !== "Delivered" → find() trả về undefined → count = 0
```

**File liên quan:**
- Backend: `backend/src/services/reportService.ts` dòng 74-84
- Frontend: `src/pages/admin/AdminReports.tsx` dòng 164-169

---

### A5. Products By Category — Tên trường không khớp

**Mức độ:** HIGH — Biểu đồ "Sản phẩm theo danh mục" trống

| Backend trả về (`reportService.ts:108-112`) | Frontend đọc (`adminService.ts:409`) |
|---|---|
| `categoryId` | *(không sử dụng)* |
| `categoryName` | `category` |
| `productCount` | `count` |

**Luồng lỗi (`AdminReports.tsx:176-177`):**
```js
// Backend: { categoryId: "xxx", categoryName: "Nhẫn", productCount: 25 }
// Frontend: c.category → undefined, c.count → undefined
// Biểu đồ PieChart và BarChart đều nhận dữ liệu undefined
```

**File liên quan:**
- Backend: `backend/src/services/reportService.ts` dòng 98-113
- Frontend type: `src/services/adminService.ts` dòng 409
- Biểu đồ: `src/pages/admin/AdminReports.tsx` dòng 176-178

---

### A6. Top Selling Products — Cấu trúc dữ liệu hoàn toàn khác nhau

**Mức độ:** HIGH — Tab "Sản phẩm" hiển thị sai hoàn toàn

| Backend trả về (`reportService.ts:130-133`) | Frontend đọc (`adminService.ts:44-50`) |
|---|---|
| `product: { id, name, slug, price }` | `productId` |
| *(không có)* | `productName` |
| `totalSold` (number) | `totalQuantity` |
| *(không có)* | `totalRevenue` |
| *(không có)* | `imageUrl` |

**Vấn đề:**
- Backend trả về object lồng (`product.name`), frontend đọc flat field (`productName`)
- `totalRevenue` không tồn tại trong backend response — backend chỉ trả về `totalSold` (số lượng bán)
- Frontend tính tổng doanh thu từ `totalRevenue` → `undefined` → `NaN`

**File liên quan:**
- Backend: `backend/src/services/reportService.ts` dòng 115-134
- Frontend type: `src/services/adminService.ts` dòng 44-50
- Hiển thị: `src/pages/admin/AdminReports.tsx` dòng 187-189, 327-329

---

## Phần B — Tính Năng Có Giao Diện Nhưng Chưa Hoạt Động

### B1. Bộ Lọc Ngày Không Hoạt Động

**Trang ảnh hưởng:** Báo cáo (`/quan-tri/bao-cao`)

**Mô tả:** Giao diện có 2 bộ chọn ngày (Từ ngày — Đến ngày) nhưng giá trị `dateFrom` / `dateTo` **không được truyền vào bất kỳ API hook nào**.

```tsx
// AdminReports.tsx:127-128
const [dateFrom, setDateFrom] = useState<Date>(subDays(new Date(), 29));
const [dateTo, setDateTo] = useState<Date>(new Date());

// Nhưng hook gọi API với giá trị cố định:
const { data: revenueData } = useRevenue("30d");  // Luôn là "30d"
const { data: dashboard } = useAdminDashboard();   // Không nhận param ngày
```

**Cần sửa:** Truyền `dateFrom` và `dateTo` vào các hook API để dữ liệu thay đổi theo khoảng thời gian người dùng chọn.

---

### B2. So Sánh Kỳ Trước Không Hoạt Động

**Trang ảnh hưởng:** Báo cáo (`/quan-tri/bao-cao`)

**Mô tả:** Checkbox "So sánh kỳ trước" có state `comparePrev` nhưng:
- Không có logic tính toán kỳ trước
- Không có API endpoint so sánh 2 khoảng thời gian
- Không có UI hiển thị dữ liệu so sánh (overlay biểu đồ, cột so sánh)

```tsx
// AdminReports.tsx:129
const [comparePrev, setComparePrev] = useState(false);
// → Giá trị này không được sử dụng ở bất kỳ đâu khác
```

---

### B3. Xuất Báo Cáo XLSX/PDF Không Thực Sự Hoạt Động

**Mô tả:** Dialog xuất báo cáo cho phép chọn 3 định dạng (CSV, XLSX, PDF) nhưng:
- **CSV:** Hoạt động đúng
- **XLSX:** Trả về file CSV với đuôi `.xlsx` (không phải file Excel thật)
- **PDF:** Trả về file CSV với đuôi `.pdf` (không phải file PDF thật)

```ts
// reportController.ts:86-92
// For xlsx and pdf, fall back to CSV for now
const csv = reportService.exportToCsv(data);
const ext = format === 'xlsx' ? 'xlsx' : 'pdf';
res.setHeader('Content-Type', 'text/csv; charset=utf-8');  // Content-Type vẫn là CSV!
```

**Hậu quả:** Người dùng tải file `.xlsx` nhưng không mở được bằng Excel vì thực chất là file CSV.

---

### B4. Biểu Đồ "Sản Phẩm Theo Danh Mục" Đặt Sai Vị Trí

**Trang ảnh hưởng:** Tab "Doanh thu" trong Báo cáo

**Mô tả:** Trong tab "Doanh thu", có biểu đồ cột "Sản phẩm theo danh mục" hiển thị **số lượng sản phẩm** (product count) theo từng danh mục. Đây không phải là thông tin về doanh thu — nó thuộc tab "Sản phẩm" hơn.

**Vấn đề:** Ngay cả khi sửa lỗi field mismatch, biểu đồ này vẫn hiển thị sai ngữ cảnh:
- Tab "Doanh thu" nên hiển thị **doanh thu theo danh mục** (tổng tiền bán được mỗi danh mục)
- Nhưng hiện tại hiển thị **số lượng sản phẩm theo danh mục** (bao nhiêu sản phẩm trong mỗi danh mục)

---

### B5. Growth Metrics (Tăng Trưởng) Chưa Được Tính Toán

**Trang ảnh hưởng:** Dashboard + Tab Doanh thu (Reports)

**Mô tả:**
- Frontend interface định nghĩa `revenueGrowth` và `orderGrowth` (optional)
- Backend `getDashboardCounts()` **không tính** các chỉ số tăng trưởng
- Giao diện hiển thị `0.0%` vì giá trị mặc định là `0`

**Cần bổ sung:** Backend cần so sánh dữ liệu tháng hiện tại với tháng trước để tính:
- `revenueGrowth = ((revenueTháng này - revenueTháng trước) / revenueTháng trước) * 100`
- `orderGrowth = ((ordersTháng này - ordersTháng trước) / ordersTháng trước) * 100`

---

## Phần C — Tính Năng Phân Tích Chưa Được Xây Dựng

Dưới đây là các tính năng phân tích quan trọng cho một hệ thống e-commerce trang sức nhưng **chưa có trong project**.

### C1. Doanh Thu Theo Danh Mục

**Mô tả:** Hiện tại chỉ có thống kê **số lượng sản phẩm** theo danh mục (bao nhiêu sản phẩm Nhẫn, Vòng tay, Dây chuyền...) nhưng chưa có **doanh thu theo danh mục** (danh mục nào bán được nhiều tiền nhất).

**Cần thêm:**
- API: `GET /reports/revenue-by-category` — JOIN `orders` + `order_items` + `products` + `categories`, SUM `totalPrice` GROUP BY `categoryId`
- Frontend: Biểu đồ cột doanh thu theo danh mục trong tab "Doanh thu"

**Ý nghĩa kinh doanh:** Giúp chủ cửa hàng biết danh mục nào sinh lợi nhuận cao nhất để tập trung đầu tư.

---

### C2. Phân Tích Lợi Nhuận (Profit Analysis)

**Mô tả:** Database đã có trường `costPrice` trên `OrderItem` và `Product` nhưng chưa có báo cáo lợi nhuận.

**Cần thêm:**
- Lợi nhuận gộp = Doanh thu - Chi phí vốn (`SUM(unitPrice * quantity) - SUM(costPrice * quantity)`)
- Biên lợi nhuận % theo sản phẩm và danh mục
- Top sản phẩm có biên lợi nhuận cao nhất / thấp nhất

**Ý nghĩa kinh doanh:** Một sản phẩm bán chạy nhất chưa chắc đã là sản phẩm sinh lời nhiều nhất. Cần biết biên lợi nhuận để định giá hợp lý.

---

### C3. Phân Tích Đơn Hàng Trả / Hoàn (Return Analytics)

**Mô tả:** Database có model `ReturnRequest` và trạng thái `RETURN_REQUESTED`, `RETURNED` nhưng chưa có báo cáo:
- Tỷ lệ trả hàng (return rate)
- Lý do trả hàng phổ biến
- Giá trị hoàn tiền theo thời gian
- Sản phẩm bị trả nhiều nhất

**Ý nghĩa kinh doanh:** Nếu tỷ lệ trả hàng của một sản phẩm cao, có thể do mô tả sản phẩm không chính xác hoặc chất lượng không đạt.

---

### C4. Phân Tích Khách Hàng Chi Tiết

**Hiện tại:** Tab "Khách hàng" chỉ hiển thị 3 KPI tổng quát, không có biểu đồ hoặc bảng chi tiết.

**Cần thêm:**
- **Tỷ lệ khách hàng quay lại** (repeat customer rate): Bao nhiêu % khách hàng đặt > 1 đơn
- **Giá trị vòng đời khách hàng** (Customer Lifetime Value): Trung bình mỗi khách hàng chi bao nhiêu
- **Bảng top khách hàng** (đã có API `getCustomerAnalytics` nhưng chưa hiển thị trên frontend)
- **Phân bổ khách hàng mới vs cũ** theo tháng

---

### C5. Phân Tích Theo Phương Thức Thanh Toán

**Mô tả:** Database có model `Payment` với `method` (COD, VNPAY, BANK_TRANSFER) nhưng chưa có báo cáo:
- Tỷ lệ sử dụng từng phương thức thanh toán
- Doanh thu theo phương thức thanh toán
- Tỷ lệ thanh toán thành công / thất bại

---

### C6. Doanh Thu Theo Ngày (Thay Vì Theo Tháng)

**Hiện tại:** Backend `getRevenueByMonth()` chỉ GROUP BY tháng/năm. Giao diện ghi "Doanh thu theo ngày" nhưng dữ liệu thực tế là theo tháng.

**Cần thêm:** API `getRevenueByDay()` với GROUP BY ngày để biểu đồ hiển thị đúng xu hướng doanh thu hàng ngày, đặc biệt khi bộ lọc ngày hoạt động.

---

### C7. Thống Kê Tồn Kho Trong Báo Cáo

**Hiện tại:** Trang Kho hàng có thống kê tồn kho riêng, nhưng tab Báo cáo không có phần tồn kho.

**Cần thêm trong báo cáo:**
- Tỷ lệ xoay vòng tồn kho (inventory turnover)
- Sản phẩm "chết kho" (không bán được trong X ngày)
- Giá trị tồn kho theo danh mục

---

## Phần D — Cải Thiện Giao Diện (UI/UX)

### D1. Dashboard — Trang Tổng Quan

**Vấn đề hiện tại:**
1. **Thẻ KPI thiếu thông tin xu hướng:** Hiện tại 4 thẻ KPI hiển thị giá trị tĩnh, không có biểu tượng mũi tên lên/xuống cho xu hướng tăng/giảm (do `revenueGrowth` / `orderGrowth` chưa được tính)
2. **Biểu đồ doanh thu trống:** Do lỗi data mismatch
3. **Cảnh báo sắp hết hàng thiếu hình ảnh sản phẩm:** Các item trong "Cảnh báo sắp hết hàng" hiển thị ô trống thay vì hình ảnh sản phẩm
4. **Không có chỉ số so sánh:** Dòng "so với tháng trước" hiển thị nhưng không có giá trị thực

**Cải thiện đề xuất:**
- Thêm mini sparkline (biểu đồ thu nhỏ) trong mỗi thẻ KPI để thấy xu hướng 7 ngày
- Hiển thị badge % tăng/giảm có màu (xanh = tăng, đỏ = giảm)
- Thêm ảnh thumbnail cho sản phẩm sắp hết hàng
- Thêm link nhanh "Xem chi tiết" từ mỗi KPI card đến trang báo cáo tương ứng

### D2. Reports — Trang Báo Cáo

**Vấn đề hiện tại:**
1. **Bộ lọc ngày không ảnh hưởng dữ liệu** (lỗi logic, không phải UI)
2. **Tab "Khách hàng" rất sơ sài:** Chỉ có 3 KPI, không có biểu đồ hay bảng
3. **Thiếu preset khoảng thời gian nhanh:** Phải chọn ngày thủ công, không có nút "7 ngày", "30 ngày", "Quý này", "Năm nay"
4. **Biểu đồ không có empty state đẹp:** Khi không có dữ liệu, biểu đồ hiển thị trống thay vì thông báo "Chưa có dữ liệu"

**Cải thiện đề xuất:**
- Thêm preset buttons cho khoảng thời gian phổ biến (7 ngày, 30 ngày, 90 ngày, năm nay)
- Thêm empty state illustration + text khi không có dữ liệu
- Tab "Khách hàng" nên có bảng top khách hàng chi tiêu nhiều nhất (dữ liệu API `getCustomerAnalytics` đã có)
- Thêm button "Làm mới" (refresh) cho dữ liệu real-time

---

## 5. Ảnh Hưởng Liên Module

### Module liên quan và tác động:

- [ ] **Order (Đơn hàng):** Đang sử dụng `status` dạng enum UPPERCASE (`DELIVERED`, `CANCELLED`). Nếu frontend sửa sang UPPERCASE để khớp, cần kiểm tra tất cả các nơi khác sử dụng order status (trang danh sách đơn hàng, chi tiết đơn hàng).

- [ ] **Product (Sản phẩm):** Thống kê top sản phẩm bán chạy hiện tại chỉ có số lượng (`totalSold`), cần bổ sung `totalRevenue` = `SUM(unitPrice * quantity)` từ `OrderItem`. Nếu thay đổi response format của `getTopSellingProducts()`, cần kiểm tra xem có nơi nào khác gọi API này không.

- [ ] **Inventory (Kho hàng):** Trang Kho hàng có thống kê tồn kho riêng (`/api/inventory/stats`). Nếu thêm thống kê tồn kho vào Báo cáo, nên tái sử dụng API hiện có thay vì tạo mới.

- [ ] **Payment (Thanh toán):** Model `Payment` có `method` và `status` nhưng chưa được sử dụng trong báo cáo. Nếu thêm phân tích thanh toán, cần JOIN với `Order`.

- [ ] **Return (Trả hàng):** Model `ReturnRequest` tồn tại nhưng chưa có phân tích. Nếu thêm analytics, cần xác nhận cấu trúc dữ liệu và trạng thái trả hàng.

- [ ] **Export (Xuất báo cáo):** Nếu sửa response format của các API báo cáo, phải đồng thời cập nhật hàm `exportToCsv()` trong `reportService.ts` vì nó đọc trực tiếp field names từ data object.

### Rủi ro logic:
- Nếu thay đổi tên trường ở backend (ví dụ `users` → `totalCustomers`), cần kiểm tra hàm `exportToCsv()` có bị ảnh hưởng không
- Nếu thêm revenue daily API, cần xác nhận timezone xử lý nhất quán (UTC hay local timezone)
- Doanh thu chỉ tính đơn `DELIVERED` — nếu muốn tính cả đơn `CONFIRMED` hoặc `SHIPPING`, cần thảo luận rõ logic

---

## 6. Kế Hoạch Sửa Lỗi Đề Xuất

### Giai đoạn 1 — Sửa Data Contract Mismatch (Ưu tiên CAO NHẤT)

Sửa tên trường dữ liệu để frontend và backend khớp nhau. Có 2 hướng:

**Hướng A: Sửa Backend cho khớp Frontend** *(Khuyến nghị)*
- Backend trả về đúng tên trường mà frontend mong đợi
- Ưu điểm: Frontend không cần thay đổi gì, ít rủi ro hơn
- Nhược điểm: Cần cập nhật tất cả response format

**Hướng B: Sửa Frontend cho khớp Backend**
- Frontend đọc đúng tên trường mà backend trả về
- Ưu điểm: Backend ổn định
- Nhược điểm: Phải sửa nhiều file frontend (pages, hooks, types)

**Danh sách cần sửa (6 endpoint):**
1. `GET /reports/dashboard` — mapping `users`→`totalCustomers`, `products`→`totalProducts`, `orders`→`totalOrders`, `revenue`→`totalRevenue`
2. `GET /reports/revenue` — trả về `{ date, revenue }` thay vì `{ month, year, total }`; đọc param `range` thay vì `months`
3. `GET /reports/orders-by-status` — giữ nguyên format, nhưng frontend cần so sánh UPPERCASE
4. `GET /reports/products-by-category` — mapping `categoryName`→`category`, `productCount`→`count`
5. `GET /reports/top-selling` — flatten thành `{ productId, productName, totalQuantity, totalRevenue, imageUrl }`
6. Range param: Backend đọc `range` param và chuyển đổi thành `months` / `dateFrom` / `dateTo`

### Giai đoạn 2 — Kích Hoạt Tính Năng Đã Có UI

1. **Bộ lọc ngày:** Truyền `dateFrom`/`dateTo` vào hooks API
2. **Growth metrics:** Backend tính `revenueGrowth` và `orderGrowth`
3. **So sánh kỳ trước:** Thêm logic tính toán kỳ trước, hiển thị overlay trên biểu đồ

### Giai đoạn 3 — Revenue Daily API

Thêm endpoint `GET /reports/revenue-daily` GROUP BY ngày (thay vì tháng) để biểu đồ "Doanh thu theo ngày" hoạt động đúng.

### Giai đoạn 4 — Bổ Sung Analytics Mới

1. Doanh thu theo danh mục
2. Phân tích lợi nhuận
3. Customer analytics chi tiết (frontend cho API đã có)
4. Payment analytics
5. Return analytics

### Giai đoạn 5 — Export Format Thực

1. Tích hợp thư viện `exceljs` cho xuất XLSX
2. Tích hợp thư viện `pdfkit` cho xuất PDF

---

## Tóm Tắt

| Hạng mục | Số lượng | Mức độ |
|----------|----------|--------|
| Lỗi Data Contract Mismatch | 6 endpoint | CRITICAL |
| Tính năng có UI nhưng chưa hoạt động | 5 tính năng | HIGH |
| Tính năng phân tích thiếu | 7 tính năng | MEDIUM |
| Cải thiện UI/UX | 8 điểm | LOW-MEDIUM |

**Kết luận:** Module Báo cáo & Thống kê hiện tại có kiến trúc code tốt (tách biệt service/controller/hooks/pages) nhưng **không thể sử dụng được** vì tất cả 6 API endpoint đều có data contract mismatch giữa frontend và backend. Ưu tiên số 1 là sửa mapping dữ liệu — sau khi sửa xong, phần lớn giao diện sẽ tự động hoạt động đúng.
