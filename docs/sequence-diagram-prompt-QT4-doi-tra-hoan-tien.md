# Prompt sinh Sequence Diagram cho mermaid.ai — QT4: Đổi trả / Hoàn tiền

> Copy toàn bộ nội dung từ phần `## Prompt bắt đầu từ đây ↓↓↓` xuống dưới rồi paste vào **mermaid.ai**.
> File này tương ứng với activity diagram **QT4 — Đổi trả / Hoàn tiền** (file XML: `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT4-Doi-tra-hoan-tien.drawio.xml`).

---

## Prompt bắt đầu từ đây ↓↓↓

Hãy tạo cho tôi một **sequence diagram bằng Mermaid syntax** (dùng cú pháp `sequenceDiagram`).
**Toàn bộ label, tên participant và note phải bằng tiếng Việt có dấu đầy đủ**. Chỉ giữ tiếng Anh cho các tên trạng thái (enum trong hệ thống) như `DELIVERED`, `PENDING`, `APPROVED`, `REJECTED`, `REFUND_PROCESSING`, `COMPLETED`, vì đó là tên cố định trong database.

### Bối cảnh

Đây là quy trình **đổi trả & hoàn tiền** trong một hệ thống thương mại điện tử bán trang sức (Linea Jewelry). Khách hàng có thể yêu cầu đổi trả trong vòng **7 ngày** kể từ khi nhận hàng (đơn hàng đã `DELIVERED`). Hệ thống kiểm tra thời hạn, tạo yêu cầu (ReturnRequest), nhân viên xem xét và quyết định phê duyệt hay từ chối. Nếu duyệt, khách gửi hàng về, nhân viên kiểm tra và xử lý hoàn tiền cho khách.

### Participants (giữ đúng thứ tự trái → phải)

1. `KH` — **Khách hàng** (người yêu cầu đổi trả)
2. `HT` — **Hệ thống** (website + backend + database)
3. `NV` — **Nhân viên CSKH** (chăm sóc khách hàng, xét duyệt yêu cầu đổi trả)

### Flow chính (happy path — yêu cầu được phê duyệt và hoàn tiền thành công)

1. `KH → HT`: Đăng nhập và vào chi tiết đơn hàng có trạng thái `DELIVERED`
2. `KH → HT`: Nhấn nút "Yêu cầu đổi trả"
3. `HT → HT`: Kiểm tra thời hạn đổi trả (so sánh ngày `DELIVERED` với ngày hiện tại)
4. `HT → KH`: Hiển thị form đổi trả
5. `KH → HT`: Chọn sản phẩm cần đổi/trả, nhập lý do, mô tả chi tiết, tải ảnh bằng chứng
6. `KH → HT`: Nhấn "Gửi yêu cầu"
7. `HT → HT`: Tạo ReturnRequest (status = `PENDING`)
8. `HT → HT`: Lưu yêu cầu vào CSDL
9. `HT → NV`: Gửi thông báo có yêu cầu đổi trả mới
10. `NV → HT`: Mở yêu cầu, xem xét lý do, ảnh bằng chứng, đơn gốc
11. `NV → HT`: Phê duyệt yêu cầu (status = `APPROVED`)
12. `HT → KH`: Gửi email hướng dẫn gửi hàng trả về (kèm địa chỉ kho, mã ReturnRequest)
13. `KH → NV`: Gửi hàng trả về theo địa chỉ
14. `NV → NV`: Nhận hàng, kiểm tra tình trạng thực tế (đúng SP, còn nguyên vẹn?)
15. `NV → HT`: Nhập số tiền hoàn (refundAmount), chọn phương thức hoàn tiền
16. `HT → HT`: Cập nhật ReturnRequest = `REFUND_PROCESSING`
17. `NV → KH`: Xử lý hoàn tiền (chuyển khoản / hoàn về thẻ qua VNPAY)
18. `NV → HT`: Xác nhận đã hoàn tiền xong
19. `HT → HT`: Cập nhật ReturnRequest = `COMPLETED`, lưu vào CSDL
20. `HT → KH`: Gửi email thông báo hoàn tiền thành công

### Alt blocks (BẮT BUỘC phải có đầy đủ trong diagram)

- **alt "Đơn hàng ≤ 7 ngày kể từ DELIVERED?"** — chèn ngay sau bước 3 (kiểm tra thời hạn):
  - Nhánh **Có**: tiếp tục bước 4 trở đi
  - Nhánh **Không**:
    - `HT → KH`: Thông báo "Đã hết hạn đổi trả (quá 7 ngày)"
    - Kết thúc (end)

- **alt "Nhân viên có phê duyệt yêu cầu?"** — chèn ngay sau bước 10 (NV xem xét):
  - Nhánh **Có**: tiếp tục bước 11 trở đi (phê duyệt, gửi email hướng dẫn, ...)
  - Nhánh **Không**:
    - `NV → HT`: Nhập lý do từ chối
    - `HT → HT`: Cập nhật ReturnRequest = `REJECTED`
    - `HT → KH`: Gửi email thông báo yêu cầu bị từ chối kèm lý do
    - Kết thúc (end)

### Notes (BẮT BUỘC phải có)

- `Note over HT`: "ReturnRequest có lifecycle: PENDING → APPROVED (hoặc REJECTED) → REFUND_PROCESSING → COMPLETED"
- `Note over HT`: "Quy định thời hạn đổi trả là 7 ngày kể từ ngày đơn DELIVERED — quá hạn hệ thống tự động từ chối"
- `Note over NV`: "Nhân viên CSKH phải kiểm tra hàng thực tế trước khi nhập refundAmount — tránh trường hợp khách gửi nhầm hoặc hàng đã hỏng do khách"
- `Note over KH, NV`: "Phương thức hoàn tiền có thể là: chuyển khoản ngân hàng, hoàn về thẻ qua VNPAY, hoặc credit vào ví của khách (tùy yêu cầu của khách)"

### Yêu cầu output

- Dùng cú pháp `sequenceDiagram` của Mermaid.
- Bắt đầu bằng `autonumber` để đánh số bước tự động.
- Dùng `alt / else / end` cho cả 2 nhánh: "Đơn hàng ≤ 7 ngày?" và "Nhân viên phê duyệt?".
- Dùng `Note over X: ...` hoặc `Note over X, Y: ...` cho các ghi chú liệt kê ở trên.
- Diagram phải đầy đủ cả happy path và tất cả nhánh rẽ (KHÔNG được lược bỏ nhánh "hết hạn" hay "bị từ chối").
- KHÔNG dùng từ tiếng Anh trong label (trừ tên trạng thái như `DELIVERED`, `PENDING`, `APPROVED`, `REJECTED`, `REFUND_PROCESSING`, `COMPLETED`).

Vui lòng xuất ra **chỉ duy nhất một code block mermaid** chứa sequence diagram hoàn chỉnh, sẵn sàng render được.
