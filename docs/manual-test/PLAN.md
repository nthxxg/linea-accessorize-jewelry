# Kế hoạch Manual Testing Toàn Diện — Linea Jewelry E-Commerce

> **Capstone đồ án CNTT — Đề tài A08 "Xây dựng website bán hàng phụ kiện online"**
> GVHD: Vũ Văn Vinh · MSSV: Nguyễn Đạt Thống — 2001190273
> Tham chiếu rubric: `requirement/A08_VuVanVinh.pdf`
> Ngày lập kế hoạch: 02/05/2026

---

## Context — Tại sao cần kế hoạch này?

Hiện tại dự án Linea Jewelry đã hoàn thành toàn bộ **12/12 mục thang điểm CLO3 (4.75/4.75 điểm khả thi)** về mặt code. Tuy nhiên, có **3 vấn đề lớn** cần giải quyết trước khi nộp báo cáo & bảo vệ đồ án:

1. **5 module CRITICAL chưa được verify sau các fix gần đây**: Kho hàng (B1–B4), GRN/Nhà cung cấp (uncommitted changes), Hoàn trả (returnService modified), Nhân viên (userController modified), Báo cáo (vừa fix crash null-check).

2. **`docs/testing-plan.md` hiện tại chỉ cover happy path** (40 tests, 39 PASS). Các luồng error path và edge cases (input không hợp lệ, permission denied, race condition, boundary data) **chưa từng được test có hệ thống** — đây là điểm dễ bị GVHD/GVPB hỏi xoáy khi bảo vệ.

3. **Có 9 file backend + 9 file frontend đang ở trạng thái uncommitted** (theo `git status` đầu phiên). Test mà không commit trước → kết quả test không reproducible, khó truy ngược nếu bug xuất hiện sau.

**Mục tiêu của kế hoạch này:** Tạo ra một playbook testing thủ công đầy đủ — sinh viên có thể tự chạy theo từng bước, ghi kết quả PASS/FAIL, screenshot, và phát hiện-ghi nhận bug — để **chứng minh được dự án hoạt động đúng 100% chức năng** khi bảo vệ.

**Outcome mong đợi sau khi thực thi xong kế hoạch này:**
- Tất cả 12 tiêu chí CLO3 có ít nhất 1 test case PASS chứng minh hoạt động.
- Tất cả các flow customer + admin chính chạy không lỗi end-to-end.
- Bug log có ≥3 entries có Status=Fixed (chứng minh đã test thật, không phải chỉ click qua loa).
- Folder `docs/manual-test/screenshots/` có screenshot evidence cho mỗi test P0/P1.
- Sinh viên có file PDF/Markdown hoàn chỉnh để nộp kèm báo cáo, chứng minh phần Kiểm thử (CLO4 — 0.25 điểm).

---

## Section 0 — Hướng dẫn đọc & sử dụng tài liệu

### 0.1 File này dùng để làm gì?
Đây là **playbook tổng** (master plan). Bạn sẽ:
1. Đọc Section 1 (Pre-Test Setup) → đảm bảo môi trường sẵn sàng.
2. Đọc Section 2 (CLO3 Mapping) → biết module nào cần ưu tiên test.
3. Đọc Section 3 (Conventions) → hiểu cách viết/đọc 1 test case.
4. Thực thi Section 4 theo thứ tự P0 → P1 → P2 → P3.
5. Đan xen Section 5 (Golden Paths) sau khi xong từng nhóm module.
6. Ghi bug vào Section 6 ngay khi phát hiện.
7. Hoàn tất Section 7 (Sign-Off) → xong, có thể nộp báo cáo.

### 0.2 Workflow tổng quát

```
┌─────────────────────────────────────────────────────────────────┐
│  Pre-test (Section 1)  →  Gate: tất cả PF-01..PF-12 PASS?      │
│                                       │                         │
│                                       ▼                         │
│  P0 modules (Section 4.11, 4.12, 4.14, 4.17, 4.18) — 5 mục     │
│  CRITICAL: chạy TRƯỚC để bắt regression sau uncommitted changes │
│                                       │                         │
│                                       ▼                         │
│  P1 modules (4.1, 4.3, 4.6, 4.8, 4.10) — Auth/Product/Cart/    │
│  Checkout/Order — happy path đã có ở testing-plan.md           │
│                                       │                         │
│                                       ▼                         │
│  P2 modules (4.2, 4.7, 4.13, 4.15, 4.16) — Customer Account /  │
│  Wishlist / Suppliers / Voucher / Review                        │
│                                       │                         │
│                                       ▼                         │
│  P3 modules (4.19..4.26) — Notifications / Banner / Blog /     │
│  Audit / Email / Settings / About / Marketing                   │
│                                       │                         │
│                                       ▼                         │
│  Cross-module Golden Paths (Section 5) — GP-01..GP-08           │
│                                       │                         │
│                                       ▼                         │
│  Bug fix loop (Section 6) — fix các bug CRIT/HIGH               │
│                                       │                         │
│                                       ▼                         │
│  Sign-off (Section 7) — đủ điều kiện nộp báo cáo               │
└─────────────────────────────────────────────────────────────────┘
```

### 0.3 Ngân sách thời gian đề xuất

| Hoạt động | Ước tính | Ghi chú |
|---|---|---|
| Đọc & duyệt plan này | 30 phút | Lần đầu tiên |
| Pre-test setup (Section 1) | 30 phút | Bao gồm commit uncommitted changes |
| Chạy P0 modules (5 modules CRITICAL) | 4 giờ | Làm chậm, screenshot đầy đủ |
| Chạy P1 modules (5 modules) | 3 giờ | Đã có happy path → chạy nhanh |
| Chạy P2 modules (5 modules) | 2 giờ | Tính năng phụ |
| Chạy P3 modules (8 modules) | 1.5 giờ | Smoke test, không sâu |
| Cross-module Golden Paths (8 paths) | 2 giờ | Integration sanity |
| Bug fix loop (giả định ≥3 bugs) | 2-4 giờ | Sửa, retest, đóng bug |
| Tổng hợp + Sign-off | 30 phút | Screenshot, commit |
| **Tổng** | **~17-19 giờ** | Tách ra 5-6 ngày, mỗi ngày 3-4h. 402 test cases tổng cộng. |

> ⚠️ **Quan trọng**: Đừng cố chạy hết 16h trong 1 ngày — dễ skip steps, mệt mỏi → kết quả không đáng tin. Chia ra nhiều ngày, mỗi ngày 1 nhóm module.

### 0.4 Cảnh báo trước khi bắt đầu

| Rủi ro | Cách xử lý |
|---|---|
| Test mà uncommitted changes làm bug xuất hiện rồi biến mất | **Bắt buộc commit/stash trước** (PF-05) |
| Steps quá vague → không reproducible | Convention 3.3 yêu cầu URL & element name cụ thể |
| Browser state pollution giữa cases | Hygiene rules 3.5: clear localStorage, hard reload |
| Bug phát hiện nhưng quên ghi | Inline Bug Log ở Section 6, link từng PASS/FAIL |
| Cố test 100% cùng lúc → cháy não | Tiering P0→P1→P2→P3, mỗi nhóm 1 ngày |
| Database seed bị lỗi giữa chừng | Reset bằng `cd backend && npm run prisma:migrate:reset && npm run prisma:seed` (cẩn thận: xoá hết data) |

---

## Section 1 — Pre-Test Setup & Gate

> 🔒 **Đây là GATE bắt buộc.** Nếu bất kỳ PF nào FAIL → DỪNG, fix trước khi chạy bất kỳ test nào ở Section 4. Test trên môi trường lỗi = kết quả test vô nghĩa.

### 1.1 Checklist môi trường (PF-01..PF-12)

| ID | Check | Cách verify | PASS? |
|---|---|---|---|
| PF-01 | Backend server chạy ở port 3001 | Mở `http://localhost:3001/api/health` → JSON `{"status":"ok"}` | [ ] |
| PF-02 | Frontend dev server chạy ở port 8080 | Mở `http://localhost:8080` → trang chủ Linea hiển thị | [ ] |
| PF-03 | Database đã seed | Đăng nhập `admin/admin123` thành công | [ ] |
| PF-04 | 3 test accounts hoạt động | `admin/admin123`, `staff/staff123`, `customer1/customer123` đều login được | [ ] |
| PF-05 | **Uncommitted changes đã commit hoặc stash** | `git status` → "nothing to commit, working tree clean". ⚠️ Nếu chọn **stash** thay vì commit: chạy 1 baseline test pass với code stashed (không có WIP), sau đó `git stash pop` và re-test → so sánh xem WIP có gây regression không | [ ] |
| PF-06 | Có ≥10 sản phẩm ACTIVE trong DB | Trang `/danh-muc/earrings` có sản phẩm hiển thị | [ ] |
| PF-07 | Có ≥3 đơn hàng demo (cho test status transition) | Admin `/quan-tri/don-hang` có ≥3 dòng | [ ] |
| PF-08 | Có ≥1 voucher ACTIVE (`WELCOME10`) | Admin `/quan-tri/khuyen-mai` có voucher WELCOME10 | [ ] |
| PF-09 | Có ≥1 supplier (`VN Jewelry Supply Co.`) | Admin `/quan-tri/nha-cung-cap` có dòng | [ ] |
| PF-10 | SMTP đã setup trong `.env` (cho test email e2e) | `backend/.env` có `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | [ ] |
| PF-11 | VNPay sandbox credentials đã setup | `backend/.env` có `VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL` | [ ] |
| PF-12 | Folder screenshot tạo sẵn | `mkdir -p docs/manual-test/screenshots` | [ ] |

**Nếu PF FAIL:**
- PF-01 fail → terminal: `cd backend && npm run dev`
- PF-02 fail → terminal: `npm run dev`
- PF-03/PF-06/PF-07/PF-08/PF-09 fail → `cd backend && npm run prisma:seed`
- PF-04 fail → kiểm tra hash password trong seed; có thể cần `npm run prisma:migrate:reset && npm run prisma:seed`
- PF-05 fail → commit từng nhóm logic theo Phụ lục C
- PF-10/PF-11 fail → bỏ qua test email e2e + VNPay (nhưng phải document trong Sign-off)

### 1.2 Test Accounts (đã được seed sẵn)

| Username | Password | Role | Mục đích test |
|---|---|---|---|
| `admin` | `admin123` | ADMIN | Test toàn bộ admin dashboard, duyệt sản phẩm, xác nhận GRN, hoàn tiền |
| `staff` | `staff123` | STAFF | Test phân quyền — sidebar bị giới hạn, không truy cập được /quan-tri/khuyen-mai |
| `customer1` | `customer123` | CUSTOMER | Test mua hàng, xem đơn, đánh giá, hoàn trả |

> 💡 **Mẹo**: Chạy test bằng 3 browser khác nhau (Chrome cho admin, Firefox cho staff, Edge cho customer) → tránh phải logout/login liên tục.

### 1.3 Browser Tools cần mở

- **Chrome DevTools** (F12) — luôn mở khi test:
  - Tab **Network**: phát hiện request fail, status code lạ (500, 404 khi không cần)
  - Tab **Console**: phát hiện React error, warning quan trọng
  - Tab **Application → Local Storage**: kiểm tra `accessToken`, cart state
- **Responsive mode** (Ctrl+Shift+M): test mobile breakpoints khi cần

### 1.4 Cấu trúc folder evidence

```
docs/manual-test/
├── screenshots/
│   ├── INV-H01.png
│   ├── INV-E01.png
│   └── ...
├── bug-log.md       # tổng hợp bug ngoài plan này
└── results.md       # kết quả PASS/FAIL tổng hợp
```

---

## Section 2 — Đối chiếu CLO3 với Code (PDF Mapping)

> Tham chiếu: `requirement/A08_VuVanVinh.pdf` trang 3, bảng thang điểm STT 5 — CLO3 (4.75 điểm).

### 2.1 Bảng đối chiếu chi tiết — 12 tiêu chí CLO3 → File code

| # | Tiêu chí PDF | Điểm | Module Code | File chính | Backend route | Module Test |
|---|---|---|---|---|---|---|
| 1 | QL nhân viên, quản lý | 0.5 | AdminStaff | `src/pages/admin/AdminStaff.tsx` | `/users` (admin) | **STF** (4.18) |
| 2 | QL khách hàng | 0.5 | AdminCustomers | `src/pages/admin/AdminCustomers.tsx`, `AdminCustomerDetail.tsx` | `/users` | **CUST** (4.27) |
| 3 | QL danh mục SP, QL SP, tìm kiếm SP | 0.5 | AdminProducts + AdminCategories + Search | `AdminProducts.tsx`, `AdminCategories.tsx`, `SearchResults.tsx`, `ProductDetail.tsx` | `/products`, `/categories` | **PROD** (4.3), **CAT** (4.4) |
| 4 | QL mua bán: giỏ hàng, hóa đơn, xác nhận địa chỉ, thanh toán | 0.5 | Cart + Checkout + Payment | `Cart.tsx`, `Checkout.tsx`, `OrderConfirmation.tsx`, `cartStore.ts` | `/cart`, `/orders`, `/payments` | **CART** (4.6), **CHK** (4.8), **PAY** (4.9) |
| 5 | QL giao hàng | 0.5 | AdminOrders (status flow) + ShippingConfig + Print | `AdminOrders.tsx`, `AdminOrderDetail.tsx`, `PrintDocuments.tsx` | `/orders/:id/status` | **ORD** (4.10) status transitions PACKAGING → SHIPPING → DELIVERED |
| 6 | QL trạng thái đơn + lịch sử mua hàng | 0.5 | AdminOrders + OrderHistory + OrderStatusHistory | `AdminOrders.tsx`, `account/OrderHistory.tsx`, `account/OrderDetail.tsx` | `/orders/me`, `/orders/:id` | **ORD** (4.10) |
| 7 | QL kho, nhập xuất kho | **0.5** ⚠️ | AdminInventory (vừa fix B1–B4) | `src/pages/admin/AdminInventory.tsx` | `/inventory`, `/inventory/transactions` | **INV** (4.11) ★ P0 |
| 8 | QL nhà cung cấp + nhập hàng từ NCC | 0.25 ⚠️ | AdminSuppliers + GRN flow | `AdminSuppliers.tsx`, `BulkProductPickerDialog.tsx`, `QuickAddProductDialog.tsx` | `/suppliers`, `/grn` | **SUP** (4.13), **GRN** (4.12) ★ P0 |
| 9 | QL khuyến mãi | 0.25 | AdminVouchers + AdminMarketing | `AdminVouchers.tsx`, `AdminMarketing.tsx` | `/vouchers` | **VOU** (4.15) |
| 10 | Thống kê doanh thu | 0.25 ✅ | AdminReports tab Doanh thu (vừa fix crash) | `AdminReports.tsx` | `/reports/revenue` | **REP** (4.17) ★ P0 |
| 11 | Thống kê tồn kho | 0.25 | AdminInventory KPI + AdminReports tab Sản phẩm | `AdminInventory.tsx`, `AdminReports.tsx` | `/reports/products-by-category`, `/inventory/stats` | **INV** (4.11), **REP** (4.17) |
| 12 | Xây dựng các biểu mẫu cần thiết | 0.25 | ReportExportDialog + PrintDocuments | `ReportExportDialog.tsx`, `PrintDocuments.tsx` | `/reports/export` | **REP** (4.17), **ORD** (4.10) print invoice |

**⚠️ = vừa fix, CHƯA verify** · ✅ = vừa fix, sẵn sàng test

### 2.2 Tiering theo độ ưu tiên

| Tier | Module | Lý do |
|---|---|---|
| **P0 — CRITICAL** (test trước) | INV, GRN, SUP, RET, STF, REP | 5 module có uncommitted changes hoặc vừa fix bug; 0.5 + 0.25 + 0.25 = 1.0 + 0.5 (RET) = 1.5đ CLO3 dễ vỡ nhất |
| **P1 — Core flow** | AUTH, PROD, CAT, CART, CHK, PAY, ORD | Backbone của site; nếu vỡ thì demo không chạy được; ~2.0đ CLO3 |
| **P2 — User-facing nâng cao** | CUST (account), MAT/SIZE, WISH, REV, VOU | Tính năng người dùng & quản lý phụ; ~0.5đ |
| **P3 — Content & System** | NOT, BAN, BLOG, AUD, EML, SET, ABOUT, MARK | Module phụ trợ; smoke test là đủ; ~0đ trực tiếp CLO3 nhưng có thể bị GVHD hỏi |

---

## Section 3 — Conventions (quy ước viết & đọc test case)

### 3.1 Test ID format

**Pattern:** `<MODULE_CODE>-<TYPE><NUM>`

- `<MODULE_CODE>`: 3-5 chữ cái viết hoa (xem bảng dưới)
- `<TYPE>`:
  - `H` = **Happy path** (luồng đúng, input hợp lệ, kết quả mong đợi)
  - `E` = **Error path** (input sai, permission denied, lỗi nghiệp vụ — nhưng UI phải xử lý đẹp, không crash)
  - `EC` = **Edge case** (boundary data, race condition, dữ liệu bất thường nhưng hợp lệ)
- `<NUM>`: 2 chữ số (01, 02, ...)

**Ví dụ:** `INV-H03`, `RET-E02`, `GRN-EC01`

**Bảng module codes** (27 modules):

| Code | Module | Code | Module |
|---|---|---|---|
| AUTH | Authentication | VOU | Vouchers |
| USER | User Profile (customer self) | REV | Reviews |
| CUST | Customer Mgmt (admin) | REP | Reports |
| PROD | Products | NOT | Notifications |
| CAT | Categories | BAN | Banners (Content) |
| MAT | Materials/Sizes | BLOG | Blog |
| CART | Cart | AUD | Audit Logs |
| WISH | Wishlist | EML | Email Templates |
| CHK | Checkout | STF | Staff Mgmt |
| PAY | Payment | SET | System Settings |
| ORD | Orders | ABOUT | About pages |
| INV | Inventory | MARK | Marketing |
| GRN | GRN | CMP | Compare page |
| SUP | Suppliers | PROMO | Promotions public page |
| RET | Returns/Refunds | | |

### 3.2 Status values cho mỗi test case

| Status | Ý nghĩa |
|---|---|
| `PASS` | Chạy đúng như Expected |
| `FAIL` | Không khớp Expected → ghi bug ở Section 6 |
| `BLOCKED` | Không chạy được vì pre-condition fail (ví dụ: cần đơn DELIVERED nhưng không có) |
| `N/A` | Không applicable trong môi trường hiện tại (ví dụ: VNPay không có sandbox) |

### 3.3 Test case table format chuẩn

Mỗi test case là 1 dòng trong bảng 8 cột:

| ID | Mục tiêu | Pre-condition | Steps | Expected | Actual | Status | Bug ref |
|---|---|---|---|---|---|---|---|

**Quy tắc viết Steps:**
- Numbered list (1., 2., 3., ...) — không phải bullet
- Mỗi step có **URL hoặc element name cụ thể** (vd: "Click button có text 'Thêm vào giỏ hàng'", không phải "Click add to cart")
- Steps phải đủ chi tiết để **người khác làm theo** mà không cần hỏi lại

**Quy tắc viết Expected:**
- Mô tả **quan sát-được** (text hiển thị, status code, redirect URL)
- Không mô tả nội bộ ("DB cập nhật") — phải ra UI hoặc verify được qua DevTools

### 3.4 Worked example — AUTH login (sample 3 cases)

| ID | Mục tiêu | Pre-condition | Steps | Expected | Actual | Status | Bug ref |
|---|---|---|---|---|---|---|---|
| AUTH-H01 | Đăng nhập admin thành công | PF-01..PF-04 PASS, đã logout | 1. Mở `http://localhost:8080/dang-nhap`<br>2. Điền `#username` = `admin`<br>3. Điền `#password` = `admin123`<br>4. Click button "Đăng nhập"<br>5. Đợi navigation | - Redirect về `/`<br>- Header hiển thị avatar + dropdown thay vì link "Đăng nhập"<br>- DevTools → Application → Local Storage có `accessToken` (JWT non-null) | _____ | ___ | ___ |
| AUTH-E01 | Đăng nhập sai password | PF-01..PF-04 PASS, đã logout | 1. Mở `/dang-nhap`<br>2. Điền `#username` = `admin`<br>3. Điền `#password` = `wrong123`<br>4. Click "Đăng nhập" | - Toast lỗi (sonner) hiển thị "Sai tên đăng nhập hoặc mật khẩu"<br>- Vẫn ở trang `/dang-nhap`<br>- Local Storage không có `accessToken` | _____ | ___ | ___ |
| AUTH-EC01 | Đăng nhập với username chứa khoảng trắng đầu/cuối | PF-01..PF-04 PASS | 1. Mở `/dang-nhap`<br>2. Điền `#username` = `  admin  ` (có 2 space đầu, 2 space cuối)<br>3. Điền `#password` = `admin123`<br>4. Click "Đăng nhập" | - Hệ thống trim whitespace → đăng nhập thành công như AUTH-H01<br>HOẶC<br>- Toast lỗi rõ ràng "Tên đăng nhập không hợp lệ" — KHÔNG được crash hoặc 500 error | _____ | ___ | ___ |

> 💡 Pattern này áp dụng cho **tất cả** module ở Section 4. Mỗi module sẽ có ít nhất 3 Happy + 2 Error + 2 Edge cases.

### 3.5 Browser hygiene rules (giữa mỗi test case)

1. **Reset auth state**: Logout → clear localStorage (`localStorage.clear()` trong DevTools Console)
2. **Hard reload**: Ctrl+Shift+R (Windows) hoặc Cmd+Shift+R (Mac) — bypass cache
3. **Đóng các tab phụ**: tránh state share qua sessionStorage/cookies
4. **Mở DevTools Network tab** trước khi click action quan trọng (Add to cart, Place order, Confirm GRN) — để bắt request fail
5. **Screenshot ngay khi PASS** hoặc khi FAIL: `<test-id>.png` lưu vào `docs/manual-test/screenshots/`

### 3.6 Khi nào ghi bug?

- Status = `FAIL` → bắt buộc ghi 1 entry ở Section 6 với BUG-XXX
- Status = `PASS` nhưng phát hiện **UX issue / warning** không liên quan trực tiếp test case → vẫn ghi BUG với severity LOW
- Console có error đỏ → ghi BUG dù test PASS

---

## Section 4 — Module Test Plan (24 modules)

> ⚠️ **Cách đọc Section 4:**
> - Mỗi module có 1 sub-section. Module **P0 CRITICAL** (INV, GRN, RET, STF, REP) có **bảng test cases ĐẦY ĐỦ** với steps chi tiết.
> - Module P1 (AUTH, PROD, CAT, CART, CHK, PAY, ORD) chỉ có **delta** (Error + Edge cases) vì happy path đã có ở `docs/testing-plan.md` — bạn chạy lại test đó trước, rồi chạy delta ở đây.
> - Module P2 và P3 có **skeleton tables** với headers + sample row — bạn fill khi chạy.
> - Sau mỗi module có dòng "Module Sign-Off" — đánh dấu khi xong.

---

### 4.1 AUTH — Authentication (P1)

**CLO3 reference:** Không trực tiếp, nhưng là gate cho tất cả CLO3 modules
**File chính:** `src/pages/SignInPage.tsx`, `SignUpPage.tsx`, `ResetPassWord.tsx`, `VerifyEmail.tsx`, `backend/src/services/authService.ts`
**Backend:** `/auth/signup`, `/auth/signin`, `/auth/logout`, `/auth/refresh-token`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`, `/auth/resend-verification`
**Pre-condition module:** PF-01..PF-04 PASS
**Reference happy paths:** `testing-plan.md` P0-03, P0-04, P0-05, P0-06, P1-04, P3-04 (đã PASS) — chạy lại lấy baseline

#### Bảng test cases delta (Error + Edge)

| ID | Mục tiêu | Pre-condition | Steps | Expected | Actual | Status | Bug ref |
|---|---|---|---|---|---|---|---|
| AUTH-H01 | Đăng nhập admin (baseline) | Logged out | (3.4 worked example) | (3.4) | | | |
| AUTH-H02 | Đăng nhập customer | Logged out | Tương tự H01 với `customer1`/`customer123` | Redirect `/`, header có avatar customer | | | |
| AUTH-H03 | Đăng nhập staff | Logged out | Tương tự H01 với `staff`/`staff123` | Redirect `/`, vào `/quan-tri` thấy sidebar GIỚI HẠN (không có Vouchers/Reports/Settings) | | | |
| AUTH-H04 | Đăng ký account mới | Logged out | 1. Vào `/dang-ky`<br>2. Điền: firstName=`Test`, lastName=`User`, username=`testuser_<timestamp>`, email=`testuser_<timestamp>@demo.com`, password=`Demo123456`<br>3. Click "Đăng ký" | Redirect `/dang-nhap`, toast success "Đăng ký thành công, vui lòng kiểm tra email" | | | |
| AUTH-H05 | Verify email (nếu SMTP setup) | PF-10 PASS, vừa đăng ký H04 | 1. Mở email inbox<br>2. Click link "Xác thực email"<br>3. Browser mở `/xac-thuc-email?token=...` | Trang hiển thị "Email đã được xác thực" + nút "Đăng nhập ngay" | | | |
| AUTH-H06 | Forgot password flow | Logged out, account `customer1` tồn tại | 1. Vào `/dang-nhap` → click "Quên mật khẩu"<br>2. Điền email `customer@gmail.com`<br>3. Mở inbox → click link reset<br>4. Điền password mới `New123456`<br>5. Login với password mới | Login thành công với password mới | | | |
| AUTH-H07 | Logout | Đã login | 1. Click avatar → "Đăng xuất" | Toast "Đã đăng xuất thành công", `accessToken` localStorage = null | | | |
| AUTH-E01 | Login sai password | Logged out | (3.4 worked example) | (3.4) | | | |
| AUTH-E02 | Login username không tồn tại | Logged out | 1. `/dang-nhap`, điền `username=ghost_xxx`, `password=anything`<br>2. Click submit | Toast "Sai tên đăng nhập hoặc mật khẩu" (KHÔNG được hiện "User not found" để tránh user enumeration) | | | |
| AUTH-E03 | Đăng ký email đã tồn tại | Logged out | 1. `/dang-ky`, điền email `customer@gmail.com` (đã tồn tại) | Toast "Email đã được sử dụng" | | | |
| AUTH-E04 | Đăng ký username đã tồn tại | Logged out | 1. `/dang-ky`, điền username `customer1` (đã tồn tại) | Toast "Tên đăng nhập đã tồn tại" | | | |
| AUTH-E05 | Reset password với token hết hạn | Token quá 15 phút | 1. Click link reset cũ (>15 phút)<br>2. Submit password mới | Toast "Token không hợp lệ hoặc đã hết hạn" | | | |
| AUTH-E06 | Resend email verification quá 5 lần/giờ | Đã resend 5 lần | 1. Click resend lần 6 | Toast "Bạn đã yêu cầu quá nhiều lần, thử lại sau 1 giờ" (rate limit) | | | |
| AUTH-EC01 | Username có khoảng trắng đầu/cuối | Logged out | (3.4 worked example) | (3.4) | | | |
| AUTH-EC02 | Password 100 ký tự | Logged out | 1. `/dang-ky`, password = chuỗi 100 ký tự `aaaaa...` | Validation: hoặc accept (login được), hoặc báo "Mật khẩu tối đa N ký tự" — KHÔNG crash | | | |
| AUTH-EC03 | Email có Unicode (vd: `nguyễn@bách.vn`) | Logged out | 1. `/dang-ky` với email Unicode | Hoặc reject với message rõ ràng, hoặc accept (consistent với RFC 6532) | | | |
| AUTH-EC04 | Login đồng thời 2 tab | 1 tab đã login | 1. Tab A: login thành công<br>2. Tab B: login lại (cùng account) | Cả 2 tab đều có session valid (token có thể giống/khác tuỳ implementation) — KHÔNG kick out tab A | | | |
| AUTH-EC05 | JWT expired giữa session | Login, đợi >1h | 1. Login<br>2. Wait 1h+ (hoặc edit token expiry trong jwt.io) → quay lại tab<br>3. Click action cần auth | Auto-refresh token (silent), hoặc redirect về `/dang-nhap` với message "Phiên đăng nhập hết hạn" | | | |

**Module Sign-Off AUTH:** [ ] 7 Happy + 6 Error + 5 Edge = 18 cases — tất cả PASS hoặc có BUG entry

---

### 4.2 USER — User Profile & Addresses (P2)

**CLO3 reference:** Bổ sung cho QL khách hàng (mục 2)
**File chính:** `src/pages/account/EditProfile.tsx`, `ManageAddresses.tsx`, `ChangePassword.tsx`, `AccountDashboard.tsx`
**Backend:** `/users/me`, `/users/me/password`, `/users/me/uploadAvatar`, `/users/me/addresses` (CRUD), `/users/me/addresses/:id/default`
**Pre-condition:** Đã login customer
**Reference:** `testing-plan.md` P2-08, P2-09, P2-10

#### Bảng test cases (skeleton — fill khi chạy)

| ID | Mục tiêu | Pre-condition | Steps | Expected | Actual | Status | Bug ref |
|---|---|---|---|---|---|---|---|
| USER-H01 | Mở Account Dashboard | Logged in customer | Vào `/tai-khoan` | Sidebar 6 mục: Tổng quan, Hồ sơ, Địa chỉ, Đổi mật khẩu, Đơn hàng | | | |
| USER-H02 | Cập nhật profile (firstName, lastName, phone) | Logged in | `/tai-khoan/ho-so` → sửa firstName, click Lưu | Toast success, data persist sau reload | | | |
| USER-H03 | Upload avatar | Logged in | `/tai-khoan/ho-so` → upload ảnh JPG <2MB | Avatar mới hiển thị trong header | | | |
| USER-H04 | Thêm địa chỉ mới | Logged in | `/tai-khoan/dia-chi` → click "Thêm" → điền recipientName, phone, province/district/ward, addressDetail → Lưu | Address xuất hiện trong list | | | |
| USER-H05 | Set địa chỉ default | Có ≥2 addresses | Click "Đặt mặc định" trên address #2 | Badge "Mặc định" chuyển sang #2, #1 mất badge | | | |
| USER-H06 | Sửa địa chỉ | Có ≥1 address | Click Edit → đổi addressDetail → Lưu | Data update ngay lập tức trong list | | | |
| USER-H07 | Xoá địa chỉ | Có ≥2 addresses | Click delete → confirm dialog → confirm | Address biến mất khỏi list | | | |
| USER-H08 | Đổi mật khẩu | Logged in | `/tai-khoan/doi-mat-khau` → currentPassword=`customer123`, new=`NewPass123` | Toast success, logout + login lại với password mới thành công | | | |
| USER-E01 | Upload avatar quá 5MB | Logged in | Upload file 6MB | Toast lỗi "File quá lớn, tối đa 5MB" | | | |
| USER-E02 | Đổi mật khẩu sai currentPassword | Logged in | currentPassword sai | Toast "Mật khẩu hiện tại không đúng" | | | |
| USER-E03 | Xoá địa chỉ duy nhất (đang là default) | Chỉ có 1 address | Click delete → confirm | Hoặc warn "Cần ≥1 địa chỉ", hoặc cho xoá nhưng warn next time đặt hàng phải tạo lại | | | |
| USER-E04 | Update profile với phone không hợp lệ | Logged in | Sửa phone = `abc123` | Validation: "Số điện thoại không hợp lệ" | | | |
| USER-EC01 | Address với addressDetail rất dài (500 ký tự) | Logged in | Tạo address với addressDetail là chuỗi 500 ký tự | Hoặc accept, hoặc validate "Địa chỉ tối đa N ký tự" — KHÔNG crash | | | |
| USER-EC02 | Đổi password thành chính password cũ | Logged in | currentPassword = newPassword = `customer123` | Hoặc reject "Mật khẩu mới phải khác mật khẩu cũ", hoặc accept (tuỳ business rule) | | | |

**Module Sign-Off USER:** [ ] 8H + 4E + 2EC = 14 cases

---

### 4.3 PROD — Products (P1, CLO3 mục 3)

**CLO3:** QL danh mục SP, QL SP, tìm kiếm SP (0.5đ)
**File chính:** `src/pages/admin/AdminProducts.tsx`, `AdminProductForm.tsx`, `src/pages/ProductDetail.tsx`, `src/pages/SearchResults.tsx`, `src/pages/Category.tsx`
**Backend:** `/products` (12 endpoints), `/products/:productId/variants` (6 endpoints), `/materials`, `/sizes`
**Pre-condition:** PF-06 PASS (≥10 sản phẩm), logged in admin
**Reference:** `testing-plan.md` P0-07, P0-08, P1-03, P1-06, P1-07, P1-08

#### Bảng test cases delta (Error + Edge cho admin CRUD)

| ID | Mục tiêu | Pre-condition | Steps | Expected | Actual | Status | Bug ref |
|---|---|---|---|---|---|---|---|
| PROD-H01..H05 | Happy paths có sẵn | | (chạy lại P1-06, P1-07, P1-08, P0-07, P0-08) | | | | |
| PROD-H06 | Upload nhiều ảnh sản phẩm + chọn primary | Đã tạo product | Edit product → upload 5 ảnh → chọn primary cho ảnh #2 | Ảnh #2 có badge "Primary", trang sản phẩm hiện ảnh #2 đầu tiên | | | |
| PROD-H07 | Generate variants tự động từ materials × sizes | Product có 2 materials × 3 sizes | Click "Generate variants" | Tạo 6 variants với SKU tự động (vd: `PRD-001-RG-7`, `PRD-001-RG-8`...) | | | |
| PROD-H08 | Submit DRAFT → PENDING_APPROVAL (staff) | Login staff, có DRAFT | Trong AdminProducts → click row → click "Submit for Approval" | Status badge → PENDING_APPROVAL | | | |
| PROD-H09 | Approve PENDING → ACTIVE (admin) | Login admin, có PENDING | Click "Approve" | Status → ACTIVE, hiển thị trên storefront `/danh-muc/...` | | | |
| PROD-H10 | Tìm kiếm sản phẩm theo tên | PF-06 PASS | Header search → gõ "Pantheon" → Enter | Kết quả trang `/tim-kiem` có sản phẩm "Pantheon" | | | |
| PROD-H11 | Filter theo danh mục + chất liệu + giá | `/danh-muc/earrings` | Mở filter sidebar → chọn material "Rose Gold" + price range 1000-5000 | Kết quả filter theo điều kiện, count hiển thị đúng | | | |
| PROD-H12 | Sort theo giá tăng/giảm | `/danh-muc/earrings` | Click dropdown sort "Giá tăng dần" | Sản phẩm sort đúng | | | |
| PROD-H13 | Bulk update status (admin) | Có ≥3 ACTIVE products | Trong AdminProducts → tick 3 products → bulk action "Set INACTIVE" | 3 products chuyển INACTIVE đồng loạt | | | |
| PROD-H14 | Soft delete product (admin) | Có product không có order | Click delete → confirm | Product biến mất khỏi list mặc định, status = DELETED trong DB (không hiện storefront) | | | |
| PROD-E01 | Tạo product không có name | Login admin | AdminProductForm → để name trống → Save | Validation "Tên sản phẩm bắt buộc" | | | |
| PROD-E02 | Tạo product với price âm | Login admin | price = -100 | Validation "Giá phải >0" | | | |
| PROD-E03 | Tạo product với SKU đã tồn tại | SKU `PRD-001` đã tồn tại | Tạo product mới SKU=`PRD-001` | Toast "SKU đã tồn tại" | | | |
| PROD-E04 | Staff không thể tự chuyển ACTIVE | Login staff | Submit DRAFT → click "Approve" | Button disabled hoặc toast "Chỉ admin mới có thể duyệt" | | | |
| PROD-E05 | Xoá product đang có trong order PENDING | Order có product này, status PENDING | Click delete | Toast "Không thể xoá: sản phẩm đang trong đơn hàng" | | | |
| PROD-E06 | Tìm kiếm sản phẩm không tồn tại | | Header search "xyzabc12345" | Trang kết quả hiện "Không tìm thấy sản phẩm" | | | |
| PROD-EC01 | Tạo product với name 200 ký tự | Login admin | name = chuỗi 200 ký tự | Hoặc accept, hoặc validation "Tên tối đa N ký tự" | | | |
| PROD-EC02 | Upload ảnh không phải image (vd: .pdf) | Login admin | Edit product → upload .pdf | Toast "Chỉ hỗ trợ định dạng ảnh JPG/PNG" | | | |
| PROD-EC03 | Filter giá min > max | `/danh-muc/...` | Filter min=5000, max=100 | UI swap hoặc validation "Min phải <= Max" — KHÔNG crash | | | |
| PROD-EC04 | Sản phẩm có hasVariants=true nhưng 0 variants | Login admin | Tạo product → set hasVariants=true → không tạo variant nào → publish | Hoặc warn "Cần ≥1 variant để publish", hoặc hiển thị bình thường (test logic) | | | |
| PROD-EC05 | Sản phẩm có ảnh nhưng không có primary | Login admin | Edit → xoá primary của tất cả ảnh → save | UI fallback ảnh đầu tiên, KHÔNG crash | | | |

**Module Sign-Off PROD:** [ ] 14H + 6E + 5EC = 25 cases

---

### 4.4 CAT — Categories (P1, CLO3 mục 3)

**File:** `src/pages/admin/AdminCategories.tsx`
**Backend:** `/categories` (5 endpoints), `/categories/tree`
**Reference:** `testing-plan.md` P1-10

#### Bảng test cases skeleton

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| CAT-H01 | Xem list 4 categories seeded | Login admin | `/quan-tri/danh-muc` | 4 cards: Bông tai, Vòng tay, Dây chuyền, Nhẫn |
| CAT-H02 | Tạo category con | Login admin | Click "Thêm" → name=`Nhẫn cưới`, parent=`Nhẫn` → Save | Hiển thị nested dưới `Nhẫn` |
| CAT-H03 | Sửa name + slug | | Edit → đổi name `Bông tai` → `Bông tai vàng` | UI update, slug regenerate |
| CAT-H04 | Upload icon category | | Edit → upload icon → Save | Icon hiển thị trong sidebar storefront |
| CAT-H05 | Đổi displayOrder | Có ≥3 categories | Drag/drop hoặc input order | Storefront hiển thị theo order mới |
| CAT-H06 | Xem tree view | | Click toggle "Tree view" | Hiển thị nested |
| CAT-E01 | Tạo category với slug đã tồn tại | | name → slug auto-gen trùng | Toast "Slug đã tồn tại" |
| CAT-E02 | Xoá category còn product | Category có ≥1 product | Click delete | Toast "Không thể xoá: còn N sản phẩm thuộc danh mục này" |
| CAT-EC01 | Tạo nested 5 cấp sâu | | Tạo cha → con → cháu → chắt → chút | Hiển thị đúng tree, không crash UI |
| CAT-EC02 | Category có 1000+ products | Seed test | `/quan-tri/danh-muc` | Trang load <3s, không crash |

**Module Sign-Off CAT:** [ ] 6H + 2E + 2EC = 10 cases

---

### 4.5 MAT — Materials & Sizes (P2)

**File:** quản lý qua AdminProductForm (không có trang riêng)
**Backend:** `/materials`, `/sizes`

#### Bảng test cases skeleton

| ID | Mục tiêu |
|---|---|
| MAT-H01 | Tạo material trong product (Rose Gold, color=#E8B4B8) |
| MAT-H02 | Tạo size (8mm) |
| MAT-H03 | Sửa material — đổi colorHex |
| MAT-H04 | Xoá material chưa dùng trong variant |
| MAT-H05 | Material image swatch hiển thị trên ProductDetail |
| MAT-E01 | Tạo material với value trùng trong cùng product |
| MAT-E02 | Xoá material đang dùng trong variant |
| MAT-EC01 | colorHex format sai (vd: "red" thay vì "#FF0000") |
| MAT-EC02 | Material có 100 ảnh associated |

**Module Sign-Off MAT:** [ ] 5H + 2E + 2EC = 9 cases

---

### 4.6 CART — Cart (P1, CLO3 mục 4)

**CLO3:** Giỏ hàng
**File chính:** `src/pages/Cart.tsx`, `src/stores/cartStore.ts`, `src/components/cart/*`
**Backend:** `/cart` (5 endpoints)
**Reference:** `testing-plan.md` P0-09, P0-10

#### Bảng test cases delta

| ID | Mục tiêu |
|---|---|
| CART-H01..H03 | Happy paths có sẵn (P0-09, P0-10) |
| CART-H04 | Thêm sản phẩm có variant → variant đúng được lưu |
| CART-H05 | Cập nhật quantity từ trang `/gio-hang` |
| CART-H06 | Xoá item khỏi cart |
| CART-H07 | Clear all cart |
| CART-H08 | Cart sync sau login (nếu có item local trước login) |
| CART-E01 | Thêm sản phẩm hết stock → Toast "Sản phẩm tạm hết hàng" |
| CART-E02 | Tăng quantity > stockQuantity → Toast "Chỉ còn N sản phẩm" |
| CART-E03 | Thêm cart khi chưa login (guest) → redirect login HOẶC lưu local? (verify business logic) |
| CART-EC01 | Thêm cùng product với 2 variants khác → 2 entries riêng biệt |
| CART-EC02 | Quantity = 0 → tự xoá item hoặc warn? |
| CART-EC03 | Cart có 50+ items → trang `/gio-hang` load không lag |
| CART-EC04 | Reload trang khi đang ở `/gio-hang` → cart persist |

**Module Sign-Off CART:** [ ] 8H + 3E + 4EC = 15 cases

---

### 4.7 WISH — Wishlist (P2)

**File:** `src/pages/Wishlist.tsx`, `ProductDetail.tsx` (heart button — **CHƯA WIRE-UP**)
**Backend:** `/wishlist` (3 endpoints)
**Reference:** `testing-plan.md` P2-12 (PARTIAL)

#### Bảng test cases skeleton

| ID | Mục tiêu | Note |
|---|---|---|
| WISH-H01 | Xem wishlist trang `/yeu-thich` | OK |
| WISH-H02 | Click heart trên ProductDetail → thêm wishlist | **Có thể FAIL — nút heart chưa wire-up; ghi BUG nếu vậy** |
| WISH-H03 | Click heart trên ProductCard (category page) | Tương tự, có thể chưa wire-up |
| WISH-H04 | Xoá item khỏi wishlist | OK |
| WISH-H05 | Move from wishlist → cart | Verify API có support |
| WISH-E01 | Thêm wishlist khi chưa login | Redirect `/dang-nhap` |
| WISH-EC01 | Thêm 2 lần cùng product → idempotent (1 entry) | |
| WISH-EC02 | Wishlist 100+ items → load không lag | |

**Module Sign-Off WISH:** [ ] 5H + 1E + 2EC = 8 cases

---

### 4.8 CHK — Checkout (P1, CLO3 mục 4)

**CLO3:** Hóa đơn, xác nhận địa chỉ giao hàng, thanh toán
**File chính:** `src/pages/Checkout.tsx`, `src/components/checkout/*`
**Backend:** `/orders` POST, `/payments/vnpay/create-url`, `/vouchers/validate`
**Reference:** `testing-plan.md` P1-01, P1-02

#### Bảng test cases delta

| ID | Mục tiêu | Steps |
|---|---|---|
| CHK-H01 | Checkout COD (P1-01 baseline) | (chạy lại P1-01) |
| CHK-H02 | Áp voucher WELCOME10 (P1-02 baseline) | (chạy lại P1-02) |
| CHK-H03 | Checkout với địa chỉ saved | Login customer có địa chỉ → Checkout → chọn từ dropdown |
| CHK-H04 | Checkout với địa chỉ mới (không save) | Điền form thẳng → đặt hàng |
| CHK-H05 | Guest checkout (chưa login) | Đặt hàng + nhập email → đặt thành công |
| CHK-H06 | Checkout với VNPay (sandbox) | Chọn VNPay → redirect sandbox → thanh toán → callback → đơn = PAID |
| CHK-H07 | Checkout với Bank Transfer | Chọn Bank → đơn = PENDING_PAYMENT, hiển thị thông tin TK ngân hàng |
| CHK-H08 | Order note tuỳ chỉnh | Điền note "Giao buổi sáng" → kiểm tra ở admin order detail |
| CHK-E01 | Checkout với cart trống | Vào `/thanh-toan` khi cart empty → redirect `/gio-hang` hoặc warn |
| CHK-E02 | Voucher đã hết hạn | Áp voucher có validTo < today → Toast "Voucher đã hết hạn" |
| CHK-E03 | Voucher không đạt minOrderValue | Cart < minOrderValue → Toast "Đơn hàng tối thiểu X" |
| CHK-E04 | Voucher đã dùng hết usageLimit | Toast "Voucher đã hết lượt sử dụng" |
| CHK-E05 | Voucher chỉ áp cho category khác | Cart không có sản phẩm thuộc category voucher → Toast "Voucher không áp dụng cho sản phẩm trong giỏ" |
| CHK-E06 | Sản phẩm hết stock giữa checkout | Tăng quantity > stock → Toast "Sản phẩm vừa hết hàng" |
| CHK-E07 | Phone format sai | Phone = `abc` → Validation |
| CHK-EC01 | Voucher percentage > maxDiscount | Voucher 50% maxDiscount=100k, cart 1tr → discount = 100k (không phải 500k) |
| CHK-EC02 | Free shipping voucher → shippingFee = 0 | |
| CHK-EC03 | Apply voucher → bỏ → apply lại | Total recalculate đúng |
| CHK-EC04 | 2 customers cùng đặt sản phẩm còn 1 | Race condition: 1 thành công, 1 báo hết hàng |
| CHK-EC05 | VNPay callback fail (network drop) | Đơn vẫn PENDING, không bị duplicate |

**Module Sign-Off CHK:** [ ] 8H + 7E + 5EC = 20 cases

---

### 4.9 PAY — Payment (P1, CLO3 mục 4)

**File:** `backend/src/services/paymentService.ts`, `backend/src/routes/paymentRoute.ts`
**Backend:** `/payments/vnpay/create-url`, `/payments/vnpay/callback`, `/payments/:orderId/manual`, `/payments/reconcile`

#### Bảng test cases skeleton

| ID | Mục tiêu |
|---|---|
| PAY-H01 | VNPay sandbox happy: tạo URL → thanh toán → callback success → Payment = PAID |
| PAY-H02 | COD: đơn tạo → Payment = PENDING (waiting delivery) → admin confirm DELIVERED → manual update PAID |
| PAY-H03 | Bank Transfer: đơn tạo → admin nhận chuyển khoản → manual update PAID |
| PAY-H04 | Reconciliation report cho admin |
| PAY-E01 | VNPay callback với checksum sai → reject |
| PAY-E02 | Manual update payment khi đơn = CANCELLED → reject |
| PAY-EC01 | VNPay callback đến 2 lần (duplicate IPN) → idempotent, không double-process |
| PAY-EC02 | Refund partial (không phải full amount) |

**Module Sign-Off PAY:** [ ] 4H + 2E + 2EC = 8 cases

---

### 4.10 ORD — Orders (P1, CLO3 mục 5+6) ★

**CLO3:** QL giao hàng (0.5đ) + QL trạng thái đơn + lịch sử (0.5đ) = 1.0đ
**File chính:** `src/pages/admin/AdminOrders.tsx`, `AdminOrderDetail.tsx`, `src/pages/account/OrderHistory.tsx`, `OrderDetail.tsx`
**Backend:** `/orders` (10 endpoints), state machine 8 trạng thái
**Reference:** `testing-plan.md` P1-09, P2-11

#### Bảng test cases ĐẦY ĐỦ (FULL — module quan trọng)

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| ORD-H01 | Xem list orders ở admin | Login admin, có ≥3 đơn | `/quan-tri/don-hang` | Bảng có columns: orderCode, customer, status, amount, createdAt |
| ORD-H02 | Filter theo status PENDING | | Click tab "Pending" | Chỉ hiện đơn PENDING |
| ORD-H03 | Search theo orderCode | | Search box: gõ `ORD-` | Lọc đúng |
| ORD-H04 | Date range filter | | Chọn dateFrom, dateTo | Lọc đúng |
| ORD-H05 | Mở order detail | Có ≥1 đơn | Click row | AdminOrderDetail mở với đầy đủ info |
| ORD-H06 | Status transition PENDING → CONFIRMED | Đơn PENDING | Click "Xác nhận đơn" → confirm dialog | Status → CONFIRMED, OrderStatusHistory +1 entry, stock products giảm theo quantity |
| ORD-H07 | CONFIRMED → PACKAGING | Đơn CONFIRMED | Click "Đóng gói" | Status → PACKAGING |
| ORD-H08 | PACKAGING → SHIPPING | Đơn PACKAGING | Click "Giao hàng" + nhập trackingNumber | Status → SHIPPING, trackingNumber lưu |
| ORD-H09 | SHIPPING → DELIVERED | Đơn SHIPPING | Click "Đã giao" | Status → DELIVERED, deliveredAt = now() |
| ORD-H10 | Customer xem order history | Login customer có ≥1 đơn | `/tai-khoan/don-hang` | List đơn của customer |
| ORD-H11 | Customer xem order detail | | Click row | Hiển thị: items, total, shippingAddress, status timeline |
| ORD-H12 | Customer cancel đơn PENDING | Đơn PENDING của customer này | Click "Huỷ đơn" → confirm | Status → CANCELLED, stock restore |
| ORD-H13 | Customer xem timeline (OrderStatusHistory) | Đơn đã qua nhiều status | Trong order detail → "Lịch sử trạng thái" | Liệt kê các transition với thời gian + ai thay đổi |
| ORD-H14 | In hoá đơn từ admin | Đơn DELIVERED | Order detail → click "In hoá đơn" | Mở PrintDocuments dialog → preview hoá đơn → in |
| ORD-H15 | In phiếu giao hàng + nhãn vận chuyển | Đơn SHIPPING | Order detail → "In phiếu giao" / "In nhãn" | Mở print dialog tương ứng |
| ORD-H16 | Admin cancel đơn (any status trừ DELIVERED) | Đơn CONFIRMED | Click "Huỷ đơn" → input lý do → confirm | Status → CANCELLED, stock restore, email notification |
| ORD-E01 | Customer cancel đơn CONFIRMED | Đơn CONFIRMED | Click "Huỷ đơn" | Hoặc disabled, hoặc Toast "Không thể huỷ đơn đã xác nhận" |
| ORD-E02 | Skip status (PENDING → SHIPPING không qua CONFIRMED) | Đơn PENDING | Click "Giao hàng" trực tiếp | Button disabled hoặc Toast "Phải xác nhận trước" |
| ORD-E03 | Update status đơn DELIVERED | Đơn DELIVERED | Mở detail | Buttons disabled (chỉ còn nút "Yêu cầu hoàn trả" cho customer) |
| ORD-E04 | Customer xem đơn của customer khác | Login customer1, có đơn của customer2 | `/tai-khoan/don-hang/<order-id-cua-customer2>` | 403 hoặc redirect |
| ORD-E05 | Cancel đơn DELIVERED | Đơn DELIVERED | (button không hiện) | OK |
| ORD-EC01 | Đơn 50+ items | Test với đơn lớn | Order detail load | Render đầy đủ, không lag |
| ORD-EC02 | Đơn không có voucher | Bình thường | Order detail | Voucher section hiển thị "Không áp dụng" |
| ORD-EC03 | Race: 2 admin cùng confirm 1 đơn | 2 tab admin mở cùng đơn | Cùng click "Xác nhận" | 1 thành công, 1 báo "Đơn đã được xác nhận" |
| ORD-EC04 | Đơn với guestEmail | Guest checkout | Admin xem detail | Hiển thị guestEmail thay vì user.name |
| ORD-EC05 | Admin update status với note dài 1000 ký tự | | Input note | Accept hoặc validation |

**Module Sign-Off ORD:** [ ] 16H + 5E + 5EC = 26 cases

---

### 4.11 INV — Inventory (P0 CRITICAL, CLO3 mục 7+11) ★ ĐẦY ĐỦ

**CLO3:** QL kho, nhập xuất kho (0.5đ) + Thống kê tồn kho (0.25đ) = 0.75đ
**File chính:** `src/pages/admin/AdminInventory.tsx` (multi-tab) — **VỪA FIX B1–B4**
**Backend:** `/inventory` (5 endpoints), `/inventory/stats`, `/inventory/transactions`, `/inventory/low-stock`
**Pre-condition:** Login admin, PF-05 PASS (uncommitted committed)
**Reference:** `testing-plan.md` P2-02 (load page only); `module-status-plan.md` Phần 3.1 (checklist 7 items)

> ⚠️ **Module này CRITICAL** vì:
> - Vừa fix bugs B1 (KPI value), B2 (variant adjustment), B3 (GRN count), B4 (transaction logging)
> - File `inventoryService.ts` và `AdminInventory.tsx` đều có uncommitted changes
> - Bug ở đây ảnh hưởng → Báo cáo, Order, GRN

#### Bảng test cases ĐẦY ĐỦ

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| INV-H01 | Mở `/quan-tri/kho-hang` không crash | Login admin | Navigate `/quan-tri/kho-hang` | Trang load, hiển thị 4 tab: Tổng quan, GRN, Lịch sử, Cảnh báo |
| INV-H02 | Tab Tổng quan: KPI hiển thị đúng | | Click tab "Tổng quan" | 4 KPI cards: Tổng SKUs, Tổng tồn kho, **Giá trị tồn kho** (tính từ costPrice), Sắp hết / Đã hết |
| INV-H03 | KPI Giá trị tồn kho không phải số cứng | | Inspect Network: GET `/inventory/stats` | Response có `totalValue` = SUM(stockQuantity × costPrice), không phải số hardcode |
| INV-H04 | Bảng tồn kho hiển thị đầy đủ columns | | Tab "Tổng quan" → scroll bảng | Columns: Tên SP, SKU, Tồn kho, Min Stock, **Trạng thái** (Đủ hàng/Sắp hết/Hết hàng) |
| INV-H05 | Filter theo trạng thái stockLevel | | Dropdown "Trạng thái" → "Sắp hết" | Bảng chỉ hiện sản phẩm có stockQuantity ≤ minStockLevel |
| INV-H06 | Search sản phẩm theo tên/SKU | | Search box: "Pantheon" | Bảng filter |
| INV-H07 | Điều chỉnh tồn kho thủ công — sản phẩm đơn giản | Có product không variant | Click row → "Điều chỉnh" → quantity = +10, reason = "Kiểm kho phát hiện thừa" → Save | Stock tăng +10, **InventoryTransaction** mới với type=ADJUSTMENT, lịch sử ghi nhận |
| INV-H08 | Điều chỉnh tồn kho — sản phẩm có variant | Có product hasVariants=true | Click row → modal hiển thị **dropdown chọn variant** → chọn variant A → quantity = -5 → Save | Stock variant A giảm -5, Product.stockQuantity = SUM(variants) cập nhật rollup |
| INV-H09 | Tab Lịch sử giao dịch | | Click tab "Lịch sử" | Bảng InventoryTransactions với columns: Type, Quantity, Reason, Staff, Date |
| INV-H10 | Filter Lịch sử theo type (IMPORT/EXPORT/ADJUSTMENT/ORDER_DEDUCT/RETURN_ADD) | | Dropdown filter | Lọc đúng type |
| INV-H11 | Filter Lịch sử theo dateRange | | Date pickers | Lọc đúng |
| INV-H12 | Tab Cảnh báo: hiển thị low-stock | Có ≥1 product stockQuantity ≤ minStockLevel | Click tab "Cảnh báo" | Bảng list các products sắp hết |
| INV-H13 | Quick action từ Cảnh báo: tạo GRN | Có sản phẩm low-stock | Click row → "Tạo phiếu nhập" | Redirect tab GRN với product pre-filled |
| INV-H14 | Stock auto giảm khi đơn CONFIRMED | Đơn PENDING với product X qty=2 | Admin confirm đơn | Product X stockQuantity giảm -2, **InventoryTransaction** type=ORDER_DEDUCT |
| INV-H15 | Stock auto tăng khi return APPROVED | Có ReturnRequest APPROVED | Admin process | Product stockQuantity tăng, type=RETURN_ADD |
| INV-E01 | Điều chỉnh tồn kho âm (stock < 0) | Stock = 5, adjustment = -10 | Save | Toast "Tồn kho không thể âm" hoặc warn confirm |
| INV-E02 | Điều chỉnh không có reason | Bỏ trống reason | Save | Validation "Lý do bắt buộc" |
| INV-E03 | Mở trang khi backend down | Stop backend | Navigate | Loading spinner → error message, KHÔNG crash UI |
| INV-E04 | Staff không có quyền điều chỉnh tồn kho? | Login staff | (kiểm tra business rule) | Hoặc allowed (with audit), hoặc forbidden |
| INV-EC01 | Sản phẩm có variant nhưng stock cha ≠ SUM(variants) | Test với data inconsistent | View row | UI hiển thị stock cha (rollup), warn nếu mismatch |
| INV-EC02 | Điều chỉnh quantity = 0 | | | Hoặc reject (no-op), hoặc accept và tạo transaction quantity=0 |
| INV-EC03 | Filter + Search cùng lúc | | Set filter "Sắp hết" + search "Pantheon" | AND logic: chỉ hiện Pantheon nếu sắp hết |
| INV-EC04 | Lịch sử có 1000+ transactions | Test với data lớn | Tab "Lịch sử" | Pagination hoạt động, load <3s |
| INV-EC05 | Sản phẩm đã DELETED nhưng còn trong InventoryTransaction | Soft-deleted product | Tab Lịch sử | Hiển thị tên product (snapshot) hoặc "Sản phẩm đã xoá" |

**Module Sign-Off INV:** [ ] 15H + 4E + 5EC = 24 cases

---

### 4.12 GRN — Goods Receipt Notes (P0 CRITICAL, CLO3 mục 8) ★ ĐẦY ĐỦ

**CLO3:** Nhập hàng từ NCC (0.25đ)
**File chính:** AdminInventory tab GRN, `BulkProductPickerDialog.tsx`, `ProductPickerCombobox.tsx`, `QuickAddProductDialog.tsx`
**Backend:** `/grn` (8 endpoints) — **uncommitted changes**
**Pre-condition:** Login admin, PF-09 PASS (≥1 supplier)

#### Bảng test cases ĐẦY ĐỦ

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| GRN-H01 | Tab GRN: list hiển thị | | Click tab "GRN" | Bảng list GRNs với columns: grnCode, supplier, status (DRAFT/CONFIRMED/REJECTED), totalCost, date |
| GRN-H02 | Tạo GRN mới (DRAFT) | | Click "Tạo phiếu nhập" → chọn supplier `VN Jewelry Supply Co.` → click "Lưu nháp" | GRN tạo với status=DRAFT, grnCode auto-gen format `GRN-2026-NNNN` |
| GRN-H03 | Thêm sản phẩm vào GRN — combobox đơn lẻ | GRN DRAFT mở | Click "Thêm sản phẩm" → ProductPickerCombobox → search "Pantheon" → chọn → quantity=10, unitCost=500000 | Item thêm vào GRN, totalCost cập nhật |
| GRN-H04 | Thêm sản phẩm — bulk picker | | Click "Thêm nhiều" → BulkProductPickerDialog → tick 5 sản phẩm → confirm | 5 items thêm cùng lúc |
| GRN-H05 | Thêm sản phẩm mới (chưa tồn tại) — quick add | | Click "Tạo nhanh" → QuickAddProductDialog → name=`Test SP mới`, price=1000000 → save | Product tạo với status=DRAFT, đồng thời thêm vào GRN |
| GRN-H06 | Sửa quantity/unitCost của item trong DRAFT | GRN DRAFT có items | Edit row → quantity=20 | totalCost recalculate |
| GRN-H07 | Xoá item khỏi DRAFT | | Click X | Item biến mất |
| GRN-H08 | **Confirm GRN (DRAFT → CONFIRMED)** | GRN DRAFT có ≥1 item | Click "Xác nhận" → input receivedQuantity cho mỗi item → confirm | **Status → CONFIRMED**, **stockQuantity tăng đúng theo receivedQuantity**, **InventoryTransaction type=IMPORT** mới |
| GRN-H09 | Verify stock sau confirm | Vừa confirm GRN-H08 | Tab Tổng quan → kiểm tra stock của products trong GRN | Stock = stock_cũ + receivedQuantity |
| GRN-H10 | Reject GRN (DRAFT → REJECTED) | GRN DRAFT | Click "Từ chối" → input reason | Status → REJECTED, **KHÔNG thay đổi stock**, rejectedReason lưu |
| GRN-H11 | Xem detail GRN CONFIRMED | | Click row | Hiển thị items, quantity, receivedQuantity, totalCost, supplier info, confirmedBy/confirmedAt |
| GRN-H12 | Filter GRN theo status | | Dropdown → "DRAFT" | Lọc đúng |
| GRN-H13 | Bulk import GRN từ CSV | Có file CSV chuẩn | Click "Import CSV" → upload → confirm | GRN tạo + auto-confirm + stock tăng |
| GRN-E01 | Confirm GRN không có items | DRAFT empty | Click "Xác nhận" | Toast "Cần ≥1 sản phẩm" |
| GRN-E02 | Edit GRN đã CONFIRMED | CONFIRMED | Click edit | Buttons disabled hoặc readonly |
| GRN-E03 | Confirm GRN không phải admin | Login staff | Click "Xác nhận" | Button disabled hoặc 403 |
| GRN-E04 | unitCost âm | quantity=10, unitCost=-100 | Save | Validation |
| GRN-E05 | quantity = 0 | | Save | Validation |
| GRN-EC01 | GRN với 100 items | Test data lớn | Save | Save thành công, list render OK |
| GRN-EC02 | Confirm 2 GRN cùng lúc (2 tab admin) | | Confirm trong 2 tab | Cả 2 thành công độc lập (atomic transaction) |
| GRN-EC03 | grnCode unique sequence | Tạo 5 GRN liên tiếp | | grnCode tăng đều: GRN-2026-0001, 0002, 0003... |
| GRN-EC04 | GRN với supplier đã isActive=false | Supplier deactivated | Tạo GRN | Hoặc warn "Supplier không hoạt động", hoặc allow |

**Module Sign-Off GRN:** [ ] 13H + 5E + 4EC = 22 cases

---

### 4.13 SUP — Suppliers (P2, CLO3 mục 8)

**File:** `src/pages/admin/AdminSuppliers.tsx`
**Backend:** `/suppliers` (5 endpoints)
**Reference:** `testing-plan.md` P2-04 (load only)

#### Bảng test cases skeleton

| ID | Mục tiêu |
|---|---|
| SUP-H01 | Xem list suppliers |
| SUP-H02 | Tạo supplier mới (name, taxCode, phone, email, paymentTerms) |
| SUP-H03 | Sửa supplier |
| SUP-H04 | Xem GRN history của 1 supplier |
| SUP-H05 | Soft delete supplier (chưa có GRN) |
| SUP-E01 | Xoá supplier có GRN → reject |
| SUP-E02 | Tạo supplier email format sai |
| SUP-E03 | Tạo supplier taxCode đã tồn tại (nếu unique) |
| SUP-EC01 | Supplier với address Unicode dài |

**Module Sign-Off SUP:** [ ] 5H + 3E + 1EC = 9 cases

---

### 4.14 RET — Returns / Refunds (P0 CRITICAL) ★ ĐẦY ĐỦ

**CLO3:** Bổ sung cho QL trạng thái đơn (mục 6), QL kho (return restore stock)
**File chính:** `src/pages/admin/AdminReturnRequests.tsx`, `AdminReturnRequestDetail.tsx`, return form trong `account/OrderDetail.tsx`
**Backend:** `/returns` (7 endpoints), `/orders/me/:id/return` — **uncommitted changes**
**Pre-condition:** Có ≥1 đơn DELIVERED

> ⚠️ **CRITICAL** vì:
> - `returnService.ts` có uncommitted changes
> - Theo `return-refund-business-analysis.md`: EC1 (date), EC2 (evidence), EC5 (RETURN_WINDOW_DAYS), EC6 (emails) đã fix nhưng chưa verify
> - Email approval/rejection chưa test e2e

#### Bảng test cases ĐẦY ĐỦ

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| RET-H01 | Customer mở return form | Đơn DELIVERED, customer login | Order detail → "Yêu cầu hoàn trả" | Form mở: reason, evidence upload |
| RET-H02 | Tạo return request với evidence | RET-H01 | Reason="SP lỗi", upload 3 ảnh → submit | Toast success, đơn → status=RETURN_REQUESTED |
| RET-H03 | Admin xem list return requests | Login admin | `/quan-tri/doi-tra` | List với columns: orderCode, customer, reason, status, createdAt |
| RET-H04 | Admin xem return detail | Click row | | Detail: order info, reason, evidence images, action buttons |
| RET-H05 | Admin **approve** return | RET-H03, status=PENDING | Click "Duyệt" → input adminNotes → confirm | **Status → APPROVED**, email approval gửi customer (kiểm Network tab cho /email request) |
| RET-H06 | Verify stock restore sau approve | Vừa approve RET-H05 | Tab `/quan-tri/kho-hang` → search product trong return | **Stock tăng theo quantity return**, InventoryTransaction type=RETURN_ADD |
| RET-H07 | Admin **process refund** | Status=APPROVED | Click "Xử lý hoàn tiền" → input refundAmount, refundMethod=ORIGINAL_PAYMENT → confirm | **Status → COMPLETED**, đơn → status=RETURNED, email refund gửi |
| RET-H08 | Admin **reject** return | Status=PENDING | Click "Từ chối" → input lý do | Status → REJECTED, đơn về DELIVERED, email rejection gửi |
| RET-H09 | Filter return by status | | Dropdown | Lọc đúng |
| RET-H10 | Customer xem return status | RET-H02 | Order detail | Hiển thị "Yêu cầu hoàn trả: PENDING/APPROVED/..." |
| RET-E01 | Tạo return cho đơn không DELIVERED | Đơn PENDING | Order detail → tìm nút "Yêu cầu hoàn trả" | Button không hiện hoặc disabled |
| RET-E02 | Tạo return quá RETURN_WINDOW_DAYS (vd 7 ngày) | Đơn DELIVERED quá 7 ngày | Click | Toast "Quá thời hạn yêu cầu hoàn trả (7 ngày)" |
| RET-E03 | Tạo return không có reason | | Submit | Validation "Lý do bắt buộc" |
| RET-E04 | Upload evidence file không phải ảnh | Upload .pdf | | Toast "Chỉ chấp nhận ảnh JPG/PNG" |
| RET-E05 | Upload >5 evidence | | | Validation "Tối đa 5 ảnh" |
| RET-E06 | Tạo return cho đơn đã có return PENDING | Đơn đã có RET PENDING | Click "Yêu cầu hoàn trả" | Toast "Đơn này đã có yêu cầu đang xử lý" |
| RET-E07 | Refund amount > orderTotal | refundAmount = totalAmount + 1 | Save | Validation "Số tiền hoàn không vượt quá tổng đơn" |
| RET-E08 | Process refund khi status=PENDING (chưa APPROVED) | | Click "Xử lý hoàn tiền" | Button disabled |
| RET-EC01 | Return cho đơn voucher applied | Đơn có voucher | Approve + refund | refundAmount tính dựa trên totalAmount cuối (sau voucher), KHÔNG bao gồm shippingFee? (verify business) |
| RET-EC02 | Refund partial (1 trong 3 items) | | Process refund với amount tuỳ chọn | Stock chỉ restore item refund, không phải toàn đơn |
| RET-EC03 | Customer cancel return mới tạo | RET PENDING | Order detail → "Huỷ yêu cầu" | Status → CANCELLED, đơn về DELIVERED |
| RET-EC04 | Email failure không block approve | SMTP down | Approve | Approve thành công, log lỗi email nhưng không rollback |

**Module Sign-Off RET:** [ ] 10H + 8E + 4EC = 22 cases

---

### 4.15 VOU — Vouchers (P2, CLO3 mục 9)

**CLO3:** QL khuyến mãi (0.25đ)
**File:** `src/pages/admin/AdminVouchers.tsx`, `AdminMarketing.tsx`
**Backend:** `/vouchers` (5 endpoints), `/vouchers/validate`
**Reference:** `testing-plan.md` P2-03

#### Bảng test cases skeleton

| ID | Mục tiêu |
|---|---|
| VOU-H01 | Xem list vouchers (P2-03) |
| VOU-H02 | Tạo voucher PERCENTAGE (10%, maxDiscount=500) |
| VOU-H03 | Tạo voucher FIXED_AMOUNT (50000đ) |
| VOU-H04 | Tạo voucher FREE_SHIPPING |
| VOU-H05 | Voucher giới hạn category (chỉ áp Earrings) |
| VOU-H06 | Voucher giới hạn product cụ thể |
| VOU-H07 | Sửa voucher (đổi value, validTo) |
| VOU-H08 | Activate/Deactivate voucher |
| VOU-H09 | Validate voucher từ checkout |
| VOU-E01 | Tạo voucher code đã tồn tại |
| VOU-E02 | Voucher validFrom > validTo |
| VOU-E03 | usageLimit < 0 |
| VOU-E04 | maxDiscount > 100% (cho PERCENTAGE) |
| VOU-EC01 | Voucher hết hạn nhưng còn đơn đang dùng |
| VOU-EC02 | Voucher với usageLimitPerUser=1, customer đã dùng → áp lần 2 fail |
| VOU-EC03 | Voucher không giới hạn category/product → áp tất cả |

**Module Sign-Off VOU:** [ ] 9H + 4E + 3EC = 16 cases

---

### 4.16 REV — Reviews (P2)

**File:** `src/pages/ProductDetail.tsx` (review section), admin moderation TBD
**Backend:** `/reviews` (7 endpoints)

#### Bảng test cases skeleton

| ID | Mục tiêu |
|---|---|
| REV-H01 | Customer viết review (1-5 sao + comment + ảnh) |
| REV-H02 | Edit review của chính mình |
| REV-H03 | Delete review của chính mình |
| REV-H04 | Verified purchase badge cho customer đã mua |
| REV-H05 | Report review không phù hợp |
| REV-H06 | Admin dismiss report |
| REV-E01 | Customer viết review không phải verified purchase → reject? (verify business) |
| REV-E02 | Rating ngoài 1-5 |
| REV-E03 | 1 customer review 1 product 2 lần → reject (unique constraint) |
| REV-EC01 | Review với 10 ảnh upload |
| REV-EC02 | Comment 5000 ký tự |

**Module Sign-Off REV:** [ ] 6H + 3E + 2EC = 11 cases

---

### 4.17 REP — Reports (P0 CRITICAL, CLO3 mục 10+11+12) ★ ĐẦY ĐỦ

**CLO3:** Thống kê doanh thu (0.25) + tồn kho (0.25) + biểu mẫu (0.25) = 0.75đ
**File chính:** `src/pages/admin/AdminReports.tsx` — **VỪA FIX CRASH null-check**
**Backend:** `/reports` (10 endpoints)
**Reference:** `testing-plan.md` P2-05 (load only)

> ⚠️ **CRITICAL** vì vừa fix crash khi `d.date` null → cần verify 4 tab render đầy đủ

#### Bảng test cases ĐẦY ĐỦ

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| REP-H01 | Mở `/quan-tri/bao-cao` không crash | Login admin, có ≥3 đơn DELIVERED | Navigate `/quan-tri/bao-cao` | Trang load, 4 tabs hiển thị |
| REP-H02 | **Tab Doanh thu**: biểu đồ render | | Click tab "Doanh thu" | Line chart 12 tháng, KHÔNG console error, KHÔNG NaN trong tooltip |
| REP-H03 | Filter date range | | Chọn dateFrom = 30 ngày trước, dateTo = hôm nay | Chart redraw theo range |
| REP-H04 | Top 5 ngày doanh thu cao | | Trong tab Doanh thu | Bảng có 5 dòng |
| REP-H05 | YoY revenue comparison | | Click "So sánh năm" | Hiển thị % tăng/giảm so với cùng kỳ |
| REP-H06 | **Tab Sản phẩm**: top selling | | Click tab "Sản phẩm" | Top 10 sản phẩm bán chạy + biểu đồ phân bổ theo category |
| REP-H07 | Tab Sản phẩm: products by status | | | Pie chart phân bổ DRAFT/ACTIVE/INACTIVE |
| REP-H08 | **Tab Đơn hàng**: status distribution | | Click tab "Đơn hàng" | Pie chart 8 status, tổng = số đơn thực tế |
| REP-H09 | Tab Đơn hàng: tỷ lệ huỷ | | | Tỷ lệ CANCELLED/Total |
| REP-H10 | **Tab Khách hàng**: top spenders | | Click tab "Khách hàng" | Top 20 customers theo spend |
| REP-H11 | Tab Khách hàng: AOV (avg order value) | | | KPI card hiển thị AOV |
| REP-H12 | Export report XLSX | | Click "Xuất báo cáo" → chọn XLSX | File download, mở Excel xem có data |
| REP-H13 | Export CSV | | | File download, parse được |
| REP-H14 | Export PDF | | | File download, mở xem |
| REP-H15 | Print invoice từ AdminOrderDetail | (cross-module với ORD-H14) | | Hoá đơn render đúng format |
| REP-H16 | Print phiếu giao hàng | (cross với ORD-H15) | | Render đúng |
| REP-H17 | Print nhãn vận chuyển | (cross với ORD-H15) | | Render đúng |
| REP-H18 | Data consistency: Tổng doanh thu = SUM(orders DELIVERED) | | Compare report với SQL `SELECT SUM(totalAmount) FROM orders WHERE status='DELIVERED'` | Match |
| REP-H19 | Data consistency: Số sản phẩm khớp AdminProducts | | Compare với `/quan-tri/san-pham` count (status not DELETED) | Match (theo CLAUDE.md Data Consistency Rules) |
| REP-E01 | Tab Doanh thu khi 0 đơn DELIVERED | Reset DB, không có order | Mở tab | Hiển thị empty state, KHÔNG crash |
| REP-E02 | Filter date range không hợp lệ (from > to) | | | UI swap hoặc validation |
| REP-E03 | Export khi không có data | | Click export | File trống có header hoặc Toast "Không có data" |
| REP-EC01 | Đơn DELIVERED nhưng deliveredAt = null | (test với data sạch) | Mở tab Doanh thu | KHÔNG crash (đây là bug đã fix) — fallback dùng updatedAt hoặc createdAt |
| REP-EC02 | Date range 5 năm | | | Chart vẫn render, không lag |
| REP-EC03 | 1000+ orders trong range | | Mở tab | Performance OK, <3s |

**Module Sign-Off REP:** [ ] 19H + 3E + 3EC = 25 cases

---

### 4.18 STF — Staff Management (P0 CRITICAL, CLO3 mục 1) ★ ĐẦY ĐỦ

**CLO3:** QL nhân viên/quản lý (0.5đ)
**File chính:** `src/pages/admin/AdminStaff.tsx`
**Backend:** `/users` (admin endpoints) — **userController có uncommitted changes**
**Pre-condition:** Login admin

#### Bảng test cases ĐẦY ĐỦ

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| STF-H01 | Mở `/quan-tri/nhan-vien` | Login admin | Navigate | List staff với columns: name, email, role, isActive, joinDate |
| STF-H02 | Filter theo role STAFF/ADMIN | | Dropdown filter | Lọc đúng |
| STF-H03 | Search staff theo name/email | | Search box | Lọc đúng |
| STF-H04 | Tạo staff mới (role=STAFF) | | Click "Thêm nhân viên" → email, firstName, lastName, password, role=STAFF → Save | Staff tạo, có thể login |
| STF-H05 | Login bằng staff mới tạo | STF-H04 | Logout admin → login với credentials mới | Login thành công, vào `/quan-tri` thấy sidebar GIỚI HẠN |
| STF-H06 | Sidebar staff giới hạn | Login staff | Vào `/quan-tri` | Visible: Tổng quan, Sản phẩm, Đơn hàng, Khách hàng, Kho. Hidden: Khuyến mãi, Báo cáo, Cài đặt, Nội dung, Tiếp thị, Nhật ký, Nhân viên, Nhà cung cấp |
| STF-H07 | Staff thử truy cập /quan-tri/khuyen-mai | Login staff | URL: `/quan-tri/khuyen-mai` | Redirect hoặc 403 hoặc empty access denied |
| STF-H08 | Sửa thông tin staff | Login admin | Click row → Edit → đổi firstName | Cập nhật |
| STF-H09 | **Nâng cấp STAFF → ADMIN** | | Edit role: STAFF → ADMIN → Save | Role update, staff đó login lại thấy full sidebar |
| STF-H10 | Hạ ADMIN → STAFF | | Tương tự | OK |
| STF-H11 | **Vô hiệu hoá staff** (isActive=false) | | Click "Vô hiệu hoá" → confirm | isActive=false, staff đó không login được nữa |
| STF-H12 | Reactivate staff | | Click "Kích hoạt" | isActive=true |
| STF-H13 | Xem analytics 1 staff (đơn xử lý, GRN tạo, etc.) | (nếu có) | Click row → tab analytics | Số liệu hiển thị |
| STF-E01 | Tạo staff email đã tồn tại | | | Toast "Email đã được sử dụng" |
| STF-E02 | Tạo staff password yếu (<8 ký tự) | | | Validation |
| STF-E03 | Self-deactivate (admin tự vô hiệu hoá mình) | Login admin | Vô hiệu hoá account đang login | Reject "Không thể tự vô hiệu hoá" |
| STF-E04 | Customer không vào được /quan-tri | Login customer | URL: `/quan-tri` | Redirect `/` hoặc 403 |
| STF-E05 | Unauthenticated vào /quan-tri | Logout | URL: `/quan-tri` | Redirect `/dang-nhap` |
| STF-EC01 | Tạo 1 admin duy nhất, vô hiệu hoá → còn 0 admin | | | Reject hoặc warn "Cần ≥1 admin active" |
| STF-EC02 | Staff tạo bởi system seed có role bất thường | | (verify với seed) | OK |
| STF-EC03 | Staff với name có Unicode đặc biệt | | name=`Nguyễn Đạt Thống` | Hiển thị đúng dấu |

**Module Sign-Off STF:** [ ] 13H + 5E + 3EC = 21 cases

---

### 4.19 NOT — Notifications (P3)

**File:** `src/pages/Notifications.tsx`, header bell dropdown
**Backend:** `/notifications` (4 endpoints)

#### Skeleton (smoke test)

| ID | Mục tiêu |
|---|---|
| NOT-H01 | Customer xem `/thong-bao` |
| NOT-H02 | Header bell dropdown hiển thị unread count |
| NOT-H03 | Mark as read |
| NOT-H04 | Mark all as read |
| NOT-H05 | Delete notification |
| NOT-H06 | Click notification → navigate linkUrl |
| NOT-H07 | Auto notification khi đơn đổi status (cross với ORD-H06..H09) |
| NOT-H08 | Auto low-stock notification (cross với INV) |
| NOT-EC01 | 100+ notifications → pagination |

**Module Sign-Off NOT:** [ ] 7H + 1EC = 8 cases

---

### 4.20 BAN — Banners / Content (P3)

**File:** `src/pages/admin/AdminContent.tsx`
**Backend:** `/banners` (5 endpoints)

#### Skeleton

| ID | Mục tiêu |
|---|---|
| BAN-H01 | Xem list banners |
| BAN-H02 | Tạo banner (image upload, linkUrl, displayOrder) |
| BAN-H03 | Set startDate/endDate → banner active đúng range |
| BAN-H04 | Sửa banner |
| BAN-H05 | Delete banner |
| BAN-H06 | Toggle active/inactive |
| BAN-H07 | Banner active hiển thị trên homepage `/` |
| BAN-E01 | Upload không phải image |
| BAN-EC01 | endDate < startDate |
| BAN-EC02 | Banner đã expired (endDate < now) → không hiện trên homepage |

**Module Sign-Off BAN:** [ ] 7H + 1E + 2EC = 10 cases

---

### 4.21 BLOG — Blog (P3)

**File:** `src/pages/Blog.tsx`, `BlogDetail.tsx` + admin
**Backend:** `/blog` (7 endpoints)

#### Skeleton

| ID | Mục tiêu |
|---|---|
| BLOG-H01 | Public xem `/bai-viet` list (status PUBLISHED) |
| BLOG-H02 | Public xem `/bai-viet/:slug` |
| BLOG-H03 | Admin tạo blog DRAFT |
| BLOG-H04 | Admin publish (DRAFT → PUBLISHED) |
| BLOG-H05 | Admin sửa blog |
| BLOG-H06 | Admin delete blog |
| BLOG-E01 | Public xem DRAFT post → 404 |
| BLOG-EC01 | Slug uniqueness |

**Module Sign-Off BLOG:** [ ] 6H + 1E + 1EC = 8 cases

---

### 4.22 AUD — Audit Logs (P3)

**File:** `src/pages/admin/AdminAuditLogs.tsx`
**Backend:** `/audit-logs`
**Reference:** `testing-plan.md` P2-07

#### Skeleton

| ID | Mục tiêu |
|---|---|
| AUD-H01 | Mở `/quan-tri/nhat-ky` |
| AUD-H02 | Filter theo userId, action, entity, date |
| AUD-H03 | Pagination |
| AUD-H04 | Verify: tạo product → audit log có entry CREATE_PRODUCT |
| AUD-H05 | Verify: confirm order → audit log có entry CONFIRM_ORDER |
| AUD-EC01 | 1000+ logs → load <3s |

**Module Sign-Off AUD:** [ ] 5H + 1EC = 6 cases

---

### 4.23 EML — Email Templates & Email e2e (P3)

**File:** Settings page có EmailTemplateManager component
**Backend:** `/email-templates` (3 endpoints), `backend/src/services/emailService.ts`

#### Skeleton

| ID | Mục tiêu |
|---|---|
| EML-H01 | Xem list email templates |
| EML-H02 | Sửa template "order-confirmation" subject + body |
| EML-H03 | Verify {{variable}} placeholder hoạt động |
| EML-H04 | Email e2e: signup → nhận email xác minh |
| EML-H05 | Email e2e: đặt đơn COD → nhận email xác nhận |
| EML-H06 | Email e2e: admin update status SHIPPING → customer nhận email |
| EML-H07 | Email e2e: return APPROVED → customer nhận email |
| EML-H08 | Email e2e: return REJECTED → customer nhận email |
| EML-H09 | Email e2e: refund COMPLETED → customer nhận email |
| EML-E01 | Template với variable không tồn tại → fallback hoặc error rõ ràng |
| EML-EC01 | SMTP fail → log error, không block business action |

**Module Sign-Off EML:** [ ] 9H + 1E + 1EC = 11 cases

---

### 4.24 SET — System Settings (P3)

**File:** `src/pages/admin/AdminSystemSettings.tsx`
**Backend:** `/system-settings`
**Reference:** `testing-plan.md` P2-06

#### Skeleton

| ID | Mục tiêu |
|---|---|
| SET-H01 | Xem list settings |
| SET-H02 | Sửa RETURN_WINDOW_DAYS |
| SET-H03 | Sửa shipping fee config |
| SET-H04 | Sửa SMTP config (sensitive — careful) |
| SET-E01 | Staff không vào được `/quan-tri/cai-dat` |
| SET-EC01 | Setting với value rất dài (10000 ký tự) |

**Module Sign-Off SET:** [ ] 4H + 1E + 1EC = 6 cases

---

### 4.25 ABOUT — About pages (P3)

**File:** `src/pages/about/*` (8 trang)
**Reference:** `testing-plan.md` P3-02

#### Skeleton — smoke test thuần render

| ID | Mục tiêu |
|---|---|
| ABOUT-H01 | `/gioi-thieu/cau-chuyen` (OurStory) render |
| ABOUT-H02 | `/gioi-thieu/phat-trien-ben-vung` (Sustainability) |
| ABOUT-H03 | `/gioi-thieu/huong-dan-kich-thuoc` (SizeGuide với chart tương tác) |
| ABOUT-H04 | `/gioi-thieu/cham-soc-khach-hang` (CustomerCare) |
| ABOUT-H05 | `/gioi-thieu/tim-cua-hang` (StoreLocator + map) |
| ABOUT-H06 | `/gioi-thieu/cau-hoi-thuong-gap` (FAQ — 17 questions, search, filters) |
| ABOUT-H07 | `/gioi-thieu/huong-dan-mua-sam` (ShoppingGuide) |
| ABOUT-H08 | `/chinh-sach-bao-mat` (Privacy) |
| ABOUT-H09 | `/dieu-khoan-dich-vu` (Terms) |
| ABOUT-EC01 | NotFound `*` route trên path không tồn tại |

**Module Sign-Off ABOUT:** [ ] 9H + 1EC = 10 cases

---

### 4.26 MARK — Marketing (P3)

**File:** `src/pages/admin/AdminMarketing.tsx`

#### Skeleton

| ID | Mục tiêu |
|---|---|
| MARK-H01 | Xem dashboard marketing (banners + vouchers tổng hợp) |
| MARK-H02 | Toggle banner active/inactive |
| MARK-H03 | Toggle voucher active/inactive |
| MARK-EC01 | Concurrent toggle 2 admin |

**Module Sign-Off MARK:** [ ] 3H + 1EC = 4 cases

---

### 4.27 CUST — Customer Management (admin) (P2, CLO3 mục 2) ★

**CLO3:** QL khách hàng (0.5đ)
**File chính:** `src/pages/admin/AdminCustomers.tsx`, `src/pages/admin/AdminCustomerDetail.tsx` (file mới untracked)
**Backend:** `/users` admin endpoints, `/users/:id`, `/users/:id/analytics`
**Pre-condition:** Login admin, có ≥3 customer accounts đã đặt ≥1 đơn
**Reference:** `testing-plan.md` P2-01 (load only)

> ⚠️ **Khác USER (4.2):** USER là customer tự quản lý profile (ho-so, dia-chi, doi-mat-khau). CUST là admin quản lý các customer accounts (xem analytics, khoá/mở account, xem lịch sử mua hàng của customer cụ thể).

#### Bảng test cases

| ID | Mục tiêu | Pre-condition | Steps | Expected |
|---|---|---|---|---|
| CUST-H01 | Mở `/quan-tri/khach-hang` | Login admin | Navigate | Bảng list customers với columns: name, email, phone, totalOrders, totalSpent, joinDate |
| CUST-H02 | Search customer theo name/email | | Search box: gõ "customer1" | Lọc đúng |
| CUST-H03 | Filter theo segment (new / loyal / high-value) | | Dropdown filter | Lọc đúng theo logic segment |
| CUST-H04 | Sort theo totalSpent giảm dần | | Click header column | Customer chi tiêu nhiều nhất lên đầu |
| CUST-H05 | Sort theo joinDate (mới nhất) | | | Customer đăng ký gần đây lên đầu |
| CUST-H06 | Click row → mở `/quan-tri/khach-hang/:id` | | Click row | AdminCustomerDetail mở với đầy đủ info |
| CUST-H07 | Customer detail: profile section | | Mở detail | Hiển thị: avatar, name, email, phone, joinDate, role, isActive |
| CUST-H08 | Customer detail: stats KPI | | | KPI cards: Tổng đơn, Tổng chi tiêu, AOV (avg order value), số đơn DELIVERED vs CANCELLED |
| CUST-H09 | Customer detail: order history (recent 10 orders) | Customer có ≥1 đơn | Mở detail | Bảng list 10 đơn gần nhất với link mở order detail |
| CUST-H10 | Customer detail: addresses list | Customer có ≥1 address | Mở detail | List địa chỉ saved của customer |
| CUST-H11 | **Khoá tài khoản customer** (deactivate) | Customer active | Click "Khoá tài khoản" → confirm dialog → confirm | isActive=false, customer không login được nữa |
| CUST-H12 | **Mở khoá tài khoản** | Customer locked | Click "Mở khoá" | isActive=true, customer login lại được |
| CUST-H13 | Pagination 20/page | Có ≥25 customers | Scroll/click page 2 | Hiển thị 20 dòng kế tiếp |
| CUST-E01 | Customer locked thử login | CUST-H11 done | Logout admin → login với customer đã khoá | Toast "Tài khoản đã bị vô hiệu hoá" |
| CUST-E02 | Staff mở `/quan-tri/khach-hang/:id` | Login staff | URL trực tiếp đến detail page | Hoặc allow read-only, hoặc 403 (verify business: theo P2-13 sidebar staff có "Khách hàng") |
| CUST-E03 | Customer mở /quan-tri/khach-hang | Login customer | URL `/quan-tri/khach-hang` | Redirect `/` hoặc 403 |
| CUST-E04 | Khoá account của ADMIN khác | Login admin1, target = admin2 | Click "Khoá tài khoản" | Hoặc reject "Không thể khoá tài khoản admin khác", hoặc allow (verify business) |
| CUST-EC01 | Customer có 0 đơn | Customer mới đăng ký | Mở detail | KPI tổng chi tiêu = 0, AOV = N/A, "Chưa có đơn hàng" |
| CUST-EC02 | Customer có 100+ đơn | Test data lớn | Mở detail | Pagination order history hoạt động, load <3s |
| CUST-EC03 | Customer email Unicode | Customer có email Unicode | Search | Hiển thị đúng dấu, search match |
| CUST-EC04 | Filter segment + Sort cùng lúc | | Filter "high-value" + sort joinDate desc | AND logic, kết quả đúng |

**Module Sign-Off CUST:** [ ] 13H + 4E + 4EC = 21 cases

---

### 4.28 CMP — Compare Page (P3)

**File:** `src/pages/Compare.tsx` (route `/so-sanh`)

#### Bảng test cases skeleton

| ID | Mục tiêu |
|---|---|
| CMP-H01 | Mở `/so-sanh` không crash |
| CMP-H02 | Add product to compare từ ProductDetail (nếu có nút) |
| CMP-H03 | So sánh 2-4 sản phẩm side-by-side |
| CMP-H04 | Remove product khỏi compare |
| CMP-EC01 | Compare khi 0 sản phẩm trong compare |
| CMP-EC02 | Compare > 4 sản phẩm |

**Module Sign-Off CMP:** [ ] 4H + 2EC = 6 cases

---

### 4.29 PROMO — Promotions Public Page + OrderConfirmation (P3)

**File:** `src/pages/Promotions.tsx` (route `/khuyen-mai`), `src/pages/OrderConfirmation.tsx` (route `/xac-nhan-don-hang/:orderId`)

#### Bảng test cases skeleton

| ID | Mục tiêu |
|---|---|
| PROMO-H01 | Mở `/khuyen-mai` không crash |
| PROMO-H02 | Public xem list promotions/banners đang active |
| PROMO-H03 | Click banner → navigate linkUrl đúng |
| PROMO-H04 | OrderConfirmation render khi vừa đặt đơn (cross với CHK-H01) |
| PROMO-H05 | OrderConfirmation hiển thị orderCode, items, total, shippingAddress |
| PROMO-H06 | OrderConfirmation có CTAs: "Tiếp tục mua sắm" + "Xem đơn hàng" |
| PROMO-E01 | Truy cập `/xac-nhan-don-hang/<order-id-không-tồn-tại>` | 404 hoặc redirect |
| PROMO-E02 | Truy cập `/xac-nhan-don-hang/:orderId` của customer khác | 403 hoặc redirect |
| PROMO-EC01 | Promotions page khi không có banner active | Empty state đẹp, không crash |

**Module Sign-Off PROMO:** [ ] 6H + 2E + 1EC = 9 cases

---

### 4.30 Tổng kết Section 4

| Module | Cases | Priority |
|---|---|---|
| AUTH | 18 | P1 |
| USER | 14 | P2 |
| PROD | 25 | P1 |
| CAT | 10 | P1 |
| MAT | 9 | P2 |
| CART | 15 | P1 |
| WISH | 8 | P2 |
| CHK | 20 | P1 |
| PAY | 8 | P1 |
| ORD | 26 | P1 |
| **INV** | **24** | **P0 ★** |
| **GRN** | **22** | **P0 ★** |
| SUP | 9 | P2 |
| **RET** | **22** | **P0 ★** |
| VOU | 16 | P2 |
| REV | 11 | P2 |
| **REP** | **25** | **P0 ★** |
| **STF** | **21** | **P0 ★** |
| NOT | 8 | P3 |
| BAN | 10 | P3 |
| BLOG | 8 | P3 |
| AUD | 6 | P3 |
| EML | 11 | P3 |
| SET | 6 | P3 |
| ABOUT | 10 | P3 |
| MARK | 4 | P3 |
| **CUST** | **21** | **P2** (CLO3 mục 2 — 0.5đ) |
| CMP | 6 | P3 |
| PROMO | 9 | P3 |
| **TỔNG** | **402 test cases** | |

**Phân bổ priority:**
- P0 (CRITICAL): 5 modules × ~23 cases = 114 cases
- P1 (Core): 7 modules × ~17 cases = 122 cases
- P2: 7 modules × ~12 cases = 88 cases
- P3: 10 modules × ~8 cases = 78 cases

---

## Section 5 — Cross-Module Golden Paths

> Pass test case riêng lẻ ≠ system works end-to-end. Golden paths là **integration sanity** sau khi xong từng nhóm module.

### GP-01 Customer Happy Path (full flow đăng ký → mua → review)

| Step | Module | Test ID | Expected |
|---|---|---|---|
| 1 | AUTH | AUTH-H04 | Đăng ký account mới |
| 2 | AUTH | AUTH-H05 | Verify email |
| 3 | AUTH | AUTH-H02 | Login |
| 4 | PROD | PROD-H10 | Search "Pantheon" |
| 5 | PROD | PROD-H11 | Filter category + chất liệu |
| 6 | CART | CART-H01 | Add to cart |
| 7 | USER | USER-H04 | Tạo địa chỉ giao hàng |
| 8 | CHK | CHK-H03 | Checkout với địa chỉ saved |
| 9 | CHK | CHK-H02 | Áp voucher WELCOME10 |
| 10 | ORD | ORD-H10 | Customer xem order history |
| 11 | (chờ admin xác nhận) | ORD-H06..H09 | Admin: PENDING → DELIVERED |
| 12 | REV | REV-H01 | Customer viết review |

**Pass nếu:** Tất cả 12 steps qua không lỗi, đơn cuối có status DELIVERED, review hiện trên ProductDetail.

### GP-02 Customer Return Flow

| Step | Module | Test ID | Expected |
|---|---|---|---|
| 1 | (Pre) Có đơn DELIVERED | | |
| 2 | RET | RET-H01 + H02 | Customer tạo return |
| 3 | EML | EML-H07 | Admin nhận email new return request |
| 4 | RET | RET-H03 + H04 + H05 | Admin duyệt |
| 5 | RET | RET-H06 | Verify stock restore |
| 6 | EML | EML-H07 | Customer nhận email approval |
| 7 | RET | RET-H07 | Admin process refund |
| 8 | EML | EML-H09 | Customer nhận email refund |
| 9 | REP | REP-H08 | Đơn hiện ở status RETURNED trong báo cáo |

### GP-03 Admin Product Lifecycle

| Step | Module | Test ID | Expected |
|---|---|---|---|
| 1 | AUTH | AUTH-H03 | Login staff |
| 2 | PROD | (P1-07) | Tạo product DRAFT |
| 3 | PROD | PROD-H06 | Upload ảnh + chọn primary |
| 4 | PROD | PROD-H07 | Generate variants |
| 5 | PROD | PROD-H08 | Submit for approval |
| 6 | AUTH | AUTH-H01 | Login admin |
| 7 | PROD | PROD-H09 | Approve → ACTIVE |
| 8 | (storefront) | | Customer thấy product trên `/danh-muc/...` |
| 9 | CART | | Customer mua được |

### GP-04 Inventory Flow End-to-End

| Step | Module | Test ID | Expected |
|---|---|---|---|
| 1 | SUP | SUP-H02 | Tạo supplier mới |
| 2 | GRN | GRN-H02 | Tạo GRN DRAFT |
| 3 | GRN | GRN-H03/H04/H05 | Thêm sản phẩm |
| 4 | GRN | GRN-H08 | Confirm GRN |
| 5 | INV | INV-H02 | Verify KPI tổng tồn kho tăng |
| 6 | INV | INV-H07 | Manual adjust -2 |
| 7 | INV | INV-H12 | Verify low-stock alert (nếu sau adjust < minStockLevel) |
| 8 | NOT | NOT-H08 | Admin nhận notification low-stock |
| 9 | EML | (nếu có) | Admin nhận email low-stock |

### GP-05 Voucher Flow with Reporting

| Step | Module | Test ID |
|---|---|---|
| 1 | VOU | VOU-H02 | Admin tạo voucher 20% |
| 2 | CHK | (apply voucher) | Customer apply checkout |
| 3 | ORD | (verify voucherId trong order) | Đơn ghi voucher_id |
| 4 | VOU | (VoucherUsage record) | Inspect DB hoặc admin xem usage count |
| 5 | REP | REP-H18 | Báo cáo doanh thu khớp tổng (sau discount) |

### GP-06 VNPay Payment End-to-End

| Step | Module | Test ID |
|---|---|---|
| 1 | CHK | CHK-H06 | Checkout chọn VNPay |
| 2 | PAY | PAY-H01 | Redirect sandbox |
| 3 | (sandbox) | | Thanh toán thành công |
| 4 | PAY | (callback) | IPN callback đến backend |
| 5 | ORD | | Order = CONFIRMED, Payment = PAID |
| 6 | EML | EML-H05 | Email xác nhận đơn |

### GP-07 Staff Permission Flow

| Step | Module | Test ID |
|---|---|---|
| 1 | STF | STF-H04 | Admin tạo staff mới |
| 2 | AUTH | AUTH-H03 | Staff login |
| 3 | STF | STF-H06 | Sidebar giới hạn |
| 4 | STF | STF-H07 | Truy cập /quan-tri/khuyen-mai bị block |
| 5 | ORD | ORD-H06 | Staff confirm 1 đơn |
| 6 | AUD | AUD-H05 | Audit log ghi nhận staff_id |

### GP-08 Report Data Integrity

| Step | Mục tiêu |
|---|---|
| 1 | Reset DB → seed |
| 2 | Tạo 5 đơn DELIVERED với tổng amount A |
| 3 | Mở `/quan-tri/bao-cao` tab Doanh thu |
| 4 | Verify total revenue trong tháng = A |
| 5 | Verify sản phẩm count khớp `/quan-tri/san-pham` (status not DELETED) |
| 6 | Export XLSX → Excel → SUM column = A |

---

## Section 6 — Bug Log Template

> Ghi MỌI bug phát hiện ngay khi gặp. Khi fix xong → update Status, không xoá entry.

### Bảng bug log

| BUG-ID | Test ID liên quan | Module | Severity | Mô tả | Steps to reproduce | Screenshot | Status | Ngày phát hiện | Ngày fix | Commit fix |
|---|---|---|---|---|---|---|---|---|---|---|
| BUG-001 | (vd: AUTH-EC03) | AUTH | LOW | Email Unicode reject without clear message | Đăng ký với email `nguyễn@bách.vn` → 500 error thay vì 400 với message | screenshots/BUG-001.png | Open | 02/05/2026 | | |
| BUG-002 | | | | | | | | | | |

### Severity rule

| Severity | Định nghĩa | Ví dụ |
|---|---|---|
| **CRIT** | Block CLO3, demo không chạy được | INV-H08 fail (variant adjustment), GRN-H08 fail (confirm không tăng stock) |
| **HIGH** | Block 1 module quan trọng, có workaround | RET-H06 fail (stock không restore khi approve) |
| **MED** | UX issue, không block business | Toast message không tiếng Việt, layout vỡ ở mobile |
| **LOW** | Cosmetic, không ảnh hưởng test pass | Spacing nhỏ, color contrast |

### Quy tắc

- Mọi BUG ở severity **CRIT/HIGH phải có Status=Fixed** trước Sign-Off (Section 7)
- BUG ở MED/LOW có thể carry-over (document trong báo cáo)
- ≥3 BUG entries có Status=Fixed sẽ tăng credibility khi bảo vệ (chứng minh đã test thực sự)

---

## Section 7 — Sign-Off Checklist

> Đánh dấu khi xong từng mục. Chỉ khi **tất cả** PASS mới được nói "đã test xong".

### 7.1 Pre-test gate
- [ ] PF-01 Backend running
- [ ] PF-02 Frontend running
- [ ] PF-03 DB seeded
- [ ] PF-04 3 accounts work
- [ ] PF-05 Uncommitted changes committed
- [ ] PF-06..PF-09 Data đầy đủ
- [ ] PF-10 SMTP setup (hoặc document N/A)
- [ ] PF-11 VNPay sandbox setup (hoặc document N/A)
- [ ] PF-12 Screenshot folder tạo

### 7.2 P0 modules (CRITICAL — phải PASS hoặc có BUG entry)
- [ ] **INV** (4.11) — 24 cases, ≥1 BUG fixed nếu có
- [ ] **GRN** (4.12) — 22 cases
- [ ] **RET** (4.14) — 22 cases
- [ ] **REP** (4.17) — 25 cases
- [ ] **STF** (4.18) — 21 cases

### 7.3 P1 modules (Core — ≥95% PASS)
- [ ] **AUTH** (4.1) — 18 cases
- [ ] **PROD** (4.3) — 25 cases
- [ ] **CAT** (4.4) — 10 cases
- [ ] **CART** (4.6) — 15 cases
- [ ] **CHK** (4.8) — 20 cases
- [ ] **PAY** (4.9) — 8 cases
- [ ] **ORD** (4.10) — 26 cases

### 7.4 P2 modules
- [ ] USER, MAT, WISH, SUP, VOU, REV — 67 cases tổng
- [ ] **CUST** (4.27) — 21 cases — **bắt buộc PASS để chứng minh CLO3 mục 2 (0.5đ)**

### 7.5 P3 modules (smoke test ≥80% PASS)
- [ ] NOT, BAN, BLOG, AUD, EML, SET, ABOUT, MARK — 63 cases tổng
- [ ] CMP (4.28) — 6 cases
- [ ] PROMO (4.29) — 9 cases (bao gồm OrderConfirmation page)

### 7.6 Cross-module Golden Paths
- [ ] GP-01 Customer happy path
- [ ] GP-02 Return flow
- [ ] GP-03 Product lifecycle
- [ ] GP-04 Inventory flow
- [ ] GP-05 Voucher + Report
- [ ] GP-06 VNPay (hoặc N/A)
- [ ] GP-07 Staff permission
- [ ] GP-08 Report data integrity

### 7.7 CLO3 mapping verification
- [ ] Mục 1 (QL nhân viên/QL): STF module (4.18) có ≥1 PASS
- [ ] Mục 2 (QL khách hàng): **CUST module (4.27)** có ≥1 PASS — đặc biệt CUST-H06 đến CUST-H12 (xem detail, khoá/mở account)
- [ ] Mục 3 (QL danh mục+SP+search): PROD + CAT có ≥1 PASS
- [ ] Mục 4 (QL mua bán): CART + CHK + PAY có ≥1 PASS
- [ ] Mục 5 (QL giao hàng): ORD-H06..H09 PASS
- [ ] Mục 6 (QL trạng thái + lịch sử): ORD-H13 PASS
- [ ] Mục 7 (QL kho): INV-H02..H15 PASS (kể cả H08 variant)
- [ ] Mục 8 (NCC + nhập hàng): SUP + GRN PASS
- [ ] Mục 9 (Khuyến mãi): VOU PASS
- [ ] Mục 10 (Doanh thu): REP-H02..H05 PASS
- [ ] Mục 11 (Tồn kho): REP-H06 + INV-H02 PASS
- [ ] Mục 12 (Biểu mẫu): REP-H12..H17 PASS

### 7.8 Bug log
- [ ] Tất cả BUG có Severity=CRIT có Status=Fixed
- [ ] Tất cả BUG có Severity=HIGH có Status=Fixed (hoặc document workaround)
- [ ] BUG log committed vào git

### 7.9 Evidence
- [ ] Screenshot mỗi P0 PASS lưu `docs/manual-test/screenshots/`
- [ ] Plan file này commit với tag `manual-test-v1`
- [ ] `docs/manual-test/results.md` tổng hợp kết quả

### 7.10 Documentation cho báo cáo
- [ ] Phần Kiểm thử trong báo cáo (CLO4 — 0.25đ) trích dẫn plan này
- [ ] Số liệu PASS/FAIL/BLOCKED tổng được ghi rõ
- [ ] Bug log (đã fix) liệt kê trong phần "Khó khăn & giải pháp"

**🎯 Khi tất cả checkbox tick → SẴN SÀNG NỘP BÁO CÁO & BẢO VỆ.**

---

## Section 8 — Phụ lục

### A. Time Budget Mẫu (16-18 giờ tổng)

| Ngày | Tasks | Thời gian |
|---|---|---|
| Ngày 1 | Đọc plan, Pre-test setup, commit uncommitted changes | 1.5h |
| Ngày 2 | P0: INV (24 cases) + GRN (22 cases) | 4h |
| Ngày 3 | P0: RET (22 cases) + REP (25 cases) | 4h |
| Ngày 4 | P0: STF (21 cases) + P1: AUTH/PROD/CAT (53 cases) | 4h |
| Ngày 5 | P1: CART/CHK/PAY/ORD (69 cases) | 3h |
| Ngày 6 | P2 modules including **CUST 21 cases** (88 cases tổng) | 2h |
| Ngày 6.5 | P3 modules (78 cases) — smoke test | 1.5h |
| Ngày 7 | Golden paths (8 paths) + Bug fixing | 3h |
| Ngày 8 | Sign-off + Documentation | 1h |

### B. FAQ — Câu hỏi thường gặp

**Q: Test case fail nhưng không phải bug — vd: feature design như vậy?**
A: Update Expected trong plan này, sau đó re-run case → PASS. Note rationale ở cột Actual.

**Q: Phát hiện feature ngoài plan này?**
A: Thêm module sub-section mới ở Section 4 (vd: 4.27 NEW), assign module code mới.

**Q: Có cần test mobile responsive không?**
A: P3 — không bắt buộc trừ khi GVHD yêu cầu. Có thể smoke test bằng Chrome DevTools responsive mode (Ctrl+Shift+M) cho 5 trang chính: Home, Category, ProductDetail, Cart, Checkout.

**Q: Test mất quá nhiều thời gian, làm sao tăng tốc?**
A: 
1. Bỏ qua P3 modules (cắt 63 cases ~2h)
2. Bỏ qua Edge cases (cắt ~30% cases)
3. Tập trung vào P0 + P1 happy + critical errors only
→ Giảm xuống ~6-8 giờ

**Q: Database bị lỗi giữa chừng test?**
A: Backup trước test bằng:
```bash
cd backend
pg_dump $DATABASE_URL > docs/manual-test/db-backup-before.sql
```
Khi cần restore: `psql $DATABASE_URL < docs/manual-test/db-backup-before.sql`

**Q: Có thể delegate cho người khác chạy test không?**
A: Có. Mỗi module trong Section 4 self-contained, có pre-condition rõ ràng. Chia: 1 người làm P0 (INV+GRN+RET), 1 người P0 (REP+STF), 1 người P1+P2.

### C. Liên kết tới các docs có sẵn

| File | Mục đích |
|---|---|
| `docs/testing-plan.md` | 40 happy path tests P0-P3 (đã PASS 39/40), reference khi cần baseline |
| `docs/module-status-plan.md` | Module status đối chiếu CLO3 (cập nhật 16/04, có thể đã thay đổi) |
| `docs/business-logic-toan-bo-he-thong.md` | Tổng quan business logic toàn hệ thống |
| `docs/inventory-management-analysis.md` | Phân tích B1-B4 inventory bugs (đã fix) |
| `docs/return-refund-business-analysis.md` | Phân tích EC1-EC7 return flow (một số đã fix) |
| `docs/demo-workflows.md` | Flow demo dự kiến |
| `docs/demo-cheatsheet-qa.md` | Q&A khi GVHD/GVPB hỏi |
| `requirement/A08_VuVanVinh.pdf` | Source of truth cho rubric chấm điểm |

### D. Commit strategy cho uncommitted changes (PF-05)

> ⚠️ **CẬP NHẬT 2026-05-03**: Phiên bản plan ban đầu liệt kê các file inventory/GRN/return/userController là "uncommitted". Sau khi verify thực tế bằng `git status`, các file đó đã được commit từ trước (xem `git log` — commit `c8d4c72 fix(report)` đã có, các fix B1–B4 cũng đã merge). Phần này được cập nhật lại với danh sách CHÍNH XÁC.

**Git status thực tế** (verify bằng `git status --short` tại `/Users/mista/src/linea-accessorize-jewelry`):

**Modified (9 files):**
```
M backend/src/services/orderService.ts
M backend/src/services/userService.ts
M src/App.tsx
M src/components/header/Navigation.tsx
M src/locales/vi/admin.json
M src/pages/admin/AdminCustomers.tsx
M src/pages/admin/AdminLayout.tsx
M src/pages/admin/AdminOrders.tsx
M src/services/adminService.ts
```

**Untracked (5 items + 1 mới):**
```
?? bruno/
?? docs/Bruno-API-Testing-Guide.md
?? docs/Database-Update-v1.1-For-Bao-cao-DACN.md
?? docs/class-diagram-drawio-prompt.md
?? docs/manual-test/                         # vừa tạo bởi plan này
?? src/pages/admin/AdminCustomerDetail.tsx   # file mới — feature CUST
```

**Đề xuất commit theo nhóm logic (3 groups):**

```bash
# Group 1: Customer Management feature (module CUST mới — CLO3 mục 2)
git add src/pages/admin/AdminCustomers.tsx \
        src/pages/admin/AdminCustomerDetail.tsx \
        src/pages/admin/AdminLayout.tsx \
        src/components/header/Navigation.tsx \
        src/App.tsx \
        src/locales/vi/admin.json \
        src/services/adminService.ts \
        backend/src/services/userService.ts
git commit -m "feat(admin): add customer detail page with order history and analytics"

# Group 2: Order service refinements
git add backend/src/services/orderService.ts \
        src/pages/admin/AdminOrders.tsx
git commit -m "fix(orders): refine admin order management logic"

# Group 3: Documentation & testing infrastructure
git add bruno/ \
        docs/Bruno-API-Testing-Guide.md \
        docs/Database-Update-v1.1-For-Bao-cao-DACN.md \
        docs/class-diagram-drawio-prompt.md \
        docs/manual-test/
git commit -m "docs: add Bruno API collection, DB update doc, and manual testing playbook"
```

> ⚠️ **Cảnh báo**: Đừng `git add -A` hoặc `git add .` — có thể commit nhầm `.env` chứa secrets. Add từng file/folder cụ thể như trên.

> 💡 **Cập nhật về Context của plan**: Vấn đề thực tế hiện tại KHÔNG phải "5 module CRITICAL có uncommitted changes" như narrative đầu plan đã nói. Thực tế:
> - **Module CUST mới** (AdminCustomerDetail.tsx + AdminCustomers updates) là phần CHƯA TEST hiện tại → CLO3 mục 2 (0.5đ) phụ thuộc module này
> - 5 module P0 (INV/GRN/RET/STF/REP) đã commit code từ trước nhưng vẫn **chưa từng test có hệ thống** với error path & edge cases — đây vẫn là lý do để priority test cao, không phải vì uncommitted

### E. Khi gặp BLOCKED test case

Nếu 1 test case BLOCKED vì pre-condition fail (vd: cần đơn DELIVERED nhưng không có):
1. Tạo dữ liệu cần thiết (chạy GP-01 để có đơn DELIVERED)
2. Re-run BLOCKED case
3. Nếu không thể tạo (vd: VNPay sandbox down) → mark N/A, document trong Sign-off

### F. Rollback plan nếu test phát hiện regression nặng

Nếu sau commit + test, phát hiện regression CRIT làm hỏng nhiều module:
1. `git log --oneline -10` xác định commit gây vấn đề
2. `git revert <commit-hash>` (KHÔNG `git reset --hard` — destructive)
3. Re-run test cho module bị ảnh hưởng
4. Fix issue, commit mới, test lại

---

## Kết luận & Bước tiếp theo

Plan này có **366 test cases** chia 24 modules, ưu tiên P0 → P3, với golden paths cross-module. Sau khi user duyệt plan:

1. **Sinh viên thực thi:** chạy theo thứ tự Section 1 → 4 (theo priority) → 5 → 6 → 7
2. **Ghi kết quả** vào cột Actual + Status của bảng test cases
3. **Commit incremental** theo từng phase hoàn thành
4. **Sign-off** khi tất cả checkbox 7.x PASS

**Sau plan này, có thể mở rộng (optional):**
- Thêm performance testing (Lighthouse score)
- Thêm accessibility testing (axe-core)
- Thêm security testing (OWASP top 10 checklist)
- Migrate các test critical sang automated (Playwright spec files) cho regression liên tục

> ✅ **Plan này tự đầy đủ**: sinh viên có thể follow độc lập, không cần thêm hướng dẫn nào khác. Mỗi test case có ID + steps + expected rõ ràng → hoàn toàn reproducible.

---

**Files to be modified during execution:**
- `docs/manual-test/results.md` (mới — tổng hợp PASS/FAIL)
- `docs/manual-test/bug-log.md` (mới — full bug list)
- `docs/manual-test/screenshots/*.png` (mới — evidence)
- Plan file này: update Actual + Status sau mỗi test case run
