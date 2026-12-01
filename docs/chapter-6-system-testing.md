# CHƯƠNG 6 — KIỂM THỬ HỆ THỐNG

> **Hướng dẫn sử dụng file này**
>
> 1. File này chứa **toàn bộ nội dung văn bản** cho Chương 6 trong báo cáo `Bao-cao-DACN-v2.docx`. Heading 6.1–6.5 trong file Word **đã có sẵn**, chỉ cần copy nội dung bên dưới và paste vào sau heading tương ứng.
> 2. **Typo cần sửa trong Word:** Heading mục 6.2 hiện đang là *"Phạm vi và ma trận tánhánh test case với yêu cầu"* — khi paste, sửa lại thành **"Phạm vi và ma trận truy vết test case với yêu cầu"**.
> 3. Các ô có dấu `__` trong bảng (mục 6.4) là **để trống cho sinh viên điền sau khi chạy 106 test case thật**. Không bịa số.
> 4. Mọi bảng đều có thể copy trực tiếp từ Markdown sang Word (Word > Insert > Table > Convert Text to Table), hoặc đẹp hơn là chuẩn bị Excel rồi paste vào Word giữ định dạng.
> 5. Đơn vị tham chiếu: **18 features × 106 test cases** (xem `design-test-cases/data/features.yaml` và `test-cases.yaml`).

---

## 6.1 Chiến lược kiểm thử

### 6.1.1 Mục tiêu kiểm thử

Mục tiêu của kiểm thử hệ thống Linea Jewelry là đảm bảo **18 module nghiệp vụ** hoạt động đúng đặc tả Use Case trước khi bàn giao báo cáo. Cụ thể:

- Kiểm chứng các chức năng đã xây dựng (mục 5 của đề cương) chạy đúng kết quả mong đợi.
- Phát hiện sớm các lỗi nghiệp vụ (business logic), lỗi tích hợp với dịch vụ ngoài (VNPay, Cloudinary, Gmail SMTP) và lỗi phân quyền.
- Đảm bảo dữ liệu trong CSDL nhất quán sau mỗi giao dịch (đặt hàng, trả hàng, nhập kho, áp voucher).
- Cung cấp bằng chứng (evidence) cho hội đồng phản biện rằng hệ thống đã được kiểm thử có hệ thống, không phải chạy "cảm tính".

### 6.1.2 Phạm vi kiểm thử

**Trong phạm vi (In-scope) — 18 features:**

| Khối nghiệp vụ | Features tương ứng |
|---|---|
| Quản lý tài khoản | F01 Đăng ký, F02 Đăng nhập, F03 Hồ sơ KH, F05 Nhân viên & phân quyền |
| Quản lý sản phẩm | F06 Danh mục, F07 Sản phẩm & biến thể, F08 Tìm kiếm |
| Quản lý mua bán | F04 Địa chỉ, F09 Giỏ hàng, F10 Đặt hàng & Thanh toán, F12 Lịch sử đơn hàng |
| Quản lý vận hành | F11 Đơn hàng (Admin), F13 Trả hàng & Hoàn tiền |
| Quản lý kho & NCC | F14 Nhà cung cấp, F15 Phiếu nhập kho (GRN), F16 Tồn kho |
| Khuyến mãi & Báo cáo | F17 Voucher, F18 Thống kê & Báo cáo |

**Ngoài phạm vi (Out-of-scope) — có lý do rõ ràng:**

- **Wishlist, Compare** — chưa hoàn thiện UI, không nằm trong scope demo.
- **Review & đánh giá sản phẩm** — frontend chưa có form review trên trang chi tiết sản phẩm.
- **Blog/Tin tức** — hiện đang dùng dữ liệu mock, chưa kết nối API thật.

### 6.1.3 Mức kiểm thử (Test Levels) và loại kiểm thử (Test Types)

| Mức / Loại | Áp dụng cho Linea | Số TC | Công cụ |
|---|---|---:|---|
| **System Test** — kiểm thử end-to-end qua UI | Toàn bộ 18 module | 106 | Trình duyệt Chrome + DevTools |
| **Integration Test** | FE ↔ BE ↔ DB ↔ VNPay sandbox ↔ Cloudinary ↔ Gmail SMTP | Lồng trong System Test | Ngrok + sandbox VNPay |
| **User Acceptance Test (UAT)** | Sinh viên đóng vai 3 role: Khách hàng, Nhân viên, Quản trị viên | Lồng trong System Test | Manual checklist |
| **Security Test (cơ bản)** | Phân quyền role-based access, kiểm tra session/token sau logout | Lồng trong System Test | DevTools + DB inspection |

**Không thực hiện trong DACN này (có giải thích):**
- **Unit Test:** Backend hiện không tích hợp test runner (Jest/Vitest) — đã được khai báo trung thực. Định hướng phát triển: bổ sung unit test cho business logic core (pricing, voucher, stock) trong giai đoạn sau.
- **Performance/Load Test:** Ngoài scope đề cương DACN 1 sinh viên.
- **Automated UI Test (Cypress/Selenium):** Không khả thi trong 1 tuần kiểm thử (Tuần 9 đề cương).

### 6.1.4 Công cụ và môi trường kiểm thử

**Công cụ:**

| Công cụ | Mục đích |
|---|---|
| Trình duyệt Chrome + DevTools | Chạy toàn bộ 106 UI test, quan sát Network/Console/localStorage |
| Prisma Studio / PgAdmin | Verify trạng thái dữ liệu trong CSDL Postgres |
| Ngrok | Tunnel localhost để VNPay sandbox gửi IPN callback về máy |
| Microsoft Excel | Lưu test plan, ghi kết quả Pass/Fail, sinh bảng tổng hợp |

**Môi trường:**

| Hạng mục | Cấu hình |
|---|---|
| Backend | Node.js 18+, Express + Prisma, chạy ở `http://localhost:3000` |
| Frontend | Vite + React 18, chạy ở `http://localhost:8080` |
| CSDL | PostgreSQL local, đã `npm run prisma:migrate` và seed dữ liệu mẫu |
| Dữ liệu seed | 1 ADMIN (`admin@linea.vn / Admin@123`), 1 STAFF (`staff@linea.vn / Staff@123`), 3 Customer (`kh01..kh03@linea.vn / Khach@123`), 20 sản phẩm, 8 voucher |
| Dịch vụ ngoài | VNPay sandbox (`sandbox.vnpayment.vn`), Cloudinary signed upload, Gmail SMTP |

### 6.1.5 Tiêu chí vào/ra (Entry / Exit Criteria) theo ISTQB

**Entry criteria (điều kiện bắt đầu test):**
- Backend build thành công, không có lỗi compile.
- CSDL đã migrate và seed xong dữ liệu mẫu.
- 106 test case đã được review nội bộ (sinh viên tự đọc lại lần cuối).
- Môi trường test (browser, Bruno, ngrok) đã sẵn sàng.

**Exit criteria (điều kiện kết thúc test):**
- 100% test case mức **High** đã được chạy.
- ≥ 95% pass rate trên toàn bộ 106 test case.
- 0 defect mức **Blocker (S1)** hoặc **Critical (S2)** còn ở trạng thái Open.
- Tất cả defect đã fix có commit hash chứng minh + retest đạt Pass.

### 6.1.6 Lịch kiểm thử (theo Tuần 9 đề cương)

| Ngày | Công việc |
|---|---|
| Ngày 1 | Setup môi trường + chạy F01 Đăng ký, F02 Đăng nhập, F03 Hồ sơ, F04 Địa chỉ |
| Ngày 2 | F05 Phân quyền, F06 Danh mục, F07 Sản phẩm, F08 Tìm kiếm, F09 Giỏ hàng |
| Ngày 3 | F10 Đặt hàng & Thanh toán (bao gồm VNPay sandbox), F11 Đơn hàng Admin |
| Ngày 4 | F12 Lịch sử đơn, F13 Trả hàng, F14 NCC, F15 GRN, F16 Tồn kho |
| Ngày 5 | F17 Voucher, F18 Báo cáo + retest toàn bộ defect đã fix |

### 6.1.7 Rủi ro và biện pháp giảm thiểu

| Rủi ro | Tác động | Giảm thiểu |
|---|---|---|
| VNPay sandbox down hoặc đổi endpoint | Không chạy được F10 payment tests | Lưu trữ request/response mẫu, replay qua Bruno khi sandbox up lại |
| Thiếu thời gian chạy hết 106 TC | Bỏ sót test critical | Ưu tiên 63 TC mức High trước (chạy trong 2 ngày đầu) |
| Dữ liệu seed bị "bẩn" sau nhiều lần test | Test bị blocked, kết quả không reproducible | Script reset DB: `npm run prisma:migrate reset && npm run seed` |
| Bug phát hiện muộn → không kịp fix | Defect Open quá nhiều | Fix song song mỗi cuối ngày, retest sáng hôm sau |

---

## 6.2 Phạm vi và ma trận truy vết test case với yêu cầu

> **Sửa typo khi paste vào Word:** Heading 6.2 trong docx đang là *"ma trận tánhánh"* → đúng là *"ma trận truy vết"* (Requirements Traceability Matrix — RTM).

### 6.2.1 Khái niệm Ma trận truy vết (RTM)

Ma trận truy vết yêu cầu (RTM — Requirements Traceability Matrix) là **bảng đối chiếu nhiều chiều** giữa các yêu cầu chức năng (từ đề cương), Use Case (đã đặc tả ở Chương 4), Feature (module triển khai) và Test Case (kiểm thử). RTM có hai mục đích chính:

- **Đảm bảo độ phủ (coverage):** Mỗi yêu cầu trong đề cương đều có ít nhất một test case kiểm chứng — không yêu cầu nào bị bỏ sót.
- **Hỗ trợ truy vết hai chiều:** Khi một test case fail, có thể truy ngược về yêu cầu/UC bị ảnh hưởng; ngược lại, khi yêu cầu thay đổi, biết cần update test case nào.

### 6.2.2 Bảng ma trận truy vết — 18 feature × 106 test case

| Mã yêu cầu | Mục đề cương (mục 5) | Use Case | Feature | Mã test case | Mức ưu tiên |
|---|---|---|---|---|---|
| FR-01 | Quản lý tài khoản khách hàng | UC-01 Đăng ký, UC-02 Xác thực email | F01 | TC-F01-001 … TC-F01-006 | High/Medium |
| FR-02 | Quản lý tài khoản, Phân quyền ứng dụng | UC-03 Đăng nhập, UC-04 Quên MK, UC-05 Refresh token | F02 | TC-F02-001 … TC-F02-008 | High/Medium |
| FR-03 | Quản lý tài khoản khách hàng | UC-06 Cập nhật hồ sơ, UC-07 Đổi mật khẩu | F03 | TC-F03-001 … TC-F03-005 | High/Medium |
| FR-04 | Quản lý mua bán — xác nhận địa chỉ giao hàng | UC-08 Quản lý địa chỉ | F04 | TC-F04-001 … TC-F04-004 | High/Medium |
| FR-05 | Quản lý tài khoản nhân viên, Phân quyền | UC-09 Quản lý nhân viên | F05 | TC-F05-001 … TC-F05-006 | High/Medium |
| FR-06 | Quản lý danh mục sản phẩm | UC-10 Danh mục | F06 | TC-F06-001 … TC-F06-005 | High/Medium |
| FR-07 | Quản lý sản phẩm | UC-11 Sản phẩm & biến thể | F07 | TC-F07-001 … TC-F07-010 | High/Medium/Low |
| FR-08 | Tìm kiếm sản phẩm | UC-12 Tìm kiếm, UC-13 Chi tiết sản phẩm | F08 | TC-F08-001 … TC-F08-006 | High/Medium |
| FR-09 | Quản lý mua bán — giỏ hàng | UC-14 Giỏ hàng | F09 | TC-F09-001 … TC-F09-006 | High/Medium |
| FR-10 | Quản lý mua bán — hoá đơn, thanh toán | UC-15 Đặt hàng, UC-16 Thanh toán VNPay | F10 | TC-F10-001 … TC-F10-010 | High/Medium |
| FR-11 | Quản lý trạng thái đơn hàng, Quản lý giao hàng | UC-17 Xử lý đơn (Admin), UC-18 Cập nhật trạng thái | F11 | TC-F11-001 … TC-F11-008 | High/Medium |
| FR-12 | Lịch sử mua hàng | UC-19 Lịch sử đơn hàng KH | F12 | TC-F12-001 … TC-F12-004 | High/Medium |
| FR-13 | Quản lý mua bán (mở rộng) | UC-20 Yêu cầu trả hàng, UC-21 Duyệt trả hàng | F13 | TC-F13-001 … TC-F13-008 | High/Medium |
| FR-14 | Quản lý nhà cung cấp | UC-22 Quản lý NCC | F14 | TC-F14-001 … TC-F14-004 | High/Medium |
| FR-15 | Nhập hàng từ NCC, Quản lý kho — nhập xuất | UC-23 Tạo GRN, UC-24 Confirm GRN | F15 | TC-F15-001 … TC-F15-008 | High/Medium |
| FR-16 | Quản lý kho, Thống kê tồn kho | UC-25 Tồn kho, UC-26 Điều chỉnh kho | F16 | TC-F16-001 … TC-F16-005 | High/Medium |
| FR-17 | Quản lý khuyến mãi | UC-27 Quản lý voucher, UC-28 Áp voucher | F17 | TC-F17-001 … TC-F17-008 | High/Medium |
| FR-18 | Thống kê doanh thu, Thống kê tồn kho, Xây dựng biểu mẫu | UC-29 Dashboard, UC-30 Báo cáo doanh thu, UC-31 Top sản phẩm | F18 | TC-F18-001 … TC-F18-005 | High/Medium |

### 6.2.3 Tổng kết độ phủ

| Tiêu chí | Đạt được | Tỉ lệ |
|---|---|---|
| Độ phủ chức năng (Feature coverage) | 18/18 features | **100%** |
| Độ phủ Use Case | 31/39 UC trực tiếp (8 UC còn lại là UC mở rộng cho admin được lồng trong các TC chính) | **~80%** |
| Độ phủ hạng mục đề cương (mục 5) | 11/11 hạng mục | **100%** |

---

## 6.3 Tổng quan 106 test case theo module

### 6.3.1 Bảng phân bổ test case theo feature

| ID | Tên feature | Tổng TC | High | Medium | Low |
|---|---|---:|---:|---:|---:|
| F01 | Đăng ký tài khoản & Xác thực email | 6 | 3 | 3 | 0 |
| F02 | Đăng nhập & Khôi phục mật khẩu | 6 | 6 | 0 | 0 |
| F03 | Quản lý hồ sơ khách hàng | 5 | 3 | 2 | 0 |
| F04 | Quản lý địa chỉ giao hàng | 4 | 1 | 3 | 0 |
| F05 | Quản lý nhân viên & Phân quyền | 5 | 4 | 1 | 0 |
| F06 | Quản lý danh mục sản phẩm | 5 | 3 | 2 | 0 |
| F07 | Quản lý sản phẩm & biến thể | 10 | 3 | 6 | 1 |
| F08 | Tìm kiếm & Xem chi tiết sản phẩm | 6 | 3 | 3 | 0 |
| F09 | Giỏ hàng | 6 | 3 | 3 | 0 |
| F10 | Đặt hàng & Thanh toán (COD + VNPay) | 8 | 7 | 1 | 0 |
| F11 | Quản lý đơn hàng (Admin) | 6 | 6 | 0 | 0 |
| F12 | Lịch sử đơn hàng (Customer) | 4 | 2 | 2 | 0 |
| F13 | Trả hàng & Hoàn tiền | 7 | 5 | 2 | 0 |
| F14 | Quản lý nhà cung cấp | 4 | 1 | 3 | 0 |
| F15 | Phiếu nhập kho (GRN) | 7 | 5 | 2 | 0 |
| F16 | Quản lý tồn kho | 5 | 2 | 3 | 0 |
| F17 | Quản lý khuyến mãi (Voucher) | 7 | 4 | 3 | 0 |
| F18 | Thống kê & Báo cáo | 5 | 2 | 3 | 0 |
| **Tổng** | | **106** | **63** | **42** | **1** |

**Nhận xét:**
- Phân bố cân bằng (4–10 TC/feature), tập trung nhiều hơn vào các module phức tạp: F07 Sản phẩm (10), F10 Đặt hàng (8), F13 Trả hàng (7), F15 GRN (7), F17 Voucher (7).
- **59% test case ở mức High** (63/106) — đảm bảo critical path được kiểm thử đầy đủ trước demo.
- Toàn bộ test case được thiết kế cho **kiểm thử qua giao diện người dùng (UI)** trên trình duyệt. Các kịch bản chỉ kiểm thử được qua API (webhook, signed upload, bulk import) được tham chiếu trong collection `bruno/` nhưng không nằm trong scope báo cáo này.

### 6.3.2 Định dạng một test case (cấu trúc chuẩn 8 trường)

Mỗi test case trong hệ thống có **8 trường bắt buộc**, tuân thủ chuẩn IEEE 829 rút gọn:

| Trường | Ý nghĩa | Ví dụ |
|---|---|---|
| **ID** | Mã định danh duy nhất, định dạng `TC-F<feature>-<số thứ tự>` | `TC-F02-001` |
| **Description** | Mô tả ngắn 1 câu, có thể đánh dấu `[API]` nếu là API test | "Đăng nhập thành công với email và mật khẩu hợp lệ" |
| **Preconditions** | Điều kiện cần có trước khi chạy (dữ liệu, trạng thái user, môi trường) | "Tài khoản kh01@linea.vn đã ACTIVE, password=Khach@123" |
| **Inputs** | Liệt kê các trường input người dùng nhập | "Email, Mật khẩu" |
| **Steps** | Danh sách hành động đánh số, mỗi bước 1 thao tác cụ thể | 1. Truy cập /dang-nhap; 2. Nhập email…; 3. Nhấn nút "Đăng nhập" |
| **Data** | Dữ liệu test cụ thể, định dạng `key=value; key2=value2` | `email=kh01@linea.vn; password=Khach@123` |
| **Expected** | Kết quả mong đợi — UI, DB, side effects | Toast hiển thị, redirect, localStorage có token, DB cập nhật… |
| **Priority** | Mức độ quan trọng: High / Medium / Low | High |

**Ví dụ một test case đầy đủ (TC-F02-001 — Đăng nhập thành công):**

```
ID:            TC-F02-001
Description:   Đăng nhập thành công với email và mật khẩu hợp lệ
Preconditions: Tài khoản kh01@linea.vn đã được kích hoạt (status=ACTIVE),
               mật khẩu là Khach@123
Inputs:        Email, Mật khẩu
Steps:
  1. Truy cập /dang-nhap
  2. Nhập Email: kh01@linea.vn
  3. Nhập Mật khẩu: Khach@123
  4. Nhấn nút "Đăng nhập"
Data:          email=kh01@linea.vn; password=Khach@123
Expected:
  - Toast "Đăng nhập thành công"
  - Redirect về trang chủ "/" hoặc trang trước đó
  - Header hiển thị tên người dùng "Nguyễn Đạt Thống"
  - localStorage có accessToken và refreshToken
  - Avatar/menu user xuất hiện ở góc phải header
Priority:      High
```

### 6.3.3 Phân loại test case theo loại kiểm thử (test type)

Bằng cách phân tích descriptions và steps của 106 test case, có thể nhận diện các loại kiểm thử sau:

| Loại test | Số TC ước lượng | Ví dụ |
|---|---:|---|
| **Functional (happy path)** | ~50 | TC-F02-001 (login thành công), TC-F10-001 (đặt hàng COD) |
| **Negative (error case)** | ~25 | TC-F01-002 (email trùng), TC-F02-002 (sai mật khẩu) |
| **Validation/Boundary** | ~10 | TC-F01-003 (mật khẩu yếu), TC-F07-xxx (giá âm) |
| **Security (permission, role-based access)** | ~5 | TC-F05-005 (đổi role STAFF→ADMIN), kiểm tra session sau logout |
| **Integration (VNPay sandbox, Cloudinary, email)** | ~5 | TC-F10-003 (VNPay sandbox thanh toán), TC-F13-xxx (upload bằng chứng trả hàng) |
| **Race condition** | 1 | TC-F10-008 (đặt hàng cho biến thể vừa hết stock) |
| **Edge case business logic** | ~10 | TC-F10-005 (voucher dưới minOrder), TC-F17-xxx (voucher hết hạn) |

### 6.3.4 Tổ chức test case trong Excel

Toàn bộ 106 test case được quản lý trong file `design-test-cases/Test-Cases.xlsx` gồm **3 sheet**:

| Sheet | Số dòng | Nội dung |
|---|---:|---|
| **Features** | 18 | 1 dòng/feature: ID, tên, mô tả, hạng mục đề cương |
| **Test cases** | 106 + 18 dòng header | 1 dòng/test case: ID, Description, Preconditions, Inputs, Steps, Data, Expected, Priority, **Tester**, **Tested Date**, **Remark** (Pass/Fail/Blocked) |
| **Summary** | Tự động | Bảng tổng hợp Pass/Fail/Blocked sử dụng công thức `COUNTIF`/`COUNTIFS` đếm động theo Feature ID và Remark |

File Excel này được sinh tự động từ 2 file YAML (`features.yaml`, `test-cases.yaml`) thông qua script Python `generate_test_cases.py`. Khi cần thêm/sửa test case, chỉ cần edit YAML và chạy lại script.

> **Ảnh minh hoạ:** Chèn ảnh chụp màn hình sheet "Test cases" của file Excel vào đây (hiển thị ít nhất 5–10 test case đầu tiên với header rõ ràng).

---

## 6.4 Báo cáo kết quả Pass/Fail

### 6.4.1 Quy trình thực thi test case

Đối với mỗi test case trong file Excel, sinh viên thực hiện theo quy trình sau:

1. **Đọc Preconditions** → setup dữ liệu ban đầu, đăng nhập đúng role (Customer / Staff / Admin).
2. **Mở browser ở chế độ phù hợp** — Incognito cho khách vãng lai, regular cho user đăng nhập.
3. **Thực thi từng bước trong Steps** đúng thứ tự, không gộp bước.
4. **Quan sát thực tế** — UI, toast, redirect, Network tab (DevTools), localStorage.
5. **Verify trong CSDL** (nếu Expected có mô tả DB) — mở Prisma Studio hoặc PgAdmin.
6. **So sánh với Expected** — kết luận Pass / Fail / Blocked.
7. **Điền kết quả vào Excel** (sheet `Test cases`):
   - **Tester**: tên người chạy test
   - **Tested Date**: ngày chạy (định dạng `YYYY-MM-DD`)
   - **Remark**: `Pass` / `Fail — <lý do ngắn>` / `Blocked — <lý do>`
8. **Nếu Fail** → tạo ngay defect mới ở mục 6.5 với đầy đủ thông tin tái hiện.

### 6.4.2 Bảng tổng hợp kết quả Pass/Fail theo module

> **Hướng dẫn điền:** Các ô có dấu `__` được điền sau khi sinh viên chạy hết test case của từng module. Pass rate = Pass / Total × 100% (làm tròn 1 chữ số thập phân).

| ID | Tên feature | Tổng | Pass | Fail | Blocked | Pass rate | Ghi chú |
|---|---|---:|---:|---:|---:|---:|---|
| F01 | Đăng ký & Xác thực email | 6 | __ | __ | __ | __% | |
| F02 | Đăng nhập & Khôi phục mật khẩu | 6 | __ | __ | __ | __% | |
| F03 | Quản lý hồ sơ khách hàng | 5 | __ | __ | __ | __% | |
| F04 | Quản lý địa chỉ giao hàng | 4 | __ | __ | __ | __% | |
| F05 | Quản lý nhân viên & Phân quyền | 5 | __ | __ | __ | __% | |
| F06 | Quản lý danh mục sản phẩm | 5 | __ | __ | __ | __% | |
| F07 | Quản lý sản phẩm & biến thể | 10 | __ | __ | __ | __% | |
| F08 | Tìm kiếm & Xem chi tiết sản phẩm | 6 | __ | __ | __ | __% | |
| F09 | Giỏ hàng | 6 | __ | __ | __ | __% | |
| F10 | Đặt hàng & Thanh toán | 8 | __ | __ | __ | __% | |
| F11 | Quản lý đơn hàng (Admin) | 6 | __ | __ | __ | __% | |
| F12 | Lịch sử đơn hàng (Customer) | 4 | __ | __ | __ | __% | |
| F13 | Trả hàng & Hoàn tiền | 7 | __ | __ | __ | __% | |
| F14 | Quản lý nhà cung cấp | 4 | __ | __ | __ | __% | |
| F15 | Phiếu nhập kho (GRN) | 7 | __ | __ | __ | __% | |
| F16 | Quản lý tồn kho | 5 | __ | __ | __ | __% | |
| F17 | Quản lý khuyến mãi (Voucher) | 7 | __ | __ | __ | __% | |
| F18 | Thống kê & Báo cáo | 5 | __ | __ | __ | __% | |
| **Tổng** | | **106** | **__** | **__** | **__** | **__%** | |

### 6.4.3 Cách lấy số liệu từ Excel

Sau khi chạy hết 106 test case trong file `Test-Cases.xlsx`:

1. Mở sheet **Summary** — bảng này đã có công thức `COUNTIFS` tự đếm số Pass/Fail/Blocked theo feature.
2. Copy giá trị từ sheet Summary vào bảng 6.4.2 ở trên (paste value, không paste formula).
3. Công thức Pass rate: `= ROUND(Pass / Total * 100, 1)`.

### 6.4.4 Biểu đồ kết quả (đề xuất chèn vào Word)

Để báo cáo trực quan hơn, sinh viên nên vẽ 2 biểu đồ:

- **Pie chart tổng:** tỉ lệ Pass / Fail / Blocked trên tổng 106 TC (vẽ trong Excel → copy/paste vào Word).
- **Bar chart theo module:** Pass rate của 18 feature — module nào thấp nhất cần lưu ý trong phần đánh giá.

### 6.4.5 Chỉ số chất lượng — Defect Density

**Defect Density** là chỉ số đo mật độ lỗi trên đơn vị test case, tính theo công thức:

```
Defect Density = (Tổng số defect phát hiện) / (Tổng số test case)
```

Mục tiêu: **Defect Density < 0.1** (tương đương dưới 10 lỗi trên 100 test case).

> **Sinh viên điền sau:** Defect Density của hệ thống Linea Jewelry là `__ / 106 = __`.

### 6.4.6 Đánh giá tổng thể

> **Đoạn văn mẫu — sinh viên điền số liệu sau khi chạy thật:**

Nhóm sinh viên đã thực hiện thành công **___ / 106** test case (chiếm ___%), đạt **pass rate ___%**. Toàn bộ ___ test case mức **High** đã được kiểm thử, không có defect mức **Blocker** hoặc **Critical** nào còn ở trạng thái Open tại thời điểm báo cáo. Các defect được phát hiện trong quá trình kiểm thử đã được ghi nhận chi tiết tại mục 6.5 và đã được fix có chứng minh bằng commit Git. Chỉ số **Defect Density = ___**, ___ ngưỡng kỳ vọng < 0.1, cho thấy chất lượng code ở mức ___.

---

## 6.5 Defect log và xử lý lỗi

### 6.5.1 Khái niệm và quy ước

**Defect (lỗi)** là bất kỳ sai lệch nào giữa kết quả thực tế và kết quả mong đợi (Expected) khi chạy test case. Mỗi defect được ghi nhận với 2 thuộc tính quan trọng:

**Severity (mức độ nghiêm trọng — về kỹ thuật):**

| Mức | Tên | Mô tả |
|---|---|---|
| **S1** | Blocker | Hệ thống không hoạt động, treo, crash, không thể tiếp tục test |
| **S2** | Critical | Chức năng chính bị lỗi (vd không đặt hàng được, sai tiền) |
| **S3** | Major | Chức năng phụ bị lỗi, có workaround |
| **S4** | Minor / Cosmetic | Lỗi UI nhỏ, không ảnh hưởng nghiệp vụ |

**Priority (độ ưu tiên xử lý — về nghiệp vụ):**

| Mức | Tên | Mô tả |
|---|---|---|
| **P1** | Highest | Fix ngay, không thể demo nếu chưa fix |
| **P2** | High | Fix trong sprint hiện tại |
| **P3** | Medium | Fix trước release |
| **P4** | Low | Có thể hoãn |

**Workflow trạng thái defect:**

```
New → Open → In Progress → Fixed → Retest → Closed
                                       ↓
                                   Reopen (nếu retest fail)
```

### 6.5.2 Bảng defect log thực tế (trích từ git history)

Bảng dưới đây liệt kê **các defect đã được phát hiện trong quá trình phát triển và kiểm thử Linea Jewelry**, có chứng minh bằng commit fix trong git history.

| Bug ID | Module | Tiêu đề | Severity | Priority | Status | Commit fix | Ngày fix |
|---|---|---|---|---|---|---|---|
| D-001 | F08 Tìm kiếm | Storefront vẫn hiển thị sản phẩm thuộc danh mục đã ẩn (`isActive=false`) | S2 | P1 | Closed | `1c5b3c4` | 2026-05-14 |
| D-002 | F16 Tồn kho | Dashboard low-stock dùng `productId` thay vì `variantId` → trùng key React | S3 | P2 | Closed | `a0e6f0b` | 2026-05-05 |
| D-003 | F09/F10 Giá KM | Giá khuyến mãi không đồng bộ giữa Cart, Checkout và trang Đơn hàng | S2 | P1 | Closed | `b2056a3` | 2026-04-29 |
| D-004 | F18 Báo cáo | Doanh thu nhận diện sai bằng `createdAt` thay vì `deliveredAt` → sai số liệu | S2 | P1 | Closed | `c8d4c72` | 2026-04-29 |
| D-005 | F08 Filter | Filter sản phẩm dùng "internal value" thay vì label của chất liệu → kết quả sai | S3 | P2 | Closed | `ae4ff46` | 2026-04-29 |
| D-006 | F07 onSale | API `onSale=true` vẫn trả về sản phẩm có `discountPrice=0` (không thực sự sale) | S3 | P2 | Closed | `d1c99b3` | 2026-04-28 |
| D-007 | F07 Decimal | Backend trả Prisma Decimal về frontend → JSON parse lỗi, giá hiển thị sai định dạng | S2 | P1 | Closed | `c83b12d` | 2026-04-25 |
| D-008 | F05 Phân quyền | STAFF có thể truy cập danh sách user của ADMIN (lỗ hổng phân quyền) | S1 | P1 | Closed | `bc46000` | 2026-04-17 |
| D-009 | F10 Checkout | Discount calculation sai và `order notes` không hiển thị ở trang admin | S2 | P1 | Closed | `e0a46a8` | 2026-04-11 |
| D-010 | F17 Voucher | Không tạo được voucher FREE_SHIPPING, percentage cap thiếu, form validation lỏng | S2 | P1 | Closed | `9f77c31` | 2026-04-11 |
| D-011 | F09 UI | Shopping cart drawer layout bị vỡ + backdrop opacity sai | S4 | P3 | Closed | `304bd3d` | 2026-04-08 |
| D-012 | Admin UI | Error boundary không tự reset khi điều hướng giữa các route admin | S3 | P2 | Closed | `0158abc` | 2026-04-25 |

**Lưu ý chèn vào Word:** Có thể thêm các cột chi tiết hơn nếu cần (Steps to reproduce, Actual result, Expected result) — xem template đầy đủ ở file `docs/test-case-to-report-workflow.md` mục A.5.

### 6.5.3 Phân tích Defect Density theo module

| Module | Số defect | Số TC | Defect Density | Đánh giá |
|---|---:|---:|---:|---|
| F05 Phân quyền | 1 (D-008) | 6 | 0.167 | Cần ưu tiên test kỹ phân quyền role-based |
| F07 Sản phẩm | 2 (D-006, D-007) | 10 | 0.200 | Module phức tạp nhất, nhiều biến thể |
| F08 Tìm kiếm | 2 (D-001, D-005) | 6 | 0.333 | Filter logic cần unit test |
| F09 Giỏ hàng | 2 (D-003, D-011) | 6 | 0.333 | Logic giá KM cần audit kỹ |
| F10 Thanh toán | 2 (D-003 chung, D-009) | 10 | 0.200 | Tích hợp VNPay phức tạp |
| F16 Tồn kho | 1 (D-002) | 5 | 0.200 | |
| F17 Voucher | 1 (D-010) | 8 | 0.125 | |
| F18 Báo cáo | 1 (D-004) | 5 | 0.200 | Cần consensus về "thời điểm tính doanh thu" |
| **Tổng** | **12** | **106** | **0.113** | Hơi cao hơn ngưỡng kỳ vọng < 0.1 |

### 6.5.4 Bài học rút ra và định hướng cải tiến

Phân tích 12 defect đã fix cho thấy các nhóm lỗi phổ biến nhất là:

1. **Lỗi nghiệp vụ về giá và khuyến mãi** (D-003, D-009, D-010) — chiếm 25% defect. Cần bổ sung **unit test cho module pricing** (`backend/src/services/pricingService.ts`) trong giai đoạn phát triển tiếp theo.
2. **Lỗi data consistency** (D-001 storefront-category, D-004 createdAt vs deliveredAt) — chiếm 17% defect. Cần định nghĩa rõ data contract trước khi code, đặc biệt giữa storefront và admin.
3. **Lỗi phân quyền role** (D-008) — mức S1 nhưng chỉ 1 defect, do đã có middleware `requireRole` tốt. Cần thêm test API permission cho **mọi endpoint admin-only**.
4. **Lỗi UI cosmetic** (D-002, D-011) — mức S3/S4, không ảnh hưởng nghiệp vụ nhưng cần xử lý trước demo để báo cáo chuyên nghiệp.

**Định hướng kiểm thử trong giai đoạn tiếp theo:**
- Bổ sung **unit test** cho 3 module nghiệp vụ core: pricing, voucher, stock.
- Tích hợp **automated API test** (Bruno CLI hoặc Newman) chạy trong CI pipeline.
- Mở rộng **security test** với checklist OWASP Top 10 (SQL injection, XSS, CSRF, JWT vulnerabilities).
