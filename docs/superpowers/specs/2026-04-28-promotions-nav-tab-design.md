# Thiết Kế: Tab "Khuyến Mãi" + Cải Tổ Navigation

**Ngày:** 2026-04-28  
**Trạng thái:** Đã duyệt

---

## Bối Cảnh

Navigation hiện tại có tab "Hàng Mới" với dropdown 5 mục, trong đó 4 mục không phù hợp với thực tế cửa hàng trang sức ("Spring Collection", "Featured Designers", "Limited Edition", "Pre-order"). Người dùng muốn dọn dẹp nav và thêm một tab "Khuyến Mãi" giúp khách hàng tìm ngay sản phẩm đang giảm giá — cải thiện UX và tăng conversion.

---

## Phần 1 — Thay Đổi Navigation

### Những gì thay đổi

| Trước | Sau |
|-------|-----|
| "Hàng Mới" có dropdown 5 mục | "Hàng Mới" là direct link → `/danh-muc/hang-moi-trong-tuan` |
| Dropdown có: Mới Về Tuần Này, Bộ Sưu Tập Xuân, Nhà Thiết Kế Nổi Bật, Phiên Bản Giới Hạn, Đặt Trước | Dropdown bị xoá hoàn toàn (1 mục còn lại = bad UX) |
| 3 tab cấp cao nhất | 4 tab cấp cao nhất: Cửa Hàng \| Hàng Mới \| **Khuyến Mãi** \| Giới Thiệu |

### Files thay đổi

**`src/components/header/Navigation.tsx`**
- Trong `navItems`, item `hang-moi`:
  - Đổi `href` từ `/danh-muc/hang-moi` thành `/danh-muc/hang-moi-trong-tuan`
  - Xoá `submenuItems` array và `images` array (không còn dropdown)
- Thêm nav item mới trước `about`:
  ```ts
  {
    id: 'khuyen-mai',
    name: t('nav.promotions'),
    href: '/khuyen-mai',
    submenuItems: [],
    images: [],
  }
  ```
- Mobile menu: tương tự — "Hàng Mới" trở thành direct link, "Khuyến Mãi" được thêm vào list

**`src/locales/vi/common.json`**
- Xoá keys: `nav.springCollection`, `nav.featuredDesigners`, `nav.limitedEdition`, `nav.preOrders`
- Thêm key: `"promotions": "Khuyến Mãi"` vào section `nav`

---

## Phần 2 — Backend: Filter `onSale`

### Vì sao cần thêm filter mới

Backend hiện có `sort=discount` nhưng chỉ sắp xếp theo `discountPrice ASC` — không lọc ra sản phẩm đang giảm giá. Cần thêm `onSale=true` để lấy chính xác những sản phẩm có `discountPrice IS NOT NULL`.

### Logic filter

Một sản phẩm được tính là "đang giảm giá" khi `discountPrice` khác `null`. Schema Prisma đảm bảo `discountPrice < price` lúc tạo/cập nhật, nên không cần kiểm tra lại ở query.

### Files thay đổi

**`backend/src/validations/productValidation.ts`**
- Thêm vào `listProductsSchema.query`: `onSale: z.string().optional()`

**`backend/src/services/productService.ts`**
- Thêm `onSale?: string` vào type của `query` parameter trong hàm `listProducts`
- Sau block `if (query.material)`, thêm:
  ```ts
  if (query.onSale === 'true') {
    where.discountPrice = { not: null };
  }
  ```

---

## Phần 3 — Frontend: Trang `/khuyen-mai`

### Files thay đổi

**`src/services/productService.ts`**
- Thêm `onSale?: boolean` vào interface `ProductQueryParams`

**`src/pages/Promotions.tsx`** *(file mới)*
- Trang mới, cấu trúc giống `Category.tsx`:
  - Không có `useParams` (không phụ thuộc category slug)
  - Gọi `useProducts({ onSale: true, page, sort, minPrice, maxPrice, material })`
  - Tiêu đề trang: "Khuyến Mãi"
  - Bộ lọc: Material + Price Range + Sort (giữ nguyên từ Category.tsx)
  - Bỏ phần filter "Loại trang sức" (vì đây là trang cross-category)
  - Hiển thị số đếm: "X sản phẩm đang giảm giá"

**`src/App.tsx`**
- Thêm route: `<Route path="/khuyen-mai" element={<Promotions />} />`
- Import: `import Promotions from './pages/Promotions'`

> **Lưu ý:** Route `/quan-tri/khuyen-mai` (admin vouchers) là nested route dưới `/quan-tri` — không xung đột với `/khuyen-mai` public.

---

## Luồng Hoạt Động End-to-End

1. Khách hàng thấy tab "Khuyến Mãi" trên nav, nhấn vào
2. Browser điều hướng đến `/khuyen-mai`
3. `Promotions.tsx` mount, gọi `GET /api/products?onSale=true&limit=24`
4. Backend nhận `onSale=true`, thêm `WHERE discountPrice IS NOT NULL` vào query Prisma
5. Trả về danh sách sản phẩm đang giảm giá (ACTIVE status + có discountPrice)
6. `ProductGrid` hiển thị sản phẩm với `DiscountBadge` (badge "-X%") và `PriceDisplay` (giá gốc gạch ngang + giá sale)
7. Khách hàng có thể lọc thêm theo chất liệu, khoảng giá, sắp xếp

---

## Kiểm Tra Sau Khi Thực Hiện

- [ ] Nav hiển thị đúng 4 tab: Cửa Hàng | Hàng Mới | Khuyến Mãi | Giới Thiệu
- [ ] "Hàng Mới" click trực tiếp → `/danh-muc/hang-moi-trong-tuan`, không có dropdown
- [ ] "Khuyến Mãi" click → `/khuyen-mai`, hiển thị danh sách sản phẩm có discountPrice
- [ ] Mỗi sản phẩm trong trang Khuyến Mãi đều có badge "-X%" và giá gốc gạch ngang
- [ ] Sản phẩm không có discountPrice không xuất hiện trong trang Khuyến Mãi
- [ ] Bộ lọc Material và Price Range hoạt động bình thường trên trang Khuyến Mãi
- [ ] Mobile nav hoạt động đúng (không còn dropdown cho "Hàng Mới")
- [ ] Admin route `/quan-tri/khuyen-mai` (vouchers) không bị ảnh hưởng

---

## Các Module Liên Quan — Không Cần Thay Đổi

- **ProductDetail**: không thay đổi — giá sale vẫn hiển thị như cũ
- **Category page**: không thay đổi — vẫn hoạt động bình thường
- **Admin vouchers**: không thay đổi — route riêng biệt
- **CartStore / OrderService**: không thay đổi — logic giá không thay đổi
