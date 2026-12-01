# Báo cáo DACN — Nội dung bổ sung cuối cùng

> **Mục đích tài liệu:** Đây là phần nội dung **bổ sung** cho file `my-word-report/Bao-cao-DACN copy.docx` trước buổi báo cáo cuối với GVHD ngày 2026-05-25. Tài liệu này tổng hợp toàn bộ thiếu sót giữa codebase hiện tại và báo cáo, kèm nội dung Vietnamese chuẩn đã viết theo đúng style của các Bảng/Hình hiện có trong báo cáo, sẵn sàng copy-paste vào file Word.
>
> **Phạm vi:** Chương 4.2 (Cơ sở dữ liệu) + Chương 4.3.1 (Giao diện website).
>
> **Cách dùng:** Mở Word, đi đến vị trí được chỉ định trong **Section 0 — Bản đồ chèn nội dung**, copy đoạn tương ứng từ tài liệu này dán vào, sau đó cập nhật numbering Bảng/Hình theo Word.

---

## 📋 Section 0 — Bản đồ chèn nội dung

| Vị trí trong báo cáo Word | Nội dung cần chèn (xem trong file này) |
|---------------------------|------------------------------------------|
| Bảng 4.1 (Chương 4.2.2) — sau dòng STT 34 (blog_posts) | → **§1.1** (thêm 2 dòng: vnpay_logs, return_status_history) |
| Chương 4.2.3 — sau Bảng 4.16 (vouchers) | → **§1.4.1** (chèn dòng `isPublic`) |
| Chương 4.2.3 — sau Bảng 4.21 (order_items) | → **§1.4.2** (chèn dòng `productSlug`) |
| Chương 4.2.3 — sau Bảng 4.22 (payments) | → **§1.4.3** + **§1.5** (chèn dòng `refundedAt` + cập nhật enum status) |
| Chương 4.2.3 — sau Bảng 4.35 (blog_posts) — cuối mục | → **§1.2** (Bảng 4.36 vnpay_logs) + **§1.3** (Bảng 4.37 return_status_history) |
| Chương 4.3.1 — sau Hình 4.16 (chi tiết đơn hàng) | → **§2.1** (Hình 4.29 → 4.38 — bổ sung 10 trang storefront) |
| Chương 4.3.1 — sau khi bổ sung §2.1 | → **§2.2** (Hình 4.39 → 4.41 — tách 3 trang con của Tài khoản) |
| Chương 4.3.1 — sau Hình 4.28 (báo cáo & thống kê) | → **§2.3** (Hình 4.43 → 4.50 — bổ sung 8 trang admin) |
| Chương 4.3.1 — cuối mục Admin | → **§2.4** (Hình 4.51 — gộp About/Info) |

**Quy ước numbering mới sau khi cập nhật:**

- **Bảng:** hiện báo cáo dừng ở Bảng 4.35 (blog_posts) → bổ sung **Bảng 4.36 (vnpay_logs)** và **Bảng 4.37 (return_status_history)**.
- **Hình:** hiện báo cáo dừng ở Hình 4.28 → bổ sung Hình 4.29 → Hình 4.51 (tổng cộng 23 hình mới).

**Quy ước style:**
- Bảng chi tiết: 5 cột `STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả` — đồng nhất với Bảng 4.2 → 4.35.
- Đoạn mô tả giao diện: 1 dòng tên giao diện → 1 dòng tên hình → 2-5 câu mô tả ngắn — đồng nhất với mục 4.3.1 hiện có.

---

# 🗄️ Section 1 — Bổ sung cho Chương 4.2 (Cơ sở dữ liệu)

## §1.1. Cập nhật Bảng 4.1 — Danh sách các bảng

> **Vị trí chèn:** Bảng 4.1 hiện có 34 dòng (cuối là `blog_posts`). Thêm 2 dòng dưới đây vào cuối bảng.

| STT | Tên bảng | Mô tả |
|-----|----------|-------|
| 35 | vnpay_logs | Nhật ký giao dịch VNPay — lưu mọi callback IPN/Return-URL từ cổng thanh toán để hỗ trợ kiểm toán và chống gian lận |
| 36 | return_status_history | Lịch sử thay đổi trạng thái yêu cầu đổi trả/hoàn tiền (tương tự `order_status_history` cho đơn hàng) |

---

## §1.2. Bảng mới — `vnpay_logs` (Nhật ký giao dịch VNPay)

> **Vị trí chèn:** Sau Bảng 4.35 (blog_posts) trong Chương 4.2.3.

**Bảng vnpay_logs (Nhật ký giao dịch VNPay)**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|-----|-----------|-----------------------|------|-------|
| 1 | id | text | PK | Mã định danh bản ghi (CUID) |
| 2 | paymentId | text | FK, Null | Mã thanh toán (→ payments.id, SET NULL) — có thể NULL khi không tìm được payment khớp với `vnpTxnRef` |
| 3 | vnpTxnRef | text | Not Null | Mã tham chiếu giao dịch từ VNPay (`vnp_TxnRef`) — định dạng `ORD-YYYYMMDD-XXX-<timestamp>` |
| 4 | vnpTransactionNo | text | Null | Mã giao dịch nội bộ của VNPay (`vnp_TransactionNo`) |
| 5 | vnpResponseCode | text | Null | Mã phản hồi của VNPay (`vnp_ResponseCode`): "00" là thành công, mã khác là thất bại |
| 6 | vnpAmount | text | Null | Số tiền nguyên bản từ VNPay (đơn vị ×100, ví dụ 100.000 VND = "10000000") |
| 7 | rawQuery | jsonb | Not Null | Toàn bộ query string nhận được từ VNPay dạng JSON — dùng cho mục đích kiểm toán |
| 8 | signatureValid | boolean | Not Null | Kết quả xác minh chữ ký HMAC: `true` = hợp lệ, `false` = có dấu hiệu giả mạo |
| 9 | endpoint | enum VNPayLogEndpoint | Not Null | Loại endpoint nhận callback: `IPN` (server-to-server) hoặc `RETURN` (trình duyệt khách quay về) |
| 10 | action | enum VNPayLogAction | Not Null | Hành động đã thực hiện: `MARKED_PAID`, `DUPLICATE`, `AMOUNT_MISMATCH`, `INVALID_SIGNATURE`, `ORDER_NOT_FOUND`, `PAYMENT_FAILED`, `PAID_AFTER_CANCEL`, `DISPLAY_ONLY` |
| 11 | rspCode | text | Null | Mã phản hồi mà hệ thống trả về VNPay (chỉ dùng cho endpoint IPN, ví dụ "00" xác nhận đã ghi nhận) |
| 12 | rspMessage | text | Null | Thông điệp phản hồi đi kèm `rspCode` |
| 13 | createdAt | timestamp | Default(now) | Thời điểm nhận callback |

*Bảng 4.36: Bảng vnpay_logs (Nhật ký giao dịch VNPay)*

**Giải thích các giá trị enum `VNPayLogAction`:**

| Giá trị | Ý nghĩa |
|---------|---------|
| MARKED_PAID | Thanh toán được đánh dấu PAID thành công, đơn hàng tự động chuyển sang CONFIRMED |
| DUPLICATE | IPN bị gửi lại nhiều lần cho cùng một payment đã PAID — hệ thống bỏ qua để tránh ghi đè |
| AMOUNT_MISMATCH | Chữ ký hợp lệ nhưng số tiền VNPay báo không khớp với số tiền trong CSDL — dấu hiệu gian lận |
| INVALID_SIGNATURE | Xác minh HMAC thất bại — request bị giả mạo hoặc sai cấu hình `VNPAY_HASH_SECRET` |
| ORDER_NOT_FOUND | Không tìm thấy payment nào với `vnp_TxnRef` này — có thể do callback gửi đến sai môi trường |
| PAYMENT_FAILED | VNPay báo mã phản hồi khác "00" — payment được chuyển sang FAILED |
| PAID_AFTER_CANCEL | Khách thanh toán **sau khi** đơn hàng đã bị huỷ — cần xử lý hoàn tiền thủ công |
| DISPLAY_ONLY | Endpoint Return-URL chỉ dùng để hiển thị kết quả, không ghi vào CSDL (đã được xử lý bởi IPN) |

---

## §1.3. Bảng mới — `return_status_history` (Lịch sử trạng thái đổi trả)

> **Vị trí chèn:** Ngay sau Bảng 4.36 (vnpay_logs).

**Bảng return_status_history (Lịch sử trạng thái đổi trả)**

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|-----|-----------|-----------------------|------|-------|
| 1 | id | text | PK | Mã định danh bản ghi (CUID) |
| 2 | returnRequestId | text | FK | Mã yêu cầu đổi trả (→ return_requests.id, CASCADE) |
| 3 | fromStatus | enum ReturnStatus | Null | Trạng thái trước đó — NULL nếu là bản ghi khởi tạo lúc khách hàng vừa tạo yêu cầu |
| 4 | toStatus | enum ReturnStatus | Not Null | Trạng thái mới: `PENDING`, `APPROVED`, `REJECTED`, `REFUND_PROCESSING`, `COMPLETED` |
| 5 | note | text | Null | Ghi chú đi kèm khi chuyển trạng thái (ví dụ: lý do từ chối, thông tin chuyển khoản hoàn tiền) |
| 6 | changedBy | text | FK, Null | Mã người thực hiện thay đổi (→ users.id, SET NULL) — NULL nếu hệ thống tự động chuyển |
| 7 | createdAt | timestamp | Default(now) | Thời điểm thay đổi |

*Bảng 4.37: Bảng return_status_history (Lịch sử trạng thái đổi trả)*

**Lý do thiết kế bảng này (cần ghi vào báo cáo nếu hỏi):**
Bảng `return_status_history` được tách riêng khỏi `return_requests` để bảo toàn lịch sử thay đổi trạng thái — nhân viên có thể xem được toàn bộ quá trình xử lý một yêu cầu đổi trả (ai duyệt, ai từ chối, vào lúc nào, lý do gì). Cách thiết kế này song song với `order_status_history` cho đơn hàng, đảm bảo nguyên tắc audit log không bị mất khi cập nhật trạng thái chính.

---

## §1.4. Bổ sung field vào các bảng đã có

### §1.4.1. Bổ sung trường `isPublic` vào Bảng 4.16 — `vouchers`

> **Vị trí chèn:** Chèn dòng sau STT 12 (`isActive`) trong Bảng 4.16.

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|-----|-----------|-----------------------|------|-------|
| 13 (mới) | isPublic | boolean | Default(false) | Phân biệt voucher công khai (`true` — hiển thị trên trang `/uu-dai` để khách hàng tự khám phá) hay voucher ẩn (`false` — chỉ áp dụng khi khách hàng nhập đúng mã, dùng cho chiến dịch riêng) |

*Lưu ý: các trường `createdAt`, `updatedAt` được dồn lùi lại 1 STT.*

---

### §1.4.2. Bổ sung trường `productSlug` vào Bảng 4.21 — `order_items`

> **Vị trí chèn:** Chèn dòng sau STT 5 (`productName`) trong Bảng 4.21.

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|-----|-----------|-----------------------|------|-------|
| 6 (mới) | productSlug | text | Null | Snapshot slug (đường dẫn URL) của sản phẩm tại thời điểm khách đặt hàng — đảm bảo chức năng "Đặt lại đơn" và liên kết "Xem chi tiết sản phẩm" từ trang lịch sử đơn hàng vẫn hoạt động đúng kể cả khi admin đổi tên/slug sản phẩm sau này |

*Lưu ý: các trường còn lại (`productImage` trở đi) được dồn lùi lại 1 STT.*

---

### §1.4.3. Bổ sung trường `refundedAt` vào Bảng 4.22 — `payments`

> **Vị trí chèn:** Chèn dòng sau STT 7 (`paidAt`) trong Bảng 4.22.

| STT | Tên trường | Kiểu dữ liệu và độ dài | Loại | Mô tả |
|-----|-----------|-----------------------|------|-------|
| 8 (mới) | refundedAt | timestamp | Null | Thời điểm giám đốc/nhân viên xác nhận **đã chuyển khoản hoàn tiền** thực tế đến tài khoản khách hàng. Khác với `status = REFUND_PENDING` (đã duyệt yêu cầu hoàn tiền nhưng chưa chuyển khoản) |

*Lưu ý: các trường `createdAt`, `updatedAt` được dồn lùi lại 1 STT.*

---

## §1.5. Cập nhật enum `PaymentStatus` trong Bảng 4.22

> **Vị trí chèn:** Sửa mô tả trường `status` của Bảng 4.22.

**Mô tả cũ (trong báo cáo):**
> status | enum PaymentStatus | Default(PENDING) | Trạng thái: PENDING, PAID, FAILED, REFUNDED

**Mô tả mới (cần sửa thành):**
> status | enum PaymentStatus | Default(PENDING) | Trạng thái: PENDING, PAID, **REFUND_PENDING**, FAILED, REFUNDED

**Giải thích các giá trị enum `PaymentStatus` (thêm vào báo cáo nếu chưa có):**

| Giá trị | Ý nghĩa |
|---------|---------|
| PENDING | Đang chờ thanh toán (đơn vừa tạo, chưa có giao dịch nào) |
| PAID | Đã thanh toán thành công (COD: nhân viên giao hàng xác nhận; VNPay: IPN trả `vnp_ResponseCode = "00"`) |
| REFUND_PENDING | **(MỚI)** Yêu cầu đổi trả đã được duyệt, hệ thống đang chờ giám đốc xác nhận chuyển khoản hoàn tiền cho khách |
| FAILED | Thanh toán thất bại (VNPay báo lỗi, khách huỷ trên cổng thanh toán) |
| REFUNDED | Đã hoàn tiền hoàn tất (giám đốc đã chuyển khoản và xác nhận trong hệ thống — trường `refundedAt` được ghi nhận) |

---

# 🖥️ Section 2 — Bổ sung cho Chương 4.3.1 (Giao diện website)

> **Cách dùng:** Mỗi mục con bên dưới tương ứng với 1 hình giao diện cần bổ sung. Sao chép từng đoạn vào Word, sau đó chụp screenshot từ browser (URL được liệt kê trong Section 4) và chèn vào vị trí `[Hình X.XX]`.

## §2.1. Bổ sung giao diện Storefront (Hình 4.29 → 4.38)

> **Vị trí chèn:** Sau Hình 4.16 (chi tiết đơn hàng) trong mục "Giao diện dành cho người dùng".

### Giao diện trang xác thực email

*Hình 4.29: Giao diện trang xác thực email*

Sau khi khách hàng nhấn vào liên kết trong email xác minh, trình duyệt sẽ mở giao diện này. Hệ thống tự động kiểm tra token và hiển thị một trong ba trạng thái: (1) Xác thực thành công — kèm nút chuyển sang trang đăng nhập, (2) Liên kết đã hết hạn — kèm nút gửi lại email xác minh, (3) Liên kết không hợp lệ — yêu cầu khách kiểm tra lại email đã nhận. Sau khi xác thực thành công, tài khoản được kích hoạt và khách hàng mới được phép đăng nhập.

### Giao diện trang kết quả tìm kiếm

*Hình 4.30: Giao diện trang kết quả tìm kiếm sản phẩm*

Khi khách hàng nhập từ khoá vào ô tìm kiếm ở header (ví dụ: "nhẫn vàng", "vòng bạc"), hệ thống chuyển hướng sang trang này. Giao diện hiển thị danh sách sản phẩm khớp với từ khoá kèm bộ lọc theo danh mục, chất liệu, khoảng giá và sắp xếp theo bán chạy/giá thấp đến cao/mới nhất. Mỗi sản phẩm được hiển thị dạng card với ảnh chính, tên, giá, giá khuyến mãi (nếu có) và nút "Thêm vào giỏ" nhanh. Nếu không có sản phẩm khớp, trang sẽ gợi ý các sản phẩm bán chạy thay thế.

### Giao diện trang danh sách yêu thích

*Hình 4.31: Giao diện trang danh sách yêu thích (wishlist)*

Khách hàng đã đăng nhập có thể nhấn biểu tượng trái tim trên mỗi sản phẩm để thêm vào danh sách yêu thích, và trang này hiển thị toàn bộ sản phẩm đã được lưu. Khách hàng có thể nhanh chóng thêm sản phẩm từ wishlist sang giỏ hàng hoặc xoá khỏi wishlist. Đây là chức năng giữ chân khách hàng, cho phép khách lưu lại các sản phẩm yêu thích để mua sau mà không cần thêm trực tiếp vào giỏ hàng.

### Giao diện trang so sánh sản phẩm

*Hình 4.32: Giao diện trang so sánh sản phẩm*

Khách hàng có thể chọn tối đa 4 sản phẩm cùng danh mục (ví dụ: 4 mẫu nhẫn vàng) để so sánh song song trên cùng một trang. Hệ thống hiển thị bảng so sánh các thuộc tính chính: ảnh, tên, giá, chất liệu, kích thước, đánh giá trung bình. Khách hàng có thể nhanh chóng ra quyết định mua hàng dựa trên việc đối chiếu trực quan giữa các sản phẩm.

### Giao diện trang khuyến mãi

*Hình 4.33: Giao diện trang khuyến mãi*

Trang tổng hợp toàn bộ sản phẩm đang được giảm giá tại thời điểm khách truy cập. Mỗi sản phẩm hiển thị giá gốc bị gạch ngang, giá khuyến mãi và mức phần trăm giảm nổi bật. Khách hàng có thể lọc theo danh mục (nhẫn, vòng tay, dây chuyền, bông tai) và sắp xếp theo mức giảm cao nhất. Đây là kênh marketing chính giúp tăng tỉ lệ chuyển đổi mùa cao điểm.

### Giao diện trang ưu đãi (voucher công khai)

*Hình 4.34: Giao diện trang ưu đãi — danh sách mã giảm giá công khai*

Trang này hiển thị tất cả mã giảm giá đang được giám đốc thiết lập là **công khai** (trường `isPublic = true` trong bảng `vouchers`). Mỗi voucher hiển thị: mã code, mô tả mức giảm (ví dụ "Giảm 10%, tối đa 50.000đ"), điều kiện đơn hàng tối thiểu, ngày hết hạn và nút "Sao chép mã". Voucher không công khai (`isPublic = false`) không xuất hiện ở trang này — chỉ áp dụng khi khách nhập đúng mã ở trang thanh toán. Đây là chức năng kích thích mua hàng, công khai hoá các chiến dịch khuyến mãi của cửa hàng.

### Giao diện trang thông báo

*Hình 4.35: Giao diện trang thông báo*

Trang hiển thị danh sách thông báo trong ứng dụng (in-app notification) của tài khoản hiện tại — bao gồm thông báo về thay đổi trạng thái đơn hàng (xác nhận, đóng gói, giao hàng, giao thành công), thông báo khuyến mãi mới, thông báo về kết quả yêu cầu đổi trả. Mỗi thông báo có dấu hiệu đã đọc/chưa đọc, kèm liên kết dẫn trực tiếp đến trang chi tiết liên quan (ví dụ: nhấn thông báo "Đơn hàng ORD-... đã được giao" sẽ mở chi tiết đơn hàng tương ứng).

### Giao diện trang xác nhận đơn hàng

*Hình 4.36: Giao diện trang xác nhận đơn hàng*

Ngay sau khi khách hoàn tất bước thanh toán (COD) hoặc quay về từ cổng VNPay thành công, hệ thống chuyển hướng đến trang này. Giao diện hiển thị: mã đơn hàng vừa tạo (định dạng `ORD-YYYYMMDD-XXX`), tóm tắt sản phẩm, tổng tiền, địa chỉ giao hàng, phương thức thanh toán và thời gian dự kiến giao. Khách hàng nhận được email xác nhận song song. Trang có liên kết "Tiếp tục mua sắm" và "Theo dõi đơn hàng".

### Giao diện trang kết quả thanh toán VNPay

*Hình 4.37: Giao diện trang kết quả thanh toán VNPay*

Sau khi khách hàng hoàn tất giao dịch trên cổng VNPay, trình duyệt được chuyển về trang này (endpoint Return-URL). Hệ thống xác minh chữ ký HMAC trên query string, đối chiếu với bản ghi giao dịch trong CSDL và hiển thị một trong ba kết quả: (1) Thanh toán thành công — hiển thị mã đơn hàng + nút xem chi tiết, (2) Thanh toán thất bại — hiển thị mã lỗi VNPay và nút thử lại, (3) Chữ ký không hợp lệ — hiển thị cảnh báo bảo mật. Mọi callback đều được ghi vào bảng `vnpay_logs` để hỗ trợ kiểm toán.

### Giao diện trang blog & chi tiết bài viết

*Hình 4.38: Giao diện trang blog (danh sách bài viết) và trang chi tiết bài viết*

Trang blog hiển thị danh sách các bài viết do giám đốc/nhân viên đăng (lưu trong bảng `blog_posts`), được phân loại theo chủ đề (hướng dẫn chọn trang sức, xu hướng thời trang, câu chuyện thương hiệu, chăm sóc trang sức). Mỗi bài hiển thị ảnh bìa, tiêu đề, tóm tắt và ngày xuất bản. Khi nhấn vào bài viết, khách hàng được chuyển đến trang chi tiết hiển thị nội dung HTML đầy đủ và các bài viết liên quan. Blog là kênh content marketing nâng cao SEO và giữ khách quay lại website.

---

## §2.2. Bổ sung giao diện Tài khoản (Hình 4.39 → 4.41)

> **Vị trí chèn:** Bổ sung sau Hình 4.9 (thông tin tài khoản). Hình 4.9 hiện tại nói chung chung — các hình mới tách chi tiết từng trang con.

### Giao diện trang chỉnh sửa hồ sơ cá nhân

*Hình 4.39: Giao diện trang chỉnh sửa hồ sơ cá nhân*

Khách hàng nhập/cập nhật các thông tin: họ, tên, số điện thoại, ảnh đại diện (upload lên Cloudinary). Email và tên đăng nhập không cho phép thay đổi sau khi đã xác thực. Sau khi nhấn "Lưu thay đổi", hệ thống cập nhật bảng `users` và hiển thị thông báo thành công.

### Giao diện trang quản lý sổ địa chỉ giao hàng

*Hình 4.40: Giao diện trang quản lý sổ địa chỉ giao hàng*

Khách hàng có thể lưu **tối đa 10 địa chỉ giao hàng** trong sổ địa chỉ. Mỗi địa chỉ gồm: tên người nhận, số điện thoại, tỉnh/thành phố, quận/huyện, phường/xã, số nhà - tên đường. Khách hàng đánh dấu 1 địa chỉ làm mặc định (sẽ được tự động chọn khi thanh toán). Phần địa chỉ hành chính sử dụng API từ `provinces.open-api.vn` để đảm bảo dữ liệu chính xác và đồng bộ.

### Giao diện trang đổi mật khẩu

*Hình 4.41: Giao diện trang đổi mật khẩu*

Khách hàng nhập mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới. Hệ thống yêu cầu mật khẩu mới đáp ứng các điều kiện: ít nhất 6 ký tự, chứa ít nhất 1 ký tự đặc biệt. Sau khi đổi thành công, hệ thống tự động đăng xuất tất cả các phiên đang hoạt động (xoá toàn bộ `refresh_tokens` của user) để đảm bảo an toàn.

---

## §2.3. Bổ sung giao diện Admin/Người quản lý (Hình 4.43 → 4.50)

> **Vị trí chèn:** Sau Hình 4.28 (báo cáo & thống kê) trong mục "Giao diện dành cho người quản lý".

### Giao diện trang form thêm/sửa sản phẩm

*Hình 4.43: Giao diện trang form thêm/sửa sản phẩm chi tiết*

Tại giao diện này, người quản lý/nhân viên nhập đầy đủ thông tin sản phẩm chia theo các tab:
- **Thông tin chung:** tên sản phẩm, mô tả ngắn, mô tả chi tiết, danh mục, giá bán, giá khuyến mãi, giá vốn, mã SKU, mã vạch, tồn kho, ngưỡng cảnh báo tồn kho thấp.
- **Biến thể:** danh sách chất liệu và kích thước, tự động tạo các biến thể từ tổ hợp chất liệu × kích thước với giá và tồn kho riêng cho từng biến thể.
- **Hình ảnh:** upload nhiều ảnh, gắn ảnh với chất liệu cụ thể (gallery swap khi khách chọn chất liệu), đánh dấu ảnh chính.
- **SEO:** tiêu đề SEO, mô tả SEO.

Nhân viên tạo sản phẩm với trạng thái `PENDING_APPROVAL`, cần được giám đốc duyệt mới hiển thị ngoài website (`ACTIVE`).

### Giao diện trang chi tiết đơn hàng (admin)

*Hình 4.44: Giao diện trang chi tiết đơn hàng phía quản trị*

Khác với danh sách đơn hàng (Hình 4.22) chỉ hiển thị tổng quan, trang này hiển thị toàn bộ chi tiết của một đơn hàng cụ thể, bao gồm: thông tin khách hàng + địa chỉ giao, danh sách sản phẩm với biến thể và giá tại thời điểm mua, thông tin thanh toán (phương thức, trạng thái, mã giao dịch VNPay nếu có), timeline trạng thái đơn (lấy từ bảng `order_status_history`), các yêu cầu đổi trả liên quan. Người quản lý có các thao tác: cập nhật trạng thái đơn, ghi chú nội bộ, in hóa đơn, xử lý hoàn tiền nếu đơn được huỷ.

### Giao diện trang danh sách yêu cầu đổi trả

*Hình 4.45: Giao diện trang danh sách yêu cầu đổi trả*

Trang hiển thị toàn bộ yêu cầu đổi trả từ khách hàng với các bộ lọc: theo trạng thái (`PENDING`, `APPROVED`, `REJECTED`, `REFUND_PROCESSING`, `COMPLETED`), theo khoảng thời gian, theo mã đơn hàng. Mỗi dòng hiển thị: mã yêu cầu, mã đơn hàng gốc, tên khách hàng, lý do trả hàng, ngày tạo, trạng thái hiện tại. Nhân viên có thể nhấn vào từng yêu cầu để xem chi tiết và xử lý.

### Giao diện trang chi tiết yêu cầu đổi trả

*Hình 4.46: Giao diện trang chi tiết yêu cầu đổi trả & duyệt/từ chối*

Trang hiển thị thông tin chi tiết yêu cầu đổi trả: thông tin đơn hàng gốc, sản phẩm cần đổi/trả, lý do khách hàng nhập, **hình ảnh/video bằng chứng** (upload qua Cloudinary), timeline trạng thái (lấy từ bảng `return_status_history`). Nhân viên có 3 lựa chọn xử lý:
- **Duyệt:** chuyển trạng thái sang `APPROVED`, gửi thông báo cho khách kèm hướng dẫn gửi trả sản phẩm.
- **Từ chối:** chuyển sang `REJECTED`, nhập lý do từ chối, gửi thông báo cho khách.
- **Xử lý hoàn tiền:** sau khi đã nhận lại sản phẩm, chuyển sang `REFUND_PROCESSING`, nhập số tiền và phương thức hoàn (VNPay/Chuyển khoản), khi giám đốc xác nhận chuyển khoản thì chuyển sang `COMPLETED`.

### Giao diện trang chi tiết khách hàng

*Hình 4.47: Giao diện trang chi tiết khách hàng*

Khi nhấn vào một khách hàng từ danh sách (Hình 4.23), trang này hiển thị toàn bộ thông tin: thông tin tài khoản, danh sách địa chỉ đã lưu, các chỉ số KPI (tổng số đơn, tổng giá trị mua hàng - LTV/Lifetime Value, số đơn đang xử lý, số đơn đã huỷ), lịch sử đơn hàng đầy đủ kèm trạng thái, danh sách review sản phẩm khách đã viết. Đây là công cụ hỗ trợ chăm sóc khách hàng và phân khúc khách hàng VIP.

### Giao diện trang cài đặt hệ thống

*Hình 4.48: Giao diện trang cài đặt hệ thống*

Người quản lý cấu hình các tham số toàn cục của hệ thống, lưu trong bảng `system_settings` dạng key-value: thông tin cửa hàng (tên, địa chỉ, hotline), cấu hình email SMTP (host, port, user, app password), cấu hình cổng thanh toán VNPay (TMN code, hash secret, IPN-URL, Return-URL), cấu hình Cloudinary, các tham số nghiệp vụ (số ngày cho phép đổi trả, ngưỡng cảnh báo tồn kho mặc định). Mỗi thay đổi được ghi vào `audit_logs`.

### Giao diện trang nhật ký hoạt động

*Hình 4.49: Giao diện trang nhật ký hoạt động (audit log)*

Trang hiển thị danh sách mọi thao tác có thay đổi dữ liệu được thực hiện trong hệ thống bởi nhân viên/quản lý: tạo/sửa/xoá sản phẩm, duyệt/huỷ đơn, duyệt/từ chối phiếu nhập kho, thay đổi cài đặt hệ thống... Mỗi bản ghi gồm: người thực hiện, hành động (`CREATE_PRODUCT`, `CONFIRM_ORDER`, ...), đối tượng tác động, chi tiết JSON, địa chỉ IP và thời gian. Bộ lọc theo người dùng, theo loại hành động, theo khoảng thời gian. Đây là công cụ giúp truy vết và xử lý sự cố khi cần.

### Giao diện trang nhật ký giao dịch VNPay

*Hình 4.50: Giao diện trang nhật ký giao dịch VNPay*

Trang hiển thị mọi callback IPN/Return-URL nhận được từ cổng thanh toán VNPay, lưu trong bảng `vnpay_logs`. Mỗi bản ghi hiển thị: mã giao dịch (`vnpTxnRef`), endpoint (IPN hoặc Return), kết quả xác minh chữ ký (hợp lệ/giả mạo), số tiền, mã phản hồi VNPay, hành động hệ thống đã thực hiện (`MARKED_PAID`, `DUPLICATE`, `AMOUNT_MISMATCH`, ...). Nhân viên có thể xem chi tiết `rawQuery` JSON đầy đủ để debug khi gặp sự cố thanh toán. Đây là cơ chế giúp hệ thống chứng minh tính minh bạch và phát hiện các trường hợp gian lận thanh toán.

---

## §2.4. Bổ sung giao diện các trang thông tin tĩnh (Hình 4.51)

> **Lựa chọn:** Tài liệu này áp dụng phương án A (gộp 9 trang tĩnh thành 1 hình tổng hợp). Nếu cần tách thành 9 mục riêng, xem ghi chú cuối mục.

### Giao diện các trang thông tin tĩnh

*Hình 4.51: Tổng hợp giao diện các trang thông tin tĩnh*

Ngoài các giao diện chức năng chính, hệ thống còn bao gồm các trang nội dung tĩnh nhằm cung cấp thông tin minh bạch cho khách hàng và tăng độ tin cậy thương hiệu:
- **Câu chuyện thương hiệu** (`/gioi-thieu/cau-chuyen`) — giới thiệu lịch sử và giá trị cốt lõi của LINEA.
- **Phát triển bền vững** (`/gioi-thieu/phat-trien-ben-vung`) — cam kết về môi trường và trách nhiệm xã hội.
- **Hướng dẫn kích thước** (`/gioi-thieu/huong-dan-kich-thuoc`) — bảng tra cứu size nhẫn/vòng theo nhiều đơn vị đo.
- **Chăm sóc khách hàng** (`/gioi-thieu/cham-soc-khach-hang`) — thông tin hỗ trợ, hotline, email CSKH.
- **Tìm cửa hàng** (`/gioi-thieu/tim-cua-hang`) — bản đồ và danh sách showroom.
- **Câu hỏi thường gặp** (`/gioi-thieu/cau-hoi-thuong-gap`) — FAQ về thanh toán, giao hàng, đổi trả.
- **Hướng dẫn mua sắm** (`/gioi-thieu/huong-dan-mua-sam`) — quy trình đặt hàng từng bước.
- **Chính sách bảo mật** (`/chinh-sach-bao-mat`) — chính sách xử lý dữ liệu cá nhân theo Luật Bảo vệ Dữ liệu Cá nhân.
- **Điều khoản dịch vụ** (`/dieu-khoan-dich-vu`) — điều khoản & điều kiện sử dụng website.

Các trang này dùng chung layout với Header và Footer của storefront, nội dung được biên tập sẵn theo template thiết kế thống nhất.

> **Ghi chú nếu chọn phương án B (tách 9 mục riêng):** sẽ đánh số Hình 4.51 → Hình 4.59 cho từng trang, mỗi mục 2-3 câu mô tả. Liên hệ với người viết để bổ sung nếu cần.

---

# ✅ Section 3 — Checklist tự kiểm tra sau khi đã paste vào Word

```
Database (Chương 4.2):
[ ] Bảng 4.1 có 36 dòng (không phải 34 — đã thêm vnpay_logs, return_status_history)
[ ] Có Bảng 4.36 (vnpay_logs) với 13 trường
[ ] Có Bảng 4.37 (return_status_history) với 7 trường
[ ] Bảng 4.16 (vouchers) có thêm dòng isPublic
[ ] Bảng 4.21 (order_items) có thêm dòng productSlug
[ ] Bảng 4.22 (payments) có thêm dòng refundedAt
[ ] Bảng 4.22 (payments) có enum status bao gồm REFUND_PENDING
[ ] Đã giải thích các giá trị enum VNPayLogAction (8 giá trị)
[ ] Đã giải thích các giá trị enum PaymentStatus (5 giá trị)

Giao diện (Chương 4.3.1):
[ ] Đã đánh số liên tục từ Hình 4.2 đến Hình 4.51 (không bị trùng/nhảy số)
[ ] Đã chụp screenshot thật cho tất cả các giao diện mới
[ ] Mỗi hình có 1 đoạn mô tả 2-5 câu kèm theo
[ ] Storefront: đủ 10 trang mới (Hình 4.29 → 4.38)
[ ] Tài khoản: đủ 3 trang mới (Hình 4.39 → 4.41)
[ ] Admin: đủ 8 trang mới (Hình 4.43 → 4.50)
[ ] Các trang thông tin tĩnh: 1 hình tổng hợp (Hình 4.51) [hoặc 9 hình riêng nếu chọn phương án B]

Tổng quan:
[ ] Mở mục lục Word (TOC) → Update Field → toàn bộ tham chiếu Hình/Bảng được cập nhật đúng
[ ] Phần mở đầu Chương 4 (4.1 Giới thiệu) và 4.4 Tổng kết chương chưa cần sửa
[ ] Vietnamese đầy đủ dấu, không có ký tự sai
```

---

# 🔗 Section 4 — Phụ lục: Bảng đối chiếu Hình ↔ URL ↔ Component code

> **Mục đích:** Khi chụp screenshot, mở từng URL bên dưới trong dev mode (`npm run dev`, port 8080) và chụp đúng giao diện.

## 4.1. Storefront

| Hình | URL local | Component code | Yêu cầu data để chụp |
|------|-----------|----------------|----------------------|
| 4.29 | `http://localhost:8080/xac-thuc-email?token=<token>` | `src/pages/VerifyEmail.tsx` | Lấy token từ email xác minh khi đăng ký tài khoản test |
| 4.30 | `http://localhost:8080/tim-kiem?q=nhan` | `src/pages/SearchResults.tsx` | Cần có vài sản phẩm có chữ "nhẫn" trong tên |
| 4.31 | `http://localhost:8080/yeu-thich` | `src/pages/Wishlist.tsx` | Đăng nhập + thêm 3-5 sản phẩm vào wishlist trước |
| 4.32 | `http://localhost:8080/so-sanh` | `src/pages/Compare.tsx` | Chọn 2-4 sản phẩm cùng danh mục để so sánh |
| 4.33 | `http://localhost:8080/khuyen-mai` | `src/pages/Promotions.tsx` | Cần có sản phẩm có `discountPrice` |
| 4.34 | `http://localhost:8080/uu-dai` | `src/pages/Coupons.tsx` | Cần có voucher với `isPublic = true` |
| 4.35 | `http://localhost:8080/thong-bao` | `src/pages/Notifications.tsx` | Đăng nhập + có vài notification mẫu |
| 4.36 | `http://localhost:8080/xac-nhan-don-hang/<orderId>` | `src/pages/OrderConfirmation.tsx` | Đặt đơn COD trước rồi vào trang này |
| 4.37 | `http://localhost:8080/ket-qua-thanh-toan?vnp_*` | `src/pages/PaymentResult.tsx` | Đặt đơn VNPay sandbox và thanh toán test |
| 4.38 | `http://localhost:8080/bai-viet` + `/bai-viet/<slug>` | `src/pages/Blog.tsx`, `src/pages/BlogDetail.tsx` | Cần có vài bài blog với `status = PUBLISHED` |

## 4.2. Tài khoản người dùng

| Hình | URL local | Component code |
|------|-----------|----------------|
| 4.39 | `http://localhost:8080/tai-khoan/ho-so` | `src/pages/account/EditProfile.tsx` |
| 4.40 | `http://localhost:8080/tai-khoan/dia-chi` | `src/pages/account/ManageAddresses.tsx` |
| 4.41 | `http://localhost:8080/tai-khoan/doi-mat-khau` | `src/pages/account/ChangePassword.tsx` |

## 4.3. Admin/Người quản lý

| Hình | URL local | Component code | Yêu cầu data để chụp |
|------|-----------|----------------|----------------------|
| 4.43 | `http://localhost:8080/quan-tri/san-pham/them-moi` (hoặc `/san-pham/<id>/chinh-sua`) | `src/pages/admin/AdminProductForm.tsx` | Đăng nhập admin |
| 4.44 | `http://localhost:8080/quan-tri/don-hang/<orderId>` | `src/pages/admin/AdminOrderDetail.tsx` | Cần có đơn ở trạng thái CONFIRMED/SHIPPING |
| 4.45 | `http://localhost:8080/quan-tri/doi-tra` | `src/pages/admin/AdminReturnRequests.tsx` | Có ít nhất 2-3 yêu cầu đổi trả ở các trạng thái khác nhau |
| 4.46 | `http://localhost:8080/quan-tri/doi-tra/<id>` | `src/pages/admin/AdminReturnRequestDetail.tsx` | Yêu cầu có evidence ảnh đã upload |
| 4.47 | `http://localhost:8080/quan-tri/khach-hang/<id>` | `src/pages/admin/AdminCustomerDetail.tsx` | Chọn khách hàng có 3-5 đơn để KPI có data |
| 4.48 | `http://localhost:8080/quan-tri/cai-dat` | `src/pages/admin/AdminSystemSettings.tsx` | — |
| 4.49 | `http://localhost:8080/quan-tri/nhat-ky` | `src/pages/admin/AdminAuditLogs.tsx` | Đã có audit logs từ các thao tác trước |
| 4.50 | `http://localhost:8080/quan-tri/nhat-ky-vnpay` | `src/pages/admin/AdminVNPayLogs.tsx` | Đã có ít nhất 2-3 giao dịch VNPay test |

## 4.4. Trang thông tin tĩnh (cho Hình 4.51)

Chụp ghép 6-9 ảnh nhỏ thành 1 hình tổng hợp:

| URL local | Component code |
|-----------|----------------|
| `http://localhost:8080/gioi-thieu/cau-chuyen` | `src/pages/about/OurStory.tsx` |
| `http://localhost:8080/gioi-thieu/phat-trien-ben-vung` | `src/pages/about/Sustainability.tsx` |
| `http://localhost:8080/gioi-thieu/huong-dan-kich-thuoc` | `src/pages/about/SizeGuide.tsx` |
| `http://localhost:8080/gioi-thieu/cham-soc-khach-hang` | `src/pages/about/CustomerCare.tsx` |
| `http://localhost:8080/gioi-thieu/tim-cua-hang` | `src/pages/about/StoreLocator.tsx` |
| `http://localhost:8080/gioi-thieu/cau-hoi-thuong-gap` | `src/pages/about/FAQ.tsx` |
| `http://localhost:8080/gioi-thieu/huong-dan-mua-sam` | `src/pages/about/ShoppingGuide.tsx` |
| `http://localhost:8080/chinh-sach-bao-mat` | `src/pages/PrivacyPolicy.tsx` |
| `http://localhost:8080/dieu-khoan-dich-vu` | `src/pages/TermsOfService.tsx` |

---

# 🔌 Section 5 — Bổ sung cho Chương 4.5 (Đặc tả API)

> Bổ sung tài liệu API chính thức, đáp ứng nhận xét của GVHD: "Khung API của dự án đâu?"

## §5.1. Tài liệu đặc tả API mới

Tất cả tài liệu nằm trong thư mục **`docs/api-specification/`** — gồm 30 file Markdown:

| Vai trò | File | Mô tả ngắn |
|---|---|---|
| Tổng quan | [00-OVERVIEW.md](./api-specification/00-OVERVIEW.md) | Kiến trúc, auth model, format response chuẩn, quy ước đặt tên |
| Index | [ENDPOINT-INDEX.md](./api-specification/ENDPOINT-INDEX.md) | Bảng tổng **160 endpoint** trên 26 module |
| Mapping UC → endpoint | [UC-ENDPOINT-MAPPING.md](./api-specification/UC-ENDPOINT-MAPPING.md) | 33 UC ↔ endpoint chi tiết |
| Mapping endpoint → UC | [ENDPOINT-TO-UC.md](./api-specification/ENDPOINT-TO-UC.md) | Tra ngược endpoint thuộc UC nào |
| Mã lỗi | [ERROR-CODES.md](./api-specification/ERROR-CODES.md) | Danh mục mã lỗi structured + HTTP status |
| Hướng dẫn test | [HOW-TO-TEST-API.md](./api-specification/HOW-TO-TEST-API.md) | Test bằng Swagger UI + Bruno, kèm 3 kịch bản demo |
| Chi tiết 26 module | `01-health.md` → `26-blog.md` | Mỗi file mô tả endpoint của 1 module |

## §5.2. OpenAPI/Swagger UI

Backend đã được nâng cấp để serve tài liệu API tự động ở:

- **Swagger UI (giao diện tương tác):** `http://localhost:3001/api-docs`
- **OpenAPI 3.0 spec JSON:** `http://localhost:3001/api/openapi.json`

Khi server backend đang chạy (`npm run dev` trong `backend/`), bất kỳ ai cũng có thể:
- Mở browser xem 160 endpoint với mô tả tiếng Việt
- Bấm "Try it out" để gọi endpoint trực tiếp (kèm Bearer token)
- Tải file `openapi.json` để import vào Postman/Insomnia

## §5.3. Phân bổ 160 endpoint theo module

| # | Module | Endpoint | UC liên quan |
|---|---|---|---|
| 1 | Health | 1 | UC32 |
| 2 | Auth | 10 | UC01, UC02 |
| 3 | Users | 14 | UC11, UC14, UC20 |
| 4 | Categories | 6 | UC03, UC23 |
| 5 | Products | 13 | UC03, UC04, UC15 |
| 6 | Product Variants | 6 | UC03, UC15 |
| 7 | Materials | 6 | UC03, UC26 |
| 8 | Sizes | 5 | UC03, UC26 |
| 9 | Cart | 5 | UC05 |
| 10 | Wishlist | 3 | UC05 |
| 11 | Orders | 9 | UC06, UC08, UC12, UC16 |
| 12 | Reviews | 7 | UC09, UC15 |
| 13 | Payments | 7 | UC07, UC30, UC33 |
| 14 | Notifications | 4 | UC13 |
| 15 | Vouchers | 7 | UC10, UC21 |
| 16 | Reports | 10 | UC22 |
| 17 | Inventory | 5 | UC17 |
| 18 | Banners | 5 | UC03, UC24 |
| 19 | Settings | 4 | UC28 |
| 20 | Suppliers | 5 | UC19 |
| 21 | Audit Logs | 1 | UC29 |
| 22 | VNPay Logs | 1 | UC29 |
| 23 | Email Templates | 3 | UC27 |
| 24 | Returns | 8 | UC12, UC31 |
| 25 | GRN | 8 | UC18 |
| 26 | Blog | 7 | UC03, UC25 |
| | **Tổng** | **160** | **33 UC** |

## §5.4. Bruno collection (test cases động)

Đã có sẵn 145 request trong thư mục `bruno/` — chia thành 24 folder module. Đã cập nhật `bruno/environments/Local.bru` để trỏ tới ID/code thật trong DB hiện tại (sản phẩm, voucher, supplier, ...) thông qua script `backend/scripts/bruno-env-snapshot.ts`.

Để re-sync khi DB thay đổi:
```bash
cd backend && npx tsx scripts/bruno-env-snapshot.ts
```

## §5.5. Cách chèn vào báo cáo Word

**Đề xuất chèn vào sau Chương 4.4 (Mô hình hệ thống):**

> **Chương 4.5 — Đặc tả API REST**
>
> Hệ thống được thiết kế theo kiến trúc REST với 160 endpoint chia thành 26 module logic. Toàn bộ contract API được tài liệu hoá theo chuẩn OpenAPI 3.0 (xem `docs/api-specification/`) và phục vụ qua Swagger UI ở runtime. Bảng 4.5.1 dưới đây tóm tắt phân bổ endpoint theo module và Use Case liên quan.
>
> *[Chèn bảng §5.3 ở trên]*
>
> Chi tiết từng endpoint (URL, method, request body, response, error codes) được trình bày trong phụ lục đặc tả API.

---

# 📌 Phạm vi KHÔNG xử lý lần này (cần làm session sau nếu GVHD yêu cầu)

Đã loại trừ khỏi tài liệu này theo phạm vi đã chốt:

1. **Chương 6.1.1 (Kết quả đạt được)** — Cần cập nhật để liệt kê: wishlist, so sánh, blog, VNPay, đánh giá sản phẩm (review), thông báo trong hệ thống, audit logs, voucher công khai.
2. **Chương 2.3 (Quy trình nghiệp vụ)** — QT4 đã có VNPay refund nhưng chưa đề cập rõ workflow của `ReturnStatusHistory` từ phía admin.
3. **Chương 3.2.4 (Đặc tả use case)** — Có thể thiếu các UC mới: "Xem nhật ký VNPay", "Quản lý blog", "Phê duyệt sản phẩm" chi tiết.
4. **Chương 4.2.1 (Mô hình ERD)** — Sơ đồ quan hệ cần được vẽ lại để thể hiện 2 bảng mới (`vnpay_logs` ↔ `payments`, `return_status_history` ↔ `return_requests`) — cần tool Draw.io.

---

**Người chuẩn bị tài liệu bổ sung:** Claude Code (AI assistant) — sinh ra từ deep-scan codebase + extract file Word.
**Ngày:** 2026-05-16
**Codebase commit:** branch `main`, HEAD `e36a1b7`
**Schema reference:** `backend/prisma/schema.prisma` (36 models, 13 enums)
**Frontend reference:** `src/App.tsx` (57 pages)
