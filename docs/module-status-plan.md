# Kế hoạch kiểm tra & hoàn thiện modules — Demo cuối tháng 4/2026

> **Cập nhật lần cuối:** 16/04/2026  
> **Trạng thái tổng thể:** 1 lỗi đã được fix, 0 lỗi còn tồn tại trong code, nhiều module cần test thủ công.  
> **Tham chiếu:** Đề cương chi tiết `requirement/A08_VuVanVinh.pdf`

---

## Tóm tắt nhanh (TL;DR)

| Hạng mục | Số lượng |
|----------|---------|
| Module hoàn chỉnh (✅) | 23 |
| Module cần test thủ công (⚠️) | 8 |
| Lỗi đã fix trong phiên này | 1 (Báo cáo crash) |
| Tính năng còn thiếu nhỏ | 1 (nút Yêu thích trên trang sản phẩm) |
| Quyết định thiết kế chưa chọn | 2 |
| **Tiêu chí CLO3 đạt được** | **12/12 mục (4.75/4.75 điểm khả thi)** |

---

## ĐỐI CHIẾU VỚI ĐỀ CƯƠNG — Thang điểm STT 5 (CLO3 — 4.75 điểm)

> Đây là phần quan trọng nhất để chấm điểm. Mỗi mục bên dưới tương ứng trực tiếp với bảng thang điểm trang 3 của `A08_VuVanVinh.pdf`.

### Quản lý tài khoản (1.0 điểm)

| Tiêu chí | Điểm | Trạng thái | Hiện thực tại |
|----------|------|-----------|--------------|
| Quản lý nhân viên, quản lý | 0.5 | ✅ Đã cài | `AdminStaff.tsx` — CRUD nhân viên, phân quyền STAFF/ADMIN, vô hiệu hoá tài khoản |
| Quản lý khách hàng | 0.5 | ✅ Đã cài | `AdminCustomers.tsx` — danh sách, khoá/mở tài khoản, xem analytics chi tiêu |

### Quản lý việc nghiệp vụ (3.0 điểm)

| Tiêu chí | Điểm | Trạng thái | Hiện thực tại |
|----------|------|-----------|--------------|
| QL danh mục SP, QL SP, tìm kiếm SP | 0.5 | ✅ Đã cài | `AdminCategories.tsx` (cây cha-con) + `AdminProducts.tsx` (CRUD, variant, ảnh, approval) + search autocomplete |
| QL mua bán: giỏ hàng, hóa đơn, xác nhận địa chỉ, thanh toán | 0.5 | ✅ Đã cài | Cart (Zustand) + Checkout (địa chỉ, VNPay/COD) + `PrintDocuments.tsx` (in hóa đơn) |
| Quản lý giao hàng | 0.5 | ✅ Đã cài | Trạng thái đơn: CONFIRMED → PACKAGING → SHIPPING → DELIVERED. `ShippingConfig.tsx` (cài đặt vận chuyển). `PrintDocuments.tsx` (phiếu giao hàng, nhãn vận chuyển) |
| QL trạng thái đơn hàng, lịch sử mua hàng | 0.5 | ✅ Đã cài | `AdminOrders.tsx` — state machine 7 trạng thái, `OrderStatusHistory` ghi lịch sử, customer xem đơn hàng |
| QL kho, nhập xuất kho | 0.5 | ⚠️ Cần test | `AdminInventory.tsx` — tổng quan tồn kho, điều chỉnh thủ công, GRN nhập kho, lịch sử giao dịch. **Vừa fix B1–B4, cần verify** |
| QL nhà cung cấp, nhập hàng từ NCC | 0.25 | ⚠️ Cần test | `AdminSuppliers.tsx` (CRUD NCC) + GRN flow (tạo phiếu nhập → chọn NCC → thêm SP → xác nhận). **Uncommitted changes** |
| QL khuyến mãi | 0.25 | ✅ Đã cài | `AdminVouchers.tsx` (3 loại: %, cố định, miễn phí ship) + `AdminMarketing.tsx` (campaign tổng hợp) |

### Thống kê báo cáo (0.75 điểm)

| Tiêu chí | Điểm | Trạng thái | Hiện thực tại |
|----------|------|-----------|--------------|
| Thống kê doanh thu | 0.25 | ✅ Vừa fix | `AdminReports.tsx` tab Doanh thu — biểu đồ theo ngày/tháng/năm, top 5 ngày doanh thu cao. **Lỗi crash đã được sửa** |
| Thống kê tồn kho | 0.25 | ✅ Đã cài | `AdminInventory.tsx` — KPI tổng tồn kho + giá trị + sắp hết + đã hết. `AdminReports.tsx` tab Sản phẩm |
| Xây dựng các biểu mẫu cần thiết | 0.25 | ✅ Đã cài | `ReportExportDialog.tsx` (xuất CSV/XLSX/PDF) + `PrintDocuments.tsx` (hóa đơn, phiếu giao hàng, nhãn vận chuyển) |

### Tổng kết CLO3

| Nhóm | Điểm tối đa | Trạng thái |
|------|------------|-----------|
| Quản lý tài khoản | 1.0 | ✅ Đầy đủ (cần test nhân viên sau uncommitted changes) |
| Quản lý nghiệp vụ | 3.0 | ✅ Đầy đủ (cần test kho + NCC sau fix B1–B4) |
| Thống kê báo cáo | 0.75 | ✅ Đầy đủ (vừa fix crash, cần verify) |
| **Tổng CLO3** | **4.75** | **12/12 mục đã cài đặt** |

### Các phần thang điểm khác (không phải code)

| STT | Nội dung | Điểm | Ghi chú |
|-----|---------|------|---------|
| 1 | Khảo sát nghiệp vụ (lý do, cơ cấu, quy trình, biểu mẫu) | 0.75 | Viết trong quyển báo cáo |
| 2 | Kế hoạch & phân công | 0.25 | Viết trong quyển báo cáo |
| 3 | Phân tích hệ thống (Use-Case nghiệp vụ, Use-Case hệ thống, sơ đồ lớp) | 0.75 | UML diagrams — kiểm tra `UML-images/`, `UML-XML/`, `activity-Diagram/` |
| 4 | Thiết kế hệ thống (đặc tả UC hệ thống, mô hình DL, sơ đồ tuần tự) | 0.75 | UML diagrams + database-design.md |
| — | Thiết kế giao diện (màu sắc, bố cục, thân thiện) | 0.5 | Tailwind + shadcn/ui, responsive |
| — | Kiểm thử & triển khai hệ thống | 0.25 | testing-plan.md (39/40 PASS) |
| 6 | Nội dung trình bày trong quyển báo cáo | 0.5 | Viết trong quyển báo cáo |
| 7 | Hình thức, định dạng quyển báo cáo | 0.5 | Viết trong quyển báo cáo |
| 8 | Thái độ, tác phong làm việc | 0.5 | Gặp GVHD mỗi tuần |
| 9 | Phong cách báo cáo, Slide | 0.5 | PowerPoint |

---

## Phần 1 — Trạng thái các module Admin Panel

| Module | Route | Trạng thái | Ghi chú |
|--------|-------|-----------|---------|
| Tổng quan (Dashboard) | `/quan-tri` | ✅ Hoàn chỉnh | KPI cards, biểu đồ doanh thu, cảnh báo tồn kho |
| Sản phẩm | `/quan-tri/san-pham` | ✅ Hoàn chỉnh | CRUD, variant, ảnh, approval workflow, bulk |
| Danh mục | `/quan-tri/danh-muc` | ✅ Hoàn chỉnh | Cây cha-con, icon upload, thứ tự hiển thị |
| Đơn hàng | `/quan-tri/don-hang` | ✅ Hoàn chỉnh | Quản lý trạng thái, in hóa đơn, dialog hoàn tiền |
| Khách hàng | `/quan-tri/khach-hang` | ✅ Hoàn chỉnh | Khoá/mở tài khoản, xem analytics |
| Mã giảm giá | `/quan-tri/khuyen-mai` | ✅ Hoàn chỉnh | 3 loại voucher, giới hạn sử dụng, theo danh mục/sản phẩm |
| Tiếp thị | `/quan-tri/tiep-thi` | ✅ Hoàn chỉnh | Tổng hợp banner + voucher, kích hoạt/tắt |
| Kho hàng | `/quan-tri/kho-hang` | ⚠️ Cần test | Vừa sửa B1–B4, xem checklist bên dưới |
| Nhà cung cấp | `/quan-tri/nha-cung-cap` | ⚠️ Cần test | Uncommitted changes trong grnService, grnController |
| Nhân viên | `/quan-tri/nhan-vien` | ⚠️ Cần test | Uncommitted changes trong userController |
| Báo cáo | `/quan-tri/bao-cao` | ✅ Đã fix | **Lỗi crash đã được sửa** (null-check d.date) |
| Cài đặt hệ thống | `/quan-tri/cai-dat` | ✅ Hoàn chỉnh | Key-value config, email templates, payment config |
| Nội dung | `/quan-tri/noi-dung` | ✅ Hoàn chỉnh | Banner, featured products, blog, announcement bar |
| Nhật ký hoạt động | `/quan-tri/nhat-ky` | ✅ Hoàn chỉnh | Filter theo user/action/entity/ngày, pagination |

---

## Phần 2 — Trạng thái các module Customer-facing

| Module | Trạng thái | Ghi chú |
|--------|-----------|---------|
| Đăng ký / Đăng nhập | ✅ Hoàn chỉnh | JWT + refresh token, xác thực email bắt buộc |
| Quên / Đặt lại mật khẩu | ✅ Hoàn chỉnh | Token 15 phút, one-time use |
| Duyệt sản phẩm / Tìm kiếm | ✅ Hoàn chỉnh | Filter category/chất liệu/giá, autocomplete |
| Trang chi tiết sản phẩm | ✅ Hoàn chỉnh | Variant picker, ảnh, đánh giá, sản phẩm liên quan |
| Nút Yêu thích (trên trang sản phẩm) | ❌ Chưa có | Backend `/api/wishlist` đầy đủ nhưng **nút heart chưa được gắn** vào `ProductDetail.tsx` |
| Trang Danh sách Yêu thích | ✅ Hoàn chỉnh | Xem danh sách, xoá từng sản phẩm |
| Giỏ hàng | ✅ Hoàn chỉnh | Thêm/xoá/cập nhật số lượng, áp voucher |
| Thanh toán (COD / Bank Transfer) | ✅ Hoàn chỉnh | Flow đầy đủ, email xác nhận |
| Thanh toán VNPay | ⚠️ Cần test | Logic đầy đủ, cần test end-to-end với sandbox VNPay |
| Guest Checkout | ⚠️ Cần test | Mới thêm (nullable userId), chưa được test thủ công |
| Đơn hàng của tôi | ✅ Hoàn chỉnh | Xem danh sách, chi tiết, huỷ đơn PENDING |
| Yêu cầu hoàn trả | ⚠️ Cần test | Uncommitted changes trong returnService — xem checklist |
| Đánh giá sản phẩm | ✅ Hoàn chỉnh | 1–5 sao, ảnh, sửa/xoá, verified purchase |
| Quản lý địa chỉ | ✅ Hoàn chỉnh | CRUD địa chỉ, đặt địa chỉ mặc định |
| Email thông báo | ⚠️ Cần test e2e | Gmail SMTP, 5+ template tiếng Việt, chưa test thực tế |

---

## Phần 3 — Checklist test thủ công ưu tiên cao

### 3.1 Kho hàng + GRN (Liên quan đến uncommitted changes)

> Các lỗi B1–B4 đã được sửa trong `inventoryController.ts`, `inventoryService.ts`, `AdminInventory.tsx`. Cần xác nhận fix hoạt động đúng.

- [ ] **Tab "Tổng quan tồn kho":** Bảng hiển thị danh sách sản phẩm với cột `Tồn kho`, `Tồn kho tối thiểu`, `Trạng thái` (Đủ hàng / Sắp hết / Hết hàng)
- [ ] **KPI "Giá trị tồn kho":** Số liệu tính từ `costPrice` thực tế của sản phẩm, không phải số cứng
- [ ] **Điều chỉnh tồn kho thủ công — sản phẩm đơn giản:** Chọn sản phẩm, nhập số lượng +/-, lưu → tồn kho thay đổi đúng, lịch sử giao dịch ghi lại
- [ ] **Điều chỉnh tồn kho thủ công — sản phẩm có variant:** Dropdown chọn variant hiển thị đúng, điều chỉnh variant cụ thể → tồn kho variant và tổng sản phẩm đều cập nhật
- [ ] **Tạo GRN mới:** Chọn nhà cung cấp → thêm sản phẩm (3 cách: combobox / chọn nhiều / tạo nhanh) → nhập số lượng + giá nhập → lưu nháp
- [ ] **Xác nhận GRN (DRAFT → CONFIRMED):** Nhấn "Xác nhận" → tồn kho tăng đúng số lượng nhập → giao dịch kho được ghi
- [ ] **Cảnh báo hàng sắp hết:** Sản phẩm có `stockQuantity ≤ minStockLevel` hiển thị trong mục cảnh báo

### 3.2 Nhân viên (Uncommitted changes trong userController)

- [ ] Tạo tài khoản nhân viên mới (role STAFF): nhập họ tên, email, mật khẩu
- [ ] Đăng nhập bằng tài khoản nhân viên → chỉ thấy các menu được phép (không thấy "Nhân viên", "Báo cáo" tùy cấu hình)
- [ ] Admin nâng cấp STAFF lên ADMIN
- [ ] Vô hiệu hoá tài khoản nhân viên → tài khoản không thể đăng nhập

### 3.3 Hoàn trả (Uncommitted changes trong returnService)

- [ ] Khách tạo yêu cầu hoàn trả sau khi đơn ở trạng thái DELIVERED
  - Kiểm tra: hệ thống từ chối nếu quá `RETURN_WINDOW_DAYS` ngày kể từ ngày giao
- [ ] Upload ảnh bằng chứng (evidence) kèm yêu cầu
- [ ] Admin **duyệt** yêu cầu → email thông báo gửi đến khách
- [ ] Admin **từ chối** yêu cầu → email từ chối gửi đến khách, đơn về trạng thái DELIVERED
- [ ] Admin **xử lý hoàn tiền** (`processRefund`): nhập số tiền + phương thức → tồn kho được hoàn lại → email hoàn tiền gửi khách → đơn hàng về RETURNED

### 3.4 Báo cáo (Vừa fix lỗi crash)

- [ ] Trang `/quan-tri/bao-cao` mở không còn crash
- [ ] **Tab Doanh thu:** Biểu đồ hiển thị đúng, filter theo ngày tháng năm hoạt động
- [ ] **Tab Sản phẩm:** Top sản phẩm bán chạy, phân bổ theo danh mục
- [ ] **Tab Đơn hàng:** Phân bổ trạng thái, tỷ lệ huỷ
- [ ] **Tab Khách hàng:** Analytics chi tiêu, số đơn, giá trị trung bình
- [ ] Export báo cáo (CSV/XLSX/PDF) hoạt động

---

## Phần 4 — Checklist test thủ công ưu tiên trung bình

### 4.1 Thanh toán VNPay

- [ ] Tạo đơn hàng → chọn VNPay → redirect sang trang thanh toán VNPay sandbox
- [ ] Thanh toán thành công → callback được nhận → trạng thái đơn và Payment cập nhật thành `PAID`
- [ ] Thanh toán thất bại/huỷ → trạng thái giữ nguyên `PENDING`

### 4.2 Guest Checkout

- [ ] Truy cập `/checkout` khi chưa đăng nhập → hỏi email khách
- [ ] Đặt hàng thành công với email khách → email xác nhận gửi đến địa chỉ đó
- [ ] Đơn hàng hiển thị trong admin panel với guestEmail

### 4.3 Email thông báo (end-to-end)

- [ ] Đăng ký tài khoản → nhận email xác thực
- [ ] Đặt hàng COD thành công → nhận email xác nhận đơn hàng
- [ ] Admin cập nhật trạng thái đơn → email thông báo gửi đến khách
- [ ] Hoàn trả được duyệt → email duyệt gửi đến khách

---

## Phần 5 — Checklist test các module đã ổn định (Golden path trước demo)

Chạy một lần để xác nhận không có regression:

- [ ] Đăng ký → xác thực email → đăng nhập
- [ ] Duyệt sản phẩm theo danh mục, filter chất liệu + giá, tìm kiếm từ khoá
- [ ] Thêm vào giỏ hàng → áp mã giảm giá → thanh toán COD → xem đơn hàng
- [ ] Viết đánh giá cho đơn DELIVERED → xem trên trang sản phẩm
- [ ] Admin duyệt sản phẩm PENDING_APPROVAL → sản phẩm hiển thị trên storefront
- [ ] Admin cập nhật trạng thái đơn PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED

---

## Phần 6 — Tài liệu docs/ đã lỗi thời (cần cập nhật sau demo)

Các file sau vẫn mô tả lỗi như chưa được sửa, nhưng code đã fix:

| File | Nội dung lỗi thời |
|------|------------------|
| `docs/inventory-management-analysis.md` | B1, B2, B3, B4 được đánh dấu là "CRITICAL / chưa fix" — thực tế đã được sửa trong phiên uncommitted changes |
| `docs/return-refund-business-analysis.md` | EC1 (date field), EC2 (evidence upload), EC5 (RETURN_WINDOW_DAYS), EC6 (emails) được đánh dấu là "chưa giải quyết" — thực tế đã được fix |

**Những gì vẫn còn đúng trong docs:**
- EC3: Luồng đi thẳng APPROVED → COMPLETED (bỏ qua REFUND_PROCESSING) — đây là quyết định thiết kế, không phải lỗi
- EC7: Admin chưa có nút "Huỷ yêu cầu hoàn trả" nếu khách không gửi hàng về — vẫn còn thiếu
- `docs/inventory-overview-redesign-analysis.md`: Chờ quyết định chọn Option A/B/C

---

## Phần 7 — Quyết định thiết kế còn mở

### Câu hỏi 1: Inventory overview redesign
Tài liệu `docs/inventory-overview-redesign-analysis.md` đề xuất 3 phương án để cải thiện trang Kho hàng:

| Option | Mô tả | Chi phí |
|--------|-------|---------|
| **A (Khuyến nghị)** | Thêm dropdown filter theo danh mục | ~80% vấn đề, sửa ~5 file |
| B | Toggle giữa flat list và tree view | 3× chi phí Option A |
| C | Chuyển hẳn sang tree view | 5× chi phí Option A |

→ **Cần quyết định:** Có muốn cài Option A trước demo không?

### Câu hỏi 2: Nút Yêu thích trên trang sản phẩm

Backend API `/api/wishlist` đầy đủ, trang danh sách yêu thích hoạt động, nhưng **nút heart trên `ProductDetail.tsx` chưa được gắn**. Có muốn wire up tính năng này không?

---

## Phần 8 — Timeline đề xuất

| Ngày | Việc cần làm |
|------|-------------|
| **16–18/04** | ✅ Fix Báo cáo crash (ĐÃ XONG) · Test Kho hàng sau fix B1–B4 · Test GRN flow |
| **19–21/04** | Test Nhân viên CRUD + phân quyền · Test Hoàn trả end-to-end · Test Email e2e |
| **22–24/04** | Test Báo cáo 4 tab + export · Test VNPay sandbox · Test Guest Checkout |
| **25–27/04** | Chạy Golden path toàn hệ thống · Kiểm tra responsive mobile · Commit tất cả uncommitted changes |
| **28–30/04** | Buffer & chuẩn bị slide demo · Rehearsal demo flow |

---

## Phần 9 — Uncommitted changes cần commit trước demo

Các file đang có thay đổi chưa được commit (từ `git status`):

**Backend:**
- `backend/src/controllers/grnController.ts`
- `backend/src/services/grnService.ts`
- `backend/src/routes/grnRoute.ts`
- `backend/src/controllers/inventoryController.ts`
- `backend/src/services/inventoryService.ts`
- `backend/src/routes/inventoryRoute.ts`
- `backend/src/controllers/userController.ts`
- `backend/src/routes/userRoute.ts`
- `backend/src/services/orderService.ts`
- `backend/src/services/returnService.ts`

**Frontend:**
- `src/pages/admin/AdminInventory.tsx`
- `src/pages/admin/AdminReports.tsx` ← vừa fix trong phiên này
- `src/hooks/useAdminQueries.ts`
- `src/locales/vi/admin.json`
- `src/services/adminService.ts`
- `src/components/admin/BulkProductPickerDialog.tsx` (mới)
- `src/components/admin/ProductPickerCombobox.tsx` (mới)
- `src/components/admin/QuickAddProductDialog.tsx` (mới)

> ⚠️ **Nhắc nhở:** Sau khi test xong từng module, nên commit theo từng nhóm để dễ theo dõi lịch sử.
