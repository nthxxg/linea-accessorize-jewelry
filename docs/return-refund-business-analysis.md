# Phân tích nghiệp vụ: Yêu cầu đổi trả / hoàn tiền

> **Mục đích:** Phân tích sơ đồ quy trình đổi trả của bạn, đối chiếu với code hiện tại, và chỉ ra các edge case / câu hỏi chưa được giải quyết để cùng thảo luận trước khi code.

---

## 1. Tóm tắt quy trình từ sơ đồ của bạn

```
Khách hàng nhận hàng (DELIVERED)
  → Nhấn "Yêu cầu đổi trả"
  → Hệ thống kiểm tra thời hạn ≤ 7 ngày?
     ├─ KHÔNG → Thông báo hết hạn đổi trả → KẾT THÚC
     └─ CÓ → Hiển thị form đổi trả
        → Khách nhập lý do, mô tả chi tiết, tải ảnh bằng chứng
          (hệ thống đã biết đơn hàng + sản phẩm từ database, không cần chọn lại)
        → Gửi yêu cầu
        → Hệ thống tạo ReturnRequest (PENDING), lưu CSDL
        → Gửi thông báo cho nhân viên
        → Nhân viên xem xét (lý do, ảnh, đơn gốc)
           ├─ PHÊ DUYỆT → Cập nhật APPROVED, gửi email hướng dẫn gửi hàng
           │    → Khách gửi hàng trả về
           │    → Nhân viên nhận hàng, kiểm tra tình trạng
           │    → Cập nhật REFUND_PROCESSING
           │    → Nhập refundAmount, chọn phương thức hoàn tiền
           │    → Xử lý hoàn tiền → Cập nhật COMPLETED
           │    → Cập nhật CSDL (tồn kho, payment, order status)
           │    → Gửi email thông báo hoàn tiền cho KH
           └─ TỪ CHỐI → Nhập lý do từ chối → (gửi email thông báo)
```

**Lưu ý quan trọng:** Yêu cầu đổi trả áp dụng cho **toàn bộ đơn hàng**, không phải từng sản phẩm riêng lẻ. Hệ thống đã có thông tin đơn hàng trong database (sản phẩm, số lượng, giá) → khách chỉ cần cung cấp lý do và bằng chứng, không cần chọn lại sản phẩm.

---

## 2. Đối chiếu sơ đồ với code hiện tại

| Bước trong sơ đồ | Code hiện tại | Trạng thái |
|---|---|---|
| Kiểm tra thời hạn ≤ 7 ngày | `returnService.ts:30-36` — tính từ `order.updatedAt` | ✅ Có, nhưng xem **Edge Case #1** |
| Hiển thị form đổi trả | `OrderDetail.tsx:461-505` — Dialog với Textarea lý do | ⚠️ Chỉ có lý do, thiếu upload ảnh bằng chứng |
| Tạo ReturnRequest (PENDING) | `returnService.ts:47-71` — transaction tạo request + cập nhật order status | ✅ Có |
| Gửi thông báo cho nhân viên | Chưa thấy trong code `returnService.ts` | ❌ Thiếu |
| Nhân viên phê duyệt | `returnService.ts:146-166` — cập nhật APPROVED | ✅ Có |
| Gửi email hướng dẫn gửi hàng (khi approve) | Chưa có email template đổi trả | ❌ Thiếu |
| Nhận hàng, kiểm tra → REFUND_PROCESSING | Code hiện tại nhảy thẳng từ APPROVED → COMPLETED | ⚠️ Thiếu bước trung gian |
| Xử lý hoàn tiền → COMPLETED | `returnService.ts:213-306` — hoàn tồn kho, cập nhật payment/order | ✅ Có |
| Gửi email hoàn tiền cho KH | Chưa có | ❌ Thiếu |
| Gửi email từ chối cho KH | Chưa có | ❌ Thiếu |

---

## 3. Các Edge Case và câu hỏi cần thảo luận

### Edge Case #1: Tính thời hạn đổi trả từ đâu?

**Vấn đề hiện tại:**
- Backend dùng `order.updatedAt` (dòng 31 trong `returnService.ts`) để tính ngày giao hàng
- Frontend dùng `order.createdAt` (dòng 187 trong `OrderDetail.tsx`) để kiểm tra
- Hai mốc thời gian khác nhau → **không nhất quán** và đều không chính xác

**Phân tích:**
- `createdAt` = ngày **đặt hàng**, không phải ngày giao → nếu đơn hàng xử lý 3 ngày mới giao, khách bị mất 3 ngày vô lý
- `updatedAt` = lần cập nhật cuối cùng, có thể bị thay đổi bởi bất kỳ thao tác nào (sửa ghi chú, etc.) → cũng không chính xác

**Giải pháp đề xuất:**
- Thêm trường `deliveredAt` (DateTime, nullable) vào model `Order`
- Khi nhân viên cập nhật trạng thái sang DELIVERED → tự động ghi `deliveredAt = now()`
- Cả frontend và backend đều tính thời hạn đổi trả từ `deliveredAt`

> **Câu hỏi cho bạn:** Bạn đồng ý thêm trường `deliveredAt` không? Đây là cách chính xác nhất. Ngoài ra, có thể dùng `statusHistory` để truy ngược ngày DELIVERED, nhưng phải query thêm.

---

### Edge Case #2: Form đổi trả thiếu upload ảnh bằng chứng

**Vấn đề hiện tại:**
- Sơ đồ yêu cầu: lý do + mô tả + tải ảnh bằng chứng
- Code hiện tại chỉ có Textarea nhập lý do → **không có chức năng upload ảnh**
- Model `ReturnRequest` đã có trường `evidence String[]` (mảng URL ảnh) → database sẵn sàng, chỉ thiếu UI

**Phân tích:**
- Ảnh bằng chứng rất quan trọng để nhân viên đánh giá tình trạng sản phẩm trước khi phê duyệt
- Không có ảnh → nhân viên phải liên hệ khách để xin ảnh → chậm quy trình

**Giải pháp đề xuất:**
- Thêm component upload ảnh vào form đổi trả (tối đa 3-5 ảnh)
- Ảnh upload lên Cloudinary/S3 (hoặc lưu local trong backend nếu đơn giản hơn)
- Gửi mảng URL ảnh trong payload `evidence[]` → backend đã hỗ trợ

> **Câu hỏi cho bạn:** Hệ thống đã có upload ảnh ở đâu chưa (ví dụ: ảnh sản phẩm, ảnh review)? Nếu có, mình tái sử dụng logic upload đó.

---

### Edge Case #3: Thiếu bước REFUND_PROCESSING (kiểm tra hàng trả về)

**Vấn đề hiện tại:**
- Sơ đồ của bạn có bước: Nhận hàng → Kiểm tra tình trạng → REFUND_PROCESSING → Nhập refundAmount
- Code hiện tại nhảy thẳng từ APPROVED → COMPLETED (hàm `processRefund` yêu cầu `status === 'APPROVED'`)
- Enum `ReturnStatus` có `REFUND_PROCESSING` nhưng **không có endpoint/hàm nào chuyển sang trạng thái này**

**Phân tích:**
- Trong thực tế, giữa "phê duyệt" và "hoàn tiền" có thời gian chờ:
  - Chờ khách gửi hàng về
  - Nhân viên nhận hàng và kiểm tra tình trạng (có đúng sản phẩm không? Còn nguyên vẹn không?)
  - Nếu sản phẩm bị hư hỏng do khách → có thể giảm số tiền hoàn hoặc từ chối ở bước này

**Giải pháp đề xuất:**
- Thêm bước trung gian rõ ràng:
  ```
  APPROVED → (khách gửi hàng) → REFUND_PROCESSING → (nhân viên kiểm tra + hoàn tiền) → COMPLETED
  ```
- Cần endpoint mới: `PUT /api/returns/:id/receive` — nhân viên xác nhận đã nhận hàng trả về → chuyển sang REFUND_PROCESSING
- Hàm `processRefund` chỉ chấp nhận khi `status === 'REFUND_PROCESSING'` (thay vì `APPROVED` như hiện tại)

> **Câu hỏi cho bạn:** Bạn có muốn thêm bước "xác nhận nhận hàng" riêng biệt không? Hay nhân viên click "xử lý hoàn tiền" là đã ngầm hiểu là đã nhận và kiểm tra hàng rồi?

---

### Edge Case #4: Vận chuyển hàng trả — chỉ HCM hay toàn quốc?

**Vấn đề bạn đặt ra:**
> "Chỉ áp dụng cho cửa hàng ở HCM; nếu cửa hàng ở nơi khác thì xử lý thế nào?"

**Phân tích:**
- Linea Jewelry là **cửa hàng trang sức trực tuyến** — khách hàng có thể ở bất kỳ đâu
- Hiện tại `COMPANY.address` = "123 Đồng Khởi, Quận 1, TP. Hồ Chí Minh"
- Đối với việc trả hàng, có 2 kịch bản:

| Kịch bản | Cách xử lý | Ưu điểm | Nhược điểm |
|---|---|---|---|
| **A. Khách tự gửi qua bưu điện/chuyển phát** | Khách mang hàng ra bưu cục, gửi về địa chỉ cửa hàng. Phí ship do khách/cửa hàng chịu tuỳ chính sách | Áp dụng toàn quốc, không cần shipper riêng | Khách chịu phí ship trả, thời gian chờ lâu |
| **B. Cửa hàng cử shipper đến lấy** | Chỉ khả thi trong nội thành HCM. Cửa hàng đặt shipper đến địa chỉ khách lấy hàng | Tiện cho khách, chuyên nghiệp | Chỉ HCM, tốn chi phí logistics |

**Giải pháp đề xuất cho capstone:**
- Dùng **kịch bản A** (khách tự gửi) — đơn giản, áp dụng toàn quốc
- Email phê duyệt đổi trả sẽ chứa: địa chỉ cửa hàng, hướng dẫn đóng gói, mã đơn trả để ghi ngoài bưu kiện
- Phí vận chuyển trả hàng: **do khách chịu** (giống Shopee, Tiki khi lỗi thuộc về khách) hoặc **cửa hàng chịu** (khi lỗi do sản phẩm)
- Không cần implement logic phân biệt HCM / tỉnh thành khác trong code

> **Câu hỏi cho bạn:** Bạn muốn ai chịu phí ship trả hàng? Hay tuỳ từng trường hợp (lỗi sản phẩm → cửa hàng chịu, đổi ý → khách chịu)?

---

### Edge Case #5: Kiểm tra thời hạn đổi trả trong quá trình phát triển (testing)

**Vấn đề bạn đặt ra:**
> "Đang trong giai đoạn phát triển, chưa biết test thế nào cho thời hạn 7 ngày"

**Giải pháp đề xuất:**

1. **Biến môi trường cấu hình thời hạn:**
   ```env
   RETURN_WINDOW_DAYS=7        # Production
   # RETURN_WINDOW_DAYS=9999   # Development — mở rộng để dễ test
   ```
   Backend đọc từ `process.env.RETURN_WINDOW_DAYS` thay vì hardcode `7`

2. **Seed data với ngày delivery gần:**
   Khi seed dữ liệu test, tạo đơn hàng có `deliveredAt` = hôm qua → luôn nằm trong window 7 ngày

3. **Khi demo cho giáo viên:**
   Đặt `RETURN_WINDOW_DAYS=9999` → mọi đơn hàng DELIVERED đều có thể đổi trả, không bị giới hạn thời gian

> **Gợi ý:** Cách 1 là đơn giản và an toàn nhất. Chỉ cần thay đổi 1 dòng code trong `returnService.ts`.

---

### Edge Case #6: Thiếu email thông báo cho toàn bộ quy trình đổi trả

**Vấn đề hiện tại:**
Không có email template nào cho quy trình đổi trả. Theo sơ đồ, cần ít nhất 3 email:

| Thời điểm | Người nhận | Nội dung |
|---|---|---|
| Khi phê duyệt (APPROVED) | Khách hàng | Hướng dẫn đóng gói và gửi hàng trả về địa chỉ cửa hàng |
| Khi từ chối (REJECTED) | Khách hàng | Lý do từ chối chi tiết |
| Khi hoàn tiền (COMPLETED) | Khách hàng | Xác nhận đã hoàn tiền: số tiền, phương thức, thời gian nhận |

**Ngoài ra, còn thiếu:**

| Thời điểm | Người nhận | Nội dung |
|---|---|---|
| Khi khách gửi yêu cầu (PENDING) | Admin/Staff (notification) | Thông báo có yêu cầu đổi trả mới cần xử lý |
| Khi khách gửi yêu cầu (PENDING) | Khách hàng | Email xác nhận đã tiếp nhận yêu cầu |

> **Câu hỏi cho bạn:** Bạn muốn implement tất cả 5 email trên hay chỉ 3 email chính (approve, reject, refund completed)?

---

### Edge Case #7: Khách gửi yêu cầu đổi trả nhưng không gửi hàng về

**Vấn đề:**
- Nhân viên phê duyệt (APPROVED) → gửi email hướng dẫn
- Khách **không gửi hàng về** → yêu cầu đổi trả "treo" ở trạng thái APPROVED mãi mãi
- Đơn hàng cũng "treo" ở RETURN_REQUESTED

**Giải pháp thực tế:**
- Shopee/Tiki: Đặt thời hạn gửi hàng trả (ví dụ: 7 ngày kể từ khi phê duyệt). Nếu quá hạn → tự động huỷ yêu cầu đổi trả, đơn hàng quay lại DELIVERED
- **Đối với capstone:** Có thể chỉ cần cho nhân viên **thủ công huỷ** yêu cầu đổi trả nếu quá lâu không nhận hàng (thêm nút "Huỷ yêu cầu" trong admin)

> **Câu hỏi cho bạn:** Bạn muốn implement tự động huỷ (cron job sau X ngày) hay thủ công (nhân viên tự huỷ)?

---

### Edge Case #8: Sản phẩm trả về bị hư hỏng / không đúng

**Vấn đề:**
- Nhân viên nhận hàng trả về nhưng phát hiện:
  - Sản phẩm bị hư hỏng do khách (trầy xước, gãy, mất phụ kiện)
  - Sản phẩm không phải hàng của cửa hàng (gian lận)
  - Sản phẩm đã qua sử dụng nhiều

**Giải pháp đề xuất:**
- Ở bước REFUND_PROCESSING, nhân viên có 2 lựa chọn:
  1. **Chấp nhận:** Tiến hành hoàn tiền (đầy đủ hoặc một phần)
  2. **Từ chối sau kiểm tra:** Không hoàn tiền, gửi email giải thích cho khách, gửi lại sản phẩm cho khách
- Cần thêm trạng thái hoặc hành động: `REJECTED_AFTER_INSPECTION`

> **Câu hỏi cho bạn:** Bạn có muốn xử lý trường hợp này không? Nếu không, mình có thể bỏ qua cho phiên bản đầu tiên (MVP).

---

### Edge Case #9: Hoàn tiền cho VNPay — tự động hay thủ công?

**Vấn đề:**
- Đơn hàng thanh toán qua VNPay → khi hoàn tiền, tiền phải quay về tài khoản/ví VNPay của khách
- VNPay có API refund (`vnpay_refund`) nhưng phức tạp, cần merchant key và transaction ID gốc
- Đơn hàng COD → hoàn tiền qua chuyển khoản ngân hàng (cần thông tin tài khoản khách)

**Giải pháp cho capstone:**
- **Đánh dấu thủ công:** Nhân viên thực hiện chuyển khoản ngoài hệ thống (qua app ngân hàng), rồi vào hệ thống đánh dấu COMPLETED
- Không cần integrate VNPay refund API (quá phức tạp cho capstone)
- Code hiện tại đã hỗ trợ cách này: `processRefund` chỉ cập nhật trạng thái, không gọi API bên ngoài

> **Nhận xét:** Code hiện tại xử lý đúng hướng rồi. Chỉ cần ghi rõ trong tài liệu là "hoàn tiền thủ công".

---

### Edge Case #10: Nhiều yêu cầu đổi trả cho cùng một đơn hàng

**Vấn đề:**
- Khách gửi yêu cầu → bị từ chối → muốn gửi lại yêu cầu khác (bổ sung ảnh, lý do rõ hơn)
- Code hiện tại chặn: nếu có return request ở trạng thái PENDING/APPROVED/REFUND_PROCESSING → không cho tạo mới
- Nhưng nếu request trước bị REJECTED → **khách có thể gửi lại** (code cho phép vì chỉ check 3 trạng thái trên)
- Vấn đề: khi reject, order status quay lại DELIVERED → khách có thể submit yêu cầu mới nếu vẫn còn trong window 7 ngày

**Nhận xét:** Logic hiện tại hợp lý — cho phép gửi lại sau khi bị từ chối là đúng. Nhưng cần kiểm tra:
- Thời hạn 7 ngày tính từ ngày giao hàng ban đầu (`deliveredAt`), không phải từ ngày reject

> **Trạng thái hiện tại:** ✅ Code xử lý đúng rồi (tính từ `order.updatedAt`, sau khi sửa sẽ tính từ `deliveredAt`).

---

## 4. Tổng hợp: Những gì cần bổ sung

### Ưu tiên cao (cần có cho demo)

| # | Hạng mục | Mô tả |
|---|---|---|
| 1 | Trường `deliveredAt` | Thêm vào model Order để tính chính xác thời hạn đổi trả |
| 2 | Upload ảnh bằng chứng | Thêm component upload ảnh vào form đổi trả (model `evidence[]` đã có sẵn) |
| 3 | Notification cho nhân viên | Khi có yêu cầu đổi trả mới → push notification cho admin/staff |
| 4 | Email phê duyệt | Hướng dẫn đóng gói và gửi hàng trả về |
| 5 | Email từ chối | Lý do từ chối chi tiết |
| 6 | Email hoàn tiền | Xác nhận hoàn tiền thành công |
| 7 | Biến `RETURN_WINDOW_DAYS` | Cấu hình để dễ test trong môi trường dev |

### Ưu tiên trung bình (nên có nhưng có thể đơn giản hoá)

| # | Hạng mục | Mô tả |
|---|---|---|
| 8 | Bước REFUND_PROCESSING | Tách rõ bước "nhận hàng" và "hoàn tiền" |
| 9 | Từ chối sau kiểm tra | Nhân viên từ chối hoàn tiền sau khi nhận hàng bị hư hỏng |
| 10 | Huỷ yêu cầu khi khách không gửi hàng | Nút thủ công cho nhân viên |

### Ưu tiên thấp (bỏ qua cho capstone)

| # | Hạng mục | Mô tả |
|---|---|---|
| 11 | Tự động huỷ yêu cầu (cron job) | Quá phức tạp, dùng nút thủ công thay thế |
| 12 | VNPay refund API | Hoàn tiền thủ công là đủ cho capstone |
| 13 | Phân biệt phí ship (lỗi khách vs lỗi SP) | Ghi trong email là đủ, không cần logic phức tạp |

---

## 5. So sánh với Shopee / Tiki

| Tính năng | Shopee | Tiki | Linea (đề xuất) |
|---|---|---|---|
| Thời hạn đổi trả | 7-15 ngày tuỳ shop | 30 ngày | 7 ngày (cấu hình được) |
| Upload ảnh/video | ✅ Có (bắt buộc) | ✅ Có | ✅ Cần thêm (ảnh) |
| Lý do đổi trả | Chọn từ danh sách + mô tả thêm | Chọn từ danh sách | Text tự do (đơn giản cho MVP) |
| Tự động huỷ nếu không gửi hàng | ✅ 7 ngày | ✅ 7 ngày | ❌ Thủ công (MVP) |
| Hoàn tiền tự động | ✅ Ví Shopee | ✅ Ví Tiki | ❌ Thủ công qua ngân hàng |
| Shipper đến lấy hàng | ✅ Có | ✅ Có | ❌ Khách tự gửi |

---

## 6. Câu hỏi cần bạn trả lời trước khi code

1. **`deliveredAt`:** Đồng ý thêm trường này vào model Order?
2. **Bước REFUND_PROCESSING:** Tách riêng bước "xác nhận nhận hàng" hay nhân viên click "xử lý hoàn tiền" là đã ngầm hiểu đã nhận hàng?
3. **Phí ship trả hàng:** Ai chịu? Hay tuỳ từng trường hợp (lỗi sản phẩm → cửa hàng chịu, đổi ý → khách chịu)?
4. **Email:** Implement cả 5 email hay chỉ 3 email chính (approve, reject, refund completed)?
5. **Khách không gửi hàng:** Thêm nút "Huỷ yêu cầu" thủ công cho nhân viên?
6. **Upload ảnh:** Hệ thống đã có sẵn chức năng upload ảnh ở module nào chưa (ảnh sản phẩm, review...)?
