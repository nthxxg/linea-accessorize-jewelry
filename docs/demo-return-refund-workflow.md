# 📗 Tài liệu ôn demo — Workflow Đổi trả & Hoàn tiền

> **Mục đích:** Giúp bạn hiểu rõ **nghiệp vụ** của workflow yêu cầu đổi trả (ReturnRequest) và hoàn tiền (refund) để tự tin demo trước giảng viên.
>
> **Đi kèm với**: `demo-order-cod-workflow.md` (vì return chỉ xảy ra sau khi đơn đã DELIVERED).

---

## Mục lục

1. [Bức tranh tổng quan](#1-bức-tranh-tổng-quan)
2. [Model ReturnRequest — Cấu trúc dữ liệu](#2-model-returnrequest)
3. [Các trạng thái (ReturnStatus) và ý nghĩa](#3-các-trạng-thái-returnstatus)
4. [State machine: Order và ReturnRequest "nhảy múa" cùng nhau](#4-state-machine-order--returnrequest)
5. [Điều kiện để được yêu cầu đổi trả (Eligibility)](#5-điều-kiện-eligibility)
6. [Kịch bản 1 — Khách yêu cầu trả hàng](#6-kịch-bản-1--khách-yêu-cầu-trả-hàng)
7. [Kịch bản 2 — Admin duyệt (approve / reject / cancel)](#7-kịch-bản-2--admin-duyệt)
8. [Kịch bản 3 — Admin xử lý hoàn tiền (processRefund)](#8-kịch-bản-3--admin-xử-lý-hoàn-tiền)
9. [3 phương thức hoàn tiền — ORIGINAL / STORE_CREDIT / BANK_TRANSFER](#9-3-phương-thức-hoàn-tiền)
10. [Tại sao thiết kế như vậy — So sánh với thực tế](#10-tại-sao-thiết-kế-như-vậy)
11. [Ưu điểm / Nhược điểm của workflow hiện tại](#11-ưu-điểm--nhược-điểm)
12. [Edge case & gotcha — Những bẫy ẩn](#12-edge-case--gotcha)
13. [Hạn chế đã biết](#13-hạn-chế-đã-biết)
14. [Q&A — Câu hỏi giảng viên có thể hỏi](#14-qa--câu-hỏi-giảng-viên-có-thể-hỏi)

---

## 1. Bức tranh tổng quan

Sau khi khách nhận hàng (`Order.status = DELIVERED`) có **7 ngày** để yêu cầu đổi trả. Workflow gồm 3 giai đoạn:

```
┌─────────────────────────────────────────────────────────────────────┐
│ Giai đoạn 1: Khách yêu cầu                                          │
│ - Chọn đơn đã DELIVERED trong 7 ngày                                │
│ - Điền lý do + tối đa 5 ảnh evidence (Cloudinary)                   │
│ - Backend: tạo ReturnRequest(PENDING) + Order → RETURN_REQUESTED    │
│ - Thông báo về toàn bộ admin/staff                                  │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Giai đoạn 2: Admin duyệt                                            │
│ - Xem chi tiết: lý do, ảnh, thông tin đơn                           │
│ - Bấm APPROVE → ReturnRequest: APPROVED, refundAmount dự kiến       │
│   (email hướng dẫn khách gửi hàng về)                               │
│ - HOẶC bấm REJECT → ReturnRequest: REJECTED, Order về DELIVERED     │
│   (khách có thể xin lại nếu còn trong 7 ngày)                       │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ (chờ nhận hàng trả về)
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Giai đoạn 3: Admin xử lý hoàn tiền                                  │
│ - Admin kiểm tra hàng, quyết định refundAmount chính thức           │
│ - Chọn refundMethod: ORIGINAL / STORE_CREDIT / BANK_TRANSFER        │
│ - Backend atomic:                                                   │
│   1. ReturnRequest → COMPLETED                                      │
│   2. Payment → REFUNDED                                             │
│   3. Hoàn kho từng OrderItem (InventoryTransaction RETURN_ADD)      │
│   4. Order → RETURNED                                               │
│ - Email "hoàn tiền thành công" + notification cho khách             │
└─────────────────────────────────────────────────────────────────────┘

Ngoài ra: Admin có thể CANCEL một return đã APPROVED (khi khách
không gửi hàng về trong thời gian hợp lý) → về lại DELIVERED.
```

**Điểm quan trọng:**
- Không có trạng thái "đang vận chuyển hàng về" (shipping back) — bước đó là **offline**, admin tự kiểm tra kho nhận.
- **Hoàn kho CHỈ xảy ra ở Giai đoạn 3** (không phải ở bước APPROVE). Logic: admin phải thấy hàng thực, đánh giá tình trạng, rồi mới hoàn kho + tiền.
- Mọi refund đều **thủ công** (chưa gọi VNPay Refund API hay ví store credit).

---

## 2. Model ReturnRequest

Định nghĩa tại `backend/prisma/schema.prisma:724-744`:

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | String (cuid) | Khoá chính |
| `orderId` | String FK → Order | Đơn hàng bị trả |
| `userId` | String FK → User | Khách (redundant với Order.userId để query nhanh) |
| `reason` | String | Lý do trả — khách tự điền (bắt buộc) |
| `evidence` | String[] | Mảng URL ảnh đã upload lên Cloudinary (tối đa 5) |
| `status` | ReturnStatus enum | PENDING / APPROVED / REJECTED / REFUND_PROCESSING / COMPLETED |
| `adminNotes` | String? | Ghi chú của admin (lý do reject, ghi chú refund) |
| `refundAmount` | Decimal? | Số tiền hoàn (admin quyết định — có thể < totalAmount) |
| `refundMethod` | String? | ORIGINAL / STORE_CREDIT / BANK_TRANSFER |
| `processedBy` | String? | userId của admin/staff xử lý |
| `processedAt` | DateTime? | Thời điểm `COMPLETED` |
| `createdAt`, `updatedAt` | DateTime | Tự động |

**Relation:** `ReturnRequest` nhiều-một với `Order`. **Nghĩa là** một đơn có thể có **nhiều** ReturnRequest trong lịch sử (ví dụ xin lần 1 bị reject → xin lại lần 2 → ok). Nhưng tại 1 thời điểm chỉ có **1 request đang active** (PENDING / APPROVED / REFUND_PROCESSING) — xem §5.

---

## 3. Các trạng thái (ReturnStatus)

Enum có **5 giá trị** (`schema.prisma:747-753`):

| Trạng thái | Ý nghĩa | Ai set? |
|---|---|---|
| `PENDING` | Khách vừa submit, chờ admin xem | Tự động khi khách tạo request |
| `APPROVED` | Admin đã duyệt, đồng ý nhận lại hàng + hoàn tiền. **Hàng chưa về**. `refundAmount` đã set dự kiến. | Admin (qua `/approve`) |
| `REJECTED` | Admin từ chối. Order tự động về `DELIVERED`. Khách có thể xin lại nếu còn ≤ 7 ngày. | Admin (qua `/reject` hoặc `/cancel`) |
| `REFUND_PROCESSING` | **⚠️ Được khai báo + tham chiếu ở eligibility check, nhưng không có endpoint nào set** — xem §12. | (không có endpoint set) |
| `COMPLETED` | Đã hoàn tiền xong, kho đã được hoàn, Order về `RETURNED`. | Admin (qua `/refund`) |

### ⚠️ Về `REFUND_PROCESSING`

Trạng thái này **có trong enum** và **có tham chiếu trong 1 chỗ logic** (`returnService.ts:51`) — khi khách xin tạo return mới, backend check xem có return nào đang PENDING / APPROVED / **REFUND_PROCESSING** không; nếu có thì chặn. **Nhưng không có endpoint nào transition một return từ APPROVED → REFUND_PROCESSING**. Nghĩa là trong thực tế, không bao giờ có record nào đạt trạng thái này → dòng check ở eligibility là "dead branch" (phòng hờ tương lai).

Ý định ban đầu (đọc từ `docs/return-refund-business-analysis.md`) là mốc giữa "đã approve, đang chờ nhận hàng thực tế" và "đã kiểm hàng, sẵn sàng hoàn tiền".

**Hiện tại code nhảy thẳng APPROVED → COMPLETED** trong 1 cú `processRefund`. **Hệ quả:** không có cách nào phân biệt "đã nhận hàng về, đang kiểm" với "chưa nhận hàng" — admin phải ghi manual vào `adminNotes`.

**Nếu giảng viên moi ra:**
> "Em thừa nhận hiện tại không có endpoint nào set REFUND_PROCESSING, nên thực tế không có record nào ở trạng thái này — mặc dù em có giữ dòng check ở eligibility để phòng hờ. Em định nghĩa để chuẩn bị cho workflow 3 bước: approve → nhận hàng thực tế (REFUND_PROCESSING) → hoàn tiền (COMPLETED). Nếu có thời gian, em sẽ thêm endpoint `/mark-received` để transition APPROVED → REFUND_PROCESSING."

---

## 4. State machine: Order + ReturnRequest

Hai model "nhảy múa" với nhau. Đây là sơ đồ tổng hợp:

```
              ┌─────────────┐
   Order:    │  DELIVERED  │
              └──────┬──────┘
                     │ Khách submit return request
                     ▼
   Order:    ┌──────────────────┐          ReturnRequest:
            │ RETURN_REQUESTED │            ┌─────────┐
             └──────┬───────────┘            │ PENDING │
                    │                         └────┬────┘
          ┌─────────┼─────────────┐                │
          │         │             │      ┌─────────┼─────────┐
      (reject)  (approve)      (approve) │     (approve) (reject)
          │         │             │      │         │         │
          ▼         ▼             ▼      ▼         ▼         ▼
    ┌─────────┐ (stay same   (stay same        ┌──────────┐ ┌──────────┐
    │DELIVERED│ RETURN_      RETURN_          │ APPROVED │  │ REJECTED │
    └─────────┘ REQUESTED)   REQUESTED)        └────┬─────┘  └──────────┘
                                                     │
                                             (process refund)  or  (cancel)
                                                     │                │
                                                     ▼                ▼
                                              ┌───────────┐   (back to REJECTED
   Order:                                     │ COMPLETED │    + Order → DELIVERED)
                                              └───────────┘
   Order:
   ┌──────────┐
   │ RETURNED │
   └──────────┘
```

### Bảng chuyển trạng thái chính thức

| Từ Order | Từ ReturnRequest | Hành động | Sang Order | Sang ReturnRequest |
|---|---|---|---|---|
| DELIVERED | (không có) | Khách submit | RETURN_REQUESTED | PENDING |
| RETURN_REQUESTED | PENDING | Admin approve | RETURN_REQUESTED (giữ nguyên) | APPROVED |
| RETURN_REQUESTED | PENDING | Admin reject | **DELIVERED** | REJECTED |
| RETURN_REQUESTED | APPROVED | Admin process refund | **RETURNED** | COMPLETED |
| RETURN_REQUESTED | APPROVED | Admin cancel (khách không gửi về) | **DELIVERED** | REJECTED |

**💡 Để ý kỹ:**
- Khi approve, Order **không đổi trạng thái** — vẫn ở `RETURN_REQUESTED` vì hàng chưa về kho.
- Khi reject (hoặc cancel), Order **về lại DELIVERED** → khách có thể xin lại trong 7 ngày (nếu còn) hoặc coi như đã giao xong.
- Chỉ khi `processRefund` thành công, Order mới → `RETURNED` (terminal).

---

## 5. Điều kiện eligibility

Để được tạo `ReturnRequest`, backend kiểm tra 3 điều kiện (`returnService.ts:26-55`):

### ✅ Điều kiện 1: Đơn phải là `DELIVERED`
```
if (order.status !== 'DELIVERED') → 400 "Only delivered orders can be returned"
```

### ✅ Điều kiện 2: Trong 7 ngày kể từ `deliveredAt`
```
cutoffDate = order.deliveredAt + RETURN_WINDOW_DAYS (env, mặc định 7)
if (now > cutoffDate) → 400 "Return window has expired (7 days from delivery)"
```

### ✅ Điều kiện 3: Không có return nào "đang active"
```
existingReturn = order.returnRequests.find(r => 
  r.status === 'PENDING' || r.status === 'APPROVED' || r.status === 'REFUND_PROCESSING'
)
if (existingReturn) → 400 "A return request already exists for this order"
```

**Ý nghĩa:** nếu request trước đã `REJECTED` hoặc `COMPLETED` → **cho phép** tạo request mới (còn hợp lệ điều kiện 1 & 2). Điều này đúng: khách xin lần 1 bị reject, có thể xin lại với lý do rõ hơn.

### 🚨 Gotcha: Frontend và Backend **lệch nhau** về 7 ngày

- **Backend**: đọc `RETURN_WINDOW_DAYS` từ env (`config/env.ts:20`), mặc định `7`.
- **Frontend**: `OrderDetail.tsx:193` hardcode `differenceInDays(new Date(), order.deliveredAt) <= 7`.

Nếu đổi `RETURN_WINDOW_DAYS=10` trong env:
- Backend: cho tạo return đến ngày thứ 10.
- Frontend: nút "Yêu cầu đổi trả" **biến mất** sau ngày thứ 7 (vì hardcode).

**Giải pháp đúng:** thêm endpoint `/api/config/public` trả về `{ returnWindowDays }`, frontend fetch từ đó.

---

## 6. Kịch bản 1 — Khách yêu cầu trả hàng

> **Ví dụ:** Khách Nguyễn Văn A nhận nhẫn kim cương ngày 15/04/2026 (`deliveredAt`). Đến ngày 17/04, nhẫn bị lỏng đá → xin trả.

### 🔵 Bước 1 — Khách vào `/tai-khoan/don-hang/:id`

- Frontend load order từ API `GET /api/orders/me/:id`.
- Check `canReturn` tại `OrderDetail.tsx:190-193`:
  ```ts
  canReturn = statusLower === "delivered" 
           && !!order.deliveredAt 
           && differenceInDays(now, order.deliveredAt) <= 7
  ```
- Nếu `canReturn === true` → hiện nút **"Yêu cầu đổi trả"**.

### 🔵 Bước 2 — Khách bấm nút, dialog mở ra

Dialog có:
- **Textarea lý do** (bắt buộc).
- **Upload evidence** (tối đa 5 ảnh, JPG/PNG/WebP, cảnh báo "≤ 5MB mỗi ảnh").
- Preview ảnh + nút X để xoá từng ảnh.
- Nút "Gửi yêu cầu".

### 🔵 Bước 3 — Upload evidence (nếu có)

Nếu khách chọn ảnh, trước khi submit backend, frontend upload trước:
- `orderService.uploadReturnEvidence(files)` → `POST /api/returns/upload-evidence` (multipart).
- Backend dùng `multer` + Cloudinary → trả về mảng URL.
- Lưu URL vào state `evidenceUrls`.

### 🔵 Bước 4 — Submit request

Frontend gọi `POST /api/orders/me/:id/return`:
```json
{ "reason": "Nhẫn bị lỏng đá...", "evidence": ["https://res.cloudinary.com/..."] }
```

Backend `createReturnRequest()` tại `returnService.ts:21-105`:

**Kiểm tra eligibility** (§5) → nếu fail thì throw 400.

**Transaction** (atomic):
1. `ReturnRequest.create({ orderId, userId, reason, evidence, status: 'PENDING' })`.
2. `Order.update({ status: 'RETURN_REQUESTED' })` + ghi `OrderStatusHistory` (`fromStatus: DELIVERED, toStatus: RETURN_REQUESTED, note: "Return requested: ..."`).

### 🔵 Bước 5 — Thông báo admin/staff (fire-and-forget)

- Query tất cả user có `role IN ('ADMIN', 'STAFF')` và `isActive = true`.
- `createBulkNotifications()` với:
  - `type = 'ORDER_STATUS'`
  - `title = 'Yêu cầu đổi trả mới #ORD-XXX'`
  - `message = '{recipientName}: {reason.substring(0, 100)}'`
  - `linkUrl = '/quan-tri/doi-tra'`

### 🔵 Bước 6 — Frontend phản hồi

- Toast "Yêu cầu đổi trả đã được gửi thành công, chúng tôi sẽ liên hệ trong 24h".
- Reset form, đóng dialog.
- Order detail reload → thấy status mới là `RETURN_REQUESTED`, nút "Yêu cầu đổi trả" biến mất.

### ⚠️ Lưu ý

- **Khách không nhận email ngay bước này** — chỉ có notification trong app (nếu login lại thấy). Email chỉ được gửi ở bước admin duyệt (approve hoặc reject).
- **Không có validation ảnh phía backend** — cứ có URL là nhận. Nếu khách hack request với URL fake thì vẫn ghi vào DB.

---

## 7. Kịch bản 2 — Admin duyệt

Admin/Staff vào `/quan-tri/doi-tra` → thấy danh sách Return Requests (`GET /api/returns?status=PENDING`) → click vào 1 request để xem detail (`GET /api/returns/:id`).

Detail hiển thị:
- Lý do khách.
- Các ảnh evidence (gallery).
- Thông tin đơn gốc: items, giá, payment method, địa chỉ giao.
- OrderStatusHistory timeline.

Admin có **3 lựa chọn**:

### 🟢 A. Approve (`PUT /api/returns/:id/approve`)

Payload: `{ refundAmount: 1150000, adminNotes?: "..." }`.

Backend (`returnService.ts:177-224`):
- **Validate**: `status === 'PENDING'` (chỉ pending mới approve được).
- Update `ReturnRequest`:
  - `status = 'APPROVED'`
  - `refundAmount = data.refundAmount` (dự kiến, có thể sửa ở bước refund)
  - `adminNotes = data.adminNotes`
  - `processedBy = staffId`
  - **KHÔNG set `processedAt`** (chỉ set khi COMPLETED).
- **KHÔNG đổi Order.status** — vẫn `RETURN_REQUESTED` vì hàng chưa về.
- Gửi email `return-approved` cho khách → nội dung: hướng dẫn gửi hàng về, số refund dự kiến.
- Tạo notification cho khách.

### 🔴 B. Reject (`PUT /api/returns/:id/reject`)

Payload: `{ adminNotes: "Ảnh không chứng minh lỗi sản xuất..." }` (bắt buộc có lý do).

Backend (`returnService.ts:228-291`):
- **Validate**: `status === 'PENDING'`.
- **Transaction** (2 update cùng lúc):
  1. `ReturnRequest.update({ status: 'REJECTED', adminNotes, processedBy })`
  2. `Order.update({ status: 'DELIVERED' })` + ghi `OrderStatusHistory` (`RETURN_REQUESTED → DELIVERED, note: "Return rejected: ..."`)
- Gửi email `return-rejected` cho khách.
- Notification "Yêu cầu đổi trả không được chấp nhận".

**Hệ quả:** Order về lại `DELIVERED`. Khách có thể **xin lại** nếu còn trong 7 ngày (điều kiện 3 của eligibility cho phép).

### 🟡 C. Cancel (`PUT /api/returns/:id/cancel`)

Dùng khi đã approve nhưng khách **không gửi hàng về** trong thời gian hợp lý (ví dụ 7 ngày sau approve).

Backend (`returnService.ts:408-471`):
- **Validate**: `status === 'APPROVED'` (không dùng được cho PENDING).
- **Transaction**: giống reject — chuyển `ReturnRequest → REJECTED`, `Order → DELIVERED`.
- Gửi email `return-rejected` (reuse template) với note "bị huỷ vì không nhận được hàng".

**⚠️ Đây là thao tác thủ công.** Không có cron tự động phát hiện "return approved > X ngày mà chưa nhận hàng" → admin phải nhớ vào check. Xem §13.

---

## 8. Kịch bản 3 — Admin xử lý hoàn tiền

Đây là bước **quan trọng nhất và phức tạp nhất**. Xảy ra sau khi admin đã **nhận được hàng thực tế** và kiểm tra OK.

### 🔵 Bước 1 — Admin vào detail request đã APPROVED

Click nút **"Xử lý hoàn tiền"** (hoặc trong component `RefundDialog`).

Dialog yêu cầu:
- `refundAmount` (có thể sửa so với lúc approve — ví dụ khách trả thiếu phụ kiện thì giảm số refund).
- `refundMethod`: ORIGINAL / STORE_CREDIT / BANK_TRANSFER.
- `adminNotes` (tuỳ chọn).

### 🔵 Bước 2 — Gọi `POST /api/returns/:id/refund`

Backend `processRefund()` tại `returnService.ts:295-404`:

**Validate**: `status === 'APPROVED'` (không cho refund trực tiếp từ PENDING — phải approve trước).

### 🔵 Bước 3 — Transaction "4-in-1"

Trong 1 Prisma `$transaction`, làm **4 việc cùng lúc**:

**3a. Update ReturnRequest:**
```
status = 'COMPLETED'
refundAmount = data.refundAmount
refundMethod = data.refundMethod
adminNotes = data.adminNotes
processedBy = staffId
processedAt = now()
```

**3b. Update Payment:**
```
payment.status = 'REFUNDED'
```
(Chỉ khi `order.payment` tồn tại — nên nó tồn tại vì order đã DELIVERED nên Payment chắc chắn có.)

**3c. Hoàn kho từng OrderItem** (lặp qua toàn bộ items của đơn):
- Nếu có `variantId`:
  - `productVariant.stockQuantity += quantity`
  - Gọi `rollupProductStock(tx, productId)` để aggregate lại.
- Nếu không có variant:
  - `product.stockQuantity += quantity`
- Tạo `InventoryTransaction` với:
  - `type = 'RETURN_ADD'`
  - `quantity = +quantity`
  - `reason = "Return refund for order {orderCode}"`
  - `staffId`, `orderId`, `orderItemId` để audit.

**3d. Update Order:**
```
order.status = 'RETURNED'
+ ghi OrderStatusHistory (RETURN_REQUESTED → RETURNED, note: "Refund processed: 1150000 via ORIGINAL")
```

### 🔵 Bước 4 — Side effects ngoài transaction

- Email `return-refund-completed` (fire-and-forget) → nội dung: số tiền, phương thức, dự kiến khi nào khách nhận được.
- Notification "Hoàn tiền thành công cho đơn hàng #ORD-XXX, số tiền X đã được hoàn".

### 🚨 Cảnh báo quan trọng

**Hoàn kho là TẤT CẢ items** của đơn, không phải một phần. Nếu khách chỉ trả 1 trong 3 sản phẩm thì code hiện tại **vẫn hoàn kho cả 3** → sai nghiệp vụ.

Đây là **hạn chế lớn** — UI cho phép partial refund (`RefundDialog` có chọn items) nhưng backend không dùng danh sách items đó. Xem §13.

---

## 9. 3 phương thức hoàn tiền

Field `refundMethod` chấp nhận 3 giá trị string:

### 🟦 `ORIGINAL` — Hoàn về phương thức gốc

- **COD**: không thể "hoàn về tiền mặt" — admin phải **chuyển khoản thủ công** sang tài khoản ngân hàng của khách (khách cung cấp số tài khoản qua email).
- **VNPAY**: lý thuyết gọi VNPay Refund API. **Thực tế code hiện tại KHÔNG gọi API này** → admin phải vào VNPay Merchant Portal để refund thủ công.

### 🟨 `STORE_CREDIT` — Ghi có vào ví khách

- **Không có model Wallet/StoreCredit trong DB** → đây là **field string chết**.
- Nếu admin chọn option này, hệ thống chỉ ghi string "STORE_CREDIT" vào DB và gửi email.
- Khách **không thể dùng** store credit khi mua lần sau (vì không có logic).

### 🟩 `BANK_TRANSFER` — Chuyển khoản tay

- Admin chuyển tiền từ ngân hàng shop sang tài khoản khách.
- Hệ thống chỉ ghi nhận đã refund, không có validation hay tích hợp với bank API.

### 💡 Cả 3 phương thức đều THỦ CÔNG

**Không có automation.** Admin phải:
1. Gọi khách lấy thông tin TK ngân hàng (hoặc bắt đầu dùng store credit nếu sau này implement).
2. Vào Internet Banking / VNPay Merchant Portal chuyển tiền.
3. Sau đó mới bấm nút "Xử lý hoàn tiền" trong hệ thống để đánh dấu.

**So sánh thực tế:**
- **Shopee**: refund tự động về phương thức gốc (Shopee có ví ShopeePay).
- **Tiki**: có ví Tiki Xu, refund vào ví mặc định.
- **Linea (dự án này)**: tất cả thủ công — chấp nhận được cho shop nhỏ, nhưng không scale được.

---

## 10. Tại sao thiết kế như vậy

### 10.1 Tại sao 7 ngày?

- **Shopee**: 7 ngày cho hàng thường, 15 ngày cho Shopee Mall.
- **Tiki**: 30 ngày cho đa số mặt hàng.
- **Shopify**: tuỳ cấu hình merchant.
- **Luật Việt Nam** (Luật Bảo vệ Quyền lợi Người tiêu dùng 2010): không bắt buộc khung thời gian, nhưng thường là 7-15 ngày.

Lina chọn **7 ngày** vì:
- Đủ thời gian cho khách kiểm tra chất lượng.
- Không quá dài để tránh lạm dụng (khách đeo xong không thích thì trả).
- Phù hợp với trang sức — không phải mặt hàng tiêu dùng nhanh (hợp với Shopee benchmark).

### 10.2 Tại sao hoàn kho CHỈ ở bước refund, không phải bước approve?

**Luồng logic:**
1. Approve = **đồng ý** nhận hàng trả, chưa nhận.
2. Hàng về → admin kiểm tra thực tế (có thể bị hỏng thêm trên đường vận chuyển, hoặc khách trả thiếu phụ kiện).
3. Nếu OK → refund + hoàn kho.
4. Nếu không OK → admin có thể cancel (return → REJECTED, Order → DELIVERED, kho **không hoàn**).

Nếu hoàn kho ngay lúc approve:
- Kho hiển thị có hàng để bán.
- Nhưng hàng thực tế chưa về hoặc không còn dùng được → bán cho khách khác → drama.

Đây là **nghiệp vụ đúng**. Lý luận cho giảng viên nếu bị hỏi.

### 10.3 Tại sao không map refund tới từng OrderItem?

**Thực tế**: UI `RefundDialog` có chọn "toàn bộ" hoặc "một phần" (chọn items). Nhưng **backend processRefund không nhận danh sách items** → hoàn kho tất cả.

**Lý do lịch sử** (đoán dựa trên code): MVP chỉ hỗ trợ toàn bộ, về sau thêm UI partial nhưng chưa kịp sửa backend.

**Giải pháp đúng**: thêm bảng `ReturnRequestItem` (orderItemId, quantity, refundAmount) → backend loop qua bảng này thay vì `order.items`. Đây là refactor lớn.

### 10.4 Tại sao có audit log 2 tầng?

Mỗi action đều có:
- **OrderStatusHistory**: lưu chuyển trạng thái của Order.
- **AuditLog** (qua middleware `auditLogger`): lưu API call level (method, path, user, body snippet).

Lý do: OrderStatusHistory focus nghiệp vụ đơn hàng, AuditLog focus bảo mật/kỹ thuật. Không duplicate.

---

## 11. Ưu điểm / Nhược điểm

### ✅ Ưu điểm

1. **Transaction atomic** — 4 thay đổi ở `processRefund` đều nằm trong 1 transaction → nếu fail giữa chừng thì rollback toàn bộ, không có dữ liệu dở dang.
2. **Audit trail đầy đủ** — `OrderStatusHistory` + `AuditLog` + `InventoryTransaction` → tra ngược được mọi hành động.
3. **Email + notification đồng bộ** — khách được cập nhật tại mỗi mốc (approve / reject / refund).
4. **Evidence lưu trên Cloudinary** — không bị phình DB, dễ scale.
5. **Tách biệt "đồng ý nhận hàng" (APPROVED) và "đã hoàn tiền" (COMPLETED)** — đúng nghiệp vụ thực tế.
6. **Cho phép xin trả lại sau reject** — khách không bị chặn vĩnh viễn nếu reject lần 1 có lý do.

### ❌ Nhược điểm

1. **Không hỗ trợ partial refund thật sự** — backend hoàn kho tất cả items.
2. **Cả 3 phương thức refund đều thủ công** — không tích hợp VNPay, không có ví store credit.
3. **Frontend/Backend không đồng bộ 7 ngày** — env đổi thì frontend không đổi.
4. **Không có auto-cancel return treo** — admin phải nhớ cancel thủ công.
5. **`REFUND_PROCESSING` có trong enum + 1 dòng check nhưng không endpoint nào set** — dead branch, gây confusion cho developer sau.
6. **Ảnh evidence không được xoá khi reject** — phình Cloudinary.
7. **Không validate kích thước file backend** — chỉ frontend thông báo "≤ 5MB".
8. **Không có trường hợp "đơn COD khách chưa thanh toán"** — vì logic auto-PAID ở DELIVERED đảm bảo Payment luôn PAID khi chuyển sang RETURN_REQUESTED → không gặp.

---

## 12. Edge case & gotcha

### 12.1 Đơn chưa PAID xin trả được không?
- Không. Phải `Order.status = DELIVERED`, mà DELIVERED thì auto `Payment.status = PAID` (xem `orderService.ts:467-473`) → không có case `Payment.PENDING + Order.DELIVERED` trong thực tế.

### 12.2 Xin trả nhiều lần cho cùng 1 đơn?
- **Có** — miễn là tại 1 thời điểm chỉ có 1 request đang active.
- Ví dụ: xin lần 1 → bị reject → xin lần 2 → bị reject → xin lần 3. Miễn còn ≤ 7 ngày.
- Mỗi lần là 1 record ReturnRequest mới.

### 12.3 Admin approve rồi khách không gửi hàng về
- Không có cron job phát hiện tự động.
- Admin phải vào xem danh sách → filter status `APPROVED` → bấm Cancel cho từng request quá hạn.
- **Điểm yếu**: dễ quên, return bị "treo" vô thời hạn.

### 12.4 `REFUND_PROCESSING` enum có 1 tham chiếu nhưng không ai set
- Xem §3. Được khai báo + check trong eligibility (`returnService.ts:51`) để chặn tạo return mới nếu có record ở state này, **nhưng không có endpoint nào transition vào state này** → trong thực tế không có record nào đạt → dòng check đó là dead branch.
- Fix đầy đủ: thêm endpoint `/mark-received` để chuyển APPROVED → REFUND_PROCESSING khi admin nhận được hàng về thực tế. Hoặc xoá trạng thái khỏi enum nếu chấp nhận workflow 2 bước.

### 12.5 Partial refund UI vs backend
- UI `RefundDialog.tsx` cho chọn items + tính subtotal.
- Backend processRefund không nhận items → hoàn kho **tất cả**.
- **Hệ quả:** Nếu admin chọn partial, số refundAmount sẽ đúng (admin set tay), nhưng **kho bị hoàn thừa**.
- **Nói trước với giảng viên:** "Em biết, dùng full refund trong demo để tránh bug."

### 12.6 Ảnh evidence không bị xoá
- Khi return bị reject hoặc completed, ảnh vẫn còn trên Cloudinary vĩnh viễn.
- Không tự động xoá.
- Lý do: giữ audit trail, nhưng nên có cron dọn định kỳ (>1 năm chẳng hạn).

### 12.7 Email template thiếu sẽ im lặng
- `emailService.sendTemplateEmail()` (`emailService.ts:68-82`): `if (!template || !template.isActive) return;` — **không log lỗi**.
- Nếu template `return-approved` bị admin tắt qua CMS → không có email gửi, không có cảnh báo.
- Mitigation: seed template ở `prisma/seed-email-templates.ts` nên luôn có mặc định.

### 12.8 Deleted products trong đơn RETURNED
- Hoàn kho vẫn thành công (không check `product.status`) → nhưng `stockQuantity` của 1 DELETED product tăng lên → không hiện trên storefront (vì filter `ACTIVE`) → kho "zombie".
- Khó xảy ra trong thực tế (ai xoá product đã từng bán?) nhưng là edge case.

### 12.9 Concurrent approve + cancel
- Nếu 2 admin đồng thời bấm approve và cancel cùng 1 request → 1 thành công, 1 nhận error "Can only X pending/approved return requests".
- Không có optimistic lock → last-write-wins. Chấp nhận được cho shop quy mô nhỏ.

### 12.10 Đơn RETURNED có xin trả lại không?
- Không. Eligibility điều kiện 1 yêu cầu `DELIVERED`, mà RETURNED ≠ DELIVERED → chặn.
- Đúng nghiệp vụ: đã trả rồi không trả nữa.

### 12.11 Notification cho ADMIN và STAFF đều nhận
- Khi customer tạo return, bulk notify cho cả ADMIN và STAFF (`isActive = true`).
- Nếu shop có 5 staff, mỗi người nhận 1 notification → có thể overkill. Nên ưu tiên notify role ADMIN trước (hiện tại không phân biệt).

### 12.12 Return request không có OrderItem FK
- Model ReturnRequest không link tới specific items.
- Nếu đơn có 3 items khách chỉ trả 2, không có cách nào biết từ DB request này cover items nào.
- Phải trace qua `adminNotes` (free text) — không query được.

---

## 13. Hạn chế đã biết

Tổng hợp các điểm nên "thú nhận trước" với giảng viên:

| # | Hạn chế | Workaround hiện tại | Giải pháp đề xuất |
|---|---|---|---|
| 1 | `REFUND_PROCESSING` có trong enum + check eligibility nhưng không endpoint nào set | Trong thực tế không có record nào ở state này | Thêm endpoint `/mark-received` để set trạng thái này khi nhận hàng thực tế |
| 2 | Partial refund backend hoàn kho toàn bộ | Chỉ demo full refund | Thêm bảng `ReturnRequestItem(orderItemId, quantity)` |
| 3 | 3 phương thức refund đều thủ công | Admin làm tay ngoài hệ thống | Tích hợp VNPay Refund API, xây module Wallet cho STORE_CREDIT |
| 4 | Frontend/Backend lệch 7 ngày | Để đồng bộ là 7 | Tạo endpoint `/api/config/public` → frontend fetch |
| 5 | Không auto-cancel return approved quá hạn | Admin nhớ vào check | Cron job daily quét `APPROVED` > 14 ngày → auto cancel |
| 6 | Ảnh evidence không dọn | Giữ mãi trên Cloudinary | Cron job dọn ảnh của request > 1 năm + COMPLETED/REJECTED |
| 7 | Email template thiếu im lặng | Seed đầy đủ lúc init | Log warning khi template missing + alert admin |
| 8 | Không có pre-validate file size backend | Phụ thuộc Cloudinary | Multer option `limits.fileSize: 5MB` ở route |
| 9 | Không map request → OrderItems | `adminNotes` free text | Bảng `ReturnRequestItem` như #2 |
| 10 | Không lock concurrent edit | Last-write-wins | Optimistic lock qua `updatedAt` |

---

## 14. Q&A — Câu hỏi giảng viên có thể hỏi

### ❓ Câu 1 — "Tại sao chỉ cho phép trả trong 7 ngày?"
**Trả lời:**
> "Em chọn 7 ngày để cân bằng giữa quyền lợi khách (đủ thời gian kiểm tra chất lượng trang sức) và rủi ro lạm dụng (khách đeo xong trả lại). Đây là chuẩn của Shopee cho hàng thường. Tiki dùng 30 ngày nhưng với trang sức có giá trị cao, 7 ngày là hợp lý vì khách thường kiểm tra ngay khi nhận. Thông số `RETURN_WINDOW_DAYS` là env var để có thể config sau này nếu nghiệp vụ thay đổi."

### ❓ Câu 2 — "Đơn COD hoàn tiền bằng cách nào?"
**Trả lời:**
> "Với COD, em cho phép chọn `refundMethod` là `BANK_TRANSFER` hoặc `ORIGINAL` (trong trường hợp này cũng là chuyển khoản vì đã thu tiền mặt từ shipper). Admin chuyển khoản thủ công sang tài khoản ngân hàng khách (khách cung cấp qua email sau khi được approve), rồi bấm nút 'Xử lý hoàn tiền' để đánh dấu trong hệ thống. Em chưa tích hợp API ngân hàng tự động vì lý do bảo mật và chi phí — đây là compromise cho MVP."

### ❓ Câu 3 — "VNPay có hoàn tiền tự động không?"
**Trả lời:**
> "Hiện tại em **chưa** gọi VNPay Refund API tự động. Admin phải vào VNPay Merchant Portal refund thủ công, rồi về hệ thống bấm nút hoàn tiền. Em biết đây là hạn chế — nếu có thêm thời gian, em sẽ gọi POST tới sandbox endpoint `/sandbox/Merchant/api/refund` của VNPay với `vnp_TxnRef` đã lưu trong `Payment.transactionId`."

### ❓ Câu 4 — "Nếu sản phẩm đã bị xoá mềm rồi khách xin trả, có hoàn kho được không?"
**Trả lời:**
> "Có, vì code trong `processRefund` không kiểm tra `product.status`. Nó chỉ dùng `productId` từ `OrderItem` (đã snapshot) để increment `stockQuantity`. Kho sẽ tăng cho product DELETED, nhưng vì storefront filter `status = ACTIVE` nên không bán được → kho 'zombie'. Đây là edge case hiếm — không ai xoá product đang có đơn chưa giao hoàn tất — nhưng đúng là chưa handle hoàn hảo."

### ❓ Câu 5 — "Tại sao cần `REFUND_PROCESSING` mà code không set?"
**Trả lời:**
> "Em có khai báo enum và có 1 chỗ tham chiếu trong logic eligibility — `returnService.ts:51` check nếu đang có return ở state này thì chặn tạo mới. Nhưng thực sự **không có endpoint nào transition vào state này** — nên trong thực tế không bao giờ có record nào ở đó, dòng check là dead branch. Em định nghĩa từ đầu để chuẩn bị cho workflow 3 bước: approve → nhận hàng (REFUND_PROCESSING) → hoàn tiền (COMPLETED), nhưng do thời gian em gộp thành 1 bước processRefund. Fix: thêm endpoint `/mark-received` cho admin xác nhận đã nhận hàng."

### ❓ Câu 6 — "Ai được phép duyệt return — ADMIN hay STAFF?"
**Trả lời:**
> "Em đang cho cả 2 role (`ADMIN, STAFF`) — middleware `requireRole(['ADMIN', 'STAFF'])` ở `returnRoute.ts`. Staff có thể approve/reject/refund. Nếu shop cần phân quyền chặt hơn (ví dụ chỉ ADMIN mới được refund tiền), em sẽ tách thành 2 middleware: approve/reject cho STAFF, nhưng refund chỉ cho ADMIN."

### ❓ Câu 7 — "Khách có thể xin trả nhiều lần cho cùng 1 đơn không?"
**Trả lời:**
> "Được, miễn là tại 1 thời điểm chỉ có 1 request đang 'active' (PENDING / APPROVED). Logic check tại `returnService.ts:50-55`: nếu tồn tại return đang active thì chặn, nhưng cho phép nếu tất cả đã REJECTED hoặc COMPLETED. Ví dụ lần 1 bị reject vì ảnh mờ, khách chụp lại ảnh rõ rồi xin lần 2 — hoàn toàn hợp lệ."

### ❓ Câu 8 — "Hoàn kho khi nào — lúc approve hay lúc hoàn tiền?"
**Trả lời:**
> "Lúc hoàn tiền (`processRefund`). Lý do: approve chỉ là 'đồng ý' nhận hàng, hàng chưa thực sự về. Nếu hoàn kho ngay lúc approve thì kho hiển thị có hàng để bán, nhưng thực tế hàng chưa về hoặc có thể bị lỗi thêm trên đường → bán cho khách khác → sai nghiệp vụ. Hoàn kho cùng lúc với refund đảm bảo kho chỉ tăng khi đã chắc chắn nhận hàng và đồng ý hoàn tiền."

### ❓ Câu 9 — "Nếu evidence của khách là URL giả mạo (không phải ảnh) thì sao?"
**Trả lời:**
> "Hiện tại backend không validate URL phải là Cloudinary của mình. Khách có thể hack request bằng Postman để gửi URL fake. Frontend thì an toàn vì chỉ upload qua endpoint `/upload-evidence` có multer. Fix: thêm validator kiểm tra URL bắt đầu bằng `res.cloudinary.com/linea-accessorize/...` trong `createReturnRequest`."

### ❓ Câu 10 — "Tại sao không có trạng thái 'đang vận chuyển hàng về'?"
**Trả lời:**
> "Đúng là chưa có endpoint set trạng thái này. Về lý thuyết, em có khai báo `REFUND_PROCESSING` trong enum để phục vụ mục đích này nhưng chưa có code transition vào nó. Workaround hiện tại: admin và khách phối hợp qua email/hotline ngoài hệ thống. Đây là cách Shopee cũng làm trong phase đầu của họ. Để làm chuẩn, em cần thêm bước 'khách upload mã vận đơn' sau khi approve → admin confirm đã nhận hàng → chuyển REFUND_PROCESSING → cuối cùng COMPLETED."

### ❓ Câu 11 — "Partial refund — nếu khách chỉ muốn trả 1/3 sản phẩm thì hệ thống xử lý thế nào?"
**Trả lời (trung thực):**
> "Đây là hạn chế em phải thừa nhận. UI `RefundDialog` cho phép chọn items, nhưng backend `processRefund` hoàn kho tất cả items. Nếu admin chọn partial, `refundAmount` đúng nhưng kho bị hoàn thừa. Em tránh dùng partial trong demo. Fix đúng cần thêm bảng `ReturnRequestItem` với `orderItemId + quantity`, rồi backend loop qua bảng đó thay vì `order.items`."

### ❓ Câu 12 — "Workflow này có scale được cho shop lớn 1000 đơn/ngày không?"
**Trả lời:**
> "Với tỉ lệ đổi trả thông thường 5%, tức ~50 request/ngày, admin phải xử lý thủ công từng cái — không scale. Cần 3 cải tiến: (1) Auto-cancel return treo quá X ngày bằng cron. (2) Tích hợp VNPay Refund API để không cần vào portal. (3) Thêm dashboard thống kê return rate theo product để phát hiện sản phẩm lỗi sớm. Hiện tại mô hình MVP chỉ phù hợp shop vừa/nhỏ."

### ❓ Câu 13 — "Làm sao biết khách có gian lận đổi trả thường xuyên không?"
**Trả lời:**
> "Hiện tại không có flag trong hệ thống. Admin phải query DB thủ công: `SELECT userId, COUNT(*) FROM return_requests GROUP BY userId HAVING COUNT(*) > 3`. Nên thêm dashboard 'Top khách xin đổi trả' và có thể blacklist nếu lạm dụng. Shopee có cơ chế tương tự — khoá tính năng đổi trả với tài khoản nghi ngờ."

### ❓ Câu 14 — "Nếu transaction `processRefund` fail ở giữa thì sao?"
**Trả lời:**
> "Prisma `$transaction` đảm bảo atomic. Nếu fail ở bước nào (ví dụ hoàn kho variant gặp lỗi constraint), tất cả thay đổi trước đó rollback: ReturnRequest quay về APPROVED, Payment không REFUNDED, Order không RETURNED, không có InventoryTransaction nào được tạo. Admin thấy lỗi 500, có thể retry. Không có dữ liệu 'half-way'."

### ❓ Câu 15 — "Email và notification có thể fail không? Hệ thống có recover không?"
**Trả lời:**
> "Email và notification đều là fire-and-forget: `.catch()` log lỗi nhưng không throw. Nếu email service down, refund vẫn hoàn tất trong DB, khách không nhận email. Không có retry queue. Fix: dùng Bull/BullMQ để queue email jobs, retry tối đa 3 lần, sau đó cho vào dead-letter queue cho admin rà tay."

---

## 📎 Phụ lục — File tham khảo

| Phần | File : dòng |
|---|---|
| Model ReturnRequest + enum | `backend/prisma/schema.prisma:724-753` |
| `createReturnRequest` (khách submit) | `backend/src/services/returnService.ts:21-105` |
| `listReturnRequests` (admin list) | `backend/src/services/returnService.ts:109-150` |
| `getReturnRequestDetail` | `backend/src/services/returnService.ts:154-173` |
| `approveReturnRequest` | `backend/src/services/returnService.ts:177-224` |
| `rejectReturnRequest` | `backend/src/services/returnService.ts:228-291` |
| `processRefund` (atomic 4-in-1) | `backend/src/services/returnService.ts:295-404` |
| `cancelReturnRequest` | `backend/src/services/returnService.ts:408-471` |
| Route + multer upload | `backend/src/routes/returnRoute.ts` |
| Email templates return-* | `backend/src/utils/emailTemplates.ts` |
| RETURN_WINDOW_DAYS config | `backend/src/config/env.ts:20` |
| Customer return dialog | `src/pages/account/OrderDetail.tsx:150-250, 495-581` |
| Admin refund dialog | `src/components/admin/RefundDialog.tsx` |
| Service FE return | `src/services/orderService.ts:82-98` |
| Admin service FE | `src/services/adminService.ts:783-811` |

---

> **Lời khuyên cuối:** trước demo, chạy thử 1 kịch bản đầy đủ trên local:
> 1. Đặt đơn COD → admin confirm → packaging → shipping → delivered.
> 2. Khách vào tài khoản → xin đổi trả + upload 1 ảnh.
> 3. Admin approve với `refundAmount = 1150000`.
> 4. Admin processRefund với `refundMethod = BANK_TRANSFER`.
> 5. Check DB: Order `RETURNED`, Payment `REFUNDED`, kho đã tăng, có `InventoryTransaction` type `RETURN_ADD`, có email log.
>
> Làm 1 lần để nói chuyện tự tin, không phải "em nghĩ là..." mà "em đã chạy và thấy...".
