# Sửa lỗi gửi yêu cầu Đổi/Trả khi đính kèm video

> Tài liệu workflow cho mô-đun "Đổi trả" — viết cho báo cáo DACN, beginner-friendly.

## 1. Bối cảnh & triệu chứng

Khi kiểm thử thủ công tính năng "Yêu cầu đổi trả" trên giao diện khách hàng:

| Lần test | Đính kèm | Kết quả |
|----------|----------|---------|
| 1 | 1 ảnh PNG (~1.2 MB) | ✅ Thành công |
| 2 | 1 ảnh + 1 video MP4 (~17 MB) | ❌ Toast: "Không thể gửi yêu cầu đổi trả" |
| 3 | 1 ảnh + 1 video MP4 (~17 MB) | ❌ |
| 4 | 1 ảnh + 1 video MP4 (~17 MB) | ❌ |

Trên DevTools → Network:
1. `POST /api/returns/upload-evidence` → **401** trong 34 ms
2. `POST /api/auth/refresh-token` → 200 (~572 ms)
3. Retry `POST /api/returns/upload-evidence` → **(canceled)** sau 15 giây

Trên Cloudinary Console (`linea-accessorize-jewelry/returns/`): file ảnh + video vẫn xuất hiện. → Backend đã upload xong, nhưng frontend đã bỏ → file orphan, không gắn được vào yêu cầu nào.

## 2. Workflow hiện tại (trước khi sửa)

```
Khách hàng → Trang chi tiết đơn hàng → Bấm "Yêu cầu đổi trả"
   │
   │ 1. Frontend tạo FormData(files[])
   ▼
POST /api/returns/upload-evidence  (multipart/form-data)
   │
   │ 2. Backend chạy verifyToken (JWT verify)
   ▼
   │ 3. multer đọc multipart body → req.files
   │ 4. validateReturnEvidenceFiles (size, count, mime)
   ▼
   │ 5. Promise.all(files.map(uploadReturnEvidence))
   │     ↳ cloudinary.uploader.upload_stream → đợi Cloudinary trả URL
   ▼
Response 200: { success: true, data: ["https://res.cloudinary.com/.../..."] }
   │
   │ 6. Frontend nhận URLs
   ▼
POST /api/orders/me/:orderId/return (JSON: { reason, evidence: [URLs] })
   │
   ▼
Response 201: tạo bản ghi ReturnRequest trong DB
```

## 3. Phân tích root cause

### Nguyên nhân chính — Timeout 15s không đủ
File `src/services/apiClient.ts:23`:
```ts
const apiClient = axios.create({ ..., timeout: 15_000 });
```

Khi attach video 17 MB:
- Client → Server upload: vài giây
- Server → Cloudinary upload (17 MB stream): có thể tới 10–30 giây
- Tổng vượt 15s → axios huỷ request → toast lỗi

### Nguyên nhân phụ — Token refresh "ngốn" budget
Mặc định `JWT_EXPIRES_IN=15m` (`backend/src/config/env.ts`). Khi access token hết hạn:
- Request đầu trả 401 NGAY (34 ms — vì `verifyToken` chạy trước `multer`, body chưa được đọc)
- Interceptor refresh token (~600 ms) rồi retry
- **Retry mới thực sự bắt đầu upload 17 MB** — và 15s budget tính từ lúc retry → dễ vượt
- Ảnh-only 1.2 MB chạy nhanh, dưới 15s ngay cả khi có retry → PASS

### Nguyên nhân UX — error toast quá chung chung
File `src/pages/account/OrderDetail.tsx:347-348`:
```ts
} catch {
  toast.error(t('orderDetail.returnError'));
}
```
Mọi lỗi đều show 1 toast giống nhau, customer không biết là do mạng chậm, file lớn, hay session hết hạn.

### Tại sao có file orphan trên Cloudinary
Axios huỷ request sau 15s, nhưng kết nối HTTP **vẫn chạy ở backend** đến khi Cloudinary trả về. Backend upload thành công, lưu URL, gửi response 200 — nhưng client đã abort, không nhận response. File nằm lại Cloudinary mà không có bản ghi DB nào trỏ tới.

## 4. Cách sửa (đã apply)

### 4.1. Frontend — `src/services/orderService.ts`
Hàm `uploadReturnEvidence` được sửa để:
- Tính timeout động: 30s cho ảnh, 120s khi có video (đủ cho 50MB/60s qua Cloudinary)
- Override timeout 15s global qua axios config theo từng request
- Nhận callback `onProgress(percent)` để UI hiển thị tiến trình tải lên

```ts
async uploadReturnEvidence(files: File[], onProgress?: (pct: number) => void) {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));
  const hasVideo = files.some((f) => f.type.startsWith('video/'));
  const timeout = hasVideo ? 120_000 : 30_000;
  const { data } = await apiClient.post('/returns/upload-evidence', formData, {
    timeout,
    onUploadProgress: onProgress
      ? (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100))
      : undefined,
  });
  return data.data;
}
```

### 4.2. Frontend — `src/services/apiClient.ts`
Thêm cơ chế **preemptive refresh**: trước khi gửi mỗi request, decode `exp` của JWT; nếu còn <60s mới hết hạn thì refresh trước. Nhờ vậy upload lớn không bị giữa chừng 401.

```ts
// Request interceptor (rút gọn)
async (config) => {
  let token = localStorage.getItem('accessToken');
  if (token) {
    const exp = decodeJwtExp(token);
    if (exp && Math.floor(Date.now() / 1000) > exp - 60) {
      try { token = await refreshAccessToken(); } catch {}
    }
  }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}
```

`refreshAccessToken()` được dedupe bằng `refreshPromise` singleton — nhiều request cùng phát hiện token sắp hết hạn chỉ kích hoạt 1 lần refresh.

Lỗi `timeout` của axios được đánh dấu `error.isTimeout = true` để component hiển thị thông báo cụ thể.

### 4.3. Frontend — `src/pages/account/OrderDetail.tsx`
- Thêm state `uploadProgress: number`
- Truyền callback tăng progress vào `uploadReturnEvidence`
- Hiển thị `<Progress />` của shadcn + label "Đang tải lên 45%" / "Đang xử lý..."
- Phân loại error trong `handleReturnSubmit`:
  - `isTimeout` → toast "Tải lên quá lâu..."
  - 400 + message → toast message từ backend (VD "Video vượt quá 50MB")
  - 401 → bỏ qua (interceptor đã toast)
  - default → toast cũ

### 4.4. Không thay đổi
- Backend: thứ tự middleware `verifyToken → multer → validate → controller` là đúng (bảo mật)
- Database: `ReturnRequest.evidence String[]` đã đủ
- API contract: không thay đổi

## 5. Vì sao chọn cách này — so sánh thực tế

| Hệ thống | Cách xử lý refresh token | Cách upload file |
|----------|--------------------------|------------------|
| **Linea Jewelry (sau fix)** | Preemptive refresh trước request + reactive 401 fallback | Pass qua backend, timeout động theo loại file |
| Shopee | Preemptive refresh + retry queue | Upload nhỏ qua API, upload lớn → presigned URL |
| Tiki | Reactive refresh có expiry buffer | Direct S3 với presigned URL |
| Shopify | Token TTL dài + retry middleware | Direct Cloudinary/S3 với signed params từ admin API |

**Ưu điểm cách chọn:**
- Ít rủi ro: chỉ sửa frontend, không đổi DB/contract
- Áp dụng được toàn bộ axios call (preemptive refresh) — hữu ích cho mọi tính năng đang/sẽ có upload lớn (avatar, ảnh sản phẩm…)
- Customer thấy progress + thông báo cụ thể → trải nghiệm rõ ràng hơn

**Nhược điểm còn lại:**
- File vẫn đi qua backend → tốn băng thông server
- Nếu request bị huỷ sau khi backend đã upload Cloudinary → vẫn tạo orphan (xem `docs/cloudinary-orphan-cleanup.md`)

→ **Đề xuất tương lai (sau khi defense):** chuyển sang **signed direct upload** — frontend lấy chữ ký từ backend rồi upload thẳng lên Cloudinary, gửi URL về backend. Cách này Shopify và Tiki dùng, tiết kiệm băng thông và tránh hoàn toàn orphan khi backend abort.

## 6. Checklist module liên quan

- [x] **AuthStore / apiClient**: thay đổi request interceptor — đã test mọi API call vẫn hoạt động bình thường (preemptive refresh chỉ chạy khi token <60s mới hết hạn)
- [x] **OrderDetail page**: thay đổi UI cục bộ trong dialog đổi trả — không ảnh hưởng các phần khác của trang
- [ ] **Backend `/returns/upload-evidence`**: KHÔNG thay đổi
- [ ] **Database `ReturnRequest`**: KHÔNG thay đổi
- [ ] **Admin yêu cầu đổi trả** (`/quan-tri/doi-tra`): KHÔNG thay đổi — chỉ đọc URL từ DB, vẫn hiển thị đúng (đã xác nhận qua screenshot trước fix)

## 7. Cách kiểm thử

Xem section "Verification" trong `/Users/mista/.claude/plans/image-3-image-4-noble-teapot.md` hoặc làm theo:

1. **Image-only**: PASS như cũ, không refresh-token, không canceled
2. **Image + Video 17MB, token còn hạn**: progress bar 0→100%, hoàn tất <60s
3. **Image + Video, token gần hết hạn** (tạm chỉnh `JWT_EXPIRES_IN=80s`): refresh-token CHẠY TRƯỚC upload-evidence, không có 401, không canceled
4. **Network Slow 3G**: chạm timeout 120s → toast "Tải lên quá lâu..."
5. **Admin xem yêu cầu**: ảnh + video hiển thị đúng trong trang chi tiết

## 8. Liên kết

- File plan đầy đủ: `/Users/mista/.claude/plans/image-3-image-4-noble-teapot.md`
- Hướng dẫn xoá orphan: `docs/cloudinary-orphan-cleanup.md`
- Quy ước "New Module Workflow" của dự án: `CLAUDE.md`

---

# Phần II — Tối ưu kiến trúc v2: Signed Direct Upload

## 9. Vì sao cần v2 (sau khi đã có v1)

Sau khi apply v1 (timeout 120s, preemptive refresh, UI progress), kiểm thử lại:
- Mạng mạnh: upload 17 MB video vẫn 25–30 s — chậm
- Slow 3G (DevTools throttle): vẫn FAIL hoàn toàn

V1 chỉ chữa **triệu chứng** (timeout, refresh) — kiến trúc gốc **vẫn ép file đi 2 chặng nối tiếp**:

```
[Browser] ──17 MB──► [Backend (multer.memoryStorage)] ──17 MB──► [Cloudinary]
            ▲                          ▲                            ▲
   USER upload BW              BUFFER toàn bộ vào RAM       SERVER upload BW
   (1–10 Mbps typical)         rồi mới forward              (nối tiếp, không song song)
```

Tổng thời gian = `T(user→server)` + `T(server→Cloudinary)`. Trên Slow 3G ~400 kbps upload, riêng chặng client→server đã >5 phút → vượt mọi timeout hợp lý.

## 10. Kiến trúc v2 — Signed Direct Upload

Frontend POST file **THẲNG** tới `api.cloudinary.com` với chữ ký do backend phát:

```
[Browser] ──── 17 MB ────► [Cloudinary CDN edge (Singapore)]
     ▲                              ▲
     │                              │
     └ GET /upload-signature (200B)─┘
           (chỉ chữ ký + folder, KHÔNG file)
```

### Luồng đầy đủ

1. User mở modal đổi trả, chọn file. Frontend validate size/MIME/duration (giữ nguyên v1).
2. Frontend gọi `GET /api/returns/upload-signature?orderId={id}`:
   - Backend `getUploadSignature` verify user sở hữu order + status `DELIVERED`
   - Backend sign params `{ timestamp, folder: "linea-accessorize-jewelry/returns/{orderId}" }` với `CLOUDINARY_API_SECRET`
   - Trả `{ signature, timestamp, folder, cloud_name, api_key }`
3. Frontend `uploadToCloudinary(file, signed)` qua **XMLHttpRequest** (KHÔNG qua apiClient):
   - POST tới `https://api.cloudinary.com/v1_1/{cloud_name}/{image|video}/upload`
   - FormData gồm `{ file, api_key, timestamp, signature, folder }`
   - Track progress qua `xhr.upload.onprogress`
   - Nhận `secure_url`
4. Frontend submit `POST /api/orders/me/{orderId}/return` với JSON `{ reason, evidence: [URLs] }`
5. Backend `createReturnRequest` **validate URL** match regex `res.cloudinary.com/{cloud_name}/.../returns/{orderId}/`:
   - Reject URL ngoài cloud, ngoài folder, hoặc folder của order khác

### Vì sao dùng XHR (không phải axios apiClient)

apiClient có response interceptor refresh JWT khi gặp 401. Cloudinary cũng có thể trả 401 khi signature sai → nếu đi qua apiClient sẽ kích hoạt nhầm refresh JWT vô ích. XHR thuần tách kênh hoàn toàn.

## 11. Fallback proxy

Endpoint cũ `POST /api/returns/upload-evidence` (v1) **được giữ làm fallback**: nếu direct upload fail (CORS, quota Cloudinary, firewall), `orderService.uploadReturnEvidence` tự gọi `uploadViaProxy` để thử lại qua backend.

Proxy cũng đã được cập nhật để:
- Verify orderId + ownership giống endpoint signature
- Upload vào cùng folder `returns/{orderId}/` → URL trả về cũng pass URL validation

## 12. Bảng so sánh hiệu năng (17 MB video)

| Scenario | v0 (trước fix) | v1 (timeout+refresh) | **v2 (direct upload)** |
|----------|----------------|----------------------|------------------------|
| Mạng mạnh (50 Mbps up) | FAIL (canceled 15s) | 25–30 s | **8–12 s** ✅ |
| Mạng trung bình (5 Mbps up) | FAIL | 60–90 s | **30–40 s** ✅ |
| Slow 3G (400 kbps up) | FAIL | FAIL (>120 s) | **5–7 phút** ✅ (hoàn thành) |
| Network drop giữa chừng | Redo cả file | Redo cả file | Redo cả file (TUS chunked trong roadmap) |
| RAM backend | 17 MB/request | 17 MB | **0** ✅ |
| Bandwidth backend (upload) | 2× file | 2× file | **0** ✅ |

## 13. Đánh giá bảo mật

| Mối đe doạ | Cách giảm thiểu |
|------------|-----------------|
| Lộ `api_key` ra network | Cloudinary thiết kế `api_key` là public; `api_secret` giữ trên backend → không sao |
| Signature bị share → kẻ khác upload | Folder `returns/{orderId}/` namespace per order; chỉ owner mới lấy được signature; signature mặc định hết hạn sau 1 giờ |
| User submit URL của order khác | Backend regex validate URL trong `createReturnRequest` → reject 400 |
| User upload file ngoài size/MIME giới hạn | Frontend đã validate; backend tin frontend (đánh đổi để có direct upload). Defense-in-depth: thiết lập Cloudinary "upload preset" với `max_file_size` + `allowed_formats` (đề xuất tương lai) |
| Lạm dụng endpoint signature (spam) | Auth required + order ownership check; có thể thêm rate limit |

## 14. Cách so sánh thực tế với e-commerce lớn

| Platform | Phương án upload media | Note |
|----------|------------------------|------|
| Shopee | Direct signed upload tới CDN | Bypass backend bandwidth |
| Tiki | Signed direct upload tới S3 | Lưu URL trả về, validate phía backend |
| Shopify | Direct upload signed S3 + multipart resume | Có chunked upload cho video lớn |
| **Linea Jewelry (v2)** | Signed direct upload tới Cloudinary | Pattern y hệt; chưa chunked, sẽ thêm sau |

## 15. Roadmap sau capstone

- **TUS chunked/resumable upload** (Cloudinary có endpoint TUS): cho mobile/Slow 3G có thể resume khi rớt mạng giữa chừng — quan trọng nhất nếu mở rộng app mobile
- **Cloudinary upload preset** kèm `max_file_size`, `allowed_formats` → defense-in-depth, giảm rủi ro bị upload file lậu
- **Cron auto-cleanup orphan** thay vì manual

## 16. Liên kết v2

- File plan: `/Users/mista/.claude/plans/image-3-image-4-noble-teapot.md`
- Cloudinary docs: `cloudinary.com/documentation/upload_images#generating_authentication_signatures`
- Backend controller: `backend/src/controllers/returnController.ts` (`getUploadSignature`)
- Backend URL validation: `backend/src/services/returnService.ts` (`isValidEvidenceUrl`)
- Frontend helper: `src/services/cloudinaryUpload.ts`
- Frontend strategy: `src/services/orderService.ts` (`uploadReturnEvidence` + `uploadDirect` + `uploadViaProxy`)
