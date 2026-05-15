# Học codebase Linea Jewelry — Giáo trình bảo vệ đồ án

> **Mục tiêu:** Trong 3 ngày (16-18/5/2026), giúp bạn đi từ "vibe coding 0 kiến thức" → tự tin trình bày và trả lời cố vấn vào sáng thứ Hai 19/5/2026.
>
> **Nguyên tắc:** Học để **NÓI ĐƯỢC**, không phải học để biết. Đọc xong mỗi file → đứng dậy nói lớn tiếng tóm tắt + tự trả lời 3 câu Q&A bất kỳ. Đọc thầm không tính.

---

## ⚠️ Critical Path — Nếu chỉ có 2 tiếng

Nếu sát giờ và chỉ kịp đọc 8 file quan trọng nhất, theo thứ tự:

| # | File | Mục đích |
|---|------|----------|
| 1 | [`01b-kich-ban-trinh-bay.md`](./01b-kich-ban-trinh-bay.md) | **Học thuộc** kịch bản 5 phút mở đầu — quan trọng nhất |
| 2 | [`00-tong-quan-du-an.md`](./00-tong-quan-du-an.md) | Trả lời "Giới thiệu kiến trúc project em" |
| 3 | [`30-auth-jwt-flow.md`](./30-auth-jwt-flow.md) | Auth — chắc chắn được hỏi |
| 4 | [`12-state-zustand-react-query.md`](./12-state-zustand-react-query.md) | State management — chắc chắn được hỏi |
| 5 | [`22-database-prisma-schema.md`](./22-database-prisma-schema.md) | Database — chắc chắn được hỏi |
| 6 | [`51-order-transaction.md`](./51-order-transaction.md) | Luồng đặt hàng — chắc chắn được hỏi |
| 7 | [`60-vnpay-flow.md`](./60-vnpay-flow.md) | Thanh toán — chắc chắn được hỏi |
| 8 | [`99-qa-co-van-tong-hop.md`](./99-qa-co-van-tong-hop.md) | Đọc lướt 50 câu Q&A |

---

## 📅 Lịch học 3 ngày

```
┌─────────────────────────────────────────────────────────────────────┐
│  T6 16/5/2026 — Ngày 1: Foundation                                 │
├─────────────────────────────────────────────────────────────────────┤
│  Sáng (3-4h)   │  00 → 01 → 01b (học thuộc kịch bản)              │
│  Chiều (3-4h)  │  10 → 11 → 12                                     │
│  Tối (2-3h)    │  13 → 30 (auth — đọc kỹ, làm Q&A 2 lần)          │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│  T7 17/5/2026 — Ngày 2: Backend + Business Flows                   │
├─────────────────────────────────────────────────────────────────────┤
│  Sáng (3-4h)   │  20 → 21 → 22 (Prisma — đọc kỹ + vẽ ERD)         │
│  Chiều (3-4h)  │  40 → 41 → 50 → 51 (order flow — đọc kỹ)         │
│  Tối (2-3h)    │  60 (VNPay) → 70 (admin/audit)                    │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│  CN 18/5/2026 — Ngày 3: Q&A + Rehearsal                            │
├─────────────────────────────────────────────────────────────────────┤
│  Sáng (3-4h)   │  99 (đọc kỹ Q&A) + mock 1 mình lớn tiếng          │
│  Chiều (3-4h)  │  Mock trước gương + nhờ bạn/người nhà hỏi         │
│  Tối           │  NGHỈ NGƠI, KHÔNG HỌC THÊM, ngủ sớm               │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│  T2 19/5/2026 sáng — Buổi họp                                       │
├─────────────────────────────────────────────────────────────────────┤
│  Trước họp 1h  │  Đọc lại 01b-kich-ban-trinh-bay.md 2 lần          │
│                │  Mở sẵn các file source trong VS Code              │
│                │  Uống nước, hít thở sâu, KHÔNG học gì mới          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 📚 Danh mục đầy đủ 21 file

| Module | File | Chủ đề | Ưu tiên |
|--------|------|--------|---------|
| **0. Bắt đầu** | [`00-tong-quan-du-an.md`](./00-tong-quan-du-an.md) | Tổng quan project, tech stack, lý do chọn công nghệ | **CAO** |
| | [`01-cau-truc-thu-muc.md`](./01-cau-truc-thu-muc.md) | Walkthrough thư mục frontend + backend | **CAO** |
| | [`01b-kich-ban-trinh-bay.md`](./01b-kich-ban-trinh-bay.md) | **Kịch bản nói** — học thuộc 5 phút mở đầu + 10 phút walkthrough | **TỐI QUAN TRỌNG** |
| | [`02-cach-chay-local.md`](./02-cach-chay-local.md) | Setup local dev, env vars | TB |
| **1. Frontend** | [`10-frontend-react-vite.md`](./10-frontend-react-vite.md) | React 18, Vite, TS, JSX, Hook | **CAO** |
| | [`11-routing-va-pages.md`](./11-routing-va-pages.md) | React Router v6, route guards | **CAO** |
| | [`12-state-zustand-react-query.md`](./12-state-zustand-react-query.md) | Zustand + React Query | **CAO** |
| | [`13-api-service-axios.md`](./13-api-service-axios.md) | apiClient + JWT refresh interceptor | **CAO** |
| | [`14-forms-validation.md`](./14-forms-validation.md) | React Hook Form + Zod | TB |
| | [`15-styling-tailwind-shadcn.md`](./15-styling-tailwind-shadcn.md) | Tailwind + shadcn/ui | Thấp |
| **2. Backend** | [`20-backend-express-typescript.md`](./20-backend-express-typescript.md) | Express + middleware chain | **CAO** |
| | [`21-routes-controllers-services.md`](./21-routes-controllers-services.md) | Pattern 3 lớp | **CAO** |
| | [`22-database-prisma-schema.md`](./22-database-prisma-schema.md) | Prisma + 36 models | **CAO** |
| | [`23-validation-errors.md`](./23-validation-errors.md) | Zod + ApiError + errorHandler | TB |
| **3. Auth** | [`30-auth-jwt-flow.md`](./30-auth-jwt-flow.md) | Toàn bộ flow auth JWT | **CAO** |
| **4. Catalog** | [`40-products-categories.md`](./40-products-categories.md) | Product, Variant, Material, Category | **CAO** |
| | [`41-product-listing-filter.md`](./41-product-listing-filter.md) | Listing + URL filter + ACTIVE rule | **CAO** |
| **5. Cart+Order** | [`50-cart-checkout.md`](./50-cart-checkout.md) | Cart Zustand + Checkout form | **CAO** |
| | [`51-order-transaction.md`](./51-order-transaction.md) | createOrder transaction | **CAO** |
| **6. Payment** | [`60-vnpay-flow.md`](./60-vnpay-flow.md) | VNPay IPN + return + signature | **CAO** |
| **7. Admin** | [`70-admin-rbac-audit.md`](./70-admin-rbac-audit.md) | RBAC + audit log + GRN + return | TB |
| **8. Bảo vệ** | [`99-qa-co-van-tong-hop.md`](./99-qa-co-van-tong-hop.md) | 50 câu Q&A tổng hợp | **TỐI QUAN TRỌNG** |

---

## 🎯 Quy tắc trả lời cố vấn (áp dụng mọi câu)

Mọi câu trả lời Q&A nên kết thúc bằng **1 dòng so sánh thực tế** với Shopee/Tiki/Shopify/Lazada khi áp dụng được. Ví dụ:

> **Hỏi:** "Cart sao lưu ở client?"
>
> **Đáp:**
> 1. Cart là dữ liệu cá nhân tạm thời — lưu DB tốn tài nguyên.
> 2. Em dùng Zustand + `persist` middleware để cart tự lưu vào `localStorage`, tồn tại qua refresh.
> 3. Khi user login, hook `useCartSync` merge cart local với server (table `CartItem`).
> 4. **So sánh thực tế:** Shopee cũng lưu cart guest ở `localStorage`, chỉ sync server khi login — y hệt cách em làm.

Nguyên tắc này giúp cố vấn thấy bạn **biết hệ thống thực tế hoạt động ra sao**, không chỉ học vẹt code.

---

## 🛠️ Cách dùng tài liệu này hiệu quả

### Trong mỗi file học, các phần:

1. **5 phút hiểu nhanh (TL;DR)** — Đọc trước, để có overview
2. **Sơ đồ wireframe** — ASCII diagram của workflow/UI
3. **Đọc code line-by-line** — Phần dài nhất, có annotation tiếng Việt
4. **Tóm tắt 3 ý chính** — Mỗi section
5. **Q&A cố vấn** — 10-15 câu kèm đáp án mẫu

### Phương pháp đọc:

```
┌────────────────────────────────────────────────────────────┐
│  BƯỚC 1: Đọc TL;DR + xem wireframe (5 phút)               │
│         ↓                                                  │
│  BƯỚC 2: Đọc code annotation chậm rãi (20-40 phút)        │
│         ↓                                                  │
│  BƯỚC 3: GẤP file lại                                      │
│         ↓                                                  │
│  BƯỚC 4: Đứng dậy, nói lớn tiếng tóm tắt (3-5 phút)       │
│         ↓                                                  │
│  BƯỚC 5: Tự hỏi 3 câu Q&A bất kỳ, trả lời ra giấy         │
│         ↓                                                  │
│  BƯỚC 6: So với đáp án mẫu — nếu trả lời sai, đọc lại    │
└────────────────────────────────────────────────────────────┘
```

### ❌ Cách đọc SAI:
- Đọc thầm rồi qua file kế — kiến thức không vào não
- Học thuộc từng dòng code — không kịp nhớ và cố vấn không hỏi vậy
- Bỏ Q&A — đây mới là phần dùng được trong buổi họp

### ✅ Cách đọc ĐÚNG:
- Nói lớn tiếng giải thích code cho 1 "người vô hình" (giả vờ là cố vấn)
- Tự tạo flashcard 3-5 câu Q&A khó nhất / file
- Ngày 3 mock 1 mình ít nhất 2 lần đầy đủ 15 phút trình bày

---

## 📌 Quy ước trong tài liệu

| Biểu tượng | Ý nghĩa |
|------------|---------|
| 👉 | Chú thích quan trọng — phải hiểu |
| 🔑 | Concept then chốt — cố vấn có thể hỏi |
| ⚠️ | Cảnh báo / điểm dễ nhầm |
| 💡 | Mẹo / cách giải thích cho cố vấn |
| 📁 | File path tham chiếu |
| 🆚 | So sánh với hệ thống thực tế (Shopee/Tiki/...) |

---

## 🔗 Các tài liệu phụ trợ khác trong repo

Repo của bạn có sẵn nhiều tài liệu phân tích cũ (trong `docs/`). Nếu cần đào sâu thêm:

- `docs/auth-system.md` — Phân tích chi tiết auth (cũ, có thể stale)
- `docs/VNPay-Integration-Workflow.md` — Workflow VNPay chi tiết
- `docs/database-schema-analysis.md` — Schema analysis
- `docs/business-logic-toan-bo-he-thong.md` — Business logic tổng thể
- `docs/defense-prep.md` — Prep cho buổi bảo vệ (cũ, 63KB — đọc tham khảo)

**Nhưng:** Các file trong `docs/hoc-tap-codebase/` này là phiên bản **đã được tinh chỉnh cho việc HỌC NHANH trong 3 ngày**. Đọc các file ở đây trước.

---

Chúc bạn vượt qua buổi bảo vệ thứ Hai một cách thoải mái và tự tin! 💪

— Tài liệu được sinh ngày 2026-05-15 cho buổi bảo vệ 2026-05-18
