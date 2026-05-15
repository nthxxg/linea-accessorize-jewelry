# 70 — Admin: RBAC + Audit Log + GRN + Return

> 🎯 **Mục tiêu:** Hiểu admin module — phân quyền, audit log, GRN inventory, return workflow.

---

## ⏱️ 5 phút hiểu nhanh

```
[Admin có 23 trang ở /quan-tri/*]
       │
       ▼
[Route guards]
       │
       ├─ Frontend AdminRoute → reject CUSTOMER role
       └─ Backend authorize('ADMIN', 'STAFF') middleware
       │
       ▼
[Mọi mutation tự log AuditLog]
       │
       ▼
[Admin xem nhật ký /quan-tri/nhat-ky]
```

---

## 🔐 Phần 1 — RBAC (Role-Based Access Control)

### 3 roles

```prisma
enum Role {
  CUSTOMER  // 👉 Mua hàng
  STAFF     // 👉 Xử lý đơn, kho, sản phẩm
  ADMIN     // 👉 Tất cả + system settings
}
```

🔑 **Hierarchy**: ADMIN > STAFF > CUSTOMER.

### Phân quyền chi tiết

| Action | CUSTOMER | STAFF | ADMIN |
|--------|----------|-------|-------|
| Xem product list | ✅ | ✅ | ✅ |
| Đặt hàng | ✅ | ✅ | ✅ |
| Tạo product DRAFT | ❌ | ✅ | ✅ |
| Approve product (DRAFT → ACTIVE) | ❌ | ❌ | ✅ |
| Update order status | ❌ | ✅ | ✅ |
| Cancel order | (own) | ✅ | ✅ |
| Xem all orders | ❌ | ✅ | ✅ |
| Manage customer | ❌ | ✅ (read) | ✅ |
| GRN create | ❌ | ✅ | ✅ |
| GRN confirm | ❌ | ❌ | ✅ |
| System settings | ❌ | ❌ | ✅ |
| Audit log | ❌ | ✅ | ✅ |

---

## 🎫 Phần 2 — Frontend AdminRoute

**📁 `src/components/auth/AdminRoute.tsx`** (full)

```tsx
const AdminRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const role = useAuthStore((s) => s.user?.role);

  if (!isInitialized) return null;
  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;
  if (role === "CUSTOMER") return <Navigate to="/" replace />;

  return <Outlet />;
};
```

🔑 **3 check:**
1. Hydration xong chưa.
2. Đã login chưa.
3. Role có quyền không.

---

## 🛡️ Phần 3 — Backend authorize middleware

**📁 `backend/src/middlewares/authorize.ts`**

```typescript
export const authorize = (...allowedRoles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw ApiError.unauthorized('Yêu cầu đăng nhập');
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      throw ApiError.forbidden('Bạn không có quyền thực hiện hành động này');
    }
    
    next();
  };
```

Dùng:
```typescript
router.get('/admin', verifyToken, authorize('ADMIN', 'STAFF'), controller);
router.post('/grn/:id/confirm', verifyToken, authorize('ADMIN'), controller);
// Chỉ ADMIN xác nhận GRN
```

---

## 📝 Phần 4 — Audit Log

**📁 `backend/src/middlewares/auditLogger.ts`** (~191 dòng)

### Cơ chế

```
HTTP Request POST/PUT/PATCH/DELETE
       │
       ▼ Vào auditLogger middleware
res.on('finish') ← Listen sau khi response sent
       │
       ▼ Async (không block response)
       │
       ├─ Determine action: METHOD + path → 'CREATE_PRODUCT', 'UPDATE_ORDER_STATUS', ...
       ├─ Sanitize body (password, token, secret → [REDACTED])
       ├─ Truncate body > 2000 chars
       ▼
prisma.auditLog.create({ ... })
```

### Code đọc

```typescript
const SENSITIVE_FIELDS = ['password', 'passwordHash', 'token', 'secret', 'creditCard'];

function sanitizeBody(body: any): any {
  if (!body || typeof body !== 'object') return body;
  const sanitized: any = Array.isArray(body) ? [...body] : { ...body };
  for (const key of Object.keys(sanitized)) {
    if (SENSITIVE_FIELDS.some(s => key.toLowerCase().includes(s))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object') {
      sanitized[key] = sanitizeBody(sanitized[key]);
    }
  }
  return sanitized;
}

function inferAction(method: string, path: string): string {
  // POST /api/products → CREATE_PRODUCT
  // PUT /api/orders/:id/status → UPDATE_ORDER_STATUS
  // ... mapping logic
}

export const auditLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Chỉ log mutations
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return next();
  }
  
  res.on('finish', async () => {
    // 🔑 Run AFTER response sent
    try {
      const userId = (req.user as any)?.userId;
      const body = sanitizeBody(req.body);
      const bodyStr = JSON.stringify(body).slice(0, 2000);
      
      await prisma.auditLog.create({
        data: {
          userId,
          action: inferAction(req.method, req.path),
          entity: extractEntity(req.path),
          entityId: extractId(req.params),
          details: { method: req.method, path: req.path, body: bodyStr },
          ipAddress: req.ip,
        },
      });
    } catch (err) {
      console.error('[AuditLog] Failed:', err);
    }
  });
  
  next();
};
```

🔑 **Pattern then chốt:**
- **`res.on('finish')`** — chạy sau khi response gửi → không block.
- **Sanitize sensitive fields** trước khi lưu.
- **Try-catch ngầm** — audit fail không block API.

### View audit logs

Admin xem `/quan-tri/nhat-ky`:
```
2026-05-18 10:00 | admin@linea.com | CREATE_PRODUCT | Product 123 | IP 192.168.1.1
2026-05-18 10:05 | staff@linea.com | UPDATE_ORDER_STATUS | Order ORD20260518001 | IP 192.168.1.2
...
```

---

## 📦 Phần 5 — Inventory + GRN

### Inventory Transaction (audit ledger)

```prisma
model InventoryTransaction {
  id          String         @id @default(cuid())
  productId   String
  variantId   String?
  type        InventoryType  # IMPORT/EXPORT/ADJUSTMENT/ORDER_DEDUCT/RETURN_ADD
  quantity    Int            # SIGNED: dương = nhập, âm = xuất
  costPrice   Decimal?
  reason      String?
  supplierId  String?
  staffId     String?
  grnId       String?
  orderId     String?
  orderItemId String?
  createdAt   DateTime       @default(now())
}
```

🔑 **Mỗi thay đổi stock đều ghi 1 row** — full audit trail.

### GRN (Goods Receipt Note) — Nhập kho

```prisma
model GoodsReceiptNote {
  id              String                  @id @default(cuid())
  grnCode         String                  @unique  // GRN-20260518-001
  supplierId      String
  staffId         String                            // Người tạo
  status          GrnStatus               @default(DRAFT)
  receiptDate     DateTime
  notes           String?
  totalCost       Decimal
  items           GoodsReceiptNoteItem[]
  inventoryTransactions InventoryTransaction[]
  confirmedAt     DateTime?
  confirmedById   String?                            // Người xác nhận (ADMIN)
  rejectedAt      DateTime?
  rejectedById    String?
  rejectedReason  String?
}

enum GrnStatus { DRAFT, CONFIRMED, REJECTED }
```

### GRN Workflow

```
[STAFF tạo GRN]
   - Status: DRAFT
   - Nhập items: productId, quantity expect, unitCost
   - GRN chưa ảnh hưởng stock
       │
       ▼
[STAFF submit GRN]
   - Status vẫn DRAFT
   - Đợi ADMIN review
       │
       ▼
[ADMIN review]
   ├─ Set receivedQuantity (có thể khác quantity expect)
   ├─ Click "Xác nhận"
   │     ▼
   │  Status: CONFIRMED
   │  Tạo InventoryTransaction type=IMPORT cho từng item
   │  Stock tăng
   │
   └─ Click "Từ chối"
         ▼
      Status: REJECTED
      Stock không đổi
```

🔑 **2-step approval** chống sai sót: staff tạo → admin verify rồi mới ảnh hưởng stock.

---

## ↩️ Phần 6 — Return Request

```prisma
model ReturnRequest {
  id            String       @id @default(cuid())
  orderId       String
  userId        String
  reason        String
  evidence      String[]                     # Array URL ảnh Cloudinary
  status        ReturnStatus @default(PENDING)
  adminNotes    String?
  refundAmount  Decimal?
  refundMethod  String?
  processedBy   String?
  processedAt   DateTime?
  statusHistory ReturnStatusHistory[]
}

enum ReturnStatus {
  PENDING, APPROVED, REJECTED, REFUND_PROCESSING, COMPLETED
}
```

### Return Workflow

```
[Customer click "Yêu cầu trả hàng" trong /tai-khoan/don-hang/:id]
   - Upload ảnh evidence
   - Nhập lý do
   - POST /api/returns
   - Order.status → RETURN_REQUESTED
       │
       ▼
[ADMIN review tại /quan-tri/doi-tra/:id]
   ├─ Xem evidence ảnh
   ├─ Click "Duyệt"
   │     ▼ Status: APPROVED
   │     - Trừ refundAmount expected
   │     - Customer được thông báo
   │
   └─ Click "Từ chối"
         ▼ Status: REJECTED + lý do
         - Customer được thông báo
       │
       ▼ (after approved)
[ADMIN chuyển tiền refund thủ công]
   ├─ Status: REFUND_PROCESSING
   ├─ Sau khi chuyển xong:
   ▼ Click "Xác nhận hoàn tiền"
[Status: COMPLETED]
   - Order.status → RETURNED
   - Hoàn stock: InventoryTransaction type=RETURN_ADD
   - Product.stockQuantity tăng lại
```

🔑 **Mỗi transition log vào ReturnStatusHistory** — audit trail giống Order.

---

## 📌 Tóm tắt 4 ý chính

1. **3 roles** CUSTOMER/STAFF/ADMIN — RBAC qua `authorize()` middleware.
2. **AuditLog** tự ghi mọi POST/PUT/PATCH/DELETE, sanitize sensitive fields.
3. **GRN 2-step**: STAFF tạo DRAFT → ADMIN confirm → mới tạo InventoryTransaction.
4. **Return workflow**: PENDING → APPROVED → REFUND_PROCESSING → COMPLETED.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Audit log có lưu password không?"

> KHÔNG. `auditLogger` sanitize:
> ```typescript
> const SENSITIVE = ['password', 'token', 'secret', 'creditCard'];
> // Replace = '[REDACTED]' trong body
> ```
>
> Body > 2000 chars cũng truncate để tránh log file upload.

### 2. "STAFF khác ADMIN ở chỗ nào?"

> STAFF:
> - Tạo product DRAFT (không approve được).
> - Update order status.
> - Tạo GRN DRAFT (không confirm).
> - Xem audit log.
>
> ADMIN: tất cả + approve product/GRN, system settings, user management.

### 3. "GRN tại sao 2 bước (STAFF DRAFT, ADMIN CONFIRM)?"

> Chống sai sót + tăng accountability:
> - STAFF nhập sai số lượng → ADMIN review trước khi commit stock.
> - Tách phân quyền: STAFF làm thực tế, ADMIN duyệt.
> - **Audit dual-control**: nhân viên không thể tự nhập kho mà không có ADMIN approve.
>
> 🆚 Industry pattern: 2-eye principle trong warehouse management.

### 4. "Inventory transaction có mất tính nhất quán không?"

> Trong cùng `prisma.$transaction`:
> ```typescript
> await tx.product.update({ data: { stockQuantity: {decrement: 1} } });
> await tx.inventoryTransaction.create({...});
> ```
>
> All-or-nothing. Nếu transaction fail, cả 2 rollback. Không có stock thay đổi mà không có log tương ứng.

### 5. "Nếu admin sửa giá sản phẩm, order cũ có bị ảnh hưởng?"

> KHÔNG. Em snapshot `unitPrice` trong OrderItem. Đơn cũ vẫn hiển thị giá tại lúc đặt.
>
> Order mới sau update giá → giá mới.

### 6. "Audit log có immutable không?"

> Hiện tại KHÔNG enforce. Admin có quyền DELETE qua Prisma (database access).
>
> Production cần:
> - DB user role không có DELETE permission trên audit_logs.
> - Hoặc append-only DB (TimescaleDB).

### 7. "Return — sao em không tự động refund qua VNPay?"

> VNPay refund API yêu cầu chứng chỉ SSL + handshake phức tạp. Capstone không cần.
>
> Em làm **manual refund**:
> - Admin chuyển tiền thủ công (qua VNPay merchant portal hoặc bank).
> - Sau chuyển, click "Confirm Refund" ở app → mark `REFUNDED`.

### 8. "Có cách nào audit STAFF có dùng đúng phân quyền không?"

> Audit log lưu user ID + action. Admin filter theo user role:
> ```sql
> SELECT * FROM audit_logs
> JOIN users ON users.id = audit_logs.user_id
> WHERE users.role = 'STAFF'
> AND audit_logs.action IN ('FORBIDDEN_ACTIONS_LIST')
> ```
>
> Em chưa có UI cho query này, nhưng data có sẵn.

### 9. "STAFF approve được product không?"

> KHÔNG. Em check role trong service:
> ```typescript
> if (req.user.role !== 'ADMIN' && newStatus === 'ACTIVE') {
>   throw ApiError.forbidden('Chỉ ADMIN approve product');
> }
> ```
>
> Hoặc dùng middleware `authorize('ADMIN')` cho endpoint approve.

### 10. "Nếu role bị compromise (STAFF account bị steal), em phát hiện thế nào?"

> 3 cách:
> 1. **Audit log review** — admin kiểm tra mỗi tuần, suspicious IP/action.
> 2. **Rate limit** + **anomaly detection** (chưa làm).
> 3. **Force re-login mọi thiết bị** sau khi admin reset password.

---

> 🎉 Đã đọc xong toàn bộ giáo trình! Quay lại [`README.md`](./README.md) để review lịch học 3 ngày.
