# 51 — Order Transaction (TỐI QUAN TRỌNG)

> 🎯 **Mục tiêu:** Hiểu **chi tiết từng dòng** của hàm `createOrder` — heart của e-commerce. Khi cố vấn hỏi "luồng đặt hàng diễn ra thế nào?", bạn trả lời được 8 bước.
>
> 🔥 **CHẮC CHẮN BỊ HỎI.**

---

## ⏱️ 5 phút hiểu nhanh

Khi user nhấn "Đặt hàng", backend phải làm **8 việc nguyên tử** trong 1 `prisma.$transaction`:

```
┌────────────────────────────────────────────────────────────────────┐
│  prisma.$transaction(async (tx) => { ... })                        │
│                                                                    │
│   1. Validate products + stock từng item                           │
│   2. Generate order code (ORD-YYYYMMDD-XXX)                        │
│   3. Tính giá: subtotal + voucher + shipping = totalAmount         │
│   4. Apply voucher (check active/expire/limit/min order)           │
│   5. Create Order + OrderItem + Payment + StatusHistory            │
│   6. Trừ stock + ghi InventoryTransaction (ORDER_DEDUCT)           │
│   7. Xoá ordered items khỏi cart (skip cho guest)                  │
│   8. Tăng voucher.usedCount + tạo VoucherUsage                     │
│                                                                    │
│  Nếu BẤT KỲ BƯỚC NÀO fail → rollback HẾT (atomicity)               │
└────────────────────────────────────────────────────────────────────┘
       │
       ▼ (sau commit)
┌────────────────────────────────────────────────────────────────────┐
│  9. Gửi email confirmation (fire-and-forget)                       │
│  10. Notify admin/staff (fire-and-forget)                          │
│  11. Check low-stock alert (fire-and-forget)                       │
└────────────────────────────────────────────────────────────────────┘
       │
       ▼
   Return order
```

🔑 **Pattern then chốt:**
- **Inside transaction**: critical data integrity (stock, payment, voucher).
- **Outside transaction**: side effects (email, notification). Email fail KHÔNG rollback order.

---

## 🗺️ Sơ đồ flow đầy đủ

```
[Frontend: /thanh-toan]
   ↓
   User fill form: address, payment method, voucher
   User click "Đặt hàng"
   ↓
[apiClient.post('/api/orders', payload)]
   ↓
[Backend: routes/orderRoute.ts]
   ↓ optionalAuth (allow guest)
[Backend: orderController.createOrder]
   ↓ req.body → service
[Backend: orderService.createOrder] ← FILE NÀY
   ↓
   ┌──────────────────────────────────┐
   │ prisma.$transaction              │
   │                                  │
   │  ├─ 1. Validate products         │
   │  │   - findUnique mỗi product    │
   │  │   - Check status='ACTIVE'     │
   │  │   - Check stock đủ            │
   │  │   (nếu hasVariants → check variant)│
   │  │                                  │
   │  ├─ 2. generateOrderCode()       │
   │  │   ORD-20260518-001            │
   │  │                                  │
   │  ├─ 3. Compute pricing            │
   │  │   subtotal = sum(unitPrice * qty)│
   │  │                                  │
   │  ├─ 4. Apply voucher              │
   │  │   - Find voucher by code      │
   │  │   - Check active/expire/limit │
   │  │   - Compute discountAmount     │
   │  │                                  │
   │  ├─ 5. Create Order              │
   │  │   nested: items, payment,     │
   │  │           statusHistory       │
   │  │                                  │
   │  ├─ 6. Deduct stock              │
   │  │   For each item:               │
   │  │     - tx.product.update OR    │
   │  │       tx.productVariant.update│
   │  │     - tx.inventoryTransaction.create│
   │  │     - Check low-stock (out tx) │
   │  │                                  │
   │  ├─ 7. Clear cart (auth user)   │
   │  │                                  │
   │  └─ 8. Voucher usage             │
   │      - VoucherUsage.create       │
   │      - voucher.usedCount++       │
   └──────────────────────────────────┘
   ↓ COMMIT
   ↓
[After transaction - fire and forget]
   ├─ sendOrderConfirmationEmail (Gmail SMTP)
   └─ createBulkNotifications (Admin + Staff)
   ↓
[Return order to controller]
   ↓
[Controller: res.status(201).json({success: true, data: order})]
   ↓
[Frontend nhận response]
   ↓
   ├─ Nếu COD/BANK → /xac-nhan-don-hang/:orderId
   └─ Nếu VNPAY → gọi createVNPayUrl → redirect VNPay
```

---

## 📁 Đọc code chi tiết: `orderService.ts` line-by-line

**📁 `backend/src/services/orderService.ts:32-294`** (full hàm createOrder)

### Input type definition (line 17-30)

```typescript
interface CreateOrderInput {
  items: Array<{ productId: string; quantity: number; variantId?: string }>;
  paymentMethod: PaymentMethod;       // 'COD' | 'VNPAY' | 'BANK_TRANSFER'
  recipientName: string;
  recipientPhone: string;
  shippingProvince: string;
  shippingDistrict: string;
  shippingWard: string;
  shippingAddress: string;
  notes?: string;                      // 👉 Optional
  voucherCode?: string;
  shippingFee?: number;
  guestEmail?: string;                 // 🔑 Cần nếu userId = null
}
```

### Hàm chính (line 32)

```typescript
export const createOrder = async (
  userId: string | null,    // 🔑 null = guest checkout
  input: CreateOrderInput
) => {
  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
      // 8 bước nằm trong đây
    });
  } catch (error) {
    // ⚠️ Handle CHECK constraint violation (race condition safety net)
    if (error instanceof Prisma.PrismaClientKnownRequestError ||
        (error as any)?.message?.includes('stock_non_negative')) {
      throw ApiError.badRequest('Không đủ tồn kho — vui lòng tải lại trang và thử lại');
    }
    throw error;
  }
  
  // After transaction: fire-and-forget side effects
  // (email, notification — outside transaction để không block)
};
```

🔑 **Tại sao try-catch quanh `$transaction`?**
- Database có CHECK constraint `stock_non_negative` — nếu race condition trừ stock âm, DB reject.
- Em catch error và trả message thân thiện cho user.

---

### Bước 1: Validate products + stock (line 36-70)

```typescript
const products = await Promise.all(
  input.items.map(async (item) => {
    // 🔑 1.1 Find product
    const product = await tx.product.findUnique({
      where: { id: item.productId },
      include: { images: { where: { isPrimary: true }, take: 1 } },
      //                    ▲
      //                    💡 Chỉ lấy primary image để snapshot vào OrderItem
    });

    // 🔑 1.2 Check product ACTIVE
    if (!product || product.status !== 'ACTIVE') {
      throw ApiError.badRequest(`Sản phẩm không còn được bán`);
    }

    let variant = null;
    if (product.hasVariants) {
      // 🔑 1.3 Product có variant — phải có variantId
      if (!item.variantId) {
        throw ApiError.badRequest(`Vui lòng chọn biến thể cho sản phẩm "${product.name}"`);
      }
      
      // 🔑 1.4 Find variant
      variant = await tx.productVariant.findFirst({
        where: { id: item.variantId, productId: product.id, isActive: true },
        include: { attributes: true },
      });
      if (!variant) {
        throw ApiError.badRequest(`Không tìm thấy biến thể cho sản phẩm "${product.name}"`);
      }
      
      // 🔑 1.5 Check stock variant
      if (variant.stockQuantity < item.quantity) {
        throw ApiError.badRequest(`Biến thể của sản phẩm "${product.name}" không đủ tồn kho`);
      }
    } else {
      // 🔑 1.6 Product không variant — check stock product
      if (product.stockQuantity < item.quantity) {
        throw ApiError.badRequest(`Sản phẩm "${product.name}" không đủ tồn kho`);
      }
    }

    return { product, variant, quantity: item.quantity, variantId: item.variantId };
  }),
);
```

🔑 **Pattern `Promise.all`**: chạy parallel cho nhiều item — nhanh hơn loop tuần tự. Tuy nhiên vẫn trong transaction nên không có race condition giữa các item của cùng order.

---

### Bước 2: Generate order code (line 73)

```typescript
const orderCode = await generateOrderCode();
// 👉 Format: ORD-20260518-001 (date + sequential)
```

**📁 `backend/src/utils/orderCode.ts`** (đại loại):
```typescript
export const generateOrderCode = async (): Promise<string> => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  // 20260518
  
  // Count orders today để biết sequential
  const todayCount = await prisma.order.count({
    where: { createdAt: { gte: startOfDay(new Date()) } },
  });
  
  return `ORD-${date}-${String(todayCount + 1).padStart(3, '0')}`;
};
```

🔑 **Edge case**: 2 order cùng giây có thể trùng code. Em chấp nhận risk vì rate đặt hàng thấp. Production thật sẽ dùng sequence DB.

---

### Bước 3: Compute pricing (line 75-106)

```typescript
let subtotal = new Prisma.Decimal(0);
//             ▲
//             💡 Dùng Prisma.Decimal — chống lỗi float khi cộng tiền

const orderItems = products.map(({ product, variant, quantity, variantId }) => {
  // 🔑 3.1 Resolve giá: ưu tiên variant price nếu có, lấy discount từ product
  const resolved = resolveProductPricing({
    productPrice: product.price,
    productDiscountPrice: product.discountPrice,
    variantPrice: variant?.price ?? null,
  });
  
  const unitPrice = resolved.discountPrice ?? resolved.price;
  //                                          ▲
  //                                          Ưu tiên giá KM nếu có
  
  const totalPrice = unitPrice.mul(quantity);
  subtotal = subtotal.add(totalPrice);

  // 🔑 3.2 Snapshot variantAttributes vào JSON
  const variantAttributes = variant
    ? JSON.stringify(
        Object.fromEntries(variant.attributes.map((a) => [a.name, a.value])),
      )
    // Vd: '{"Size":"7","Material":"Vàng"}'
    : null;

  // 🔑 3.3 Build OrderItem data với snapshot fields
  return {
    productId: product.id,
    variantId: variantId ?? null,
    productName: product.name,           // 🔑 SNAPSHOT
    productSlug: product.slug,           // 🔑 SNAPSHOT (cho reorder link)
    productImage: product.images[0]?.url ?? null,  // 🔑 SNAPSHOT
    variantAttributes,                    // 🔑 SNAPSHOT
    quantity,
    unitPrice,
    costPrice: variant?.costPrice ?? product.costPrice ?? null,  // 🔑 SNAPSHOT for profit calc
    totalPrice,
  };
});

const shippingFee = new Prisma.Decimal(input.shippingFee ?? 0);
let discountAmount = new Prisma.Decimal(0);
```

🔑 **Tại sao dùng `Prisma.Decimal`?**
- Prisma trả về Decimal object cho field `@db.Decimal(12, 2)`.
- Phép tính: `decimal.add()`, `.mul()`, `.div()`, `.lt()`, ...
- KHÔNG dùng `+`, `*` thông thường (sẽ thành number, mất precision).

---

### Bước 4: Apply voucher (line 112-147)

```typescript
let voucherId: string | null = null;

if (input.voucherCode) {
  // 🔑 4.1 Find voucher by code
  const voucher = await tx.voucher.findUnique({
    where: { code: input.voucherCode }
  });
  if (!voucher || !voucher.isActive) {
    throw ApiError.badRequest('Mã giảm giá không hợp lệ hoặc đã bị vô hiệu hóa');
  }

  // 🔑 4.2 Check expire
  const now = new Date();
  if (now < voucher.validFrom || now > voucher.validTo) {
    throw ApiError.badRequest('Mã giảm giá đã hết hạn');
  }

  // 🔑 4.3 Check global usage limit
  if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
    throw ApiError.badRequest('Mã giảm giá đã đạt giới hạn sử dụng');
  }

  // 🔑 4.4 Check min order value
  if (voucher.minOrderValue && subtotal.lt(voucher.minOrderValue)) {
    throw ApiError.badRequest(
      `Giá trị đơn hàng tối thiểu để áp dụng mã này là ${Number(voucher.minOrderValue).toLocaleString('vi-VN')}₫`
    );
  }

  // 🔑 4.5 Check per-user usage (skip cho guest)
  if (voucher.usageLimitPerUser && userId) {
    const userUsageCount = await tx.voucherUsage.count({
      where: { voucherId: voucher.id, userId },
    });
    if (userUsageCount >= voucher.usageLimitPerUser) {
      throw ApiError.badRequest('Bạn đã đạt giới hạn sử dụng mã giảm giá này');
    }
  }

  // 🔑 4.6 Compute discount theo type
  if (voucher.type === 'PERCENTAGE') {
    discountAmount = subtotal.mul(voucher.value).div(100);
    // Vd: subtotal=1tr, value=10 → discount=100k
  } else if (voucher.type === 'FIXED_AMOUNT') {
    discountAmount = voucher.value;
    // Vd: value=50000 → discount=50k
  } else if (voucher.type === 'FREE_SHIPPING') {
    discountAmount = shippingFee;
    // Vd: shippingFee=30k → discount=30k (offset hết phí ship)
  }

  voucherId = voucher.id;
}

const totalAmount = subtotal.add(shippingFee).sub(discountAmount);
//                            ▲                          ▲
//                            + ship                     - discount
```

🔑 **Negative total guard:** Line 160 chuyển `totalAmount < 0` thành 0 để tránh DB error.

---

### Bước 5: Create Order (line 152-187)

```typescript
const order = await tx.order.create({
  data: {
    orderCode,
    userId: userId ?? undefined,
    //              ▲
    //              💡 undefined → Prisma bỏ qua field. null → set null trong DB.
    guestEmail: userId ? undefined : input.guestEmail,
    //          ▲
    //          🔑 Có userId thì KHÔNG set guestEmail (XOR).
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount: totalAmount.lt(0) ? new Prisma.Decimal(0) : totalAmount,
    voucherId,
    recipientName: input.recipientName,
    recipientPhone: input.recipientPhone,
    shippingProvince: input.shippingProvince,
    shippingDistrict: input.shippingDistrict,
    shippingWard: input.shippingWard,
    shippingAddress: input.shippingAddress,
    notes: input.notes,
    status: 'PENDING',           // 🔑 Initial status
    
    // 🔑 NESTED CREATE — Prisma feature
    items: { create: orderItems },
    
    payment: {
      create: {
        method: input.paymentMethod,
        status: 'PENDING',        // 🔑 Chưa thanh toán
        amount: totalAmount.lt(0) ? new Prisma.Decimal(0) : totalAmount,
      },
    },
    
    statusHistory: {
      create: {
        fromStatus: null,         // 🔑 null = đơn mới (chưa có status trước)
        toStatus: 'PENDING',
        changedBy: userId ?? undefined,
      },
    },
  },
  include: { items: true, payment: true },  // 🔑 Return kèm items + payment để dùng tiếp
});
```

🔑 **Nested create:** Prisma magic — 1 statement tạo:
- 1 Order
- N OrderItem
- 1 Payment
- 1 OrderStatusHistory

Tương đương 4 lần `INSERT` riêng nhưng atomic trong 1 query.

---

### Bước 6: Deduct stock + InventoryTransaction (line 189-225)

```typescript
// 🔑 6.1 Build lookup map productId:variantId → orderItem.id
//   để liên kết InventoryTransaction.orderItemId
const orderItemMap = new Map(
  order.items.map((oi) => [`${oi.productId}:${oi.variantId ?? ''}`, oi.id]),
);

for (const { product, variant, quantity, variantId } of products) {
  if (variant && variantId) {
    // 🔑 6.2a Trừ variant stock
    await tx.productVariant.update({
      where: { id: variantId },
      data: { stockQuantity: { decrement: quantity } },
      //                       ▲
      //                       💡 Atomic decrement — Prisma sinh SQL:
      //                       UPDATE ... SET stockQuantity = stockQuantity - $1
      //                       Race-condition-safe ở DB level.
    });
    
    // 🔑 6.2b Rollup product stock = sum(variant.stockQuantity)
    await rollupProductStock(tx, product.id);
  } else {
    // 🔑 6.3 Trừ product stock (no variant)
    await tx.product.update({
      where: { id: product.id },
      data: { stockQuantity: { decrement: quantity } },
    });
  }
  
  // 🔑 6.4 Ghi inventory transaction (audit kho)
  await tx.inventoryTransaction.create({
    data: {
      productId: product.id,
      variantId: variantId ?? null,
      type: 'ORDER_DEDUCT',                              // 🔑 enum InventoryType
      quantity: -quantity,                                // 🔑 ÂM để biết là trừ
      reason: `Order ${orderCode}`,
      staffId: userId ?? undefined,
      orderId: order.id,                                  // 🔑 Link đến order
      orderItemId: orderItemMap.get(`${product.id}:${variantId ?? ''}`),
    },
  });
  
  // 🔑 6.5 Check low stock alert (fire-and-forget, ngoài transaction effect)
  checkAndNotifyLowStock(product.id).catch((err) =>
    console.error('[Notification] Low stock check failed:', err.message),
  );
}
```

🔑 **Pattern Audit Trail:**
- Mọi thay đổi stock đều ghi vào `InventoryTransaction`.
- Loại: `IMPORT`, `EXPORT`, `ADJUSTMENT`, `ORDER_DEDUCT`, `RETURN_ADD`.
- Quantity dương = nhập kho, âm = xuất kho.
- Liên kết với order/orderItem/grn/staff để truy nguồn.

---

### Bước 7: Clear cart (line 227-238)

```typescript
if (userId) {
  await tx.cartItem.deleteMany({
    where: {
      userId,
      OR: input.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId ?? null,
      })),
    },
  });
}
```

🔑 **Skip cho guest** vì guest không có cart trong DB (chỉ ở localStorage frontend).

🔑 **`OR` clause:** Xoá nhiều item cùng lúc bằng 1 query thay vì loop.

---

### Bước 8: Voucher usage (line 240-251)

```typescript
if (voucherId) {
  // 🔑 8.1 Tạo VoucherUsage record CHỈ cho user đã đăng nhập
  //   (để track per-user limit)
  if (userId) {
    await tx.voucherUsage.create({
      data: { voucherId, userId, orderId: order.id },
    });
  }
  
  // 🔑 8.2 Tăng usedCount counter (cả guest)
  await tx.voucher.update({
    where: { id: voucherId },
    data: { usedCount: { increment: 1 } },
    //                   ▲
    //                   Atomic increment, race-condition-safe
  });
}
```

🔑 **Decision:** Guest order vẫn count `usedCount` (chống abuse voucher), nhưng KHÔNG tạo VoucherUsage (không có userId để track per-user).

---

### Sau transaction: Side effects (line 263-294)

```typescript
// 🔑 9. Gửi email confirmation (KHÔNG await trong transaction)
const recipientEmail = userId
  ? (await prisma.user.findUnique({ where: { id: userId }, select: { email: true } }))?.email
  : input.guestEmail;

if (recipientEmail) {
  sendOrderConfirmationEmail(recipientEmail, result).catch((err) =>
    console.error('[Email] Order confirmation failed:', err.message)
  );
  //  ▲
  //  💡 .catch() chỉ log, KHÔNG throw — fire-and-forget.
  //  Email fail không ảnh hưởng order đã commit.
}

// 🔑 10. Notify admin/staff về đơn mới
prisma.user
  .findMany({
    where: { role: { in: ['ADMIN', 'STAFF'] }, isActive: true },
    select: { id: true },
  })
  .then((staffUsers) => {
    if (staffUsers.length === 0) return;
    const itemCount = result.items.length;
    const totalFormatted = Number(result.totalAmount).toLocaleString('vi-VN');
    return createBulkNotifications(
      staffUsers.map((u) => u.id),
      {
        type: 'NEW_ORDER',
        title: `Đơn hàng mới #${result.orderCode}`,
        message: `${input.recipientName} đặt ${itemCount} sản phẩm, tổng ${totalFormatted}đ (${input.paymentMethod})`,
        linkUrl: `/quan-tri/don-hang/${result.id}`,
      },
    );
  })
  .catch((err) => console.error('[Notification] New order notification failed:', err.message));

return result;
```

🔑 **Tại sao fire-and-forget?**
- Email/notification chậm (~500ms-2s).
- Nếu await, user phải chờ trang loading.
- Email fail (Gmail server down) KHÔNG nên block đặt hàng — order đã trong DB.

---

## ⚠️ Phần 9 — Race Condition Stock

**Scenario:** 2 user cùng đặt sản phẩm cuối cùng (stock = 1).

### Vấn đề

```
User A (transaction A)              User B (transaction B)
─────────────────────────           ─────────────────────────
SELECT stock = 1
                                    SELECT stock = 1
Check stock >= 1 ✓
                                    Check stock >= 1 ✓
UPDATE stock = 0
COMMIT
                                    UPDATE stock = -1  ⚠️
                                    COMMIT
```

Stock thành **-1** → bán hơn số có!

### Em mitigate thế nào?

1. **Atomic decrement** (`{ decrement: quantity }`) thay vì read-then-write:
   ```sql
   UPDATE products SET stock = stock - 1 WHERE id = 'xxx'
   ```
   Atomic ở DB level, không có window race.

2. **CHECK constraint** ở DB:
   ```sql
   CHECK (stockQuantity >= 0)
   ```
   Khi UPDATE làm stock âm → DB reject với error `stock_non_negative`.

3. **Try-catch** ở service:
   ```typescript
   try { await prisma.$transaction(...) }
   catch (error) {
     if (error.message.includes('stock_non_negative')) {
       throw ApiError.badRequest('Không đủ tồn kho...');
     }
   }
   ```

🔑 **Result:** User B nhận thông báo "không đủ tồn kho", phải refresh page và đặt lại.

⚠️ **Vẫn còn edge case:** Trong cùng 1 transaction A trước UPDATE, check stock vẫn pass (read isolation level). Nhưng UPDATE atomic + CHECK constraint chặn được.

---

## 📌 Tóm tắt 5 ý chính

1. **Toàn bộ create order nằm trong 1 `prisma.$transaction`** — atomicity guarantee.
2. **8 bước**: validate → orderCode → pricing → voucher → create Order/Item/Payment → stock + InventoryTx → clear cart → voucher usage.
3. **Snapshot pattern** ở OrderItem — `productName/Slug/Image/costPrice` lưu tại lúc đặt.
4. **Fire-and-forget side effects** sau transaction: email, notification, low-stock check.
5. **Race condition mitigation**: atomic `decrement` + CHECK constraint + try-catch friendly message.

---

## ❓ Q&A cố vấn (25 câu)

### 1. "Tại sao em phải dùng transaction?"

> Vì đặt hàng = 8 thao tác liên quan nhau (validate, tạo order, tạo item, tạo payment, trừ stock, tạo inventory tx, xoá cart, update voucher). Nếu không transaction:
> - Tạo Order xong, trừ stock fail → đơn "ma" không trừ kho → bán quá.
> - Trừ stock xong, tạo Payment fail → mất stock, đơn không có thanh toán.
> - Tạo Order xong, server crash → state inconsistent.
>
> Transaction = all-or-nothing → đảm bảo data integrity.

### 2. "Em validate stock 2 lần (FE + BE) sao phải?"

> - **Frontend** check: UX tốt (báo ngay khi user thấy "hết hàng" trước khi submit).
> - **Backend** check: SECURITY (frontend có thể bypass, attacker gửi direct request).
>
> Backend ALWAYS source of truth. Frontend chỉ là filter sớm.

### 3. "2 user cùng đặt sản phẩm cuối — em chống bán quá thế nào?"

> 3 layer:
> 1. **Atomic decrement** `{ decrement: 1 }` thay vì read-then-write.
> 2. **CHECK constraint** `stockQuantity >= 0` ở DB.
> 3. **Try-catch error** trả message thân thiện.
>
> Best case: 1 user thành công, 1 user nhận "không đủ tồn kho". Không có bán quá.
>
> **Edge case:** isolation level READ COMMITTED có thể cho phép cả 2 transaction qua check stock = 1 ban đầu, nhưng UPDATE thứ 2 sẽ fail CHECK → reject.

### 4. "OrderCode em sinh thế nào? Có thể trùng không?"

> Format: `ORD-YYYYMMDD-XXX` (vd: ORD-20260518-001).
>
> Cách sinh:
> ```typescript
> const count = await prisma.order.count({ where: { createdAt: { gte: startOfDay() } } });
> return `ORD-${date}-${String(count + 1).padStart(3, '0')}`;
> ```
>
> **Risk trùng:** 2 order cùng giây có thể count cùng số → trùng code. Em chấp nhận vì:
> - Volume capstone thấp.
> - `@unique` constraint → insert thứ 2 fail, transaction rollback.
>
> Production thật sẽ dùng PostgreSQL sequence.

### 5. "Email gửi fail thì sao? Đơn hàng có rollback không?"

> KHÔNG. Email là **side effect** ngoài transaction:
> ```typescript
> sendOrderConfirmationEmail(...).catch((err) => console.error(err));
> //                                ▲
> //                                Fire-and-forget, không throw
> ```
>
> Order đã commit ở DB. Email fail chỉ log lỗi.
>
> **So sánh thực tế:** Shopee, Tiki cũng vậy. Email là async kênh notification, không phải critical path.

### 6. "Voucher PERCENTAGE 50% + min order 1tr — em check ở đâu?"

> Trong bước 4, before applying:
> ```typescript
> if (voucher.minOrderValue && subtotal.lt(voucher.minOrderValue)) {
>   throw ApiError.badRequest(`Giá trị tối thiểu là ${voucher.minOrderValue}`);
> }
> ```
>
> `subtotal.lt(...)` = less than. Nếu fail → throw error → transaction rollback.

### 7. "InventoryTransaction để làm gì? Sao không chỉ giảm stockQuantity?"

> InventoryTransaction là **audit ledger** cho mọi thay đổi stock:
>
> | Type | Quantity | Khi nào tạo |
> |------|----------|-------------|
> | IMPORT | +N | GRN confirm |
> | EXPORT | -N | Admin manual xuất |
> | ADJUSTMENT | ±N | Kiểm kê fix |
> | ORDER_DEDUCT | -N | Đặt hàng |
> | RETURN_ADD | +N | Return approved |
>
> Lợi ích:
> - Admin xem "stock A giảm 5 ngày qua từ đâu?" → query inventoryTransaction.
> - Tính revenue/cogs theo period (cần costPrice tại lúc bán).
> - Audit fraud (nhân viên trộm kho?).

### 8. "Snapshot product trong OrderItem — sau này admin sửa giá đơn cũ có đổi không?"

> KHÔNG. Order item lưu `productName`, `productSlug`, `productImage`, `unitPrice`, `costPrice` tại lúc đặt.
>
> Admin update Product → KHÔNG ảnh hưởng OrderItem cũ.
>
> Lợi ích:
> - User mở "Lịch sử đơn hàng" thấy đúng giá đã trả.
> - Tính doanh thu chính xác (revenue = sum unitPrice tại lúc bán).
> - Lợi nhuận chính xác (profit = unitPrice - costPrice tại lúc bán).

### 9. "Em có rate limit cho /api/orders không?"

> Hiện tại KHÔNG. Có thể improve:
> - Rate limit 5 order/user/phút → chống script đặt spam.
> - CAPTCHA cho guest checkout → chống bot.
>
> Capstone scope giới hạn, em chưa làm.

### 10. "Cart trừ cart sau khi đặt — sao không trừ trước?"

> Em trừ SAU khi commit transaction. Lý do:
> - Nếu transaction fail → cart vẫn còn → user retry đặt lại.
> - Nếu trừ trước commit → transaction rollback → mất cả order lẫn cart → UX tệ.
>
> Trong transaction, em xoá cart **trong cùng `$transaction`** → cùng commit/rollback.

### 11. "Voucher userlimit 1, em tạo VoucherUsage để track per-user. Nếu order cancel thì sao?"

> Hiện tại: VoucherUsage tồn tại vĩnh viễn. User cancel order → vẫn count đã dùng voucher.
>
> Trade-off:
> - **Pro**: Chống abuse — user cancel rồi đặt lại nhiều lần để dùng voucher.
> - **Con**: User cancel chính đáng cũng "mất" voucher.
>
> Có thể improve: cho phép refund voucher khi cancel order trong < 5 phút.

### 12. "Guest checkout — guestEmail dùng để làm gì?"

> 3 mục đích:
> 1. Gửi email confirmation đơn hàng.
> 2. **Auto-claim** sau này: nếu user đăng ký với email đó, order cũ tự gắn vào account.
> 3. Track order via email + order code (không cần đăng nhập).
>
> @@index([guestEmail]) trên Order để query nhanh.

### 13. "Sao em không await `sendOrderConfirmationEmail`?"

> Vì email chậm (~500ms-2s). Nếu await:
> - User chờ lâu hơn → UX kém.
> - Email server fail → 504 timeout → user thấy "đặt hàng fail" dù DB đã save → confused.
>
> Fire-and-forget: email fail thì log + cron retry sau, order vẫn ok.

### 14. "Có thể implementation chỗ này tốt hơn không?"

> Có thể improve:
> 1. **Queue email/notification** (Bull, BullMQ) thay vì fire-and-forget → retry tự động.
> 2. **Distributed lock** trên product để chống race condition tốt hơn.
> 3. **Saga pattern** nếu micro-services → mỗi step là 1 service.
>
> Capstone single-monolith, em làm đơn giản.

### 15. "OrderStatusHistory để làm gì?"

> Audit trail mỗi lần đổi status:
> ```
> fromStatus=null, toStatus=PENDING, changedBy=user, at=2026-05-18 10:00
> fromStatus=PENDING, toStatus=CONFIRMED, changedBy=admin, at=2026-05-18 11:00
> fromStatus=CONFIRMED, toStatus=PACKAGING, changedBy=staff, at=2026-05-18 14:00
> ...
> ```
>
> Frontend hiển thị **timeline** trong trang chi tiết đơn hàng.

### 16. "Tại sao bước 3 tính tiền dùng `resolveProductPricing`?"

> Logic giá phức tạp:
> - Product có giá `price`, optional `discountPrice` (giá KM).
> - Variant có giá riêng `price`, không có discount riêng (lấy từ product).
>
> Function `resolveProductPricing` xử lý 4 case:
> 1. Variant price + product discount → ưu tiên variant price, áp dụng discount %.
> 2. Variant price không có → product price.
> 3. Có discount → dùng discountPrice.
> 4. Không discount → dùng price.
>
> Tách function để test dễ + tái sử dụng.

### 17. "Pricing decimal vs number — em có gặp lỗi gì không?"

> Có 1 lần: trả response JSON, Prisma.Decimal serialize thành string `"1000000.00"` thay vì number `1000000`. Frontend không tính được.
>
> Fix: convert `Number(...)` trước khi trả về client.

### 18. "Em có ghi log gì cho debug không?"

> Có `console.error` cho mọi fire-and-forget fail:
> - Email fail.
> - Notification fail.
> - Low-stock check fail.
>
> Production thật cần structured logging (Winston, Pino) + Sentry. Capstone không cần.

### 19. "Nếu user F5 trang sau khi click 'Đặt hàng', có tạo 2 đơn không?"

> Hiện tại CÓ THỂ — em chưa có idempotency key.
>
> Improve: client sinh `idempotencyKey` UUID trước khi click, gửi kèm. Backend check key đã dùng chưa, nếu rồi → trả order cũ thay vì tạo mới.
>
> Capstone chưa làm.

### 20. "Em có log payload create order vào audit không?"

> Có. `auditLogger` middleware log mọi POST/PUT/DELETE.
>
> Sanitize: password, token, credit card. Body shipping address/items → log đầy đủ để admin debug.

### 21. "OrderItem có thể bị xoá khi xoá Order không?"

> Có, qua `onDelete: Cascade`:
> ```prisma
> model OrderItem {
>   order Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
> }
> ```
>
> Nhưng em KHÔNG bao giờ delete Order — soft delete qua status CANCELLED hoặc RETURNED. Cascade chỉ phòng case admin tools.

### 22. "Em có gửi cảnh báo low-stock không?"

> Có. `checkAndNotifyLowStock(productId)` sau khi trừ stock:
> - Đọc `Product.minStockLevel` (default 5).
> - Nếu `stockQuantity <= minStockLevel` → create Notification cho ADMIN/STAFF.
>
> Fire-and-forget, không block order.

### 23. "Sao em không validate variantId thuộc productId trước khi vào transaction?"

> Em CÓ validate trong transaction (line 52-58):
> ```typescript
> variant = await tx.productVariant.findFirst({
>   where: { id: item.variantId, productId: product.id, isActive: true },
> });
> if (!variant) throw ApiError.badRequest(...);
> ```
>
> Trong transaction giữ atomicity: nếu variant không hợp lệ → transaction rollback toàn bộ.

### 24. "Em xử lý variantAttributes JSON như thế nào ở frontend?"

> Snapshot JSON string trong OrderItem:
> ```
> '{"Size":"7","Material":"Vàng"}'
> ```
>
> Frontend `JSON.parse` rồi render:
> ```tsx
> {Object.entries(JSON.parse(item.variantAttributes)).map(([k,v]) =>
>   <span>{k}: {v}</span>
> )}
> ```

### 25. "Em có cancel order workflow không?"

> Có. Customer cancel khi `status === 'PENDING'`. Admin cancel bất kỳ status nào (trừ DELIVERED, RETURNED).
>
> Khi cancel:
> 1. Update `Order.status = CANCELLED` + StatusHistory.
> 2. Hoàn stock: `Product.stockQuantity { increment: quantity }` + InventoryTransaction type=RETURN_ADD.
> 3. Update Payment.status = nếu PAID thì REFUND_PENDING.
> 4. Gửi email cancellation.
>
> Tất cả trong transaction.

---

## 🔗 Cross-link

- [22 — Database Prisma Schema](./22-database-prisma-schema.md) — Order, OrderItem, Payment models
- [50 — Cart Checkout](./50-cart-checkout.md) — frontend checkout form
- [60 — VNPay Flow](./60-vnpay-flow.md) — payment sau khi tạo order

> **Tiếp theo:** [`60-vnpay-flow.md`](./60-vnpay-flow.md) — VNPay payment integration
