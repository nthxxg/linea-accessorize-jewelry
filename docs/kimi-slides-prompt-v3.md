# Prompt v3 cho kimi.com/slides — Slide bàn giao Linea Jewelry (handoff + system design overview)

> **File này phục vụ:** sinh slide PowerPoint trình bày theo phong cách **bàn giao sản phẩm cho khách hàng** (product handoff) NHƯNG vẫn giữ đủ chiều sâu **system design ở mức overview** (kiến trúc, công nghệ, mô hình dữ liệu, xác thực) cho Linea Jewelry — bằng cách paste khối prompt ở mục 5 vào `kimi.com/slides`.
>
> **Khác với v1 và v2:** v1 là deck academic 25 slide nặng kỹ thuật chi tiết (JWT crypto, sequence/state machine), theme Champagne Jewelry. v2 là deck 18 slide handoff thuần — strip toàn bộ system design. **v3 (file này)** là phiên bản trung dung: tone handoff như v2 + palette Tech-startup Modern + tái nhập **4 slide system design overview** trong Phần 2.
>
> **Nguồn dữ liệu:** `docs/business-logic-toan-bo-he-thong.md`, `docs/auth-system.md`, `docs/database-design.md`, `backend/prisma/schema.prisma`, `CLAUDE.md`, `my-slide-report/Linea Jewelry — Đồ án Chuyên ngành A08.pdf`.

---

## 1. Bối cảnh — vì sao có v3

Sau khi review v2 với chính bạn, bạn nhận thấy v2 đi quá xa về phía business handoff:
- v2 bỏ slide kiến trúc 3-tier → giảng viên phản biện không thấy được "stack thực sự".
- v2 bỏ slide mô hình dữ liệu → không thấy quy mô và độ trưởng thành của thiết kế DB.
- v2 bỏ slide xác thực → câu hỏi "phân quyền làm thế nào?" sẽ không có chỗ tựa.
- v2 bỏ slide stack công nghệ → khách hàng không biết bạn dùng gì để build.

**v3 giữ tinh thần handoff** (modern palette, tone "Tui xin giới thiệu" peer-to-peer, không phòng ngự rubric/CLO3) **NHƯNG bổ sung 4 slide system design ở mức overview** trong Phần 2:
- Slide 8 — Stack công nghệ (4 layer card)
- Slide 9 — Kiến trúc tổng thể 3-tier
- Slide 10 — Mô hình dữ liệu (36 model · 8 nhóm)
- Slide 11 — Xác thực & phân quyền (4 bước business-level)

**"Overview" có nghĩa là:** mỗi slide system design là 1 sơ đồ high-level — đọc trong 30 giây hiểu được. KHÔNG sequence diagram 4 actor × 10 mũi tên. KHÔNG class diagram đầy đủ với field. KHÔNG nội bộ crypto (HMAC, SHA, bcrypt internals).

**Cảnh báo thực tế:** Kimi.com/slides có thể bỏ qua một phần thông số thiết kế chi tiết (HEX, font name, icon stroke). Output sẽ cần cleanup thủ công trên PowerPoint sau khi tải về. Prompt này tối ưu cho văn bản + cấu trúc + speaker note (80% giá trị); thiết kế hình ảnh là 20% còn lại bạn cleanup tay.

---

## 2. Đối chiếu v1 / v2 / v3 — chọn version phù hợp

| Tiêu chí | v1 (`prompt.md`) | v2 (`prompt-v2.md`) | v3 (file này) |
|---|---|---|---|
| Số slide | 25 | 18 | **20** |
| Theme | Champagne Jewelry (vàng/be) | Tech-startup Modern | **Tech-startup Modern** |
| Font heading | Serif Cormorant Garamond | Sans-serif Inter | **Sans-serif Inter** |
| Cấu trúc | 6 chương DACN | 4 phần handoff | **4 phần handoff** |
| Slide kỹ thuật sâu | JWT sequence diagram, state machine 8 trạng thái, class diagram | Bỏ hết | **Tái nhập 4 slide overview** |
| Tone speaker note | Em xin trình bày... | Tui xin giới thiệu... | **Tui xin giới thiệu...** |
| Audience giả định | Hội đồng bảo vệ | Khách hàng business | **Khách hàng + giảng viên phản biện** |
| Số liệu | 12/12 CLO3, 4.75đ | 11 module, 24 model, 55+ trang | **11 module, 36 model, 55+ trang** |

**Khuyến nghị:** dùng v3 cho buổi trình bày trước phản biện cuối kỳ. Đây là điểm cân bằng tốt nhất giữa "sản phẩm có thể bàn giao thực" và "có chiều sâu kỹ thuật để defend".

---

## 3. Hướng dẫn dán vào kimi.com/slides

1. Mở `https://www.kimi.com/slides`.
2. Đăng nhập (hoặc dùng guest nếu được).
3. Chọn **theme trung tính** (`Freestyle` hoặc `Pure Minimal` hoặc `Aqua Breeze`) — màu sắc sẽ override bằng prompt.
4. Chế độ: **`Adaptive`** (không phải Visual).
5. **Copy toàn bộ** khối ` ```prompt ... ``` ` ở mục 5 dưới đây → paste vào input → gửi.
6. Đợi Kimi sinh xong (khoảng 1-3 phút cho 20 slide).
7. Nhấn **Export → PowerPoint (.pptx)** tải về.
8. Mở `.pptx` trong PowerPoint → chạy checklist mục 6 → cleanup theo mục 7 nếu cần.

**Lưu ý:** nếu Kimi truncate, áp dụng **Plan B** ở mục 7 (chia 3 lượt sinh).

---

## 4. Tóm tắt cấu trúc deck (overview)

| # | Slide | Section | Màu |
|---|---|---|---|
| 1 | Bìa — "Linea Jewelry · Bàn giao sản phẩm v1.0" | Intro | Slate-900 + Indigo |
| 2 | Mục lục 4 phần | Intro | Multi |
| 3 | Divider 01 — Tổng quan đề tài | 01 | Indigo |
| 4 | Bối cảnh & cơ hội thị trường | 01 | Indigo |
| 5 | Đối tượng người dùng & vai trò | 01 | Indigo |
| 6 | Phạm vi bàn giao (6 KPI) | 01 | Indigo |
| 7 | Divider 02 — Công nghệ & Kiến trúc | 02 | Emerald |
| 8 | **Stack công nghệ (4 layer)** ★ | 02 | Emerald |
| 9 | **Kiến trúc tổng thể 3-tier** ★ | 02 | Emerald |
| 10 | **Mô hình dữ liệu (36 model · 8 nhóm)** ★ | 02 | Emerald |
| 11 | **Xác thực & phân quyền (overview)** ★ | 02 | Emerald |
| 12 | Divider 03 — Hệ thống & Quy trình | 03 | Amber |
| 13 | Hành trình mua hàng (Customer Journey) | 03 | Amber |
| 14 | Quy trình đặt hàng (timeline + COD/VNPay) | 03 | Amber |
| 15 | Quy trình quản lý kho (GRN) | 03 | Amber |
| 16 | Quy trình đổi trả & hoàn tiền | 03 | Amber |
| 17 | Bảng điều khiển & Báo cáo | 03 | Amber |
| 18 | Divider 04 — Bàn giao & lộ trình | 04 | Rose |
| 19 | Cam kết minh bạch — Hạn chế & Roadmap | 04 | Rose |
| 20 | Q&A / Cảm ơn | Outro | Slate-900 + Indigo |

★ = 4 slide system design overview, mới so với v2.

---

## 5. Prompt (copy nguyên khối — paste-ready)

```prompt
ROLE: Bạn là chuyên gia thiết kế slide bàn giao sản phẩm phần mềm cho khách hàng doanh nghiệp. Bạn am hiểu phong cách trình bày SaaS hiện đại (Stripe, Linear, Vercel, Notion), biết cách cân bằng giữa giá trị sản phẩm và chiều sâu kỹ thuật ở mức overview cho stakeholder vừa là khách hàng vừa là người đánh giá kỹ thuật.

BỐI CẢNH: Đây là buổi bàn giao sản phẩm release v1.0 của Linea Jewelry — website thương mại điện tử bán phụ kiện trang sức online. Audience là khách hàng + giảng viên phản biện. Cần show được vừa giá trị sản phẩm, vừa overview system design (kiến trúc, công nghệ, mô hình dữ liệu, xác thực) ở mức đủ để khẳng định sản phẩm có chiều sâu kỹ thuật mà không sa đà vào code.

NGÔN NGỮ: Toàn bộ slide bằng tiếng Việt có dấu đầy đủ. KHÔNG xen kẽ tiếng Anh trừ các thuật ngữ kỹ thuật buộc giữ nguyên (React, Express, PostgreSQL, Prisma ORM, TypeScript, Tailwind, shadcn/ui, Zustand, JWT, REST, JSON, COD, VNPay, GRN, KPI, SKU, CSDL, SEO, CSV, PDF, XLSX, Q&A, UI, UX, SMTP, Cloudinary, Nodemailer, Neon). KHÔNG dùng emoji. KHÔNG viết tiếng Việt không dấu.

THIẾT KẾ TRỰC QUAN — bảng màu "Tech-startup Modern":
- Primary (tiêu đề H1, accent, KPI number, section 1 divider): Indigo #4F46E5
- Success (state OK / DELIVERED / PAID, section 2 divider): Emerald #10B981
- Warning (state PENDING / IN_PROGRESS, section 3 divider): Amber #F59E0B
- Danger (state CANCELLED / REFUND / REJECTED, section 4 divider): Rose #F43F5E
- Background slide thường: Slate-50 #F8FAFC (KHÔNG trắng tinh)
- Card background: White #FFFFFF
- Body text trên nền sáng: Slate-900 #0F172A
- Body text phụ / caption: Slate-600 #475569
- Border / divider line: Slate-200 #E2E8F0
- Slide 1 (bìa) và slide 20 (cảm ơn): nền Slate-900 #0F172A toàn slide, text trắng + accent Indigo

TYPOGRAPHY:
- Heading: "Inter" 600/700 (sans-serif modern). Fallback: "Space Grotesk", "Manrope".
- Body: "Inter" 400/500. Fallback: "Manrope", "System UI".
- KPI number: "Inter" 700, 56-72pt, màu Indigo.
- Tech chip / badge: "Inter" 500, 11pt, nền Slate-100, text Slate-700, bo góc 6px, padding 4px 8px.
- TUYỆT ĐỐI KHÔNG dùng font serif (Cormorant Garamond, Playfair Display, Garamond, Times New Roman, Lora).

ICON: chỉ dùng line-icon stroke 1.5px (Lucide hoặc Heroicons outline). Cho phép: layout-dashboard, server, database, shield-check, key, lock, users, shopping-bag, package, truck, credit-card, rotate-ccw, warehouse, bar-chart-3, settings, tag, gift, search, layers, sparkles, git-branch, alert-triangle, lightbulb, code-2, globe, mail, phone, file-text, trending-up, compass, star, check-circle, x-circle. KHÔNG icon filled, KHÔNG cartoony, KHÔNG emoji, KHÔNG icon hình nhẫn/đá quý/trang sức.

LAYOUT từng slide:
- 1 H1 + tối đa 5 bullet/element + 1 vùng visual.
- Padding lề 56-64px. Không slide nào "đầy chặt".
- Header sticky góc trái-trên (Inter 9pt, Slate-500), trừ slide 1 và 20: tên section đang ở. Ví dụ: "02 · Công nghệ & Kiến trúc".
- Footer 8pt mọi slide trừ 1 và 20: "Linea Jewelry • Bàn giao sản phẩm v1.0 • [page]/20".

KHÔNG ĐƯỢC LÀM (cực kỳ quan trọng):
- KHÔNG hiển thị code snippet, JSON sample, command terminal, SQL query, source file path (*.tsx, *.ts, schema.prisma), package.json, env variable.
- KHÔNG bullet quá 5 mục/slide.
- KHÔNG tạo slide có tiêu đề chứa các từ kỹ thuật sâu: "HMAC", "SHA512", "Bcrypt", "Token Rotation", "Reuse Detection", "Cache Strategy", "Index Optimization", "TypeScript Generics", "Prisma Migration", "Cloudinary Pipeline", "i18next Lazy Loading", "Eslint Config", "Vite Config", "Webpack", "LoC", "Code Statistics", "Sequence Diagram", "Class Diagram", "Use-Case Diagram", "ERD", "Schema Migration", "REST endpoint URL".
- CHO PHÉP trong body slide (chỉ ở Phần 2 system design): JWT (1 lần, slide 11), Prisma ORM (nhãn label slide 9), REST/JSON (nhãn label slide 9), tên model (User, Order, ...) trong group box slide 10.
- KHÔNG mock số liệu — chỉ dùng số đã cho trong từng slide.
- KHÔNG tự ý thêm/bớt slide. PHẢI sinh đúng 20 slide.
- KHÔNG dùng từ: "rubric", "CLO3", "điểm", "MSSV", "GVHD", "đồ án", "bảo vệ", "phản biện", "hội đồng".
- KHÔNG visual: ảnh AI tech generic, jewelry visual (nhẫn vàng, đá quý), emoji, cartoon icon.
- Speaker note tone: "Tui xin giới thiệu...", KHÔNG "Em xin trình bày..." / "Kính chào quý thầy cô".

CẤU TRÚC: Sinh đúng 20 slide theo thứ tự dưới đây, đánh số 1-20 liên tục. Mỗi slide có speaker note 2-4 câu, tone friendly handoff.

—————————————————————————————————————————————
SLIDE 1 — Bìa
—————————————————————————————————————————————
Nền: Slate-900 #0F172A toàn slide.
Bố cục 2 cột — text 55% trái, visual 45% phải.
Cột text (padding 64px):
- Eyebrow (Inter 500, 11pt, Slate-400, uppercase letter-spacing rộng): "PRODUCT HANDOFF · V1.0"
- Tiêu đề lớn (Inter 700, 56pt, Indigo #4F46E5): "Linea Jewelry"
- Phụ đề (Inter 500, 24pt, Slate-100): "Website bán phụ kiện nữ trang online"
- Đường kẻ ngang 2px Indigo dài 80px.
- Khối thông tin (Inter 400, 12pt, Slate-300, line-height 1.6):
  Sản phẩm: Linea Jewelry · v1.0
  Bàn giao bởi: Nguyễn Đạt Thống
  Cố vấn kỹ thuật: Th.S Vũ Văn Vinh
  Ngày bàn giao: 15 / 05 / 2026
Cột visual (45% phải): mockup browser flat illustration — khung trình duyệt minimalist hiển thị landing Linea, header + hero banner + 3 product card. Dùng khối hình chữ nhật bo góc fill Slate-700/Slate-800, accent line Indigo. KHÔNG ảnh thật, KHÔNG ảnh trang sức.
Speaker note: "Xin chào, tui xin giới thiệu phiên bản 1.0 của Linea Jewelry — website bán phụ kiện nữ trang online. Buổi này tui sẽ bàn giao sản phẩm theo 4 phần: tổng quan, công nghệ và kiến trúc, hệ thống và quy trình, cuối cùng là bàn giao và lộ trình. Dự kiến 18-20 phút."

—————————————————————————————————————————————
SLIDE 2 — Mục lục
—————————————————————————————————————————————
Tiêu đề (Inter 700, 32pt, Slate-900): "Nội dung bàn giao"
Phụ đề (Inter 400, 14pt, Slate-600): "Bốn phần · 18-20 phút · Q&A cuối buổi"
Bố cục: 4 card grid 2x2, mỗi card nền White, border 2px theo màu section, padding 24px, bo góc 12px, icon Lucide stroke 1.5 cỡ 28px:
Card 1 — viền Indigo, icon "layout-dashboard": "01 · Tổng quan đề tài" — Bối cảnh, người dùng, phạm vi bàn giao.
Card 2 — viền Emerald, icon "server": "02 · Công nghệ & Kiến trúc" — Stack, kiến trúc 3-tier, mô hình dữ liệu, xác thực.
Card 3 — viền Amber, icon "git-branch": "03 · Hệ thống & Quy trình" — Hành trình mua hàng, đặt hàng, kho, đổi trả, báo cáo.
Card 4 — viền Rose, icon "check-circle": "04 · Bàn giao & lộ trình" — Hạn chế minh bạch, roadmap mở rộng.
Speaker note: "Bốn phần được sắp theo thứ tự: bắt đầu từ bức tranh tổng, đi vào nền tảng công nghệ và kiến trúc, sau đó là các quy trình nghiệp vụ chính, và kết thúc bằng lộ trình tiếp theo. Phần Q&A cuối buổi."

—————————————————————————————————————————————
SLIDE 3 — Divider 01
—————————————————————————————————————————————
Nền: Slate-50.
Khối Indigo #4F46E5 chiếm 35% chiều rộng bên trái, full chiều cao, bo nhẹ.
Trên khối Indigo, căn giữa: số "01" (Inter 700, 120pt, trắng) + dưới "Tổng quan đề tài" (Inter 600, 28pt, trắng).
Phải 65%: Slate-50, đoạn ngắn (Inter 400, 18pt, Slate-600): "Bối cảnh, người dùng và phạm vi bàn giao của Linea Jewelry."
Footer: "Linea Jewelry • Bàn giao sản phẩm v1.0 • 3/20"
Speaker note: "Phần một — tổng quan. Tui sẽ trình bày bối cảnh, ai sẽ sử dụng và phạm vi bàn giao của v1.0."

—————————————————————————————————————————————
SLIDE 4 — Bối cảnh & cơ hội thị trường
—————————————————————————————————————————————
Header sticky: "01 · Tổng quan đề tài"
Tiêu đề (Inter 700, 28pt): "Bối cảnh & cơ hội thị trường"
Bố cục 3 card ngang, mỗi card nền White, border 1px Slate-200, padding 24px, bo góc 12px:
Card 1 — icon "trending-up" Indigo, tiêu đề (Inter 600, 16pt) "Thị trường":
Thị trường phụ kiện trang sức Việt Nam tăng trưởng mạnh; mua sắm online thành xu hướng chủ đạo của khách hàng trẻ.
Card 2 — icon "alert-triangle" Amber, tiêu đề "Vấn đề shop nhỏ":
Đa số shop trang sức nhỏ phụ thuộc Shopee và TikTok Shop, bị cắt phí sàn, mất quyền sở hữu dữ liệu khách hàng, khó xây thương hiệu riêng.
Card 3 — icon "lightbulb" Emerald, tiêu đề "Giải pháp Linea":
Website TMĐT đầy đủ chức năng, làm chủ trải nghiệm khách hàng từ khám phá, đặt hàng, thanh toán đến chăm sóc sau bán.
Footer: "4/20"
Speaker note: "Mục tiêu của Linea là giúp các shop trang sức nhỏ thoát khỏi sự phụ thuộc sàn TMĐT. Khi có website riêng, shop làm chủ thương hiệu, dữ liệu khách hàng và biên lợi nhuận."

—————————————————————————————————————————————
SLIDE 5 — Đối tượng người dùng & vai trò
—————————————————————————————————————————————
Header sticky: "01 · Tổng quan đề tài"
Tiêu đề: "Ba nhóm người dùng — Ba bài toán riêng"
Bố cục 3 persona card ngang, mỗi card nền White, border-top 4px (1 màu primary mỗi card), bo góc 12px, padding 24px:
Card 1 (border-top Indigo) — icon "users" Indigo, tên "Khách hàng (Customer)":
Cần: Tìm sản phẩm nhanh, mua tiện, theo dõi đơn rõ ràng.
Linea đáp ứng: Variant picker, guest checkout, theo dõi 5 trạng thái đơn, đổi trả 7 ngày.
Card 2 (border-top Emerald) — icon "settings" Emerald, tên "Nhân viên vận hành (Staff)":
Cần: Xử lý đơn hàng và nhập kho nhanh, ít thao tác lặp.
Linea đáp ứng: Bảng điều khiển đơn, phiếu GRN, duyệt đổi trả với ảnh chứng cứ.
Card 3 (border-top Amber) — icon "shield-check" Amber, tên "Quản trị viên (Admin)":
Cần: Nắm bức tranh kinh doanh, phân quyền nhân sự, xuất báo cáo.
Linea đáp ứng: Dashboard KPI, phân quyền 3 cấp, xuất báo cáo CSV/XLSX/PDF.
Footer: "5/20"
Speaker note: "Linea phục vụ 3 nhóm người dùng với 3 bài toán hoàn toàn khác nhau. Tui thiết kế phân quyền 3 cấp để mỗi nhóm chỉ thấy đúng phần họ cần."

—————————————————————————————————————————————
SLIDE 6 — Phạm vi bàn giao (KPI dashboard)
—————————————————————————————————————————————
Header sticky: "01 · Tổng quan đề tài"
Tiêu đề: "Phạm vi bàn giao v1.0"
Phụ đề (Inter 400, 14pt, Slate-600): "Những gì khách hàng nhận được trong phiên bản đầu tiên"
Bố cục: 6 KPI card grid 3x2, mỗi card nền White, border 1px Slate-200, padding 20px, bo góc 12px:
KPI 1 — số "11" (Inter 700, 56pt, Indigo), nhãn (Inter 500, 12pt, Slate-600): "Module nghiệp vụ"
KPI 2 — số "36" (Indigo 56pt), nhãn: "Model dữ liệu"
KPI 3 — số "55+" (Indigo 56pt), nhãn: "Trang giao diện"
KPI 4 — số "39 / 40" (Emerald 56pt), nhãn: "Kịch bản kiểm thử PASS"
KPI 5 — số "2" (Indigo 56pt), nhãn: "Phương thức thanh toán (COD + VNPay)"
KPI 6 — số "3" (Indigo 56pt), nhãn: "Loại voucher khuyến mãi"
Footer: "6/20"
Speaker note: "Sáu con số tóm tắt quy mô bàn giao v1.0. 11 module nghiệp vụ với 36 model dữ liệu, đã kiểm thử 40 kịch bản với tỷ lệ pass 97.5%. Hai phương thức thanh toán đã sẵn sàng cho khách hàng Việt Nam."

—————————————————————————————————————————————
SLIDE 7 — Divider 02
—————————————————————————————————————————————
Nền: Slate-50.
Khối Emerald #10B981 35% trái, số "02" (Inter 700, 120pt, trắng) + dòng "Công nghệ & Kiến trúc" (Inter 600, 28pt, trắng).
Phải 65%: đoạn ngắn (Inter 400, 18pt, Slate-600): "Nền tảng công nghệ, kiến trúc hệ thống, mô hình dữ liệu và cơ chế xác thực."
Footer: "7/20"
Speaker note: "Phần hai — công nghệ và kiến trúc. Tui sẽ overview stack, kiến trúc 3-tier, mô hình dữ liệu và xác thực ở mức để khách hàng và phản biện thấy được chiều sâu kỹ thuật."

—————————————————————————————————————————————
SLIDE 8 — Stack công nghệ
—————————————————————————————————————————————
Header sticky: "02 · Công nghệ & Kiến trúc"
Tiêu đề: "Stack công nghệ — Bốn tầng"
Bố cục 4 layer card xếp dọc, mỗi card nền White, border 1px Slate-200, bo góc 12px, padding 16px 24px, có icon Lucide stroke 1.5 cỡ 32px ở bên trái + tên layer + tech chips bên phải:
Card 1 — icon "layout-dashboard" Indigo, tên (Inter 600, 16pt) "Frontend":
Tech chips ngang: "React 18" · "TypeScript" · "Vite" · "Tailwind CSS" · "shadcn/ui" · "React Router" · "Zustand" · "React Query"
Card 2 — icon "server" Emerald, tên "Backend":
Tech chips: "Node.js" · "Express" · "TypeScript" · "Prisma ORM" · "jsonwebtoken" · "Multer"
Card 3 — icon "database" Amber, tên "Database":
Tech chips: "PostgreSQL" · "Neon (serverless hosting)"
Card 4 — icon "globe" Rose, tên "Dịch vụ tích hợp":
Tech chips: "Cloudinary (lưu ảnh)" · "VNPay (cổng thanh toán)" · "Nodemailer + Gmail SMTP (email)"
Footer caption (Inter 400, 11pt, Slate-600, in nghiêng): "TypeScript end-to-end giúp share type giữa frontend và backend — tránh bug do mismatch contract API."
Footer page: "8/20"
Speaker note: "Stack 4 tầng được tui chọn vì lý do thực tế: React + TypeScript là chuẩn hiện đại của frontend e-commerce. Prisma ORM giúp tui không phải viết SQL thủ công và quản lý migration tốt. PostgreSQL trên Neon là PaaS serverless, không cần tự quản DB server."

—————————————————————————————————————————————
SLIDE 9 — Kiến trúc tổng thể 3-tier
—————————————————————————————————————————————
Header sticky: "02 · Công nghệ & Kiến trúc"
Tiêu đề: "Kiến trúc tổng thể — Client-Server 3-tier"
Bố cục trung tâm: 3 hộp dọc nối bằng mũi tên 2 chiều (Indigo, stroke 2px), mỗi hộp căn giữa slide, nền White, border 2px Indigo, padding 20px 32px, bo góc 12px:
Hộp 1 — icon "layout-dashboard" Indigo cỡ 24px + tên (Inter 600, 18pt) "FRONTEND" + dòng phụ (Inter 400, 13pt, Slate-600): "React 18 · TypeScript · Vite · Tailwind · shadcn/ui"
Mũi tên 2 chiều dọc giữa Hộp 1-2, nhãn (Inter 500, 11pt, Slate-700) "REST / JSON" treo bên cạnh.
Hộp 2 — icon "server" Indigo + tên "BACKEND" + dòng phụ: "Node.js · Express · TypeScript"
Mũi tên 2 chiều dọc giữa Hộp 2-3, nhãn "Prisma ORM" treo bên cạnh.
Hộp 3 — icon "database" Indigo + tên "DATABASE" + dòng phụ: "PostgreSQL (Neon)"
Bên phải kiến trúc chính: 3 service box nhỏ hơn xếp dọc, mỗi box nền Slate-50, border 1px Slate-200, padding 12px, bo góc 8px, có mũi tên ngang Slate-400 chỉ vào Hộp 2 (Backend):
- icon "globe" + "Cloudinary" + "Lưu ảnh sản phẩm"
- icon "credit-card" + "VNPay" + "Cổng thanh toán"
- icon "mail" + "Nodemailer" + "Gửi email SMTP"
Footer caption (Inter 400, 11pt, Slate-600, in nghiêng): "Mô hình client-server cổ điển, không micro-service vì quy mô shop nhỏ không cần."
Footer page: "9/20"
Speaker note: "Tui chọn kiến trúc client-server cổ điển 3 tầng. Frontend giao tiếp Backend qua REST/JSON, Backend truy cập Database qua Prisma ORM. Ba dịch vụ tích hợp Cloudinary, VNPay, Nodemailer được gắn vào tầng Backend — tách biệt để dễ thay thế khi mở rộng."

—————————————————————————————————————————————
SLIDE 10 — Mô hình dữ liệu (36 model · 8 nhóm)
—————————————————————————————————————————————
Header sticky: "02 · Công nghệ & Kiến trúc"
Tiêu đề: "Mô hình dữ liệu — 36 model, 8 nhóm nghiệp vụ"
Phụ đề (Inter 400, 14pt, Slate-600): "Toàn bộ entity được phân nhóm theo bài toán nghiệp vụ — không phân theo kỹ thuật."
Bố cục 8 group box grid 4x2, mỗi box nền White, border 1px Slate-200, bo góc 10px, padding 14px, có icon Lucide stroke 1.5 cỡ 20px ở trên cùng + tên nhóm (Inter 600, 13pt) + list model (Inter 400, 11pt, Slate-700, dấu · phân cách):
Box 1 — icon "users" Indigo, "Người dùng & Tài khoản":
User · UserAddress · RefreshToken · PasswordResetToken · EmailVerificationToken
Box 2 — icon "tag" Emerald, "Sản phẩm & Phân loại":
Category · Material · Size · Product · ProductImage · ProductVariant · ProductVariantAttribute · Review
Box 3 — icon "shopping-bag" Amber, "Giỏ hàng & Yêu thích":
CartItem · WishlistItem
Box 4 — icon "package" Indigo, "Đơn hàng & Thanh toán":
Order · OrderItem · Payment · VNPayLog · OrderStatusHistory
Box 5 — icon "gift" Emerald, "Khuyến mãi":
Voucher · VoucherUsage · VoucherCategory · VoucherProduct
Box 6 — icon "rotate-ccw" Rose, "Đổi trả":
ReturnRequest · ReturnStatusHistory
Box 7 — icon "warehouse" Amber, "Kho hàng":
Supplier · InventoryTransaction · GoodsReceiptNote · GoodsReceiptNoteItem
Box 8 — icon "settings" Slate-600, "Hệ thống":
Banner · BlogPost · SystemSetting · AuditLog · Notification · EmailTemplate
Footer page: "10/20"
Speaker note: "36 model được phân thành 8 nhóm theo bài toán nghiệp vụ — không phân theo kỹ thuật. Cách phân nhóm này giúp khi mở rộng thêm tính năng mới, dễ xác định nhóm nào cần thêm bảng và bảng nào liên quan."

—————————————————————————————————————————————
SLIDE 11 — Xác thực & phân quyền (overview)
—————————————————————————————————————————————
Header sticky: "02 · Công nghệ & Kiến trúc"
Tiêu đề: "Xác thực & phân quyền"
Phụ đề (Inter 400, 14pt, Slate-600): "Cơ chế đảm bảo đúng người, đúng quyền — không sa đà nội bộ kỹ thuật."
PHẦN TRÊN (50% chiều cao slide) — Luồng xác thực 4 bước business-level:
4 box ngang nối bằng mũi tên Indigo (stroke 2px), mỗi box nền White, border 1px Slate-200, bo góc 10px, padding 14px, có icon Lucide stroke 1.5 cỡ 20px:
Box 1 — icon "key" Indigo, tiêu đề (Inter 600, 13pt) "1. Đăng nhập":
Khách gửi email + mật khẩu lên server.
Box 2 — icon "shield-check" Indigo, "2. Server xác thực":
Server kiểm tra mật khẩu và cấp phát token.
Box 3 — icon "lock" Emerald, "3. Cấp 2 token":
Access Token (15 phút) + Refresh Token (7 ngày, lưu DB).
Box 4 — icon "check-circle" Emerald, "4. Gọi API":
Khách gắn Access Token vào mỗi request; hết hạn thì dùng Refresh Token xin Access mới.
Caption nhỏ phía dưới luồng (Inter 400, 11pt, Slate-600, in nghiêng): "Sử dụng chuỗi xác thực JWT để giữ stateless — không phải tra DB mỗi request, nhưng vẫn có thể vô hiệu hoá phiên đăng nhập khi cần thông qua bảng Refresh Token."
PHẦN DƯỚI (50% chiều cao slide) — Ma trận phân quyền 3 vai trò × 5 nhóm chức năng:
Bảng grid 4 cột × 6 hàng (gồm 1 hàng header), nền White, border 1px Slate-200, bo góc 10px:
Header (Inter 600, 12pt, Slate-700, nền Slate-50): "Chức năng" | "Customer" | "Staff" | "Admin"
Hàng 1: "Mua hàng & đánh giá" | ✓ Indigo | ✓ Indigo | ✓ Indigo
Hàng 2: "Vận hành đơn hàng" | — | ✓ Emerald | ✓ Emerald
Hàng 3: "Nhập kho & GRN" | — | ✓ Emerald | ✓ Emerald
Hàng 4: "Duyệt sản phẩm" | — | — | ✓ Amber
Hàng 5: "Quản lý nhân sự & báo cáo" | — | — | ✓ Amber
Footer page: "11/20"
Speaker note: "Cơ chế xác thực dùng JWT — chuỗi xác thực phiên đăng nhập. Tui dùng 2 token cân bằng giữa tiện dụng và bảo mật: Access ngắn hạn 15 phút giảm rủi ro nếu lộ, Refresh Token lưu DB cho phép admin vô hiệu hoá phiên ngay lập tức khi cần. Phân quyền 3 vai trò theo nguyên tắc least-privilege — Staff không có quyền duyệt sản phẩm và quản lý nhân sự."

—————————————————————————————————————————————
SLIDE 12 — Divider 03
—————————————————————————————————————————————
Nền: Slate-50.
Khối Amber #F59E0B 35% trái, số "03" (120pt trắng) + "Hệ thống & Quy trình" (28pt trắng).
Phải 65%: "Các luồng nghiệp vụ chính của Linea — từ khách hàng đặt mua đến vận hành kho và đổi trả."
Footer: "12/20"
Speaker note: "Phần ba — hệ thống và quy trình. Tui đi qua 5 luồng nghiệp vụ chính: hành trình mua hàng, đặt hàng, kho, đổi trả, và báo cáo."

—————————————————————————————————————————————
SLIDE 13 — Hành trình mua hàng (Customer Journey)
—————————————————————————————————————————————
Header sticky: "03 · Hệ thống & Quy trình"
Tiêu đề: "Hành trình mua hàng — 5 bước, trung bình 3-5 phút"
Bố cục: timeline ngang 5 ô nối bằng mũi tên mảnh Slate-400, mỗi ô là khối vuông 140x140px nền White border 1px Slate-200 bo góc 12px:
Ô 1 (icon "compass" Indigo): "Khám phá" — Lướt danh mục, banner, gợi ý.
Ô 2 (icon "shopping-bag" Indigo): "Thêm vào giỏ" — Chọn biến thể, số lượng.
Ô 3 (icon "credit-card" Indigo): "Thanh toán" — 3 bước: địa chỉ → phương thức → xác nhận.
Ô 4 (icon "package" Indigo): "Theo dõi" — Trang chi tiết đơn + email cập nhật.
Ô 5 (icon "star" Indigo): "Đánh giá" — Sau khi nhận hàng, viết review có ảnh.
Footer caption (Inter 400, 12pt, Slate-600, in nghiêng): "Giỏ hàng persist localStorage — đóng tab vẫn không mất, mở lại tiếp tục."
Footer page: "13/20"
Speaker note: "Toàn bộ hành trình từ landing đến đặt hàng được tối ưu trong 3-5 phút. Giỏ hàng được lưu trên trình duyệt khách — dù khách đóng tab giữa chừng, mở lại vẫn không phải làm lại từ đầu."

—————————————————————————————————————————————
SLIDE 14 — Quy trình đặt hàng end-to-end
—————————————————————————————————————————————
Header sticky: "03 · Hệ thống & Quy trình"
Tiêu đề: "Quy trình đặt hàng từ khách đến giao thành công"
Bố cục TRÊN: timeline ngang 5 ô nối bằng mũi tên Indigo (stroke 2px), mỗi ô nền White border 1px Slate-200, bo góc 12px, padding 16px:
Ô 1 (Amber accent dot ở góc): "Khách đặt hàng" — Trạng thái PENDING.
Ô 2 (Indigo accent dot): "Admin xác nhận" — CONFIRMED.
Ô 3 (Indigo accent dot): "Đóng gói" — PACKAGING.
Ô 4 (Indigo accent dot): "Giao hàng" — SHIPPING.
Ô 5 (Emerald accent dot): "Giao thành công" — DELIVERED.
Bố cục DƯỚI: 2 callout card song song, nền Slate-50 border 1px Slate-200 bo góc 12px padding 16px:
Callout trái — icon "wallet" Amber + tiêu đề (Inter 600, 14pt, Amber) "COD — Thu tiền khi giao":
Đơn vào PENDING, admin xác nhận, khi giao thành công thanh toán tự động chuyển PAID.
Callout phải — icon "credit-card" Indigo + tiêu đề (Inter 600, 14pt, Indigo) "VNPay — Thanh toán trước":
Khách chuyển sang cổng VNPay, sau khi trả thành công đơn tự động vào CONFIRMED + Payment PAID qua callback có chữ ký số.
Footer page: "14/20"
Speaker note: "Cả 2 phương thức thanh toán đều đi qua cùng quy trình nghiệp vụ, chỉ khác điểm xác nhận thanh toán. COD tiền ghi nhận khi giao thành công; VNPay thanh toán xác nhận trước khi xử lý đơn — giảm rủi ro đơn ảo."

—————————————————————————————————————————————
SLIDE 15 — Quy trình quản lý kho (GRN)
—————————————————————————————————————————————
Header sticky: "03 · Hệ thống & Quy trình"
Tiêu đề: "Quản lý kho — Phiếu nhập GRN & 5 loại giao dịch"
Bố cục 2 cột:
Cột trái (45%) — flow 4 ô dọc nối bằng mũi tên Emerald (stroke 2px), mỗi ô nền White border 1px Slate-200 bo góc 12px padding 16px:
Ô 1 (Amber accent) — icon "file-text" + "Tạo DRAFT — chọn nhà cung cấp"
Ô 2 (Slate-50) — icon "package" + "Thêm sản phẩm + đơn giá nhập"
Ô 3 (Indigo accent) — icon "shield-check" + "Admin xác nhận → CONFIRMED"
Ô 4 (Emerald accent) — icon "check-circle" + "Tồn kho cộng tự động + ghi lịch sử"
Cột phải (55%) — bảng 5 hàng "5 loại giao dịch kho", nền White border 1px Slate-200 bo góc 10px:
Header (Inter 600 12pt, Slate-700, nền Slate-50): "Loại" | "Mô tả"
Hàng 1: "IMPORT" | "Nhập từ nhà cung cấp qua GRN"
Hàng 2: "EXPORT" | "Xuất kho thủ công"
Hàng 3: "ORDER_DEDUCT" | "Trừ tự động khi khách đặt hàng"
Hàng 4: "RETURN_ADD" | "Cộng lại khi khách đổi trả thành công"
Hàng 5: "ADJUSTMENT" | "Điều chỉnh thủ công kèm lý do"
Footer caption (Inter 400, 11pt, Slate-600, in nghiêng): "Cảnh báo tự động khi tồn kho dưới ngưỡng minStockLevel."
Footer page: "15/20"
Speaker note: "Mỗi lần kho thay đổi đều ghi 1 dòng InventoryTransaction với lý do, người thao tác và link tới đơn hàng — tạo audit trail truy vết được khi có khiếu nại. Khi tồn dưới mức tối thiểu, hệ thống tự bắn notification cho admin."

—————————————————————————————————————————————
SLIDE 16 — Quy trình đổi trả & hoàn tiền
—————————————————————————————————————————————
Header sticky: "03 · Hệ thống & Quy trình"
Tiêu đề: "Đổi trả & hoàn tiền — Luồng 4 trạng thái"
Bố cục TRÊN: state flow 4 ô ngang nối bằng mũi tên Rose (stroke 2px) + 1 nhánh phụ:
Luồng chính 4 ô (mỗi ô bo góc 12px padding 16px):
Ô 1 (Amber) — "PENDING — Khách yêu cầu"
Ô 2 (Indigo nhạt) — "APPROVED — Admin duyệt"
Ô 3 (Amber đậm) — "REFUND_PROCESSING — Hoàn tiền"
Ô 4 (Emerald) — "COMPLETED — Hoàn kho"
Nhánh phụ từ Ô 1: mũi tên dọc xuống Rose, ô "REJECTED — Từ chối" (Rose nhạt).
Bố cục DƯỚI: 4 bullet (Inter 500, 13pt) căn trái, mỗi bullet icon Lucide stroke 1.5:
- icon "calendar" + "Điều kiện xin trả: đơn DELIVERED + trong 7 ngày kể từ ngày giao."
- icon "image" + "Khách upload tối đa 5 ảnh chứng cứ lên Cloudinary."
- icon "wallet" + "3 phương thức hoàn: về phương thức gốc / store credit / chuyển khoản."
- icon "package" + "Hoàn kho chỉ thực hiện ở bước COMPLETED — tránh oversell khi hàng chưa thực sự về."
Footer page: "16/20"
Speaker note: "Tui chỉ hoàn kho ở bước cuối khi hoàn tiền thành công — vì duyệt mới chỉ là đồng ý nhận lại, hàng chưa thực sự về kho. Hoàn ngay lúc duyệt sẽ dẫn tới bán một sản phẩm chưa tồn tại trong kho, gây oversell."

—————————————————————————————————————————————
SLIDE 17 — Bảng điều khiển & Báo cáo
—————————————————————————————————————————————
Header sticky: "03 · Hệ thống & Quy trình"
Tiêu đề: "Bảng điều khiển admin & Báo cáo doanh thu"
Bố cục 2 cột — 60% trái là vùng wireframe mockup dashboard, 40% phải là bullet:
Vùng mockup (PLACEHOLDER caption "Wireframe dashboard admin"): thiết kế phẳng — 4 KPI card phía trên (Doanh thu hôm nay / Đơn mới / Khách mới / Cảnh báo tồn thấp), 1 line chart doanh thu 7 ngày (đường Indigo), 1 bar chart top 5 sản phẩm (cột Emerald). Dùng khối hình chữ nhật bo góc + đường nét đơn giản, KHÔNG ảnh thật, KHÔNG screenshot.
Bullet bên phải (5 mục):
- KPI real-time: doanh thu hôm nay, đơn mới, khách mới, tồn thấp.
- Biểu đồ doanh thu theo ngày / tháng / năm — so sánh kỳ trước.
- Top sản phẩm bán chạy + cảnh báo tồn thấp tự động.
- Audit log mọi hành động admin — truy vết thời điểm, IP, hành động.
- Xuất báo cáo CSV / XLSX / PDF cho kế toán.
Footer caption (Inter 400, 11pt, Slate-600, in nghiêng): "Báo cáo doanh thu dùng mốc thời gian giao thành công — không dùng thời điểm đặt hàng, tránh kê doanh thu chưa thực hiện."
Footer page: "17/20"
Speaker note: "Báo cáo doanh thu chỉ tính các đơn đã giao thành công, dùng thời điểm giao hàng làm mốc — đây là quy ước kế toán chuẩn để tránh kê doanh thu chưa thực hiện."

—————————————————————————————————————————————
SLIDE 18 — Divider 04
—————————————————————————————————————————————
Nền: Slate-50.
Khối Rose #F43F5E 35% trái, số "04" (120pt trắng) + "Bàn giao & lộ trình" (28pt trắng).
Phải 65%: "Sản phẩm v1.0 đã làm được gì, chưa làm được gì, và sẽ phát triển ra sao."
Footer: "18/20"
Speaker note: "Phần cuối — tui chia sẻ trung thực những gì v1.0 đã làm được, những gì còn chưa làm được, và lộ trình mở rộng tiếp theo."

—————————————————————————————————————————————
SLIDE 19 — Cam kết minh bạch — Hạn chế & Roadmap
—————————————————————————————————————————————
Header sticky: "04 · Bàn giao & lộ trình"
Tiêu đề: "Cam kết minh bạch — Hạn chế hiện tại & Roadmap mở rộng"
Phụ đề (Inter 400, 14pt, Slate-600): "Chủ động chia sẻ những gì v1.0 chưa làm được — đảm bảo kỳ vọng đúng với thực tế."
Bố cục: bảng 2 cột 5 hàng, mỗi hàng là 1 row card nền White border 1px Slate-200 bo góc 8px padding 14px:
Header bảng (Inter 600, 14pt): "Hạn chế hiện tại" (accent Rose) | "Roadmap mở rộng" (accent Emerald)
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
Footer page: "19/20"
Speaker note: "Tui chia sẻ minh bạch 5 hạn chế chính của v1.0. Cách tiếp cận này tui học từ release note của Linear và Notion — luôn nói rõ điều gì chưa làm được để khách hàng biết kỳ vọng. Cả 5 hạn chế đều có roadmap khắc phục rõ ràng."

—————————————————————————————————————————————
SLIDE 20 — Q&A / Cảm ơn
—————————————————————————————————————————————
Nền: Slate-900 #0F172A toàn slide.
Bố cục 2 cột — text 65% trái, liên hệ 35% phải.
Cột text (padding 64px):
- Eyebrow (Inter 500, 11pt, Slate-400, uppercase letter-spacing rộng): "THANK YOU"
- Dòng lớn (Inter 700, 48pt, trắng): "Cảm ơn bạn đã đồng hành"
- Dòng tiếp (Inter 700, 48pt, Indigo #4F46E5): "cùng Linea Jewelry."
- Đường kẻ ngang 2px Indigo dài 80px.
- Phụ đề (Inter 400, 16pt, Slate-300): "Sẵn sàng cho phần Q&A — mọi góp ý đều được trân trọng."
Cột liên hệ (Inter 400, 13pt, Slate-300, line-height 1.8):
- icon "mail" 16px + "hello@linea-jewelry.example"
- icon "phone" 16px + "Hotline · 1900 xxxx"
- icon "code-2" 16px + "github.com/linea-jewelry"
- icon "globe" 16px + "linea-jewelry.example"
Speaker note: "Buổi bàn giao đến đây tạm kết. Cảm ơn bạn đã dành thời gian xem qua sản phẩm. Tui xin được nghe câu hỏi và góp ý — mọi phản hồi đều giúp roadmap tiếp theo sát thực tế hơn."

—————————————————————————————————————————————
KẾT THÚC PROMPT
—————————————————————————————————————————————

KIỂM TRA CUỐI: đảm bảo deck có ĐÚNG 20 slide, đánh số 1-20 liên tục, mỗi slide có speaker note, không slide nào có tiêu đề chứa từ trong anti-list, palette chỉ dùng Indigo / Emerald / Amber / Rose / Slate, font sans-serif Inter, Phần 2 có đủ 4 slide system design overview (Stack · Kiến trúc · Mô hình dữ liệu · Xác thực).
```

---

## 6. Verification — sau khi Kimi sinh xong (checklist 9 mục)

Mở `.pptx` đã tải về trong PowerPoint, chạy lần lượt:

1. **Đếm slide:** đúng **20 slide**. Thiếu/thừa → regenerate hoặc xoá thủ công.
2. **Phần 2 đủ 4 slide system design:** slide 8 (Stack) · slide 9 (Kiến trúc 3-tier) · slide 10 (Mô hình dữ liệu) · slide 11 (Xác thực). Nếu Kimi gộp hoặc bỏ → regenerate.
3. **Kiểm bảng màu:** Slide 1 và 20 nền Slate-900. Section divider 01-04 lần lượt Indigo / Emerald / Amber / Rose. Click tiêu đề H1 → color picker phải trả về `#4F46E5`. Sai → vào **Design → Variants → Colors → Customize Colors** sửa Theme.
4. **Kiểm font:** heading sans-serif (Inter / Space Grotesk / Manrope), KHÔNG serif. Nếu sai → **View → Slide Master → Fonts** sửa.
5. **Kiểm anti-list tiêu đề:** không slide nào có tiêu đề chứa "HMAC", "SHA512", "Bcrypt", "Sequence Diagram", "Class Diagram", "Schema Migration", "TypeScript Generics", "Cloudinary Pipeline", "rubric", "CLO3", "MSSV", "GVHD", "đồ án", "bảo vệ".
6. **Slide 9 (Kiến trúc):** có 3 hộp dọc Frontend/Backend/Database + 3 service box bên cạnh + mũi tên label "REST/JSON" và "Prisma ORM". KHÔNG sequence diagram.
7. **Slide 10 (Mô hình dữ liệu):** 8 group box, mỗi box ghi tên 3-8 model — KHÔNG line nối model, KHÔNG field, KHÔNG ERD.
8. **Slide 11 (Xác thực):** 4 box ngang luồng business + matrix 4 cột (Chức năng/Customer/Staff/Admin) × 6 hàng. KHÔNG sequence diagram. Có thể nhắc JWT 1 lần ở body.
9. **Speaker note tone:** Mở **View → Notes Page**. Tone "Tui xin giới thiệu...", KHÔNG "Em xin trình bày...". Slide 20 nói "Cảm ơn bạn đã đồng hành", KHÔNG "Kính chào quý thầy cô".

**Bonus check con số:** slide 6 KPI phải có `11 / 36 / 55+ / 39/40 / 2 / 3`. Slide 10 tiêu đề phải có "36 model · 8 nhóm".

---

## 7. Phương án dự phòng

### Plan B — Chia 3 lượt sinh (primary fallback)
Nếu Kimi truncate ở 20 slide:
- **Lượt 1:** slide 1-6 (Phần mở đầu + Tổng quan) → `part1.pptx`.
- **Lượt 2:** slide 7-11 (Công nghệ & Kiến trúc — quan trọng nhất, đảm bảo 4 slide system design ra đúng) → `part2.pptx`.
- **Lượt 3:** slide 12-20 (Quy trình + Bàn giao + Cảm ơn) → `part3.pptx`.
Merge: mở `part1.pptx` → **Home → New Slide → Reuse Slides** chọn `part2.pptx`, `part3.pptx` → save `slide-handoff-v3-final.pptx`.

### Plan C — Đổi sang Gamma.app
Gamma nhận prompt tiếng Việt, layout SaaS tốt hơn Kimi. Paste cùng khối prompt mục 5 → theme Default tối giản → export `.pptx` → cleanup theo mục 6.

### Plan D — Template Slidesgo + tự fill
Vào `slidesgo.com`, tìm "SaaS", "Tech Startup", "Product Launch", "Modern Indigo". Tải template `.pptx`, tạo 20 trang, copy nội dung từng slide từ mục 5 vào. Mất 3-4 tiếng nhưng kiểm soát 100%.

### Plan E — Hybrid (đề xuất nếu Kimi cho cấu trúc OK nhưng visual xấu)
Dùng output Kimi làm bộ khung text + speaker note. Mở PowerPoint:
- Theme Colors về palette Tech-startup (mục 6 bước 3).
- Font về Inter (mục 6 bước 4).
- Slide 17 (dashboard mockup): thay placeholder bằng screenshot AdminDashboard chạy local.
- Slide 1 (mockup browser): thay bằng wireframe vẽ tay trong Figma export PNG.

---

## 8. Trim — đã giữ gì so với v1, đã thêm gì so với v2

| Slide | v1 (academic) | v2 (handoff) | v3 (file này) | Lý do |
|---|---|---|---|---|
| Stack công nghệ | Không có slide riêng | Không có | **Slide 8 — 4 layer card** | Khách hàng cần biết stack |
| Kiến trúc 3-tier | Slide 10 đầy đủ | Bỏ | **Slide 9 — overview 3 box + 3 service** | Defend được câu hỏi kiến trúc |
| Mô hình dữ liệu | Slide 11 có class diagram đầy đủ | Bỏ | **Slide 10 — 8 group box (KHÔNG field)** | Cho thấy scope DB mà không lộ chi tiết |
| Xác thực JWT | Slide 14 chi tiết sequence diagram + 4 luồng | Bỏ | **Slide 11 — 4 box business + matrix 3 role** | Đủ để defend mà không sa đà crypto |
| State machine 8 trạng thái | Slide 13 | Gộp vào slide 14 (timeline 5 trạng thái) | **Slide 14 — timeline 5 trạng thái + COD/VNPay callout** | Trạng thái quan trọng nhất giữ lại |
| 8 module rubric | Slide 15-22, mỗi module 1 slide đầy chi tiết | Gộp/bỏ | **Bỏ — gộp vào slide quy trình 13-17** | Khách hàng không cần xem module-by-module |
| Use-case diagram (3 actor × 30 UC) | Slide 6-8 | Bỏ | **Bỏ; thay bằng persona slide 5** | Persona dễ hiểu hơn |
| Tag điểm rubric | Có ở mỗi module slide | Bỏ | **Bỏ** | Khách không quan tâm rubric |
| Slide bìa | Champagne + ảnh trang sức | Slate-900 + mockup browser | **Giữ slate-900 + mockup browser** | Modern, không jewelry |
| Slide cảm ơn | "Kính cảm ơn quý thầy cô" | "Cảm ơn bạn đã đồng hành" | **Giữ** | Tone handoff |
| Anti-list | 12 mục strict | 20+ mục strict | **Nới slightly cho overview slide 8-11** | Cho phép JWT/Prisma label ở body |
| Số liệu KPI | "12/12 CLO3 4.75đ" | "11 module · 24 model · 55+ trang" | **"11 module · 36 model · 55+ trang"** | Số 36 chính xác theo schema.prisma hiện tại |
