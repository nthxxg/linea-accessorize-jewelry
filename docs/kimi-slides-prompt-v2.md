# Prompt v2 cho kimi.com/slides — Slide bàn giao sản phẩm Linea Jewelry

> **File này phục vụ:** sinh slide PowerPoint trình bày theo phong cách **bàn giao sản phẩm release cho khách hàng** (product handoff) cho dự án Linea Jewelry — bằng cách paste khối prompt ở mục 5 vào `kimi.com/slides`.
>
> **Khác với v1 (`docs/kimi-slides-prompt.md`):** v1 là deck bảo vệ DACN academic 25 slide, theme Champagne Jewelry (vàng/be, serif Cormorant), nội dung nặng kỹ thuật (JWT structure, sequence diagram, state machine). V2 là deck **18 slide handoff** dùng theme **Tech-startup modern** (Indigo/Emerald/Amber/Rose), focus vào **giá trị sản phẩm + trải nghiệm + quy trình**, không phơi bày code/architecture internals.
>
> **Nguồn dữ liệu:** `docs/business-logic-toan-bo-he-thong.md`, `docs/demo-workflows.md`, `docs/module-status-plan.md`, `docs/demo-cheatsheet-qa.md`, `my-slide-report/Linea Jewelry — Đồ án Chuyên ngành A08.pdf` (tham chiếu visual layout đã thích).

---

## 1. Bối cảnh — vì sao có v2

Sau khi review deck dang dở (12/24 slide đã làm) và prompt v1, bạn nhận thấy:

- Prompt v1 hướng tới **bảo vệ học thuật** — nặng thuật ngữ kỹ thuật (JWT, HMAC, sequence diagram, state machine), tone phòng ngự câu hỏi hội đồng, dùng từ "rubric / CLO3 / điểm".
- Khi trình bày trước **giảng viên phản biện**, deck dạng này gây mất hứng thú vì cảm giác như đọc tài liệu kỹ thuật, thiếu "sức bán" của một sản phẩm release.
- Bảng màu Champagne Gold + serif Cormorant Garamond gắn quá chặt vào ngành trang sức — bạn muốn tách biệt: **dự án phần mềm** chứ không phải **trang sức**.

**V2 đảo ngược hoàn toàn 4 điểm:**

| Yếu tố | v1 (academic) | v2 (handoff) |
|---|---|---|
| Tone | "Em xin trình bày...", "kính chào hội đồng" | "Tui xin giới thiệu...", "Đây là phần bàn giao..." |
| Audience giả định | Hội đồng bảo vệ | Khách hàng / stakeholder nhận sản phẩm |
| Color palette | Champagne Gold + Charcoal Brown | Indigo + Emerald + Amber + Rose + Slate |
| Typography | Serif Cormorant Garamond | Sans-serif Inter / Space Grotesk |
| Cấu trúc | 6 chương DACN (Mở đầu → ... → Kết luận) | 4 phần handoff (Tổng quan → Tính năng → Demo → Roadmap) |
| Số slide | 25 | 18 (gọn cho 15-18 phút) |
| Slide kỹ thuật sâu | Slide JWT chi tiết, state machine 8 trạng thái | Bỏ; thay bằng customer journey + dashboard mockup |
| Số liệu | "12/12 CLO3, 4.75/4.75đ" | "11 module, 24 model, 55+ trang, 39/40 test PASS" |

**Cảnh báo thực tế:** Kimi.com/slides có thể **bỏ qua một phần** thông số thiết kế chi tiết (HEX cụ thể, font name, icon stroke). Output sẽ cần **cleanup thủ công** trên PowerPoint sau khi tải về (sửa Theme Colors về palette Tech-startup, sửa font ở Slide Master, chèn ảnh placeholder). Prompt này tối ưu cho **văn bản + cấu trúc + speaker note** — đó là 80% giá trị; thiết kế hình ảnh là 20% còn lại do bạn cleanup tay.

---

## 2. Đối chiếu nhanh v1 vs v2 (chọn version phù hợp)

| Tiêu chí | Dùng v1 (`kimi-slides-prompt.md`) khi... | Dùng v2 (file này) khi... |
|---|---|---|
| Audience | Hội đồng bảo vệ DACN | Giảng viên phản biện / khách hàng giả lập / stakeholder |
| Mục tiêu | Đạt rubric, phòng ngự câu hỏi sâu | Trình diễn giá trị sản phẩm, gây ấn tượng thiết kế |
| Thời lượng | 18 phút trình bày | 15-18 phút handoff |
| Visual brand | Sang trọng, jewelry, luxury | Modern, tech-startup, SaaS |
| Mức kỹ thuật | Có sequence diagram, state machine | Bỏ — chỉ giữ workflow business-level |

**Khuyến nghị của tui:** dùng **v2** cho buổi trình bày trước phản biện cuối kỳ; giữ **v1** làm backup nếu hội đồng yêu cầu thông tin sâu về JWT/transaction (mở slide 13/14 của v1 ra giải thích).

---

## 3. Hướng dẫn dán vào kimi.com/slides

1. Mở `https://www.kimi.com/slides`.
2. Đăng nhập (hoặc dùng guest nếu được).
3. Chọn **theme trung tính** (`Freestyle` hoặc `Pure Minimal` hoặc `Aqua Breeze`) — màu sắc sẽ được override bằng prompt.
4. Chế độ: **`Adaptive`** (không phải Visual) để Kimi ưu tiên cấu trúc + speaker note thay vì decoration tự động.
5. **Copy toàn bộ** khối ` ```prompt ... ``` ` ở mục 5 dưới đây → paste vào ô input → nhấn gửi.
6. Đợi Kimi sinh xong (khoảng 1-2 phút cho 18 slide).
7. Nhấn **Export → PowerPoint (.pptx)** để tải về.
8. Mở `.pptx` trong Microsoft PowerPoint / Keynote → chạy checklist mục 6 → cleanup theo mục 7 nếu cần.

**Lưu ý:** nếu Kimi báo prompt quá dài hoặc truncate ở slide cuối, áp dụng **Plan B** ở mục 7 (chia 3 lượt sinh).

---

## 4. Tóm tắt cấu trúc deck (overview trước khi đọc prompt dài)

| # | Slide | Section | Màu chủ đạo |
|---|---|---|---|
| 1 | Bìa — "Linea Jewelry · Bàn giao sản phẩm v1.0" | Intro | Slate-900 + Indigo |
| 2 | Agenda — 4 phần | Intro | Multi |
| 3 | Divider 01 — Tổng quan sản phẩm | 01 | Indigo |
| 4 | Bối cảnh & cơ hội thị trường | 01 | Indigo |
| 5 | Đối tượng người dùng & vai trò | 01 | Indigo |
| 6 | Phạm vi bàn giao (KPI dashboard) | 01 | Indigo |
| 7 | Divider 02 — Tính năng & trải nghiệm | 02 | Emerald |
| 8 | Trải nghiệm khách hàng (6 feature card) | 02 | Emerald |
| 9 | Hành trình mua hàng (Customer Journey) | 02 | Emerald |
| 10 | Bảng điều khiển vận hành (Admin & Staff) | 02 | Emerald |
| 11 | Báo cáo & insights (Dashboard mockup) | 02 | Emerald |
| 12 | Divider 03 — Demo & quy trình thực tế | 03 | Amber |
| 13 | Quy trình đặt hàng (end-to-end) | 03 | Amber |
| 14 | Quy trình quản lý kho & đổi trả | 03 | Amber |
| 15 | Demo trực tiếp (4 luồng) | 03 | Amber |
| 16 | Divider 04 — Bàn giao & lộ trình | 04 | Rose |
| 17 | Cam kết minh bạch — Hạn chế & roadmap | 04 | Rose |
| 18 | Q&A / Cảm ơn | Outro | Slate-900 + Indigo |

---

## 5. Prompt (copy nguyên khối — paste-ready)

```prompt
ROLE: Bạn là chuyên gia thiết kế slide bàn giao sản phẩm phần mềm cho khách hàng doanh nghiệp. Bạn am hiểu phong cách trình bày SaaS hiện đại (Stripe, Linear, Vercel, Notion) và biết cách làm nổi bật giá trị sản phẩm cho stakeholder không chuyên kỹ thuật.

BỐI CẢNH: Đây là buổi bàn giao sản phẩm release v1.0 của Linea Jewelry — website thương mại điện tử bán phụ kiện trang sức online. Audience là khách hàng / đối tác / phản biện đánh giá sản phẩm như một product release, không phải hội đồng học thuật.

NGÔN NGỮ: Toàn bộ slide bằng tiếng Việt có dấu đầy đủ. KHÔNG xen kẽ tiếng Anh trừ các thuật ngữ kỹ thuật buộc giữ nguyên (React, COD, VNPay, GRN, KPI, SKU, CSDL, SEO, CSV, PDF, XLSX, Q&A, UI, UX). KHÔNG dùng emoji. KHÔNG viết tiếng Việt không dấu.

THIẾT KẾ TRỰC QUAN — bảng màu "Tech-startup Modern":
- Primary (tiêu đề H1, accent line, KPI number, CTA): Indigo #4F46E5
- Success (trạng thái OK / DELIVERED / PAID, section 2 divider): Emerald #10B981
- Warning (trạng thái PENDING / IN_PROGRESS, section 3 divider): Amber #F59E0B
- Danger (trạng thái CANCELLED / REFUND / error, section 4 divider): Rose #F43F5E
- Background slide thường: Slate-50 #F8FAFC (KHÔNG dùng trắng tinh #FFFFFF cho nền slide)
- Card background: White #FFFFFF
- Body text trên nền sáng: Slate-900 #0F172A
- Body text phụ / caption: Slate-600 #475569
- Border / divider line: Slate-200 #E2E8F0
- Slide bìa (slide 1) và slide cảm ơn (slide 18): nền Slate-900 #0F172A toàn slide, text trắng + accent Indigo

TYPOGRAPHY:
- Heading: "Inter" 600/700 (sans-serif modern). Fallback: "Space Grotesk", "Manrope".
- Body: "Inter" 400/500. Fallback: "Manrope", "System UI".
- KPI number: "Inter" 700, cỡ 56-72pt, màu Indigo #4F46E5.
- TUYỆT ĐỐI KHÔNG dùng font serif (Cormorant Garamond, Playfair Display, Garamond, Times New Roman, Lora).

ICON: chỉ dùng line-icon stroke 1.5px (Lucide hoặc Heroicons outline). VD: shopping-bag, package, truck, credit-card, bar-chart-3, settings, users, shield-check, rotate-ccw, warehouse, tag, gift, search, layout-dashboard, file-text, trending-up, alert-triangle. KHÔNG icon filled, KHÔNG cartoony, KHÔNG emoji, KHÔNG icon hình nhẫn/đá quý/trang sức.

LAYOUT từng slide:
- 1 H1 + tối đa 5 bullet ngắn + 1 vùng visual.
- Padding lề 56-64px. Không slide nào "đầy chặt".
- Header sticky góc trái-trên (Inter 9pt, Slate-500), trừ slide 1 và 18: tên section đang ở. Ví dụ: "02 · Tính năng & trải nghiệm"
- Footer mảnh 8pt mọi slide, trừ slide 1 và 18: "Linea Jewelry • Bàn giao sản phẩm v1.0 • [page]/18"

KHÔNG ĐƯỢC LÀM (cực kỳ quan trọng):
- KHÔNG hiển thị code snippet, JSON sample, command terminal, SQL query, package.json, schema.prisma.
- KHÔNG bullet quá 5 mục/slide.
- KHÔNG tạo slide có tiêu đề chứa các từ: "JWT", "HMAC", "SHA512", "Bcrypt", "Token Rotation", "Cache", "Index", "TypeScript", "Generics", "Prisma", "Cloudinary", "i18next", "Eslint", "Vite", "Webpack", "LoC", "Code Statistics", "Sequence Diagram", "State Machine", "Class Diagram", "Use-Case Diagram", "REST endpoint", "API contract", "Schema migration".
- KHÔNG mock số liệu — chỉ dùng số đã cho trong từng slide bên dưới.
- KHÔNG tự ý thêm/bớt slide. PHẢI sinh đúng 18 slide, không hơn không kém.
- KHÔNG chèn ảnh AI generic về "tech" hay "code". Visual placeholder dùng wireframe / mockup phẳng / icon Lucide, KHÔNG ảnh trang sức (nhẫn vàng, đá quý), KHÔNG nền nhung đen.
- KHÔNG dùng từ "rubric", "CLO3", "điểm", "MSSV", "GVHD", "đồ án", "bảo vệ", "phản biện", "hội đồng" trong bất cứ slide nào.
- Speaker note: tone "bàn giao cho khách" — KHÔNG dùng "em xin", "kính chào quý thầy cô", "em xin cảm ơn quý thầy cô".

CẤU TRÚC: Sinh đúng 18 slide theo thứ tự dưới đây, đánh số 1 đến 18 liên tục. Mỗi slide CÓ speaker note 2-4 câu (hiện trong chế độ "Notes Page" của PowerPoint), tone friendly handoff.

—————————————————————————————————————————————
SLIDE 1 — Bìa
—————————————————————————————————————————————
Nền: Slate-900 #0F172A toàn slide.
Bố cục 2 cột — text 55% bên trái, visual 45% bên phải.
Cột text (căn trái, padding 64px):
- Eyebrow nhỏ (Inter 500, 11pt, Slate-400, uppercase letter-spacing rộng): "PRODUCT HANDOFF · V1.0"
- Tiêu đề lớn (Inter 700, 56pt, màu Indigo #4F46E5): "Linea Jewelry"
- Phụ đề (Inter 500, 24pt, Slate-100): "Website bán phụ kiện nữ trang online"
- Đường kẻ ngang mảnh 2px Indigo dài 80px.
- Khối thông tin nhỏ (Inter 400, 12pt, Slate-300, line-height 1.6):
  Sản phẩm: Linea Jewelry · v1.0
  Bàn giao bởi: Nguyễn Đạt Thống
  Cố vấn kỹ thuật: Th.S Vũ Văn Vinh
  Ngày bàn giao: 15 / 05 / 2026
Cột visual (45% bên phải):
- Vùng mockup phẳng (flat illustration): khung trình duyệt minimalist hiển thị landing page Linea Jewelry — header + hero banner + 3 product card. Dùng các khối hình chữ nhật bo góc nhẹ, fill Slate-700/Slate-800, accent line Indigo. KHÔNG dùng ảnh thật.
Speaker note: "Xin chào, tui xin giới thiệu phiên bản 1.0 của Linea Jewelry — website bán phụ kiện nữ trang online. Buổi này tui sẽ bàn giao sản phẩm theo 4 phần: tổng quan, tính năng, demo và lộ trình. Dự kiến mất khoảng 15 phút."

—————————————————————————————————————————————
SLIDE 2 — Agenda
—————————————————————————————————————————————
Tiêu đề (Inter 700, 32pt, Slate-900): "Nội dung bàn giao"
Phụ đề (Inter 400, 14pt, Slate-600): "Bốn phần · 15 phút · Q&A cuối buổi"
Bố cục: 4 card ngang xếp grid 2x2 hoặc 1x4, mỗi card 1 màu thuộc palette section:
Card 1 — viền 2px Indigo #4F46E5, icon "layout-dashboard": "01 · Tổng quan sản phẩm" — Bối cảnh, người dùng, phạm vi bàn giao.
Card 2 — viền 2px Emerald #10B981, icon "sparkles": "02 · Tính năng & trải nghiệm" — Trải nghiệm khách hàng, vận hành, báo cáo.
Card 3 — viền 2px Amber #F59E0B, icon "play-circle": "03 · Demo & quy trình thực tế" — Đặt hàng, kho, đổi trả, demo trực tiếp.
Card 4 — viền 2px Rose #F43F5E, icon "git-branch": "04 · Bàn giao & lộ trình" — Hạn chế minh bạch, roadmap mở rộng.
Speaker note: "Bốn phần được sắp theo thứ tự dễ tiếp cận nhất: bắt đầu từ bức tranh tổng, đi vào các tính năng cốt lõi, rồi đến demo trực tiếp, và kết thúc bằng lộ trình tiếp theo. Phần Q&A sẽ ở cuối, mọi thắc mắc trong lúc trình bày tui xin được ghi nhận và trả lời sau."

—————————————————————————————————————————————
SLIDE 3 — Divider 01
—————————————————————————————————————————————
Nền: Slate-50 #F8FAFC.
Khối Indigo #4F46E5 chiếm 35% chiều rộng bên trái, full chiều cao, bo nhẹ.
Trên khối Indigo, căn giữa: số "01" cỡ 120pt Inter 700 màu trắng + dưới đó dòng "Tổng quan sản phẩm" Inter 600 28pt màu trắng.
Bên phải 65%: vùng trống Slate-50, có 1 đoạn ngắn Inter 400 18pt Slate-600: "Bối cảnh, người dùng và phạm vi bàn giao của Linea Jewelry."
Footer: "Linea Jewelry • Bàn giao sản phẩm v1.0 • 3/18"
Speaker note: "Bắt đầu với phần một — tổng quan. Tui sẽ giải thích vì sao có sản phẩm này, ai sẽ sử dụng, và phạm vi bàn giao gồm những gì."

—————————————————————————————————————————————
SLIDE 4 — Bối cảnh & cơ hội thị trường
—————————————————————————————————————————————
Header sticky: "01 · Tổng quan sản phẩm"
Tiêu đề (Inter 700, 28pt): "Bối cảnh & cơ hội thị trường"
Bố cục 3 card ngang, mỗi card nền White, border 1px Slate-200, padding 24px, bo góc 12px:
Card 1 — icon "trending-up" Indigo, tiêu đề (Inter 600 16pt) "Thị trường":
Thị trường phụ kiện trang sức Việt Nam tăng trưởng mạnh trong khi mua sắm online trở thành xu hướng chủ đạo của khách hàng trẻ.
Card 2 — icon "alert-triangle" Amber, tiêu đề (Inter 600 16pt) "Vấn đề shop nhỏ":
Phần lớn shop trang sức nhỏ phụ thuộc Shopee và TikTok Shop, bị cắt phí sàn, mất quyền sở hữu dữ liệu khách hàng và khó xây thương hiệu riêng.
Card 3 — icon "lightbulb" Emerald, tiêu đề (Inter 600 16pt) "Giải pháp Linea":
Website TMĐT đầy đủ chức năng, làm chủ trải nghiệm khách hàng từ khám phá, đặt hàng, thanh toán cho đến chăm sóc sau bán.
Footer: ".../18"
Speaker note: "Mục tiêu của Linea Jewelry là giúp các shop trang sức nhỏ thoát khỏi sự phụ thuộc vào sàn TMĐT lớn. Khi có website riêng, shop làm chủ thương hiệu, dữ liệu khách hàng và biên lợi nhuận. Đây là khoảng trống mà các giải pháp SaaS hiện tại tại Việt Nam chưa phục vụ tốt."

—————————————————————————————————————————————
SLIDE 5 — Đối tượng người dùng & vai trò
—————————————————————————————————————————————
Header sticky: "01 · Tổng quan sản phẩm"
Tiêu đề: "Ba nhóm người dùng — ba bài toán riêng"
Bố cục 3 persona card ngang đều nhau, mỗi card nền White, border-top 4px (mỗi card 1 màu primary), bo góc 12px, padding 24px:
Card 1 (border-top Indigo) — icon "users" Indigo:
Tên: "Khách hàng (Customer)"
Cần: Tìm sản phẩm nhanh, mua tiện, theo dõi đơn rõ ràng.
Linea đáp ứng: Variant picker, guest checkout, theo dõi 5 trạng thái đơn, đổi trả 7 ngày.
Card 2 (border-top Emerald) — icon "headset" Emerald:
Tên: "Nhân viên vận hành (Staff)"
Cần: Xử lý đơn hàng và nhập kho nhanh, ít thao tác lặp.
Linea đáp ứng: Bảng điều khiển đơn hàng, phiếu GRN, duyệt đổi trả với ảnh chứng cứ.
Card 3 (border-top Amber) — icon "shield-check" Amber:
Tên: "Quản trị viên (Admin)"
Cần: Nắm bức tranh kinh doanh, phân quyền nhân sự, xuất báo cáo.
Linea đáp ứng: Dashboard KPI, phân quyền 3 cấp, xuất báo cáo CSV/XLSX/PDF.
Footer: "4/18"
Speaker note: "Linea phục vụ ba nhóm người dùng với ba bài toán hoàn toàn khác nhau. Tui thiết kế phân quyền 3 cấp để mỗi nhóm chỉ thấy đúng phần họ cần, không bị quá tải bởi tính năng của vai trò khác."

—————————————————————————————————————————————
SLIDE 6 — Phạm vi bàn giao (KPI dashboard)
—————————————————————————————————————————————
Header sticky: "01 · Tổng quan sản phẩm"
Tiêu đề: "Phạm vi bàn giao v1.0"
Phụ đề (Inter 400 14pt Slate-600): "Những gì khách hàng nhận được trong phiên bản đầu tiên"
Bố cục: 6 KPI card grid 3x2, mỗi card nền White, border 1px Slate-200, padding 20px, bo góc 12px:
KPI 1 — số "11" (Inter 700, 56pt, Indigo), nhãn (Inter 500 12pt Slate-600): "Module nghiệp vụ"
KPI 2 — số "24" (Indigo 56pt), nhãn: "Model dữ liệu"
KPI 3 — số "55+" (Indigo 56pt), nhãn: "Trang giao diện"
KPI 4 — số "39 / 40" (Emerald 56pt), nhãn: "Kịch bản kiểm thử PASS"
KPI 5 — số "2" (Indigo 56pt), nhãn: "Phương thức thanh toán (COD + VNPay)"
KPI 6 — số "3" (Indigo 56pt), nhãn: "Loại voucher khuyến mãi"
Footer: "5/18"
Speaker note: "Đây là 6 con số tóm tắt quy mô bàn giao v1.0. 11 module nghiệp vụ đã hoàn thiện, được kiểm thử 40 kịch bản với tỷ lệ pass 97.5%. Hai phương thức thanh toán đã sẵn sàng cho khách hàng Việt Nam là COD và cổng VNPay."

—————————————————————————————————————————————
SLIDE 7 — Divider 02
—————————————————————————————————————————————
Nền: Slate-50.
Khối Emerald #10B981 35% bên trái, số "02" cỡ 120pt trắng + dòng "Tính năng & trải nghiệm" trắng.
Phải 65%: "Khách hàng và đội ngũ vận hành tương tác với Linea như thế nào."
Footer: "6/18"
Speaker note: "Phần hai, tui xin trình bày các tính năng cốt lõi mà người dùng sẽ trải nghiệm trực tiếp."

—————————————————————————————————————————————
SLIDE 8 — Trải nghiệm khách hàng
—————————————————————————————————————————————
Header sticky: "02 · Tính năng & trải nghiệm"
Tiêu đề: "Sáu tính năng cốt lõi của khách hàng"
Bố cục 6 feature card grid 3x2, mỗi card nền White, border 1px Slate-200, padding 20px, bo góc 12px, icon ở góc trái-trên (24px stroke 1.5 Emerald):
Card 1 — icon "search": "Tìm kiếm thông minh" — Autocomplete, lọc theo giá / chất liệu / kích cỡ, sắp xếp linh hoạt.
Card 2 — icon "layers": "Chọn biến thể (Variant picker)" — Mỗi sản phẩm có biến thể theo chất liệu × kích cỡ với giá riêng và tồn riêng.
Card 3 — icon "user-x": "Guest checkout" — Mua hàng chỉ cần email, không bắt buộc đăng ký tài khoản, giảm rào cản.
Card 4 — icon "tag": "Voucher 3 loại" — Phần trăm, số tiền cố định, miễn phí ship — chạy promotion linh hoạt.
Card 5 — icon "truck": "Theo dõi đơn 5 trạng thái" — Pending → Confirmed → Packaging → Shipping → Delivered, có lịch sử.
Card 6 — icon "rotate-ccw": "Đổi trả trong 7 ngày" — Upload ảnh chứng cứ, admin duyệt, 3 phương thức hoàn tiền.
Footer: "7/18"
Speaker note: "Sáu tính năng này được tui đánh giá là đem lại giá trị trực tiếp cho khách hàng. Guest checkout đặc biệt quan trọng vì khoảng 70% khách lần đầu mua hàng không muốn đăng ký — tính năng này giúp giảm tỷ lệ bỏ giỏ."

—————————————————————————————————————————————
SLIDE 9 — Hành trình mua hàng (Customer Journey)
—————————————————————————————————————————————
Header sticky: "02 · Tính năng & trải nghiệm"
Tiêu đề: "Hành trình mua hàng — 5 bước trung bình 3-5 phút"
Bố cục: timeline ngang 5 ô nối bằng mũi tên mảnh Slate-400, mỗi ô là 1 khối vuông 140x140px nền White border 1px Slate-200 bo góc 12px:
Ô 1 (icon "compass" Indigo): "Khám phá" — Lướt danh mục, banner, gợi ý.
Ô 2 (icon "shopping-bag" Indigo): "Thêm vào giỏ" — Chọn biến thể, số lượng.
Ô 3 (icon "credit-card" Indigo): "Thanh toán" — 3 bước: địa chỉ → phương thức → xác nhận.
Ô 4 (icon "package" Indigo): "Theo dõi" — Trang chi tiết đơn + email cập nhật trạng thái.
Ô 5 (icon "star" Indigo): "Đánh giá" — Sau khi nhận hàng, viết review có ảnh.
Footer caption (Inter 400 12pt Slate-600 in nghiêng, căn trái dưới timeline): "Giỏ hàng persist localStorage — đóng tab vẫn không mất, mở lại tiếp tục."
Footer: "8/18"
Speaker note: "Toàn bộ hành trình từ landing đến đặt hàng được tối ưu trong 3-5 phút. Một điểm tui muốn nhấn mạnh: giỏ hàng được lưu trên trình duyệt khách, nên dù khách đóng tab hay mất mạng giữa chừng, mở lại vẫn không phải làm lại từ đầu."

—————————————————————————————————————————————
SLIDE 10 — Bảng điều khiển vận hành (Admin & Staff)
—————————————————————————————————————————————
Header sticky: "02 · Tính năng & trải nghiệm"
Tiêu đề: "Bảng điều khiển vận hành — Hai khu vực chính"
Bố cục 2 cột bằng nhau, mỗi cột là 1 panel nền White border 1px Slate-200 bo góc 12px padding 24px:
Cột trái — header (Inter 600 18pt Indigo) "Quản lý đơn hàng & kho":
- Danh sách đơn theo trạng thái, lọc nhanh theo ngày / khách / phương thức thanh toán.
- Xác nhận đơn, in hoá đơn, in nhãn vận chuyển, gửi email thông báo trạng thái.
- Phiếu nhập kho (GRN) từ nhà cung cấp với phê duyệt 2 cấp.
- Cảnh báo tự động khi tồn kho dưới ngưỡng tối thiểu.
Cột phải — header (Inter 600 18pt Emerald) "Quản lý sản phẩm & khuyến mãi":
- Cây danh mục đa cấp với cha-con không giới hạn.
- Sản phẩm có biến thể chất liệu × kích cỡ, giá và tồn theo từng biến thể.
- Voucher 3 loại với giới hạn lượt dùng tổng và lượt dùng theo khách.
- Banner và email template — chỉnh sửa trực tiếp trên giao diện admin, không cần code.
Footer: "9/18"
Speaker note: "Hai khu vực chính của bảng điều khiển được tui thiết kế để giảm thao tác lặp. Toàn bộ nội dung marketing như banner và mẫu email đều chỉnh sửa được trên giao diện admin, đội nhân viên không phải nhờ kỹ thuật mỗi khi muốn đổi nội dung."

—————————————————————————————————————————————
SLIDE 11 — Báo cáo & insights
—————————————————————————————————————————————
Header sticky: "02 · Tính năng & trải nghiệm"
Tiêu đề: "Báo cáo doanh thu & insights kinh doanh"
Bố cục 2 cột — 60% trái là vùng mockup dashboard, 40% phải là bullet:
Vùng mockup (PLACEHOLDER caption "Mockup dashboard admin"): thiết kế wireframe phẳng — 4 KPI card phía trên (doanh thu hôm nay / đơn mới / khách mới / tồn thấp) + 1 line chart doanh thu 7 ngày (đường Indigo) + 1 bar chart top sản phẩm (cột Emerald). Dùng khối hình chữ nhật bo góc + đường nét đơn giản, KHÔNG ảnh thật, KHÔNG screenshot.
Bullet bên phải:
- KPI real-time: doanh thu hôm nay, đơn mới, khách mới, tồn thấp.
- Biểu đồ doanh thu theo ngày / tháng / năm — so sánh kỳ trước.
- Top sản phẩm bán chạy + cảnh báo tồn thấp tự động.
- Xuất báo cáo CSV / XLSX / PDF cho kế toán và họp BOD.
Footer: "10/18"
Speaker note: "Báo cáo doanh thu chỉ tính các đơn đã giao thành công, dùng thời điểm giao hàng làm mốc — không dùng thời điểm đặt hàng. Đây là cách kế toán chuẩn để tránh kê doanh thu chưa thực hiện."

—————————————————————————————————————————————
SLIDE 12 — Divider 03
—————————————————————————————————————————————
Nền: Slate-50.
Khối Amber #F59E0B 35% bên trái, số "03" 120pt trắng + dòng "Demo & quy trình thực tế" trắng.
Phải 65%: "Cách hệ thống hoạt động trên ba luồng nghiệp vụ chính."
Footer: "11/18"
Speaker note: "Phần ba, tui sẽ đi qua các quy trình thực tế và demo trực tiếp 4 luồng trên website đang chạy."

—————————————————————————————————————————————
SLIDE 13 — Quy trình đặt hàng (end-to-end)
—————————————————————————————————————————————
Header sticky: "03 · Demo & quy trình thực tế"
Tiêu đề: "Quy trình đặt hàng từ khách đến giao thành công"
Bố cục trên: timeline ngang 5 ô nối bằng mũi tên Indigo, mỗi ô nền White bo góc 12px border 1px Slate-200, padding 16px:
Ô 1 (Amber accent dot): "Khách đặt hàng" — Trạng thái PENDING.
Ô 2 (Indigo accent dot): "Admin xác nhận" — Trạng thái CONFIRMED.
Ô 3 (Indigo accent dot): "Đóng gói" — Trạng thái PACKAGING.
Ô 4 (Indigo accent dot): "Giao hàng" — Trạng thái SHIPPING.
Ô 5 (Emerald accent dot): "Giao thành công" — Trạng thái DELIVERED.
Bố cục dưới: 2 callout card song song nền Slate-50 border 1px Slate-200 bo góc 12px padding 16px:
Callout trái — icon "wallet" + tiêu đề (Inter 600 14pt Amber) "COD — Thu tiền khi giao":
Đơn vào trạng thái PENDING, admin xác nhận, khi giao thành công thì thanh toán tự động chuyển PAID.
Callout phải — icon "credit-card" + tiêu đề (Inter 600 14pt Indigo) "VNPay — Thanh toán trước":
Khách chuyển sang cổng VNPay, sau khi trả thành công thì đơn tự động vào CONFIRMED và thanh toán PAID.
Footer: "12/18"
Speaker note: "Cả hai phương thức thanh toán đều đi qua cùng một quy trình nghiệp vụ, chỉ khác ở điểm xác nhận thanh toán. Với COD, tiền được ghi nhận khi giao thành công. Với VNPay, thanh toán xác nhận trước khi xử lý đơn — giảm rủi ro đơn ảo."

—————————————————————————————————————————————
SLIDE 14 — Quy trình quản lý kho & đổi trả
—————————————————————————————————————————————
Header sticky: "03 · Demo & quy trình thực tế"
Tiêu đề: "Quản lý kho & xử lý đổi trả — Hai luồng song song"
Bố cục 2 cột bằng nhau, mỗi cột là 1 panel:
Cột trái — header "Nhập kho (GRN)" Inter 600 16pt Indigo:
Flow 4 ô dọc nối bằng mũi tên Indigo, mỗi ô bo góc 12px:
Ô 1 (Amber nhạt) — "Tạo phiếu DRAFT — chọn nhà cung cấp"
Ô 2 (Slate-50) — "Thêm sản phẩm + đơn giá nhập"
Ô 3 (Indigo nhạt) — "Admin xác nhận — chuyển CONFIRMED"
Ô 4 (Emerald nhạt) — "Tồn kho cộng tự động + ghi lịch sử"
Cột phải — header "Đổi trả & hoàn tiền" Inter 600 16pt Rose:
Flow 4 ô dọc nối bằng mũi tên Rose:
Ô 1 (Amber nhạt) — "Khách yêu cầu sau khi nhận hàng"
Ô 2 (Slate-50) — "Upload tối đa 5 ảnh chứng cứ"
Ô 3 (Indigo nhạt) — "Admin duyệt — kiểm tra điều kiện"
Ô 4 (Emerald nhạt) — "Hoàn tiền + hoàn kho tự động"
Footer (Inter 400 11pt Slate-600 in nghiêng): "Mọi giao dịch kho đều có lịch sử ghi nhận người thao tác và thời điểm — truy vết được khi có khiếu nại."
Footer page: "13/18"
Speaker note: "Hai luồng này được thiết kế song song nhưng độc lập. Tui đặc biệt lưu ý ở bước hoàn kho — chỉ thực hiện khi hoàn tiền thành công, không hoàn ngay khi duyệt yêu cầu. Lý do là duyệt mới chỉ là đồng ý nhận lại hàng, hàng chưa thực sự về kho. Nếu hoàn ngay lúc duyệt thì có thể dẫn tới bán một sản phẩm chưa tồn tại trong kho."

—————————————————————————————————————————————
SLIDE 15 — Demo trực tiếp
—————————————————————————————————————————————
Header sticky: "03 · Demo & quy trình thực tế"
Tiêu đề: "Demo trực tiếp — 4 luồng trên website đang chạy"
Bố cục 4 demo card grid 2x2, mỗi card nền White border 1px Slate-200 bo góc 12px padding 20px, có icon Lucide cỡ lớn 32px stroke 1.5 ở góc trái-trên + tiêu đề + 2 dòng mô tả + 1 vùng PLACEHOLDER thumbnail (nền Slate-100 bo góc 8px, chiều cao 80px, để bạn chèn screenshot sau):
Card 1 — icon "shopping-bag" Indigo, tiêu đề "Đặt đơn COD":
Khách đặt đơn từ trang chủ → Admin xác nhận → Giao thành công.
Thời gian dự kiến: 2 phút.
Card 2 — icon "credit-card" Emerald, tiêu đề "Thanh toán VNPay":
Khách chọn VNPay → Redirect cổng → Callback tự động xác nhận đơn.
Thời gian dự kiến: 1 phút.
Card 3 — icon "warehouse" Amber, tiêu đề "Nhập kho GRN":
Admin tạo phiếu nhập → Xác nhận → Tồn kho tự động cộng.
Thời gian dự kiến: 1 phút.
Card 4 — icon "bar-chart-3" Rose, tiêu đề "Dashboard & báo cáo":
Admin xem dashboard KPI → Xuất báo cáo doanh thu sang CSV.
Thời gian dự kiến: 1 phút.
Footer: "14/18"
Speaker note: "Trong vài phút tiếp theo, tui sẽ trình diễn 4 luồng này trực tiếp trên website đang chạy. Nếu có sự cố mạng hay lỗi kỹ thuật, tui đã chuẩn bị sẵn screenshot dự phòng để minh hoạ kết quả."

—————————————————————————————————————————————
SLIDE 16 — Divider 04
—————————————————————————————————————————————
Nền: Slate-50.
Khối Rose #F43F5E 35% bên trái, số "04" 120pt trắng + dòng "Bàn giao & lộ trình" trắng.
Phải 65%: "Sản phẩm bàn giao gồm những gì và sẽ phát triển ra sao."
Footer: "15/18"
Speaker note: "Phần cuối — tui xin chia sẻ trung thực những gì sản phẩm v1.0 đã làm được, những gì còn chưa làm được, và lộ trình mở rộng tiếp theo."

—————————————————————————————————————————————
SLIDE 17 — Cam kết minh bạch — Hạn chế & roadmap
—————————————————————————————————————————————
Header sticky: "04 · Bàn giao & lộ trình"
Tiêu đề: "Cam kết minh bạch — Hạn chế hiện tại & roadmap mở rộng"
Phụ đề (Inter 400 14pt Slate-600): "Chủ động chia sẻ những gì v1.0 chưa làm được — đảm bảo kỳ vọng đúng với thực tế."
Bố cục: bảng 2 cột 5 hàng, mỗi hàng là 1 row card nền White border 1px Slate-200 bo góc 8px:
Header bảng (Inter 600 14pt): "Hạn chế hiện tại" (cột trái, accent Rose) | "Roadmap mở rộng" (cột phải, accent Emerald)
Hàng 1:
Trái — "VNPay refund thủ công qua Merchant Portal."
Phải — "Tích hợp API refund tự động."
Hàng 2:
Trái — "Đơn VNPay chưa thanh toán không tự huỷ — tồn kho bị giữ."
Phải — "Cron job 15 phút huỷ đơn quá hạn + hoàn tồn kho."
Hàng 3:
Trái — "Hoàn trả một phần đang hoàn kho toàn bộ items thay vì chỉ items được chọn."
Phải — "Thêm bảng chi tiết yêu cầu đổi trả theo từng sản phẩm."
Hàng 4:
Trái — "Huỷ đơn có voucher chưa giảm đếm lượt dùng."
Phải — "Bổ sung logic rollback voucher khi huỷ đơn."
Hàng 5:
Trái — "Email gửi fire-and-forget, fail không retry."
Phải — "Triển khai queue BullMQ với retry và dead-letter."
Footer: "16/18"
Speaker note: "Tui chia sẻ minh bạch 5 hạn chế chính của v1.0. Cách tiếp cận này tui học từ các bản release note của Linear và Notion — luôn nói rõ điều gì chưa làm được để khách hàng biết kỳ vọng. Cả 5 hạn chế đều có roadmap khắc phục rõ ràng, mức độ phức tạp từ 2 dòng code đến 2 tuần phát triển."

—————————————————————————————————————————————
SLIDE 18 — Q&A / Cảm ơn
—————————————————————————————————————————————
Nền: Slate-900 #0F172A toàn slide.
Bố cục 2 cột — text 65% bên trái, thông tin liên hệ 35% bên phải.
Cột text (padding 64px):
- Eyebrow (Inter 500 11pt Slate-400 uppercase letter-spacing rộng): "THANK YOU"
- Dòng lớn (Inter 700 48pt, màu trắng): "Cảm ơn bạn đã đồng hành"
- Dòng tiếp (Inter 700 48pt, màu Indigo #4F46E5): "cùng Linea Jewelry."
- Đường kẻ ngang mảnh 2px Indigo dài 80px.
- Phụ đề (Inter 400 16pt Slate-300): "Sẵn sàng cho phần Q&A — mọi góp ý đều được trân trọng."
Cột thông tin liên hệ (Inter 400 13pt Slate-300, line-height 1.8):
- Icon "mail" cỡ 16px + dòng: "hello@linea-jewelry.example"
- Icon "phone" cỡ 16px + dòng: "Hotline · 1900 xxxx"
- Icon "github" cỡ 16px + dòng: "github.com/linea-jewelry"
- Icon "globe" cỡ 16px + dòng: "linea-jewelry.example"
Speaker note: "Buổi bàn giao đến đây tạm kết. Cảm ơn bạn đã dành thời gian xem qua sản phẩm. Tui xin được nghe câu hỏi và góp ý — mọi phản hồi đều giúp roadmap tiếp theo được sát thực tế hơn."

—————————————————————————————————————————————
KẾT THÚC PROMPT
—————————————————————————————————————————————

KIỂM TRA CUỐI: đảm bảo deck có ĐÚNG 18 slide, đánh số 1 đến 18 liên tục, mỗi slide có speaker note, không slide nào có tiêu đề chứa từ trong anti-list, palette chỉ dùng Indigo / Emerald / Amber / Rose / Slate, font sans-serif Inter.
```

---

## 6. Verification — sau khi Kimi sinh xong (checklist 9 mục)

Mở file `.pptx` đã tải về trong PowerPoint, chạy lần lượt:

1. **Đếm slide:** đúng **18 slide**. Thiếu/thừa → regenerate hoặc xoá thủ công.
2. **Kiểm tiếng Việt:** mọi slide có dấu đầy đủ, không bị "tieng viet khong dau" hoặc font lỗi.
3. **Kiểm bảng màu:** Slide bìa (1) và slide cảm ơn (18) phải nền Slate-900 (gần đen). Section divider 01/02/03/04 lần lượt màu Indigo / Emerald / Amber / Rose. Click vào tiêu đề H1 bất kỳ → color picker phải trả về `#4F46E5` (Indigo). Sai → vào **Design → Variants → Colors → Customize Colors** sửa Theme Colors.
4. **Kiểm font:** heading phải sans-serif (Inter / Space Grotesk / Manrope), KHÔNG serif (Cormorant, Playfair, Times). Nếu Kimi dùng font khác → vào **View → Slide Master → Fonts** sửa hệ thống font.
5. **Kiểm anti-list tiêu đề:** không slide nào có tiêu đề chứa "JWT", "HMAC", "Sequence Diagram", "State Machine", "Class Diagram", "Use-Case", "Prisma", "TypeScript", "Cloudinary", "Vite". Cũng KHÔNG có "rubric", "CLO3", "MSSV", "GVHD", "đồ án", "bảo vệ".
6. **Kiểm placeholder:** slide 11 (dashboard mockup), slide 15 (4 demo thumbnail) — đây là placeholder bạn có thể chèn ảnh thật sau. Nếu Kimi đã chèn ảnh ngẫu nhiên về "jewelry" hay "tech" → xoá đi, để placeholder Slate-100.
7. **Kiểm speaker note:** Mở **View → Notes Page**. Tone phải là "bàn giao cho khách". Không có "em xin", "kính chào quý thầy cô". Slide 18 nói "Cảm ơn bạn đã đồng hành" — không nói "kính chào hội đồng".
8. **Kiểm con số slide 6:** phải đúng **11 module · 24 model · 55+ trang · 39/40 test · 2 thanh toán · 3 voucher**. Sai → sửa thủ công.
9. **Đọc to slide 17 (Hạn chế & roadmap):** đọc trôi chảy từng dòng trong 60 giây. Đây là slide vũ khí — chủ động chia sẻ hạn chế giúp khách tin tưởng vào sự minh bạch của team.

---

## 7. Phương án dự phòng

### Plan B — Chia 3 lượt sinh (primary fallback)
Nếu Kimi truncate hoặc ra slide chất lượng kém ở lần 1, chia prompt thành 3 lượt sinh độc lập:

- **Lượt 1:** chỉ slide 1-6 (Phần mở đầu + Tổng quan) → tải `part1.pptx`.
- **Lượt 2:** chỉ slide 7-15 (Tính năng + Demo) → tải `part2.pptx`.
- **Lượt 3:** chỉ slide 16-18 (Roadmap + Cảm ơn) → tải `part3.pptx`.

Sau đó merge thủ công trong PowerPoint: mở `part1.pptx` → **Home → New Slide → Reuse Slides** chọn `part2.pptx`, `part3.pptx` → save thành `slide-handoff-final.pptx`.

### Plan C — Đổi sang Gamma.app
- Gamma nhận prompt tiếng Việt, layout đẹp hơn Kimi cho deck SaaS.
- Paste cùng khối prompt mục 5 → chọn theme "Default" tối giản → export `.pptx`.
- Sau đó cleanup theo verification mục 6.

### Plan D — Template Slidesgo + tự fill (đường thoát chắc chắn nhất)
1. Vào `slidesgo.com`, tìm từ khoá "SaaS", "Product Launch", "Startup Pitch", "Tech Modern".
2. Tải template `.pptx` free có theme Indigo / Blue.
3. Tạo 18 trang theo template, copy nội dung từng slide ở mục 5 vào.
4. Mất 3-4 tiếng nhưng kiểm soát 100%, không phụ thuộc Kimi.

### Plan E — Hybrid (đề xuất nếu Kimi cho cấu trúc OK nhưng visual xấu)
- Dùng output Kimi làm bộ khung text + speaker note.
- Mở từng slide trong PowerPoint, sửa:
  - Theme Colors về palette Tech-startup (mục 6 bước 3).
  - Font về Inter (mục 6 bước 4).
  - Thay placeholder dashboard (slide 11) bằng screenshot từ trang AdminDashboard chạy local.
  - Thay 4 placeholder thumbnail (slide 15) bằng screenshot 4 luồng demo.

---

## 8. Trim — đã bỏ những gì so với v1 và tại sao

| Có trong v1 | Bỏ ở v2 | Lý do |
|---|---|---|
| Slide JWT chi tiết (4 luồng sequence diagram) | Bỏ hoàn toàn | Quá kỹ thuật, không phù hợp handoff |
| Slide State machine 8 trạng thái | Gộp vào timeline 5 bước ở slide 13 | Khách hàng cần thấy luồng, không cần state diagram đầy đủ |
| Slide Class diagram 24 model | Gộp thành 1 KPI "24 model" ở slide 6 | Class diagram không kể câu chuyện sản phẩm |
| Slide Use-case diagram (3 actor × 30 UC) | Bỏ; thay bằng 3 persona card ở slide 5 | Persona dễ hiểu hơn use-case cho stakeholder |
| Slide "Yêu cầu phi chức năng" 5 thẻ | Bỏ | Stakeholder business không quan tâm; chỉ giữ KPI ở slide 6 |
| Bảng "Vai trò × Quyền" 3 cột × 6 hàng | Gộp ý vào slide 5 + slide 10 | Bảng quyền chi tiết phù hợp tài liệu kỹ thuật, không slide handoff |
| Tag điểm rubric ("0.75 / 4.75 điểm") trên mỗi slide module | Bỏ hoàn toàn | Khách không quan tâm điểm rubric |
| Slide 12 "3 quyết định thiết kế quan trọng" | Bỏ | Design decision thuộc tài liệu kỹ thuật, không phải pitch |
| Slide 14 JWT (PHẦN 1 cấu trúc token + PHẦN 2 sequence 4 luồng + PHẦN 3 ý chính) | Bỏ hoàn toàn | Cực kỳ kỹ thuật — handoff không cần phơi bày |
| Speaker note tone "Em xin trình bày..." | Đổi sang "Tui xin giới thiệu..." | Tone handoff peer-to-peer thay vì học sinh-thầy |
| Anti-list 12 mục | Mở rộng anti-list 20+ mục | Strict hơn để Kimi không "lẻn" thuật ngữ kỹ thuật vào |
| Champagne Gold + Cormorant Garamond | Indigo + Inter | Brand SaaS tech, không liên quan trang sức |
| Footer "MSSV 2001190273" | Footer "Bàn giao sản phẩm v1.0" | Tone release sản phẩm |
| Slide cảm ơn nội dung 12/12 CLO3 + lời cảm ơn GVHD | Slide cảm ơn thông tin liên hệ giả lập | Đóng đúng vai handoff |
