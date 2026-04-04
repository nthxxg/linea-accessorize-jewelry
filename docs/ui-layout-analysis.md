# Linea Jewelry — UI Layout Analysis & GUI Testing Checklist

> **Ngày tạo:** 2026-04-04  
> **Mục đích:** Tài liệu phân tích toàn bộ giao diện người dùng (UI), liệt kê các lỗi layout, và hướng dẫn kiểm thử thủ công (manual GUI testing).

---

## Hướng dẫn kiểm thử

### Viewport cần test
| Tên | Width | Thiết bị đại diện |
|-----|-------|--------------------|
| Small phone | 320px | iPhone SE |
| Standard phone | 375px | iPhone 12/13/14 |
| Tablet | 768px | iPad |
| Small desktop | 1024px | iPad landscape / Laptop nhỏ |
| Desktop | 1440px | Màn hình tiêu chuẩn |

### Cách test trên Chrome DevTools
1. Mở trang web → F12 → Click icon "Toggle device toolbar" (hoặc Ctrl+Shift+M)
2. Chọn "Responsive" → nhập width cần test
3. Kiểm tra cả **Light mode** và **Dark mode** (toggle ở header)

---

## 1. Trang Chủ (`/`)

### Các section cần kiểm tra
- LargeHero (banner lớn)
- FiftyFiftySection (2 bộ sưu tập song song)
- ProductCarousel (carousel sản phẩm nổi bật)
- CollectionShowcase (showcase bộ sưu tập)
- TrustSignals (cam kết/chính sách)
- EditorialSection (nội dung editorial)
- NewsletterSection (đăng ký email)

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 1.1 | LargeHero hiển thị full-width, text không bị cắt | 320px–1440px | Hero chiếm 80vh, text nằm ở góc dưới trái, gradient overlay rõ ràng | ☐ |
| 1.2 | FiftyFiftySection — 2 cột ảnh | 320px | 2 cột vẫn hiển thị, text bên dưới ảnh đọc được (không quá nhỏ) | ☐ |
| 1.3 | FiftyFiftySection — aspect ratio | 375px vs 768px | Mobile: aspect 4/5 (dọc hơn), Desktop: aspect square | ☐ |
| 1.4 | ProductCarousel — swipe trên mobile | 320px–375px | Swipe trái/phải hoạt động mượt, hiển thị 2 sản phẩm | ☐ |
| 1.5 | ProductCarousel — mũi tên điều hướng | 768px+ | Mũi tên prev/next hiện ra khi hover | ☐ |
| 1.6 | TrustSignals — grid layout | 320px vs 768px | Mobile: 2 cột, Desktop: 4 cột | ☐ |
| 1.7 | NewsletterSection — form email | 320px–375px | Input + button không bị tràn, nằm trong container | ☐ |
| 1.8 | Khoảng cách giữa các section | Tất cả | Không có section nào dính sát nhau hoặc cách quá xa | ☐ |

---

## 2. Shopping Bag (Giỏ hàng mini — slide từ phải)

**File:** `src/components/header/ShoppingBag.tsx`

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 2.1 | **Panel tràn trên mobile** | **CRITICAL** | Panel có width cố định `w-96` (384px). Trên điện thoại 360px, panel rộng hơn màn hình → bị cắt bên trái. |
| 2.2 | Không có swipe-to-close | LOW | Trên mobile, người dùng mong đợi vuốt sang phải để đóng panel. Hiện chỉ có nút X và click backdrop. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 2.1 | Mở giỏ hàng mini (click icon giỏ hàng ở header) | 320px | Panel chiếm full width màn hình, không bị tràn | ☐ |
| 2.2 | Mở giỏ hàng mini | 375px | Panel chiếm full width hoặc vừa màn hình | ☐ |
| 2.3 | Mở giỏ hàng mini | 768px+ | Panel rộng 384px (w-96), slide từ phải | ☐ |
| 2.4 | Thêm nhiều sản phẩm vào giỏ → scroll | 375px | Danh sách sản phẩm scroll được, subtotal và nút checkout luôn ở dưới | ☐ |
| 2.5 | Click backdrop (vùng tối bên trái) | Tất cả | Panel đóng lại | ☐ |
| 2.6 | Nút tăng/giảm số lượng | 375px | Nút đủ lớn để bấm, số lượng cập nhật đúng | ☐ |

---

## 3. Trang Giỏ Hàng (`/gio-hang`)

**File:** `src/pages/Cart.tsx`

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 3.1 | **Màu hardcoded `#9CBCC9` và `#FAFAFA`** | **HIGH** | Giá tiền dùng màu `#9CBCC9`, nền dùng `#FAFAFA` — không thay đổi theo dark mode. Khi bật dark mode, nền vẫn sáng và màu giá không contrast đủ. |
| 3.2 | Nút tăng/giảm số lượng nhỏ (`w-7 h-7` = 28px) | LOW | Dưới tiêu chuẩn touch target 44px cho mobile. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 3.1 | Layout cart items + order summary | 320px–375px | 1 cột: items trên, summary dưới | ☐ |
| 3.2 | Layout cart items + order summary | 1024px+ | 2 cột: items bên trái (2/3), summary bên phải (1/3) | ☐ |
| 3.3 | **Dark mode** — màu nền trang | Tất cả | Nền phải chuyển sang tối (không giữ `#FAFAFA` sáng) | ☐ |
| 3.4 | **Dark mode** — màu giá tiền | Tất cả | Giá tiền phải readable trên nền tối (không dùng `#9CBCC9` cố định) | ☐ |
| 3.5 | Nhập mã voucher + áp dụng | 375px | Input và button không bị tràn, layout đẹp | ☐ |
| 3.6 | Giỏ hàng trống | 375px | Hiện thông báo trống, có link quay lại mua sắm | ☐ |
| 3.7 | Order summary sticky khi scroll | 1024px+ | Summary dính ở bên phải khi scroll danh sách items dài | ☐ |

---

## 4. Trang Thanh Toán (`/thanh-toan`)

**File:** `src/pages/Checkout.tsx`

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 4.1 | **Sticky sidebar bị che bởi header** | **MEDIUM** | Order summary dùng `sticky top-6` (24px từ top). Header sticky chiếm 64px → summary bị header đè lên khi scroll. Cần `sticky top-20` hoặc tương đương. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 4.1 | Form checkout hiển thị đầy đủ các section | 375px | Tất cả section (thông tin KH, địa chỉ, vận chuyển, thanh toán) stack dọc | ☐ |
| 4.2 | Order summary position | 1024px+ | Summary nằm bên phải, sticky khi scroll | ☐ |
| 4.3 | **Scroll dài → summary bị header đè?** | 1024px+ | Summary phải nằm DƯỚi header khi sticky (không bị overlap) | ☐ |
| 4.4 | Radio buttons (shipping/payment method) | 375px | Các option đủ rộng để đọc, radio button dễ bấm | ☐ |
| 4.5 | Checkout header — nút quay lại | 320px | Icon back hiện, text "Quay lại" ẩn trên mobile | ☐ |
| 4.6 | Thanh toán thành công | 375px | Icon check animation, thông tin đơn hàng rõ ràng | ☐ |

---

## 5. Trang Chi Tiết Sản Phẩm (`/san-pham/:productId`)

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 5.1 | Image gallery — swipe trên mobile | 320px–375px | Swipe ảnh hoạt động, dot indicators hiện đúng vị trí | ☐ |
| 5.2 | Image gallery — thumbnail strip desktop | 1024px+ | Thumbnails bên trái, ảnh chính bên phải | ☐ |
| 5.3 | Tên sản phẩm font size | 320px vs 768px | Mobile: text-sm (14px) → kiểm tra có quá nhỏ không | ☐ |
| 5.4 | Chọn material (chất liệu) | 375px | Buttons wrap đẹp, color dot nhìn rõ | ☐ |
| 5.5 | Chọn size | 375px | Buttons wrap đẹp, disabled size có line-through rõ ràng | ☐ |
| 5.6 | Nút "Thêm vào giỏ" | 375px | Full-width, đủ cao (h-12), text rõ ràng | ☐ |
| 5.7 | Accordion mô tả/chi tiết/đánh giá | 375px | Mở/đóng mượt, nội dung không bị cắt | ☐ |
| 5.8 | Sản phẩm liên quan — grid | 320px vs 1024px | Mobile: 2 cột, Desktop: 4 cột | ☐ |
| 5.9 | ProductInfo sticky trên desktop | 1024px+ | Phần info dính khi scroll ảnh gallery | ☐ |

---

## 6. Trang Danh Mục / Tìm Kiếm (`/danh-muc/:category`, `/tim-kiem`)

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 6.1 | **Filter panel Sheet quá rộng trên mobile nhỏ** | **HIGH** | Sheet filter dùng `w-80` (320px). Trên điện thoại 320px, panel chiếm 100% màn hình không có padding. |
| 6.2 | Tên sản phẩm dài không truncate | MEDIUM | Tên dài wrap nhiều dòng → card height không đều trong grid. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 6.1 | Product grid layout | 320px | 2 cột, gap hợp lý | ☐ |
| 6.2 | Product grid layout | 768px | 3 cột | ☐ |
| 6.3 | Product grid layout | 1024px+ | 4 cột | ☐ |
| 6.4 | **Mở filter panel (nút "Bộ lọc")** | 320px | Panel không chiếm full width, có padding 2 bên | ☐ |
| 6.5 | Filter panel content | 375px | Checkboxes, price range đọc được, scroll nếu dài | ☐ |
| 6.6 | Sort dropdown | 375px | Dropdown mở đúng vị trí, không bị cắt | ☐ |
| 6.7 | **Tên sản phẩm dài** | Tất cả | Tên sản phẩm giới hạn tối đa 2 dòng (line-clamp) | ☐ |
| 6.8 | Pagination | 375px | Nút prev/next và số trang đọc được, bấm được | ☐ |
| 6.9 | Search autocomplete dropdown | 375px | Kết quả tìm kiếm không quá cao, scroll được | ☐ |

---

## 7. Header & Navigation

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 7.1 | Dropdown images overflow trên tablet | MEDIUM | Ảnh trong mega-dropdown có kích thước cố định 400×280px. Trên viewport 1024px, 2 ảnh + menu có thể tràn. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 7.1 | Mobile menu (hamburger) | 320px–375px | Menu mở full-width, scroll nếu nhiều items | ☐ |
| 7.2 | Desktop navigation | 1024px+ | Nav items nằm ngang, logo ở giữa | ☐ |
| 7.3 | **Mega-dropdown (hover vào category)** | 1024px | Menu + ảnh không bị tràn khỏi viewport | ☐ |
| 7.4 | Mega-dropdown | 1440px | Ảnh hiển thị đẹp bên phải menu items | ☐ |
| 7.5 | Logo centering | 1024px | Logo không overlap với nav items | ☐ |
| 7.6 | User menu dropdown | 375px vs 1024px | Dropdown không bị cắt ở cạnh phải viewport | ☐ |
| 7.7 | Search overlay | 375px | Search input full-width, kết quả hiện đúng | ☐ |
| 7.8 | Cart icon badge (số lượng) | 375px | Badge hiển thị số, không bị cắt | ☐ |
| 7.9 | Header sticky khi scroll | Tất cả | Header dính ở top khi scroll xuống | ☐ |

---

## 8. Footer

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 8.1 | **Màu nền hardcoded `#e2e2e2`** | **HIGH** | Dùng inline style, không đổi theo dark mode. Footer luôn sáng dù bật dark mode. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 8.1 | Footer layout | 320px–375px | 1 cột: brand info trên, links dưới | ☐ |
| 8.2 | Footer layout | 1024px+ | 2 cột: brand bên trái, links 3 cột bên phải | ☐ |
| 8.3 | **Dark mode** — màu nền footer | Tất cả | Nền footer phải chuyển sang tối (không giữ #e2e2e2) | ☐ |
| 8.4 | Social media icons | 375px | Icons đủ lớn để bấm, hover effect hoạt động | ☐ |
| 8.5 | Footer links hoạt động | Tất cả | Click từng link → navigate đúng trang | ☐ |

---

## 9. Trang About (`/about/*`)

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 9.1 | Layout không nhất quán giữa các trang | MEDIUM | OurStory, Sustainability dùng sidebar layout. FAQ, ShoppingGuide dùng `max-w-7xl mx-auto` — pattern hoàn toàn khác. |
| 9.2 | ImageTextBlock chiều cao cố định 800px | MEDIUM | Ảnh bị lock 800px trên desktop nhỏ (1024px height) → có thể overflow. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 9.1 | Sidebar navigation | 1024px+ | Sidebar hiện bên trái, content bên phải | ☐ |
| 9.2 | Sidebar navigation | 375px | Sidebar ẩn, chỉ hiện content full-width | ☐ |
| 9.3 | Navigate giữa các trang about | 1024px+ | Tất cả trang about có layout tương tự (sidebar + content) | ☐ |
| 9.4 | **FAQ page layout** | 1024px+ | So sánh với OurStory — có khác biệt layout không? | ☐ |
| 9.5 | **ShoppingGuide layout** | 1024px+ | So sánh với OurStory — có khác biệt layout không? | ☐ |
| 9.6 | ImageTextBlock trên desktop nhỏ | 1024px (height ~700px) | Ảnh không bị cắt hoặc tràn khỏi viewport | ☐ |
| 9.7 | Size Guide — bảng kích thước | 375px | Bảng scroll ngang được, dữ liệu đọc được | ☐ |
| 9.8 | Store Locator — bản đồ | 375px | Bản đồ hiển thị đúng, markers rõ ràng | ☐ |

---

## 10. Trang Tài Khoản (`/tai-khoan/*`)

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 10.1 | Dashboard — stats grid | 375px | 3 KPI cards stack hoặc scroll đẹp | ☐ |
| 10.2 | Dashboard — recent orders | 375px | Card view (không phải table) trên mobile | ☐ |
| 10.3 | Edit profile form | 375px | Form fields full-width, avatar upload hoạt động | ☐ |
| 10.4 | Manage addresses — card grid | 375px vs 768px | Mobile: 1 cột, Tablet: 2 cột | ☐ |
| 10.5 | Order history — table vs cards | 375px vs 768px+ | Mobile: cards, Desktop: table | ☐ |
| 10.6 | Order detail — delivery timeline | 375px | Timeline vertical, các bước rõ ràng | ☐ |
| 10.7 | Account sidebar | 1024px+ | Sidebar cố định bên trái | ☐ |
| 10.8 | Account sidebar | 375px | Ẩn hoặc collapsible | ☐ |

---

## 11. Blog (`/bai-viet`, `/bai-viet/:slug`)

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 11.1 | Blog hero section | 375px | Title + subtitle centered, padding đẹp | ☐ |
| 11.2 | Category filter buttons | 375px | Buttons wrap xuống dòng đẹp | ☐ |
| 11.3 | Featured article | 375px vs 1024px | Mobile: stack dọc, Desktop: 3/5 + 2/5 ngang | ☐ |
| 11.4 | Article grid | 375px vs 1024px | Mobile: 1 cột, Desktop: 3 cột | ☐ |
| 11.5 | Blog detail — reading width | 1440px | Content max-w-4xl centered, dễ đọc | ☐ |
| 11.6 | Blog detail — images | 375px | Ảnh full-width, rounded corners | ☐ |

---

## 12. Các trang khác

### Compare (`/so-sanh`)

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 12.1 | Comparison table | 375px | Scroll ngang hoạt động, có indicator cho biết còn content | ☐ |
| 12.2 | Add product dialog | 375px | Search hoạt động, product list scrollable | ☐ |

### Notifications (`/thong-bao`)

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 12.3 | Notification list | 375px | Cards full-width, icon + text layout đẹp | ☐ |
| 12.4 | Tabs (All/Unread/Orders/...) | 375px | Tabs scroll hoặc wrap đẹp | ☐ |

### Wishlist (`/yeu-thich`)

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 12.5 | Wishlist grid | 375px vs 768px | Mobile: 2 cột, Desktop: 4 cột | ☐ |
| 12.6 | Empty state | 375px | Centered icon + message | ☐ |

### Auth pages (`/dang-nhap`, `/dang-ky`)

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 12.7 | Login form | 375px | Centered card, inputs full-width | ☐ |
| 12.8 | Register form | 375px | Tương tự login, thêm fields cũng nằm gọn | ☐ |

### Order Confirmation (`/xac-nhan-don-hang/:orderId`)

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 12.9 | Success animation | 375px | Checkmark animation smooth | ☐ |
| 12.10 | Order details layout | 375px vs 1024px | Mobile: stack, Desktop: 2 cột | ☐ |
| 12.11 | **Dark mode** — hardcoded colors | Tất cả | Tương tự Cart — `#9CBCC9` và `#FAFAFA` cần kiểm tra | ☐ |

---

## 13. Dialogs & Modals (kiểm tra xuyên suốt)

### Lỗi đã phát hiện

| # | Lỗi | Mức độ | Mô tả |
|---|-----|--------|-------|
| 13.1 | **ReportReviewDialog dùng `rounded-2xl`** | **HIGH** | Tất cả dialog khác dùng `rounded-none`. Dialog này trông như thuộc ứng dụng khác. |

### Checklist kiểm thử

| # | Mục kiểm tra | Viewport | Kết quả mong đợi | Pass/Fail |
|---|-------------|----------|-------------------|-----------|
| 13.1 | Review product dialog | 375px | Dialog vừa màn hình, star rating dễ bấm | ☐ |
| 13.2 | **Report review dialog** | 375px | Border radius phải giống các dialog khác (sharp corners) | ☐ |
| 13.3 | Size chart dialog | 375px | Tabs hoạt động, bảng scroll ngang được | ☐ |
| 13.4 | Address add/edit dialog | 375px | Form fields vừa dialog, không bị cắt | ☐ |

---

## Tổng kết lỗi theo mức độ

### 🔴 CRITICAL (phải sửa ngay)
1. **Shopping Bag panel `w-96` tràn trên mobile** — `ShoppingBag.tsx:32`
2. **Filter Sheet `w-80` chiếm hết màn hình trên điện thoại nhỏ** — `FilterSortBar.tsx`

### 🟠 HIGH (nên sửa)
3. **Footer màu nền `#e2e2e2` không đổi theo dark mode** — `Footer.tsx:9`
4. **ReportReviewDialog border radius không nhất quán** — `ReportReviewDialog.tsx:155`
5. **Cart/OrderConfirmation màu hardcoded** — `Cart.tsx:139,284`, `OrderConfirmation.tsx:132,342`

### 🟡 MEDIUM (khuyến nghị sửa)
6. Checkout sticky sidebar bị header đè — `Checkout.tsx`
7. Tên sản phẩm dài không truncate trong grid — `ProductGrid.tsx`
8. Nav dropdown ảnh tràn trên tablet — `Navigation.tsx`
9. Layout trang About không nhất quán — `FAQ.tsx`, `ShoppingGuide.tsx`
10. ImageTextBlock chiều cao cố định 800px — `ImageTextBlock.tsx`
11. Compare table thiếu scroll indicator — `Compare.tsx`

### 🟢 LOW (cải thiện nếu có thời gian)
- Nút quantity nhỏ trên mobile (Cart)
- Font size title sản phẩm nhảy đột ngột
- Search autocomplete quá cao trên mobile
- 404 page quá đơn giản
- FiftyFiftySection có thể chật trên 320px
