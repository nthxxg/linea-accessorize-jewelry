# Phân Tích Luồng Mua Hàng — Buy Now vs Add to Cart (Phase 1: COD)

## 1. Tổng Quan

Dự án Linea Jewelry có 2 cách để khách hàng mua sản phẩm, tương ứng với 2 nút trên trang chi tiết sản phẩm:

| Nút | Hành vi | Kết quả |
|-----|---------|---------|
| **"Mua Ngay" (Buy Now)** | Đi thẳng tới trang Checkout | Mua nhanh 1 sản phẩm, không qua giỏ hàng |
| **"Thêm Giỏ Hàng" (Add to Cart)** | Thêm SP vào giỏ hàng, ở lại trang SP | Tích nhiều SP, thanh toán sau |

### Điểm quan trọng nhất:

**2 nút chỉ là 2 giao diện khác nhau (UI path), nhưng business logic xử lý thanh toán hoàn toàn giống nhau.**

Cả 2 đều hội tụ tại trang Checkout → cùng 1 form → cùng 1 API `POST /api/orders` → cùng 1 backend function `createOrder()`. Backend không biết và không quan tâm khách đến từ "Buy Now" hay "Cart".

```
"Mua Ngay"        -->  [Trang Checkout]  -->  POST /api/orders  -->  Cùng logic backend
"Thêm Giỏ Hàng"   -->  [Trang Giỏ Hàng]  -->  [Trang Checkout]  -->  POST /api/orders  -->  Cùng logic backend
                                                     ^
                                                     |
                                              ĐIỂM HỘI TỤ
                                         (convergence point)
```

---

## 2. Luồng "Mua Ngay" (Buy Now) — Chi Tiết Từng Bước

### Bước 1: Khách xem sản phẩm và nhấn "Mua Ngay"

**File:** `src/components/product/ProductInfo.tsx`

Khách đang ở trang chi tiết sản phẩm. Họ chọn variant (nếu có — ví dụ: size nhẫn, màu vàng) và số lượng. Sau đó nhấn nút "Mua Ngay".

**Code xử lý (dòng 176-183):**
```typescript
const handleBuyNow = () => {
  const item = buildCartItem();   // Tạo đối tượng SP với thông tin: tên, giá, ảnh, variant...
  if (!item) return;
  navigate('/thanh-toan', {
    state: { buyNowItem: { ...item, quantity } },  // Truyền SP qua location.state
  });
};
```

**Điều gì xảy ra:**
- Gọi `buildCartItem()` (dòng 128-160) để tạo đối tượng chứa thông tin SP: productId, variantId, tên, giá, ảnh, maxStock, variantAttributes
- **KHÔNG** thêm vào giỏ hàng (cartStore)
- **KHÔNG** lưu vào localStorage
- Navigate thẳng tới `/thanh-toan` với data SP truyền qua React Router `location.state`

**Tại sao:** Khách muốn mua nhanh, không cần qua bước giỏ hàng. Giống nút "Mua Ngay" trên Shopee.

---

### Bước 2: Trang Checkout nhận data từ Buy Now

**File:** `src/pages/Checkout.tsx`

**Code phát hiện chế độ Buy Now (dòng 35-36):**
```typescript
const buyNowItem = location.state?.buyNowItem;     // Đọc SP từ location.state
const isBuyNowMode = buyNowItem !== null;           // true = Buy Now, false = từ giỏ hàng
```

**Code chuẩn bị danh sách SP (dòng 85-90):**
```typescript
const checkoutItems = isBuyNowMode
  ? [{ ...buyNowItem, quantity: buyNowQty }]   // 1 SP duy nhất
  : cartItems;                                   // Nhiều SP từ giỏ hàng

const subtotal = isBuyNowMode
  ? (buyNowItem.discountPrice ?? buyNowItem.price) * buyNowQty
  : cartSubtotal;
```

**Kết quả:** Checkout page hiển thị 1 sản phẩm duy nhất với số lượng khách đã chọn.

---

### Bước 3: Khách điền form thông tin

**File:** `src/pages/Checkout.tsx` (dòng 388-795)

Khách điền các trường sau:

**Thông tin khách hàng:**
| Trường | Bắt buộc | Ví dụ |
|--------|----------|-------|
| Email | Có | nguyenvana@gmail.com |
| Họ | Có | Nguyễn |
| Tên | Có | Văn A |
| Số điện thoại | Có | 0912345678 |

**Địa chỉ giao hàng (cascading dropdown):**
| Trường | Bắt buộc | Ví dụ |
|--------|----------|-------|
| Tỉnh/Thành phố | Có | TP. Hồ Chí Minh |
| Quận/Huyện | Có | Quận 1 |
| Phường/Xã | Có | Phường Bến Nghé |
| Địa chỉ cụ thể | Có | 123 Lê Lợi |

**Phương thức vận chuyển (dòng 700-745):**
| Loại | Phí | Thời gian |
|------|-----|-----------|
| Tiêu chuẩn | Miễn phí hoặc 30.000đ | 5-7 ngày |
| Nhanh | 30.000đ | 2-3 ngày |
| Hoả tốc | 50.000đ | Ngày hôm sau |

**Phương thức thanh toán (dòng 747-795):**
- **COD** (Thanh toán khi nhận hàng) <-- Phase 1
- VNPAY (Thanh toán trực tuyến) <-- Phase 2

**Tuỳ chọn:**
- Mã voucher (giảm giá)
- Ghi chú đơn hàng

---

### Bước 4: Khách nhấn "Đặt Hàng" — Submit Order

**File:** `src/pages/Checkout.tsx` — hàm `handleCompleteOrder()` (dòng 195-247)

**Trình tự xử lý:**

1. **Kiểm tra đăng nhập (dòng 196-199):** Nếu chưa login → redirect tới trang đăng nhập
2. **Kiểm tra giỏ hàng (dòng 201-204):** Nếu không có SP nào → hiện lỗi
3. **Tạo payload (dòng 210-228):** Chuẩn bị data gửi lên server:

```typescript
{
  items: [
    { productId: "abc123", quantity: 2, variantId: "var456" }
  ],
  recipientName: "Nguyễn Văn A",
  recipientPhone: "0912345678",
  shippingAddress: "123 Lê Lợi",
  shippingDistrict: "Quận 1",
  shippingWard: "Phường Bến Nghé",
  shippingProvince: "TP. Hồ Chí Minh",
  shippingFee: 30000,
  paymentMethod: "COD",
  voucherCode: "WELCOME10",     // (tuỳ chọn)
  notes: "Giao buổi sáng"       // (tuỳ chọn)
}
```

4. **Gọi API (dòng 229):** `orderService.createOrder(payload)` → `POST /api/orders`

---

### Bước 5: Backend xử lý (tóm tắt)

**File:** `backend/src/services/orderService.ts` — hàm `createOrder()` (dòng 25-257)

Toàn bộ xử lý trong 1 Prisma transaction (all-or-nothing):

| Bước | Hành động | Table bị ảnh hưởng |
|------|-----------|-------------------|
| 1 | Kiểm tra SP tồn tại và đủ hàng | products, product_variants |
| 2 | Tạo mã đơn hàng (VD: ORD-20260408-001) | — |
| 3 | Tính giá: tạm tính + ship - giảm giá = tổng | — |
| 4 | Áp dụng voucher (nếu có) | vouchers |
| 5 | Tạo đơn hàng + payment | orders, order_items, payments |
| 6 | Trừ tồn kho + ghi InventoryTransaction | products, product_variants, inventory_transactions |
| 7 | Xoá giỏ hàng (items đã mua) | cart_items |
| 8 | Ghi voucher usage (nếu dùng mã) | voucher_usages, vouchers |

> Chi tiết từng bước và từng bảng: xem file `docs/database-tables-purchase-flow.md`

---

### Bước 6: Thành công — Hiển thị kết quả

**File:** `src/pages/Checkout.tsx` (dòng 238-239, 847-869)

Sau khi API trả về thành công:
- `paymentComplete = true` → Hiện giao diện "Đặt Hàng Thành Công"
- Hiện mã đơn hàng (VD: `ORD-20260408-001`)
- Nút "Xem Đơn Hàng" → navigate tới `/tai-khoan/don-hang`
- **Buy Now mode:** Giỏ hàng KHÔNG bị xoá (vì không dùng giỏ hàng)
- **Email xác nhận** được gửi từ backend (fire-and-forget) với chi tiết SP, giá, địa chỉ, ghi chú COD

---

## 3. Luồng "Thêm Giỏ Hàng" (Add to Cart → Checkout) — Chi Tiết Từng Bước

### Bước 1: Khách nhấn "Thêm Giỏ Hàng"

**File:** `src/components/product/ProductInfo.tsx`

**Code xử lý (dòng 162-174):**
```typescript
const handleAddToBag = () => {
  const item = buildCartItem();   // Cùng hàm buildCartItem() như Buy Now
  if (!item) return;
  addItem(item, quantity);        // Thêm vào Zustand cart store
  toast({ title: "Đã thêm vào giỏ hàng!" });  // Hiện thông báo
};
```

**Điều gì xảy ra:**
- Gọi `buildCartItem()` — **cùng hàm** với Buy Now, tạo cùng đối tượng SP
- Gọi `cartStore.addItem(item, quantity)` — lưu SP vào state
- **Ở lại trang sản phẩm** — khách có thể tiếp tục xem SP khác
- Hiện toast "Đã thêm vào giỏ hàng!"

---

### Bước 2: Cart icon cập nhật số lượng real-time

**File:** `src/components/header/Navigation.tsx` (dòng 55)

```typescript
const totalItems = useCartStore(selectCartCount);
```

**File:** `src/stores/cartStore.ts` (dòng 109-110)

```typescript
export const selectCartCount = (state: CartState) =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);
```

**Kết quả:** Badge trên icon giỏ hàng hiện số lượng SP real-time (VD: hiện số "3" nếu có 3 SP trong giỏ).

---

### Bước 3: Khách vào trang Giỏ Hàng

**File:** `src/pages/Cart.tsx` (337 dòng)

Khách nhấn vào icon giỏ hàng hoặc navigate tới `/gio-hang`.

**Giao diện hiển thị:**
- Danh sách SP: ảnh, tên, SKU, variant, giá, số lượng
- Nút +/- để thay đổi số lượng (dòng 185-197)
  - Max stock enforced: không cho vượt quá `maxStock`
- Nút xoá SP khỏi giỏ
- **Order Summary (bên phải):**
  - Tạm tính (subtotal)
  - Phí vận chuyển (tính tự động dựa trên subtotal)
  - Giảm giá voucher (nếu có)
  - Tổng cộng
- Ô nhập mã voucher + nút "Áp Dụng"

**Xử lý voucher (dòng 51-74):**
```typescript
handleApplyVoucher() → orderService.validateVoucher(code, subtotal)
→ Nếu hợp lệ: hiện giảm giá trên order summary
→ Nếu không hợp lệ: hiện thông báo lỗi
```

---

### Bước 4: Khách nhấn "Tiến Hành Thanh Toán"

**File:** `src/pages/Cart.tsx` (dòng 319)

```typescript
navigate("/thanh-toan")  // Không truyền state — Checkout đọc từ cartStore
```

**Điều gì xảy ra:**
- Navigate tới `/thanh-toan`
- **Không truyền data qua location.state** (khác với Buy Now)
- Checkout page sẽ đọc danh sách SP từ `cartStore.items`
- `isBuyNowMode = false` (vì `location.state.buyNowItem` = null)

---

### Bước 5-6: Giống hoàn toàn với Buy Now

Từ đây, luồng xử lý **giống hệt** với Buy Now:
- Khách điền form thông tin (Bước 3 của Buy Now)
- Nhấn "Đặt Hàng" → Gọi API `POST /api/orders` (Bước 4 của Buy Now)
- Backend xử lý cùng 1 logic (Bước 5)
- Hiển thị kết quả thành công (Bước 6)

### Bước 7: Sau khi thành công — Xoá giỏ hàng

**File:** `src/pages/Checkout.tsx` (dòng 230-236)

**Chỉ xảy ra khi KHÔNG phải Buy Now mode:**
```typescript
if (!isBuyNowMode) {
  clearCart();                    // Xoá giỏ hàng local (Zustand + localStorage)
  if (isAuthenticated) {
    cartService.clearCart();      // Xoá giỏ hàng trên server (DB)
  }
}
```

**Tại sao Buy Now không xoá giỏ:**
- Buy Now không dùng giỏ hàng → không có gì để xoá
- Nếu khách đã có SP khác trong giỏ trước đó, những SP đó vẫn còn → không bị mất

---

## 4. So Sánh 2 Luồng

| Khía cạnh | "Mua Ngay" (Buy Now) | "Thêm Giỏ Hàng" (Add to Cart) |
|-----------|---------------------|-------------------------------|
| **Số lượng SP** | 1 SP duy nhất | Nhiều SP |
| **Dùng giỏ hàng?** | Không | Có (Zustand + localStorage + server DB) |
| **Dữ liệu truyền đến Checkout** | `location.state.buyNowItem` | `cartStore.items` |
| **Xoá giỏ sau mua?** | Không | Có (local + server) |
| **Sync với server?** | Không | Có (`useCartSync` hook) |
| **Có thể áp voucher trước?** | Không (chỉ áp ở Checkout) | Có (áp ở trang Giỏ Hàng) |
| **Trang Checkout** | **CÙNG** | **CÙNG** |
| **Form điền** | **CÙNG** | **CÙNG** |
| **API gọi** | **CÙNG** (`POST /api/orders`) | **CÙNG** (`POST /api/orders`) |
| **Backend logic** | **CÙNG** (`createOrder()`) | **CÙNG** (`createOrder()`) |
| **Email gửi** | **CÙNG** | **CÙNG** |

### Tóm gọn: Khác nhau CHỈ ở frontend UI. Giống nhau HOÀN TOÀN ở backend.

---

## 5. Tại Sao Thiết Kế Như Vậy?

### Lý do 1: Trải nghiệm người dùng (UX)

- **"Mua Ngay"** phục vụ khách hàng quyết đoán — họ biết chính xác muốn mua gì, không cần suy nghĩ thêm. Giảm số bước từ "muốn mua" đến "đặt hàng" (3 bước thay vì 5 bước).
- **"Thêm Giỏ Hàng"** phục vụ khách hàng muốn so sánh, tích nhiều SP, quay lại xem sau. Họ có thể thêm 5 SP vào giỏ, suy nghĩ 2 ngày, rồi quay lại thanh toán.

### Lý do 2: Tái sử dụng code (DRY principle)

- Cả 2 luồng **dùng chung** trang Checkout, form, validation, API call, backend logic
- Chỉ cần viết 1 lần logic tạo đơn hàng → ít bug hơn, dễ bảo trì hơn
- Nếu cần sửa logic thanh toán (VD: thêm trường mới) → chỉ sửa 1 chỗ

### Lý do 3: Phổ biến trong ngành e-commerce

- **Shopee:** Có nút "Mua Ngay" và "Thêm Vào Giỏ Hàng" — hoạt động tương tự
- **Tiki:** Tương tự, "Mua Ngay" đi thẳng Checkout, "Thêm Giỏ Hàng" vào giỏ
- **Amazon:** "Buy Now" vs "Add to Cart" — cùng pattern

### Lý do 4: Backend đơn giản

- Backend chỉ cần 1 endpoint `POST /api/orders` nhận mảng `items[]`
- Không cần biết khách đến từ đâu (Buy Now hay Cart)
- 1 item hay 10 items → xử lý giống nhau (loop qua mảng)
- Giảm độ phức tạp, giảm bug

---

## 6. Lưu Đồ Tổng Hợp (Data Flow Diagram)

```
                    FRONTEND                                    BACKEND
                    ========                                    =======

[Trang Chi Tiết SP]
    |                    |
    | "Mua Ngay"         | "Thêm Giỏ Hàng"
    |                    |
    v                    v
    |              [Cart Store]
    |              (Zustand + localStorage)
    |                    |
    |                    v
    |              [Trang Giỏ Hàng]
    |              (hiện danh sách, +/-, voucher)
    |                    |
    |                    | "Tiến Hành Thanh Toán"
    |                    |
    v                    v
    +--------+-----------+
             |
             v
    [Trang Checkout]                    
    (form: tên, SĐT, địa chỉ,          
     shipping, payment=COD)            
             |
             | "Đặt Hàng"
             v
    orderService.createOrder()  ------>  POST /api/orders
                                              |
                                              v
                                    [orderService.createOrder()]
                                    (Prisma Transaction)
                                              |
                                    +---------+---------+
                                    |         |         |
                                    v         v         v
                              [Validate]  [Create]  [Deduct]
                              (stock,     (Order,    (stock,
                               product)   Payment,   InventoryTxn)
                                          OrderItem)
                                              |
                                              v
                                    [sendOrderConfirmationEmail()]
                                    (gửi email tiếng Việt)
                                              |
                                              v
    <--------------------------------------  Response
    (orderCode: "ORD-20260408-001")
             |
             v
    [Trang "Đặt Hàng Thành Công"]
    (hiện mã đơn, nút "Xem Đơn Hàng")
```

---

## 7. File Tham Chiếu

| File | Chức năng | Dòng quan trọng |
|------|-----------|-----------------|
| `src/components/product/ProductInfo.tsx` | Nút Buy Now + Add to Cart | 128-183 |
| `src/stores/cartStore.ts` | Quản lý giỏ hàng (Zustand) | 41-117 |
| `src/pages/Cart.tsx` | Giao diện giỏ hàng | 20-337 |
| `src/pages/Checkout.tsx` | Form thanh toán + submit | 35-247, 388-795 |
| `src/services/orderService.ts` | API client tạo đơn | 26-31 |
| `src/services/cartService.ts` | Sync giỏ hàng với server | 48-83 |
| `src/hooks/useCartSync.ts` | Auto sync khi login | 54-122 |
| `src/components/header/Navigation.tsx` | Cart badge count | 55 |
| `backend/src/services/orderService.ts` | Logic tạo đơn hàng (backend) | 25-257 |
| `backend/src/services/paymentService.ts` | Xử lý thanh toán COD | 170-210 |
