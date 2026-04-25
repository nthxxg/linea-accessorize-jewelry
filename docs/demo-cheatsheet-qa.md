# 🎯 Cheatsheet Demo — Tra cứu nhanh Q&A

> **Cách dùng:** Mở file này **sáng trước demo**, liếc 5–10 phút để ôn lại những câu chốt. Mỗi câu đáp án **2–4 câu** thôi — đủ dùng, không dài dòng.
>
> Chi tiết sâu hơn xem `demo-order-cod-workflow.md` và `demo-return-refund-workflow.md`.

---

## 🧠 A. Câu hỏi khái niệm — Design decisions

### A1. Tại sao tách `Order` và `Payment` thành 2 bảng?
Vì đó là 2 khái niệm khác nhau: Order = trạng thái vật lý hàng hoá, Payment = trạng thái dòng tiền. Tách ra giúp state machine đơn giản (8 × 4 = 32 tổ hợp nếu gộp). Một đơn DELIVERED có thể Payment REFUNDED sau đổi trả — chỉ tách mới biểu diễn được. Shopify dùng 2 field `fulfillment_status` và `financial_status` tương tự.

### A2. Tại sao `OrderItem` lại snapshot `productName`, `unitPrice` mà không dùng FK "sống"?
Ba lý do: (1) Product đổi giá sau → doanh thu cần giá LÚC BÁN. (2) Product có thể bị xoá mềm → đơn cũ vẫn hiển thị đúng. (3) Variant attributes có thể đổi. Vẫn giữ `productId` để click xem chi tiết. Đây là pattern chuẩn của ERP / Shopify.

### A3. Tại sao dùng Prisma `$transaction`?
Đảm bảo atomic — tất-cả-hoặc-không-có. Ví dụ tạo order mà trừ kho fail thì rollback toàn bộ, không bị "đơn đã tạo nhưng chưa trừ kho". Nếu không có transaction thì dữ liệu sẽ bị dở dang khi có lỗi giữa chừng.

### A4. Vì sao `OrderStatusHistory` quan trọng?
Là audit trail — ghi mọi lần đổi trạng thái đơn (`fromStatus`, `toStatus`, `changedBy`, `note`, `createdAt`). Dùng để: hiện timeline cho khách, debug khiếu nại ("ai huỷ đơn tôi?"), báo cáo SLA (thời gian trung bình PENDING → CONFIRMED).

---

## 🔄 B. State machine — Chuyển trạng thái

### B1. Đơn COD đi qua những trạng thái nào trong happy path?
```
PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED
```
5 trạng thái. Khi DELIVERED, `Payment.status` tự động PAID.

### B2. Đơn VNPay khác chỗ nào?
Sau khi khách thanh toán trên VNPay, callback chuyển `Order.status` **trực tiếp** từ PENDING → CONFIRMED (không cần admin). Payment → PAID trước cả lúc giao. Đơn SHIPPING → DELIVERED vẫn có logic auto-PAID nhưng là no-op (đã PAID rồi).

### B3. Có thể chuyển từ `SHIPPING` → `CANCELLED` không?
Không. `VALID_TRANSITIONS` không cho phép. Lý do: hàng đã trao shipper, huỷ trong hệ thống mất đồng bộ với vận chuyển. Giải pháp thực tế: chờ khách từ chối nhận rồi xử lý ngoài hệ thống.

### B4. Ai được huỷ đơn, ở trạng thái nào?
- **Khách**: chỉ `PENDING`.
- **Admin**: `PENDING` hoặc `CONFIRMED`.
- **Staff**: không được huỷ (không có quyền trong code).

### B5. Trạng thái nào là "terminal" (không đổi được nữa)?
`CANCELLED`, `DELIVERED` (trừ khi khách tạo return), `RETURNED`.

### B6. State machine cho ReturnRequest có bao nhiêu trạng thái?
5 trạng thái: `PENDING`, `APPROVED`, `REJECTED`, `REFUND_PROCESSING`, `COMPLETED`. **`REFUND_PROCESSING` có tham chiếu trong 1 chỗ eligibility check (chặn tạo return mới) nhưng không endpoint nào transition vào state này** → thực tế không có record nào đạt.

---

## 💵 C. COD-specific

### C1. Tại sao trừ kho ngay khi đặt mà không chờ thanh toán?
Chống race condition / oversell. Nếu đợi thanh toán, 2 khách có thể cùng đặt sản phẩm cuối → cả 2 cùng được confirm → drama. Cách này giống Shopee và Tiki.

### C2. Nếu 2 khách cùng đặt sản phẩm cuối xảy ra đồng thời?
2 lớp phòng thủ: (1) app check `stock >= qty`, (2) Postgres CHECK `stock_quantity >= 0`. Cả 2 trong 1 transaction → atomic. Request nào đến sau sẽ bị lỗi `Prisma P2025` → backend trả về "Insufficient stock — please refresh".

### C3. Đơn COD khách không nhận hàng thì sao?
**Chưa có flow chính thức**. Thực tế: shipper mang hàng về, admin can thiệp DB. Đây là gap nghiệp vụ em thừa nhận. Giải pháp: thêm trạng thái `REFUSED` hoặc cho phép `SHIPPING → CANCELLED` kèm hoàn kho.

### C4. Khi Order = DELIVERED, Payment tự động PAID có vấn đề gì?
Với COD thì đúng (shipper thu tiền = giao thành công). Nhưng với VNPay đã PAID từ trước, code sẽ **ghi đè `paidAt`** bằng `deliveredAt` → mất dữ liệu thời điểm thanh toán thực. Fix: chỉ auto khi `method = 'COD'` và `status = 'PENDING'`.

---

## 🔁 D. Đổi trả & Hoàn tiền

### D1. Điều kiện xin đổi trả?
3 điều kiện: (1) `Order.status = DELIVERED`; (2) trong 7 ngày từ `deliveredAt` (env `RETURN_WINDOW_DAYS`); (3) không có return nào đang PENDING/APPROVED/REFUND_PROCESSING cho đơn này.

### D2. Upload bao nhiêu ảnh evidence?
Tối đa **5 ảnh**, JPG/PNG/WebP, lưu Cloudinary. Frontend cảnh báo ≤ 5MB/ảnh nhưng backend **chưa validate size**.

### D3. 3 phương thức hoàn tiền khác nhau ra sao?
- `ORIGINAL`: hoàn về phương thức gốc. COD → chuyển khoản tay. VNPay → **nên** gọi VNPay API nhưng hiện làm tay.
- `STORE_CREDIT`: ghi có vào ví khách. **Chưa có model Wallet** → là string chết.
- `BANK_TRANSFER`: chuyển khoản tay.
Cả 3 đều **thủ công**, hệ thống chỉ ghi nhận.

### D4. Khi nào kho được hoàn lại trong return flow?
Chỉ ở bước `processRefund` (COMPLETED), **không phải** ở bước APPROVE. Lý do: approve mới là "đồng ý nhận lại", hàng chưa thực sự về. Hoàn kho ngay lúc approve có thể dẫn đến bán 1 sản phẩm chưa tồn tại.

### D5. Partial refund có hoạt động đúng không?
**Không**. UI cho chọn items + tính subtotal, nhưng backend `processRefund` hoàn kho **toàn bộ** items của đơn. Số `refundAmount` đúng, nhưng kho bị hoàn thừa. Hạn chế đã biết — tránh dùng partial trong demo.

### D6. Khách có thể xin trả nhiều lần cho 1 đơn?
Có — miễn là tại 1 thời điểm chỉ có 1 request đang active. Ví dụ lần 1 reject → xin lần 2 (còn trong 7 ngày). Mỗi lần tạo record ReturnRequest mới.

---

## 🎪 E. Câu tricky / bắt bẻ (những hạn chế đã biết)

### E1. `REFUND_PROCESSING` enum có mà không endpoint nào set — là bug à?
Không phải bug, là **nợ kỹ thuật**. Em có 1 dòng tham chiếu ở eligibility (`returnService.ts:51`) để chặn tạo return mới nếu có record ở state này — nhưng thực tế không endpoint nào transition vào đó → dead branch. Em định nghĩa từ đầu để chuẩn bị workflow 3 bước (approve → mark-received → refunded), gộp lại thành 1 bước cho MVP. Sẽ thêm endpoint `/mark-received` sau.

### E2. VNPay refund có tự động không?
**Không**. Admin vào VNPay Merchant Portal refund tay, về hệ thống bấm nút ghi nhận. Hạn chế em biết và dự kiến fix bằng cách gọi `POST /sandbox/Merchant/api/refund` của VNPay với `transactionId` đã lưu.

### E3. Frontend hardcode 7 ngày, backend đọc env — có sao không?
**Có**. Nếu admin đổi `RETURN_WINDOW_DAYS=10`, backend cho tạo return đến ngày 10, nhưng frontend vẫn ẩn nút từ ngày 8. Fix: endpoint `/api/config/public` trả về `returnWindowDays` cho frontend.

### E4. Huỷ đơn có hoàn voucher cho khách không?
**Không**. `cancelOrderTransaction` không decrement `voucher.usedCount` cũng không xoá `VoucherUsage`. Dẫn đến voucher bị "mất" counter. Em thừa nhận là bug, fix 2 dòng là xong.

### E5. Ảnh evidence có bị xoá khi return reject không?
**Không**. Vẫn còn trên Cloudinary vĩnh viễn. Nên có cron dọn định kỳ (request > 1 năm + COMPLETED/REJECTED). Hạn chế nhỏ, không ảnh hưởng chức năng.

### E6. Email fail thì làm sao?
Fire-and-forget — `.catch(err => console.error(...))`. Đơn hàng / refund vẫn thành công trong DB, nhưng khách không nhận email. Không có retry queue. Dự định: dùng Bull/BullMQ để queue email jobs với retry.

### E7. Có auto-cancel đơn VNPay không thanh toán không?
**Chưa có**. Đơn mãi ở `PENDING`, kho bị "khoá" đến khi admin cancel tay. Shopee có cơ chế 30 phút — em dự kiến thêm cron chạy mỗi 15 phút: huỷ đơn VNPay PENDING quá 30 phút + hoàn kho.

---

## ⚡ F. Nếu bí — Công thức trả lời

Khi giảng viên hỏi câu bạn không chắc chắn, dùng template:

> "Dạ, em chưa test trường hợp này trong demo. Theo em hiểu code thì [giải thích logic bạn đoán từ code]. Nhưng em sẽ verify sau và báo lại thầy/cô."

**Tuyệt đối tránh:**
- ❌ "Em không biết."
- ❌ Bịa đáp án sai.
- ❌ Đổ lỗi cho AI viết code.

**Nên làm:**
- ✅ Luôn liên kết trả lời với file path: "Em có thể chỉ ở `backend/src/services/orderService.ts` dòng X".
- ✅ Thừa nhận hạn chế kèm giải pháp: "Em biết hạn chế này, nếu có thêm thời gian em sẽ làm Y".
- ✅ So sánh với thực tế: "Shopee/Tiki làm tương tự là...".

---

## 📋 G. Checklist trước khi vào demo

- [ ] Đã chạy thử 1 đơn COD đầy đủ trên local (PENDING → DELIVERED).
- [ ] Đã chạy thử 1 return flow đầy đủ (request → approve → refund).
- [ ] Biết mở được các file tham chiếu khi giảng viên hỏi "chỗ nào trong code".
- [ ] Đã đọc qua 3 file:
  - `demo-order-cod-workflow.md`
  - `demo-return-refund-workflow.md`
  - File này (cheatsheet).
- [ ] Backend đang chạy, seed data đầy đủ (có product, có user admin, có voucher test).
- [ ] Email template đã seed (chạy `prisma/seed-email-templates.ts`).
- [ ] Nếu dùng VNPay: đã config `.env` với sandbox credentials.

---

## 🎤 H. Câu chốt để kết thúc buổi demo

> "Dạ em đã trình bày workflow Order/COD và Return/Refund. Trong quá trình implement, em nhận thấy có một số hạn chế [kể 2-3 cái chính]. Nếu có thêm thời gian, em sẽ ưu tiên: (1) tích hợp VNPay Refund API, (2) thêm bảng ReturnRequestItem cho partial refund đúng nghĩa, (3) cron auto-cancel đơn VNPay chưa thanh toán. Em xin tiếp thu góp ý của thầy/cô."

Chúc bạn demo thành công! 🚀
