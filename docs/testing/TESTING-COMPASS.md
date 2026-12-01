# TESTING COMPASS — Kim chỉ nam học Testing trên dự án Linea Jewelry

> **Dành cho:** Thong, người mới học testing, mục tiêu xin **Intern Tester/QC** sau 30 ngày.
> **Dành cho Claude Code:** Đây là tài liệu gốc. Mọi task testing trong repo này phải bám theo file này.
> **Nguồn kiến thức:** ISTQB CTFL v4.0.1 (lý thuyết, thuật ngữ) + *Full Stack Testing* (Gayathri Mohan, O'Reilly 2022) (kỹ năng thực hành).
> Bản `.md` của 2 tài liệu nằm ở `docs/references/` (**không commit lên GitHub**, xem mục 9).

---

## 0. Cách dùng file này

| Bạn là | Dùng file này để |
|---|---|
| **Thong** | Biết hôm nay học gì, vì sao học, làm trên module nào, nộp sản phẩm gì |
| **Claude Code** | Hiểu bối cảnh người học, không làm thay phần cần tự làm, gắn mọi việc với chương ISTQB |
| **Nhà tuyển dụng** (qua portfolio) | Thấy quy trình test có hệ thống, không làm "cảm tính" |

Mỗi task trong roadmap (mục 6) có đủ 4 lớp:

```
VÌ SAO      → chương ISTQB          (lý thuyết + thuật ngữ để trả lời phỏng vấn)
LÀM THẾ NÀO → chương Full Stack Testing (kỹ năng + công cụ)
LÀM Ở ĐÂU   → module của Linea       (code thật, bug thật)
CHỨNG MINH  → sản phẩm đầu ra        (file trong repo / Jira / GitHub)
```

---

## 1. Hiện trạng: dự án đã có gì, còn thiếu gì

### Đã có (tận dụng, không làm lại từ đầu)
- **Hệ thống:** React 18 + Vite (FE, cổng 8080) · Express + Prisma + PostgreSQL (BE) · 3 vai trò `CUSTOMER / STAFF / ADMIN`
- **Quy mô:** 25 nhóm route, khoảng 159 endpoint, hơn 40 bảng database
- **Tài liệu API:** `docs/api-specification/` (đặc tả, mã lỗi, ánh xạ endpoint → Use Case)
- **Bruno collection:** `bruno/00-Health` → `23-Audit-Logs-Admin` (gọi API thủ công)
- **Test manual:** 106 test case × 18 feature (`docs/chapter-6-system-testing.md`), chạy bằng tay, ghi Excel
- **Vitest:** đã cài nhưng mới có `src/test/example.test.ts`

### Còn thiếu: đây chính là phần bạn sẽ làm và đưa vào CV
| Thiếu | Vì sao nhà tuyển dụng quan tâm |
|---|---|
| Test case thiết kế **có kỹ thuật** (BVA, Decision Table, State Transition) | Chứng minh bạn hiểu ISTQB Ch4, không chỉ viết theo cảm tính |
| Quản lý bug trên **Jira** | Công cụ gần như bắt buộc trong JD |
| **API test tự động** có assertion và chạy bằng dòng lệnh | Kỹ năng hay được hỏi nhất ở vị trí intern/fresher |
| **SQL kiểm tra dữ liệu** | Hầu hết JD QC ở Việt Nam đều yêu cầu SQL cơ bản |
| **UI E2E automation** (Playwright) | Điểm cộng lớn, giúp bạn nổi bật hơn ứng viên chỉ biết manual |
| **CI** (GitHub Actions) | Cho thấy bạn hiểu "continuous testing" |
| **Performance / Security cơ bản** | Biết và demo được là đủ ở mức intern |
| **Test Summary Report** | Cho thấy bạn biết đóng vòng STLC |

---

## 2. Bản đồ module Linea × mức rủi ro

Ưu tiên test theo rủi ro (ISTQB Ch5.2). Rủi ro = khả năng xảy ra lỗi × mức thiệt hại.

| # | Module | Code chính | Rủi ro | Vì sao |
|---|---|---|---|---|
| M1 | Auth (đăng ký, đăng nhập, xác thực email, quên mật khẩu, refresh token) | `authRoute`, `authService`, `rateLimiter`, `jobs/cleanupExpiredTokens` | **Cao** | Bảo mật; rate limit 10 lần/15 phút (signin), 3 lần/15 phút (email) |
| M2 | Phân quyền (RBAC) | `middlewares/auth.ts`, `authorize.ts` | **Cao** | STAFF làm được việc của ADMIN? Customer xem được đơn của người khác? |
| M3 | Sản phẩm & biến thể (chất liệu, size, tồn kho) + duyệt sản phẩm | `productService`, `variantService` | Trung bình | Workflow `DRAFT → PENDING_APPROVAL → ACTIVE` |
| M4 | Danh mục, tìm kiếm, lọc | `categoryRoute`, `SearchResults.tsx` | Thấp–TB | Ảnh hưởng trải nghiệm, ít ảnh hưởng tiền |
| M5 | Giỏ hàng | `cartService`, `cartStore.ts` | Trung bình | Số lượng so với tồn kho |
| M6 | **Đặt hàng (Checkout, cả khách vãng lai)** | `orderService.ts` (`$transaction`, trừ kho, CHECK `stock_non_negative`) | **Rất cao** | Tiền + tồn kho + race condition |
| M7 | **Thanh toán VNPay / COD** | `paymentService`, `vnpayLogService`, `docs/VNPay-*.md` | **Rất cao** | Callback kép (Return URL + IPN), sai trạng thái thì mất tiền |
| M8 | **Voucher** | `voucherService` | **Cao** | Nhiều điều kiện kết hợp: loại, giá trị tối thiểu, giảm tối đa, giới hạn lượt, giới hạn/người, ngày hiệu lực, phạm vi danh mục/sản phẩm |
| M9 | Quản lý đơn (Admin/Staff) | `AdminOrders.tsx`, `OrderStatusHistory` | **Cao** | Máy trạng thái 8 trạng thái |
| M10 | **Trả hàng & hoàn tiền** | `returnService`, `ReturnStatusHistory` | **Cao** | Hoàn tiền + nhập lại kho (`RETURN_ADD`) |
| M11 | Kho, nhà cung cấp, phiếu nhập (GRN) | `inventoryService`, `grnService`, `supplierService` | Trung bình | Tính đúng tồn kho |
| M12 | Báo cáo / thống kê | `reportService` | Trung bình | Số liệu sai thì quyết định kinh doanh sai (xem `docs/report-revenue-delivered-date-bug.md`) |
| M13 | Review, Wishlist, Thông báo, Banner, Blog, Email template, Audit log, Settings | các route tương ứng | Thấp | Test mức cơ bản (smoke test) |

### Các máy trạng thái (dùng cho kỹ thuật State Transition, ISTQB 4.2.4)
```
Order:   PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED → RETURN_REQUESTED → RETURNED
                └──────────────→ CANCELLED (từ những trạng thái nào thì hợp lệ?)
Payment: PENDING → PAID → REFUND_PENDING → REFUNDED  |  PENDING → FAILED
Product: DRAFT → PENDING_APPROVAL → ACTIVE ⇄ INACTIVE → DELETED (xoá mềm)
Return:  PENDING → APPROVED → REFUND_PROCESSING → COMPLETED  |  PENDING → REJECTED
GRN:     DRAFT → CONFIRMED  |  DRAFT → REJECTED
```

---

## 3. Bảng ánh xạ kiến thức: trái tim của file này

| ISTQB CTFL v4.0 | Full Stack Testing | Áp vào Linea | Sản phẩm đầu ra |
|---|---|---|---|
| **Ch1 Fundamentals**: 7 nguyên tắc, các hoạt động test, testware, vai trò tester | Ch1: Shift-left, 10 kỹ năng | Viết lại phạm vi/mục tiêu test cho Linea | `docs/testing/01-test-plan.md` §1 |
| **Ch2 SDLC**: test level, test type, regression, confirmation testing | Ch3: Micro/Macro tests, Test Pyramid | Chia test thành tầng: unit (Vitest), API (Bruno), UI (Playwright) | Sơ đồ Test Pyramid trong Test Plan |
| **Ch3 Static testing**: review, các loại review | (thực hành) | Review `docs/api-specification/` + `business-logic-toan-bo-he-thong.md`, tìm chỗ mơ hồ hoặc mâu thuẫn | `docs/testing/02-static-review-log.md` |
| **Ch4.2 Black-box**: EP, BVA, Decision Table, State Transition | (bài giảng 04–06, 08 trong Project) | M1 (BVA mật khẩu, rate limit) · M8 (Decision Table voucher) · M6/M9/M10 (State Transition) | Test case có cột "Kỹ thuật" |
| **Ch4.3 White-box**: statement/branch coverage | Ch3: Unit tests | Unit test hàm tính tiền và áp voucher (Vitest) | Báo cáo coverage |
| **Ch4.4 Experience-based**: error guessing, exploratory, checklist | **Ch2: Manual Exploratory Testing** (UI + API) | Exploratory session theo charter cho M6, M7 | `docs/testing/exploratory/*.md` |
| **Ch4.5 Collaboration**: user story, acceptance criteria, ATDD | Ch1: Shift-left | Viết acceptance criteria dạng Given/When/Then cho Checkout | Mục AC trong Test Plan |
| **Ch5.1 Test planning**: test plan, entry/exit criteria, estimation | Ch12: Measuring quality | Nâng cấp Chương 6 đồ án thành Test Plan chuẩn | `01-test-plan.md` |
| **Ch5.2 Risk management** | Ch12 | Bảng rủi ro ở mục 2 | Risk register |
| **Ch5.3 Monitoring, metrics, reporting** | Ch12: Quality metrics | Pass rate, defect density, phân bố mức độ nghiêm trọng | `docs/testing/09-test-summary-report.md` |
| **Ch5.4 Configuration management** | Ch4: Git | Quản lý version test code, data, môi trường | Cấu trúc `tests/` + `.env.test` |
| **Ch5.5 Defect management** | (thực hành) | Bug thật của Linea | Jira project + bug report chuẩn |
| **Ch6 Test tools**: lợi ích và rủi ro của automation | **Ch3: Automated Functional** (UI + Service) | Playwright + Page Object Model; Bruno CLI | `tests/e2e/`, `bruno/` có assertion |
| (Ch2: test type) | **Ch5: Data Testing** (SQL) | So khớp Order ↔ OrderItem ↔ InventoryTransaction ↔ stock | `tests/sql/*.sql` |
| (Ch5.4, Ch6) | **Ch4: Continuous Testing** | GitHub Actions chạy API và E2E mỗi lần push (sách dùng Jenkins, nguyên lý giống nhau) | `.github/workflows/test.yml` |
| (Ch2: non-functional) | **Ch8: Performance** (backend + frontend) | k6 load test cho danh sách sản phẩm + race condition đặt hàng; Lighthouse cho trang chủ | `tests/perf/` + báo cáo |
| (Ch2: non-functional) | **Ch7: Security** (STRIDE, OWASP ZAP) | IDOR đơn hàng, phân quyền STAFF/ADMIN, rate limit, quét ZAP | `docs/testing/07-security-checklist.md` |
| (Ch2) | Ch9: Accessibility · Ch6: Visual | Chạy Lighthouse/axe trên 3 trang chính | Mục phụ trong report |

**Đọc kỹ:** ISTQB Ch1–Ch6 (78 trang) · Full Stack Testing Ch1–5, 7, 8, 12
**Đọc lướt:** Full Stack Testing Ch6, 9, 10
**Bỏ qua lúc này:** Full Stack Testing Ch11 (Mobile), Ch13 (công nghệ mới)

---

## 4. Bộ công cụ (chọn theo stack của Linea và JD thị trường)

| Mục đích | Công cụ | Lý do chọn |
|---|---|---|
| Quản lý test và bug | **Jira** (bản miễn phí) | Gần như JD nào cũng ghi |
| Test case | Google Sheets / Excel (đã quen từ đồ án) | Định dạng phổ biến ở công ty Việt Nam |
| API thủ công và tự động | **Bruno** (đã có) + `@usebruno/cli` | Đã có 23 collection; **biết thêm Postman** vì JD hay ghi, khái niệm giống nhau 90% |
| SQL | **DBeaver** + PostgreSQL | Đã có `docs/connect-neon-postgresql-to-dbeaver.md` |
| UI E2E | **Playwright** (TypeScript) | Cùng ngôn ngữ với dự án, đang được nhiều công ty chuyển sang |
| Unit | Vitest (đã cài) | Có sẵn |
| Performance | **k6** (JS) + Lighthouse | Script đơn giản, viết bằng JS |
| Security | OWASP ZAP + DevTools | Theo Full Stack Testing Ch7 |
| CI | **GitHub Actions** | Miễn phí, hiện ngay trên portfolio GitHub |

---

## 5. Quy tắc môi trường test (Test Environment Hygiene, Full Stack Testing Ch2)

1. **Không bao giờ chạy automation, performance hay security test trên database thật (Neon production).** Tạo database riêng `linea_test` (Postgres local hoặc Docker) và file `.env.test`.
2. Dữ liệu test được **seed lại được** (`prisma migrate reset` + seed) để test chạy lặp lại cho ra cùng kết quả.
3. Tài khoản test riêng: `admin / staff / customer01..03`. Không dùng tài khoản email thật.
4. VNPay chỉ dùng **sandbox**. Callback IPN cần ngrok (xem `docs/VNPay-test-plan.md`).
5. Tắt rate limit (`RATE_LIMIT_ENABLED=false`) khi chạy automation, **nhưng** phải có test case riêng bật rate limit lên để kiểm tra chính nó.

---

## 6. Roadmap 30 ngày

Ký hiệu: 🧠 = học lý thuyết · ✋ = **Thong tự làm** (Claude chỉ review) · 🤖 = làm cùng Claude (Claude giải thích từng dòng)
Tick `[x]` khi đạt Definition of Done (mục 7).

### Giai đoạn 1 — Nền tảng và Manual Testing (Ngày 1–9)
*Mục tiêu: nói chuẩn thuật ngữ ISTQB, viết test case và bug report đạt chuẩn.*

- [ ] **D1** 🧠 ISTQB Ch1 + FST Ch1 · ✋ Viết 1 trang: 7 nguyên tắc testing, mỗi nguyên tắc kèm 1 ví dụ trên Linea → `learning-log.md`
- [ ] **D2** 🧠 ISTQB Ch2 · ✋ Vẽ Test Pyramid của Linea, xác định test level và test type cho từng module → Test Plan §2
- [ ] **D3** 🧠 ISTQB Ch3 · ✋ Static review `docs/api-specification/10-orders.md` và `13-vouchers.md`, ghi ít nhất 10 điểm mơ hồ hoặc mâu thuẫn → `02-static-review-log.md`
- [ ] **D4** 🧠 ISTQB Ch5.1–5.2 · 🤖 Nâng cấp Chương 6 đồ án thành **Test Plan** chuẩn (phạm vi, rủi ro, entry/exit, môi trường, lịch) → `01-test-plan.md`
- [ ] **D5** 🧠 ISTQB 4.2.1–4.2.2 (EP, BVA) · ✋ M1 Auth: test case đăng ký/đăng nhập (độ dài mật khẩu, định dạng email, rate limit 10 lần) → `test-cases/M1-auth.xlsx`
- [ ] **D6** 🧠 ISTQB 4.2.3 (Decision Table) · ✋ M8 Voucher: bảng quyết định cho các điều kiện kết hợp → test case
- [ ] **D7** 🧠 ISTQB 4.2.4 (State Transition) · ✋ M9 Order + M10 Return: sơ đồ trạng thái, test cả chuyển trạng thái **hợp lệ và không hợp lệ** (ví dụ: DELIVERED → PENDING phải bị chặn)
- [ ] **D8** 🧠 ISTQB 5.5 + FST Ch2 · Setup **Jira** · ✋ Chạy test case M1, M6, M8; log bug lên Jira theo chuẩn (tiêu đề, các bước tái hiện, kết quả mong đợi/thực tế, severity/priority, bằng chứng)
- [ ] **D9** 🧠 ISTQB 4.4 + FST Ch2 · ✋ **Exploratory testing** 2 session × 60 phút theo charter (M6 Checkout cho khách vãng lai, M7 VNPay huỷ giữa chừng) → `exploratory/*.md`

**Câu hỏi phỏng vấn cần trả lời được:** Severity khác Priority thế nào? Verification khác Validation thế nào? Retest khác Regression thế nào? Bug life cycle gồm những bước nào? Phân biệt BVA 2 giá trị và 3 giá trị?

### Giai đoạn 2 — API Testing và Data Testing (Ngày 10–16)
*Mục tiêu: test được backend mà không cần giao diện, kiểm chứng dữ liệu dưới database.*

- [ ] **D10** 🧠 HTTP (method, status code, header, cookie, JWT) + FST Ch2 (API exploratory) · ✋ Đọc `docs/api-specification/ERROR-CODES.md`, gọi tay 10 endpoint bằng Bruno
- [ ] **D11** 🤖 Thêm **assertion** (status, body, schema) cho Bruno collection `01-Auth`, `07-Cart`, `09-Orders`
- [ ] **D12** ✋ Test **negative** cho API: thiếu field, sai kiểu dữ liệu, token hết hạn, sai vai trò (customer gọi API admin) → ít nhất 30 request
- [ ] **D13** 🧠 FST Ch7 (STRIDE, phần cơ bản) · ✋ Test **IDOR**: customer A xem/huỷ đơn của customer B · STAFF gọi API chỉ ADMIN được dùng
- [ ] **D14** 🤖 Chạy Bruno bằng CLI (`bru run`), xuất báo cáo · (biết thêm) import 1 collection sang Postman
- [ ] **D15** 🧠 SQL: SELECT, JOIN, GROUP BY, subquery + FST Ch5 · ✋ Viết SQL kiểm tra: tổng `OrderItem` khớp `Order.total` · stock sau đặt hàng khớp `InventoryTransaction` · voucher `usedCount` khớp số dòng `VoucherUsage`
- [ ] **D16** ✋ Đặt 1 đơn end-to-end, đối chiếu dữ liệu qua **3 lớp**: UI → API response → database. Ghi lại thành 1 case study → `exploratory/case-study-order.md`

**Câu hỏi phỏng vấn:** 401 khác 403 thế nào? PUT khác PATCH thế nào? Bạn test một API như thế nào? Bạn đã dùng SQL để tìm bug nào chưa?

### Giai đoạn 3 — Automation (Ngày 17–24)
*Mục tiêu: có 1 framework E2E sạch, chạy được, đọc hiểu từng dòng.*

- [ ] **D17** 🧠 ISTQB Ch6 + FST Ch3 (nên và không nên tự động hoá gì, các antipattern) · 🤖 Cài Playwright, chạy test đầu tiên
- [ ] **D18** 🤖 Thiết kế **Page Object Model**: `LoginPage`, `ProductPage`, `CartPage`, `CheckoutPage`
- [ ] **D19** 🤖 E2E: đăng nhập thành công/thất bại + tìm kiếm sản phẩm
- [ ] **D20** 🤖 E2E luồng chính: chọn biến thể → thêm vào giỏ → áp voucher → checkout COD → kiểm tra trang xác nhận
- [ ] **D21** 🤖 Test data qua API (tạo dữ liệu bằng API, không click UI) + fixtures + chạy song song
- [ ] **D22** ✋ Tự viết E2E cho Admin xử lý đơn: CONFIRMED → SHIPPING → DELIVERED (Claude chỉ review)
- [ ] **D23** 🤖 Unit test (Vitest) cho logic tính tiền/voucher · đo coverage (ISTQB 4.3)
- [ ] **D24** 🧠 FST Ch4 · 🤖 **GitHub Actions**: chạy Bruno CLI + Playwright mỗi lần push, lưu HTML report làm artifact

**Câu hỏi phỏng vấn:** Page Object Model là gì, vì sao dùng? Làm sao xử lý flaky test? Nên tự động hoá test case nào trước? Test Pyramid là gì?

### Giai đoạn 4 — Non-functional và Báo cáo (Ngày 25–30)
- [ ] **D25** 🧠 FST Ch8 (KPI, các loại performance test) · 🤖 k6: load test `GET /products` (mục tiêu ví dụ: p95 < 500ms với 50 VUs)
- [ ] **D26** 🤖 k6: **race condition**: 20 người cùng đặt mua sản phẩm chỉ còn 1 → kiểm tra CHECK `stock_non_negative` và không ai bị trừ tiền sai
- [ ] **D27** 🤖 Lighthouse (performance + accessibility) cho trang chủ, chi tiết sản phẩm, checkout · OWASP ZAP baseline scan trên môi trường test
- [ ] **D28** ✋ Regression toàn bộ + retest các bug đã fix → cập nhật Jira
- [ ] **D29** 🧠 ISTQB 5.3 · ✋ **Test Summary Report** (metric, phân tích defect, rủi ro còn lại, khuyến nghị Go/No-Go) → `09-test-summary-report.md`
- [ ] **D30** ✋ Đóng gói **portfolio**: README phần Testing, ảnh chụp Jira, badge CI, sửa CV, ôn 30 câu phỏng vấn

---

## 7. Definition of Done: tiêu chí đạt cho từng sản phẩm

| Sản phẩm | Đạt khi |
|---|---|
| Test case | Có: ID, module, tiêu đề, điều kiện tiên quyết, các bước, dữ liệu test, kết quả mong đợi, **kỹ thuật thiết kế**, mức ưu tiên, ID yêu cầu (truy vết được) |
| Bug report | Người khác đọc là tái hiện được ngay · 1 bug = 1 vấn đề · có severity **và** priority · có ảnh, video hoặc log |
| Bruno/API test | Có assertion cho status **và** body · có test negative · chạy được bằng CLI |
| SQL | Có comment giải thích "câu này kiểm tra quy tắc nghiệp vụ nào" |
| Playwright | Dùng POM · không dùng `waitForTimeout` cứng · chạy 3 lần liên tiếp đều xanh · có HTML report |
| CI | Pipeline xanh, có badge trên README |
| Performance | Có KPI mục tiêu **trước khi** chạy · báo cáo so sánh kết quả với mục tiêu |
| Test Summary Report | Có số liệu, phân tích, rủi ro còn lại, khuyến nghị |
| Learning log | Mỗi ngày 3 dòng: học gì · áp vào Linea thế nào · khó ở đâu |

---

## 8. Cấu trúc thư mục đích

```
docs/testing/
├── TESTING-COMPASS.md          ← file này
├── learning-log.md
├── 01-test-plan.md
├── 02-static-review-log.md
├── test-cases/                 (M1-auth.xlsx, M6-checkout.xlsx, M8-voucher.xlsx, ...)
├── exploratory/                (charter + ghi chép từng session)
├── 07-security-checklist.md
└── 09-test-summary-report.md
tests/
├── e2e/                        (Playwright: pages/, specs/, fixtures/)
├── sql/                        (*.sql kiểm tra dữ liệu)
└── perf/                       (k6 scripts + kết quả)
bruno/                          (đã có, bổ sung assertion)
.github/workflows/test.yml
docs/references/                ← bản .md của ISTQB + Full Stack Testing (GITIGNORE)
```

---

## 9. Quy tắc làm việc với Claude Code

1. **Mỗi session chỉ làm 1 mục Dx.** Mở đầu bằng: *"Làm D7 trong docs/testing/TESTING-COMPASS.md"*.
2. Với task ✋: Claude **không viết hộ**. Claude giải thích khái niệm, đưa 1 ví dụ mẫu, chờ Thong làm xong rồi review theo Definition of Done.
3. Với task 🤖: Claude giải thích **vì sao** trước khi viết code, comment từng khối code, cuối session tóm tắt 3 điều cần nhớ.
4. Luôn ghi rõ task đang làm ứng với **chương ISTQB nào**, thuật ngữ viết dạng **English (tiếng Việt)**.
5. Khi cần tra cứu sách, chỉ đọc **đúng chương** liên quan trong `docs/references/`, không đọc cả file.
6. Bug tìm được trong lúc test: **không tự sửa code**. Ghi bug theo mẫu, rồi áp dụng *Troubleshooting & Debugging Workflow* trong `CLAUDE.md`.
7. Hết session: tick `[x]` trong roadmap + nhắc Thong viết learning log.
8. `docs/references/` **không được commit**: sách Full Stack Testing có bản quyền, còn ISTQB chỉ cho phép dùng kèm ghi nguồn.
