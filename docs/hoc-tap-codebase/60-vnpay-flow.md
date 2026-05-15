# 60 — VNPay Payment Flow (TỐI QUAN TRỌNG)

> 🎯 **Mục tiêu:** Hiểu chi tiết tích hợp VNPay — IPN, Return URL, signature verification, edge cases. Cố vấn CHẮC CHẮN sẽ hỏi.

---

## ⏱️ 5 phút hiểu nhanh

```
┌────────────────────────────────────────────────────────────────────┐
│  VNPay là cổng thanh toán VN. Em tích hợp qua npm package vnpay.   │
│                                                                    │
│  Kiến trúc DUAL CALLBACK:                                          │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  1. IPN (Instant Payment Notification)                      │   │
│  │     - Server-to-server callback                             │   │
│  │     - VNPay → backend của em                                │   │
│  │     - AUTHORITATIVE — dùng để update DB                     │   │
│  │     - Đến kể cả khi user đóng browser                       │   │
│  │                                                             │   │
│  │  2. Return URL                                              │   │
│  │     - Browser redirect                                      │   │
│  │     - VNPay → frontend của em                               │   │
│  │     - DISPLAY ONLY — không update DB                        │   │
│  │     - Chỉ để hiện UI cho user                               │   │
│  └─────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────┘
```

🔑 **3 file then chốt:**
- `backend/src/services/paymentService.ts` — Core logic (433 dòng)
- `backend/src/utils/vnpayClient.ts` — VNPay SDK singleton
- `backend/src/utils/generateVnpTxnRef.ts` — Generate unique reference

---

## 🗺️ Sơ đồ flow đầy đủ

```
[User chọn VNPay ở Checkout, click "Đặt hàng"]
       │
       ▼ POST /api/orders
[Backend tạo Order: status=PENDING, payment={method:VNPAY, status:PENDING}]
       │
       ▼ Trả về order với orderId
[Frontend] gọi POST /api/payments/vnpay/create-url { orderId }
       │
       ▼
[Backend: createVNPayUrl]
   1. Validate order (status PENDING, payment method VNPAY, chưa PAID)
   2. Generate vnp_TxnRef unique (ORDER_CODE-RANDOM-TIMESTAMP)
   3. Save txnRef vào Payment.transactionId
   4. Build URL với HMAC-SHA512 signature
       │
       ▼ Trả { paymentUrl }
[Frontend] window.location.href = paymentUrl
       │
       ▼
[Browser redirect đến VNPay sandbox]
       │
       ▼
[User nhập thông tin thẻ ATM, OTP, ...]
       │
       ▼
   ┌────────────────────────────────────────────────────┐
   │  VNPay xử lý thanh toán                            │
   │                                                    │
   │  Song song 2 callback:                             │
   │                                                    │
   │  ┌──────────────────┐    ┌──────────────────┐     │
   │  │  A. IPN          │    │  B. Return URL   │     │
   │  │  (server-server) │    │  (browser)       │     │
   │  └──────────────────┘    └──────────────────┘     │
   └────────────────────────────────────────────────────┘
           │                          │
           ▼                          ▼
   GET /api/payments/         GET /ket-qua-thanh-toan
   vnpay/ipn?vnp_*            ?vnp_*
           │                          │
           ▼                          ▼
   [Backend: handleVNPayIpn]   [Frontend: PaymentResult]
   1. Verify HMAC                 1. Gọi /api/payments/
   2. Find Payment by txnRef         vnpay/verify-return
   3. Check amount                ↓
   4. Idempotent check            [Backend: verifyVNPayReturn]
   5. Edge cases                  - Verify HMAC
   6. Update Payment.status       - Log to VNPayLog (DISPLAY_ONLY)
      → PAID                      - KHÔNG update DB
      Order.status → CONFIRMED    - Return current status
   7. Log to VNPayLog                ↓
      → MARKED_PAID              [Frontend hiển thị]
   8. Send email                  - "Thanh toán thành công"
   (fire-and-forget)              - Hoặc "Thanh toán fail"
           │
           ▼
   Response { RspCode: '00' } ──► VNPay
```

---

## 🔐 Phần 1 — Tạo VNPay URL (`createVNPayUrl`)

**📁 `backend/src/services/paymentService.ts:21-78`**

### Code đọc chi tiết

```typescript
export const createVNPayUrl = async (
  userId: string | null,
  input: VNPayCreateInput,
  ipAddr: string,
) => {
  // 🔑 1. Validate env config
  if (!env.VNPAY_RETURN_URL) {
    throw ApiError.badRequest('Cổng thanh toán VNPay chưa được cấu hình (thiếu VNPAY_RETURN_URL)');
  }

  // 🔑 2. Find order + payment
  const order = await prisma.order.findFirst({
    where: { id: input.orderId, ...(userId ? { userId } : {}) },
    //                          ▲
    //                          💡 Optional auth: nếu có userId, chỉ tìm order của user đó.
    //                          Nếu là guest, không filter userId.
    include: { payment: true },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
  if (!order.payment) throw ApiError.badRequest('Đơn hàng không có thông tin thanh toán');

  // 🔑 3. Check method = VNPAY
  if (order.payment.method !== 'VNPAY') {
    throw ApiError.badRequest('Đơn hàng này không sử dụng phương thức thanh toán VNPay');
  }

  // 🔑 4. Check chưa PAID
  if (order.payment.status === 'PAID') {
    throw ApiError.badRequest('Đơn hàng đã được thanh toán');
  }

  // 🔑 5. Check order PENDING
  if (order.status !== 'PENDING') {
    throw ApiError.badRequest('Đơn hàng đã được xử lý, không thể tạo URL thanh toán');
  }

  // 🔑 6. Sinh txnRef unique (correlation key)
  const txnRef = generateVnpTxnRef(order.orderCode);
  //             ▲
  //             💡 Format: ORDER_CODE-RANDOM-TIMESTAMP
  //             vd: ORD20260518001-A1B2C3-1716002400000
  
  // 🔑 7. Save txnRef vào Payment để IPN sau này tìm được
  await prisma.payment.update({
    where: { orderId: order.id },
    data: { transactionId: txnRef },
  });

  // 🔑 8. Build URL với VNPay SDK
  const vnpay = getVnpayClient();
  const now = new Date();
  const expireMinutes = env.VNPAY_PAYMENT_EXPIRES_MINUTES || 15;
  const expire = new Date(now.getTime() + expireMinutes * 60_000);

  const paymentUrl = vnpay.buildPaymentUrl({
    vnp_Amount: Number(order.totalAmount),  // 🔑 SDK auto × 100 (VNPay format)
    vnp_IpAddr: ipAddr,
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: `Thanh toan don hang ${order.orderCode} tai Linea Jewelry`,
    //              ▲
    //              💡 KHÔNG dấu tiếng Việt — VNPay yêu cầu
    vnp_OrderType: ProductCode.Other,
    vnp_ReturnUrl: env.VNPAY_RETURN_URL,    // 🔑 vd: http://localhost:8080/ket-qua-thanh-toan
    vnp_Locale: input.language === 'en' ? VnpLocale.EN : VnpLocale.VN,
    vnp_CreateDate: dateFormat(getDateInGMT7(now)),
    vnp_ExpireDate: dateFormat(getDateInGMT7(expire)),
    //              ▲
    //              💡 VNPay yêu cầu GMT+7. Phải explicit set vì server có thể UTC.
    ...(input.bankCode ? { vnp_BankCode: input.bankCode } : {}),
  });

  return { paymentUrl };
};
```

🔑 **Pattern then chốt:**
- **Mỗi lần gọi `createVNPayUrl` sinh `txnRef` MỚI.** Nếu user retry payment, txnRef cũ bị overwrite trong DB → IPN với txnRef cũ sẽ trả ORDER_NOT_FOUND.
- Đây là design choice em chấp nhận để đơn giản. Customer phải không pay 2 URL cùng lúc.

### VNPay URL trông thế nào?

```
https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?
  vnp_Amount=10500000              ← 105,000đ × 100
  &vnp_BankCode=NCB                 ← Tùy chọn
  &vnp_Command=pay
  &vnp_CreateDate=20260518100000    ← yyyyMMddHHmmss GMT+7
  &vnp_CurrCode=VND
  &vnp_ExpireDate=20260518101500    ← +15 phút
  &vnp_IpAddr=127.0.0.1
  &vnp_Locale=vn
  &vnp_OrderInfo=Thanh%20toan%20don%20hang%20ORD20260518001
  &vnp_OrderType=other
  &vnp_ReturnUrl=http%3A%2F%2Flocalhost%3A8080%2Fket-qua-thanh-toan
  &vnp_TmnCode=ABC123XYZ            ← Merchant code từ env
  &vnp_TxnRef=ORD20260518001-...
  &vnp_Version=2.1.0
  &vnp_SecureHash=abc123...         ← HMAC-SHA512 của tất cả param trên (alphabetic order)
```

🔑 **Signature HMAC-SHA512:** SDK tự build. Server ký bằng `VNPAY_SECRET_KEY`. VNPay verify với key đối xứng (em có cùng secret).

---

## 📡 Phần 2 — Handle IPN (`handleVNPayIpn`)

**📁 `backend/src/services/paymentService.ts:84-243`** — Phức tạp nhất file

### Sơ đồ 7 bước xử lý IPN

```
IPN received from VNPay
        │
        ▼
┌─────────────────────────────┐
│ 1. Verify HMAC signature    │ ◄── Sai chữ ký → reject (INVALID_SIGNATURE)
└──────────────┬──────────────┘
               ▼
┌─────────────────────────────┐
│ 2. Find Payment by txnRef   │ ◄── Không tìm thấy → reject (ORDER_NOT_FOUND)
└──────────────┬──────────────┘
               ▼
┌─────────────────────────────┐
│ 3. Check amount khớp        │ ◄── Sai amount → reject (AMOUNT_MISMATCH)
└──────────────┬──────────────┘
               ▼
┌─────────────────────────────┐
│ 4. Idempotent check         │ ◄── Đã PAID rồi → skip (DUPLICATE)
└──────────────┬──────────────┘
               ▼
┌─────────────────────────────┐
│ 5. Edge case A4:            │ ◄── User pay sau khi order cancel → flag refund
│    PAID_AFTER_CANCEL        │     (PAID_AFTER_CANCEL)
└──────────────┬──────────────┘
               ▼
┌─────────────────────────────┐
│ 6. Decide success/fail từ   │ Code 00+00 → MARKED_PAID
│    vnp_ResponseCode +       │ Code 07    → MARKED_PAID + flag review
│    vnp_TransactionStatus    │ Khác       → PAYMENT_FAILED
└──────────────┬──────────────┘
               ▼
┌─────────────────────────────┐
│ 7. Log VNPayLog + Response  │ Luôn return 200 OK với RspCode body
│    cho VNPay                │ (VNPay treat 200 = received regardless)
└─────────────────────────────┘
```

### Bước 1: Verify chữ ký (line 87-101)

```typescript
const txnRef = query.vnp_TxnRef ?? '';

let signatureValid = false;
try {
  const verified = getVnpayClient().verifyIpnCall(query as unknown as ReturnQueryFromVNPay);
  signatureValid = verified.isVerified;
} catch {
  signatureValid = false;
}

if (!signatureValid) {
  await logVNPay({
    payment: null, txnRef, query, signatureValid: false,
    action: 'INVALID_SIGNATURE', rspCode: '97', rspMessage: 'Invalid Checksum',
  });
  return { RspCode: '97', Message: 'Invalid Checksum' };
}
```

🔑 **Tại sao verify signature TRƯỚC TIÊN?**
- Nếu attacker giả mạo IPN (gửi request đến `/api/payments/vnpay/ipn` với fake data) → chữ ký sai → reject ngay.
- Bảo vệ DB không bị tampering.

🔑 **Tại sao log INVALID_SIGNATURE?**
- Để admin phát hiện **attempted fraud**. Nếu thấy nhiều INVALID_SIGNATURE → có người đang thử fake IPN.

### Bước 2: Find Payment (line 103-114)

```typescript
const payment = await prisma.payment.findFirst({
  where: { transactionId: txnRef },     // 🔑 Correlation
  include: { order: true },
});

if (!payment) {
  await logVNPay({
    payment: null, txnRef, query, signatureValid: true,
    action: 'ORDER_NOT_FOUND', rspCode: '01', rspMessage: 'Order not found',
  });
  return { RspCode: '01', Message: 'Order not found' };
}
```

🔑 **Tại sao có thể ORDER_NOT_FOUND?**
- User mở 2 tab pay 2 URL khác nhau (txnRef cũ + mới). IPN với txnRef cũ không match.
- VNPay gửi nhầm sang merchant khác.

### Bước 3: Check amount (line 116-125)

```typescript
const expectedX100 = Math.round(Number(payment.amount) * 100);
const receivedX100 = Number(query.vnp_Amount);

if (!Number.isFinite(receivedX100) || expectedX100 !== receivedX100) {
  await logVNPay({
    payment, txnRef, query, signatureValid: true,
    action: 'AMOUNT_MISMATCH', rspCode: '04', rspMessage: 'Invalid amount',
  });
  return { RspCode: '04', Message: 'Invalid amount' };
}
```

🔑 **× 100 vì VNPay format:** VNPay gửi `vnp_Amount` đã nhân 100 (vd: 105000đ → 10500000). Em dùng `Math.round` chống floating point error.

🔑 **Tại sao check amount?**
- Nếu attacker thay đổi `vnp_Amount` trong URL (vd: pay 100đ thay vì 1tr), chữ ký vẫn pass (nếu attacker cũng có secret), nhưng amount không khớp.
- **Defense in depth:** không chỉ trust signature.

### Bước 4: Idempotent check (line 127-134)

```typescript
if (payment.status === 'PAID') {
  await logVNPay({
    payment, txnRef, query, signatureValid: true,
    action: 'DUPLICATE', rspCode: '02', rspMessage: 'Order already confirmed',
  });
  return { RspCode: '02', Message: 'Order already confirmed' };
}
```

🔑 **Tại sao cần idempotent?**
- VNPay có thể gửi IPN 2-3 lần (network retry).
- Nếu update lần 2 → có thể duplicate side effects (gửi email 2 lần).
- Check `payment.status === 'PAID'` trước → skip nếu đã xử lý.

### Bước 5: Edge case PAID_AFTER_CANCEL (line 136-159)

```typescript
if (payment.order.status === 'CANCELLED' && query.vnp_ResponseCode === '00') {
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: 'REFUND_PENDING' },
      //              ▲
      //              💡 Tiền đã vào VNPay nhưng order đã huỷ
      //                 → flag refund cho admin xử lý thủ công
    });
    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        internalNotes: appendNote(
          payment.order.internalNotes,
          `[VNPAY ${new Date().toISOString()}] Khách thanh toán SAU KHI đơn đã huỷ — cần hoàn tiền (txnRef: ${txnRef})`,
        ),
      },
    });
  });
  await logVNPay({
    payment, txnRef, query, signatureValid: true,
    action: 'PAID_AFTER_CANCEL', rspCode: '02', rspMessage: 'Order already cancelled — refund pending',
  });
  return { RspCode: '02', Message: 'Order already cancelled' };
}
```

🔑 **Scenario:** User đặt order, đợi quá 15 phút không pay → admin auto-cancel order → user pay → tiền vào, order đã huỷ. Em flag `REFUND_PENDING` để admin liên hệ hoàn tiền.

### Bước 6: Update status (line 161-231)

```typescript
const isFullSuccess =
  query.vnp_ResponseCode === '00' && query.vnp_TransactionStatus === '00';
const isFlaggedPaid = query.vnp_ResponseCode === '07';
// 🔑 Code 07 = thanh toán thành công nhưng VNPay flag review (suspicious)
//   Em vẫn mark PAID nhưng note để admin check.

if (isFullSuccess || isFlaggedPaid) {
  const result = await prisma.$transaction(async (tx) => {
    // 🔑 RACE CONDITION-SAFE update: chỉ update nếu status đang PENDING
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: 'PENDING' },
      //                         ▲
      //                         💡 Optimistic concurrency: nếu IPN khác đã update
      //                         trước, count = 0, không re-update.
      data: { status: 'PAID', paidAt: new Date() },
    });
    if (updated.count === 0) return { won: false };

    // 🔑 Update order status + history
    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        status: 'CONFIRMED',
        ...(isFlaggedPaid && {
          internalNotes: appendNote(
            payment.order.internalNotes,
            `[VNPAY ${new Date().toISOString()}] Mã 07 — kiểm tra giao dịch trên VNPay merchant portal`,
          ),
        }),
        statusHistory: {
          create: {
            fromStatus: payment.order.status,
            toStatus: 'CONFIRMED',
            note: isFlaggedPaid
              ? 'VNPay IPN xác nhận (mã 07 — cần review)'
              : 'VNPay IPN xác nhận',
          },
        },
      },
    });
    return { won: true };
  });

  if (!result.won) {
    // 🔑 Lost race — IPN khác đã commit trước. Trả DUPLICATE.
    await logVNPay({ ..., action: 'DUPLICATE', ... });
    return { RspCode: '02', Message: 'Order already confirmed' };
  }

  // 🔑 Fire-and-forget email confirmation
  void prisma.order.findUnique({ ... }).then((fullOrder) => {
    if (!fullOrder) return;
    const email = fullOrder.user?.email ?? fullOrder.guestEmail ?? null;
    if (email) {
      sendVNPayPaymentSuccessEmail(email, fullOrder).catch(console.error);
    }
  });

  await logVNPay({ ..., action: 'MARKED_PAID', ... });
  return { RspCode: '00', Message: 'Confirm Success' };
}
```

🔑 **Pattern updateMany với guard:**
```typescript
const updated = await tx.payment.updateMany({
  where: { id: payment.id, status: 'PENDING' },  // 🔑 Guard
  data: { status: 'PAID', paidAt: new Date() },
});
if (updated.count === 0) return { won: false };  // 🔑 Lost race
```

**Tại sao không dùng `update` bình thường?**
- `update` throw error nếu không tìm thấy.
- `updateMany` với `where` filter → atomic check + update.
- Nếu IPN khác đã update status thành PAID trước → `count = 0` → biết là race lost.

### Bước 7: Failure case (line 233-243)

```typescript
await prisma.payment.update({
  where: { id: payment.id },
  data: { status: 'FAILED' },
});

await logVNPay({
  payment, txnRef, query, signatureValid: true,
  action: 'PAYMENT_FAILED', rspCode: '00', rspMessage: 'Confirm received',
});
return { RspCode: '00', Message: 'Confirm received' };
```

🔑 **Lưu ý:** Em trả `RspCode: '00'` (success) ngay cả khi payment fail. Vì:
- `RspCode '00'` = "Tôi đã NHẬN được IPN" (receipt acknowledgment).
- Không phải "thanh toán thành công".
- Nếu trả khác '00', VNPay sẽ retry IPN → spam server.

---

## 🔍 Phần 3 — Return URL Handler

**📁 `backend/src/services/paymentService.ts:245-286`**

### Code đọc chi tiết

```typescript
export const verifyVNPayReturn = async (query: Record<string, string>) => {
  const txnRef = query.vnp_TxnRef ?? '';
  let signatureValid = false;
  let messageFromLib = '';
  
  try {
    const verified = getVnpayClient().verifyReturnUrl(query as unknown as ReturnQueryFromVNPay);
    signatureValid = verified.isVerified;
    messageFromLib = verified.message;
  } catch {
    signatureValid = false;
  }

  const payment = txnRef
    ? await prisma.payment.findFirst({
        where: { transactionId: txnRef },
        include: { order: true },
      })
    : null;

  // 🔑 LOG nhưng KHÔNG UPDATE DB
  await logVNPay({
    payment,
    txnRef,
    query,
    signatureValid,
    action: signatureValid ? 'DISPLAY_ONLY' : 'INVALID_SIGNATURE',
    endpoint: 'RETURN',
    //         ▲
    //         💡 Endpoint type khác IPN — để distinguish trong log
  });

  // 🔑 Return current status để frontend hiển thị
  return {
    isValidSignature: signatureValid,
    orderId: payment?.order?.id ?? null,
    orderCode: payment?.order?.orderCode ?? null,
    paymentStatus: payment?.status ?? null,
    orderStatus: payment?.order?.status ?? null,
    vnpResponseCode: query.vnp_ResponseCode ?? null,
    amount: payment ? Number(payment.amount) : null,
    message: messageFromLib || (signatureValid ? '' : 'Liên kết thanh toán không hợp lệ'),
  };
};
```

🔑 **Tại sao Return URL CHỈ display, không update DB?**

**Scenario nguy hiểm:** Attacker mở 1 đơn 1tr, click "Pay" → VNPay redirect về `/ket-qua-thanh-toan?vnp_*`. Attacker chặn request, copy URL, tự gửi đến browser của user khác để fake "đã thanh toán".

**Nếu Return URL update DB:**
- Attacker giả URL → DB update PAID → tổn thất.

**Em làm:**
- Return URL CHỈ verify chữ ký + show UI.
- Update DB **chỉ qua IPN** (server-to-server, không qua browser).
- Attacker không thể giả IPN vì không có VNPAY_SECRET_KEY.

---

## 🛠️ Phần 4 — Admin Manual Payment

**📁 `backend/src/services/paymentService.ts:288-330`**

Khi nào dùng?
- **COD**: Khi shipper đã giao hàng và thu tiền mặt, admin manual mark PAID.
- **Bank transfer**: Khi user chuyển khoản, admin xác nhận tiền vào.
- **Missing IPN**: Nếu VNPay IPN bị mất (rare), admin manual confirm.

```typescript
export const manualPaymentUpdate = async (
  orderId: string,
  staffId: string,
  data: { status: 'PAID' | 'FAILED'; note?: string },
) => {
  // Tương tự handleVNPayIpn nhưng do admin thực hiện
  return prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId },
      data: {
        status: data.status,
        paidAt: data.status === 'PAID' ? new Date() : undefined,
      },
    });

    if (data.status === 'PAID' && payment.order.status === 'PENDING') {
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CONFIRMED',
          statusHistory: {
            create: {
              fromStatus: payment.order.status,
              toStatus: 'CONFIRMED',
              note: data.note || 'Manual payment confirmation',
              changedBy: staffId,
            },
          },
        },
      });
    }

    return { success: true };
  });
};
```

---

## 🔍 Phần 5 — Reconciliation (Đối soát)

**📁 `backend/src/services/paymentService.ts:332-379`**

Admin định kỳ xem `/quan-tri/bao-cao` để check mismatch:

```typescript
hasMismatch:
  (p.order.status === 'DELIVERED' && p.status !== 'PAID') ||
  // 🔑 Đã giao mà chưa PAID → có vấn đề
  
  (p.status === 'PAID' && p.order.status === 'CANCELLED') ||
  // 🔑 Đã PAID mà order CANCELLED → cần refund (chưa kịp flag REFUND_PENDING)
  
  (p.status === 'REFUND_PENDING' && p.order.status !== 'CANCELLED'),
  // 🔑 REFUND_PENDING phải có order CANCELLED
```

---

## 🚨 Phần 6 — VNPayLog (Audit table)

**📁 Helper `logVNPay` (line 412-433)**

```typescript
async function logVNPay(args: LogVNPayArgs): Promise<void> {
  try {
    await prisma.vNPayLog.create({
      data: {
        paymentId: args.payment?.id ?? null,    // 🔑 Nullable
        vnpTxnRef: args.txnRef,
        vnpTransactionNo: args.query.vnp_TransactionNo ?? null,
        vnpResponseCode: args.query.vnp_ResponseCode ?? null,
        vnpAmount: args.query.vnp_Amount ?? null,
        rawQuery: args.query,                   // 🔑 Full query JSON
        signatureValid: args.signatureValid,
        endpoint: args.endpoint ?? 'IPN',
        action: args.action,
        rspCode: args.rspCode ?? null,
        rspMessage: args.rspMessage ?? null,
      },
    });
  } catch (err) {
    // 🔑 Log fail KHÔNG ĐƯỢC làm vỡ IPN flow
    console.error('[VNPayLog] Failed to write log:', err);
  }
}
```

🔑 **Mọi event đều log**:
- `INVALID_SIGNATURE` — Possible fraud.
- `ORDER_NOT_FOUND` — Wrong txnRef.
- `AMOUNT_MISMATCH` — Tampering attempt.
- `DUPLICATE` — Retry IPN.
- `PAID_AFTER_CANCEL` — Need refund.
- `MARKED_PAID` — Success.
- `PAYMENT_FAILED` — User fail (insufficient balance, OTP wrong, ...).
- `DISPLAY_ONLY` — Return URL.

Admin xem `/quan-tri/nhat-ky-vnpay` để debug.

---

## 📊 Phần 7 — VNPay Response Codes

| Code | Ý nghĩa | Em xử lý |
|------|---------|----------|
| `00` | Success (full) | `vnp_TransactionStatus=00` → MARKED_PAID |
| `07` | Success (flagged for review) | MARKED_PAID + note review |
| `09` | Thẻ chưa đăng ký Internet Banking | PAYMENT_FAILED |
| `10` | Sai thông tin thẻ | PAYMENT_FAILED |
| `11` | OTP hết hạn | PAYMENT_FAILED |
| `12` | Thẻ bị khoá | PAYMENT_FAILED |
| `13` | OTP sai | PAYMENT_FAILED |
| `24` | Khách huỷ | PAYMENT_FAILED |
| `51` | Không đủ số dư | PAYMENT_FAILED |
| `65` | Vượt giới hạn ngày | PAYMENT_FAILED |
| `75` | Ngân hàng bảo trì | PAYMENT_FAILED |
| `99` | Lỗi không xác định | PAYMENT_FAILED |
| `97` | Sai chữ ký (em trả về VNPay) | INVALID_SIGNATURE |
| `01` | Không tìm thấy order | ORDER_NOT_FOUND |
| `02` | Order đã xử lý | DUPLICATE |
| `04` | Sai amount | AMOUNT_MISMATCH |

---

## ⚙️ Phần 8 — Setup VNPay sandbox

**📁 `backend/.env`**

```bash
VNPAY_TMN_CODE=ABCDEFGH                    # Merchant code từ sandbox.vnpayment.vn/devreg
VNPAY_SECRET_KEY=XXXXXXXXXXXXX             # Hash secret (KHÔNG commit!)
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:8080/ket-qua-thanh-toan
VNPAY_IPN_URL=https://your-tunnel.ngrok.io/api/payments/vnpay/ipn
VNPAY_PAYMENT_EXPIRES_MINUTES=15
```

**Quy trình setup:**
1. Đăng ký https://sandbox.vnpayment.vn/devreg/
2. VNPay gửi TMN_CODE + SECRET_KEY qua email.
3. Set `VNPAY_RETURN_URL` = frontend payment result page.
4. **CRITICAL:** Đăng ký `VNPAY_IPN_URL` trong merchant portal (https://sandbox.vnpayment.vn/vnpaygw-sit-testing/ipn).
   - Nếu không đăng ký → VNPay không gửi IPN → order stuck ở PENDING.
5. Local dev: dùng **ngrok tunnel** vì VNPay cần URL public:
   ```bash
   ngrok http 3001
   # → https://xxx.ngrok.io
   # → Set VNPAY_IPN_URL=https://xxx.ngrok.io/api/payments/vnpay/ipn
   ```

---

## 🧪 Test thẻ ATM sandbox

VNPay sandbox cung cấp thẻ test:
```
Ngân hàng: NCB
Số thẻ:    9704198526191432198
Tên:       NGUYEN VAN A
Ngày phát hành: 07/15
OTP:       123456
```

---

## 📌 Tóm tắt 6 ý chính

1. **Dual callback architecture**: IPN (authoritative) + Return URL (display only).
2. **Chữ ký HMAC-SHA512** verify TRƯỚC TIÊN — bảo vệ khỏi fake IPN.
3. **Idempotent**: Check `payment.status === 'PAID'` trước update, dùng `updateMany` với guard.
4. **Edge case PAID_AFTER_CANCEL**: Khách pay sau khi order huỷ → flag REFUND_PENDING.
5. **VNPayLog** lưu mọi callback (success/fail/fraud) để audit.
6. **Always trả 200 OK** với JSON `{RspCode}` body — VNPay treat 200 = received.

---

## ❓ Q&A cố vấn (25 câu)

### 1. "Em verify thanh toán dựa vào IPN hay Return URL?"

> **IPN** là source of truth, em CHỈ update DB qua IPN.
> Return URL chỉ để hiển thị UI cho user, KHÔNG update DB.
>
> Lý do:
> - Return URL đi qua browser → attacker có thể giả mạo.
> - IPN server-to-server → chỉ VNPay biết SECRET_KEY mới ký được.

### 2. "Nếu IPN bị mất (firewall) thì sao? Order còn ở PENDING mãi?"

> Có. Mitigation:
> 1. **Admin manual confirm** qua trang `/quan-tri/don-hang` → `manualPaymentUpdate`.
> 2. **Reconciliation** định kỳ → admin so DB với VNPay merchant portal.
> 3. Sau N ngày PENDING → auto-cancel order.
>
> **So sánh thực tế:** Tiki, Shopee có cron job đối soát hằng ngày với VNPay/Stripe.

### 3. "Tại sao em không trust Return URL?"

> Browser middleware (extension, MITM, ...) có thể tamper URL. Attacker có thể:
> - Tạo order 1tr.
> - Pay 1tr → VNPay redirect về `/ket-qua-thanh-toan?vnp_ResponseCode=00...`.
> - Attacker copy URL, gửi đến user khác → user khác thấy "đã pay" (giả).
>
> Em chỉ dùng Return URL để hiển thị, update DB hoàn toàn từ IPN.

### 4. "Reconciliation là gì?"

> Đối soát. Định kỳ (vd: mỗi ngày), so sánh:
> - **Bên em**: DB payments table.
> - **Bên VNPay**: Merchant portal report.
>
> Tìm mismatch:
> - Order DELIVERED nhưng Payment PENDING (IPN miss).
> - Payment PAID nhưng Order CANCELLED (cần refund).
>
> Em có `/quan-tri/bao-cao` hiển thị mismatch.

### 5. "Tại sao `vnp_Amount` phải × 100?"

> VNPay API spec: amount đơn vị nhỏ nhất (VND × 100). Vd: 105,000đ → `vnp_Amount=10500000`.
>
> Lý do: đồng bộ với chuẩn quốc tế (USD × 100 = cents). Tránh floating point error.

### 6. "Nếu attacker giả IPN gửi tới server em, em chống được không?"

> Có. Bước 1 verify HMAC-SHA512 signature:
> ```typescript
> const verified = vnpay.verifyIpnCall(query);
> if (!verified.isVerified) return { RspCode: '97' };
> ```
>
> Chữ ký được ký bằng `VNPAY_SECRET_KEY` mà chỉ em + VNPay biết. Attacker không có key → không sign được → reject.

### 7. "Nếu user F5 trang return-result, gọi verify-return 2 lần — DB có update 2 lần không?"

> KHÔNG. `verifyVNPayReturn` là **read-only**, không update DB. F5 100 lần không vấn đề.

### 8. "Refund qua VNPay em có làm không?"

> Em làm **manual refund flow**:
> 1. Admin xác định cần refund (qua reconciliation hoặc PAID_AFTER_CANCEL).
> 2. Admin chuyển tiền thủ công qua VNPay merchant portal hoặc bank transfer.
> 3. Sau khi chuyển, admin click "Confirm Refund" ở app → `confirmRefund()` update Payment.status = REFUNDED, refundedAt = now.
>
> Lý do không tự động: VNPay refund API yêu cầu chứng chỉ SSL + giao thức phức tạp, capstone không cần.

### 9. "Edge case 'pay after cancel' thực sự xảy ra không?"

> Có:
> - User đặt order, mở payment URL nhưng không pay ngay.
> - Sau 15 phút, order TTL hết, em auto-cancel.
> - User mở browser tab cũ, click pay → VNPay xử lý → tiền vào.
> - Order đã CANCELLED → em flag REFUND_PENDING.

### 10. "Tại sao log INVALID_SIGNATURE thay vì silent reject?"

> Để admin phát hiện **attempted fraud**:
> - Nếu thấy nhiều INVALID_SIGNATURE → có người đang thử fake IPN.
> - Có thể là attacker đang scan endpoint, em cần phản ứng (block IP, ...).
>
> Log = monitoring + forensic.

### 11. "Code 07 là gì?"

> VNPay code 07 = "Thanh toán thành công, đã trừ tiền nhưng giao dịch bị nghi ngờ".
>
> Em vẫn mark PAID + note `internalNotes` cho admin review. Admin check merchant portal xem giao dịch có bị reverse không.

### 12. "Tại sao `RspCode: '00'` ngay cả khi PAYMENT_FAILED?"

> RspCode trả về VNPay là **receipt acknowledgment**, không phải "thanh toán thành công".
> - `00` = "Tôi đã nhận được IPN, không cần resend".
> - Khác `00` = "Có lỗi, hãy resend IPN".
>
> Em đã xử lý xong (mark FAILED) → trả `00` để VNPay không retry.

### 13. "Em test VNPay thế nào ở local?"

> 4 bước:
> 1. Đăng ký sandbox merchant.
> 2. Cài ngrok tunnel cho IPN public URL.
> 3. Đăng ký IPN URL trong merchant portal.
> 4. Test với thẻ NCB sandbox.
>
> Em có file `docs/VNPay-test-plan.md` chi tiết.

### 14. "Em có rate limit cho `/vnpay/ipn` không?"

> KHÔNG. Lý do: VNPay là nguồn tin cậy, không cần limit. Nếu VNPay spam → có vấn đề ở VNPay, không phải em.
>
> Em có rate limit cho `/vnpay/create-url` (qua route middleware) để chống abuse.

### 15. "Tại sao GMT+7 phải explicit?"

> VNPay yêu cầu `vnp_CreateDate`/`vnp_ExpireDate` theo timezone VN (GMT+7).
> Server có thể chạy ở UTC (Vercel, Render).
> Nếu em gửi UTC timestamp → VNPay validate fail.
>
> Em dùng `getDateInGMT7()` từ SDK để convert.

### 16. "Nếu VNPay sandbox down, em làm gì?"

> Frontend báo lỗi friendly + retry button. Backend không có gì để làm — chỉ chờ VNPay back.
>
> Có thể mitigate: fallback sang bank transfer manual.

### 17. "Em có ghi VNPay raw request không?"

> Có. `VNPayLog.rawQuery` lưu nguyên query string từ VNPay. Để debug bất kỳ field nào.

### 18. "Race condition khi 2 IPN đến cùng lúc?"

> Em dùng `updateMany` với guard `status: 'PENDING'`:
> ```typescript
> const updated = await tx.payment.updateMany({
>   where: { id: payment.id, status: 'PENDING' },
>   data: { status: 'PAID', paidAt: new Date() },
> });
> if (updated.count === 0) return { won: false };
> ```
>
> IPN nào commit trước thắng. IPN sau thấy `status` đã PAID → `count = 0` → trả DUPLICATE.

### 19. "Em có dùng webhook signature như Stripe không?"

> VNPay dùng query string signature (HMAC-SHA512 trên alphabetical-sorted params). Stripe dùng header `Stripe-Signature`. Hai cách khác nhau nhưng cùng concept: secret-based signing.

### 20. "VNPay tính phí phần trăm hay flat?"

> VNPay sandbox miễn phí. Production:
> - **Thẻ nội địa**: 1.1% / giao dịch.
> - **Thẻ quốc tế**: 3.3%.
> - **QR code**: 1.1%.
>
> Em không tính phí vào totalAmount (user trả nguyên giá order).

### 21. "Em có lưu thông tin thẻ user không?"

> KHÔNG. PCI-DSS compliance — chỉ VNPay biết thông tin thẻ. Em chỉ có `transactionId` (vnp_TxnRef) và `transactionNo` (VNPay internal).

### 22. "Khi VNPay đổi UI, em phải sửa code không?"

> KHÔNG. VNPay là 1 service riêng — UI thay đổi ở VNPay portal, em chỉ build URL + handle callback. Decoupled.

### 23. "Em có log IP address của user khi pay không?"

> Có, qua `vnp_IpAddr` param trong URL. Em đọc từ `req.ip` ở Express. Useful cho fraud detection (user pay từ IP lạ?).

### 24. "Nếu user copy URL VNPay và pay nhiều lần, có vấn đề không?"

> URL có `vnp_TxnRef` unique. Pay lần đầu thành công → IPN MARKED_PAID. Pay lần 2 với cùng URL → VNPay reject (TXN_REF đã dùng) HOẶC nếu cho phép → IPN đến em → check `payment.status === 'PAID'` → DUPLICATE → skip.

### 25. "Production em sẽ deploy IPN URL thế nào?"

> Production:
> - HTTPS domain (vd: `https://api.lineajewelry.com/api/payments/vnpay/ipn`).
> - Đăng ký trong VNPay merchant portal.
> - SSL certificate valid (Let's Encrypt).
> - Open firewall port 443 cho VNPay IP range.

---

## 🔗 Cross-link

- [22 — Database Prisma](./22-database-prisma-schema.md) — Payment, VNPayLog models
- [51 — Order Transaction](./51-order-transaction.md) — Order tạo trước khi createVNPayUrl
- [99 — Q&A tổng hợp](./99-qa-co-van-tong-hop.md)

> **Tiếp theo:** [`99-qa-co-van-tong-hop.md`](./99-qa-co-van-tong-hop.md) — 50 câu Q&A cross-cutting
