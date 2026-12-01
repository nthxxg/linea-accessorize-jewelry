# Quy trình từ Test Case đến Báo cáo Kiểm thử

> **Mục đích:** Tài liệu này hướng dẫn quy trình **từ lúc đọc một test case manual cho đến lúc viết báo cáo kiểm thử** trong file `.docx`. Sinh viên có thể **tái sử dụng quy trình này cho mọi đồ án Software Testing trong tương lai** (Phần A — generic) và **áp dụng ngay cho đồ án Linea Jewelry** (Phần B — ví dụ thực tế).

---

## Tổng quan luồng công việc

```
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│  Đọc test case      │    │  Chạy test thực tế  │    │  Ghi nhận kết quả   │
│  (Excel/YAML/md)    │───►│  (UI + API + DB)    │───►│  vào file Excel     │
└─────────────────────┘    └─────────────────────┘    └──────────┬──────────┘
                                                                  │
                            ┌─────────────────────────────────────┘
                            ▼
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│  Nếu Fail: ghi      │    │  Tổng hợp Pass/Fail │    │  Viết nội dung vào  │
│  defect log         │───►│  theo module        │───►│  báo cáo Word       │
└─────────────────────┘    └─────────────────────┘    └─────────────────────┘
```

Sản phẩm cuối: **5 mục** trong chương kiểm thử của báo cáo Word (6.1 Chiến lược → 6.2 RTM → 6.3 Tổng quan TC → 6.4 Pass/Fail → 6.5 Defect log).

---

# PHẦN A — QUY TRÌNH TỔNG QUÁT (TÁI DÙNG ĐƯỢC)

## A.1 Cấu trúc test case chuẩn (ISTQB / IEEE 829 rút gọn)

Một test case manual hoàn chỉnh phải có **8 trường bắt buộc**. Đây là chuẩn được tổ chức ISTQB khuyến nghị, áp dụng được cho mọi loại dự án.

| # | Trường | Bắt buộc? | Format gợi ý | Ví dụ |
|---|---|---|---|---|
| 1 | **ID** | Có | `TC-<Module>-<Số thứ tự>` | `TC-LOGIN-001` |
| 2 | **Description** | Có | 1 câu mô tả hành động + kỳ vọng | "Đăng nhập thành công với tài khoản hợp lệ" |
| 3 | **Preconditions** | Có | Liệt kê trạng thái dữ liệu, môi trường, user cần có trước test | "Tài khoản X đã được kích hoạt" |
| 4 | **Inputs** | Có | Danh sách các trường người dùng nhập | "Email, Mật khẩu" |
| 5 | **Steps** | Có | Numbered list, mỗi bước 1 hành động cụ thể | 1. Mở…; 2. Nhập…; 3. Nhấn… |
| 6 | **Data** | Có | `key=value; key2=value2` để dễ đọc | `email=test@a.vn; password=Pass@123` |
| 7 | **Expected** | Có | Bullet list — UI, DB, side effects | - Toast hiển thị…; - DB cập nhật…; - Email được gửi… |
| 8 | **Priority** | Có | High / Medium / Low (theo risk-based) | High |

**Quy ước viết Steps:**
- Mỗi bước chỉ chứa **một thao tác** — không gộp "Nhập email và nhấn nút".
- Dùng **động từ chỉ hành động UI**: "Nhấn", "Nhập", "Chọn", "Cuộn xuống", "Đợi…".
- Tránh từ mơ hồ: "Kiểm tra…" (kiểm tra cái gì? Đo bằng cách nào?).

**Quy ước viết Expected:**
- Mỗi bullet là **một quan sát đo được** — UI thay đổi, DB record được tạo, file được sinh, log entry mới…
- Không viết "hệ thống chạy ổn định" (không đo được).

## A.2 Quy trình 6 bước thực thi test case manual

### Bước 1 — Đọc Test Plan và hiểu phạm vi

Trước khi chạy test, đọc qua tài liệu test plan (mục 6.1 của báo cáo) để hiểu:
- **Phạm vi:** Module nào trong, module nào ngoài scope?
- **Môi trường:** Local? Staging? Cần config gì đặc biệt (ngrok, sandbox)?
- **Công cụ:** Trình duyệt nào? Có cần Bruno/Postman không? Có cần truy cập DB không?
- **Entry/Exit criteria:** Khi nào được bắt đầu? Khi nào coi là xong?

### Bước 2 — Chuẩn bị môi trường test

| Việc | Kiểm tra |
|---|---|
| Backend chạy ổn định | Mở `http://localhost:<port>/api/health` → trả về 200 |
| Frontend chạy ổn định | Mở trang chủ → không có lỗi console đỏ |
| CSDL đã seed dữ liệu mẫu | Đăng nhập thử bằng tài khoản seed |
| Công cụ phụ trợ | Bruno collection import xong, Prisma Studio mở được |
| Browser sạch | Mở Incognito riêng cho test khách vãng lai |

### Bước 3 — Đọc test case và setup precondition

Trước khi chạy steps:
- Đọc kỹ **Preconditions** và **Data**.
- Nếu cần dữ liệu đặc biệt (vd voucher hết hạn, tài khoản chưa verify), tạo bằng SQL hoặc seed script.
- Đăng nhập đúng role (Customer / Staff / Admin) mà test case yêu cầu.

### Bước 4 — Thực thi Steps và capture evidence

- Làm theo **đúng thứ tự** các bước trong Steps.
- **Mở DevTools** (F12) để quan sát:
  - **Network tab** — xem request/response API
  - **Console tab** — xem có lỗi JS không
  - **Application > Local Storage** — kiểm tra token, state
- **Chụp màn hình** ở các thời điểm quan trọng (trước khi nhấn, sau khi nhấn, kết quả cuối). Lưu vào folder `docs/manual-test/screenshots/<test-case-id>/`.

### Bước 5 — So sánh Actual vs Expected → kết luận

Đối chiếu **từng bullet trong Expected** với thực tế:

| Tình huống | Kết luận | Hành động |
|---|---|---|
| Tất cả expected đều đúng | **Pass** | Điền `Pass` vào cột Remark |
| Có ít nhất 1 expected sai | **Fail** | Điền `Fail — <lý do ngắn>` + sang Bước 6 |
| Không thể tiếp tục vì lỗi môi trường (vd VNPay sandbox down) | **Blocked** | Điền `Blocked — <lý do>` + báo cáo sau khi gỡ |

### Bước 6 — Nếu Fail: ghi defect ngay vào defect log

Không để cuối ngày mới ghi — sẽ quên chi tiết. Ngay khi phát hiện Fail, mở file defect log và điền:
- Bug ID mới (`D-<số tăng dần>`)
- Module bị ảnh hưởng
- Steps to reproduce (copy từ test case)
- Expected vs Actual
- Severity (S1-S4) + Priority (P1-P4) — đánh giá theo bảng A.5
- Status: `New`
- Screenshot evidence link

## A.3 Mapping Test Case → Mục báo cáo

Mỗi loại dữ liệu test sẽ được dùng cho một mục cụ thể trong báo cáo:

```
┌─────────────────────────────────┐
│  TEST CASE TRONG EXCEL          │
└────────────┬────────────────────┘
             │
             ├──► Trường ID + Description + Priority ────► Mục 6.3 Tổng quan TC theo module
             │
             ├──► Trường Preconditions + Steps + Expected ─► Mục 6.3.2 Định dạng TC mẫu
             │
             ├──► Cột Remark = "Pass" ────────────────────► Mục 6.4 Báo cáo Pass/Fail
             │
             ├──► Cột Remark = "Fail" ────────────────────► Mục 6.5 Defect log
             │
             └──► Mapping Feature → Use Case → Requirement ► Mục 6.2 RTM
```

**Nguyên tắc:** Mỗi mục báo cáo chỉ trình bày **một góc nhìn** của cùng tập 106 test case.

## A.4 Template Excel chuẩn (3 sheets)

### Sheet 1 — `Features` (1 dòng / feature)

| Cột | Mô tả |
|---|---|
| Feature ID | Mã định danh (F01, F02…) |
| Feature Name | Tên đầy đủ |
| Description | Mô tả 1-2 câu |
| Đề cương ref | Hạng mục đề cương tương ứng |

### Sheet 2 — `Test cases` (1 dòng / test case)

| Cột | Mô tả | Khi viết TC | Khi chạy test |
|---|---|---|---|
| Feature ID | Liên kết về Sheet Features | ✓ | |
| TC ID | Mã test case duy nhất | ✓ | |
| Description | Mô tả ngắn | ✓ | |
| Preconditions | Điều kiện trước | ✓ | |
| Inputs | Trường input | ✓ | |
| Steps | Các bước thực hiện | ✓ | |
| Data | Dữ liệu cụ thể | ✓ | |
| Expected | Kết quả mong đợi | ✓ | |
| Priority | High / Medium / Low | ✓ | |
| **Tester** | Tên người chạy | | ✓ |
| **Tested Date** | Ngày chạy | | ✓ |
| **Remark** | Pass / Fail — lý do / Blocked — lý do | | ✓ |

### Sheet 3 — `Summary` (tự động bằng COUNTIFS)

| Feature | Total | Pass | Fail | Blocked | Pass rate |
|---|---|---|---|---|---|
| F01 | `=COUNTIF('Test cases'!A:A,"F01")` | `=COUNTIFS('Test cases'!A:A,"F01",'Test cases'!L:L,"Pass")` | (tương tự) | (tương tự) | `=ROUND(C2/B2*100,1)` |

**Công thức quan trọng:**
```excel
Pass:    =COUNTIFS('Test cases'!A:A, A2, 'Test cases'!L:L, "Pass")
Fail:    =COUNTIFS('Test cases'!A:A, A2, 'Test cases'!L:L, "Fail*")  // wildcard cho "Fail — lý do"
Blocked: =COUNTIFS('Test cases'!A:A, A2, 'Test cases'!L:L, "Blocked*")
Total:   =COUNTIF('Test cases'!A:A, A2)
Rate:    =IF(B2=0, 0, ROUND(C2/B2*100, 1))
```

## A.5 Template Defect log chuẩn (14 cột)

| Cột | Bắt buộc | Ý nghĩa |
|---|---|---|
| Bug ID | Có | Mã định danh duy nhất (`D-001`, `D-002`…) |
| Module | Có | Feature/module bị lỗi |
| Title | Có | Tóm tắt 1 câu |
| Steps to reproduce | Có | Numbered list để dev tái hiện |
| Expected result | Có | Kết quả mong đợi (lấy từ test case) |
| Actual result | Có | Kết quả thực tế gặp phải |
| Severity | Có | S1 Blocker / S2 Critical / S3 Major / S4 Minor |
| Priority | Có | P1 / P2 / P3 / P4 |
| Status | Có | New → Open → In Progress → Fixed → Retest → Closed (hoặc Reopen) |
| Found by | Có | Người phát hiện |
| Found date | Có | `YYYY-MM-DD` |
| Fixed by | Tuỳ | Người fix |
| Commit hash | Tuỳ | Link tới commit fix (chứng minh đã fix thật) |
| Closed date | Tuỳ | Ngày retest pass |

**Quy ước phân loại Severity:**

| Mức | Khi nào dùng |
|---|---|
| **S1 Blocker** | Hệ thống treo, không thể tiếp tục test bất kỳ feature nào |
| **S2 Critical** | Chức năng chính sai (đặt hàng không được, sai tiền, mất data) — phải fix trước demo |
| **S3 Major** | Chức năng phụ sai, có workaround — nên fix |
| **S4 Minor/Cosmetic** | Lỗi UI nhỏ, sai text, lệch layout — fix nếu còn thời gian |

**Quy ước phân loại Priority** (độ ưu tiên kinh doanh, có thể khác Severity):

| Mức | Khi nào dùng |
|---|---|
| **P1** | Fix ngay, không cho phép pass qua sprint |
| **P2** | Fix trong sprint hiện tại |
| **P3** | Fix trước khi release / demo |
| **P4** | Có thể hoãn sang phiên bản sau |

## A.6 Checklist trước khi nộp báo cáo

Trước khi xuất bản chương kiểm thử, kiểm tra lại:

- [ ] **Test Plan (6.1):** đã liệt kê đủ phạm vi, công cụ, môi trường, entry/exit criteria
- [ ] **RTM (6.2):** mỗi yêu cầu trong đề cương đều có ít nhất 1 test case
- [ ] **Tổng quan TC (6.3):** bảng phân bổ TC khớp 100% với file Excel (tổng số TC khớp với sheet Summary cột Tổng TC, dùng formula động chứ không hardcode)
- [ ] **Pass/Fail (6.4):** tất cả test case mức High đã được chạy (cột Tested Date không trống)
- [ ] **Pass rate (6.4):** ≥ 95% — nếu thấp hơn, cần giải thích lý do trong phần đánh giá
- [ ] **Defect log (6.5):** mỗi defect Fail/Closed đều có commit hash chứng minh đã fix
- [ ] **Defect density:** tính ra và so sánh với ngưỡng kỳ vọng (< 0.1)
- [ ] **Evidence:** đính kèm ít nhất 5 screenshot quan trọng (login, đặt hàng thành công, defect trước fix, defect sau fix)
- [ ] **Đồng bộ số liệu:** số TC trong Excel = số TC trong báo cáo Word = số TC trong RTM
- [ ] **Typo:** đọc lại toàn bộ chương để bắt lỗi chính tả

---

# PHẦN B — VÍ DỤ THỰC TẾ ÁP DỤNG CHO LINEA JEWELRY

## B.1 Setup môi trường Linea Jewelry

Thực hiện một lần trước khi bắt đầu chạy test:

```bash
# 1. Cài dependencies
cd /Users/mista/src/linea-accessorize-jewelry
npm install
cd backend && npm install && cd ..

# 2. Setup .env (copy từ .env.example và điền các biến)
cp backend/.env.example backend/.env
# Sửa DATABASE_URL, GMAIL_USER, GMAIL_PASS, VNP_TMN_CODE, VNP_HASH_SECRET, CLOUDINARY_*

# 3. Migrate + seed CSDL
cd backend
npx prisma migrate dev
npm run seed
cd ..

# 4. Start backend (terminal 1)
cd backend && npm run dev
# Backend chạy tại http://localhost:3000

# 5. Start frontend (terminal 2)
npm run dev
# Frontend chạy tại http://localhost:8080

# 6. (Tùy chọn) Mở ngrok cho VNPay IPN callback (terminal 3)
ngrok http 3000
# Copy URL https://xxxx.ngrok.io → set vào .env backend làm VNP_IPN_URL

# 7. Mở Bruno → Import collection từ thư mục bruno/
# Set environment "Local" với baseUrl=http://localhost:3000

# 8. Sinh/cập nhật file test case Excel
cd design-test-cases
python3 generate_test_cases.py
# File Test-Cases.xlsx được tạo lại từ YAML
```

## B.2 Tài khoản test có sẵn (sau khi seed)

| Role | Email | Mật khẩu | Mục đích |
|---|---|---|---|
| ADMIN | `admin@linea.vn` | `Admin@123` | Test mọi chức năng quản trị, F05, F11, F18 |
| STAFF | `staff@linea.vn` | `Staff@123` | Test phân quyền, F15 GRN, F11 Đơn hàng |
| Customer 1 | `kh01@linea.vn` | `Khach@123` | Test mua hàng end-to-end |
| Customer 2 | `kh02@linea.vn` | `Khach@123` | Test concurrent (race condition F10-007) |
| Customer 3 | `kh03@linea.vn` | `Khach@123` | Test trả hàng (F13) |

**VNPay sandbox card test (cho F10):**
- Số thẻ: `9704198526191432198`
- Tên chủ thẻ: `NGUYEN VAN A`
- Ngày phát hành: `07/15`
- OTP: `123456`

## B.3 Walkthrough chi tiết — Feature F01 Đăng ký (6 test case)

Đây là **module đơn giản nhất**, làm trước để quen quy trình.

### TC-F01-001 — Đăng ký thành công

| Hành động | Cách thực hiện |
|---|---|
| **Preconditions** | Mở Chrome Incognito (Ctrl+Shift+N). Đảm bảo email `kh-new@linea.vn` chưa tồn tại — kiểm tra bằng Prisma Studio sheet `users`. |
| **Bước 1** | Truy cập `http://localhost:8080/dang-ky` |
| **Bước 2** | Nhập Họ: `Nguyễn` |
| **Bước 3** | Nhập Tên: `Văn A` |
| **Bước 4** | Nhập Username: `nguyenvana` |
| **Bước 5** | Nhập Email: `kh-new@linea.vn` |
| **Bước 6** | Nhập Mật khẩu: `Test@1234` |
| **Bước 7** | Nhấn nút "Đăng ký" |
| **Verify toast** | Toast màu xanh hiện ở góc phải: "Đăng ký thành công…" |
| **Verify URL** | URL chuyển sang `/xac-thuc-email` |
| **Verify DB** | Mở Prisma Studio → bảng `users` → tìm `email=kh-new@linea.vn` → `status=PENDING_VERIFICATION` |
| **Verify email** | Đăng nhập email kh-new@linea.vn (hoặc Mailtrap nếu dùng) → có email tiêu đề "Xác thực tài khoản Linea Jewelry" |
| **Kết luận** | Nếu tất cả 4 verify đều đúng → Remark = **Pass** |
| **Điền vào Excel** | Tester: `Nguyễn Đạt Thống`, Tested Date: `2026-05-19`, Remark: `Pass` |

### TC-F01-002 đến TC-F01-006 — tương tự

| TC ID | Tóm tắt cách chạy | Verify chính |
|---|---|---|
| TC-F01-002 | Đăng ký với email đã tồn tại (vd `kh01@linea.vn`) | Toast lỗi + URL không đổi + DB không có user mới |
| TC-F01-003 | Đăng ký với mật khẩu yếu (`12345`) | Form hiển thị validation đỏ + nút Đăng ký disable |
| TC-F01-004 | Click link xác thực trong email | DB `user.status` chuyển ACTIVE + có link sang `/dang-nhap` |
| TC-F01-005 | Truy cập `/xac-thuc-email?token=INVALID_TOKEN` | Thông báo "Token không hợp lệ" + có nút "Gửi lại" |
| TC-F01-006 | Nhấn "Gửi lại email xác thực" | Toast OK + bảng `email_verification_tokens` có row mới |

**Sau khi chạy hết F01:** mở sheet `Summary` của Excel → row F01 sẽ tự động hiển thị Pass/Fail count.

## B.4 Walkthrough chi tiết — Feature F10 Đặt hàng & Thanh toán VNPay (10 test case)

Đây là **module phức tạp nhất**, vì có:
- Tích hợp với VNPay sandbox (cần ngrok)
- Webhook IPN (server-to-server, không qua UI)
- Race condition (đặt hàng đồng thời)

### TC-F10-001 — Đặt hàng COD happy path

| Hành động | Cách thực hiện |
|---|---|
| **Preconditions** | Đăng nhập `kh01@linea.vn`. Mở `/cua-hang`, thêm 1 sản phẩm vào giỏ qty=1. Tài khoản đã có địa chỉ mặc định. |
| **Bước 1-4** | Truy cập `/gio-hang` → nhấn "Tiến hành đặt hàng" → tại `/thanh-toan` chọn `COD` |
| **Bước 5** | Ghi chú: "Giao buổi sáng" |
| **Bước 6** | Nhấn "Đặt hàng" |
| **Verify URL** | Redirect sang `/xac-nhan-don-hang/<orderId>` |
| **Verify DB** | Bảng `orders` có row mới `status=PENDING`, `paymentMethod=COD` |
| **Verify tồn kho** | Bảng `product_variants` của sản phẩm vừa mua → `stockQuantity` giảm 1 |
| **Verify giỏ hàng** | Bảng `cart_items` của user đã empty |
| **Verify email** | Email "Xác nhận đơn hàng ORD-…" được gửi đến kh01@linea.vn |
| **Kết luận** | 5 verify đúng → **Pass** |

### TC-F10-002 + TC-F10-003 — VNPay sandbox flow

| Hành động | Cách thực hiện |
|---|---|
| **Bước 1** (002) | Tại `/thanh-toan`, chọn VNPay → nhấn "Đặt hàng" |
| **Verify** (002) | URL redirect sang `sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=…&vnp_TxnRef=ORD-…` |
| **Bước 2-6** (003) | Trên VNPay, chọn NCB, nhập thẻ `9704198526191432198`, tên `NGUYEN VAN A`, ngày `07/15`, OTP `123456` |
| **Verify return** (003) | Redirect về `/ket-qua-thanh-toan` → tự chuyển `/xac-nhan-don-hang/:orderId` |
| **Verify DB** (003) | `orders.status=CONFIRMED`, `payments.status=PAID`, `vnpay_logs` có row `action=MARKED_PAID`, `signatureValid=true` |
| **Verify email** (003) | Email "Đơn hàng đã được thanh toán" được gửi |

### TC-F10-007 — Race condition (đặt hàng đồng thời)

Đây là test khó nhất. Cần 2 browser session.

| Hành động | Cách thực hiện |
|---|---|
| **Preconditions** | Tìm 1 sản phẩm có `stockQuantity=1`. Đăng nhập `kh01@linea.vn` trên Chrome regular và `kh02@linea.vn` trên Chrome Incognito (cùng máy). |
| **Bước 1** | Cả 2 user đều add product vào giỏ và đi đến `/thanh-toan` |
| **Bước 2** | Đếm ngược 1-2-3 và **đồng thời nhấn "Đặt hàng"** trên cả 2 browser |
| **Verify** | Chỉ 1 trong 2 user thành công (status `PENDING`), user còn lại nhận lỗi "Sản phẩm đã hết hàng" |
| **Verify DB** | `product_variants.stockQuantity = 0` (không bị âm) |
| **Kết luận** | Nếu cả 2 đều thành công → **Fail** (race condition không được handle, là defect S2) |

### TC-F10-008 — Race condition khi đặt hàng

| Hành động | Cách thực hiện |
|---|---|
| **Preconditions** | Tìm 1 biến thể sản phẩm có `stockQuantity=1`. Đăng nhập `kh01@linea.vn` trên Chrome regular và `kh02@linea.vn` trên Chrome Incognito (cùng máy). |
| **Bước 1** | Cả 2 user đều add biến thể này vào giỏ và đi đến `/thanh-toan` |
| **Bước 2** | Đếm ngược 1-2-3 và **đồng thời nhấn "Đặt hàng"** trên cả 2 browser |
| **Verify** | Chỉ 1 user thành công (status `PENDING`), user còn lại nhận lỗi "Sản phẩm đã hết hàng" |
| **Verify DB** | `product_variants.stockQuantity = 0` (không bị âm) |
| **Kết luận** | Nếu cả 2 đều thành công → **Fail** (race condition không được handle) |

> **Ghi chú:** Các kịch bản kiểm thử qua API (VNPay IPN webhook, refresh token revoke, bulk import phân quyền) không nằm trong scope 106 TC manual. Nếu cần kiểm thử, tham khảo collection trong thư mục `bruno/`.

## B.5 Tổng hợp Excel → Word

Sau khi chạy xong 106 test case và điền đầy đủ vào `Test-Cases.xlsx`:

### Bước 1 — Lấy số liệu tổng hợp từ Excel

```
1. Mở Test-Cases.xlsx
2. Vào sheet Summary
3. Verify công thức COUNTIFS đã tính đúng (so sánh thủ công vài dòng)
4. Copy bảng Summary
```

### Bước 2 — Paste vào file `chapter-6-system-testing.md`

```
1. Mở docs/chapter-6-system-testing.md
2. Tìm bảng "6.4.2 Bảng tổng hợp kết quả Pass/Fail theo module"
3. Thay các ô `__` bằng số thực tế từ Excel
4. Tính lại Pass rate = ROUND(Pass/Total*100, 1)
```

### Bước 3 — Convert Markdown → Word

**Cách 1 (đẹp nhất): Copy từng phần thủ công**
- Copy text từ file .md → paste vào Word.
- Word sẽ tự nhận format heading nếu Markdown đầu mục có `#`/`##`/`###`.
- Bảng Markdown paste vào Word có thể bị mất format → copy bảng từ Excel mới đẹp.

**Cách 2 (nhanh): Dùng pandoc**
```bash
pandoc docs/chapter-6-system-testing.md \
       -o docs/chapter-6-system-testing.docx \
       --reference-doc=my-word-report/mau-bao-cao_do-an_khoa-luan_2025.docx
```
Sau đó mở file `.docx` được tạo, copy phần Chương 6 paste vào báo cáo chính.

### Bước 4 — Chèn biểu đồ Pass/Fail

```
1. Trong Excel, tạo Pie chart từ bảng Summary (Pass/Fail/Blocked tổng)
2. Tạo Bar chart "Pass rate theo module" (18 cột)
3. Copy biểu đồ → Paste Special vào Word ("Paste as Picture" hoặc "Keep Source Formatting")
```

### Bước 5 — Chèn screenshot evidence

Trong báo cáo nên có ít nhất:
- 1 screenshot sheet `Test cases` của Excel (chứng minh đã có 106 TC)
- 1 screenshot sheet `Summary` (chứng minh đã chạy)
- 3-5 screenshot UI quan trọng: đăng nhập thành công, đặt hàng VNPay thành công, defect trước fix, defect sau fix

### Bước 6 — Sửa typo trong heading 6.2

Heading 6.2 trong `Bao-cao-DACN-v2.docx` hiện đang là:

> "6.2. Phạm vi và ma trận **tánhánh** test case với yêu cầu"

Khi paste nội dung mới vào, sửa thành:

> "6.2. Phạm vi và ma trận **truy vết** test case với yêu cầu"

## B.6 Tham khảo và nguồn

| Loại | Tài liệu |
|---|---|
| Tiếng Việt | [Viblo — RTM là gì và tạo RTM để đảm bảo test coverage](https://viblo.asia/p/requirement-traceability-matrix-rtm-la-gi-va-tao-rtm-de-dam-bao-test-coverage-nhu-the-nao-PdbknLZBGyA) |
| Tiếng Việt | [Viblo — Cách viết test case cho phần mềm](https://viblo.asia/p/cach-viet-test-case-cho-phan-mem-LzD5dx1w5jY) |
| Tiếng Anh | [ReqTest — How to Write a Test Plan with IEEE 829 Standard](https://reqtest.com/en/knowledgebase/how-to-write-a-test-plan-2/) |
| Tiếng Anh | [SoftwareTestingHelp — RTM with Example Template](https://www.softwaretestinghelp.com/requirements-traceability-matrix/) |
| Tiếng Anh | [SoftwareTestingHelp — Sample Bug/Defect Report Template](https://www.softwaretestinghelp.com/sample-bug-report/) |
| Tiếng Anh | [ISTQB Glossary — Test Plan / Entry / Exit Criteria](https://istqb-glossary.page/test-plan/) |
| Tài liệu nội bộ | `docs/VNPay-test-plan.md` — Test plan chi tiết cho payment gateway (30+ TC) |
| Tài liệu nội bộ | `docs/api-specification/HOW-TO-TEST-API.md` — Setup Swagger UI + Bruno |
| Tài liệu nội bộ | `design-test-cases/README.md` — Hướng dẫn sinh và sửa Excel test case |

---

## Phụ lục — Quick reference card

**Mỗi sáng trước khi test:**
```
1. git pull && npm install (cả root và backend) nếu có thay đổi
2. cd backend && npm run dev  (terminal 1)
3. npm run dev                 (terminal 2)
4. ngrok http 3000             (terminal 3, nếu test F10 VNPay)
5. Mở Test-Cases.xlsx, lọc theo Priority=High, chưa Tested
```

**Mỗi tối sau khi test:**
```
1. Save Test-Cases.xlsx
2. Sync defect log mới ghi
3. Commit screenshot vào docs/manual-test/screenshots/
4. Cập nhật mục 6.4 trong chapter-6-system-testing.md với số liệu hôm nay
5. Nếu có defect, push fix branch và verify Closed trước khi đóng máy
```
