# Prompt sinh Sequence Diagram cho mermaid.ai — QT2: Nhập hàng từ Nhà cung cấp

> Copy toàn bộ nội dung từ phần `## Prompt bắt đầu từ đây ↓↓↓` xuống dưới rồi paste vào **mermaid.ai**.
> File này tương ứng với activity diagram **QT2 — Nhập hàng từ NCC** (file XML: `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT2-Nhap-hang-tu-NCC.drawio.xml`).

---

## Prompt bắt đầu từ đây ↓↓↓

Hãy tạo cho tôi một **sequence diagram bằng Mermaid syntax** (dùng cú pháp `sequenceDiagram`).
**Toàn bộ label, tên participant và note phải bằng tiếng Việt có dấu đầy đủ**. Chỉ giữ tiếng Anh cho các tên trạng thái (enum trong hệ thống) như `DRAFT`, `CONFIRMED`, `IN`, vì đó là tên cố định trong database.

### Bối cảnh

Đây là quy trình **nhập hàng từ Nhà cung cấp (NCC)** trong hệ thống quản lý kho của một cửa hàng trang sức (Linea Jewelry). Khi hàng sắp hết, nhân viên kho tạo phiếu nhập kho (GRN — Goods Receipt Note) trên hệ thống, liên hệ NCC để đặt hàng. NCC giao hàng, nhân viên kiểm tra số lượng và chất lượng trước khi xác nhận nhập kho. Hệ thống ghi nhận giao dịch tồn kho (InventoryTransaction) và cộng số lượng vào kho.

### Participants (giữ đúng thứ tự trái → phải)

1. `NV` — **Nhân viên kho** (người quản lý kho, thao tác trên hệ thống admin)
2. `HT` — **Hệ thống** (phần mềm quản lý kho + database)
3. `NCC` — **Nhà cung cấp** (đối tác bên ngoài, giao hàng + xuất hóa đơn)

### Flow chính (happy path — nhập hàng thành công ngay lần đầu)

1. `HT → NV`: Hiển thị danh sách tồn kho & cảnh báo các sản phẩm sắp hết hàng
2. `NV → HT`: Tạo phiếu GRN mới (status = `DRAFT`)
3. `HT → HT`: Lưu phiếu GRN vào CSDL với status = `DRAFT`
4. `NV → NCC`: Liên hệ NCC để đặt hàng nhập (gọi điện / email)
5. `NCC → NV`: Xác nhận đơn hàng & chuẩn bị giao
6. `NCC → NV`: Giao hàng kèm hóa đơn NCC
7. `NV → NV`: Nhận hàng, kiểm tra số lượng & chất lượng
8. `NV → HT`: Mở phiếu GRN, nhấn "Xác nhận nhập kho"
9. `HT → HT`: Cập nhật GRN = `CONFIRMED`
10. `HT → HT`: Tạo InventoryTransaction (type = `IN`), cộng stockQuantity của từng sản phẩm
11. `HT → HT`: Lưu tồn kho cập nhật vào CSDL
12. `HT → HT`: Ghi nhận ngày nhập kho thực tế (receivedDate)
13. `HT → NV`: Thông báo nhập kho thành công

### Alt / Loop blocks (BẮT BUỘC phải có đầy đủ trong diagram)

- **alt "Cần nhập thêm?"** — chèn ngay sau bước 1 (HT hiển thị cảnh báo):
  - Nhánh **Có**: tiếp tục bước 2 trở đi
  - Nhánh **Không**:
    - `NV → HT`: Ghi nhận "Không cần nhập thêm"
    - Kết thúc (end)

- **loop "Cho đến khi nhận hàng đúng SL & CL"** — bao quanh bước 6, 7 và alt bên dưới:
  - Bên trong loop có **alt "Đúng số lượng & chất lượng?"**:
    - Nhánh **Có**: thoát loop, đi tiếp đến bước 8
    - Nhánh **Không**:
      - `NV → NV`: Ghi chú sai lệch (thiếu hàng / hàng hỏng / sai mẫu)
      - `NV → NCC`: Liên hệ NCC để xử lý (đổi / bổ sung)
      - Quay lại đầu loop — NCC giao lại hàng

### Notes (BẮT BUỘC phải có)

- `Note over HT`: "GRN có lifecycle 2 trạng thái: DRAFT (khi mới tạo, chờ nhận hàng) → CONFIRMED (khi đã xác nhận nhập kho thực tế)"
- `Note over HT`: "InventoryTransaction là log mọi biến động tồn kho. type=IN cho nhập hàng, type=OUT cho xuất hàng/bán hàng"
- `Note over NV, NCC`: "Việc kiểm tra số lượng + chất lượng phải làm TRƯỚC khi xác nhận GRN — vì khi đã CONFIRMED là tồn kho đã cộng, khó rollback"

### Yêu cầu output

- Dùng cú pháp `sequenceDiagram` của Mermaid.
- Bắt đầu bằng `autonumber` để đánh số bước tự động.
- Dùng `alt / else / end` cho nhánh nhị phân ("Cần nhập thêm?", "Đúng SL & CL?").
- Dùng `loop / end` để bao quanh quá trình giao hàng + kiểm tra (vì NCC có thể phải giao lại nhiều lần).
- Dùng `Note over X: ...` hoặc `Note over X, Y: ...` cho các ghi chú liệt kê ở trên.
- Diagram phải đầy đủ cả happy path và tất cả nhánh rẽ (KHÔNG được lược bỏ nhánh "không cần nhập" hay "kiểm tra sai SL").
- KHÔNG dùng từ tiếng Anh trong label (trừ tên trạng thái như `DRAFT`, `CONFIRMED`, `IN`).

Vui lòng xuất ra **chỉ duy nhất một code block mermaid** chứa sequence diagram hoàn chỉnh, sẵn sàng render được.
