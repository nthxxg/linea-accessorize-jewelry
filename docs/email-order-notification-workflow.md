# Module Email Thong Bao Don Hang — Phan Tich & Thiet Ke

## Tong Quan

Du an Linea Jewelry yeu cau: **moi khi khach hang dat don, he thong phai gui email thong bao don hang**, bat ke phuong thuc thanh toan la COD hay VNPay. Hien tai, code backend da co **khung email service** (nodemailer, templates, ham gui), nhung **chua ket noi SMTP that** — tat ca email dang gui vao Ethereal test account (khong ai nhan duoc email that).

Tai lieu nay phan tich hien trang, xac dinh thieu sot, va de xuat giai phap.

---

## 1. Hien Trang He Thong Email

### 1.1. Nhung gi DA CO san

| Thanh phan | File | Trang thai |
|---|---|---|
| Nodemailer package | `backend/package.json` | Da cai (`nodemailer ^8.0.1`) |
| Email service | `backend/src/services/emailService.ts` | Co `initMailer()`, `sendEmail()`, `sendTemplateEmail()` |
| Template utils | `backend/src/utils/emailTemplates.ts` | Co `renderTemplate()`, `buildEmailFromTemplate()`, layout HTML branded |
| 6 template mac dinh | `emailTemplates.ts` (DEFAULT_TEMPLATES) | order-confirmation, shipping-notification, delivery-confirmed, order-cancelled, password-reset, welcome |
| DB model EmailTemplate | `backend/prisma/schema.prisma` | slug, subject, body, isActive |
| Ham gui email don hang | `emailService.ts:102-131` | `sendOrderConfirmationEmail()`, `sendShippingNotificationEmail()`, `sendDeliveryConfirmationEmail()`, `sendOrderCancellationEmail()` |
| Goi email trong orderService | `orderService.ts:255, 317, 441, 443, 464` | Da goi fire-and-forget tai cac diem dung |
| Admin API quan ly template | `GET/PUT /api/email-templates` | Admin co the sua noi dung template |
| SMTP config trong env.ts | `backend/src/config/env.ts:14-18` | Doc `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Seed templates vao DB | `backend/prisma/seed.ts` | Upsert 6 templates |

### 1.2. Nhung gi CHUA CO / Thieu sot

| Van de | Muc do | Chi tiet |
|---|---|---|
| **Chua co SMTP credentials** | Critical | File `.env` KHONG co `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` -> He thong fallback sang Ethereal -> **Khong co email that nao duoc gui** |
| **Template qua don gian** | Major | Template chi co `{{customerName}}`, `{{orderNumber}}`, `{{orderTotal}}`. **KHONG co**: danh sach san pham, phuong thuc thanh toan, dia chi giao, phi ship, giam gia |
| **Khong phan biet COD vs VNPay** | Major | Email COD va VNPay giong het nhau — can thong bao khac nhau |
| **VNPay callback khong gui email** | Major | `paymentService.ts:handleVNPayCallback()` cap nhat Payment + Order status nhung **khong gui email** thong bao thanh toan thanh cong |
| **Error handling im lang** | Medium | `.catch(() => {})` nuot het loi — khong log gi -> kho debug khi email fail |
| **Seed khong cap nhat template cu** | Medium | Seed dung `upsert` voi `update: {}` -> re-seed **khong** cap nhat noi dung template da ton tai |

---

## 2. Luong Hoat Dong (Workflow)

### 2.1. Luong dat hang COD + Email

```
Buoc 1: Khach nhan "Dat hang" (COD) tren trang Checkout
   |
Buoc 2: Frontend gui POST /api/orders voi paymentMethod = "COD"
   |
Buoc 3: Backend tao Order (PENDING) + Payment (PENDING, COD) trong transaction
   |
Buoc 4: Backend tru ton kho, xoa gio hang, ghi voucher usage
   |
Buoc 5: Backend gui EMAIL "Xac nhan don hang" cho khach
         -> Noi dung: danh sach SP, gia, dia chi giao, tong tien
         -> Ghi chu: "Vui long chuan bi so tien 1.250.000d khi nhan hang"
   |
Buoc 6: Frontend hien trang "Dat hang thanh cong" voi ma don
   |
(Sau do)
Buoc 7: Staff xac nhan don (PENDING -> CONFIRMED)
   -> Cap nhat UI tren dashboard khach hang (khong gui email)
   |
Buoc 8: Staff giao cho shipper (CONFIRMED -> PACKAGING -> SHIPPING)
   -> Cap nhat UI tren dashboard khach hang (khong gui email)
   |
Buoc 9: Giao thanh cong (SHIPPING -> DELIVERED)
   -> Cap nhat UI tren dashboard khach hang (khong gui email)
```

### 2.2. Luong dat hang VNPay + Email

```
Buoc 1: Khach nhan "Dat hang" (VNPay) tren trang Checkout
   |
Buoc 2: Frontend gui POST /api/orders -> Backend tao Order (PENDING)
   |
Buoc 3: Backend gui EMAIL "Xac nhan don hang" cho khach
         -> Ghi chu: "Vui long hoan tat thanh toan qua VNPay de don hang duoc xu ly"
   |
Buoc 4: Frontend redirect khach sang trang thanh toan VNPay
   |
Buoc 5: Khach thanh toan thanh cong -> VNPay goi callback ve backend
   |
Buoc 6: Backend cap nhat Payment = PAID, Order = CONFIRMED
   -> EMAIL "Thanh toan thanh cong" cho khach
         -> Noi dung: "Ban da thanh toan thanh cong 1.250.000d qua VNPay"
   |
(Tiep tuc giong COD tu Buoc 7)
```

### 2.3. Luong huy don + Email

```
Khach huy (chi khi PENDING):
   -> Backend hoan ton kho
   -> EMAIL "Don hang da bi huy"
   -> Neu VNPay da thanh toan: ghi chu "Hoan tien se duoc xu ly trong 3-5 ngay"

Admin huy (PENDING hoac CONFIRMED):
   -> Backend hoan ton kho
   -> EMAIL "Don hang da bi huy" (ghi chu ly do huy tu admin)
```

---

## 3. Ma Tran Su Kien Email (Email Events Matrix)

| Su kien | Trang thai | Template slug | Gui email? | Ghi chu |
|---|---|---|---|---|
| Dat hang thanh cong | -> PENDING | `order-confirmation` | CO | Bo sung chi tiet SP + phan biet COD/VNPay |
| VNPay thanh toan thanh cong | PENDING -> CONFIRMED | `vnpay-payment-success` | CO (MOI) | Them vao `paymentService.ts` |
| Staff xac nhan don | PENDING -> CONFIRMED | — | KHONG | Chi cap nhat UI |
| Dang giao hang | -> SHIPPING | — | KHONG | Chi cap nhat UI dashboard |
| Giao thanh cong | -> DELIVERED | — | KHONG | Chi cap nhat UI dashboard |
| Khach huy don | -> CANCELLED | `order-cancelled` | CO | Phan biet hoan tien VNPay vs COD |
| Admin huy don | -> CANCELLED | `order-cancelled` | CO | Them ly do huy |

---

## 4. SMTP Provider: Gmail SMTP

**Tai sao chon Gmail?**
- Mien phi 100%, khong can dang ky them service nao
- 500 email/ngay — du suc cho capstone demo
- Setup nhanh (chi can bat 2FA + tao App Password)
- Nodemailer ho tro native, khong can thay doi code

**So sanh thuc te:**
- Shopee/Tiki: Dung dich vu enterprise (AWS SES, SendGrid) vi gui hang trieu email/ngay
- Du an capstone: Gmail SMTP du dung, chi phi = 0

**Cach setup Gmail SMTP:**
1. Dang nhap Gmail -> Settings -> Security -> Bat xac minh 2 buoc
2. Vao `myaccount.google.com/apppasswords` -> Tao App Password cho "Mail"
3. Google se cho 1 mat khau 16 ky tu (VD: `abcd efgh ijkl mnop`)
4. Them vao `.env`:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your.email@gmail.com
SMTP_PASS=abcdefghijklmnop
SMTP_FROM="Linea Jewelry <your.email@gmail.com>"
```

---

## 5. Thiet Ke Ky Thuat

### 5.1. Nang cap noi dung email (Template Enhancement)

**Van de hien tai:** `orderVariables()` chi truyen 6 bien don gian: customerName, orderNumber, orderTotal, trackingNumber, storeName, supportEmail

**Giai phap:** Mo rong `orderVariables()` de nhan full order data (items + payment), tao them cac bien:

| Bien moi | Vi du gia tri |
|---|---|
| `{{orderItemsHtml}}` | Bang HTML danh sach SP (ten, SL, gia, variant) |
| `{{subtotal}}` | 1.200.000d |
| `{{shippingFee}}` | 30.000d |
| `{{discountAmount}}` | 50.000d |
| `{{shippingAddress}}` | 123 Le Loi, Phuong 1, Quan 1, TP.HCM |
| `{{recipientPhone}}` | 0912345678 |
| `{{paymentMethod}}` | Thanh toan khi nhan hang (COD) |
| `{{paymentNote}}` | "Vui long chuan bi so tien 1.250.000d khi nhan hang" |
| `{{orderDate}}` | 08/04/2026 |

**Ngon ngu email:** Tieng Viet (giong Shopee, Tiki)

### 5.2. Files can thay doi

| File | Thay doi |
|---|---|
| `backend/.env` | Them 5 dong SMTP credentials (Gmail) |
| `backend/src/services/emailService.ts` | Mo rong `orderVariables()`, them `buildOrderItemsHtml()`, them ham `sendVNPayPaymentSuccessEmail()` |
| `backend/src/utils/emailTemplates.ts` | Sua `buildEmailFromTemplate()` xu ly HTML block, cap nhat DEFAULT_TEMPLATES sang tieng Viet |
| `backend/src/services/orderService.ts` | **Xoa** gui email SHIPPING va DELIVERED, sua `.catch(() => {})` thanh co log |
| `backend/src/services/paymentService.ts` | Them gui email sau VNPay callback thanh cong |
| `backend/prisma/seed.ts` | Cap nhat template seed sang tieng Viet, sua upsert de update noi dung, them `vnpay-payment-success` |

### 5.3. Xu ly loi (Error Handling)

- Fire-and-forget + error log (khong dung queue)
- Doi `.catch(() => {})` thanh `.catch(err => console.error('[Email]', err.message))`
- So sanh: He thong lon dung message queue (RabbitMQ, Kafka), nhung khong can cho capstone

---

## 6. Anh Huong Cross-Module

- **OrderService** -> Can include them `payment` khi fetch order cho email
- **PaymentService** -> Can goi email service sau VNPay callback
- **Prisma Seed** -> Can sua logic upsert de re-seed cap nhat duoc noi dung template cu
- **Khong anh huong:** Cart, Product, Category, Voucher, Auth modules
