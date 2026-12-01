# Kịch Bản Demo 15 Phút — Bám Sát 4 Activity Diagram

> **In file này 2 mặt A4 cầm theo trên sân khấu.**
>
> Mỗi bước trong các bảng dưới đều có **số bước QT** khớp 1-1 với mô tả trong `docs/sequence-diagram-prompt-QT[1-4]-*.md` và 4 file activity diagram tại `UML/Activity-diagram-XML-draw.io/`. Khi giảng viên hỏi "bước này tương ứng với chỗ nào trong activity diagram?" — bạn chỉ vào A4 in màu là ra ngay.
>
> **Quy ước cột:**
> - `Bước QT` — số bước trong activity diagram tương ứng (✓ = bước demo, ⏭ = bước skip có giải thích miệng)
> - `Tab` — tab nào (1=KH, 2=Staff, 3=Admin, 4=Gmail) — xem `pre-flight checklist` trong plan tổng
> - `Thao tác` — click/gõ gì trên màn hình
> - `Lời thoại` — câu nói tiếng Việt với giảng viên (đọc gần như nguyên văn)

---

## Tổng Quan 15 Phút

| Thời điểm | Activity Diagram | Vai trò | Sub-section file này |
|-----------|------------------|---------|---------------------|
| 0:00 – 0:45 | — (mở đầu) | — | [§ Phase 0](#phase-0--mở-đầu-045-giây) |
| 0:45 – 5:45 | **QT1 — Đặt hàng online** | Khách hàng | [§ Phase 1 / QT1](#phase-1--qt1-đặt-hàng-online-5-phút) |
| 5:45 – 8:30 | **QT3 — Xử lý đơn & Giao hàng** | Nhân viên | [§ Phase 2 / QT3](#phase-2--qt3-xử-lý-đơn-hàng--giao-hàng-2-phút-45s) |
| 8:30 – 10:45 | **QT4 — Đổi trả & Hoàn tiền** | KH ↔ NV | [§ Phase 3 / QT4](#phase-3--qt4-đổi-trả--hoàn-tiền-2-phút-15s) |
| 10:45 – 12:45 | **QT2 — Nhập hàng từ NCC** | NV + Admin | [§ Phase 4 / QT2](#phase-4--qt2-nhập-hàng-từ-ncc-2-phút) |
| 12:45 – 14:30 | — (báo cáo) | Admin | [§ Phase 5](#phase-5--báo-cáo--khuyến-mãi-1-phút-45s) |
| 14:30 – 15:00 | — (kết thúc) | — | [§ Phase 6](#phase-6--kết-thúc-30-giây) |

---

## Phase 0 — Mở đầu (0:45 giây)

🗣️ **Lời thoại nguyên văn:**

> "Em xin phép giới thiệu đề tài **A08 — Website bán hàng phụ kiện online Linea Jewelry**. Hệ thống có **3 vai trò** — Khách hàng, Nhân viên, Quản trị viên — và hỗ trợ **2 cổng thanh toán** là COD và VNPay sandbox.
>
> Trong 15 phút, em sẽ demo lần lượt **4 quy trình nghiệp vụ chính** đúng theo 4 activity diagram em đã trình bày trong phần phân tích thiết kế: **QT1 Đặt hàng online**, **QT3 Xử lý đơn & giao hàng**, **QT4 Đổi trả & hoàn tiền**, và **QT2 Nhập hàng từ nhà cung cấp**.
>
> Bắt đầu với QT1 ạ."

`[THAO TÁC]` Chỉ vào A4 in 4 activity diagram → chuyển sang **Tab 1 (Khách hàng)**.

---

## Phase 1 — QT1 Đặt hàng online (5 phút)

> **Participants trong QT1:** `KH` (Khách hàng) · `HT` (Hệ thống) · `VNPAY` (Cổng thanh toán)
>
> **Activity diagram XML:** `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT1-Dat-hang-online.drawio.xml`
>
> **Prompt mô tả chi tiết:** `docs/sequence-diagram-prompt-QT1-dat-hang-online.md`

### Sub-phase 1A — Đơn COD (0:45 → 3:00) ⏱ 2 phút 15s

| Bước QT1 | Tab | Thao tác | Lời thoại |
|----------|-----|----------|-----------|
| ✓ 1 `KH→HT` | 1 | Vào trang chủ → click menu **"Bông tai"** | "Bước 1 QT1 — khách duyệt sản phẩm theo danh mục." |
| ✓ 1 `KH→HT` | 1 | Click 1 sản phẩm → trang chi tiết | "Vẫn bước 1 — xem chi tiết, chọn variant." |
| ✓ 2 `KH→HT` | 1 | Chọn size, chất liệu → **"Thêm vào giỏ"** | "Bước 2 — thêm vào giỏ. Hệ thống cho phép thêm giỏ **chưa cần đăng nhập** (extend relationship trong UC)." |
| ✓ 3 `KH→HT` | 1 | Click icon giỏ → **"Tiến hành thanh toán"** | "Bước 3 — nhấn thanh toán." |
| ✓ alt "Đã đăng nhập?" | 1 | Hiện form đăng nhập → nhập `customer@gmail.com` / `customer123` | "Đây là **nhánh alt 'Chưa đăng nhập'** trong QT1 — hệ thống yêu cầu xác thực trước khi vào checkout." |
| ✓ 4–5 `HT→KH`, `KH→HT` | 1 | Trang Checkout → chọn địa chỉ giao hàng | "Bước 4-5 — hiển thị form, khách điền địa chỉ." |
| ✓ 6 `HT→HT` | 1 | Hệ thống tự tính phí ship | "Bước 6 — tính phí vận chuyển theo địa chỉ." |
| ✓ opt "Áp voucher" | 1 | Nhập mã `WELCOME10` → "Áp dụng" | "Đây là **opt 'Áp dụng voucher'** trong QT1 — minh hoạ module Khuyến mãi (mục 5.7 PDF)." |
| ✓ 7 `HT→KH` | 1 | Hiển thị tóm tắt đơn | "Bước 7 — tổng tiền đã giảm 10%." |
| ✓ 8 `KH→HT` | 1 | Chọn **COD** → click **"Đặt hàng"** | "Bước 8 — xác nhận đặt hàng. Đây là **nhánh COD** trong alt 'Phương thức thanh toán'." |
| ✓ 9 `HT→HT` | 1 | (Backend) Tạo Order + Payment = `PENDING` | "Bước 9 — Order/Payment tạo với status `PENDING`." |
| ⏭ 10–15 | — | (Skip nhánh VNPAY trong COD flow) | "Với COD, hệ thống **bỏ qua bước 10-15** vì không cần redirect VNPay. Payment giữ `PENDING` chờ giao hàng." |
| ✓ 16 `HT→HT` | 1 | (Backend) Trừ tồn kho | "Bước 16 — trừ tồn kho **ngay khi đặt** trong `$transaction` Prisma. Chống race condition — như Shopee/Tiki." |
| ✓ 17 `HT→HT` | 1 | (Backend) Lưu order | "Bước 17 — lưu CSDL atomic." |
| ✓ 18 `HT→KH` | 4 | Mở Gmail → email "Đơn #LJ-xxx đã đặt thành công" | "Bước 18 — email xác nhận qua Gmail SMTP." |

🗣️ **Chốt sub-phase 1A:** "Đó là toàn bộ QT1 nhánh COD. Bây giờ em demo nhánh VNPay."

### Sub-phase 1B — Đơn VNPay (3:00 → 5:45) ⏱ 2 phút 45s

| Bước QT1 | Tab | Thao tác | Lời thoại |
|----------|-----|----------|-----------|
| ✓ 1–2 | 1 | Thêm SP khác vào giỏ (nhanh, đã có session) | "Lặp lại bước 1-2 nhanh." |
| ✓ 3–7 | 1 | Checkout → địa chỉ sẵn → bỏ voucher | "Bước 3-7 đã làm rồi — em không lặp." |
| ✓ 8 `KH→HT` | 1 | Chọn **VNPay** → click **"Đặt hàng"** | "Bước 8 — chọn **nhánh VNPAY** trong alt 'Phương thức thanh toán'." |
| ✓ 9 `HT→HT` | 1 | (Backend) Tạo Order + Payment = `PENDING` | "Bước 9 — Order/Payment tạo." |
| ✓ 10 `HT→VNPAY` | 1 | Redirect sang `sandbox.vnpayment.vn/paymentv2/vpcpay.html...` | "Bước 10 — backend ký URL bằng **HMAC-SHA512** rồi redirect. Nội dung URL chứa orderId + amount + bankCode." |
| ✓ 11 `VNPAY→KH` | 1 | Trang VNPay sandbox hiện form thẻ | "Bước 11 — VNPay hiển thị form." |
| ✓ 12 `KH→VNPAY` | 1 | Nhập test card: `9704198526191432198` / `NGUYEN VAN A` / `07/15` → OTP `123456` | "Bước 12 — test card sandbox VNPay chính thức." |
| ✓ 13 `VNPAY→HT` | 1 | VNPay gọi IPN callback qua ngrok về backend | "Bước 13 — callback IPN qua ngrok. Demo này em dùng ngrok vì local không public IP." |
| ✓ 14 `HT→HT` | 1 | (Backend) Verify HMAC-SHA512 | "Bước 14 — **verify chữ ký** trước khi tin tưởng. Đây là điểm bảo mật then chốt — không có verify thì attacker giả mạo response được." |
| ✓ alt "VNPay thành công?" → Có | — | (Backend log: `responseCode=00`) | "Nhánh 'Có' của alt — responseCode = 00 nghĩa là thành công." |
| ✓ 15 `HT→HT` | 1 | (Backend) Payment = `COMPLETED` + Order = `CONFIRMED` | "Bước 15 — **VNPay khác COD**: Order chuyển thẳng `CONFIRMED` luôn (không chờ admin duyệt)." |
| ✓ 16 `HT→HT` | 1 | Trừ tồn kho | "Bước 16 — trừ kho." |
| ✓ 17 `HT→HT` | 1 | Lưu DB | "Bước 17." |
| ✓ 18 `HT→KH` | 1 | Auto-redirect về `/ket-qua-thanh-toan` → "Thanh toán thành công" | "Bước 18 — khách quay về site." |
| ✓ 18 `HT→KH` | 4 | Mở Gmail → email "Thanh toán VNPay thành công" | "Email gửi tự động sau callback hợp lệ." |

🗣️ **Note over HT khi qua đoạn này (nói thêm nếu còn time):** "Em xin lưu ý: trong activity diagram em đã ghi note **'Trừ kho + Lưu Order + Gửi email là 1 transaction — lỗi giữa chừng phải rollback'**. Trong code em dùng `prisma.$transaction([...])` để đảm bảo atomic."

⚠️ **Plan B nếu VNPay lỗi:** Mở 3 screenshot đã chuẩn bị trong folder `requirement/vnpay-demo-screenshots/`. Nói: "Phần này em xin demo qua ảnh đã chuẩn bị do mạng phòng demo không ổn định cho IPN callback. Em đã test thành công trước buổi báo cáo." → tiết kiệm ~1.5 phút.

---

## Phase 2 — QT3 Xử lý đơn hàng & Giao hàng (2 phút 45s)

> **Participants trong QT3:** `HT` · `NV` (Nhân viên) · `DVVC` (Đơn vị vận chuyển) · `KH`
>
> **Activity diagram XML:** `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT3-Xu-ly-don-hang-giao-hang.drawio.xml`
>
> **Prompt mô tả chi tiết:** `docs/sequence-diagram-prompt-QT3-xu-ly-don-hang-giao-hang.md`

### Sub-phase 2A — Khoe phân quyền Staff (5:45 → 6:15) ⏱ 30s

🗣️ "Em chuyển sang vai trò nhân viên xử lý đơn — QT3."

`[THAO TÁC]` Switch sang **Tab 2 — Staff** (đã login sẵn).

🗣️ "Đây là tài khoản `staff@linea.com`. Để ý sidebar bên trái — **không có** Khuyến mãi, NCC, Nhân viên, Báo cáo, Cài đặt, Nhật ký. Đó là vì backend dùng `authorize('ADMIN')` middleware chặn các route đó."

`[THAO TÁC]` Mở DevTools → tab Network → gọi thử `GET /api/reports/revenue` → **403 Forbidden**.

🗣️ "Ngay cả khi staff biết URL API, backend vẫn từ chối. Phân quyền **không chỉ** ẩn UI — phòng thủ nhiều lớp."

### Sub-phase 2B — Vòng đời đơn hàng (6:15 → 8:30) ⏱ 2 phút 15s

| Bước QT3 | Tab | Thao tác | Lời thoại |
|----------|-----|----------|-----------|
| ✓ 1 `HT→NV` | 2 | Badge thông báo "Có 2 đơn mới" trên dashboard | "Bước 1 QT3 — hệ thống chủ động đẩy notification." |
| ✓ 2 `NV→HT` | 2 | Vào `/quan-tri/don-hang` → click đơn COD vừa tạo | "Bước 2 — mở chi tiết đơn." |
| ✓ 3 `HT→NV` | 2 | Trang hiện địa chỉ + items + tổng + COD | "Bước 3 — hiển thị thông tin đơn." |
| ✓ 4 `NV→NV` | 2 | (NV xem & quyết định) | "Bước 4 — nhân viên xác minh thông tin." |
| ✓ alt "Thanh toán hợp lệ?" → Có | 2 | (Đơn hợp lệ → tiếp) | "Nhánh 'Có' của alt — đơn ok, đi tiếp. Nhánh 'Không' sẽ là `CANCELLED` + email cho khách." |
| ✓ 5 `NV→HT` | 2 | Click **"Xác nhận đơn"** → `CONFIRMED` | "Bước 5 — chuyển sang `CONFIRMED`. Trong section 'Lịch sử trạng thái' bên dưới đã có entry mới — đó là `OrderStatusHistory` audit trail." |
| ✓ 6 `NV→NV` | 2 | (Bước nội bộ — lấy hàng từ kho) | "Bước 6 — nhân viên lấy hàng." |
| ✓ 7 `NV→NV` | 2 | Click **"Đóng gói"** → `PACKAGING` | "Bước 7 — đóng gói + in phiếu xuất kho." |
| ✓ 8 `NV→DVVC` | 2 | Click **"Bàn giao vận chuyển"** → nhập tracking `GHTK-DEMO-001` → `SHIPPING` | "Bước 8 — bàn giao cho đơn vị vận chuyển. Em ghi mã tracking để khách tra cứu." |
| ⏭ 9–10 | — | (Skip — không thể giao hàng thật trong demo) | "Bước 9-10 trong activity diagram là DVVC giao đến khách & khách ký biên lai — em không demo được trực tiếp." |
| ✓ alt "Giao thành công?" → Có | 2 | Click **"Đã giao thành công"** → `DELIVERED` | "Em mô phỏng nhánh 'Có' của alt 'Giao thành công?' bằng cách nhấn nút này." |
| ✓ 11 `DVVC→HT` | 2 | (Backend) Cập nhật trạng thái | "Bước 11 — trong thực tế DVVC sẽ gọi API báo về (webhook GHTK/GHN)." |
| ✓ 12 `HT→HT` | 2 | (Backend) Order = `DELIVERED` + Payment auto = `PAID` | "Bước 12 — `DELIVERED`. **Đây là mốc bắt đầu đếm 7 ngày đổi trả.** Với COD, Payment tự động chuyển `PAID` (shipper thu tiền)." |
| ✓ 13 `HT→KH` | 4 | Gmail → email "Đơn đã giao thành công" | "Bước 13 — email tự động." |

🗣️ **Chốt:** "Em vừa đi qua đầy đủ vòng đời 5 trạng thái: `PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED`. Mỗi lần đổi đều có audit log."

---

## Phase 3 — QT4 Đổi trả & Hoàn tiền (2 phút 15s)

> **Participants trong QT4:** `KH` · `HT` · `NV` (CSKH)
>
> **Activity diagram XML:** `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT4-Doi-tra-hoan-tien.drawio.xml`
>
> **Prompt mô tả chi tiết:** `docs/sequence-diagram-prompt-QT4-doi-tra-hoan-tien.md`

### Sub-phase 3A — Khách yêu cầu đổi trả (8:30 → 9:30) ⏱ 1 phút

🗣️ "Bây giờ em chuyển sang QT4 — Đổi trả hoàn tiền. Em dùng **1 đơn đã DELIVERED từ trước** (đã pre-seed) vì đơn vừa tạo cần chờ thời gian."

`[THAO TÁC]` Switch sang **Tab 1 — Customer**.

| Bước QT4 | Tab | Thao tác | Lời thoại |
|----------|-----|----------|-----------|
| ✓ 1 `KH→HT` | 1 | Vào `/tai-khoan/don-hang` → click đơn DELIVERED (pre-seed) | "Bước 1 — khách vào đơn đã DELIVERED." |
| ✓ 2 `KH→HT` | 1 | Click **"Yêu cầu đổi trả"** | "Bước 2 — nhấn đổi trả." |
| ✓ 3 `HT→HT` | 1 | (Backend) Check `deliveredAt + 7 ngày` | "Bước 3 — backend kiểm tra thời hạn." |
| ✓ alt "≤ 7 ngày?" → Có | 1 | (Hợp lệ → form hiện) | "Nhánh 'Có' của alt — còn trong hạn. Nhánh 'Không' sẽ là 'Đã hết hạn đổi trả'." |
| ✓ 4 `HT→KH` | 1 | Form đổi trả hiện | "Bước 4 — form xuất hiện." |
| ✓ 5 `KH→HT` | 1 | Chọn SP → lý do "Sản phẩm bị xước" → upload 1 ảnh | "Bước 5 — chọn SP, nhập lý do, upload bằng chứng. Tối đa 5 ảnh, lưu Cloudinary." |
| ✓ 6 `KH→HT` | 1 | Click **"Gửi yêu cầu"** | "Bước 6." |
| ✓ 7 `HT→HT` | 1 | (Backend) Tạo ReturnRequest = `PENDING` | "Bước 7 — `PENDING`." |
| ✓ 8 `HT→HT` | 1 | (Backend) Lưu DB | "Bước 8." |
| ✓ 9 `HT→NV` | 2 | (Notification badge cho NV) | "Bước 9 — đẩy thông báo cho CSKH." |

### Sub-phase 3B — Nhân viên duyệt + Refund (9:30 → 10:45) ⏱ 1 phút 15s

`[THAO TÁC]` Switch sang **Tab 2 — Staff** → vào `/quan-tri/doi-tra`.

| Bước QT4 | Tab | Thao tác | Lời thoại |
|----------|-----|----------|-----------|
| ✓ 10 `NV→HT` | 2 | Click ReturnRequest mới → xem chi tiết + ảnh evidence | "Bước 10 — NV xem xét." |
| ✓ alt "Phê duyệt?" → Có | 2 | (Quyết định duyệt) | "Nhánh 'Có' của alt — duyệt. Nhánh 'Không' sẽ là `REJECTED` + email lý do từ chối." |
| ✓ 11 `NV→HT` | 2 | Click **"Phê duyệt"** → `APPROVED` | "Bước 11 — `APPROVED`." |
| ✓ 12 `HT→KH` | 4 | Gmail → email "Hướng dẫn gửi hàng về" | "Bước 12 — email kèm mã ReturnRequest + địa chỉ kho." |
| ⏭ 13 | — | (Skip — không demo gửi hàng vật lý) | "Bước 13 trong thực tế là khách gửi hàng qua bưu điện." |
| ⏭ 14 | — | (Skip — không demo nhận hàng) | "Bước 14 — NV nhận hàng kiểm tra. Em bỏ qua phần vật lý này." |
| ✓ 15 `NV→HT` | 2 | Click **"Nhập hoàn tiền"** → nhập số tiền + chọn `BANK_TRANSFER` | "Bước 15 — nhập `refundAmount` + phương thức hoàn tiền." |
| ✓ 16 `HT→HT` | 2 | Backend → `REFUND_PROCESSING` | "Bước 16 — status `REFUND_PROCESSING`." |
| ⏭ 17 `NV→KH` | — | (Skip — chuyển khoản tay) | "Bước 17 — trong thực tế NV chuyển khoản qua app ngân hàng." |
| ✓ 18 `NV→HT` | 2 | Click **"Xác nhận đã hoàn tiền xong"** | "Bước 18 — xác nhận." |
| ✓ 19 `HT→HT` | 2 | Backend → `COMPLETED` | "Bước 19 — status `COMPLETED`. Đây là **terminal state**." |
| ✓ 20 `HT→KH` | 4 | Gmail → email "Hoàn tiền thành công" | "Bước 20 — email kết thúc QT4." |

🗣️ **Chốt:** "Đó là lifecycle đầy đủ ReturnRequest: `PENDING → APPROVED → REFUND_PROCESSING → COMPLETED`."

---

## Phase 4 — QT2 Nhập hàng từ NCC (2 phút)

> **Participants trong QT2:** `NV` · `HT` · `NCC` (Nhà cung cấp)
>
> **Activity diagram XML:** `UML/Activity-diagram-XML-draw.io/Activity-diagram-QT2-Nhap-hang-tu-NCC.drawio.xml`
>
> **Prompt mô tả chi tiết:** `docs/sequence-diagram-prompt-QT2-nhap-hang-tu-ncc.md`

### Sub-phase 4A — Staff tạo GRN (10:45 → 11:45) ⏱ 1 phút

`[THAO TÁC]` Vẫn ở **Tab 2 — Staff**. Vào `/quan-tri/kho-hang`.

| Bước QT2 | Tab | Thao tác | Lời thoại |
|----------|-----|----------|-----------|
| ✓ 1 `HT→NV` | 2 | Trang kho hiện cảnh báo **"⚠️ 1 sản phẩm sắp hết hàng"** (pre-seed) | "Bước 1 QT2 — hệ thống chủ động cảnh báo low-stock." |
| ✓ alt "Cần nhập thêm?" → Có | 2 | (Quyết định nhập) | "Nhánh 'Có' của alt — em cần nhập thêm. Nhánh 'Không' sẽ chỉ ghi note 'Không cần nhập'." |
| ✓ 2 `NV→HT` | 2 | Click **"Tạo phiếu nhập kho (GRN)"** | "Bước 2 — tạo GRN ở `DRAFT`." |
| ✓ 3 `HT→HT` | 2 | Form: chọn NCC, thêm SP, nhập số lượng | "Bước 3 — lưu DRAFT." |
| ⏭ 4–6 | — | (Skip — liên hệ NCC ngoài hệ thống) | "Bước 4-6 trong thực tế là NV gọi điện NCC → NCC giao hàng. Em bỏ qua phần thoại điện." |
| ⏭ 7 `NV→NV` | — | (Skip — kiểm tra hàng vật lý) | "Bước 7 — NV kiểm tra số lượng + chất lượng thực tế." |
| ✓ loop "Đúng SL & CL?" → Có | 2 | (Mô phỏng đã kiểm OK) | "Em mô phỏng loop đã thoát — hàng đúng." |
| ✓ 8 `NV→HT` | 2 | Click **"Lưu nháp"** → GRN trong list ở status `DRAFT` | "**Quan trọng:** Staff chỉ tạo được `DRAFT`, **không tự confirm**. Phải chờ Admin duyệt — chống gian lận 2 lớp." |

### Sub-phase 4B — Admin duyệt GRN (11:45 → 12:45) ⏱ 1 phút

`[THAO TÁC]` Switch sang **Tab 3 — Admin**.

| Bước QT2 | Tab | Thao tác | Lời thoại |
|----------|-----|----------|-----------|
| (gating) | 3 | Vào `/quan-tri/kho-hang` → tab "Phiếu chờ duyệt" | "Quy trình duyệt 2 cấp — Staff đề xuất, Admin chốt." |
| ✓ 8 `NV→HT` | 3 | Click GRN DRAFT → review | "Admin review từng dòng SP, số lượng, NCC." |
| ✓ 9 `HT→HT` | 3 | Click **"Xác nhận nhập kho"** → status `CONFIRMED` | "Bước 9 — `CONFIRMED`." |
| ✓ 10 `HT→HT` | 3 | (Backend) Tạo `InventoryTransaction` type=`IN`, cộng tồn | "Bước 10 — **đây là điểm cốt lõi**: `InventoryTransaction type=IN` được tạo, `stockQuantity` được cộng atomic trong `$transaction` Prisma." |
| ✓ 11 `HT→HT` | 3 | (Backend) Lưu tồn cập nhật | "Bước 11." |
| ✓ 12 `HT→HT` | 3 | (Backend) Ghi `receivedDate = now` | "Bước 12 — ghi ngày nhập thực tế." |
| ✓ 13 `HT→NV` | 3 | Toast "Nhập kho thành công" | "Bước 13 — thông báo." |
| (post) | 3 | Click vào 1 SP trong GRN → xem **lịch sử biến động tồn kho** | "Mỗi lần biến động đều có log — đáp ứng yêu cầu PDF mục 'nhập xuất kho'." |

🗣️ **Note over HT (nói thêm nếu còn time):** "Trong activity diagram em đã ghi note: **'GRN lifecycle 2 trạng thái DRAFT → CONFIRMED'** và **'InventoryTransaction log mọi biến động — type=IN nhập, type=OUT xuất/bán'**. Cả 2 đều khớp với code."

---

## Phase 5 — Báo cáo & Khuyến mãi (1 phút 45s)

> Phase này **không có activity diagram riêng** (QT5+ không yêu cầu trong PDF) nhưng đáp ứng các mục **Thống kê doanh thu / tồn kho / quản lý NV** trong thang điểm CLO3.

`[THAO TÁC]` Vẫn ở **Tab 3 — Admin**.

| Thời điểm | Thao tác | Lời thoại |
|-----------|----------|-----------|
| 12:45 | Khoe sidebar Admin — có thêm Voucher/NCC/NV/Báo cáo/Nhật ký so với Staff | "Sidebar Admin có **đầy đủ 7 mục** mà Staff không có. Phân quyền có cấp độ rõ." |
| 13:00 | Vào `/quan-tri/bao-cao` → Báo cáo doanh thu | "Module **Báo cáo** — yêu cầu CLO3 PDF." |
| 13:15 | Khoe biểu đồ doanh thu hôm nay → có đơn COD và VNPay vừa tạo | "Đơn em vừa tạo ở phút 2 và phút 5 đã được ghi nhận realtime." |
| 13:30 | Tab "Tồn kho" → biểu đồ phân bổ theo danh mục | "Tồn kho realtime — SP vừa nhập GRN đã tăng số lượng." |
| 13:50 | Vào `/quan-tri/khuyen-mai` → click voucher `WELCOME10` → tab "Lịch sử dùng" | "Voucher `WELCOME10` khách dùng ở phút thứ 2 đã được ghi nhận đây — đáp ứng module **Khuyến mãi**." |
| 14:10 | Vào `/quan-tri/nhan-vien` → list NV | "Module **Quản lý tài khoản nhân viên** — yêu cầu PDF mục 'phân quyền'." |
| 14:25 | Vào `/quan-tri/nhat-ky` → tìm dòng "GRN CONFIRMED" vừa duyệt | "Audit log — mọi hành động thay đổi DB đều có ghi nhận. Đáp ứng nghiệp vụ truy vết." |

---

## Phase 6 — Kết thúc (30 giây)

🗣️ **Lời thoại nguyên văn:**

> "Em vừa demo đầy đủ **4 quy trình nghiệp vụ QT1 — QT2 — QT3 — QT4** kết hợp với **3 vai trò** Khách hàng, Nhân viên, Quản trị, qua **2 cổng thanh toán** COD và VNPay sandbox. Mọi bước em demo đều khớp với 4 activity diagram em đã trình bày ở phần phân tích thiết kế.
>
> Hệ thống còn các module phụ như **Wishlist, So sánh sản phẩm, Blog, Notifications, Audit log** mà em xin để dành cho phần hỏi đáp của thầy.
>
> Em xin cảm ơn thầy đã lắng nghe và sẵn sàng nhận câu hỏi ạ."

`[THAO TÁC]` Đóng tab, đứng thẳng, mỉm cười.

---

## Bảng Tra Nhanh — Số Bước QT Cho Mỗi Phase

| Phase | QT | Bước demo thật | Bước skip có giải thích |
|-------|-----|----------------|-------------------------|
| 1A (COD) | QT1 | 1, 2, 3, alt-loggedin, 4, 5, 6, opt-voucher, 7, 8, 9, 16, 17, 18 | 10-15 (nhánh VNPAY) |
| 1B (VNPay) | QT1 | 1-9, 10, 11, 12, 13, 14, alt-success, 15, 16, 17, 18 | — |
| 2 | QT3 | 1, 2, 3, 4, alt-valid, 5, 6, 7, 8, alt-success, 11, 12, 13 | 9, 10 (DVVC giao thật) |
| 3 | QT4 | 1, 2, 3, alt-7days, 4, 5, 6, 7, 8, 9, 10, alt-approve, 11, 12, 15, 16, 18, 19, 20 | 13, 14, 17 (vật lý) |
| 4 | QT2 | 1, alt-need, 2, 3, loop-quality, 8, 9, 10, 11, 12, 13 | 4, 5, 6, 7 (NCC vật lý) |

**Tổng:** Demo khoảng **~63 bước thật** + 13 bước skip có giải thích. Mỗi bước ~10-13 giây.

---

## Ghi Chú Khẩn Cấp Trong Lúc Demo

### Nếu đang demo Phase 1B (VNPay) bị mất kết nối ngrok

1. **Đừng hoảng.** Nói thẳng: "Em xin lỗi thầy, mạng phòng demo không ổn định cho ngrok IPN. Em xin demo qua ảnh đã chuẩn bị trước."
2. Mở folder `requirement/vnpay-demo-screenshots/` → click qua 3 ảnh.
3. Khoảng 30 giây nói qua, rồi nhảy thẳng sang **Phase 2 (Tab 2)**.
4. Tiết kiệm 1-1.5 phút → dùng buffer cho Phase 5.

### Nếu đang demo bị nhảy số bước (forget chỗ nào)

1. Liếc nhanh A4 in 4 activity diagram đặt cạnh.
2. Nói nhỏ "Tiếp theo là bước..." trong khi đọc.
3. **Không bao giờ** nói "em quên rồi" hoặc "em không biết". Nói "em xin tiếp tục với bước kế tiếp" nếu cần skip.

### Nếu thầy ngắt lời hỏi giữa demo

1. Trả lời ngắn gọn 1-2 câu (dùng bảng Q&A trong plan tổng + `docs/demo-cheatsheet-qa.md`).
2. Nói "Em xin tiếp tục demo nếu thầy không còn câu hỏi gì thêm" → quay lại đúng bước đang dở.
3. Đừng để câu hỏi của thầy kéo dài quá 30 giây — sẽ vỡ timing.

### Nếu thầy không có câu hỏi và còn dư time

- Khoe thêm: **Wishlist** (`/yeu-thich`), **So sánh sản phẩm** (`/so-sanh`), **Tìm kiếm** (`/tim-kiem`), **Audit log** chi tiết.
- Mỗi mục 15-20 giây — đủ lấp 2-3 phút dư.

---

## Quick Reference — Tài khoản & Dữ liệu

| Mục | Giá trị |
|-----|---------|
| Admin login | `admin@linea.com` / `admin123` |
| Staff login | `staff@linea.com` / `staff123` |
| Customer login | `customer@gmail.com` / `customer123` |
| Voucher demo | `WELCOME10` (giảm 10%) |
| VNPay test card | `9704198526191432198` / `NGUYEN VAN A` / `07/15` / OTP `123456` |
| Pre-seed cần có | 1 đơn DELIVERED cho customer (cho QT4), 1 SP stockQuantity ≤ 5 (cho QT2) |

---

**Tóm tắt 1 dòng để in góc trên A4:**

> **15 phút · 4 QT · 3 role · 2 cổng thanh toán · Demo đúng tab theo thứ tự 1→2→1→2→2→3·  Dry-run ≥ 2 lần.**
