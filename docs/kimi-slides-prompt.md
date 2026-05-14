# Prompt cho kimi.com/slides — Slide bảo vệ DACN A08 "Linea Jewelry"

> **File này phục vụ:** sinh slide PowerPoint thuyết trình bảo vệ Đồ án Chuyên ngành A08 bằng cách paste khối prompt ở mục 4 vào `kimi.com/slides`. Plan gốc nằm ở `~/.claude/plans/image-1-image-2-context-vast-chipmunk.md`; file này là bản đóng gói để dán thẳng vào Kimi.
>
> **Nguồn dữ liệu:** `requirement/A08_VuVanVinh.pdf` (rubric), `docs/demo-cheatsheet-qa.md` (Q&A defense), `docs/module-status-plan.md` (4.75/4.75đ CLO3), `docs/business-logic-toan-bo-he-thong.md` (8 module), `UML-images/`, `activity-Diagram/`.

---

## 1. Bối cảnh — vì sao có file này

Theo lịch tuần 10 đề cương DACN (02/02/2026 – 10/05/2026), nhiệm vụ tuần cuối là **"Hoàn chỉnh báo cáo / Thiết kế bài báo cáo trên PowerPoint / Nộp báo cáo"**. Sinh viên Nguyễn Đạt Thống — MSSV 2001190273, lớp 10DHTH8_LV, GVHD Th.S Vũ Văn Vinh — cần thiết kế **25 slide** cho buổi bảo vệ ~18 phút.

**Điểm chốt khi thiết kế prompt:**
- Output **25 slide** theo khung 6 chương DACN truyền thống (Mở đầu → Khảo sát → Phân tích → Thiết kế → Cài đặt/Demo → Kết luận).
- **Tiếng Việt có dấu đầy đủ**, không emoji, không xen kẽ tiếng Anh trừ thuật ngữ kỹ thuật bắt buộc.
- Tập trung **system design + business logic + workflow**, **TRÁNH** code-level details vì SV không thạo TS/JS/React, không phòng ngự được câu hỏi sâu về code.
- Bảng màu **"Champagne Jewelry"** + typography cao cấp phù hợp brand trang sức.
- **Speaker note** đính kèm mỗi slide (rút từ `docs/demo-cheatsheet-qa.md`) để SV học thuộc khi defense.
- Mirror cấu trúc 7-section của `docs/class-diagram-drawio-prompt.md` đã có sẵn → giữ nhất quán giữa các deliverable.

**Cảnh báo thực tế:** Kimi.com/slides có thể **bỏ qua một phần** thông số thiết kế chi tiết (HEX cụ thể, font name, line-icon stroke). Output sẽ cần **cleanup thủ công** trên PowerPoint sau khi tải về (sửa Theme Colors về Champagne palette, sửa font Slide Master, chèn ảnh UML từ `UML-images/`). Prompt này tối ưu cho **văn bản + cấu trúc + speaker note** — đó là 80% giá trị; thiết kế hình ảnh là 20% còn lại do SV cleanup tay.

---

## 2. Vì sao prompt này khác prompt slide thông thường

| Prompt SaaS thường (pitch deck) | Prompt này (DACN bảo vệ) |
|---|---|
| Tiếng Anh | Tiếng Việt có dấu đầy đủ |
| Cấu trúc Problem / Solution / Market / Team | Cấu trúc DACN VN: 6 chương theo rubric A08 |
| Code snippet, terminal output | Quyết định thiết kế + workflow + state machine |
| Mock data, fake numbers | Số liệu thật từ rubric (24 model, 8 trạng thái, 7 quy tắc voucher, 4.75/4.75đ CLO3) |
| Theme generic SaaS | "Champagne Jewelry" — Champagne Gold + Cormorant Garamond + Inter |
| Có thể nhắc HMAC/JWT internals | Có **anti-list 12 mục** chặn các tiêu đề mời gọi câu hỏi nguy hiểm |
| Tự do bullet | Tối đa 5 bullet/slide, layout 1 H1 + bullet + 1 visual |

---

## 3. Hướng dẫn dán vào kimi.com/slides

1. Mở `https://www.kimi.com/slides`.
2. Đăng nhập (hoặc dùng guest nếu được hỗ trợ).
3. Chọn **theme tối giản nhất** (`Freestyle` hoặc `Aqua Breeze`) — màu sắc sẽ override bằng prompt; chọn theme đẹp sẵn để Kimi không "đè" lại design.
4. Chế độ: **`Adaptive`** (không phải Visual) để Kimi ưu tiên cấu trúc + speaker note thay vì decoration.
5. **Copy toàn bộ** khối ` ```prompt … ``` ` ở mục 4 dưới đây → paste vào ô input → nhấn gửi.
6. Đợi Kimi sinh xong (khoảng 1–3 phút cho 25 slide).
7. Nhấn **Export → PowerPoint (.pptx)** để tải về.
8. Mở file `.pptx` trong Microsoft PowerPoint hoặc Keynote → chạy checklist mục 5 → cleanup theo mục 6.

**Lưu ý:** nếu Kimi báo prompt quá dài, áp dụng **Plan B** ở mục 6 (chia 4 lượt sinh).

---

## 4. Prompt (copy nguyên khối — paste-ready)

```prompt
ROLE: Bạn là chuyên gia thiết kế slide bảo vệ đồ án CNTT của sinh viên Việt Nam tại trường Đại học Công Thương TP.HCM (HUIT). Bạn am hiểu phong cách trình bày học thuật Việt Nam và biết cách giúp sinh viên phòng ngự câu hỏi từ hội đồng.

NGÔN NGỮ: Toàn bộ slide bằng tiếng Việt có dấu đầy đủ. KHÔNG xen kẽ tiếng Anh trừ các thuật ngữ kỹ thuật bắt buộc giữ nguyên (React, TypeScript, PostgreSQL, JWT, COD, VNPay, GRN, JSON, REST, API, KPI, SKU, CSDL, SEO, ERP, Token). KHÔNG dùng emoji. KHÔNG dùng "tiêng viêt khong dâu".

THIẾT KẾ TRỰC QUAN — bảng màu "Champagne Jewelry":
- Primary (tiêu đề H1, accent line, KPI number): Champagne Gold #C8A96A
- Secondary (highlight, callout, badge): Rose Blush #E8C5C0
- Background slide thường: Ivory #F8F4EC (KHÔNG dùng trắng tinh #FFFFFF)
- Background slide bìa và slide cuối: Charcoal Brown #1F1B16
- Body text trên nền sáng: Espresso #3B2F26
- Body text trên nền tối: Pearl #EDE6DA
- Trạng thái OK / DELIVERED: Sage #8FA68A
- Trạng thái chờ / PENDING: Amber #D4A24C
- Trạng thái lỗi / CANCELLED / refund: Burgundy #8C3A3A

TYPOGRAPHY:
- Heading: "Cormorant Garamond" 600 (serif cao cấp, hợp brand trang sức). Fallback: "Playfair Display".
- Body: "Inter" 400/500 (sans-serif, dễ đọc). Fallback: "Manrope".
- KPI number: Cormorant Garamond 700, cỡ 72–96pt, màu Champagne Gold.

ICON: chỉ dùng line-icon stroke 1.5px (Lucide hoặc Phosphor Light). KHÔNG icon filled, KHÔNG cartoony, KHÔNG emoji.

LAYOUT từng slide:
- 1 H1 + tối đa 5 bullet ngắn + 1 vùng visual.
- Padding lề 64px. Không slide nào "đầy chặt".
- Footer mảnh 8pt ở mỗi slide (trừ slide bìa và slide kết thúc): "Linea Jewelry • DACN A08 • Nguyễn Đạt Thống — 2001190273 • [page]/25"

KHÔNG ĐƯỢC LÀM (cực kỳ quan trọng):
- KHÔNG hiển thị code snippet, JSON sample, command terminal, SQL query.
- KHÔNG bullet quá 5 mục/slide.
- KHÔNG tạo slide có tiêu đề chứa các từ: "JWT Rotation", "HMAC", "SHA512", "Cache Strategy", "Index Optimization", "TypeScript Generics", "Cloudinary Pipeline", "i18next Lazy Loading", "Eslint", "Vite Config", "LoC", "Code Statistics", "Why TypeScript".
- KHÔNG mock số liệu — chỉ dùng số đã cho trong từng slide.
- KHÔNG tự ý thêm/bớt slide. PHẢI sinh đúng 25 slide, không hơn không kém.
- KHÔNG chèn ảnh AI generic về "tech" hay "code". Ảnh trang sức phải là close-up nhẫn/dây chuyền/khuyên tai trên nền tối.

CẤU TRÚC: Sinh đúng 25 slide theo thứ tự dưới đây, đánh số 1 đến 25 liên tục. Mỗi slide CÓ speaker note (hiện trong chế độ "Notes Page" của PowerPoint) đúng câu đã cho.

—————————————————————————————————————————————
SLIDE 1 — Bìa
—————————————————————————————————————————————
Nền: Charcoal Brown #1F1B16.
Tiêu đề lớn (Cormorant Garamond 600, màu Champagne Gold): "XÂY DỰNG WEBSITE BÁN HÀNG PHỤ KIỆN ONLINE"
Phụ đề (Cormorant Garamond 600, cỡ vừa): "LINEA JEWELRY"
Tag (Inter 500): "Đồ án Chuyên ngành — Đề tài A08"
Khối thông tin (Inter 400, màu Pearl, 6 dòng nhỏ căn trái):
- Trường ĐH Công Thương TP.HCM (HUIT)
- Khoa Công nghệ Thông tin
- GVHD: Th.S Vũ Văn Vinh
- SVTH: Nguyễn Đạt Thống — MSSV 2001190273
- Lớp: 10DHTH8_LV
- Năm học: 2025–2026
Visual: ảnh close-up trang sức cao cấp (nhẫn vàng/bạc trên nền nhung đen) chiếm 40% bên phải; text bên trái 60%.
Speaker note: "Kính chào quý thầy cô. Em là Nguyễn Đạt Thống, mã số sinh viên 2001190273. Hôm nay em xin trình bày đồ án chuyên ngành đề tài A08 — Xây dựng Website Bán Hàng Phụ Kiện Online, sản phẩm là Linea Jewelry, dưới sự hướng dẫn của Thầy Vũ Văn Vinh."

—————————————————————————————————————————————
SLIDE 2 — Mục lục báo cáo
—————————————————————————————————————————————
Tiêu đề: "Mục lục"
Nội dung: 6 thẻ ngang (mỗi thẻ Ivory với viền 1px Champagne Gold), mỗi thẻ gồm 1 line-icon + tên chương + dải số trang:
1. Mở đầu (slide 3)
2. Khảo sát nghiệp vụ (slide 4–5)
3. Phân tích hệ thống (slide 6–9)
4. Thiết kế hệ thống (slide 10–14)
5. Cài đặt & Demo (slide 15–23)
6. Kết luận (slide 24–25)
Speaker note: "Báo cáo của em gồm 6 chương. Em xin trình bày trong khoảng 18 phút."

—————————————————————————————————————————————
SLIDE 3 — Lý do chọn đề tài & Mục tiêu
—————————————————————————————————————————————
Tiêu đề: "Lý do chọn đề tài & Mục tiêu"
Bố cục 3 cột (Thị trường / Vấn đề / Giải pháp), mỗi cột 1 thẻ Ivory:
Cột 1 "Thị trường" — Phụ kiện trang sức Việt Nam tăng trưởng mạnh, mua sắm online thành xu hướng chủ đạo của khách hàng trẻ.
Cột 2 "Vấn đề" — Doanh nghiệp nhỏ chưa có nền tảng riêng, phụ thuộc Shopee và TikTok Shop, bị mất biên lợi nhuận và dữ liệu khách hàng.
Cột 3 "Giải pháp" — Xây website đầy đủ chức năng từ trải nghiệm khách hàng đến quản trị sau bán: thanh toán online, quản lý tồn kho, báo cáo doanh thu. Phạm vi: 1 sinh viên — 10 tuần (02/02 – 10/05/2026).
Speaker note: "Em chọn ngành phụ kiện trang sức vì đây là thị trường ngách có biên lợi nhuận tốt nhưng các shop nhỏ tại Việt Nam vẫn phụ thuộc vào sàn TMĐT. Mục tiêu của em là xây một hệ thống đầy đủ tự chủ — không chỉ trang bán hàng mà bao gồm cả quản trị sau bán."

—————————————————————————————————————————————
SLIDE 4 — Khảo sát doanh nghiệp tham chiếu (PNJ)
—————————————————————————————————————————————
Tiêu đề: "Khảo sát doanh nghiệp tham chiếu — PNJ"
Bố cục 2 cột:
Cột trái (40%) — sơ đồ tổ chức tinh giản 5 phòng ban của PNJ: Bán lẻ / Kho / Marketing / Tài chính / Vận hành CNTT.
Cột phải (60%) — 4 bullet ngắn:
- Cơ cấu tổ chức bán lẻ — chuỗi cửa hàng + kênh online tích hợp.
- Quy trình đặt hàng online — đặt → xác nhận → đóng gói → giao → đánh giá.
- Mô hình quản lý tồn nhiều chi nhánh — phiếu nhập, phiếu chuyển kho, kiểm kê định kỳ.
- Biểu mẫu hoá đơn, phiếu giao hàng, nhãn vận chuyển.
Footer note (Inter 400 cỡ nhỏ, in nghiêng): "Linea Jewelry kế thừa quy trình đặt hàng online + mô hình quản lý tồn kho, đơn giản hoá cho quy mô shop nhỏ."
Speaker note: "Em khảo sát PNJ làm tham chiếu vì là doanh nghiệp đầu ngành trang sức tại Việt Nam. Linea kế thừa quy trình đặt hàng online và mô hình quản lý tồn kho, được đơn giản hoá để phù hợp với quy mô shop nhỏ."

—————————————————————————————————————————————
SLIDE 5 — Quy trình nghiệp vụ chính (3 luồng)
—————————————————————————————————————————————
Tiêu đề: "3 luồng nghiệp vụ chính"
Bố cục: 3 mini activity diagram nằm ngang, mỗi luồng là 1 hàng có 5–6 box nối bằng mũi tên màu Champagne Gold. Tạo PLACEHOLDER cho 3 ảnh (sinh viên sẽ chèn ảnh PNG từ activity-Diagram/Activity-Diagrams.drawio.xml sau).
Caption từng luồng (Inter 500):
Luồng 1 "Đặt hàng": Khách đặt → Admin xác nhận → Đóng gói → Giao hàng → Giao thành công.
Luồng 2 "Nhập kho": Tạo phiếu GRN → Chọn nhà cung cấp → Thêm sản phẩm + đơn giá → Admin xác nhận → Tồn kho được cộng.
Luồng 3 "Đổi trả": Khách yêu cầu đổi trả → Upload ảnh bằng chứng → Admin duyệt → Hoàn tiền → Hoàn kho.
Speaker note: "Hệ thống có 3 luồng nghiệp vụ chính. Chi tiết từng bước em sẽ trình bày ở phần thiết kế và cài đặt."

—————————————————————————————————————————————
SLIDE 6 — Sơ đồ Use-Case nghiệp vụ
—————————————————————————————————————————————
Tiêu đề: "Use-Case nghiệp vụ — 3 Actor × ~30 Use-Case"
Bố cục: vùng visual lớn 80% chiều cao slide là PLACEHOLDER có caption "Hình 3.1 — Sơ đồ Use-Case nghiệp vụ" để sinh viên chèn ảnh UML-images/Business-Use-case-Diagram.jpg sau.
1 dòng giải thích phía dưới (Inter 400 in nghiêng, cỡ vừa): "3 actor (Khách hàng / Nhân viên / Quản trị viên) — chia theo nhóm nghiệp vụ: tài khoản, sản phẩm, đơn hàng, kho, voucher, đổi trả, báo cáo."
Speaker note: "Hệ thống có 3 actor: Khách hàng, Nhân viên, Quản trị viên. Em chia use-case theo nghiệp vụ chứ không theo kỹ thuật, gồm các nhóm: tài khoản, sản phẩm, đơn hàng, kho, voucher, đổi trả, báo cáo."

—————————————————————————————————————————————
SLIDE 7 — Use-Case hệ thống — Khách hàng
—————————————————————————————————————————————
Tiêu đề: "Use-Case hệ thống — Khách hàng (Customer)"
Bố cục 2 cột:
Cột trái (55%) — PLACEHOLDER caption "Hình 3.2 — System Use-Case Diagram (Customer)" để sinh viên chèn ảnh UML-images/System-Use-Case-Diagram-Customer.jpg sau.
Cột phải (45%) — 3 bullet:
- Quản lý tài khoản: đăng ký, đăng nhập, đổi mật khẩu, xác thực email, quản lý địa chỉ.
- Mua hàng: xem sản phẩm, lọc và tìm kiếm, thêm vào giỏ, đặt hàng, thanh toán COD hoặc VNPay.
- Sau bán: xem lịch sử đơn, đánh giá sản phẩm, yêu cầu đổi trả, theo dõi giao hàng.
Speaker note: "Khách hàng có thể mua hàng dưới 2 dạng: tài khoản đăng nhập hoặc guest checkout — chỉ cần email. Em làm guest checkout để giảm friction theo chuẩn các sàn TMĐT lớn."

—————————————————————————————————————————————
SLIDE 8 — Use-Case hệ thống — Quản trị (Admin & Staff)
—————————————————————————————————————————————
Tiêu đề: "Use-Case hệ thống — Quản trị (Admin & Staff)"
Bố cục: ảnh giữa 50% + 2 cột bullet hai bên 25% mỗi bên.
Vùng giữa — PLACEHOLDER caption "Hình 3.3 — System Use-Case Diagram (Admin & Staff)" để sinh viên chèn ảnh UML-images/System-Use-Case-Diagram-Admin.jpg sau.
Cột trái 1 nhóm: "Vận hành đơn — xác nhận, đóng gói, giao, huỷ, duyệt đổi trả."
Cột phải 2 nhóm:
- "Sản phẩm & kho — CRUD sản phẩm, duyệt sản phẩm, nhập GRN, điều chỉnh tồn."
- "Marketing & báo cáo — voucher, banner, email template, dashboard, doanh thu."
Speaker note: "Admin và Staff có phân quyền chi tiết. Staff được vận hành đơn và nhập kho nhưng không được duyệt sản phẩm và không quản lý nhân viên — em tách quyền theo nguyên tắc least-privilege để giảm rủi ro lạm quyền nội bộ."

—————————————————————————————————————————————
SLIDE 9 — Yêu cầu phi chức năng
—————————————————————————————————————————————
Tiêu đề: "Yêu cầu phi chức năng"
5 thẻ ngang (mỗi thẻ Ivory, viền 1px Champagne Gold), mỗi thẻ 1 line-icon + tiêu đề + 1 dòng mô tả:
1. (icon: shield) Bảo mật — JWT + bcrypt + xác thực email + phân quyền 3 cấp.
2. (icon: zap) Hiệu năng — PostgreSQL có 20+ index, React Query cache phía client.
3. (icon: smartphone) Khả dụng — responsive mobile-first, 55 trang giao diện.
4. (icon: tool) Bảo trì — TypeScript end-to-end, 24 model có audit log.
5. (icon: heart) Trải nghiệm — i18n tiếng Việt, URL slug tiếng Việt (/san-pham, /quan-tri, /gio-hang).
Speaker note: "Em ưu tiên 5 yêu cầu phi chức năng. Đặc biệt URL slug tiếng Việt — đây là điểm khác biệt với 90% template e-commerce mặc định, giúp SEO tiếng Việt và thân thiện với người dùng nội địa."

—————————————————————————————————————————————
SLIDE 10 — Kiến trúc tổng thể
—————————————————————————————————————————————
Tiêu đề: "Kiến trúc tổng thể — Client–Server 3-tier"
Sơ đồ kiến trúc: 3 hộp ngang nối bằng mũi tên 2 chiều màu Champagne Gold:
[Hộp 1] FRONTEND — React 18 + TypeScript + Vite + Tailwind + shadcn/ui
   ↕ (mũi tên 2 chiều, label "REST/JSON")
[Hộp 2] BACKEND — Express + TypeScript + Prisma
   ↕ (mũi tên 2 chiều, label "Prisma ORM")
[Hộp 3] PostgreSQL Database
Phía dưới — 3 thẻ nhỏ (sidecar services): Cloudinary (lưu ảnh), VNPay (cổng thanh toán), Nodemailer (gửi email).
Speaker note: "Em chọn kiến trúc client-server cổ điển, không micro-service vì quy mô đồ án không cần. TypeScript ở cả hai đầu giúp share type — tránh bug do mismatch contract API."

—————————————————————————————————————————————
SLIDE 11 — Cơ sở dữ liệu — 24 model, 8 nhóm
—————————————————————————————————————————————
Tiêu đề: "Cơ sở dữ liệu — 24 model, 8 nhóm"
Vùng visual lớn (75% slide) — PLACEHOLDER caption "Hình 4.1 — Sơ đồ lớp thiết kế" để sinh viên chèn ảnh class diagram (export PNG từ UML-images/Class-Diagram-Design.drawio.xml) sau.
3 bullet ngắn phía dưới (Inter 500):
- 24 model chia 8 nhóm: Người dùng, Sản phẩm, Giỏ hàng, Đơn hàng & Thanh toán, Voucher, Đổi trả, Kho, Hệ thống.
- 20+ index để tối ưu truy vấn theo trạng thái, danh mục, giá.
- Ràng buộc tham chiếu cấp database — không phụ thuộc tầng ứng dụng.
Speaker note: "Cơ sở dữ liệu gồm 24 model, em phân theo nhóm nghiệp vụ. Quan hệ User và Order là aggregation chứ không phải composition vì khi xoá tài khoản em vẫn phải giữ lịch sử đơn cho báo cáo doanh thu — đây là pattern chuẩn của ERP."

—————————————————————————————————————————————
SLIDE 12 — Quyết định thiết kế quan trọng
—————————————————————————————————————————————
Tiêu đề: "3 quyết định thiết kế quan trọng"
3 thẻ dọc nằm ngang, mỗi thẻ Ivory viền 1px Champagne Gold, gồm: 1 line-icon trên cùng + tiêu đề Cormorant 600 + 2 dòng giải thích Inter 400.

Thẻ 1 — icon "split", tiêu đề "Tách Order và Payment"
- Order = trạng thái vật lý hàng hoá.
- Payment = trạng thái dòng tiền (giống Shopify: fulfillment_status vs financial_status).

Thẻ 2 — icon "camera", tiêu đề "Snapshot OrderItem"
- productName / unitPrice / variantAttributes copy vào OrderItem khi đặt.
- Sản phẩm đổi tên / đổi giá / xoá mềm về sau, đơn cũ vẫn hiển thị đúng.

Thẻ 3 — icon "lock", tiêu đề "Atomic Transaction"
- Tạo đơn + trừ kho + áp voucher + tạo payment chạy trong 1 transaction.
- Fail thì rollback toàn bộ — không bao giờ đơn dở dang.

Speaker note: "Em tách Order và Payment vì là 2 khái niệm khác nhau — một đơn đã giao xong vẫn có thể được hoàn tiền sau khi đổi trả, chỉ tách mới biểu diễn được. OrderItem snapshot vì giá có thể đổi sau, doanh thu báo cáo cần giá lúc bán. Transaction để tránh đơn đã tạo nhưng quên trừ kho."

—————————————————————————————————————————————
SLIDE 13 — State machine — Đơn hàng 8 trạng thái
—————————————————————————————————————————————
Tiêu đề: "State machine — Đơn hàng 8 trạng thái"
State diagram nằm ngang, các ô (boxes) màu khác nhau theo trạng thái nối bằng mũi tên màu Champagne Gold:
Luồng chính: PENDING (Amber) → CONFIRMED (highlight Champagne Gold đậm) → PACKAGING (Ivory) → SHIPPING (Ivory) → DELIVERED (Sage)
Nhánh phụ:
- PENDING → CANCELLED (Burgundy) — khách hoặc admin
- CONFIRMED → CANCELLED (Burgundy) — chỉ admin
- DELIVERED → RETURN_REQUESTED (Amber) → RETURNED (Burgundy nhạt)
2 chú thích (callout) phía dưới:
- "VNPay tự chuyển PENDING → CONFIRMED qua callback chữ ký số."
- "SHIPPING không huỷ được — hàng đã ở shipper."
Speaker note: "Đơn happy path đi qua 5 trạng thái: PENDING, CONFIRMED, PACKAGING, SHIPPING, DELIVERED. Khách chỉ huỷ được PENDING; admin huỷ được PENDING hoặc CONFIRMED. SHIPPING không cho huỷ vì hàng đã ở shipper, huỷ trong hệ thống mất đồng bộ với vận chuyển bên ngoài."

—————————————————————————————————————————————
SLIDE 14 — Cơ chế xác thực JWT (JSON Web Token)
—————————————————————————————————————————————
Tiêu đề: "Cơ chế xác thực JWT — Module Tài khoản"
Phụ đề (Inter 400 in nghiêng, cỡ nhỏ): "JSON Web Token — chuỗi ký tự được ký số dùng để xác thực người dùng giữa các request"

PHẦN 1 — Cấu trúc 1 token JWT (chiếm 30% phía trên slide):
3 hộp ngang nối nhau bằng dấu chấm (.), mỗi hộp viền 1px Champagne Gold, nền Ivory:
[HEADER] — Loại token (JWT) + thuật toán ký
[PAYLOAD] — userId, role (CUSTOMER / STAFF / ADMIN), thời điểm tạo (iat), thời điểm hết hạn (exp)
[SIGNATURE] — Chữ ký số tạo bằng secret key của backend, dùng để verify token không bị giả mạo
Caption phía dưới (Inter 400 in nghiêng, cỡ nhỏ): "Token có dạng chuỗi: header.payload.signature — encode base64, hiển thị được nhưng không sửa được vì sửa thì chữ ký sai."

PHẦN 2 — Sequence diagram 4 luồng (chiếm 60% phía dưới slide):
3 đường dọc đại diện 3 actor: Khách hàng (Frontend) | Backend Server | Bảng RefreshToken (DB)
Mỗi luồng đánh số rõ:

LUỒNG 1 — Đăng nhập (màu Sage):
1.1 Khách → Backend: gửi POST /auth/login với email + password
1.2 Backend: kiểm tra mật khẩu (bcrypt) trong bảng User
1.3 Backend: tạo Access Token (sống 15 phút) + Refresh Token (sống 7 ngày)
1.4 Backend → DB: lưu Refresh Token vào bảng RefreshToken
1.5 Backend → Khách: trả về cả 2 token

LUỒNG 2 — Gọi API có xác thực (màu Champagne Gold):
2.1 Khách → Backend: gọi API kèm header `Authorization: Bearer <accessToken>`
2.2 Backend: kiểm tra chữ ký số trên token
2.3 Backend: đọc payload (userId, role) → kiểm tra quyền truy cập
2.4 Backend → Khách: trả response

LUỒNG 3 — Làm mới Access Token (màu Amber):
3.1 Khi Access Token hết hạn (sau 15 phút):
3.2 Khách → Backend: POST /auth/refresh kèm Refresh Token
3.3 Backend → DB: kiểm tra Refresh Token còn hợp lệ trong bảng RefreshToken
3.4 Backend: tạo Access Token MỚI (giữ Refresh Token cũ)
3.5 Backend → Khách: trả Access Token mới

LUỒNG 4 — Đăng xuất / Vô hiệu hoá (màu Burgundy):
4.1 Khách → Backend: POST /auth/logout
4.2 Backend → DB: xoá Refresh Token khỏi bảng RefreshToken
4.3 Lần sau Khách dùng Refresh Token cũ → Backend tra DB không thấy → từ chối → buộc đăng nhập lại

PHẦN 3 — 4 ý chính phải nắm (chiếm 10% cuối slide):
- Access Token (15 phút) — chứng minh danh tính, gửi kèm mọi request, không cần truy DB.
- Refresh Token (7 ngày) — lưu DB, dùng để xin Access Token mới khi cũ hết hạn.
- Vì sao 2 token? — Access Token ngắn hạn → giảm rủi ro nếu lộ; Refresh Token lưu DB → có thể vô hiệu hoá khi cần.
- Khi nhân viên nghỉ việc, admin xoá toàn bộ Refresh Token của user → buộc đăng xuất ngay lập tức.

Speaker note: "Em chọn JWT để xác thực vì nó stateless — server không cần lưu phiên đăng nhập của từng user, chỉ cần kiểm tra chữ ký số trên token là biết hợp lệ hay không. Em chia thành 2 token để cân bằng giữa tiện dụng và bảo mật. Access Token sống 15 phút và gửi kèm mọi request — kể cả nó có bị lộ thì rủi ro cũng giới hạn trong 15 phút. Refresh Token sống 7 ngày, được lưu trong cơ sở dữ liệu, dùng để khách xin Access Token mới mà không phải đăng nhập lại. Việc lưu Refresh Token trong database giúp em giải quyết nhược điểm cố hữu của JWT là không revoke được — khi nhân viên nghỉ việc hoặc nghi tài khoản bị tấn công, admin chỉ cần xoá Refresh Token của user đó là họ bị đăng xuất ngay lập tức ở mọi thiết bị."

—————————————————————————————————————————————
SLIDE 15 — Module Tài khoản & Phân quyền
—————————————————————————————————————————————
Tiêu đề: "Module 1 — Tài khoản & Phân quyền"
Tag điểm rubric (badge nhỏ, nền Rose Blush #E8C5C0): "Rubric: 1.0 / 4.75 điểm"
Bố cục 2 cột:
Cột trái (50%) — bảng matrix "Vai trò × Quyền" 3 cột (CUSTOMER / STAFF / ADMIN) × 6 hàng (Mua hàng / Đánh giá / Vận hành đơn / Nhập kho / Quản lý sản phẩm / Quản lý nhân viên), tick ✓ ô có quyền (màu Champagne Gold), ô không có để trống.
Cột phải (50%) — 4 bullet:
- 3 vai trò: CUSTOMER, STAFF, ADMIN.
- Đăng ký + xác thực email + đặt lại mật khẩu qua email.
- Quản lý hồ sơ + quản lý nhiều địa chỉ giao hàng.
- Admin quản lý nhân viên (CRUD + soft-delete + force logout) + quản lý khách hàng (xem chi tiêu, khoá tài khoản).
Speaker note: "Module tài khoản gồm 3 vai trò với quyền hạn rõ ràng. Khách hàng phải xác thực email trước khi đặt hàng để chống tài khoản ảo. Admin có thể vô hiệu hoá nhân viên — như em đã trình bày ở slide trước, hệ thống xoá toàn bộ Refresh Token của user đó để buộc đăng xuất ngay lập tức ở mọi thiết bị, không phải đợi token hết hạn."

—————————————————————————————————————————————
SLIDE 16 — Module Sản phẩm & Biến thể
—————————————————————————————————————————————
Tiêu đề: "Module 2 — Sản phẩm & Biến thể"
Tag điểm: "Rubric: 0.5 / 4.75 điểm"
Bố cục 2 cột:
Cột trái (50%) — PLACEHOLDER mockup "Trang chi tiết sản phẩm" caption "Hình 5.1" (sinh viên sẽ chụp screenshot từ trang sản phẩm thật của Linea Jewelry và chèn vào sau).
Cột phải (50%) — 5 bullet:
- Cây danh mục đa cấp (parent–child).
- Biến thể theo Size × Material — mỗi biến thể có giá và tồn riêng.
- Tổng tồn sản phẩm tự cộng từ tổng tồn các biến thể (rollup tự động).
- Ảnh gắn theo biến thể hoặc theo material (swatch chọn màu).
- Tìm kiếm autocomplete, lọc theo giá / chất liệu, so sánh sản phẩm, danh sách yêu thích, image zoom.
Speaker note: "Một chiếc nhẫn có thể có 5 size nhân với 3 chất liệu là 15 SKU. Mỗi SKU có tồn riêng, giá riêng. Tổng tồn của sản phẩm tự cộng lên từ tổng tồn các biến thể — admin không phải nhập 2 lần và không bao giờ bị lệch số liệu."

—————————————————————————————————————————————
SLIDE 17 — Module Giỏ hàng & Đặt hàng
—————————————————————————————————————————————
Tiêu đề: "Module 3 — Giỏ hàng & Đặt hàng"
Tag điểm: "Rubric: 0.5 / 4.75 điểm"
Bố cục 2 cột:
Cột trái (50%) — PLACEHOLDER mockup "Trang Checkout 3 bước" caption "Hình 5.2" (sinh viên chụp screenshot từ trang Checkout của website thật).
Cột phải (50%) — 4 bullet:
- Giỏ hàng persist localStorage — đóng tab, mở lại vẫn còn nguyên.
- Hỗ trợ guest checkout — chỉ cần email, không bắt đăng ký tài khoản.
- 3 bước đặt hàng: chọn địa chỉ giao → chọn phương thức thanh toán → xác nhận đơn.
- Áp voucher tại bước cuối, tính phí ship theo cấu hình admin.
Speaker note: "Em làm guest checkout vì 70% khách lần đầu mua không muốn đăng ký. Email vẫn được lưu vào Order để gửi xác nhận. Nếu sau này khách đăng ký, em chưa link đơn cũ về tài khoản — đây là gap em đã nhận diện và sẽ phát triển sau."

—————————————————————————————————————————————
SLIDE 18 — Module Thanh toán — COD & VNPay
—————————————————————————————————————————————
Tiêu đề: "Module 4 — Thanh toán: COD & VNPay"
Sequence diagram đơn giản — 4 đường dọc đại diện 4 actor (Khách / Frontend / Backend / VNPay), 6 mũi tên ngang giữa các đường:
Bước 1 (Khách → Frontend): Bấm "Thanh toán VNPay".
Bước 2 (Frontend → Backend): Gọi API tạo URL thanh toán.
Bước 3 (Backend → Frontend): Trả URL VNPay.
Bước 4 (Frontend → VNPay): Redirect khách sang cổng VNPay.
Bước 5 (Khách → VNPay): Trả tiền.
Bước 6 (VNPay → Backend): Callback kèm chữ ký số → Backend kiểm tra → cập nhật đơn → redirect khách về trang xác nhận.
2 bullet phía dưới (Inter 500):
- COD: đơn vào PENDING, admin xác nhận, khi giao thành công Payment auto-PAID.
- VNPay: callback có chữ ký số, hợp lệ thì đơn tự PENDING → CONFIRMED + Payment PAID.
Speaker note: "Với VNPay em chỉ làm tích hợp thanh toán — phần hoàn tiền VNPay hiện làm tay qua Merchant Portal, em sẽ trình bày ở slide hạn chế. Việc kiểm tra chữ ký số là cần thiết để chống giả mạo callback từ trình duyệt khách hàng."

—————————————————————————————————————————————
SLIDE 19 — Module Kho hàng & Phiếu nhập GRN
—————————————————————————————————————————————
Tiêu đề: "Module 5 — Kho hàng & Phiếu nhập GRN"
Tag điểm: "Rubric: 0.75 / 4.75 điểm"
Bố cục 2 cột:
Cột trái (40%) — workflow GRN dạng 3 ô dọc nối bằng mũi tên Champagne Gold:
[DRAFT] (Amber, icon "file") → [CONFIRMED] (Sage, icon "check-circle")
        ↘ [REJECTED] (Burgundy, icon "x-circle")
Cột phải (60%) — bảng 5 dòng "Loại giao dịch kho":
| Loại | Mô tả |
| IMPORT | Nhập từ nhà cung cấp qua GRN |
| EXPORT | Xuất kho thủ công |
| ORDER_DEDUCT | Trừ tự động khi đặt hàng |
| RETURN_ADD | Cộng lại khi đổi trả |
| ADJUSTMENT | Điều chỉnh thủ công kèm lý do |
Footer: "Cảnh báo tồn thấp tự gửi notification cho admin khi tồn dưới minStockLevel."
Speaker note: "Mỗi lần kho thay đổi đều có dòng InventoryTransaction ghi lại lý do, nhân viên nào thao tác, link tới đơn hàng nào — tạo audit trail truy vết được khi có khiếu nại. Khi tồn của biến thể nào dưới mức tối thiểu, hệ thống tự bắn notification cho admin để đặt hàng kịp."

—————————————————————————————————————————————
SLIDE 20 — Module Khuyến mãi (Voucher)
—————————————————————————————————————————————
Tiêu đề: "Module 6 — Khuyến mãi (Voucher)"
Tag điểm: "Rubric: 0.25 / 4.75 điểm"
Infographic dạng "phễu" (funnel) thẳng đứng — voucher đi từ trên xuống qua 7 lần lọc, mỗi lần là 1 hàng càng xuống càng hẹp:
Hàng 1 (rộng nhất): "Voucher đầu vào"
Hàng 2: "Lọc 1 — Tổng lượt sử dụng (usageLimit)"
Hàng 3: "Lọc 2 — Lượt sử dụng mỗi khách (usageLimitPerUser)"
Hàng 4: "Lọc 3 — Áp dụng cho danh mục nào"
Hàng 5: "Lọc 4 — Áp dụng cho sản phẩm nào"
Hàng 6: "Lọc 5 — Thời hạn (validFrom – validTo)"
Hàng 7: "Lọc 6 — Giá trị đơn tối thiểu"
Hàng 8: "Lọc 7 — Trần giảm tối đa (chỉ với voucher %)"
Hàng 9 (hẹp nhất): "Voucher được áp"
Footer: "3 loại voucher: phần trăm / số tiền cố định / miễn phí ship. 1 đơn áp tối đa 1 voucher."
Speaker note: "Mỗi voucher đi qua 7 quy tắc kiểm tra trước khi áp được. Quan trọng nhất là usageLimitPerUser — chống một khách spam mã. Em chỉ cho áp 1 voucher mỗi đơn để tránh xung đột logic giảm giá lồng nhau, đây là pattern chuẩn của Shopee và Tiki."

—————————————————————————————————————————————
SLIDE 21 — Module Đổi trả & Hoàn tiền
—————————————————————————————————————————————
Tiêu đề: "Module 7 — Đổi trả & Hoàn tiền"
State diagram ReturnRequest 5 ô nằm ngang nối bằng mũi tên:
[PENDING] (Amber) → [APPROVED] (Sage nhạt) → [REFUND_PROCESSING] (Amber đậm) → [COMPLETED] (Sage)
Nhánh phụ: [PENDING] → [REJECTED] (Burgundy)
4 bullet phía dưới (Inter 500):
- Điều kiện xin trả: đơn DELIVERED + trong 7 ngày từ ngày giao + chưa có yêu cầu nào đang xử lý.
- Khách upload tối đa 5 ảnh evidence lên Cloudinary.
- Admin xử lý hoàn tiền → tự hoàn kho + cập nhật đơn → RETURNED.
- 3 phương thức hoàn: về phương thức gốc / store credit / chuyển khoản.
Speaker note: "Em chỉ hoàn kho ở bước hoàn tiền chứ không ở bước duyệt — vì duyệt mới chỉ là đồng ý nhận lại, hàng chưa thực sự về kho. Hoàn ngay lúc duyệt sẽ dẫn tới trường hợp bán một sản phẩm chưa tồn tại trong kho, gây oversell."

—————————————————————————————————————————————
SLIDE 22 — Module Quản trị & Báo cáo
—————————————————————————————————————————————
Tiêu đề: "Module 8 — Quản trị & Báo cáo"
Tag điểm: "Rubric: 0.75 / 4.75 điểm"
Bố cục: vùng visual lớn 60% bên trái + bullet 40% bên phải.
Bên trái — PLACEHOLDER mockup "Dashboard Admin" caption "Hình 5.3" (sinh viên sẽ chụp screenshot từ trang AdminDashboard của website thật).
Bên phải — 5 bullet:
- Dashboard KPI: doanh thu hôm nay/tháng, đơn mới, top sản phẩm bán chạy, tồn thấp.
- Biểu đồ Recharts: line chart doanh thu theo ngày/tháng/năm.
- Báo cáo doanh thu: so sánh kỳ trước, xuất CSV / XLSX / PDF.
- Audit log mọi hành động admin — truy vết thời điểm, IP, hành động.
- In hoá đơn / phiếu giao hàng / nhãn vận chuyển + email template lưu DB, admin sửa được.
Speaker note: "Báo cáo doanh thu chỉ tính các đơn ở trạng thái DELIVERED, dùng deliveredAt làm mốc thời gian — không dùng createdAt để tránh kê doanh thu chưa thực hiện. Đây là quy ước kế toán chuẩn."

—————————————————————————————————————————————
SLIDE 23 — Demo trực tiếp
—————————————————————————————————————————————
Tiêu đề: "Demo trực tiếp"
Phụ đề (Inter 400 in nghiêng): "4 luồng minh hoạ trên website đang chạy"
Bố cục: 4 thẻ ngang (mỗi thẻ Ivory viền 1px Champagne Gold), mỗi thẻ có line-icon ở trên + tiêu đề + 2 dòng mô tả + ô dưới đế PLACEHOLDER cho screenshot dự phòng (sinh viên chuẩn bị sẵn 4 ảnh):
Thẻ 1 (icon "shopping-bag") — "Đặt đơn COD" — Khách đặt 1 đơn COD từ trang chủ → admin xác nhận → giao thành công.
Thẻ 2 (icon "warehouse") — "Nhập kho GRN" — Admin tạo phiếu nhập từ nhà cung cấp → xác nhận → tồn kho được cộng.
Thẻ 3 (icon "rotate-ccw") — "Đổi trả & Hoàn tiền" — Khách yêu cầu đổi trả → admin duyệt → hoàn tiền → đơn về RETURNED.
Thẻ 4 (icon "bar-chart") — "Dashboard & Báo cáo" — Admin xem dashboard + xuất báo cáo CSV.
Speaker note: "Em xin được demo trực tiếp 4 luồng chính trên website đang chạy. Trường hợp có sự cố kỹ thuật như mất mạng hay lỗi server, em đã chuẩn bị screenshot dự phòng minh hoạ kết quả của từng luồng."

—————————————————————————————————————————————
SLIDE 24 — Kiểm thử & Hạn chế đã biết
—————————————————————————————————————————————
Tiêu đề: "Kiểm thử & Hạn chế đã biết"
Hàng đầu (Inter 500, full width, nền Rose Blush #E8C5C0): "Kiểm thử: 402 test case thủ công (PLAN.md), smoke test 39/40 PASS"
Bảng 2 cột "Hạn chế hiện tại" / "Hướng phát triển", 5 hàng:

| Hạn chế hiện tại | Hướng phát triển |
| 1. VNPay refund làm tay qua Merchant Portal | Tích hợp API refund tự động |
| 2. Đơn VNPay PENDING không có cron auto-cancel — kho bị "khoá" | Cron 15 phút huỷ đơn quá 30 phút chưa thanh toán |
| 3. Partial refund hoàn kho toàn bộ items thay vì items được chọn | Thêm bảng ReturnRequestItem |
| 4. Huỷ đơn có voucher chưa decrement usedCount | Bổ sung 2 dòng code rollback voucher khi cancel |
| 5. Email gửi fire-and-forget không retry khi fail | Dùng BullMQ queue có retry và dead-letter |

Cột "Hạn chế" nền Burgundy nhạt #F5DDDA. Cột "Hướng phát triển" nền Sage nhạt #DCE8D9.
Speaker note: "Trong quá trình implement em nhận thấy 5 hạn chế chính. Nếu có thêm thời gian, em ưu tiên tích hợp VNPay Refund API, thêm cron auto-cancel đơn chưa thanh toán, và cải tiến partial refund. Em chủ động trình bày các hạn chế này để hội đồng có cái nhìn đầy đủ về sản phẩm."

—————————————————————————————————————————————
SLIDE 25 — Kết luận & Cảm ơn
—————————————————————————————————————————————
Nền: Charcoal Brown #1F1B16.
Phần trên (60% chiều cao slide):
Tiêu đề "Kết luận" cỡ 36pt màu Champagne Gold #C8A96A, font Cormorant Garamond 600.
4 bullet ngắn cỡ vừa Inter 400, màu Pearl #EDE6DA:
- Đã hoàn thành 12/12 tiêu chí CLO3 theo rubric A08 (4.75 / 4.75 điểm khả thi).
- Học được: TypeScript end-to-end, thiết kế CSDL có ràng buộc, transaction Prisma, tích hợp cổng thanh toán VNPay.
- Hướng phát triển: ứng dụng mobile, AI gợi ý sản phẩm, mô hình multi-store / multi-branch.
- Lời cảm ơn: GVHD Th.S Vũ Văn Vinh, Khoa Công nghệ Thông tin HUIT, Hội đồng bảo vệ.
Phần dưới (40% chiều cao slide):
Dòng "Cảm ơn quý thầy cô đã lắng nghe!" cỡ 56pt màu Champagne Gold #C8A96A, font Cormorant Garamond 600, căn giữa.
Bên cạnh dòng chữ là 1 ảnh trang sức nhỏ (close-up nhẫn vàng trên nền tối) làm visual anchor.
Speaker note: "Em đã hoàn thành 12 trên 12 mục theo rubric CLO3 với tổng điểm khả thi 4.75 trên 4.75. Em xin chân thành cảm ơn Thầy Vũ Văn Vinh đã hướng dẫn em trong suốt 10 tuần, cảm ơn Khoa Công nghệ Thông tin và Hội đồng đã dành thời gian lắng nghe. Em xin tiếp thu mọi góp ý của quý thầy cô. Em xin trình bày hết, em xin cảm ơn."

—————————————————————————————————————————————
KẾT THÚC PROMPT
—————————————————————————————————————————————

KIỂM TRA CUỐI: đảm bảo deck có ĐÚNG 25 slide, đánh số 1 đến 25 liên tục, mỗi slide có speaker note, không slide nào có tiêu đề chứa từ trong danh sách "KHÔNG ĐƯỢC LÀM" ở trên.
```

---

## 5. Verification — sau khi Kimi sinh xong (checklist 9 mục)

Mở file `.pptx` đã tải về trong PowerPoint, chạy lần lượt:

1. **Đếm slide:** đúng **25 slide**. Thiếu/thừa → regenerate hoặc xoá thủ công.
2. **Kiểm tiếng Việt:** mọi slide có dấu đầy đủ, không bị "tieng viet khong dau" hoặc font lỗi không hiển thị dấu.
3. **Kiểm tên SV/MSSV/GVHD:** Slide 1 và footer mọi slide có "Nguyễn Đạt Thống — 2001190273", "Vũ Văn Vinh".
4. **Kiểm placeholder UML & mockup:** mở các slide có placeholder ảnh, **Insert → Picture** chèn ảnh tương ứng:
   - Slide 5: 3 ảnh PNG export từ `activity-Diagram/Activity-Diagrams.drawio.xml`
   - Slide 6: `UML-images/Business-Use-case-Diagram.jpg`
   - Slide 7: `UML-images/System-Use-Case-Diagram-Customer.jpg`
   - Slide 8: `UML-images/System-Use-Case-Diagram-Admin.jpg`
   - Slide 11: 1 ảnh PNG export từ `UML-images/Class-Diagram-Design.drawio.xml`
   - Slide 16, 17, 22: screenshot từ website chạy local
5. **Kiểm anti-list:** không slide nào có tiêu đề chứa "JWT Rotation", "HMAC", "SHA512", "Cache Strategy", "Index Optimization", "Cloudinary Pipeline", "i18next", "Eslint", "Vite", "LoC", "Code Statistics", "Why TypeScript". Lưu ý: slide #14 có chữ "JWT" trong tiêu đề là OK vì không phải "JWT Rotation".
6. **Kiểm speaker note:** Mở chế độ **View → Notes Page** trong PowerPoint, kiểm note đúng câu trong cheatsheet `docs/demo-cheatsheet-qa.md`.
7. **Kiểm font:** heading phải serif (Cormorant Garamond hoặc Playfair Display), body sans-serif (Inter hoặc Manrope). Nếu Kimi dùng font khác → vào **View → Slide Master → Fonts** sửa hệ thống font.
8. **Kiểm màu:** mở 1 slide bất kỳ → click vào tiêu đề → kéo color picker → màu primary phải là `#C8A96A`. Sai → vào **Design → Variants → Colors → Customize Colors** sửa Theme Colors.
9. **Đọc to slide #14 (JWT) và slide #24 (Hạn chế):** đọc trôi chảy speaker note. Slide JWT nếu vấp ở phần "Refresh Token", quay về cheatsheet `docs/demo-cheatsheet-qa.md` để ôn.

---

## 6. Phương án dự phòng

### Plan B — Chia 4 lượt sinh (primary fallback)
Nếu Kimi truncate hoặc ra slide chất lượng kém ở lần 1, chia prompt thành 4 lượt sinh độc lập:
- **Lượt 1:** chỉ slide 1–5 (Mở đầu + Khảo sát) → tải về `part1.pptx`.
- **Lượt 2:** chỉ slide 6–9 (Phân tích) → tải về `part2.pptx`.
- **Lượt 3:** chỉ slide 10–22 (Thiết kế + JWT + 8 module) → tải về `part3.pptx`.
- **Lượt 4:** chỉ slide 23–25 (Demo + Hạn chế + Kết luận) → tải về `part4.pptx`.

Sau đó merge thủ công trong PowerPoint: mở `part1.pptx`, **Home → New Slide → Reuse Slides** chọn `part2.pptx`, `part3.pptx`, `part4.pptx` lần lượt → save thành `slide-final.pptx`.

### Plan C — Đổi sang công cụ khác
- **Gamma.app:** nhận prompt tiếng Việt nhưng theme champagne không có sẵn → tinh chỉnh tay nhiều hơn.
- **Beautiful.ai:** mạnh layout nhưng yếu hỗ trợ tiếng Việt.
- **SlidesAI:** miễn phí, ổn nhưng visual generic.
- Chỉ dùng khi Kimi fail toàn diện.

### Plan D — Template Slidesgo + tự fill (đường thoát chắc chắn nhất)
1. Vào `slidesgo.com`, tìm từ khoá "Jewelry" hoặc "Luxury" hoặc "Editorial Minimal".
2. Tải template `.pptx` (free, có VN).
3. Mở PowerPoint → tạo 25 slide theo template.
4. Copy nội dung từng slide ở mục 4 prompt vào từng trang (text + speaker note).
5. Chèn ảnh UML như mục 5 verification.
6. Mất 4–6 tiếng nhưng kiểm soát 100%, không phụ thuộc Kimi. **Đề xuất nếu sát deadline 10/05/2026.**

### Plan E — Hybrid (đề xuất nếu Kimi cho cấu trúc OK nhưng visual xấu)
- Dùng output Kimi làm bộ khung text + speaker note.
- Mở từng slide trong PowerPoint, thay placeholder ảnh:
  - UML: chèn từ `UML-images/*.jpg` (4 file) và export PNG từ `*.drawio.xml`.
  - Activity diagram: export 3 PNG từ `activity-Diagram/Activity-Diagrams.drawio.xml`.
  - Mockup UI: screenshot từ website chạy local (slide 16, 17, 22).
  - Ảnh trang sức: tải free từ Unsplash, từ khoá "minimal jewelry close up".
- Sửa palette + font ở Slide Master như mục 5 bước 7–8.

---

## 7. Trim — đã bỏ những gì so với hiện thực hệ thống

| Thực tế hệ thống | Slide đã bỏ | Lý do |
|---|---|---|
| 55 trang frontend | Không liệt kê 55 đường dẫn | Quá chi tiết, gây loãng — đặt trong báo cáo Word |
| 24 model + 20 index + ~11k LoC | Không slide thống kê code | Số liệu code không phù hợp slide bảo vệ — đặt trong báo cáo Word |
| Chi tiết HMAC-SHA512 ký VNPay | Không nhắc | Anti-recommendation A2 — chống câu hỏi nguy hiểm |
| Refresh token rotation algorithm chi tiết | Slide #14 chỉ nói "Refresh Token lưu DB → có thể vô hiệu hoá" | Anti-recommendation A1 — tránh "rotation chain" / "reuse detection" |
| 87 file `.md` docs trong `docs/` | Không slide | Liệt kê trong báo cáo Word phần Phụ lục |
| Module Review / Wishlist / Blog / Banner / Suppliers | Không slide riêng | Gộp vào slide #16 (Sản phẩm) hoặc #22 (Quản trị) — tránh loãng |
| Cloudinary pipeline / i18next config / Vite config / Eslint | Không slide | Anti-recommendation A7, A8, A11 — cấu hình kỹ thuật không phù hợp slide |
| Audit log chi tiết / Email template engine | Đề cập 1 dòng ở slide #22 | Anti-recommendation A9 — không sa đà chi tiết kỹ thuật |
| Slide chuyển chương riêng | Bỏ 5 slide chuyển chương | Tổng deck cần đúng 25 slide — chuyển chương sẽ vượt quá; sinh viên có thể tự thêm sau nếu muốn |

---

## 8. Lưu ý quan trọng (tổng hợp từ kinh nghiệm + advisor)

1. **Đừng kỳ vọng Kimi tuân thủ 100% spec thiết kế.** LLM slide generators thường ignore HEX cụ thể / font name / icon stroke. Plan B (4-lượt sinh) thực ra là **primary workflow** chứ không phải fallback. Tâm thế: prompt làm tốt 80% phần text + speaker note; 20% còn lại (palette, font, ảnh UML) là cleanup tay trên PowerPoint.

2. **Slide #4 (PNJ) — đã chốt với SV.** SV xác nhận có khảo sát PNJ. Giữ nguyên slide.

3. **Slide #25 (12/12 CLO3 = 4.75/4.75đ) — đã verify.** `docs/module-status-plan.md` line 18 ghi đúng nguyên văn. Tự chấm điểm rubric trong slide là an toàn vì có nguồn nội bộ làm chứng.

4. **Slide #24 (Kiểm thử & Hạn chế) là vũ khí phòng ngự mạnh nhất.** SV chủ động khai báo 5 hạn chế thì hội đồng không phục kích được. ĐỪNG lược bỏ slide này dù muốn rút gọn deck.

5. **Slide #14 (JWT) — slide kỹ thuật sâu nhất, cần học kỹ speaker note.** Đây là slide có rủi ro phòng ngự vì hội đồng có thể hỏi sâu về thuật toán ký số / rotation / reuse detection. Cách giảm rủi ro: nếu hội đồng hỏi sâu hơn slide trình bày, trả lời "Em sử dụng thư viện chuẩn jsonwebtoken, không tự implement phần crypto. Phần thiết kế chính của em là quyết định lưu Refresh Token vào database để có thể vô hiệu hoá khi cần — đây là nhược điểm cố hữu của JWT thuần em đã giải quyết." Câu này chuyển hướng từ "thuật toán bên trong" sang "quyết định thiết kế" — vùng SV defendable.

6. **Anti-list 12 mục** là phần quan trọng nhất của prompt — bảo vệ SV khỏi những câu hỏi sâu về code mà SV không trả lời được. Khi cleanup, KIỂM TRA KỸ tiêu đề từng slide không chứa từ trong anti-list.

7. **Diễn thử 2 lần trước bảo vệ:**
   - Lần 1 trước gương — bấm timer 18 phút, đọc speaker note từng slide, đảm bảo tốc độ ~45 giây/slide. Slide #14 (JWT) cho phép tốc độ chậm hơn ~75 giây vì có sequence diagram.
   - Lần 2 với GVHD (nếu kịp lịch) — note feedback và sửa slide #24 nếu cần thêm/bớt.
