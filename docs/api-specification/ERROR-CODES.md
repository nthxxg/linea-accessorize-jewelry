# Mã lỗi (Error Codes) — Linea Jewelry API

> Tài liệu này liệt kê **toàn bộ mã lỗi** có thể xuất hiện trong response của API, kèm HTTP status, ý nghĩa, và ví dụ frontend xử lý.

---

## 1. Cơ chế xử lý lỗi tổng quát

Backend dùng class `ApiError` (tại `backend/src/utils/ApiError.ts`) để throw lỗi có cấu trúc. Middleware `errorHandler.ts` bắt và format thành response chuẩn:

```json
{
  "success": false,
  "message": "Mô tả lỗi cho người dùng (tiếng Việt)",
  "code": "OPTIONAL_ERROR_CODE",
  "meta": { ... }
}
```

- `message`: luôn có, để hiển thị toast/dialog cho người dùng
- `code`: optional, dạng SCREAMING_SNAKE_CASE, dùng cho frontend để xử lý đặc biệt
- `meta`: optional, chứa context bổ sung (vd field bị sai, ID không tìm thấy)

---

## 2. Bảng mã lỗi structured

Tất cả mã lỗi được định nghĩa tập trung tại `backend/src/utils/errorCodes.ts`:

| Code | HTTP | Module | Ý nghĩa | Frontend handling |
|---|---|---|---|---|
| `EMAIL_NOT_VERIFIED` | 401 | Auth | User login nhưng chưa xác thực email | Redirect → `/verify-email` |
| `INVALID_CREDENTIALS` | 401 | Auth | Sai username/password | Hiển thị inline error trên form login |
| `ACCOUNT_DISABLED` | 403 | Auth | Tài khoản bị admin vô hiệu hoá | Hiển thị dialog "Tài khoản bị khoá, liên hệ admin" |
| `TOKEN_INVALID` | 401 | Auth | Access/refresh token không hợp lệ | Logout, redirect → `/sign-in` |
| `TOKEN_EXPIRED` | 401 | Auth | Token hết hạn | Tự gọi `/auth/refresh-token`, retry request gốc |
| `RATE_LIMITED` | 429 | Common | Vượt rate limit | Disable submit button + countdown |

---

## 3. HTTP Status Code cùng ý nghĩa chung

| Status | Tên chính thức | Khi nào xảy ra | Ví dụ |
|---|---|---|---|
| `200` | OK | Thao tác thành công | `GET /products` trả về list |
| `201` | Created | Tạo bản ghi mới thành công | `POST /orders` tạo đơn |
| `204` | No Content | Thành công nhưng không cần trả data | (Hiện ít dùng) |
| `400` | Bad Request | Body/query không hợp lệ | Validation Zod fail, missing required field |
| `401` | Unauthorized | Chưa đăng nhập / token sai | Gọi `/users/me` không kèm token |
| `403` | Forbidden | Đã đăng nhập nhưng không đủ quyền | CUSTOMER cố gọi `POST /vouchers` |
| `404` | Not Found | Resource không tồn tại | `GET /products/non-existent-id` |
| `409` | Conflict | Xung đột business rule | Email đã đăng ký, slug trùng, không xoá category còn product |
| `422` | Unprocessable Entity | Hiện không dùng (gộp vào 400) | — |
| `429` | Too Many Requests | Vượt rate limit | Spam `/auth/forgot-password` |
| `500` | Internal Server Error | Lỗi không bắt được ở backend | Bug, panic, DB connection lỗi |
| `503` | Service Unavailable | Backend tạm thời quá tải | Prisma connection pool timeout (P2024) |

---

## 4. Mã lỗi Prisma (database) tự động map

Khi Prisma throw lỗi `PrismaClientKnownRequestError`, error handler tự động convert:

| Prisma Code | HTTP | Message tiếng Việt | Nguyên nhân |
|---|---|---|---|
| `P2002` | 409 | `Dữ liệu với {field} này đã tồn tại` | Unique constraint vi phạm (vd email trùng) |
| `P2003` | 400 | `Bản ghi tham chiếu không tồn tại` | Foreign key tới bản ghi không có |
| `P2025` | 404 | `Không tìm thấy bản ghi` | Update/delete bản ghi không tồn tại |
| `P2034` | 409 | `Yêu cầu bị xung đột, vui lòng thử lại` | Transaction conflict (race condition) |
| `P2024` | 503 | `Máy chủ đang bận, vui lòng thử lại sau` | Connection pool timeout (Neon cold start) |
| `P2021` | 500 | `Lỗi cấu hình cơ sở dữ liệu` | Table không tồn tại (migration chưa chạy) |
| `P2022` | 500 | `Lỗi cấu hình cơ sở dữ liệu` | Column không tồn tại |

---

## 5. Mã lỗi Multer (upload file)

| Multer Code | HTTP | Message tiếng Việt |
|---|---|---|
| `LIMIT_FILE_SIZE` | 400 | Tệp quá lớn (tối đa 10MB) |
| `LIMIT_FILE_COUNT` | 400 | Quá nhiều tệp (tối đa 8) |
| `LIMIT_UNEXPECTED_FILE` | 400 | Trường tệp không mong muốn |

---

## 6. Mã lỗi VNPay

| Code (vnp_ResponseCode) | Ý nghĩa |
|---|---|
| `00` | Giao dịch thành công |
| `07` | Giao dịch nghi ngờ gian lận |
| `09` | Thẻ chưa đăng ký Internet Banking |
| `10` | Thẻ/Tài khoản sai > 3 lần |
| `11` | Hết hạn chờ thanh toán |
| `12` | Thẻ/Tài khoản bị khoá |
| `13` | Sai OTP |
| `24` | Khách hủy giao dịch |
| `51` | Tài khoản không đủ số dư |
| `65` | Tài khoản vượt quá hạn mức giao dịch |
| `75` | Ngân hàng đang bảo trì |
| `79` | Sai mật khẩu thanh toán quá số lần quy định |
| `99` | Lỗi khác (không xác định) |

Xem chi tiết: [VNPay docs](https://sandbox.vnpayment.vn/apis/docs/loi-ipn-tra-ve/).

---

## 7. Ví dụ frontend xử lý lỗi (Axios interceptor)

```typescript
// src/services/apiClient.ts (đã có sẵn trong dự án)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response } = error;
    if (!response) return Promise.reject(error);

    const { status, data } = response;

    // Token hết hạn — tự refresh
    if (status === 401 && data?.code === 'TOKEN_EXPIRED') {
      await refreshAccessToken();
      return apiClient.request(error.config); // retry
    }

    // Email chưa verify — chuyển trang
    if (status === 401 && data?.code === 'EMAIL_NOT_VERIFIED') {
      window.location.href = '/verify-email';
      return;
    }

    // Rate limited — disable button
    if (status === 429) {
      toast.error('Quá nhiều yêu cầu, vui lòng thử lại sau');
      return Promise.reject(error);
    }

    // Còn lại — hiển thị message từ backend
    toast.error(data?.message || 'Có lỗi xảy ra');
    return Promise.reject(error);
  }
);
```

---

## 8. Hướng dẫn thêm mã lỗi mới

Khi backend cần thêm 1 case lỗi đặc biệt frontend phải xử lý riêng:

1. Thêm vào `backend/src/utils/errorCodes.ts`:
   ```typescript
   export enum ErrorCode {
     // ... existing
     OUT_OF_STOCK = 'OUT_OF_STOCK',  // <-- mới
   }
   ```
2. Sử dụng trong controller:
   ```typescript
   throw ApiError.badRequest('Sản phẩm đã hết hàng', { code: ErrorCode.OUT_OF_STOCK });
   ```
3. Cập nhật bảng này.
4. Cập nhật `src/services/apiClient.ts` ở frontend để handle (nếu cần).
5. Cập nhật `docs/api-specification/ERROR-CODES.md`.

---

**Liên quan:**
- [00-OVERVIEW.md](./00-OVERVIEW.md) — Tổng quan API
- `backend/src/middlewares/errorHandler.ts` — Source of truth cho error mapping
- `backend/src/utils/errorCodes.ts` — Định nghĩa enum
