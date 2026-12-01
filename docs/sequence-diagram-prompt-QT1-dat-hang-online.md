# Prompt sinh Sequence Diagram cho mermaid.ai — QT1: Đặt hàng online

> Copy toàn bộ nội dung từ phần `## Prompt bắt đầu từ đây ↓↓↓` xuống dưới rồi paste vào **mermaid.ai**.
> File này tương ứng với activity diagram **QT1 — Đặt hàng online** (file XML: `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT1-Dat-hang-online.drawio.xml`).

---

## Prompt bắt đầu từ đây ↓↓↓

Hãy tạo cho tôi một **sequence diagram bằng Mermaid syntax** (dùng cú pháp `sequenceDiagram`).
**Toàn bộ label, tên participant và note phải bằng tiếng Việt có dấu đầy đủ**. Chỉ giữ tiếng Anh cho các tên trạng thái (enum trong hệ thống) như `PENDING`, `COMPLETED`, vì đó là tên cố định trong database.

### Bối cảnh

Đây là quy trình **đặt hàng online** trong một hệ thống thương mại điện tử bán trang sức (Linea Jewelry). Khách hàng duyệt sản phẩm trên website, thêm vào giỏ hàng và thanh toán. Hệ thống hỗ trợ 2 phương thức thanh toán: **COD** (thanh toán khi nhận hàng) và **VNPAY** (cổng thanh toán trực tuyến). Khi thanh toán VNPAY, hệ thống phải xác minh chữ ký HMAC-SHA512 từ callback để chống giả mạo giao dịch.

### Participants (giữ đúng thứ tự trái → phải)

1. `KH` — **Khách hàng** (người mua, thao tác trên website)
2. `HT` — **Hệ thống** (toàn bộ website + backend + database của Linea Jewelry, gộp lại làm 1 actor)
3. `VNPAY` — **Cổng thanh toán VNPAY** (đối tác bên ngoài)

### Flow chính (happy path — thanh toán VNPAY thành công)

1. `KH → HT`: Xem chi tiết sản phẩm, chọn biến thể (size, chất liệu)
2. `KH → HT`: Thêm sản phẩm vào giỏ hàng
3. `KH → HT`: Nhấn "Tiến hành thanh toán"
4. `HT → KH`: Hiển thị trang Checkout
5. `KH → HT`: Điền thông tin giao hàng (địa chỉ, số điện thoại, người nhận)
6. `HT → HT`: Kiểm tra & tính phí vận chuyển
7. `HT → KH`: Hiển thị tóm tắt đơn hàng (sản phẩm + phí ship + tổng tiền)
8. `KH → HT`: Xác nhận đặt hàng
9. `HT → HT`: Tạo Order + Payment với trạng thái `PENDING`
10. `HT → VNPAY`: Tạo URL thanh toán VNPAY và redirect khách hàng
11. `VNPAY → KH`: Hiển thị trang thanh toán (nhập thẻ / quét QR)
12. `KH → VNPAY`: Nhập thông tin thẻ / quét QR
13. `VNPAY → HT`: Xử lý giao dịch & gọi callback IPN về Hệ thống
14. `HT → HT`: Xác minh chữ ký HMAC-SHA512 của callback
15. `HT → HT`: Cập nhật Payment = `COMPLETED`
16. `HT → HT`: Trừ tồn kho (stockQuantity) của các sản phẩm trong đơn
17. `HT → HT`: Lưu đơn hàng vào CSDL (Order = `CONFIRMED`)
18. `HT → KH`: Gửi email xác nhận đơn hàng

### Alt / Opt / Loop blocks (BẮT BUỘC phải có đầy đủ trong diagram)

- **alt "Đã đăng nhập?"** — chèn ngay sau bước 3 (nhấn Tiến hành thanh toán):
  - Nhánh **Chưa đăng nhập**:
    - `HT → KH`: Hiển thị trang đăng nhập
    - `KH → HT`: Nhập username + mật khẩu
    - `HT → HT`: Xác thực thông tin đăng nhập
  - Nhánh **Đã đăng nhập**: bỏ qua, đi tiếp đến bước 4

- **opt "Áp dụng voucher"** — chèn giữa bước 6 (tính phí ship) và bước 7 (hiển thị tóm tắt):
  - `KH → HT`: Nhập mã voucher
  - `HT → HT`: Kiểm tra mã voucher
  - **alt "Mã hợp lệ?"** lồng bên trong:
    - Nhánh **Có**: `HT → HT`: Tính giảm giá, cập nhật tổng tiền
    - Nhánh **Không**: `HT → KH`: Thông báo "Mã không hợp lệ"; dùng **loop** để cho phép KH nhập lại mã khác

- **alt "Phương thức thanh toán?"** — chèn ngay sau bước 9 (tạo Order PENDING):
  - Nhánh **COD**: bỏ qua bước 10–15 (không cần VNPAY, Payment vẫn `PENDING` chờ giao hàng), đi thẳng đến bước 16 (trừ tồn kho)
  - Nhánh **VNPAY**: thực hiện đầy đủ bước 10–15

- **alt "Thanh toán VNPAY thành công?"** — chèn ngay sau bước 14 (xác minh HMAC):
  - Nhánh **Có**: tiếp tục bước 15–18 (cập nhật COMPLETED → trừ tồn → lưu → email)
  - Nhánh **Không**:
    - `HT → KH`: Thông báo lỗi thanh toán
    - Kết thúc (end) — đơn hàng giữ ở trạng thái `PENDING`, không trừ tồn

### Notes (BẮT BUỘC phải có)

- `Note over HT`: "Trừ tồn kho + Lưu Order + Gửi email là 1 transaction — nếu lỗi giữa chừng phải rollback"
- `Note over HT, VNPAY`: "Callback VNPAY có chứa chữ ký HMAC-SHA512 — Hệ thống phải verify trước khi tin tưởng kết quả"
- `Note over KH`: "Với COD, đơn hàng vẫn được tạo ngay nhưng Payment giữ ở PENDING cho đến khi giao hàng thành công"

### Yêu cầu output

- Dùng cú pháp `sequenceDiagram` của Mermaid.
- Bắt đầu bằng `autonumber` để đánh số bước tự động.
- Dùng `alt / else / end` cho các nhánh nhị phân (Đã đăng nhập?, Mã hợp lệ?, Thanh toán thành công?).
- Dùng `alt / else / end` cho phương thức thanh toán (COD vs VNPAY).
- Dùng `opt / end` cho block "Áp dụng voucher" (vì là tùy chọn).
- Dùng `loop / end` cho việc nhập lại mã voucher khi không hợp lệ.
- Dùng `Note over X: ...` hoặc `Note over X, Y: ...` cho các ghi chú liệt kê ở trên.
- Diagram phải đầy đủ cả happy path và tất cả nhánh rẽ (KHÔNG được lược bỏ nhánh thất bại).
- KHÔNG dùng từ tiếng Anh trong label (trừ tên trạng thái như `PENDING`, `COMPLETED`).

Vui lòng xuất ra **chỉ duy nhất một code block mermaid** chứa sequence diagram hoàn chỉnh, sẵn sàng render được.
