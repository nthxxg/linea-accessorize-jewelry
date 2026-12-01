# Hướng dẫn hoàn thiện Bao-cao-DACN.docx trong Microsoft Word for Mac

Tài liệu này hướng dẫn bạn (sinh viên capstone, lần đầu dùng Word advanced) các bước cần làm thủ công trong Word for Mac để hoàn thiện báo cáo sau khi Claude đã sửa XML "phần cứng". Mỗi bước kèm: menu path chính xác, phím tắt, kết quả mong đợi, và cách xử lý nếu không đúng.

> **Trước khi bắt đầu**, hãy đảm bảo bạn có file:
> - `my-word-report/Bao-cao-DACN.EDITED.docx` (file Claude vừa sửa XML)
> - `my-word-report/backup/Bao-cao-DACN.ORIG.docx` (bản gốc để rollback)

---

## Tóm tắt những thay đổi Claude đã làm trong XML

| # | Thay đổi | File XML | Mục đích |
|---|----------|----------|----------|
| 1 | Chèn 1 sectPr (lowerRoman, start=1) ngay TRƯỚC paragraph MỞ ĐẦU | `word/document.xml` | Tạo section break để phần TRƯỚC MỞ ĐẦU dùng Roman (i, ii…) |
| 2 | Thêm `w:fmt="decimal"` cho sect#2 hiện có (phần MỞ ĐẦU và các DANH MỤC) | `word/document.xml` | Phần này hiển thị Arabic 1, 2, 3… |
| 3 | Xoá `w:start="1"` khỏi sect#3 và sect#4 | `word/document.xml` | Các chương 1-3 và Chương 4 sẽ KHÔNG restart số trang về 1, mà tiếp tục từ MỞ ĐẦU |
| 4 | Thêm PAGE field vào `footer3.xml` (footer này đang rỗng) | `word/footer3.xml` | Footer chính của báo cáo giờ hiển thị số trang |
| 5 | Chèn khung "CHƯƠNG 6: KIỂM THỬ HỆ THỐNG" + 5 mục con (6.1 → 6.5) trước Chương 6 Kết luận cũ | `word/document.xml` | Chương Kiểm thử mới |
| 6 | Đổi tên "CHƯƠNG 6: KẾT LUẬN…" thành "CHƯƠNG 7: KẾT LUẬN…" | `word/document.xml` | Chương Kết luận lên Ch7 (vì Ch6 mới đã chiếm) |
| 7 | Chèn khung "3.4. Thiết kế API" + 3 mục con (3.4.1 → 3.4.3) ở cuối Chương 3 | `word/document.xml` | Vị trí API spec theo plan |
| 8 | Chèn 3 paragraph "PHỤ LỤC A/B/C" trước TÀI LIỆU THAM KHẢO | `word/document.xml` | Khung 3 phụ lục |
| 9 | Thêm định nghĩa `abstractNum` id=109 + `num` id=110 "Chương %1:" / "%1.%2." | `word/numbering.xml` | Định nghĩa numbering tự động — để dùng nếu sau này bạn muốn auto-number toàn bộ heading |
| 10 | Thêm style mới "Heading 1 Unnumbered" | `word/styles.xml` | Style bạn áp dụng cho các heading KHÔNG được đánh số (MỞ ĐẦU, KẾT LUẬN, PHỤ LỤC…) |

---

## Bước 0 — Sao lưu trước khi mở

Trước khi mở Word, đảm bảo bạn còn 2 bản backup:

```
my-word-report/backup/Bao-cao-DACN.ORIG.docx
my-word-report/backup/Bao-cao-DACN.PRE-EDIT.docx
```

Nếu Word phá hỏng file lúc mở, bạn copy từ `.ORIG.docx` về để rollback.

**Mở Terminal trên macOS, chạy:**
```bash
ls -la /Users/mista/src/linea-accessorize-jewelry/my-word-report/backup/
```
Phải thấy đủ 2 file, dung lượng mỗi file ~30 MB.

---

## Bước 1 — Mở file EDITED và Save As

1. Mở Finder, vào folder `my-word-report/`.
2. **Double-click** `Bao-cao-DACN.EDITED.docx` — Word for Mac mở.
3. **Nếu Word báo "The file may be corrupted but Word can try to recover it"** → bấm **Yes** / **Recover**. Đây là cảnh báo thông thường khi mở file đã được edit XML bên ngoài Word; Word sẽ tự "vá" nhẹ và mở được.
4. Ngay khi file mở thành công, **Cmd+Shift+S** (Save As) → lưu thành `Bao-cao-DACN-v2.docx` ở cùng folder. Đây là file bạn sẽ làm việc tiếp.
   > **Lý do Save As ngay:** Nếu các bước sau làm hỏng file, bạn có thể quay lại `EDITED.docx` để bắt đầu lại mà không phải chạy lại script Python.

**Kết quả mong đợi:** Word hiển thị file với layout gần như cũ. Có thể bạn sẽ thấy:
- Trang đầu vẫn là bìa (sect#0 không thay đổi).
- Có một số chỗ heading hiển thị hơi lệch so với trước (do thêm section break) — không sao.
- TOC ở trang MỤC LỤC có thể hiển thị **!Error! Bookmark not defined** hoặc **#** — bình thường, sẽ fix ở Bước 2.
- **Có thể xuất hiện 1 trang trắng giữa LỜI CẢM ƠN và MỞ ĐẦU.** Nguyên nhân: paragraph kế trước MỞ ĐẦU trong XML gốc đã có sẵn `<w:br type="page"/>` (page break), và Claude vừa chèn thêm 1 section break (next page) ngay đó → Word đẩy thành 2 page break liên tiếp. **Cách xoá:** Bật ¶ (Cmd+8) → đặt con trỏ ngay đầu chữ "MỞ ĐẦU" → bấm **Backspace** 1 hoặc 2 lần đến khi trang trắng biến mất (nhưng section break dòng `:::Section Break (Next Page):::` PHẢI giữ lại). Nếu vô tình xoá luôn section break: Layout → Breaks → Section Break - Next Page để chèn lại.

---

## Bước 2 — Update toàn bộ field (Cmd+A → F9)

Bước này quan trọng nhất sau khi mở file. F9 buộc Word tính toán lại TOC, page references, page numbers.

1. **Cmd+A** (Select All) — chọn toàn bộ tài liệu.
2. **F9** — update fields. Word sẽ pop-up dialog "Update Table of Contents" như trong screenshot bạn đã thấy.
3. Chọn **"Update entire table"** → bấm **OK**.

> **Nếu F9 không phản hồi** (Word for Mac đôi khi map F9 thành media key): thử **Fn + F9**, hoặc:
> - Right-click vào TOC → **Update Field** → chọn **Update entire table**.
> - Hoặc menu **References → Update Table**.

**Kết quả mong đợi:**
- TOC tự refresh, liệt kê đầy đủ heading bao gồm các mục mới (Chương 6 Kiểm thử, 3.4 Thiết kế API, Phụ lục A/B/C, Chương 7 Kết luận).
- TOC có thể VẪN sai số trang vì các bước tiếp theo (sắp xếp lại MỞ ĐẦU, apply Unnumbered) chưa làm. Để đó, sẽ refresh cuối cùng.

**Lỗi thường gặp:**
- TOC hiển thị "Error! Bookmark not defined": có bookmark bị xoá. Right-click TOC → **Update Field**. Nếu vẫn lỗi: **References → Table of Contents → Custom Table of Contents → OK** (re-insert).

---

## Bước 3 — Verify Roman/Arabic page numbering

Bây giờ kiểm tra Claude đã set đúng section breaks chưa.

1. **View → Print Layout** (Cmd+Option+P) — bật chế độ Print Layout để thấy footer.
2. Cuộn về trang đầu của báo cáo. Nhìn xuống footer cuối trang:
   - Trang **bìa** (chương trình, đề tài): footer **rỗng** (không có số) — đúng.
   - Trang **bìa phụ**: footer **rỗng** — đúng.
   - Trang **LỜI CAM ĐOAN** (nếu có) và **LỜI CẢM ƠN**: footer hiển thị **i**, **ii** (chữ La Mã thường).
   - Trang **MỞ ĐẦU**: footer hiển thị **1** (Arabic).
   - Các trang tiếp theo (MỤC LỤC, DANH MỤC's, CHƯƠNG 1, 2…): hiển thị **2, 3, 4, 5, …** liên tục, không restart.

**Nếu KHÔNG đúng** (vd: trang LỜI CẢM ƠN hiển thị **1** thay vì **ii**):

- **Cách 1: Tự verify section break đã đúng chỗ chưa.**
  - Bật ký hiệu format ẩn: **Home → ¶** (icon pilcrow) hoặc **Cmd+8**.
  - Cuộn xuống trang LỜI CẢM ƠN → cuối trang phải thấy dòng `:::Section Break (Next Page):::` HOẶC `:::Section Break (Continuous):::`. Nếu KHÔNG thấy → section break chưa được Word "ghi nhận", có thể do file bị recover làm mất.
  - **Cách sửa:** Đặt con trỏ ở cuối paragraph LỜI CẢM ƠN. **Layout → Breaks → Section Break - Next Page**.

- **Cách 2: Force lại format Roman trên section trước MỞ ĐẦU.**
  - Đặt con trỏ ở trang LỜI CẢM ƠN.
  - **Insert → Page Numbers → Format Page Numbers…** (menu Insert ở thanh trên cùng).
  - Trong dialog: **Number format** → chọn `i, ii, iii, …`. **Start at** → `i`. OK.
  - Quay lại đặt con trỏ ở trang MỞ ĐẦU. **Insert → Page Numbers → Format Page Numbers…**
  - **Number format** → chọn `1, 2, 3, …`. **Start at** → `1`. OK.

---

## Bước 4 — Sắp xếp lại thứ tự: MỤC LỤC trước MỞ ĐẦU

> **Vấn đề:** Trong XML hiện tại, paragraph `MỞ ĐẦU` đang nằm TRƯỚC paragraph `MỤC LỤC`. Theo chuẩn báo cáo VN, thứ tự đúng là: LỜI CAM ĐOAN → LỜI CẢM ƠN → MỤC LỤC + TOC → DANH MỤC's → MỞ ĐẦU → CHƯƠNG 1.

Bạn cần dùng Word for Mac để rearrange.

### 4a. Mở Navigation Pane

**View → Sidebar → Navigation** (hoặc **Cmd+Option+I** trên một số version). Sidebar bên trái hiển thị danh sách heading.

### 4b. Move MỤC LỤC + TOC lên trước MỞ ĐẦU

1. Trong Navigation pane, **click chuột phải** vào "MỤC LỤC" → **Move Up**.
2. Lặp lại cho đến khi MỤC LỤC nằm NGAY TRƯỚC MỞ ĐẦU và NGAY SAU LỜI CẢM ƠN.
3. Lưu ý: Move Up move cả paragraph heading + nội dung cho đến heading kế tiếp. Vì MỤC LỤC chỉ chứa TOC field nên sẽ move cả TOC.

### 4c. ⚠️ Verification BẮT BUỘC sau Move Up

Navigation pane **Move Up không phải lúc nào cũng move qua section break**. Nếu MỤC LỤC vẫn ở phía sau section break (sau dòng `:::Section Break:::`), nó vẫn nằm trong section decimal → footer sẽ hiển thị **3** thay vì **iii**.

**Cách verify:**
1. Click vào tiêu đề MỤC LỤC trong tài liệu.
2. Nhìn footer cuối trang đó:
   - Hiển thị số La Mã (vd: **iii**, **iv**) → MỤC LỤC đã ở đúng section Roman ✅
   - Hiển thị Arabic (vd: **2**, **3**) → MỤC LỤC ở sai section ❌ → làm cách dưới

**Nếu sai (Arabic thay vì Roman) — Move manual qua section break:**
1. Bật ¶ (Cmd+8).
2. Cuộn về vị trí dòng `:::Section Break (Next Page):::` (giữa LỜI CẢM ƠN và MỞ ĐẦU).
3. Click vào heading MỤC LỤC ở vị trí hiện tại của nó.
4. Bôi đen từ tiêu đề MỤC LỤC đến HẾT TOC field (đến trước heading kế tiếp).
5. **Cmd+X** (Cut).
6. Đặt con trỏ ở dòng NGAY TRƯỚC `:::Section Break (Next Page):::` (tức là cuối paragraph LỜI CẢM ƠN, trong section Roman).
7. **Cmd+V** (Paste).
8. Verify lại footer của MỤC LỤC: phải là Roman.

### 4c. (Tùy chọn) Thêm DANH MỤC KÝ HIỆU / DANH MỤC HÌNH / DANH MỤC BẢNG

Báo cáo hiện tại CHƯA có 3 DANH MỤC này. Nếu giảng viên yêu cầu, bạn cần tạo mới.

1. Đặt con trỏ NGAY TRƯỚC heading MỞ ĐẦU (sau khi đã move MỤC LỤC lên).
2. Gõ heading mới: **DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT** → bôi đen → **Home → Styles → Heading 1**.
3. Xuống dòng → Insert một bảng đơn giản 2 cột (Ký hiệu | Ý nghĩa) hoặc tự gõ nội dung.
4. Lặp lại với **DANH MỤC HÌNH** (Insert → **Table of Figures**) và **DANH MỤC BẢNG** (Insert → **Table of Figures** → chọn caption label "Bảng").

> **Mẹo:** Để TOC tự sinh DANH MỤC HÌNH/BẢNG, các hình ảnh và bảng trong báo cáo phải có **Caption**. Trong Word for Mac: chọn ảnh/bảng → **References → Insert Caption** → chọn label "Hình" hoặc "Bảng".

---

## Bước 5 — Apply style "Heading 1 Unnumbered"

Bước này quan trọng nếu sau này bạn muốn dùng auto-numbering "Chương 1:", "Chương 2:" tự động (xem Bước 11 - Optional). Nếu bạn không cần auto-number (giữ literal "CHƯƠNG 1:" như hiện tại), có thể bỏ qua bước này.

Khi nào CẦN apply Heading1Unnumbered:
- Nếu bạn dùng Multilevel List "Chương %1:" cho Heading 1 → các heading MỞ ĐẦU, MỤC LỤC, KẾT LUẬN, TÀI LIỆU THAM KHẢO, PHỤ LỤC A/B/C cần KHÔNG được đánh "Chương N:".

**Cách apply (cho mỗi heading cần thiết):**

1. Click vào paragraph heading (vd: MỞ ĐẦU).
2. Mở **Styles pane**: **Home → Styles → click mũi tên nhỏ ở góc Styles group** → mở panel bên phải.
3. Trong danh sách style, tìm **"Heading 1 Unnumbered"** → click apply.

**Danh sách paragraph cần apply Heading 1 Unnumbered:**
- LỜI CAM ĐOAN
- LỜI CẢM ƠN
- MỤC LỤC
- DANH MỤC KÝ HIỆU (nếu có)
- DANH MỤC HÌNH (nếu có)
- DANH MỤC BẢNG (nếu có)
- MỞ ĐẦU
- TÀI LIỆU THAM KHẢO
- PHỤ LỤC A
- PHỤ LỤC B
- PHỤ LỤC C

> **Tip nhanh:** Bạn có thể dùng **Find & Replace by Style**. Cmd+Shift+H (Replace dialog) → **More ▼** → **Format → Style → Heading 1** (Find what) và Heading 1 Unnumbered (Replace). Tuy nhiên cẩn thận: cách này replace TẤT CẢ Heading 1 → bạn không muốn vậy. Chỉ apply manually từng paragraph an toàn hơn.

---

## Bước 6 — Move 39 Use Case specifications → Phụ lục A

Đây là việc lớn nhất tiết kiệm trang. Hiện 39 UC specs nằm trong Chương 2 (KHẢO SÁT NGHIỆP VỤ).

### 6a. Xác định ranh giới 39 UC specs

1. Trong Navigation pane, expand **CHƯƠNG 2: KHẢO SÁT NGHIỆP VỤ**.
2. Tìm heading dạng "**Đặc tả Use Case**" hoặc "**Use case Description**" — đó là đầu vùng UC specs.
3. Cuộn xuống đến khi gặp heading kế tiếp (vd "**2.4. …**" hoặc Chương 3). Vùng giữa hai heading này là 39 UC specs.

### 6b. Cut & Paste

1. Click vào heading bắt đầu vùng UC specs.
2. Bấm **Cmd+Shift+End** để chọn từ đó đến cuối document. Hơi quá rộng — bạn cần thu hẹp.
3. Hoặc click chuột vào ĐẦU heading bắt đầu, scroll xuống heading kết thúc, **Shift+click** vào ĐẦU heading kết thúc — bôi đen được vùng cần move.
4. **Cmd+X** (Cut).
5. Đi tới **PHỤ LỤC A: Đặc tả chi tiết 39 Use Case** (đã có khung sẵn). Đặt con trỏ ngay SAU heading đó.
6. **Cmd+V** (Paste).

### 6c. Giữ lại trong Chương 2 phần tóm tắt

Sau khi cut UC specs, Chương 2 vẫn cần có:
- Use Case diagram (sơ đồ tổng quan)
- **Bảng tóm tắt 39 UC** dạng:

| ID | Tên use case | Tác nhân chính | Mô tả ngắn (1 dòng) |
|----|--------------|----------------|---------------------|
| UC01 | Đăng ký tài khoản | Khách | Khách tạo tài khoản mới qua email |
| UC02 | Đăng nhập | Khách/Khách hàng | Đăng nhập bằng email + password |
| … | … | … | … |

Tạo bảng này:
1. Đặt con trỏ sau use-case diagram trong Chương 2.
2. **Insert → Table → Insert Table…** → 4 columns × 40 rows (1 header + 39 data).
3. Fill thông tin tóm tắt 1 dòng/UC từ kiến thức đã viết trước.

---

## Bước 7 — Fill nội dung Chương 6 (Kiểm thử)

Khung Chương 6 (KIỂM THỬ HỆ THỐNG) và 5 mục con (6.1 → 6.5) đã có sẵn. Bạn cần điền nội dung.

### 7.1 — 6.1 Chiến lược kiểm thử
Viết khoảng 1 trang nội dung:
- Phạm vi kiểm thử (functional / integration / không bao gồm performance / security ở giai đoạn này)
- Phương pháp: black-box (test-case based) là chính, white-box (code coverage) làm phụ
- Môi trường test: dev local + Bruno API testing
- Vai trò: sinh viên là cả developer + tester

### 7.2 — 6.2 Phạm vi & mapping TC ↔ Requirement
Tạo bảng mapping (18 features → 33 UCs → 116 test cases):

| Feature | UC liên quan | Số TC | Phạm vi |
|---------|--------------|-------|---------|
| F01: Authentication | UC01, UC02, UC03 | 6 | Đăng ký, đăng nhập, quên mật khẩu |
| F02: Product browsing | UC05, UC06 | 8 | Listing, search, detail |
| … | … | … | … |

Nguồn dữ liệu:
- File `design-test-cases/data/features.yaml`: định nghĩa 18 features.
- File `docs/api-specification/UC-ENDPOINT-MAPPING.md`: mapping UC ↔ endpoint.

Copy data từ YAML → format thành Word table:
1. Mở `design-test-cases/data/features.yaml` trong text editor.
2. Tạo bảng Excel trung gian (paste YAML → format).
3. Copy bảng Excel → Paste Special vào Word → **Match Destination Formatting**.

### 7.3 — 6.3 Tổng quan 116 test case theo module
Tạo bảng tóm tắt theo module:

| Module | Số TC | High | Medium | Low |
|--------|-------|------|--------|-----|
| Auth | 22 | 14 | 6 | 2 |
| Product | 31 | 18 | 10 | 3 |
| Cart/Order | 20 | 15 | 4 | 1 |
| Inventory/GRN | 16 | 10 | 5 | 1 |
| Voucher | 8 | 5 | 3 | 0 |
| Reporting | 5 | 3 | 2 | 0 |
| Payment/VNPay | 10 | 8 | 2 | 0 |
| **Tổng** | **116** | **73** | **32** | **11** |

(Số liệu lấy từ `design-test-cases/Test-Cases.xlsx`, sheet Summary nếu đã chạy script generate.)

### 7.4 — 6.4 Báo cáo Pass/Fail
1. Mở file `design-test-cases/Test-Cases.xlsx`.
2. Điền các cột **Tester**, **Tested Date**, **Remark** (Pass/Fail/Blocked) cho 116 TC.
3. Sheet Summary tự tính %.
4. Copy bảng Summary → paste vào Word section 6.4.
5. Thêm biểu đồ tỷ lệ (Insert → Chart → Pie) hiển thị Pass/Fail.

### 7.5 — 6.5 Defect log
Tạo bảng:

| ID | Module | Test Case ID | Mô tả lỗi | Mức độ | Status |
|----|--------|--------------|-----------|--------|--------|
| BUG-001 | Auth | TC-F01-003 | Refresh token không revoke đúng cách | High | Fixed |
| … | … | … | … | … | … |

Nguồn: từ kinh nghiệm khi chạy 116 TC + Bruno tests, ghi lại bugs bạn đã gặp và fix.

---

## Bước 8 — Fill nội dung 3.4 Thiết kế API

Khung 3.4 và 3 mục con (3.4.1, 3.4.2, 3.4.3) đã có sẵn.

### 8.1 — 3.4.1 Tổng quan kiến trúc REST API

Copy từ `docs/api-specification/OVERVIEW.md`:
1. Mở file → copy phần "**Architecture**" và "**Conventions**".
2. **Edit → Paste Special → Unformatted Text** vào Word.
3. Format lại: bullet points → Word bullet list, code blocks → Word code style.

Nội dung gợi ý:
- Kiến trúc Express.js + Prisma + Postgres (Neon)
- Pattern: Controller → Service → Repository (Prisma)
- Authentication: JWT Bearer + refresh token với tokenHash
- Response format chuẩn: `{ success, data, message, errorCode }`
- Versioning: prefix `/api/v1/...` (hiện chưa version, ghi rõ là v1 implicit)

### 8.2 — 3.4.2 Authentication, Authorization và quy ước API

Nội dung:
- 4 mức phân quyền: Public (32 endpoints) / Authenticated (59) / Admin/Staff (41) / Admin Only (28)
- Middleware chain: `authMiddleware → roleCheck → rateLimiter → controller`
- Error format chuẩn: HTTP status + `errorCode` (vd: `AUTH_TOKEN_EXPIRED`, `PRODUCT_NOT_FOUND`)
- Reference: `backend/src/utils/errorCodes.ts`

Insert screenshot:
- Mở browser → `localhost:3000/api-docs` (Swagger UI).
- Screenshot trang Swagger UI hiển thị các endpoint groups.
- Insert vào Word (Insert → Pictures → Picture from File).

### 8.3 — 3.4.3 Danh sách endpoint phân nhóm theo module

Tạo bảng tóm tắt:

| Module | Số endpoint | Vai trò chính |
|--------|-------------|---------------|
| Health | 2 | Liveness/readiness check |
| Auth | 8 | Đăng ký, đăng nhập, quản lý token |
| Users | 10 | Profile, address, admin user mgmt |
| Products | 18 | CRUD + search + variants |
| Cart | 6 | Add/update/remove + checkout flow |
| Orders | 14 | Tạo đơn, lịch sử, admin quản lý đơn |
| Payments | 8 | VNPay integration, refund |
| Vouchers | 6 | Mã giảm giá, validation |
| Notifications | 4 | In-app notifications |
| Reports | 10 | Doanh thu, top sản phẩm, low-stock |
| Inventory | 12 | Stock, low-stock alerts |
| GRN | 8 | Phiếu nhập kho |
| Returns | 6 | Đổi/trả hàng |
| Reviews | 4 | Đánh giá sản phẩm |
| Wishlist | 4 | Sản phẩm yêu thích |
| Banners | 4 | Quản lý banner trang chủ |
| Suppliers | 4 | Nhà cung cấp |
| Materials | 4 | Vật liệu sản phẩm |
| Sizes | 4 | Size sản phẩm |
| Settings | 4 | System settings |
| Audit Logs | 4 | Lịch sử thao tác |
| VNPay Logs | 4 | Lịch sử callback VNPay |
| Email Templates | 4 | Mẫu email |
| Blog | 4 | Bài viết blog |
| Categories | 4 | Danh mục |
| Brands | 4 | Thương hiệu |
| **Tổng** | **160** | (26 modules) |

> **Quan trọng:** Ghi rõ "Chi tiết đầy đủ 160 endpoint với request/response, body schema, response example xem **Phụ lục C**."

Insert 3-5 endpoint mẫu (request/response):
- `POST /api/auth/login` — sample request body + response
- `GET /api/products?page=1&limit=20` — sample query + response array
- `POST /api/orders` — sample order creation

---

## Bước 9 — Fill Phụ lục B (116 TC) và Phụ lục C (160 endpoints)

### 9a. Phụ lục B — Bảng 116 Test Case

1. Mở `design-test-cases/Test-Cases.xlsx` (sheet "Test Cases").
2. **Cmd+A** → **Cmd+C** copy toàn bộ.
3. Trong Word, đặt con trỏ sau heading "PHỤ LỤC B" → **Edit → Paste Special → Microsoft Excel Worksheet Object** (linked) HOẶC **Match Destination Formatting**.
4. Bảng có thể chiếm 20-30 trang — chấp nhận, vì là phụ lục.
5. Lưu ý: nếu paste làm Word lag (file 30MB), thử Paste Special → HTML Format.

### 9b. Phụ lục C — Bảng 160 endpoints

1. Mở `docs/api-specification/ENDPOINT-INDEX.md`.
2. Copy nội dung (markdown table).
3. Paste vào Word → markdown table sẽ render thành plain text. Format lại thành Word table:
   - Bôi đen text dạng `Method | Path | Auth | Description` → **Table → Convert Text to Table** với separator `|`.

Hoặc cách dễ hơn:
- Tạo file Excel trung gian: copy markdown → paste vào VS Code → save as CSV (delimiter `|`).
- Open CSV trong Excel → format bảng đẹp → copy paste vào Word.

---

## Bước 10 — Update TOC lần cuối + Export PDF

Sau khi đã làm xong các bước trên:

1. **Cmd+A → F9** (Update Fields). TOC update đầy đủ.
2. Verify trên TOC:
   - Front matter (LỜI CAM ĐOAN, LỜI CẢM ƠN, MỤC LỤC, các DANH MỤC nếu có): Roman i, ii, iii…
   - MỞ ĐẦU: Arabic 1.
   - CHƯƠNG 1 → CHƯƠNG 7: Arabic liên tục.
   - Phụ lục A/B/C: sau Tài liệu tham khảo.
3. Kiểm tra heading numbering:
   - CHƯƠNG 1: GIỚI THIỆU
   - CHƯƠNG 2: KHẢO SÁT NGHIỆP VỤ
   - CHƯƠNG 3: PHÂN TÍCH HỆ THỐNG (có mục 3.4. Thiết kế API + 3 mục con)
   - CHƯƠNG 4: PHÂN TÍCH THIẾT KẾ HỆ THỐNG
   - CHƯƠNG 5: HƯỚNG DẪN CÀI ĐẶT
   - CHƯƠNG 6: KIỂM THỬ HỆ THỐNG ← mới
   - CHƯƠNG 7: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN ← đã đổi từ CHƯƠNG 6
4. **File → Save as → File Format: PDF** → lưu thành `Bao-cao-DACN-v2.pdf`.
5. Mở PDF → đếm trang. Mục tiêu ~100 trang (cho phép 90-110).

---

## Bước 11 (TÙY CHỌN) — Áp dụng auto-numbering "Chương 1:" tự động

Hiện nay heading vẫn dùng literal text "CHƯƠNG 1:", "CHƯƠNG 2:" (Claude không strip vì rủi ro phá XML). Nếu bạn muốn dùng auto-numbering (sau này thêm/xoá chương sẽ tự renumber), làm các bước sau:

### 11a. Strip literal "CHƯƠNG N: " prefix khỏi 7 chương

Cách thủ công an toàn:
1. Click vào heading "CHƯƠNG 1: GIỚI THIỆU" → đặt con trỏ ở ĐẦU dòng.
2. Bôi đen "CHƯƠNG 1: " (bao gồm dấu hai chấm và khoảng trắng).
3. Bấm Delete. Heading còn lại "GIỚI THIỆU".
4. Lặp cho CHƯƠNG 2, 3, 4, 5, 6 (Kiểm thử), 7 (Kết luận).

### 11b. Apply Multilevel List "Chương %1:" cho Heading 1/2/3

Claude đã thêm định nghĩa numbering id=110 vào `numbering.xml`. Để áp dụng:

1. Click vào một Heading 1 (vd: GIỚI THIỆU sau khi đã strip prefix).
2. **Home → Multilevel List (icon list with numbers + indents)** → ở section **List Library**, scroll xuống và tìm list bắt đầu bằng "Chương 1:". Nếu không thấy → **Define New List Style…**
3. Hoặc **Home → Multilevel List → Define New Multilevel List…** → tạo manual:
   - Level 1: Number format `Chương 1:`, Style `Heading 1`
   - Level 2: Number format `1.1.`, Style `Heading 2`
   - Level 3: Number format `1.1.1.`, Style `Heading 3`

Sau khi apply:
- Heading 1 hiển thị tự động "Chương 1: GIỚI THIỆU", "Chương 2: …" (Word tự đánh số).
- Heading 2/3 cũng tự đánh số "1.1.", "1.1.1.".

> **Cảnh báo:** Bước 11 phức tạp và dễ phá layout. Khuyến nghị bỏ qua nếu bạn không quen Word Multilevel List. Giữ literal "CHƯƠNG 1:" cũng được giảng viên chấp nhận vì hình thức hiển thị giống nhau.

---

## Troubleshooting

### TOC hiển thị "Error! Bookmark not defined"
- Right-click TOC → **Update Field** → **Update entire table**.
- Nếu vẫn lỗi: **References → Table of Contents → Custom Table of Contents…** → click OK để re-generate.

### Heading mới (CHƯƠNG 6 Kiểm thử) không xuất hiện trong TOC
- TOC default chỉ lấy Heading 1-3. Verify heading mới đang dùng style Heading 1 (click vào đó, xem **Home → Styles → highlight**).
- Update TOC bằng F9.

### Page number bị restart sai chỗ
- Bật ¶ (Cmd+8) → tìm `:::Section Break:::` → verify đúng chỗ.
- Section break sai chỗ: đặt con trỏ → Delete dòng `:::Section Break:::`. Tạo lại ở đúng chỗ: **Layout → Breaks → Section Break - Next Page**.
- Chọn section → **Insert → Page Numbers → Format Page Numbers** → set Format và Start at đúng.

### Word for Mac báo "Document is too large to display all changes"
- File 30MB là chấp nhận được nhưng có thể chậm. Đóng các app khác. Xoá các image không dùng.

### File mở báo lỗi nghiêm trọng, không recover được
- **Rollback** từ backup:
  ```bash
  cp /Users/mista/src/linea-accessorize-jewelry/my-word-report/backup/Bao-cao-DACN.ORIG.docx \
     /Users/mista/src/linea-accessorize-jewelry/my-word-report/Bao-cao-DACN.docx
  ```
- Báo lại Claude để re-run script với fix.

### Font hiển thị khác sau khi mở
- Mac có thể thiếu font Windows. Vào **Format → Font → Default Font…** → chọn font sẵn có (vd: Times New Roman, Arial).

---

## Rollback hoàn toàn

Nếu muốn quay về file gốc trước khi Claude edit:

```bash
cp /Users/mista/src/linea-accessorize-jewelry/my-word-report/backup/Bao-cao-DACN.ORIG.docx \
   /Users/mista/src/linea-accessorize-jewelry/my-word-report/Bao-cao-DACN.docx
```

Khi đó `Bao-cao-DACN.docx` trở về trạng thái trước Edit.

---

## Tóm lược thứ tự công việc bạn cần làm

1. [ ] Backup verify (`ls backup/`)
2. [ ] Open `Bao-cao-DACN.EDITED.docx` → Save As `Bao-cao-DACN-v2.docx`
3. [ ] Cmd+A → F9 update fields
4. [ ] Verify Roman/Arabic footer
5. [ ] Move MỤC LỤC paragraph trước MỞ ĐẦU
6. [ ] Apply Heading 1 Unnumbered cho các paragraph special (~10 paragraphs)
7. [ ] Cut 39 UC specs từ Chương 2 → paste vào Phụ lục A
8. [ ] Tạo bảng tóm tắt 39 UC trong Chương 2
9. [ ] Fill nội dung Chương 6.1 → 6.5 (Kiểm thử)
10. [ ] Fill nội dung 3.4.1 → 3.4.3 (API design)
11. [ ] Fill Phụ lục B (TC chi tiết)
12. [ ] Fill Phụ lục C (160 endpoint list)
13. [ ] (Optional) Bước 11: auto-numbering
14. [ ] Cmd+A → F9 lần cuối
15. [ ] Export PDF → đếm trang ~100
16. [ ] Submit cho giảng viên

---

**Nếu gặp khó khăn ở bước nào, ghi rõ:**
- Bước số mấy
- Word for Mac báo lỗi gì
- Screenshot nếu được

Báo lại Claude để hỗ trợ tiếp.
