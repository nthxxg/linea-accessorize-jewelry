# 50 — Cart + Checkout Frontend

> 🎯 **Mục tiêu:** Hiểu UI cart và form checkout — từ "Add to Cart" đến "Place Order".

---

## ⏱️ 5 phút hiểu nhanh

```
[ProductDetail page]
       │
       ▼ Click "Thêm vào giỏ"
[useCartStore.addItem()]
       │
       ▼ Lưu Zustand + localStorage
[Header icon hiện count]
       │
       ▼ User click → /gio-hang
[Cart page] — edit quantity, remove
       │
       ▼ Click "Thanh toán"
[Checkout page /thanh-toan]
       │
       ▼ Fill address, voucher, payment method
       ▼ Click "Đặt hàng"
[POST /api/orders → transaction]
       │
       ├─ COD/Bank → /xac-nhan-don-hang/:id
       └─ VNPay → createVNPayUrl → redirect VNPay
```

---

## 🛒 Phần 1 — Add to Cart từ Product Detail

**📁 `src/pages/ProductDetail.tsx`** (excerpt)

```tsx
const ProductDetail = () => {
  const { productId } = useParams();
  const { data: product } = useProduct(productId);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((s) => s.addItem);
  
  // 🔑 Resolve variant từ material+size
  const selectedVariant = useMemo(() => {
    if (!product?.hasVariants) return null;
    return product.variants?.find(v => {
      const attrs = v.attributes.reduce((acc, a) => ({ ...acc, [a.name]: a.value }), {});
      return attrs.Material === selectedMaterialId && attrs.Size === selectedSize;
    });
  }, [product, selectedMaterialId, selectedSize]);
  
  const handleAddToCart = () => {
    if (product.hasVariants && !selectedVariant) {
      toast.error('Vui lòng chọn material và size');
      return;
    }
    
    addItem({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      name: product.name,
      slug: product.slug,
      price: Number(selectedVariant?.price ?? product.price),
      discountPrice: selectedVariant?.discountPrice
        ? Number(selectedVariant.discountPrice)
        : product.discountPrice ? Number(product.discountPrice) : undefined,
      image: product.images.find(i => i.isPrimary)?.url ?? '',
      maxStock: selectedVariant?.stockQuantity ?? product.stockQuantity,
      variantAttributes: selectedVariant ? {...} : null,
    }, quantity);
    
    toast.success('Đã thêm vào giỏ hàng');
  };
  
  return <button onClick={handleAddToCart}>Thêm vào giỏ</button>;
};
```

🔑 **Lưu ý:**
- Resolve variant từ material+size combo.
- Snapshot price/image/maxStock vào cartItem để hiển thị offline.
- Convert Decimal → Number.

---

## 🛒 Phần 2 — Cart Page

**📁 `src/pages/Cart.tsx`** (skeleton)

```tsx
const CartPage = () => {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore(selectCartSubtotal);
  
  // 🔑 Self-heal: re-validate cart với server
  useEffect(() => {
    runCartSelfHeal();
  }, []);
  
  return (
    <div>
      <h1>Giỏ hàng ({items.length} sản phẩm)</h1>
      {items.map(item => (
        <CartRow
          key={`${item.productId}-${item.variantId}`}
          item={item}
          onUpdate={(qty) => updateQuantity(item.productId, qty, item.variantId)}
          onRemove={() => removeItem(item.productId, item.variantId)}
        />
      ))}
      <div>Tổng: {subtotal.toLocaleString('vi-VN')}đ</div>
      <Link to="/thanh-toan">
        <Button>Thanh toán</Button>
      </Link>
    </div>
  );
};
```

### Self-heal logic

**📁 `src/lib/cartSelfHeal.ts`**

```typescript
export async function runCartSelfHeal() {
  const items = useCartStore.getState().items;
  
  for (const item of items) {
    try {
      const product = await productService.getProductById(item.productId);
      
      // Update price nếu đổi
      if (product.price !== item.price) {
        // Update in cart...
      }
      
      // Cap quantity nếu maxStock giảm
      if (product.stockQuantity < item.quantity) {
        useCartStore.getState().updateQuantity(
          item.productId,
          product.stockQuantity,
          item.variantId
        );
        toast.warning(`${item.name}: chỉ còn ${product.stockQuantity}`);
      }
    } catch (err) {
      // Product không tồn tại → remove
      useCartStore.getState().removeItem(item.productId, item.variantId);
      toast.error(`${item.name} đã ngừng bán, đã xoá khỏi giỏ`);
    }
  }
}
```

---

## 💳 Phần 3 — Checkout Page

**📁 `src/pages/Checkout.tsx` (39KB — complex form)**

### Form structure

```tsx
const Checkout = () => {
  const items = useCartStore((s) => s.items);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  
  // React Hook Form + Zod
  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      recipientName: user ? `${user.firstName} ${user.lastName}` : '',
      recipientPhone: user?.phone ?? '',
      // ...
      paymentMethod: 'COD',
      voucherCode: '',
    },
  });
  
  // Saved addresses (cho user)
  const { data: addresses } = useAddresses();
  
  // Province/district/ward dropdowns
  const { data: provinces } = useProvinces();
  const [provinceCode, setProvinceCode] = useState<number | null>(null);
  const { data: districts } = useDistricts(provinceCode);
  const [districtCode, setDistrictCode] = useState<number | null>(null);
  const { data: wards } = useWards(districtCode);
  
  // Voucher validation
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const handleApplyVoucher = async () => {
    try {
      const result = await orderService.validateVoucher(
        form.getValues('voucherCode'),
        subtotal
      );
      setVoucherDiscount(result.discount);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  
  // Submit order
  const handleSubmit = async (values: CheckoutFormValues) => {
    try {
      const order = await orderService.createOrder({
        items: items.map(i => ({
          productId: i.productId,
          quantity: i.quantity,
          variantId: i.variantId ?? undefined,
        })),
        paymentMethod: values.paymentMethod,
        recipientName: values.recipientName,
        recipientPhone: values.recipientPhone,
        shippingProvince: values.province,
        shippingDistrict: values.district,
        shippingWard: values.ward,
        shippingAddress: values.addressDetail,
        notes: values.notes,
        voucherCode: values.voucherCode || undefined,
        guestEmail: !isAuthenticated ? values.guestEmail : undefined,
      });
      
      // Clear cart
      useCartStore.getState().clearCart();
      
      // Navigate based on payment method
      if (values.paymentMethod === 'VNPAY') {
        const { paymentUrl } = await paymentService.createVNPayUrl({ orderId: order.id });
        window.location.href = paymentUrl;  // 🔑 Redirect to VNPay
      } else {
        navigate(`/xac-nhan-don-hang/${order.id}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  
  return (
    <form onSubmit={form.handleSubmit(handleSubmit)}>
      {/* Section 1: Liên hệ */}
      <Input {...form.register('recipientName')} />
      <Input {...form.register('recipientPhone')} />
      
      {/* Section 2: Địa chỉ giao */}
      <Select onValueChange={(code) => setProvinceCode(Number(code))}>
        {provinces?.map(p => <SelectItem value={String(p.code)}>{p.name}</SelectItem>)}
      </Select>
      {/* District/ward tương tự */}
      <Input {...form.register('addressDetail')} placeholder="Số nhà, tên đường" />
      
      {/* Section 3: Phương thức thanh toán */}
      <RadioGroup defaultValue="COD" onValueChange={(v) => form.setValue('paymentMethod', v)}>
        <RadioGroupItem value="COD">Thanh toán khi nhận hàng</RadioGroupItem>
        <RadioGroupItem value="VNPAY">VNPay (ATM/Visa)</RadioGroupItem>
        <RadioGroupItem value="BANK_TRANSFER">Chuyển khoản</RadioGroupItem>
      </RadioGroup>
      
      {/* Section 4: Voucher */}
      <Input {...form.register('voucherCode')} />
      <Button onClick={handleApplyVoucher}>Áp dụng</Button>
      
      {/* Section 5: Order summary */}
      <div>
        Tạm tính: {subtotal}đ<br/>
        Giảm giá: -{voucherDiscount}đ<br/>
        Phí ship: {shippingFee}đ<br/>
        Tổng: {totalAmount}đ
      </div>
      
      <Button type="submit">Đặt hàng</Button>
    </form>
  );
};
```

---

## 📋 Phần 4 — Vietnamese Province API

**📁 `src/hooks/useProvinces.ts`**

```typescript
import { useQuery } from '@tanstack/react-query';

export function useProvinces() {
  return useQuery({
    queryKey: ['provinces'],
    queryFn: () => fetch('https://provinces.open-api.vn/api/p/').then(r => r.json()),
    staleTime: Infinity,  // 🔑 Không refetch — data tỉnh thành ổn định
  });
}

export function useDistricts(provinceCode: number | null) {
  return useQuery({
    queryKey: ['districts', provinceCode],
    queryFn: () => fetch(`https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`).then(r => r.json()),
    enabled: !!provinceCode,
    staleTime: Infinity,
  });
}

export function useWards(districtCode: number | null) {
  return useQuery({
    queryKey: ['wards', districtCode],
    queryFn: () => fetch(`https://provinces.open-api.vn/api/d/${districtCode}?depth=2`).then(r => r.json()),
    enabled: !!districtCode,
    staleTime: Infinity,
  });
}
```

🔑 Em dùng **public API** `provinces.open-api.vn` — miễn phí, đầy đủ tỉnh/huyện/xã VN.

---

## 📌 Tóm tắt 4 ý chính

1. **Cart 100% client-side** — Zustand + localStorage persist. Sync server khi login.
2. **Self-heal cart** — refetch product check stock/price khi load Cart page.
3. **Checkout form** dùng React Hook Form + Zod, multi-section.
4. **VNPay flow**: tạo order trước → call `createVNPayUrl` → redirect VNPay.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Cart sao không lưu DB?"

> Vì cart là dữ liệu cá nhân tạm thời:
> - Lưu DB tốn tài nguyên server.
> - User chưa quyết định mua, có thể clear bất cứ lúc nào.
> - localStorage đủ persist qua refresh.
>
> Khi user login, em sync với server (CartItem table) để cross-device.
>
> 🆚 Shopee cũng vậy: cart guest ở localStorage, sync khi login.

### 2. "Nếu user offline, mất localStorage thì cart mất không?"

> Có. localStorage clear → cart trống. Không có cách phục hồi nếu chưa login.
>
> Nếu đã login, cart sync server → login lại fetch về.

### 3. "User login 2 thiết bị, cart sync thế nào?"

> Khi login device 2:
> 1. Đọc cart local (Zustand).
> 2. Push từng item lên server.
> 3. Server merge với cart cũ (từ device 1).
> 4. Trả merged cart.
> 5. `replaceItems(merged)` ở Zustand.
>
> User thấy cả item từ device 1 + device 2.

### 4. "Self-heal là gì? Khi nào trigger?"

> Re-validate cart với server. Trigger:
> - Mount Cart page (`useEffect`).
> - Trước checkout submit.
>
> Logic:
> - Product không tồn tại → remove khỏi cart.
> - Stock giảm → cap quantity, toast warning.
> - Giá thay đổi → update price.

### 5. "Sao Checkout phức tạp 39KB?"

> Lý do:
> - Form 20+ fields (address, payment, voucher, note, ...).
> - Province/district/ward dropdowns cascade.
> - Voucher validation realtime.
> - 3 payment methods khác nhau.
> - Guest vs auth user flow khác nhau.
>
> Có thể refactor split components, nhưng giữ 1 file dễ debug.

### 6. "Em validate địa chỉ tỉnh/huyện ở đâu?"

> Frontend: cascade dropdown — chọn tỉnh xong mới có huyện available.
> Backend: lưu cả name + code (provinceCode, districtCode, wardCode) làm reference.
>
> Em không cross-validate code-name khớp ở backend (trust frontend). Improve: validate qua provinces API.

### 7. "Voucher apply realtime — em call API mỗi lần gõ?"

> KHÔNG. Em chỉ call khi user click button "Áp dụng". Tránh spam API mỗi keystroke.
>
> Có thể improve: debounce 500ms tự auto-validate.

### 8. "Khi click 'Đặt hàng' rồi F5, có tạo 2 đơn không?"

> Có thể, nếu request thứ nhất chưa response. Em chưa có idempotency key.
>
> Improve: client sinh UUID `idempotencyKey`, gửi kèm. Backend check key đã dùng chưa.

### 9. "Sao em redirect window.location thay vì SPA navigate cho VNPay?"

> VNPay URL là **external domain** (`sandbox.vnpayment.vn`) — React Router KHÔNG handle.
> Phải dùng `window.location.href` để browser navigate ra ngoài.

### 10. "Guest checkout — user phải nhập email không?"

> Có. Em show field "Email" khi `!isAuthenticated`:
> - Dùng để gửi email confirmation.
> - Auto-claim sau này nếu user đăng ký với email đó.

---

> **Tiếp theo (đã có):** [`51-order-transaction.md`](./51-order-transaction.md) — backend handle
