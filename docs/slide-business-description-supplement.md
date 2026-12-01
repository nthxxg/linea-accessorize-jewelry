# Bổ sung phần Mô tả Nghiệp vụ vào Slide DACN

## Context

**Phản hồi của giảng viên:** "Slide trình bày thiếu phần mô tả nghiệp vụ của dự án."

**Vấn đề thực tế:** Slide hiện tại (19 trang) đang nhảy thẳng từ slide khảo sát PNJ (slide 6) sang Business Use-Case Diagram (slide 8) mà **không có bước trung gian mô tả nghiệp vụ của LINEA**. Business UC Diagram là **kết quả mô hình hóa** — nó phải được dẫn dắt từ phần mô tả nghiệp vụ (3 tác nhân, 4 quy trình, biểu mẫu). Khi không có phần này, giảng viên sẽ không hiểu các Use-Case trên sơ đồ "từ đâu ra".

**Mục tiêu:** Chèn 5 slide mới vào ngay sau slide divider "02 — Phân tích thiết kế" (slide 7) và trước slide Business UC Diagram (slide 8), nhằm tạo cầu nối logic: **Khảo sát PNJ → Mô tả nghiệp vụ LINEA → Business UC Diagram → Sequence Diagrams**.

---

## Đã khảo sát

| File | Vai trò | Phần đã đọc |
|---|---|---|
| `my-word-report/Bao-cao-DACN.docx` (đã trích sang txt) | Báo cáo gốc | Mục lục, Chương 2 (2.1–2.4), Chương 3.2.1 |
| `my-word-report/Slide-bao-cao-DACN-A08.pdf` | Slide hiện tại | Toàn bộ 19 slide |

---

## Gap Analysis — Slide thiếu cái gì?

Chương 2 báo cáo Word "**KHẢO SÁT NGHIỆP VỤ**" có 4 mục lớn, **mỗi mục đều là một phần của "mô tả nghiệp vụ"**:

| Mục báo cáo | Nội dung | Slide hiện tại có không? |
|---|---|---|
| **2.1.1** Khảo sát PNJ thực tế | Vị trí cửa hàng, bảng Q&A khảo sát, quy trình bán hàng tại cửa hàng (5 bước), quy trình bán online PNJ (7 bước) | ⚠ Chỉ có 1 sơ đồ tổ chức PNJ rất sơ sài (slide 6) |
| **2.2** Cơ cấu tổ chức LINEA | Giới thiệu LINEA, 3 vai trò + trách nhiệm cụ thể, đặc điểm tổ chức (NV bán hàng kiêm kho) | ❌ **THIẾU HOÀN TOÀN** |
| **2.3** 4 quy trình nghiệp vụ (QT1–QT4) | Mỗi quy trình mô tả bằng **văn bản** chi tiết: tác nhân + 5–7 bước | ❌ Slide chỉ có Sequence Diagram (kỹ thuật) — **thiếu mô tả bằng lời** |
| **2.4** 8 biểu mẫu nghiệp vụ | Phiếu đặt hàng, hóa đơn, GRN, phiếu đổi trả, phiếu hoàn tiền, phiếu kiểm kho, báo cáo doanh thu… | ❌ **THIẾU HOÀN TOÀN** |

**Kết luận:** Slide đang **bỏ qua 75% nội dung Chương 2 báo cáo** — đó chính là phần "mô tả nghiệp vụ" mà giảng viên đang yêu cầu.

---

## Phương án — Chèn 5 slide bổ sung

**Vị trí chèn:** Giữa slide 7 (divider "02 — Phân tích thiết kế") và slide 8 (Business Use Case Diagram). Sau khi bổ sung, deck sẽ là 24 slide.

```
... slide 7  (divider "02 — Phân tích thiết kế")
    slide 7a (MỚI) — Doanh nghiệp đề tài LINEA
    slide 7b (MỚI) — 3 tác nhân nghiệp vụ & trách nhiệm
    slide 7c (MỚI) — Quy trình QT1 Đặt hàng + QT2 Nhập hàng
    slide 7d (MỚI) — Quy trình QT3 Xử lý đơn + QT4 Đổi trả
    slide 7e (MỚI) — Biểu mẫu nghiệp vụ + cầu nối UC
    slide 8  (Business Use Case Diagram) ← đã có
...
```

---

### Slide 7a — Doanh nghiệp đề tài: LINEA

**Tiêu đề:** Doanh nghiệp đề tài — LINEA

**Layout gợi ý:** 2 cột (cột trái text mô tả, cột phải sidebar "Key facts" giống slide 5 hiện tại)

**Nội dung cột trái (paste vào slide):**

> **LINEA** là mô hình cửa hàng phụ kiện trang sức online được xây dựng dựa trên kết quả khảo sát thực tế tại PNJ.
>
> - **Lĩnh vực kinh doanh:** Bán lẻ trang sức nữ — nhẫn, vòng tay, dây chuyền, bông tai.
> - **Quy mô:** Cửa hàng vừa và nhỏ, tập trung kênh online.
> - **Mô hình vận hành:** Khách hàng đặt hàng trực tuyến → nhân viên xử lý đơn tại cửa hàng → bàn giao cho đơn vị vận chuyển.
> - **Đặc điểm tổ chức:** Nhân viên bán hàng **kiêm cả nghiệp vụ kho** (nhập hàng, kiểm kho, xuất kho) — không có bộ phận kho riêng. Toàn bộ thao tác kho thực hiện qua hệ thống phần mềm.

**Sidebar (cột phải) — "Key facts":**

- Đối tượng khách hàng: Nữ 18–45 tuổi
- 4 nhóm sản phẩm: nhẫn / vòng tay / dây chuyền / bông tai
- 3 vai trò trong hệ thống: Khách hàng / Nhân viên / Giám đốc
- 2 phương thức thanh toán: COD / VNPay
- Chính sách đổi trả: 7 ngày kể từ khi nhận hàng

---

### Slide 7b — 3 tác nhân nghiệp vụ & trách nhiệm

**Tiêu đề:** Tác nhân nghiệp vụ & trách nhiệm

**Layout gợi ý:** 3 cột song song (giống slide 16 "Ba nhóm người dùng" hiện tại nhưng chi tiết hơn về trách nhiệm)

**Nội dung 3 cột:**

| 👑 **Giám đốc / Admin** | 🧑‍💼 **Nhân viên bán hàng** | 🛍️ **Khách hàng** |
|---|---|---|
| Phân quyền: **Toàn quyền** | Phân quyền: **Vận hành** | Phân quyền: **Mua sắm** |
| • Phê duyệt sản phẩm mới do NV thêm | • Tiếp nhận và xử lý đơn hàng | • Duyệt và tìm kiếm sản phẩm |
| • Quản lý tài khoản nhân viên (CRUD, gán role) | • Cập nhật trạng thái giao hàng | • Đặt hàng + thanh toán online (COD/VNPay) |
| • Quản lý nhà cung cấp | • Tạo và xác nhận phiếu nhập kho (GRN) | • Theo dõi trạng thái đơn hàng |
| • Xem báo cáo doanh thu & tồn kho | • Kiểm tra & cập nhật tồn kho | • Đánh giá sản phẩm sau khi nhận |
| • Quản lý khuyến mãi & voucher | • Xử lý yêu cầu đổi trả của khách | • Gửi yêu cầu đổi trả trong 7 ngày |

**Box nhấn mạnh phía dưới (highlight box):**

> **Đặc điểm tổ chức:** Nhân viên bán hàng đồng thời đảm nhiệm vai trò thủ kho — một người thực hiện nhiều bước trong dòng nghiệp vụ (xử lý đơn + nhập kho + xuất kho + đổi trả). Điều này ảnh hưởng đến cách phân quyền và thiết kế Use-Case ở slide kế tiếp.

---

### Slide 7c — Quy trình QT1 Đặt hàng + QT2 Nhập hàng

**Tiêu đề:** Quy trình nghiệp vụ (1/2) — Đặt hàng & Nhập hàng

**Layout gợi ý:** 2 cột song song, mỗi cột là 1 quy trình với danh sách bước đánh số

**Cột trái — QT1: Đặt hàng online**

> **Tác nhân:** Khách hàng · Hệ thống · VNPay
>
> 1. **Duyệt & chọn sản phẩm** — Khách chọn biến thể (size, chất liệu); hệ thống kiểm tra tồn kho real-time.
> 2. **Quản lý giỏ hàng** — Điều chỉnh số lượng hoặc xóa sản phẩm.
> 3. **Áp mã giảm giá** *(tùy chọn)* — Hệ thống kiểm tra hiệu lực voucher.
> 4. **Nhập địa chỉ giao hàng** — Tính phí vận chuyển tự động.
> 5. **Chọn phương thức thanh toán** — COD (tạo đơn ngay, status PENDING) hoặc VNPay (chuyển sang cổng → IPN callback).
> 6. **Tạo đơn hàng** — Hệ thống sinh mã `ORD-YYYYMMDD-XXX`, snapshot thông tin SP, trừ tồn kho, gửi email xác nhận.

**Cột phải — QT2: Nhập hàng từ NCC**

> **Tác nhân:** Nhân viên bán hàng · Nhà cung cấp
>
> 1. **Kiểm tra tồn kho** — Xem cảnh báo "Sắp hết hàng" (dưới `minStockLevel`).
> 2. **Xác định nhu cầu nhập** — Chọn NCC từ danh sách đã đăng ký.
> 3. **Lập phiếu GRN (DRAFT)** — Nhập danh sách SP, biến thể, số lượng, đơn giá nhập.
> 4. **Nhận & kiểm tra hàng** — Đúng số lượng/chất lượng → tiếp bước 5; sai lệch → ghi chú + liên hệ NCC.
> 5. **Xác nhận GRN** — Trạng thái `DRAFT → CONFIRMED`; hệ thống tự tạo `InventoryTransaction` (type IN) + cộng tồn kho.

---

### Slide 7d — Quy trình QT3 Xử lý đơn + QT4 Đổi trả

**Tiêu đề:** Quy trình nghiệp vụ (2/2) — Xử lý đơn & Đổi trả

**Layout gợi ý:** 2 cột song song

**Cột trái — QT3: Xử lý đơn & Giao hàng**

> **Tác nhân:** Nhân viên · Đơn vị vận chuyển · Khách hàng
>
> 1. **Tiếp nhận đơn mới (PENDING)** — Nhận thông báo qua admin panel.
> 2. **Xác minh thanh toán** — VNPay phải có `PaymentStatus = PAID`; COD bỏ qua bước này.
> 3. **Xác nhận đơn → CONFIRMED** — Ghi vào `OrderStatusHistory`, gửi thông báo KH.
> 4. **Đóng gói (PACKAGING)** — Lấy hàng từ kho, kiểm tra biến thể, đóng gói, dán nhãn.
> 5. **Bàn giao ĐVVC → SHIPPING** — Nhập `trackingNumber` vào hệ thống.
> 6. **Hoàn tất → DELIVERED** — Cập nhật trạng thái khi ĐVVC giao thành công.

**Cột phải — QT4: Đổi trả & Hoàn tiền**

> **Tác nhân:** Khách hàng · Hệ thống · Nhân viên
>
> **Điều kiện:** ≤ 7 ngày từ ngày nhận · còn nguyên nhãn mác · có hóa đơn · lý do hợp lệ (lỗi SX/giao sai)
>
> 1. **KH gửi yêu cầu đổi trả** — Upload ảnh bằng chứng; hệ thống tạo `ReturnRequest` (PENDING).
> 2. **NV xem xét** — Hợp lệ → APPROVED + hướng dẫn gửi trả; không hợp lệ → REJECTED + lý do.
> 3. **KH gửi sản phẩm trả về** — Đóng gói theo hướng dẫn.
> 4. **NV nhận & kiểm hàng** — Còn tốt → nhập lại kho (`InventoryTransaction` type `RETURN_ADD`); hỏng nặng → ghi nhận lỗi.
> 5. **Hoàn tiền** — VNPay: hoàn qua cổng / COD: chuyển khoản ngân hàng → status `COMPLETED`.

---

### Slide 7e — Biểu mẫu nghiệp vụ & Cầu nối sang Business UC

**Tiêu đề:** Biểu mẫu nghiệp vụ chính

**Layout gợi ý:** Bảng 3 cột ở giữa, dưới cùng là 1 dòng bridge nổi bật dẫn sang slide UC kế tiếp

**Bảng (nội dung paste vào slide):**

| # | Biểu mẫu | Quy trình liên quan |
|---|---|---|
| 1 | Phiếu đặt hàng (Order) — snapshot thông tin tại thời điểm đặt | QT1 |
| 2 | Hóa đơn bán hàng (Invoice) — căn cứ bảo hành / đổi trả | QT1, QT3 |
| 3 | Phiếu nhập kho — GRN (Goods Receipt Note) | QT2 |
| 4 | Phiếu yêu cầu đổi trả (ReturnRequest) | QT4 |
| 5 | Phiếu hoàn tiền (Refund Note) | QT4 |
| 6 | Phiếu kiểm kho (Inventory Report) | QT2 |
| 7 | Báo cáo doanh thu (Revenue Report) | — (Admin) |

**Dòng bridge nổi bật (đặt to ở cuối slide, dùng để chuyển sang slide 8):**

> **3 tác nhân × 4 quy trình → trích xuất 13 Use-Case nghiệp vụ ⟶ Business Use-Case Diagram (slide kế tiếp)**

Dòng này giúp giảng viên hiểu **lý do** Business UC Diagram có đúng 3 actor và đúng các UC như trên slide 8 — chúng được dẫn xuất trực tiếp từ phần mô tả nghiệp vụ vừa trình bày.

---

## Tóm tắt thay đổi

| Slide # cũ | Slide # mới | Nội dung |
|---|---|---|
| 1–7 | 1–7 | Giữ nguyên (Bìa → Mục lục → Section 01 → Divider 02) |
| — | **8** | **MỚI** — Doanh nghiệp đề tài LINEA |
| — | **9** | **MỚI** — 3 tác nhân nghiệp vụ & trách nhiệm |
| — | **10** | **MỚI** — QT1 + QT2 |
| — | **11** | **MỚI** — QT3 + QT4 |
| — | **12** | **MỚI** — Biểu mẫu + bridge UC |
| 8 | 13 | Business Use Case Diagram (dời xuống) |
| 9–19 | 14–24 | Phần còn lại dời xuống tương ứng |

Tổng: **19 slide → 24 slide**.

---

## Verification — Cách kiểm tra sau khi bổ sung

1. **Logic chuyển slide:** Đọc thử từ slide 7 (divider 02) → 7a → 7b → 7c → 7d → 7e → 8 (Business UC). Phải thấy mạch chuyện rõ ràng: *giới thiệu DN → ai làm gì → làm như thế nào → biểu mẫu gì → suy ra UC nào.*
2. **Đối chiếu với báo cáo Word:** Mở `my-word-report/Bao-cao-DACN.docx`, đối chiếu nội dung từng slide bổ sung với mục 2.1.1, 2.2, 2.3.1–2.3.4, 2.4 — đảm bảo không sai lệch.
3. **Test trình bày bằng lời:** Tập nói thử mỗi slide trong 60–90 giây. Tổng phần bổ sung ~ 5–7 phút trình bày, vừa với thời lượng bảo vệ.
4. **Hỏi giảng viên xác nhận:** Sau khi bổ sung, gửi lại slide cho thầy duyệt phần "mô tả nghiệp vụ" trước buổi báo cáo chính thức.

---

## Files đã đọc khi soạn tài liệu

- `my-word-report/Bao-cao-DACN.docx` — toàn bộ Chương 2 + 3.2.1
- `my-word-report/Slide-bao-cao-DACN-A08.pdf` — toàn bộ 19 slide
