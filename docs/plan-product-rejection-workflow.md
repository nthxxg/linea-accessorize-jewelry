# Kế hoạch: Lưu trữ lý do từ chối sản phẩm & Thông báo cho Staff

**Ngày tạo:** 2026-04-04
**Trạng thái:** Chờ duyệt

---

## 1. Mục đích — Tại sao cần làm việc này?

### Vấn đề hiện tại

Trong quy trình duyệt sản phẩm (`ProductApprovalWorkflow.tsx`), khi Admin từ chối sản phẩm:

1. Admin nhấn "Từ chối sản phẩm" → nhập lý do (tối thiểu 10 ký tự) → nhấn "Xác nhận từ chối"
2. Frontend gọi: `updateProduct({ id, payload: { status: "DRAFT" } })`
3. **Lý do từ chối bị bỏ qua hoàn toàn** — chỉ có `status: "DRAFT"` được gửi lên backend
4. Backend chuyển trạng thái sản phẩm từ `PENDING_APPROVAL` → `DRAFT` mà không lưu bất kỳ thông tin gì về lý do từ chối
5. Database (bảng `products`) **không có trường** nào để lưu lý do từ chối

**Kết quả:** Staff tạo sản phẩm → gửi duyệt → Admin từ chối → sản phẩm quay lại `DRAFT` nhưng Staff **không biết tại sao** bị từ chối và **không biết cần sửa gì**. Điều này giống như thầy giáo trả bài không đạt mà không ghi nhận xét — sinh viên không biết phải sửa chỗ nào.

### Tại sao đây là vấn đề nghiêm trọng?

- **Về mặt nghiệp vụ (business):** Trong hệ thống e-commerce thật (Shopee, Tiki, Shopify), khi đội ngũ kiểm duyệt từ chối một sản phẩm, **luôn có lý do kèm theo** để người bán biết cần chỉnh sửa gì. Không có lý do = quy trình duyệt vô nghĩa.
- **Về mặt kiểm toán (audit):** Không có bản ghi ai từ chối, khi nào, vì sao → không thể truy vấn lịch sử khi có tranh chấp.
- **Về mặt chất lượng:** Không phân tích được lý do từ chối phổ biến → không cải thiện được quy trình nhập liệu.

---

## 2. Luồng hoạt động mới — Step by step

### 2.1 Luồng từ chối sản phẩm (Admin)

> **Ví dụ minh họa:**
>
> 1. Admin mở trang "Duyệt sản phẩm" → thấy danh sách sản phẩm có trạng thái `PENDING_APPROVAL`
> 2. Admin nhấn "Xem xét" trên sản phẩm "Nhẫn Bạc Vintage" → popup hiện chi tiết sản phẩm
> 3. Admin nhấn "Từ chối sản phẩm" → ô nhập lý do hiện ra trong footer dialog
> 4. Admin nhập: "Ảnh sản phẩm bị mờ, mô tả thiếu chất liệu cụ thể. Cần chụp lại ảnh và bổ sung thông tin chất liệu."
> 5. Admin nhấn "Xác nhận từ chối"
> 6. **Frontend gửi** `PUT /api/products/:id` với body: `{ status: "DRAFT", rejectionReason: "Ảnh sản phẩm bị mờ..." }`
> 7. **Backend nhận request** → kiểm tra transition hợp lệ (`PENDING_APPROVAL` → `DRAFT`) → lưu vào bảng `products`:
>    - `status` = `DRAFT`
>    - `rejectionReason` = "Ảnh sản phẩm bị mờ..."
>    - `rejectedAt` = thời điểm hiện tại
>    - `rejectedBy` = ID của Admin đang đăng nhập
> 8. **Backend tạo thông báo trong app (in-app notification)** cho tất cả Staff (dùng hệ thống `Notification` đã có sẵn):
>    - `type` = `SYSTEM`
>    - `title` = "Sản phẩm bị từ chối"
>    - `message` = "Sản phẩm 'Nhẫn Bạc Vintage' đã bị từ chối. Lý do: Ảnh sản phẩm bị mờ..."
>    - `linkUrl` = `/admin/products/edit/:productId`
> 9. **AuditLog tự động ghi** (middleware `auditLogger.ts` đã có): action = `UPDATE_PRODUCT`, details chứa `{ status: "DRAFT", rejectionReason: "..." }`
> 10. Frontend hiện toast "Sản phẩm đã bị từ chối" và đóng dialog

### 2.2 Luồng xem lý do từ chối (Staff)

> 1. Staff đăng nhập → thấy **bell icon có badge đỏ** (hệ thống notification đã có ở `AdminLayout.tsx`)
> 2. Staff mở trang Thông báo → thấy "Sản phẩm 'Nhẫn Bạc Vintage' đã bị từ chối"
> 3. Staff nhấn vào thông báo → chuyển tới trang chỉnh sửa sản phẩm
> 4. Trên trang chỉnh sửa sản phẩm (`AdminProductForm.tsx`), nếu sản phẩm có `rejectionReason` → hiện **banner cảnh báo** ở đầu form:
>    ```
>    ⚠️ Sản phẩm này đã bị từ chối
>    Lý do: "Ảnh sản phẩm bị mờ, mô tả thiếu chất liệu cụ thể..."
>    Từ chối bởi: admin@linea.vn — 04/04/2026 15:30
>    ```
> 5. Staff sửa ảnh + mô tả → nhấn "Gửi duyệt lại" (chuyển status sang `PENDING_APPROVAL`)
> 6. Khi gửi duyệt lại, backend **xóa** `rejectionReason`, `rejectedAt`, `rejectedBy` → sản phẩm "sạch" khi vào hàng đợi duyệt lần mới

---

## 3. Thiết kế kỹ thuật — Thay đổi cụ thể

### 3.1 Database — Thêm 3 trường vào bảng `products`

**File:** `backend/prisma/schema.prisma` — model `Product` (dòng 263–304)

| Trường | Kiểu | Mục đích |
|--------|------|----------|
| `rejectionReason` | `String?` (nullable) | Lý do admin từ chối. Null = chưa bao giờ bị từ chối hoặc đã gửi duyệt lại |
| `rejectedAt` | `DateTime?` (nullable) | Thời điểm từ chối — dùng để hiển thị trên UI và sắp xếp |
| `rejectedBy` | `String?` (nullable, FK → User) | ID admin đã từ chối — để Staff biết ai từ chối, và để audit |

**Tại sao 3 trường riêng biệt mà không dùng 1 trường JSON?**

- `rejectionReason` cần hiển thị trên UI → truy vấn trực tiếp dễ hơn JSON
- `rejectedAt` cần để sắp xếp, lọc ("sản phẩm bị từ chối trong 7 ngày qua") → cần kiểu DateTime để dùng WHERE clause
- `rejectedBy` là foreign key → Prisma có thể join với bảng `users` để lấy tên admin

**Tại sao không tạo bảng riêng (ví dụ `ProductRejectionHistory`)?**

- Với quy mô capstone project, chỉ cần lưu **lần từ chối gần nhất**. Lịch sử đầy đủ đã có trong `AuditLog`
- Ít bảng hơn = schema đơn giản hơn, ít migration hơn, ít query hơn
- Nếu sau này cần lịch sử nhiều lần từ chối → có thể query `AuditLog` theo `entity = "Product"` + `entityId`

**Tại sao đặt nullable (`?`) thay vì giá trị mặc định?**

- Đa số sản phẩm chưa bao giờ bị từ chối → `null` đúng nghĩa hơn `""` (chuỗi rỗng)
- Khi sản phẩm gửi duyệt lại → set về `null` để "xóa sạch" lý do cũ, tránh nhầm lẫn

### 3.2 Backend — Cập nhật Product Service

**File:** `backend/src/services/productService.ts`

**Thay đổi trong hàm `updateProduct` (dòng 121–249):**

- Khi `data.status === "DRAFT"` **và** trạng thái hiện tại là `PENDING_APPROVAL` (tức là rejection):
  - Lưu `rejectionReason` từ request body
  - Lưu `rejectedAt = new Date()`
  - Lưu `rejectedBy = userId` (từ JWT token)
- Khi `data.status === "PENDING_APPROVAL"` (tức là gửi duyệt / gửi duyệt lại):
  - Xóa sạch: `rejectionReason = null`, `rejectedAt = null`, `rejectedBy = null`

**Tại sao xóa khi gửi duyệt lại?**

- Tránh Admin nhìn thấy lý do từ chối cũ khi duyệt lần mới → gây nhầm lẫn
- Lý do cũ vẫn lưu trong `AuditLog` nếu cần tra cứu

### 3.3 Backend — Validation

**File:** `backend/src/validations/productValidation.ts`

- Thêm `rejectionReason: z.string().min(10).max(500).optional()` vào `updateProductMultipartSchema`

### 3.4 Backend — Tạo thông báo cho Staff khi từ chối

**File:** `backend/src/services/productService.ts` (trong hàm `updateProduct`, phần xử lý rejection)

```
// Pseudo-code:
if (isRejection) {
  // 1. Lấy danh sách Staff
  const staffUsers = await prisma.user.findMany({ where: { role: "STAFF", isActive: true } })

  // 2. Tạo notification cho mỗi Staff (dùng hàm đã có sẵn)
  await createBulkNotifications(
    staffUsers.map(u => u.id),
    {
      type: "SYSTEM",
      title: "Sản phẩm bị từ chối",
      message: `Sản phẩm "${product.name}" đã bị từ chối. Lý do: ${rejectionReason}`,
      linkUrl: `/admin/products/edit/${product.id}`
    }
  )
}
```

**Hệ thống notification đã có sẵn:**
- Backend: `notificationService.ts` có `createBulkNotifications()` — tạo nhiều notification cùng lúc
- Backend: `notificationRoute.ts` + `notificationController.ts` — API để frontend lấy notifications
- Frontend: `Notifications.tsx` — trang hiển thị danh sách thông báo
- Frontend: `useNotificationQueries.ts` — hooks để query notifications

→ **Không cần tạo code mới cho hệ thống notification** — chỉ cần gọi `createBulkNotifications` trong hàm `updateProduct`.

### 3.5 Về việc dùng Firebase Cloud Messaging (FCM) cho push notification

**Đề xuất: KHÔNG dùng Firebase cho phiên bản này.** Lý do:

| Tiêu chí | In-app Notification (hiện tại) | Firebase FCM |
|-----------|-------------------------------|-------------|
| Độ phức tạp triển khai | Thấp — đã có sẵn 100% | Cao — cần setup Firebase project, service account, client SDK, service worker |
| Yêu cầu thêm | Không | Firebase project, `firebase-messaging-sw.js`, user permission prompt, device token management |
| Phù hợp capstone | Có — đủ để demo quy trình | Quá phức tạp cho phạm vi đồ án |
| Khi nào Staff thấy? | Khi mở trang admin (đã có bell icon) | Ngay lập tức, kể cả khi không mở trang |

**Khi nào nên dùng Firebase?**
- Khi hệ thống có nhiều staff hoạt động đồng thời và cần real-time alerts
- Khi có mobile app (React Native) cần push notification
- Khi nghiệp vụ yêu cầu staff phản hồi nhanh (ví dụ: đơn hàng cần xử lý trong 5 phút)

**Nếu sau này muốn thêm Firebase**, flow sẽ là:
1. Staff đăng nhập → browser hỏi quyền nhận notification → Staff đồng ý
2. Frontend lấy FCM device token → gửi lên backend lưu vào bảng `UserDeviceTokens`
3. Khi Admin từ chối sản phẩm → backend gọi Firebase Admin SDK gửi push
4. Staff nhận notification popup trên browser ngay cả khi đang ở tab khác

→ Đây là enhancement cho tương lai, không nằm trong scope lần này.

### 3.6 Frontend — Gửi lý do từ chối

**File:** `src/components/admin/ProductApprovalWorkflow.tsx`

Hàm `handleRejectConfirm` — thêm `rejectionReason` vào payload:

```ts
// Hiện tại (BUG — không gửi lý do):
await updateProduct.mutateAsync({ id: selectedId, payload: { status: "DRAFT" } });

// Sau khi sửa:
await updateProduct.mutateAsync({
  id: selectedId,
  payload: { status: "DRAFT", rejectionReason: rejectReason.trim() }
});
```

### 3.7 Frontend — Hiển thị lý do từ chối trên form chỉnh sửa

**File:** `src/pages/admin/AdminProductForm.tsx`

Khi sản phẩm có `rejectionReason !== null`, hiện banner cảnh báo ở đầu form:

```
┌─────────────────────────────────────────────────────┐
│ ⚠️  Sản phẩm này đã bị từ chối                      │
│                                                      │
│ Lý do: "Ảnh sản phẩm bị mờ, mô tả thiếu..."       │
│ Từ chối bởi: admin@linea.vn — 04/04/2026 15:30     │
│                                                      │
│ Hãy chỉnh sửa theo góp ý ở trên rồi gửi duyệt lại │
└─────────────────────────────────────────────────────┘
```

### 3.8 Frontend — Cập nhật type definitions

**File:** `src/types/api.types.ts`

Thêm 3 trường mới vào interface `Product`:

```ts
rejectionReason?: string | null;
rejectedAt?: string | null;
rejectedBy?: string | null;
```

---

## 4. Danh sách file cần thay đổi

| # | File | Thay đổi |
|---|------|----------|
| 1 | `backend/prisma/schema.prisma` | Thêm 3 trường: `rejectionReason`, `rejectedAt`, `rejectedBy` vào model Product |
| 2 | `backend/src/services/productService.ts` | Xử lý lưu/xóa rejection fields + tạo notification |
| 3 | `backend/src/validations/productValidation.ts` | Thêm `rejectionReason` vào validation schema |
| 4 | `src/components/admin/ProductApprovalWorkflow.tsx` | Gửi `rejectionReason` trong payload |
| 5 | `src/pages/admin/AdminProductForm.tsx` | Hiển thị banner lý do từ chối |
| 6 | `src/types/api.types.ts` | Thêm 3 trường mới vào Product type |
| 7 | Migration file (auto-generated) | `npx prisma migrate dev --name add_product_rejection_fields` |

---

## 5. Trade-offs và ảnh hưởng liên module

### Ưu điểm

- Staff biết chính xác lý do từ chối → sửa đúng → giảm số lần từ chối lặp lại
- Admin có audit trail đầy đủ (who, when, why)
- Tận dụng 100% hệ thống notification đã có sẵn — không cần dependency mới
- Schema thay đổi nhỏ (3 nullable fields) — không ảnh hưởng dữ liệu hiện có

### Nhược điểm / Hạn chế

- Chỉ lưu lý do từ chối **lần gần nhất** — nếu sản phẩm bị từ chối nhiều lần, chỉ thấy lý do cuối cùng trên UI (lịch sử đầy đủ ở AuditLog)
- In-app notification không real-time — Staff phải refresh trang hoặc mở trang mới để thấy notification (không có WebSocket/polling trong hệ thống hiện tại)
- Notification gửi cho **tất cả Staff**, không chỉ người tạo sản phẩm — vì hệ thống hiện tại không tracking "ai tạo sản phẩm nào" (model Product không có `createdBy` field)

### Ảnh hưởng liên module

- [ ] **Product Service:** Cần sửa hàm `updateProduct` — thêm logic xử lý rejection fields. Đã rõ scope.
- [ ] **Notification Service:** Chỉ **gọi** hàm `createBulkNotifications` đã có — **không cần sửa** service này.
- [ ] **AuditLog Middleware:** Tự động log `rejectionReason` trong `details` JSON — **không cần sửa** middleware (vì nó serialize toàn bộ `req.body`).
- [ ] **AdminProductForm:** Cần đọc thêm `rejectionReason`, `rejectedAt`, `rejectedBy` từ API response — thêm banner UI.
- [ ] **Email Service:** Không gửi email cho rejection trong phiên bản này — có thể thêm sau nếu cần.
- **Rủi ro logic:** Không có race condition vì chỉ 1 Admin duyệt 1 sản phẩm tại 1 thời điểm (ProductApprovalWorkflow load danh sách `PENDING_APPROVAL` riêng).

---

## 6. So sánh với hệ thống thực tế

| Hệ thống | Cách xử lý từ chối sản phẩm |
|-----------|------------------------------|
| **Shopee Seller Center** | Từ chối kèm lý do + ảnh minh họa chỗ sai. Gửi notification + email cho seller. Lưu lịch sử duyệt đầy đủ. |
| **Tiki Seller Center** | Từ chối với lý do theo danh mục (ảnh không đạt, mô tả thiếu, v.v.). Push notification qua app. |
| **Shopify** | Không có approval workflow mặc định — merchant tự quản lý. App bên thứ 3 có thể thêm. |
| **Kế hoạch của chúng ta** | Từ chối kèm lý do tự do (free text, min 10 ký tự). In-app notification. Lưu lần từ chối gần nhất + audit log. |

→ Cách tiếp cận của chúng ta **đơn giản hơn Shopee/Tiki** (không có lý do theo danh mục, không có email) nhưng **đủ cho capstone project** và có thể mở rộng sau.

---

## 7. Cách kiểm tra sau khi triển khai

1. **Chạy migration:** `npx prisma migrate dev` — kiểm tra không lỗi
2. **Test từ chối:**
   - Đăng nhập Admin → mở trang duyệt sản phẩm → chọn sản phẩm → nhấn Từ chối → nhập lý do → xác nhận
   - Kiểm tra database: sản phẩm có `status = DRAFT`, `rejectionReason` có giá trị, `rejectedAt` và `rejectedBy` đúng
3. **Test notification:**
   - Đăng nhập Staff → kiểm tra trang Thông báo → phải thấy notification về sản phẩm bị từ chối
   - Nhấn vào notification → phải chuyển tới trang chỉnh sửa sản phẩm
4. **Test hiển thị lý do:**
   - Trên trang chỉnh sửa sản phẩm bị từ chối → phải thấy banner cảnh báo với lý do + tên admin + thời gian
5. **Test gửi duyệt lại:**
   - Staff sửa sản phẩm → gửi duyệt lại → kiểm tra database: `rejectionReason`, `rejectedAt`, `rejectedBy` đều = `null`
   - Banner cảnh báo phải biến mất
6. **Build check:** `npm run build` — không lỗi TypeScript
