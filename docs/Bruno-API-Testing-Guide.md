# Hướng dẫn Test API với Bruno cho dự án Linea Jewelry

> Tài liệu này dành cho sinh viên đang học kiến trúc client-side rendering (frontend tách rời backend) và muốn tự tạo bộ test API bằng Bruno cho dự án DACN của mình. Đọc xong, bạn sẽ:
> 1. Hiểu API/HTTP/REST/JWT đủ để giải thích cho instructor.
> 2. Biết cách tạo từng request trong Bruno bằng giao diện đồ hoạ (không cần gõ file `.bru` thủ công).
> 3. Có bảng tham khảo đầy đủ 23 module backend của dự án — biết URL, method, body, auth của mọi endpoint.
> 4. Hoàn thành 10 bài tập thực hành và tự tin trả lời instructor khi được hỏi bất kỳ luồng nào.

---

## Mục lục

- [Phần 1 — Lý thuyết nền tảng](#phần-1--lý-thuyết-nền-tảng)
- [Phần 2 — Bruno UI: tạo request không cần gõ file](#phần-2--bruno-ui-tạo-request-không-cần-gõ-file)
- [Phần 3 — Mở workspace `/bruno/` của dự án](#phần-3--mở-workspace-brunỏ-của-dự-án)
- [Phần 4 — Authentication flow chi tiết](#phần-4--authentication-flow-chi-tiết)
- [Phần 5 — Endpoint reference (23 modules)](#phần-5--endpoint-reference-23-modules)
- [Phần 6 — Kỹ thuật nâng cao trong Bruno](#phần-6--kỹ-thuật-nâng-cao-trong-bruno)
- [Phần 7 — 10 bài tập thực hành](#phần-7--10-bài-tập-thực-hành)
- [Phần 8 — Cheatsheet: khi instructor hỏi](#phần-8--cheatsheet-khi-instructor-hỏi)
- [Phần 9 — FAQ và troubleshooting](#phần-9--faq-và-troubleshooting)

---

## Phần 1 — Lý thuyết nền tảng

### 1.1 API là gì? Vì sao phải test API?

**API** (Application Programming Interface) là "thực đơn" mà backend cung cấp cho frontend. Frontend (React) muốn làm gì cũng phải gọi API — mỗi cú click là một (hoặc nhiều) HTTP request gửi tới backend.

**Test API** = thử từng "món" trong thực đơn xem có đúng đầu vào, đầu ra, và xử lý lỗi như mong đợi chưa, **trước khi** UI phụ thuộc vào nó. Nếu chỉ click thử trên trình duyệt, bạn không kiểm soát được dữ liệu, và khi sai sẽ khó biết lỗi ở backend hay frontend.

Test API tách rời UI giúp:
- Phát hiện sớm bug ở tầng backend.
- Test các trường hợp khó tạo bằng UI (vd: gửi 1000 đơn hàng giả, gửi token sai, payload thiếu field).
- Tạo "tài liệu sống" — collection chứa toàn bộ endpoint, người mới vào dự án mở Bruno là hiểu hệ thống làm gì.

### 1.2 HTTP cơ bản

Mọi giao tiếp giữa frontend và backend dự án này đều qua HTTP. Một HTTP request gồm 4 phần:

| Phần | Ví dụ | Vai trò |
|---|---|---|
| **Method** | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | Mô tả ý định: đọc / tạo / cập nhật / xoá |
| **URL** | `http://localhost:3001/api/products?page=1` | Tài nguyên bạn muốn thao tác |
| **Headers** | `Authorization: Bearer xxx`, `Content-Type: application/json` | Metadata: ai gửi, định dạng body |
| **Body** | `{ "name": "Vòng cổ" }` | Dữ liệu (chỉ POST/PUT/PATCH thường có body) |

**HTTP method và ý nghĩa REST:**
| Method | Ý nghĩa | Ví dụ trong dự án |
|---|---|---|
| GET | Đọc, idempotent (gọi nhiều lần không thay đổi DB) | `GET /products` (list) |
| POST | Tạo mới | `POST /auth/signup` |
| PUT | Thay thế / cập nhật toàn bộ resource | `PUT /users/me` |
| PATCH | Cập nhật một phần | `PATCH /products/bulk-status` |
| DELETE | Xoá | `DELETE /cart/:productId` |

**Status code — backend trả gì để báo kết quả:**
| Mã | Tên | Khi nào |
|---|---|---|
| 200 | OK | Request thành công, có body |
| 201 | Created | Tạo mới thành công |
| 204 | No Content | Thành công nhưng không trả body |
| 400 | Bad Request | Body sai schema, validation thất bại |
| 401 | Unauthorized | Thiếu hoặc sai token (chưa login) |
| 403 | Forbidden | Có token nhưng không đủ quyền (vd: customer gọi endpoint admin) |
| 404 | Not Found | Resource không tồn tại |
| 409 | Conflict | Tài nguyên xung đột (vd: email đã đăng ký) |
| 429 | Too Many Requests | Bị rate limit chặn |
| 500 | Internal Server Error | Backend bug |

Quy tắc nhớ: **2xx = thành công, 4xx = lỗi do client, 5xx = lỗi do server.**

### 1.3 REST API và JSON

Dự án này theo phong cách **REST** — mỗi URL đại diện cho một loại resource (ví dụ: `/products`, `/orders`), method nói lên hành động.

**Quy ước URL trong dự án:**
- `GET /api/products` — danh sách
- `GET /api/products/:id` — 1 sản phẩm theo `id`
- `GET /api/products/slug/:slug` — 1 sản phẩm theo `slug` (frontend dùng cho SEO URL)
- `POST /api/products` — tạo mới
- `PUT /api/products/:id` — cập nhật
- `DELETE /api/products/:id` — xoá

**JSON** = JavaScript Object Notation, định dạng dữ liệu chuẩn của API:
```json
{
  "id": "clxxx",
  "name": "Vòng cổ ngọc trai",
  "price": 1500000,
  "isFeatured": true,
  "images": [{ "url": "..." }]
}
```
Mọi response từ backend dự án đều có dạng:
```json
{ "success": true, "data": {...} }
```
Hoặc lỗi:
```json
{ "success": false, "error": "Email đã được đăng ký", "statusCode": 400 }
```

### 1.4 Client-side rendering: vì sao tách rời frontend & backend

Dự án Linea dùng **CSR (Client-Side Rendering)**:
- **Backend** (Express + Prisma chạy ở `localhost:3001`) chỉ trả JSON. Không render HTML.
- **Frontend** (React chạy ở `localhost:8080`) tải file JS trống lúc đầu, rồi gọi API để lấy data và tự render trên trình duyệt.

So với SSR (server-side rendering — như PHP/JSP truyền thống), CSR có ưu điểm:
- Trải nghiệm app-like (chuyển trang không reload).
- Backend có thể phục vụ nhiều client cùng lúc (web, mobile, third-party).

Nhưng CSR đòi hỏi REST API rõ ràng — đó là lý do phải test API riêng.

### 1.5 Authentication: JWT + refresh token + cookie

**Vấn đề:** HTTP stateless — server không nhớ user nào vừa gửi request. Phải có cách user "chứng minh" mình đã đăng nhập.

**Giải pháp dự án này dùng:**

| Token | Loại | Vòng đời | Lưu ở đâu | Gửi qua đâu |
|---|---|---|---|---|
| **Access token** | JWT chứa `{ userId, email, role }` | 15 phút | localStorage (frontend) | Header `Authorization: Bearer <token>` |
| **Refresh token** | Random hex 64 ký tự, lưu DB | 7 ngày | HTTP-only cookie (browser tự gửi) | Cookie `refreshToken` |

**Vì sao dùng 2 token, không phải 1?**
- Access token ngắn (15m) → nếu bị hacker copy, chỉ dùng được 15 phút.
- Refresh token dài (7d), nhưng lưu trong cookie HTTP-only → JavaScript không đọc được, an toàn hơn trước XSS attack.
- Khi access token hết hạn, frontend GỌI ngầm `/auth/refresh-token` để xin token mới → user không hề biết.

**Diagram flow:**
```
[Login] → backend trả (access + refresh) → frontend lưu access vào localStorage,
          browser tự lưu refresh vào cookie

[Mỗi API call] → frontend gắn header `Authorization: Bearer <access>` → backend verify

[Access hết hạn 15m] → API trả 401
          → axios interceptor tự gọi POST /auth/refresh-token (cookie tự gửi)
          → backend cấp access mới → interceptor lưu lại + retry request gốc
          → user không thấy gì cả

[Logout] → backend xoá refresh token khỏi DB + clear cookie
          → frontend xoá access khỏi localStorage
```

**3 vai trò trong dự án:**
- `CUSTOMER` — khách mua hàng (mặc định khi signup).
- `STAFF` — nhân viên: quản lý đơn, sản phẩm, kho. Không xem được Admin/Staff khác.
- `ADMIN` — toàn quyền.

Endpoint nào yêu cầu role cụ thể được middleware `authorize('ADMIN', 'STAFF')` kiểm tra. Customer gọi sẽ bị **403 Forbidden**, không phải 401.

---

## Phần 2 — Bruno UI: tạo request không cần gõ file

Mục tiêu của phần này: bạn **mở app Bruno**, **click chuột để tạo request**, không cần biết về cú pháp file `.bru`. Bruno sẽ tự sinh file ngầm trong workspace của dự án.

### 2.1 Cài đặt Bruno

**macOS:**
```bash
brew install --cask bruno
```
Hoặc tải DMG tại https://www.usebruno.com/downloads.

Khi mở Bruno lần đầu, bạn sẽ thấy màn hình "Open Collection" — đó là điểm bắt đầu.

### 2.2 Bruno workspace là gì

**Collection** trong Bruno = **một thư mục trên ổ cứng** chứa các file `.bru`. Khác Postman (lưu trên cloud), Bruno lưu mọi thứ thành file plain-text → bạn `git commit` được, hai người đồng bộ qua repo.

Trong dự án Linea, collection nằm tại `/Users/mista/src/linea-accessorize-jewelry/bruno/`. Cấu trúc:
```
bruno/
├── bruno.json                # collection config (tên, version)
├── environments/
│   ├── Local.bru             # biến BaseURL, accessToken, ... cho môi trường local
│   └── Production.bru
├── 00-Health/                # 1 ví dụ GET đơn giản
├── 01-Auth/                  # 9 ví dụ Auth — đầy đủ flow
├── 02-Users-Profile/         # 14 ví dụ — JSON, multipart, query, path params, admin role
└── 03-Products/Admin/        # 6 ví dụ admin CRUD + multipart
```

Các thư mục `02`, `03` là **ví dụ tham khảo** đã được tạo sẵn cho bạn. Khi bạn muốn xem một file `.bru` trông thế nào, click vào nó trong sidebar Bruno → chuyển sang tab **"Code"** ở góc phải → thấy nguyên file. Nhưng bạn KHÔNG cần gõ file thủ công — bạn dùng giao diện.

### 2.3 Mở collection của dự án

1. Bruno → menu **Collection** → **Open Collection**.
2. Trỏ tới `/Users/mista/src/linea-accessorize-jewelry/bruno/`.
3. Sidebar trái xuất hiện collection "Linea Jewelry API" với 4 thư mục con (`00-Health`, `01-Auth`, ...).
4. Góc trên phải, dropdown environment chọn **Local**.

### 2.4 Cấu trúc giao diện Bruno

```
┌─────────────────────────────────────────────────────────────────┐
│ Sidebar (collections)  │  Tab editor                            │
│                        │                                        │
│ Linea Jewelry API      │  POST  {{BaseURL}}/auth/signin   [Send]│
│ ├─ 00-Health           │ ┌────────────────────────────────────┐ │
│ ├─ 01-Auth             │ │ Params │ Body │ Headers │ Auth │ ..│ │
│ │  ├─ 01-SignUp        │ ├────────────────────────────────────┤ │
│ │  ├─ 02-Verify Email  │ │  (nội dung tab đang chọn)          │ │
│ │  ├─ 04-SignIn ◀━━ chọn│                                       │ │
│ │  └─ ...              │ └────────────────────────────────────┘ │
│ ├─ 02-Users-Profile    │                                        │
│ │  └─ ...              │  Response panel                        │
│ └─ ...                 │  Status: 200 OK   Time: 234ms          │
│                        │  ┌──────────────────────────────────┐  │
│                        │  │ { "success": true, ... }         │  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.5 Tạo request mới — 10 bước với UI

Giả sử bạn muốn tạo request "Lấy danh sách sản phẩm" (`GET /api/products`).

**Bước 1 — Tạo folder (nếu chưa có):**
- Click chuột phải vào collection "Linea Jewelry API" trong sidebar.
- Chọn **New Folder** → đặt tên `03-Products` (Bruno tự tạo thư mục cùng tên trên ổ).

**Bước 2 — Tạo request mới:**
- Click chuột phải vào folder `03-Products` → **New Request**.
- Nhập tên: `01-List Products`.
- Chọn **Type**: `Http Request`.
- Method: `GET`.
- URL tạm: `{{BaseURL}}/products`.
- OK.

**Bước 3 — Sửa URL:**
Click vào ô URL ở trên cùng → bạn có thể paste hoặc gõ. URL của bạn nên dùng biến `{{BaseURL}}` (môi trường) để dễ chuyển giữa local/prod:
```
{{BaseURL}}/products?page=1&limit=12
```

**Bước 4 — Thêm query params (cách trực quan):**
Thay vì gõ trực tiếp `?page=1&limit=12` vào URL, tab **Params** cho bạn thêm từng cặp key-value:
- Click tab **Params** → click "+" → key: `page`, value: `1` → "+" lần nữa → key: `limit`, value: `12`.
- Bruno tự đồng bộ vào URL.

**Bước 5 — Headers (nếu cần):**
Endpoint public không cần header đặc biệt. Bruno tự gắn `Content-Type: application/json` cho POST/PUT có body JSON.

**Bước 6 — Auth:**
- Click tab **Auth**.
- Chọn dropdown:
  - `No Auth` cho endpoint public (như `GET /products`).
  - `Bearer Token` cho endpoint cần đăng nhập → gõ `{{accessToken}}` vào ô Token.
  - Bruno sẽ tự gắn header `Authorization: Bearer <giá trị accessToken trong env>`.

**Bước 7 — Body (chỉ POST/PUT/PATCH):**
- Tab **Body** → chọn loại:
  - `JSON` — paste object JSON.
  - `Multipart Form` — cho upload file.
  - `Form URL Encoded` — hiếm dùng.
  - `None` — không body.

**Bước 8 — Lưu:**
- `Cmd + S` hoặc icon đĩa mềm. Bruno tự ghi file `.bru` vào ổ.

**Bước 9 — Send:**
- Bấm nút **Send** (mũi tên xanh ở góc phải) hoặc `Cmd + Enter`.
- Response hiện ở panel dưới: status code, body, headers, cookies, time.

**Bước 10 — Inspect response:**
- Tab **Response** → xem body JSON đã được prettify.
- Tab **Headers** → xem `Set-Cookie` (nếu có), `Content-Type`, …
- Tab **Cookies** → xem cookie domain `localhost:3001` (chứa `refreshToken` nếu vừa signin).

### 2.6 Environment & biến (`{{BaseURL}}`, `{{accessToken}}`)

**Biến môi trường** giúp bạn không phải hardcode URL/token trong từng request.

**Mở danh sách env:**
- Sidebar phải có icon đám mây ▼ (top right). Click.
- Bạn sẽ thấy 2 environment có sẵn: `Local`, `Production`.
- Mỗi env là 1 file `.bru` trong `bruno/environments/`.

**Sửa biến:**
- Click icon bút chì cạnh tên env → mở editor.
- Có 2 mục: `vars` (biến thường) và `vars:secret` (biến nhạy cảm như token).
- Trong Local có sẵn các biến: `BaseURL`, `accessToken`, `productId`, `productSlug`, `orderId`, `categoryId`, `addressId`, `voucherCode`, …
- Lúc đầu hầu hết biến ID đều rỗng. Sau khi chạy request `01-Auth/04-SignIn.bru`, biến `accessToken` sẽ được tự điền (nhờ post-response script).

**Dùng biến trong request:**
- Mọi nơi (URL, headers, body, auth token) gõ `{{tên_biến}}` Bruno sẽ thay khi gửi.
- VD: `{{BaseURL}}/products/{{productId}}` → khi gửi thành `http://localhost:3001/api/products/clxxx123`.

**Cách lưu biến tự động qua script (đã dùng trong `01-Auth/04-SignIn.bru`):**
- Tab **Script** → ô **Post Response** dán JS:
```js
if (res.status === 200 && res.body.data && res.body.data.accessToken) {
  bru.setEnvVar("accessToken", res.body.data.accessToken);
}
```
- Khi response thành công, Bruno tự lưu accessToken vào env.

### 2.7 Tests (assertions tự động)

Tab **Tests** cho phép viết JS để KIỂM TRA response. Cú pháp giống Mocha/Chai:
```js
test("status code is 200", function() {
  expect(res.status).to.equal(200);
});

test("returns array of products", function() {
  expect(res.body.data).to.be.an("array");
});
```
Sau khi Send, panel response có tab **Tests** hiển thị PASS/FAIL từng test. Tốt cho regression — bạn biết ngay endpoint hỏng khi backend đổi shape.

### 2.8 Tài liệu (Docs) cho mỗi request

Tab **Docs** cho phép viết Markdown mô tả endpoint — giống file README mini cho từng API. **Đây là chìa khoá để demo cho instructor:** bạn mở request, chỉ vào tab Docs, đọc lại để giải thích.

Khi bạn xuất collection (Bruno → File → Export → OpenAPI), nội dung Docs sẽ thành description trong tài liệu OpenAPI — dùng được cho báo cáo DACN.

---

## Phần 3 — Mở workspace `/bruno/` của dự án

### 3.1 Khởi động backend trước khi test

Mọi request đều cần backend đang chạy ở `localhost:3001`.
```bash
cd /Users/mista/src/linea-accessorize-jewelry/backend
npm run dev
```
Đợi log `Server running on port 3001`.

### 3.2 Smoke test đầu tiên: `00-Health/Health Check.bru`

Đây là request đơn giản nhất, tạo sẵn cho bạn — `GET /api/health`. Mục đích: xác nhận backend còn sống và Bruno gọi được.

1. Sidebar → click `00-Health > Health Check`.
2. Bấm **Send**.
3. Response phải là **200 OK** với body `{ "status": "ok", "timestamp": "..." }`.

Nếu **không** ra 200:
- **Connection refused** → backend chưa chạy. Vào terminal `npm run dev`.
- **404 Not Found** → bạn quên `/api/` trong URL.
- **Timeout** → backend bị treo, restart nó.

### 3.3 Studying mẫu Auth có sẵn (`01-Auth/`)

Folder `01-Auth/` chứa 9 file `.bru` mẫu. Bạn không cần tạo lại — chỉ cần học từ chúng:

| Thứ tự | File | Học gì |
|---|---|---|
| 1 | `01-SignUp.bru` | POST với JSON body, `auth: none` |
| 2 | `02-Verify Email.bru` | Dùng env var `{{verifyToken}}` trong body |
| 3 | `03-Resend Verification (Guest).bru` | Endpoint chống enumeration attack |
| 4 | `04-SignIn.bru` | **Quan trọng** — post-response script tự lưu accessToken |
| 5 | `05-Get Me.bru` | GET với `auth: bearer` + `{{accessToken}}` |
| 6 | `06-Refresh Token.bru` | Cookie-based auth, không phải Bearer |
| 7 | `07-Logout.bru` | Post-response script CLEAR token |
| 8 | `08-Forgot Password.bru` | Endpoint không cần auth nhưng có rate limit |
| 9 | `09-Reset Password.bru` | Reset bằng token email |

### 3.4 Bài "warm-up": chạy 5 request liên tiếp

Mục tiêu: hiểu pipeline auth từ đầu tới cuối.

1. **Mở `01-Auth/01-SignUp.bru`** → đổi `email`, `username` trong body thành giá trị độc nhất (vd: `email: "test01@gmail.com"`, `username: "test01"`) → Send → kỳ vọng 201.
2. Vào DB hoặc check email để lấy `token` xác minh:
   ```sql
   SELECT token FROM "EmailVerificationToken"
   WHERE "userId" = (SELECT id FROM "User" WHERE email = 'test01@gmail.com')
   ORDER BY "createdAt" DESC LIMIT 1;
   ```
3. Mở **environment Local** → dán giá trị token vào biến `verifyToken` → Save.
4. **Mở `01-Auth/02-Verify Email.bru`** → Send → 200.
5. **Mở `01-Auth/04-SignIn.bru`** → đổi env `testUsername` = `test01`, `testPassword` = mật khẩu vừa dùng → Send → 200. Để ý log: `[SignIn] accessToken saved to env`.
6. **Mở `01-Auth/05-Get Me.bru`** → Send (không cần đổi gì, biến `accessToken` đã có sẵn) → 200, trả thông tin user.
7. **Mở `01-Auth/07-Logout.bru`** → Send → biến `accessToken` bị clear.

Nếu bước 5 trả 401 thay vì 200: bạn bị rate-limit vì test quá nhanh, đợi 15 phút hoặc restart backend.

---

## Phần 4 — Authentication flow chi tiết

### 4.1 Toàn cảnh

```
   [User]                  [Frontend]                  [Backend]              [DB]
     │                          │                          │                    │
     │  click "Đăng nhập"        │                          │                    │
     │ ────────────────────────▶ │  POST /auth/signin       │                    │
     │                          │ ─────────────────────────▶│                    │
     │                          │                          │ verify password    │
     │                          │                          │ ─────────────────▶ │
     │                          │                          │ tạo refresh token  │
     │                          │                          │ ─────────────────▶ │
     │                          │  200 + { accessToken,    │                    │
     │                          │       Set-Cookie: refresh}│                    │
     │                          │ ◀───────────────────────  │                    │
     │                          │ lưu accessToken vào      │                    │
     │                          │ localStorage             │                    │
     │  thấy "Đã đăng nhập"      │                          │                    │
     │ ◀───────────────────────  │                          │                    │
     │                          │                          │                    │
     │  click "Xem cart"         │                          │                    │
     │ ────────────────────────▶ │  GET /cart               │                    │
     │                          │  + Authorization: Bearer │                    │
     │                          │ ─────────────────────────▶│ verifyToken        │
     │                          │                          │ ─────────────────▶ │
     │                          │  200 + { items: [...] }  │                    │
     │                          │ ◀───────────────────────  │                    │
```

### 4.2 Khi access token hết hạn (15 phút sau)

```
GET /cart Authorization: Bearer <token-cũ>
   → backend trả 401
   → axios interceptor (apiClient.ts:58-122) BẮT 401
   → tự động: POST /auth/refresh-token (cookie refreshToken tự gửi)
   → backend verify cookie, cấp accessToken mới + Set-Cookie refresh mới (rotation)
   → interceptor lưu lại token mới vào localStorage
   → REPLAY request /cart với Bearer mới
   → trả 200 cho component như bình thường
   → user không hề biết
```

### 4.3 Lưu ý khi test trong Bruno

Bruno KHÔNG TỰ ĐỘNG dùng cookie `refreshToken` cho request tiếp theo (nó không phải browser). Để test refresh:
1. Sau khi `04-SignIn.bru` Send xong, click tab **Cookies** ở response → copy giá trị cookie `refreshToken`.
2. Mở `06-Refresh Token.bru` → tab **Headers** → thêm `Cookie: refreshToken=<giá_trị_vừa_copy>`.
3. Send → kỳ vọng 200 với accessToken mới.

Hoặc đơn giản hơn: dùng frontend thật, mở DevTools Network để xem flow refresh diễn ra trong UI.

### 4.4 Source code đối chiếu

| Logic | File backend | File frontend |
|---|---|---|
| Verify Bearer | `backend/src/middlewares/auth.ts:34-53` | (không) |
| Set refresh cookie | `backend/src/controllers/authController.ts:32-48` | (không) |
| Refresh tự động trên 401 | `backend/src/controllers/authController.ts:175-226` | `src/services/apiClient.ts:58-122` |
| Lưu token vào localStorage | (không) | `src/stores/authStore.ts:59` |
| Hydrate user khi mở app | `backend/src/controllers/authController.ts:162-173` (`getProfile`) | `src/stores/authStore.ts:132-148` |

---

## Phần 5 — Endpoint reference (23 modules)

### Cách đọc bảng

| Cột | Ý nghĩa |
|---|---|
| **Method + Path** | URL đầy đủ, prefix `/api` đã ngầm. Trong Bruno gõ `{{BaseURL}}/<path>` |
| **Auth** | `Public` = không cần token; `Customer` = bất kỳ user đăng nhập; `Admin/Staff` = role ADMIN hoặc STAFF; `Admin` = chỉ ADMIN |
| **Body / Query** | Field cần truyền (xem chi tiết trong validation file) |
| **Frontend trigger** | Component / service nào trong React gọi endpoint này |

> **Mẹo dùng bảng:** khi tạo 1 request mới trong Bruno, copy method + path từ bảng vào URL, set Auth theo cột Auth, set Body/Query theo cột tương ứng.

### Quick start cho mỗi module

Sau bảng của mỗi module có một mục **"Cách tạo trong Bruno"** với 4-5 dòng hướng dẫn ngắn — chỉ làm 1 lần là biết pattern, các endpoint còn lại trong module copy y chang.

---

### Module 1 — Auth (`/api/auth`) ✓ ĐÃ CÓ MẪU TRONG `01-Auth/`

| Method + Path | Auth | Body / Query | Frontend trigger |
|---|---|---|---|
| `POST /auth/signup` | Public | `{ email, username, password, firstName, lastName, phone? }` | `signup-form.tsx`, `authService.register` |
| `POST /auth/signin` | Public | `{ username, password }` | login form, `authService.login` |
| `POST /auth/logout` | Public (cookie) | — | account menu, `authService.logout` |
| `POST /auth/refresh-token` | Public (cookie) | — | `apiClient.ts` interceptor (auto) |
| `POST /auth/forgot-password` | Public | `{ email }` | `quen-mat-khau` page |
| `POST /auth/reset-password` | Public | `{ token, newPassword }` | `dat-lai-mat-khau` page |
| `POST /auth/verify-email` | Public | `{ token }` | `xac-thuc-email` page |
| `POST /auth/resend-verification-by-email` | Public | `{ email }` | "Gửi lại email" button on verify page |
| `POST /auth/resend-verification` | Customer | — | account-settings (đã đăng nhập nhưng chưa verify) |
| `GET /auth/me` | Customer | — | `authStore.hydrate` khi mở app |

**Bạn đã có 9 file mẫu ở `01-Auth/`. KHÔNG cần tạo lại.**

---

### Module 2 — Users / Profile (`/api/users`) ✓ ĐÃ CÓ MẪU TRONG `02-Users-Profile/`

#### 2.1 My profile

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `PUT /users/me` | Customer | `{ firstName?, lastName?, phone?, avatarUrl? }` | account settings, `userService.updateProfile` |
| `PUT /users/me/password` | Customer | `{ currentPassword, newPassword }` | `userService.changePassword` |
| `POST /users/me/uploadAvatar` | Customer | multipart `file` | `userService.uploadAvatar` |

#### 2.2 Addresses

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /users/me/addresses` | Customer | — | `addressService.getAddresses` |
| `POST /users/me/addresses` | Customer | `{ recipientName, phone, province, district, ward, addressDetail, isDefault? }` | "Thêm địa chỉ" |
| `PUT /users/me/addresses/:id` | Customer | partial | "Sửa địa chỉ" |
| `DELETE /users/me/addresses/:id` | Customer | — | "Xoá" |
| `PUT /users/me/addresses/:id/default` | Customer | — | "Đặt mặc định" |

#### 2.3 Admin user management

| Method + Path | Auth | Query/Body | Trigger |
|---|---|---|---|
| `GET /users` | Admin/Staff | `?page&limit&search&role&isActive` | `AdminCustomers.tsx` |
| `GET /users/:id` | Admin/Staff | — | `AdminCustomerDetail.tsx` |
| `GET /users/:id/analytics` | Admin | — | tab "Thống kê" |
| `POST /users` | Admin | `{ email, username, password, firstName, lastName, role? }` | "Thêm nhân viên" |
| `PUT /users/:id` | Admin | partial + `{ role?, isActive? }` | "Sửa user" |
| `DELETE /users/:id` | Admin | — | soft delete (set isActive=false) |

**14 file mẫu trong `02-Users-Profile/` — đối chiếu nếu cần.**

---

### Module 3 — Products (`/api/products`) — `03-Products/Admin/` có 6 mẫu

#### 3.1 Public

| Method + Path | Auth | Query/Body | Trigger |
|---|---|---|---|
| `GET /products` | Public | `?page&limit&search&categoryId&minPrice&maxPrice&status&isFeatured&material&onSale&sort&order` | `productService.getProducts` |
| `GET /products/autocomplete` | Public | `?q=<keyword>` | header search box |
| `GET /products/slug/:slug` | Public | — | `/product/:slug` page |
| `GET /products/related/:slug` | Public | — | "Có thể bạn quan tâm" |
| `GET /products/:productId/variants` | Public | — | product detail (variant selector) |

#### 3.2 Admin

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /products/admin` | Admin/Staff | giống public + status DRAFT/INACTIVE | `AdminProducts.tsx` |
| `GET /products/:id` | Admin/Staff | — | edit form |
| `POST /products` | Admin/Staff | **multipart**: `name, slug, categoryId, price, ...` + `images[]` (≤8 files) + `materials/sizes` (JSON string) | "Thêm sản phẩm" |
| `PUT /products/:id` | Admin/Staff | multipart + `existingImages` (JSON string) | "Lưu sản phẩm" |
| `DELETE /products/:id` | Admin | — | soft delete (status=DELETED) |
| `POST /products/images/upload` | Admin/Staff | multipart `file` | drag-drop ảnh trong form |
| `DELETE /products/images` | Admin/Staff | `?publicId=...` | xoá ảnh |
| `PATCH /products/bulk-status` | Admin | `{ productIds: [], status: 'ACTIVE'\|... }` | bulk action button |

**Cách tạo trong Bruno (cho `POST /products`):**
1. Tạo request POST tới `{{BaseURL}}/products`.
2. Tab Auth → Bearer Token → `{{accessToken}}` (đăng nhập trước với role ADMIN/STAFF).
3. Tab Body → chọn **Multipart Form**.
4. Thêm key `name`, `slug`, `categoryId` (= `{{categoryId}}` từ env), `price` = `1500000`, `status` = `ACTIVE`.
5. Thêm key `materials`, value: `[{"label":"Bạc 925","colorHex":"#C0C0C0"}]` (chuỗi JSON, không phải object).
6. Thêm key `images`, click icon "file" cạnh value, chọn ảnh từ máy. Thêm `images` lần nữa cho ảnh thứ 2 (tối đa 8).
7. Send → kỳ vọng 201 với `data.id` mới.

---

### Module 4 — Variants (`/api/products/:productId/variants`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /products/:productId/variants` | Public | — | product detail |
| `GET /products/:productId/variants/admin` | Admin/Staff | — | admin variants page |
| `POST /products/:productId/variants/generate` | Admin/Staff | `{ axes: { size: ['S','M'], material: ['Bạc','Vàng'] }, basePrice?, baseSku? }` | "Sinh tự động biến thể" |
| `PUT /products/:productId/variants/:variantId` | Admin/Staff | `{ sku?, price?, stockQuantity?, attributes? }` | sửa variant |
| `DELETE /products/:productId/variants/bulk` | Admin | `{ variantIds: [] }` | xoá nhiều |
| `DELETE /products/:productId/variants/:variantId` | Admin | — | xoá 1 |

**Cách tạo (cho Generate Variants):** POST tới `{{BaseURL}}/products/{{productId}}/variants/generate`, body JSON `{ "axes": { "size": ["S","M","L"], "material": ["Bạc 925","Vàng 18k"] }, "basePrice": 1500000, "baseSku": "VONG-001" }` → backend tạo cartesian product 3×2 = 6 variant.

---

### Module 5 — Categories (`/api/categories`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /categories` | Public | `?page&limit&search&sort` | admin category list |
| `GET /categories/tree` | Public | — | filter sidebar storefront |
| `GET /categories/:id` | Public | — | category detail (admin) |
| `POST /categories` | Admin/Staff | `{ name, slug (regex `^[a-z0-9-]+$`), description?, imageUrl?, parentId?, displayOrder?, isActive? }` | "Thêm danh mục" |
| `PUT /categories/:id` | Admin/Staff | partial | sửa |
| `DELETE /categories/:id` | Admin | — | xoá (chú ý sản phẩm con) |

---

### Module 6 — Materials & Sizes

#### Materials (`/api/materials`)

| Method + Path | Auth | Body/Query | Trigger |
|---|---|---|---|
| `GET /materials` | Public | `?productId&active` | (chưa dùng nhiều) |
| `GET /materials/distinct` | Public | — | filter chất liệu storefront |
| `GET /materials/:id` | Admin/Staff | — | edit |
| `POST /materials` | Admin/Staff | `{ productId, value, label, colorHex?, displayOrder?, isActive? }` | tạo material cho 1 product |
| `PUT /materials/:id` | Admin/Staff | partial | edit |
| `DELETE /materials/:id` | Admin/Staff | — | xoá |

> **Lưu ý:** schema bắt buộc `productId` — material gắn với 1 product cụ thể.

#### Sizes (`/api/sizes`)

| Method + Path | Auth | Body/Query | Trigger |
|---|---|---|---|
| `GET /sizes` | Public | `?productId&active` | filter |
| `GET /sizes/:id` | Admin/Staff | — | edit |
| `POST /sizes` | Admin/Staff | `{ productId, value, unit?, displayOrder?, isActive? }` | thêm size |
| `PUT /sizes/:id` | Admin/Staff | partial | edit |
| `DELETE /sizes/:id` | Admin/Staff | — | xoá |

---

### Module 7 — Cart (`/api/cart`) — TẤT CẢ Customer

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /cart` | Customer | — | sync cart khi login |
| `POST /cart` | Customer | `{ productId, quantity?, variantId? }` | "Add to cart" trên product detail |
| `PUT /cart/:productId` | Customer | `{ quantity }` | đổi số lượng trong cart page |
| `DELETE /cart/:productId` | Customer | — | xoá 1 item |
| `DELETE /cart` | Customer | — | clear cart sau khi đặt hàng |

**Cách tạo cho `POST /cart`:**
1. Tạo POST request `{{BaseURL}}/cart`.
2. Auth → Bearer `{{accessToken}}`.
3. Body → JSON:
   ```json
   { "productId": "{{productId}}", "quantity": 1 }
   ```
4. Send. Kỳ vọng 200 với `data.items: [...]`.

---

### Module 8 — Wishlist (`/api/wishlist`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /wishlist` | Customer | — | wishlist page |
| `POST /wishlist/:productId` | Customer | — | heart icon trên product card |
| `DELETE /wishlist/:productId` | Customer | — | bỏ khỏi wishlist |

---

### Module 9 — Orders (`/api/orders`)

#### 9.1 Customer

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `POST /orders` | Optional (`optionalAuth`) | `{ items: [{productId, quantity, variantId?}], paymentMethod: 'COD'\|'VNPAY'\|'BANK_TRANSFER', recipientName, recipientPhone, shippingProvince, shippingDistrict, shippingWard, shippingAddress, notes?, voucherCode?, shippingFee?, guestEmail? }` | `Checkout.tsx` (cả guest và customer) |
| `GET /orders/me` | Customer | `?page&limit&status` | order history page |
| `GET /orders/me/:id` | Customer | — | order detail |
| `PUT /orders/me/:id/cancel` | Customer | — | "Huỷ đơn" (chỉ status PENDING) |
| `POST /orders/me/:id/return` | Customer | `{ reason, evidence?: string[] }` | "Yêu cầu hoàn trả" |

#### 9.2 Admin

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /orders` | Admin/Staff | `?page&limit&status&search` | `AdminOrders.tsx` |
| `GET /orders/:id` | Admin/Staff | — | order detail admin |
| `PUT /orders/:id/status` | Admin/Staff | `{ status: 'CONFIRMED'\|'PACKAGING'\|'SHIPPING'\|'DELIVERED', note?, trackingNumber? }` | dropdown đổi trạng thái |
| `PUT /orders/:id/cancel` | Admin | — | huỷ đơn (chỉ ADMIN) |

**Cách tạo cho Create Order (Authenticated):**
1. POST `{{BaseURL}}/orders`. Auth: Bearer `{{accessToken}}`.
2. Body JSON:
   ```json
   {
     "items": [{ "productId": "{{productId}}", "quantity": 1 }],
     "paymentMethod": "COD",
     "recipientName": "Long Nguyễn",
     "recipientPhone": "0901234567",
     "shippingProvince": "TP. Hồ Chí Minh",
     "shippingDistrict": "Quận 1",
     "shippingWard": "Phường Bến Nghé",
     "shippingAddress": "123 Đồng Khởi",
     "notes": "Giao giờ hành chính"
   }
   ```
3. Tab Tests:
   ```js
   test("status 201", () => expect(res.status).to.equal(201));
   ```
4. Tab Script → Post Response:
   ```js
   if (res.body.data?.id) bru.setEnvVar("orderId", res.body.data.id);
   ```
5. Send. Kỳ vọng 201, `orderId` được lưu vào env.

**Cách tạo cho Create Order (Guest):** giống trên nhưng Auth = No Auth, body có thêm `"guestEmail": "khach@gmail.com"`.

---

### Module 10 — Payments / VNPay (`/api/payments`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `POST /payments/vnpay/create-url` | Optional | `{ orderId }` | sau khi tạo order với paymentMethod=VNPAY |
| `GET /payments/vnpay/callback` | Public | query từ VNPay (`vnp_ResponseCode`, `vnp_TxnRef`, …) | VNPay IPN gọi tới — bạn ít khi gọi tay |
| `PUT /payments/:orderId/manual` | Admin/Staff | `{ status: 'PAID'\|'FAILED', note? }` | đối soát thủ công |
| `GET /payments/reconcile` | Admin | — | trang đối soát |

**VNPay flow giải thích:**
1. User chọn paymentMethod=VNPAY → frontend gọi `POST /orders` (tạo order PENDING).
2. Frontend gọi `POST /payments/vnpay/create-url` với `orderId` → backend trả URL VNPay sandbox.
3. Frontend redirect `window.location.href = url` → user nhập thẻ test trên VNPay.
4. VNPay redirect lại frontend `/thanh-toan-thanh-cong?vnp_ResponseCode=00&...`.
5. **Đồng thời** VNPay gọi `GET /payments/vnpay/callback` (server-to-server IPN) → backend cập nhật `paymentStatus: PAID`.

---

### Module 11 — Vouchers (`/api/vouchers`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `POST /vouchers/validate` | Optional | `{ code, subtotal }` | nhập mã giảm giá ở Checkout |
| `GET /vouchers` | Admin | `?page&limit` | admin voucher list |
| `GET /vouchers/:id` | Admin | — | edit |
| `POST /vouchers` | Admin | `{ code, type: 'PERCENTAGE'\|'FIXED_AMOUNT'\|'FREE_SHIPPING', value, validFrom (ISO datetime), validTo (ISO datetime), minOrderValue?, maxDiscount?, usageLimit?, usageLimitPerUser?, isActive?, categoryIds?, productIds? }` | "Tạo voucher" |
| `PUT /vouchers/:id` | Admin | partial | edit |
| `DELETE /vouchers/:id` | Admin | — | xoá |

**Cách tạo Validate Voucher:**
- POST `{{BaseURL}}/vouchers/validate`, body `{ "code": "SALE10", "subtotal": 1500000 }`.
- Response 200: `{ data: { discount: 150000, ... } }` hoặc 400 nếu mã sai.

---

### Module 12 — Reviews (`/api/reviews`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /reviews/product/:productId` | Public | `?page&limit&minRating&maxRating` | review section product detail |
| `POST /reviews` | Customer | `{ productId, rating: 1-5, comment?, images? }` | "Viết đánh giá" sau khi mua |
| `PUT /reviews/:id` | Customer | partial | edit review |
| `DELETE /reviews/:id` | Customer | — | xoá review |
| `POST /reviews/:id/report` | Customer | `{ reason, details? }` | "Báo cáo review không phù hợp" |
| `GET /reviews` | Admin/Staff | `?page&limit&status` | admin reviews moderation |
| `PUT /reviews/:id/dismiss-report` | Admin | — | bỏ qua report |

---

### Module 13 — Notifications (`/api/notifications`) — TẤT CẢ Customer

| Method + Path | Auth | Body/Query | Trigger |
|---|---|---|---|
| `GET /notifications` | Customer | `?page&limit&unreadOnly` | bell icon dropdown |
| `PUT /notifications/:id/read` | Customer | — | click 1 noti |
| `PUT /notifications/read-all` | Customer | — | "Đánh dấu tất cả đã đọc" |
| `DELETE /notifications/:id` | Customer | — | xoá noti |

---

### Module 14 — Returns / Refunds (`/api/returns`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `POST /returns/upload-evidence` | Customer | multipart `files[]` (≤5, ảnh hoặc video) | upload bằng chứng trước khi tạo return |
| `GET /returns` | Admin/Staff | `?page&limit&status` | admin returns list |
| `GET /returns/:id` | Admin/Staff | — | return detail |
| `PUT /returns/:id/approve` | Admin/Staff | `{ refundAmount?, note? }` | duyệt |
| `PUT /returns/:id/reject` | Admin/Staff | `{ reason }` | từ chối |
| `POST /returns/:id/refund` | Admin/Staff | `{ refundAmount, method: 'WALLET'\|'BANK_TRANSFER'\|'ORIGINAL_PAYMENT' }` | hoàn tiền |
| `PUT /returns/:id/cancel` | Admin/Staff | — | huỷ return request |

> **Lưu ý:** *Tạo* return request thuộc module Orders: `POST /orders/me/:orderId/return`.

**Flow hoàn trả đầy đủ:**
1. Customer upload ảnh → `POST /returns/upload-evidence` → trả mảng URL Cloudinary.
2. Customer gọi `POST /orders/me/:orderId/return` với mảng URL trong body.
3. Admin/Staff `GET /returns` → click 1 cái → `GET /returns/:id` → quyết định approve hoặc reject.
4. Nếu approve → `POST /returns/:id/refund` để hoàn tiền.

---

### Module 15 — Banners (`/api/banners`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /banners` | Public | — | hero banner trang chủ |
| `GET /banners/all` | Admin | — | admin banners list |
| `POST /banners` | Admin | `{ title, description, imageUrl, link?, startDate, endDate, status }` | "Thêm banner" |
| `PUT /banners/:id` | Admin | partial | edit |
| `DELETE /banners/:id` | Admin | — | xoá |

---

### Module 16 — Blog (`/api/blog`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /blog` | Public | `?page&limit` | trang `/tin-tuc` |
| `GET /blog/slug/:slug` | Public | — | blog post detail |
| `GET /blog/admin` | Admin/Staff | `?page&limit&status` | admin blog list |
| `GET /blog/admin/:id` | Admin/Staff | — | edit form |
| `POST /blog` | Admin/Staff | `{ title, slug, content, excerpt, featuredImage?, status: 'DRAFT'\|'PUBLISHED', author?, tags? }` | "Tạo bài viết" |
| `PUT /blog/:id` | Admin/Staff | partial | edit |
| `DELETE /blog/:id` | Admin | — | xoá |

---

### Module 17 — Suppliers (`/api/suppliers`) — Admin/Staff only

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /suppliers` | Admin/Staff | `?page&limit&search&sort` | admin suppliers list |
| `GET /suppliers/:id` | Admin/Staff | — | edit |
| `POST /suppliers` | Admin/Staff | `{ name, contactPerson, phone, email, address, taxCode?, paymentTerms?, isActive? }` | "Thêm nhà cung cấp" |
| `PUT /suppliers/:id` | Admin/Staff | partial | edit |
| `DELETE /suppliers/:id` | Admin | — | xoá |

---

### Module 18 — Inventory (`/api/inventory`) — Admin/Staff only

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /inventory/stats` | Admin/Staff | — | dashboard tồn kho |
| `GET /inventory` | Admin/Staff | `?page&limit&variantId&status` | tồn kho list |
| `GET /inventory/transactions` | Admin/Staff | `?page&limit&type` | lịch sử nhập/xuất |
| `GET /inventory/low-stock` | Admin/Staff | `?threshold` | cảnh báo sắp hết |
| `POST /inventory` | Admin/Staff | `{ variantId, type: 'IN'\|'OUT'\|'ADJUSTMENT', quantity, reason: 'PURCHASE'\|'RETURN'\|'DAMAGE'\|'RECOUNT', note?, referenceId? }` | điều chỉnh tồn kho thủ công |

---

### Module 19 — GRN — Goods Receipt Notes (`/api/grn`)

| Method + Path | Auth | Body | Trigger |
|---|---|---|---|
| `GET /grn` | Admin/Staff | `?page&limit&status` | admin GRN list |
| `GET /grn/:id` | Admin/Staff | — | GRN detail |
| `POST /grn` | Admin/Staff | `{ supplierId, items: [{productId, variantId?, quantity, costPrice}], notes? }` | tạo phiếu nhập |
| `PUT /grn/:id` | Admin/Staff | partial (chỉ khi DRAFT) | sửa khi chưa duyệt |
| `PUT /grn/:id/confirm` | **Admin** | — | duyệt → cộng tồn kho |
| `PUT /grn/:id/reject` | **Admin** | `{ reason }` | từ chối |
| `POST /grn/bulk-import` | **Admin** | (tuỳ controller — thường multipart CSV) | nhập hàng loạt |
| `DELETE /grn/:id` | **Admin** | — | xoá |

> **Tại sao chỉ ADMIN duyệt GRN?** Vì duyệt = cộng số lượng vào tồn kho — ảnh hưởng trực tiếp tới báo cáo doanh thu/lãi lỗ.

---

### Module 20 — Reports (`/api/reports`) — Admin/Staff only — TẤT CẢ GET

| Method + Path | Query | Trigger |
|---|---|---|
| `GET /reports/dashboard` | — | trang dashboard chính |
| `GET /reports/revenue` | `?startDate&endDate&groupBy=DAY\|MONTH\|YEAR` | chart doanh thu |
| `GET /reports/revenue-comparison` | `?period1Start&period1End&period2Start&period2End` | so sánh kỳ |
| `GET /reports/revenue-by-category` | — | doanh thu theo danh mục |
| `GET /reports/orders-by-status` | — | pie chart trạng thái đơn |
| `GET /reports/products-by-status` | — | thống kê product (lọc `status: { not: 'DELETED' }`) |
| `GET /reports/products-by-category` | — | số sản phẩm theo danh mục |
| `GET /reports/top-selling` | `?limit=10` | bảng top sản phẩm bán chạy |
| `GET /reports/customer-analytics` | — | thống kê khách hàng |
| `GET /reports/export` | `?format=CSV\|EXCEL&type=ORDERS\|PRODUCTS\|REVENUE` | tải file báo cáo |

---

### Module 21 — System Settings (`/api/settings`) — Admin only

| Method + Path | Body | Trigger |
|---|---|---|
| `GET /settings` | — | settings page (lấy tất cả key-value) |
| `GET /settings/:key` | — | 1 setting |
| `PUT /settings/:key` | `{ value: <bất kỳ JSON> }` | save 1 setting |
| `DELETE /settings/:key` | — | xoá |

> **Setting keys phổ biến:** `shippingFee`, `taxRate`, `lowStockThreshold`, `maintenanceMode`, …

---

### Module 22 — Email Templates (`/api/email-templates`) — Admin only

| Method + Path | Body | Trigger |
|---|---|---|
| `GET /email-templates` | — | list tất cả template |
| `GET /email-templates/:slug` | — | xem 1 template (slug như `order-confirmation`, `password-reset`) |
| `PUT /email-templates/:slug` | `{ subject, body (HTML), preheader? }` | edit template |

---

### Module 23 — Audit Logs (`/api/audit-logs`) — Admin/Staff read-only

| Method + Path | Query | Trigger |
|---|---|---|
| `GET /audit-logs` | `?page&limit&action&userId&startDate&endDate` | trang audit log |

---

## Phần 6 — Kỹ thuật nâng cao trong Bruno

### 6.1 Pre-request scripts

Tab **Script → Pre Request** chạy TRƯỚC khi gửi request. Hữu ích cho:
- Tạo timestamp động: `bru.setEnvVar("timestamp", Date.now())`.
- Tạo random data: `bru.setEnvVar("randomEmail", "test_" + Math.random() + "@gmail.com")`.

### 6.2 Post-response scripts (đã dùng trong Auth)

Chạy SAU khi nhận response. Pattern phổ biến:
```js
// Lưu ID từ response vào env để request tiếp dùng
if (res.status === 201 && res.body.data?.id) {
  bru.setEnvVar("productId", res.body.data.id);
}

// Auto-clear khi logout
if (res.status === 200 && req.url.includes("logout")) {
  bru.setEnvVar("accessToken", "");
}
```

### 6.3 Tests — kiểm tra chất lượng response

```js
// Status code
test("returns 200", () => expect(res.status).to.equal(200));

// Shape validation
test("data is array", () => expect(res.body.data).to.be.an("array"));

// Field presence
test("has accessToken", () => expect(res.body.data.accessToken).to.be.a("string"));

// Value match
test("orderStatus is PENDING", () => expect(res.body.data.orderStatus).to.equal("PENDING"));

// Array length
test("returns at least 1 product", () => expect(res.body.data.length).to.be.at.least(1));

// Header check
test("Content-Type is JSON", () => expect(res.headers["content-type"]).to.include("application/json"));
```

### 6.4 Chain request — mô phỏng full flow

Mở folder `01-Auth/`, click chuột phải → **Run** (chạy lần lượt 9 file). Mỗi file dùng env var mà file trước đã set.

Tự tạo chain riêng: vd "tạo product → list variants → add to cart → create order":
1. Folder mới `Workflows/Buy-Flow/`.
2. `01-SignIn.bru` (script lưu accessToken).
3. `02-Get Product.bru` (script lưu productId).
4. `03-Add to Cart.bru` (dùng productId).
5. `04-Create Order.bru` (script lưu orderId).
6. Run folder → Bruno chạy tuần tự.

### 6.5 Multipart/form-data

Khi cần upload file:
- Tab Body → **Multipart Form**.
- Thêm key, value, type:
  - `file` → giá trị: click icon đính kèm → chọn file.
  - text fields → gõ trực tiếp.
- KHÔNG set `Content-Type` thủ công — Bruno tự gắn boundary.

### 6.6 Export collection sang OpenAPI

Bruno → menu **Collection** → **Export** → **OpenAPI 3.0**.
- Sinh file `openapi.json` chứa toàn bộ endpoints + body shape + response shape.
- Dùng cho:
  - Đính kèm báo cáo DACN.
  - Import vào Swagger UI để có doc đẹp.
  - Sinh client TypeScript SDK tự động.

### 6.7 Chạy collection bằng CLI (nâng cao, optional)

```bash
npm install -g @usebruno/cli
bru run /Users/mista/src/linea-accessorize-jewelry/bruno --env Local
```
Chạy toàn bộ test, in ra terminal PASS/FAIL. Dùng cho CI/CD sau này.

---

## Phần 7 — 10 bài tập thực hành

### Bài 1 — Health check (10 phút)
**Mục tiêu:** làm quen Bruno UI.
**Việc:** Mở `00-Health/Health Check.bru`, Send. Đổi URL thành sai (vd `health2`), Send lại, quan sát 404. Đổi lại đúng, Send → 200. Đọc tab Response, Headers, Cookies.

### Bài 2 — Đăng ký → xác minh → đăng nhập (30 phút)
Chạy chuỗi `01-Auth/01 → 02 → 04 → 05 → 07` với một email mới. Mỗi bước, đọc tab Docs trong file `.bru`. Khi hoàn thành, mở DB (Prisma Studio: `cd backend && npx prisma studio`) xem bản ghi `User` mới + `RefreshToken` mới.

### Bài 3 — List products có filter (20 phút)
**Tạo mới** request `03-Products/Public/01-List Products.bru`:
- GET `{{BaseURL}}/products`.
- Thêm query: `page=1`, `limit=12`, `categoryId=<lấy từ /categories>`.
- Send.
- Test: response phải có `data` là array, `total` là number.

### Bài 4 — Chain: get product → reviews → related (30 phút)
1. Tạo `Get Product by Slug` (GET `{{BaseURL}}/products/slug/{{productSlug}}`). Script post: lưu `productId`.
2. Tạo `Get Product Reviews` (GET `{{BaseURL}}/reviews/product/{{productId}}`).
3. Tạo `Get Related` (GET `{{BaseURL}}/products/related/{{productSlug}}`).
4. Run folder để gọi tuần tự.

### Bài 5 — Cart CRUD (30 phút)
Đăng nhập trước. Tạo 5 request: Get Cart, Add (`POST /cart` body `{productId, quantity:1}`), Update (`PUT /cart/:productId` body `{quantity:3}`), Remove, Clear. Mỗi bước Send và đối chiếu với `GET /cart`.

### Bài 6 — Tạo order COD (45 phút)
Tham khảo phần 5 module 9, tạo `POST /orders` đầy đủ. Quan sát:
- Response có `orderNumber` (format `ORD-2026-0001`).
- DB: `Order` được tạo `status: PENDING_CONFIRMATION`, `paymentMethod: COD`.
- Tồn kho: `stockQuantity` của product giảm theo quantity đặt.

### Bài 7 — Admin login → list orders → update status (30 phút)
1. Đăng nhập tài khoản ADMIN (tạo qua `02-Users-Profile/Admin/04-Create User.bru` hoặc seed sẵn trong DB).
2. Tạo `GET /orders` admin.
3. Tạo `PUT /orders/:id/status` body `{ "status": "CONFIRMED", "note": "Đã liên hệ khách" }`.
4. Send → response có order mới với status mới.

### Bài 8 — Tạo product với upload ảnh (45 phút)
- Đăng nhập ADMIN.
- POST `/products` multipart với 2-3 ảnh từ máy.
- Body: `name`, `slug` (regex `^[a-z0-9-]+$`), `categoryId`, `price`, `status=ACTIVE`, `materials=[...]`, `sizes=[...]`.
- Send → 201 với `data.id`. Mở storefront ở `localhost:8080/product/<slug>` xem có hiển thị không.

### Bài 9 — Validate voucher 2 trường hợp (20 phút)
1. Tạo voucher hợp lệ qua admin (`POST /vouchers` với `validFrom` ngày hôm nay, `validTo` 30 ngày sau).
2. `POST /vouchers/validate` với `code` đúng + subtotal đủ → 200, có discount.
3. Lặp lại với code không tồn tại → 400.
4. Lặp lại với subtotal nhỏ hơn `minOrderValue` → 400 với message rõ ràng.

### Bài 10 — Full happy path (60 phút)
1. Signup user mới.
2. Verify email.
3. Signin.
4. Browse products, get product detail.
5. Add to cart (2 sản phẩm, mỗi sản phẩm 1 cái).
6. Create order với COD.
7. Login admin, list orders, find order vừa tạo, update status DELIVERED.
8. Login lại customer.
9. Create review cho 1 sản phẩm trong order.
10. Request return cho 1 sản phẩm khác.

Sau bài này, bạn đã đi qua >50% endpoint của hệ thống.

---

## Phần 8 — Cheatsheet: khi instructor hỏi

### "Demo cho tôi user signup"
1. Mở Bruno → `01-Auth/01-SignUp.bru` → tab Docs (đọc thầm phần "Flow phía backend").
2. Đổi email/username thành mới → Send → 201.
3. Giải thích:
   - "Email này phải verify trước khi dùng được."
   - "Backend hash password bằng bcrypt, không lưu plaintext (dòng 64 `authController.ts`)."
   - "Backend tự động claim guest orders cùng email vào tài khoản mới (dòng 70-74)."

### "Endpoint này có cần đăng nhập không?"
Mở file `.bru` → tab **Auth**:
- `No Auth` → public.
- `Bearer Token` → cần token. Vào source code `backend/src/routes/<module>Route.ts` xem dòng có `verifyToken` không.

### "Nếu access token hết hạn thì sao?"
- `apiClient.ts:58-122` interceptor: bắt 401 → gọi `/auth/refresh-token` → cookie tự gửi → backend rotate token → retry request gốc.
- Trong Bruno phải copy cookie thủ công (xem 4.3) vì Bruno không phải browser.

### "Vì sao lưu access token ở localStorage còn refresh ở cookie?"
- Access ngắn (15m), nếu bị XSS lấy được cũng giới hạn thiệt hại.
- Refresh dài (7d), HTTP-only cookie → JS không đọc được, an toàn hơn.
- Đây là pattern khuyến nghị bởi OWASP cho SPA.

### "Soft delete vs hard delete khác nhau gì?"
- **Hard delete**: DELETE row khỏi DB. Tham chiếu từ bảng khác (đơn hàng cũ) bị break.
- **Soft delete**: chỉ set field `status: 'DELETED'` hoặc `isActive: false`. Dữ liệu còn nguyên, tham chiếu vẫn dùng được.
- Dự án chọn soft delete cho User, Product → giữ tính toàn vẹn báo cáo doanh thu (`CLAUDE.md` quy tắc data-consistency).

### "Vì sao GRN có status DRAFT, và sau khi confirm mới cộng tồn kho?"
- DRAFT cho phép Staff tạo phiếu nhập trước, để ADMIN soi lại trước khi cộng vào tồn kho.
- Nếu staff tạo nhầm, ADMIN reject → không phá vỡ tồn kho.
- Bulk-import bypass DRAFT vì admin đã upload file → chỉ ADMIN làm được (bảo vệ).

### "Vì sao `/products` filter `status: ACTIVE` mà `/products/admin` filter `status: { not: DELETED }`?"
- Storefront chỉ show sản phẩm ACTIVE để khách không thấy hàng pending.
- Admin cần thấy DRAFT/PENDING/INACTIVE để quản lý nhưng không thấy DELETED (đã ẩn). Quy tắc trong `CLAUDE.md` mục Data Consistency Rules.

### "Vì sao optionalAuth trên POST /orders?"
- Cùng endpoint phục vụ cả khách (`guestEmail`) và customer (`userId` từ token).
- Nếu có token hợp lệ → gắn `req.user`, lưu order với `userId`.
- Nếu không token → vẫn cho qua, đòi `guestEmail` trong body.
- Đỡ phải duy trì 2 endpoint riêng cho guest/customer.

---

## Phần 9 — FAQ và troubleshooting

### Q1: Backend không chạy / sai port?
- Check terminal: log `Server running on port 3001`?
- Check `backend/.env`: `PORT=3001`.
- Curl tay: `curl http://localhost:3001/api/health` → phải trả `{"status":"ok"}`.

### Q2: Vừa login mà các request khác vẫn 401?
- Mở Bruno tab **Environment** → biến `accessToken` đã có giá trị JWT chưa? Nếu rỗng:
  - Bạn quên chọn env Local (góc phải).
  - Script post-response của file SignIn lỗi → mở Console (View → Toggle DevTools) xem log.
- Token có thể đã expire (15 phút). Chạy lại SignIn.

### Q3: CORS error khi gọi từ Bruno?
- Bruno bypass CORS (vì là native app, không phải browser). Nếu vẫn thấy CORS error là do code backend lỗi, không phải Bruno.
- Kiểm tra `backend/.env`: `CORS_ORIGIN=http://localhost:8080` (cho frontend).

### Q4: Multipart form gửi không thấy data backend nhận được?
- KHÔNG được set header `Content-Type: multipart/form-data` thủ công — bỏ ra. Bruno tự gắn boundary chuẩn.
- Tên field phải khớp tên multer xử lý. Vd: backend dùng `upload.single('file')` thì key trong Bruno phải là `file`, không phải `image` hay `attachment`.

### Q5: Refresh token endpoint trả 401?
- Bruno không tự lưu cookie từ response trước. Phải copy thủ công (xem 4.3).
- Hoặc test bằng frontend thật.

### Q6: Bị rate limit (429)?
- Endpoint `signin` (5 lần/15p) và email-related (`forgot-password`, `resend-verification`) có rate limit.
- Đợi 15 phút.
- Hoặc restart backend (clear in-memory rate limiter).

### Q7: Body JSON Bruno parse lỗi?
- JSON yêu cầu dùng dấu `"` (kép), không phải `'` (đơn).
- Field name phải có `"`: `"email": "..."`, không phải `email: "..."`.
- Không dùng comma cuối object (trailing comma).

### Q8: Xuất OpenAPI nhưng thiếu mô tả endpoint?
- Bruno xuất phần nội dung tab **Docs** thành description. Bạn phải viết Docs cho từng request — copy mẫu từ `01-Auth/04-SignIn.bru`.

### Q9: Làm sao biết user mình tạo có role gì?
- Sau khi `04-SignIn.bru`, response body có `data.user.role`. Mặc định signup = `CUSTOMER`.
- Để có ADMIN: chạy seed script (nếu có) hoặc dùng `02-Users-Profile/Admin/04-Create User.bru` với role `ADMIN`. Bạn cần đã có 1 ADMIN sẵn để gọi endpoint này — chicken-and-egg.
- Cách bypass nhanh: vào DB chạy `UPDATE "User" SET role='ADMIN' WHERE username='long1';` rồi signin lại.

### Q10: Bruno crash hoặc không lưu file?
- Bruno còn beta, đôi khi unstable. `Cmd + S` thường xuyên. Đóng-mở app nếu treo.
- File `.bru` có thể commit Git → mất app vẫn còn data.

---

## Phụ lục — Bảng tham chiếu nhanh

### Toàn bộ env vars trong `Local.bru`
| Tên | Mặc định | Set khi nào |
|---|---|---|
| `BaseURL` | `http://localhost:3001/api` | cố định |
| `testUsername` | `long1` | cố định (đổi nếu cần) |
| `testPassword` | `long123` | cố định |
| `testEmail` | `long1@gmail.com` | cố định |
| `accessToken` | (rỗng) | tự lưu sau SignIn |
| `productId` | (rỗng) | tự lưu sau Get Product / Create Product |
| `productSlug` | (rỗng) | tự lưu sau Get Product |
| `variantId` | (rỗng) | tự lưu sau List Variants |
| `categoryId` | (rỗng) | điền tay từ List Categories |
| `orderId` | (rỗng) | tự lưu sau Create Order |
| `reviewId` | (rỗng) | tự lưu sau Create Review |
| `voucherCode` | (rỗng) | điền tay từ List Vouchers |
| `addressId` | (rỗng) | tự lưu sau Create Address |
| `notificationId` | (rỗng) | điền tay |
| `bannerId` | (rỗng) | tự lưu sau Create Banner |
| `blogPostId` / `blogSlug` | (rỗng) | tự lưu sau Create / Get Blog |
| `supplierId` | (rỗng) | tự lưu sau Create Supplier |
| `grnId` | (rỗng) | tự lưu sau Create GRN |
| `materialId` / `sizeId` | (rỗng) | tự lưu sau Create |
| `inventoryTransactionId` | (rỗng) | tự lưu sau Create Transaction |
| `emailTemplateSlug` | `order-confirmation` | cố định |
| `settingKey` | `shippingFee` | cố định |
| `resetToken` / `verifyToken` | (rỗng) | điền tay từ DB hoặc email |

### Tổng số endpoint (sau khi bạn tạo đủ)
- 10 Auth ✓
- 14 Users/Profile ✓
- 13 Products + 5 Variants
- 6 Categories
- 11 Materials + Sizes
- 5 Cart
- 3 Wishlist
- 9 Orders
- 4 Payments
- 6 Vouchers
- 7 Reviews
- 4 Notifications
- 8 Returns
- 5 Banners
- 7 Blog
- 5 Suppliers
- 5 Inventory
- 8 GRN
- 10 Reports
- 4 Settings
- 3 Email Templates
- 1 Audit Logs

**Tổng cộng ~150 request** trải đều 23 module.

---

**Chúc bạn học vui và demo tự tin!** Nếu phát hiện endpoint nào trong code khác với tài liệu này (vì backend update sau khi mình viết), hãy ưu tiên đọc file `backend/src/routes/<module>Route.ts` — đó là nguồn sự thật cuối cùng.
