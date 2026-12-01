# Prompt sinh Sequence Diagram cho mermaid.ai — QT3: Xử lý đơn hàng & giao hàng

> Copy toàn bộ nội dung từ phần `## Prompt bắt đầu từ đây ↓↓↓` xuống dưới rồi paste vào **mermaid.ai**.
> File này tương ứng với activity diagram **QT3 — Xử lý đơn hàng & giao hàng** (file XML: `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT3-Xu-ly-don-hang-giao-hang.drawio.xml`).

---

## Prompt bắt đầu từ đây ↓↓↓

Hãy tạo cho tôi một **sequence diagram bằng Mermaid syntax** (dùng cú pháp `sequenceDiagram`).
**Toàn bộ label, tên participant và note phải bằng tiếng Việt có dấu đầy đủ**. Chỉ giữ tiếng Anh cho các tên trạng thái (enum trong hệ thống) như `CONFIRMED`, `CANCELLED`, `DELIVERED`, vì đó là tên cố định trong database.

### Bối cảnh

Đây là quy trình **xử lý đơn hàng & giao hàng** (giai đoạn sau khi khách hàng đã đặt hàng thành công trên web). Nhân viên cửa hàng nhận đơn mới từ hệ thống, kiểm tra thông tin & thanh toán, chuẩn bị hàng và đóng gói. Sau đó bàn giao cho đơn vị vận chuyển (ĐVVC) đi giao tới khách hàng. Khi giao thành công và khách ký biên lai, hệ thống cập nhật trạng thái `DELIVERED`.

### Participants (giữ đúng thứ tự trái → phải)

1. `HT` — **Hệ thống** (website + backend + database)
2. `NV` — **Nhân viên cửa hàng** (xử lý đơn, đóng gói, bàn giao)
3. `DVVC` — **Đơn vị vận chuyển** (đối tác giao hàng, ví dụ GHTK / GHN / shipper nội bộ)
4. `KH` — **Khách hàng** (người nhận hàng cuối cùng)

### Flow chính (happy path — giao hàng thành công ngay lần đầu)

1. `HT → NV`: Thông báo có đơn hàng mới (đẩy notification / hiện badge trên dashboard)
2. `NV → HT`: Mở chi tiết đơn hàng
3. `HT → NV`: Hiển thị thông tin đơn (sản phẩm, giá, địa chỉ giao, phương thức thanh toán)
4. `NV → NV`: Xác nhận thông tin đơn hàng hợp lệ
5. `NV → HT`: Xác nhận đơn (cập nhật trạng thái = `CONFIRMED`)
6. `NV → NV`: Chuẩn bị hàng theo đơn (lấy hàng từ kho)
7. `NV → NV`: Đóng gói sản phẩm, in phiếu xuất kho kèm trong gói hàng
8. `NV → DVVC`: Bàn giao gói hàng cho đơn vị vận chuyển
9. `DVVC → KH`: Giao hàng tới địa chỉ khách
10. `KH → DVVC`: Nhận hàng & ký biên lai giao hàng
11. `DVVC → HT`: Báo giao hàng thành công (qua app / hệ thống đối tác)
12. `HT → HT`: Cập nhật trạng thái đơn hàng = `DELIVERED`
13. `HT → KH`: Gửi email thông báo đơn đã giao thành công

### Alt / Loop blocks (BẮT BUỘC phải có đầy đủ trong diagram)

- **alt "Thanh toán hợp lệ?"** — chèn ngay sau bước 4 (NV xác nhận thông tin):
  - Nhánh **Có**: tiếp tục bước 5 trở đi
  - Nhánh **Không**:
    - `NV → HT`: Hủy đơn hàng (cập nhật trạng thái = `CANCELLED`)
    - `HT → KH`: Gửi email/thông báo hủy đơn cho khách hàng
    - Kết thúc (end)

- **loop "Cho đến khi giao thành công"** — bao quanh bước 9, 10 và alt bên dưới:
  - Bên trong loop có **alt "Giao thành công?"**:
    - Nhánh **Có**: thoát loop, đi tiếp đến bước 11
    - Nhánh **Không**:
      - `DVVC → KH`: Liên hệ khách hàng (gọi điện) để hẹn lại lịch
      - `DVVC → DVVC`: Giao lại vào ngày khác
      - Quay lại đầu loop — thử giao lại

### Notes (BẮT BUỘC phải có)

- `Note over NV`: "Phiếu xuất kho được in từ hệ thống khi đóng gói, kèm trong gói hàng để khách đối chiếu khi nhận"
- `Note over KH, DVVC`: "Biên lai giao hàng có chữ ký xác nhận của khách hàng — là bằng chứng pháp lý giao nhận"
- `Note over HT`: "Trạng thái đơn hàng lifecycle: PENDING → CONFIRMED → DELIVERED (hoặc CANCELLED nếu thanh toán không hợp lệ)"
- `Note over DVVC`: "Trường hợp giao thất bại nhiều lần (thường 3 lần) phải hoàn hàng về kho và liên hệ NV xử lý"

### Yêu cầu output

- Dùng cú pháp `sequenceDiagram` của Mermaid.
- Bắt đầu bằng `autonumber` để đánh số bước tự động.
- Dùng `alt / else / end` cho nhánh "Thanh toán hợp lệ?" và "Giao thành công?".
- Dùng `loop / end` để bao quanh quá trình giao hàng (vì có thể giao thất bại + giao lại nhiều lần).
- Dùng `Note over X: ...` hoặc `Note over X, Y: ...` cho các ghi chú liệt kê ở trên.
- Diagram phải đầy đủ cả happy path và tất cả nhánh rẽ (KHÔNG được lược bỏ nhánh hủy đơn hay giao thất bại).
- KHÔNG dùng từ tiếng Anh trong label (trừ tên trạng thái như `CONFIRMED`, `CANCELLED`, `DELIVERED`, `PENDING`).

Vui lòng xuất ra **chỉ duy nhất một code block mermaid** chứa sequence diagram hoàn chỉnh, sẵn sàng render được.
