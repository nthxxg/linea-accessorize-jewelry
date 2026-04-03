# HƯỚNG DẪN THỰC HIỆN ĐỒ ÁN
# A08 — XÂY DỰNG WEBSITE BÁN PHỤ KIỆN ONLINE

> **Sinh viên:** Nguyễn Đạt Thống — MSSV: 2001190273 — Lớp: 10DHTH8_LV
> **GVHD:** Vũ Văn Vinh
> **Thời gian:** 02/02/2026 – 10/05/2026 (10 tuần)

---

## MỤC LỤC

1. [Tổng quan tình trạng hiện tại](#1-tổng-quan-tình-trạng-hiện-tại)
2. [Danh sách công việc theo thứ tự ưu tiên](#2-danh-sách-công-việc-theo-thứ-tự-ưu-tiên)
3. [BƯỚC 1: Vẽ biểu đồ UML trong draw.io](#3-bước-1-vẽ-biểu-đồ-uml-trong-drawio)
4. [BƯỚC 2: Viết báo cáo Word](#4-bước-2-viết-báo-cáo-word)
5. [BƯỚC 3: Sửa tính năng còn thiếu](#5-bước-3-sửa-tính-năng-còn-thiếu)
6. [BƯỚC 4: Slide PowerPoint](#6-bước-4-slide-powerpoint)
7. [Checklist kiểm tra cuối cùng](#7-checklist-kiểm-tra-cuối-cùng)

---

## 1. TỔNG QUAN TÌNH TRẠNG HIỆN TẠI

### Phản hồi giảng viên
> "Đồ án thiếu quá nhiều yêu cầu và chứa lỗi; không đúng cấu trúc."

### Vấn đề chính: THIẾU TÀI LIỆU & BIỂU ĐỒ (~3.0/10.0 điểm bị ảnh hưởng)

| # | Yêu cầu | Trạng thái | Điểm |
|---|---------|-----------|------|
| 1 | Khảo sát nghiệp vụ (mục tiêu, cơ cấu tổ chức, quy trình, biểu mẫu) | ❌ Thiếu | 0.75 |
| 2 | Lập kế hoạch & phân công (Gantt chart) | ❌ Thiếu | 0.25 |
| 3 | Sơ đồ Use-Case nghiệp vụ | ❌ Thiếu | 0.25 |
| 4 | Sơ đồ Use-Case hệ thống | ❌ Thiếu | 0.25 |
| 5 | Sơ đồ lớp (Class Diagram) | ❌ Thiếu | 0.25 |
| 6 | Đặc tả Use-Case hệ thống | ❌ Thiếu | 0.25 |
| 7 | Sơ đồ lớp thiết kế + Mô hình dữ liệu (ER) | ❌ Thiếu | 0.25 |
| 8 | Sơ đồ tuần tự (Sequence Diagram) | ❌ Thiếu | 0.25 |
| 9 | Thiết kế giao diện | ❌ Thiếu | 0.50 |

### Tính năng đã hoàn thành (4.25/4.75 điểm)

| # | Tính năng | Trạng thái | Điểm |
|---|----------|-----------|------|
| 1 | Quản lý tài khoản: Nhân viên/Admin | ✅ Hoàn thành | 0.5 |
| 2 | Quản lý tài khoản: Khách hàng | ✅ Hoàn thành | 0.5 |
| 3 | Quản lý danh mục & sản phẩm, tìm kiếm | ✅ Hoàn thành | 0.5 |
| 4 | Mua bán: giỏ hàng, hóa đơn, địa chỉ, thanh toán | ✅ Hoàn thành | 0.5 |
| 5 | Quản lý giao hàng | ⚠️ Chưa đầy đủ | 0.5 |
| 6 | Trạng thái đơn hàng, lịch sử mua hàng | ✅ Hoàn thành | 0.5 |
| 7 | Quản lý kho, nhập xuất kho | ✅ Hoàn thành | 0.5 |
| 8 | Quản lý nhà cung cấp, nhập hàng | ✅ Hoàn thành | 0.25 |
| 9 | Quản lý khuyến mãi | ✅ Hoàn thành | 0.25 |
| 10 | Thống kê doanh thu | ✅ Hoàn thành | 0.25 |
| 11 | Thống kê tồn kho | ✅ Hoàn thành | 0.25 |
| 12 | Biểu mẫu cần thiết | ⚠️ Chưa đầy đủ | 0.25 |

---

## 2. DANH SÁCH CÔNG VIỆC THEO THỨ TỰ ƯU TIÊN

| Ưu tiên | Công việc | Điểm ảnh hưởng | Công cụ |
|---------|----------|----------------|---------|
| 🔴 1 | Vẽ tất cả biểu đồ UML | ~2.0 | draw.io |
| 🔴 2 | Viết báo cáo Word (nhúng biểu đồ) | ~1.75 | Word |
| 🟡 3 | Hoàn thiện quản lý giao hàng | 0.5 | Code |
| 🟡 4 | Hoàn thiện biểu mẫu in ấn | 0.25 | Code |
| 🟢 5 | Tạo slide PowerPoint | 0.5 | PowerPoint |

---

## 3. BƯỚC 1: VẼ BIỂU ĐỒ UML TRONG DRAW.IO

> **Tổng cộng: ~20+ biểu đồ cần vẽ**
> **Ngôn ngữ: Tiếng Việt**

### 3.1. Sơ đồ tổ chức (Organization Chart)
**Thuộc chương:** 2 — Khảo sát nghiệp vụ
**Loại draw.io:** Flowchart hoặc Tree

```
┌─────────────────────────────┐
│   CỬA HÀNG PHỤ KIỆN ONLINE │
│      (Giám đốc / Quản lý)  │
└──────────┬──────────────────┘
           │
    ┌──────┼──────────┬──────────────┐
    │      │          │              │
┌───▼──┐ ┌▼────┐ ┌───▼────┐ ┌──────▼─────┐
│Bộ phận│ │Bộ  │ │Bộ phận │ │Bộ phận     │
│Bán   │ │phận│ │Kế toán │ │Công nghệ   │
│hàng  │ │Kho │ │        │ │thông tin   │
└───┬──┘ └┬───┘ └────────┘ └────────────┘
    │      │
┌───▼────┐┌▼────────┐
│NV bán  ││NV kho   │
│hàng    ││         │
│online  ││NV giao  │
│        ││hàng     │
│NV CSKH ││         │
└────────┘└─────────┘
```

### 3.2. Flowchart quy trình nghiệp vụ (3-4 biểu đồ)
**Thuộc chương:** 2 — Khảo sát nghiệp vụ

#### Flowchart 1: Quy trình đặt hàng online
```
[Bắt đầu]
    ↓
[Khách hàng truy cập website]
    ↓
[Tìm kiếm / Duyệt sản phẩm]
    ↓
[Chọn sản phẩm + biến thể (size, màu)]
    ↓
[Thêm vào giỏ hàng]
    ↓
<Tiếp tục mua?> ── Có → [Quay lại duyệt sản phẩm]
    │ Không
    ↓
[Xem giỏ hàng]
    ↓
<Có mã khuyến mãi?> ── Có → [Áp dụng mã voucher]
    │ Không              ↓
    ↓                [Kiểm tra hợp lệ]
[Nhập địa chỉ giao hàng]
    ↓
[Chọn phương thức vận chuyển]
    ↓
[Chọn phương thức thanh toán]
    ↓
<COD / VNPay / Chuyển khoản?>
    │
    ├── COD → [Xác nhận đơn hàng] → [Trừ tồn kho]
    ├── VNPay → [Chuyển hướng VNPay] → [Thanh toán] → [Callback IPN]
    └── Chuyển khoản → [Hiển thị thông tin CK]
    ↓
[Tạo đơn hàng - trạng thái PENDING]
    ↓
[Gửi email xác nhận]
    ↓
[Kết thúc]
```

#### Flowchart 2: Quy trình nhập hàng từ nhà cung cấp
```
[Bắt đầu]
    ↓
[Nhân viên kho kiểm tra tồn kho]
    ↓
<Cần nhập thêm hàng?> ── Không → [Kết thúc]
    │ Có
    ↓
[Chọn nhà cung cấp]
    ↓
[Tạo phiếu nhập kho (GRN) - trạng thái DRAFT]
    ↓
[Thêm sản phẩm, số lượng, đơn giá]
    ↓
[Kiểm tra hàng thực tế khi nhận]
    ↓
<Hàng đúng số lượng & chất lượng?>
    │
    ├── Không → [Ghi chú sai lệch] → [Liên hệ NCC]
    │
    └── Có → [Xác nhận phiếu nhập (CONFIRMED)]
              ↓
         [Tạo InventoryTransaction cho từng item]
              ↓
         [Cập nhật stockQuantity]
              ↓
         [Kết thúc]
```

#### Flowchart 3: Quy trình xử lý đơn hàng & giao hàng
```
[Đơn hàng mới - PENDING]
    ↓
[Nhân viên xem đơn hàng]
    ↓
<Thanh toán hợp lệ?> ── Không → [Hủy đơn - CANCELLED]
    │ Có
    ↓
[Xác nhận đơn - CONFIRMED]
    ↓
[Đóng gói sản phẩm - PACKAGING]
    ↓
[Giao cho đơn vị vận chuyển - SHIPPING]
    ↓
[Theo dõi vận chuyển]
    ↓
<Giao thành công?> ── Không → [Giao lại / Liên hệ KH]
    │ Có
    ↓
[Hoàn thành - DELIVERED]
    ↓
[Kết thúc]
```

#### Flowchart 4: Quy trình đổi trả & hoàn tiền
```
[Bắt đầu]
    ↓
[Khách hàng yêu cầu đổi trả]
    ↓
[Tạo yêu cầu trả hàng - PENDING]
    ↓
[Nhân viên xem xét yêu cầu]
    ↓
<Hợp lệ (trong thời hạn, đúng điều kiện)?>
    │
    ├── Không → [Từ chối - REJECTED] → [Thông báo KH] → [Kết thúc]
    │
    └── Có → [Phê duyệt - APPROVED]
              ↓
         [Khách hàng gửi trả hàng]
              ↓
         [Nhận & kiểm tra hàng trả]
              ↓
         [Xử lý hoàn tiền - REFUND_PROCESSING]
              ↓
         <Phương thức hoàn tiền?>
              │
              ├── Hoàn tiền gốc → [Hoàn qua kênh thanh toán ban đầu]
              └── Tín dụng cửa hàng → [Cộng vào tài khoản KH]
              ↓
         [Cập nhật tồn kho (nếu hàng còn tốt)]
              ↓
         [Hoàn thành - COMPLETED]
              ↓
         [Kết thúc]
```

### 3.3. Sơ đồ Use-Case nghiệp vụ (Business Use-Case Diagram)
**Thuộc chương:** 3 — Phân tích hệ thống

**Hướng dẫn vẽ trong draw.io:**
- Dùng shape "UML Use Case" (có sẵn trong draw.io → UML)
- Vẽ system boundary (hình chữ nhật lớn) với tiêu đề "Hệ thống bán phụ kiện online"
- 3 Actors (hình người que): Khách hàng, Nhân viên, Quản lý

**Các Use Case nghiệp vụ:**

| Actor | Use Case nghiệp vụ |
|-------|-------------------|
| Khách hàng | Mua phụ kiện online |
| Khách hàng | Đổi trả hàng |
| Khách hàng | Đánh giá sản phẩm |
| Nhân viên | Xử lý đơn hàng |
| Nhân viên | Quản lý kho hàng |
| Nhân viên | Nhập hàng từ NCC |
| Quản lý | Quản lý nhân sự |
| Quản lý | Xem báo cáo thống kê |
| Quản lý | Quản lý khuyến mãi |

### 3.4. Sơ đồ Use-Case hệ thống (System Use-Case Diagram)
**Thuộc chương:** 3 & 4 — Phân tích & Thiết kế hệ thống

**Chi tiết Use Cases theo từng Actor:**

#### Actor: Khách hàng
| # | Use Case | Mô tả ngắn |
|---|---------|------------|
| UC01 | Đăng ký tài khoản | Tạo tài khoản mới với email, mật khẩu |
| UC02 | Đăng nhập | Xác thực bằng email + mật khẩu, nhận JWT |
| UC03 | Xem sản phẩm | Duyệt theo danh mục, xem chi tiết sản phẩm |
| UC04 | Tìm kiếm sản phẩm | Tìm kiếm theo tên, lọc theo giá/chất liệu/màu |
| UC05 | Thêm vào giỏ hàng | Chọn biến thể (size, màu), thêm vào giỏ |
| UC06 | Đặt hàng | Tạo đơn hàng từ giỏ hàng |
| UC07 | Thanh toán | Chọn phương thức: COD, VNPay, chuyển khoản |
| UC08 | Xem lịch sử đơn hàng | Xem danh sách & chi tiết đơn đã đặt |
| UC09 | Đánh giá sản phẩm | Viết đánh giá, cho điểm sao |
| UC10 | Sử dụng mã khuyến mãi | Áp dụng voucher khi đặt hàng |
| UC11 | Quản lý địa chỉ | Thêm/sửa/xóa địa chỉ giao hàng |
| UC12 | Yêu cầu đổi trả | Gửi yêu cầu trả hàng/hoàn tiền |

#### Actor: Nhân viên (Staff)
| # | Use Case | Mô tả ngắn |
|---|---------|------------|
| UC13 | Quản lý sản phẩm | CRUD sản phẩm, biến thể, hình ảnh |
| UC14 | Quản lý đơn hàng | Xem, cập nhật trạng thái đơn hàng |
| UC15 | Quản lý kho | Xem tồn kho, điều chỉnh, cảnh báo hết hàng |
| UC16 | Tạo phiếu nhập kho (GRN) | Nhập hàng từ NCC, xác nhận phiếu |
| UC17 | Quản lý giao hàng | Theo dõi giao hàng, cập nhật trạng thái |
| UC18 | Xem báo cáo | Xem dashboard, doanh thu, thống kê |

#### Actor: Quản lý (Admin)
| # | Use Case | Mô tả ngắn |
|---|---------|------------|
| UC19 | Quản lý tài khoản | CRUD nhân viên, khóa/mở khóa khách hàng |
| UC20 | Quản lý khuyến mãi | CRUD voucher (%, cố định, miễn phí ship) |
| UC21 | Quản lý nhà cung cấp | CRUD nhà cung cấp |
| UC22 | Thống kê báo cáo | Doanh thu, top sản phẩm, phân tích KH |
| UC23 | Cấu hình hệ thống | Cài đặt cửa hàng, thanh toán, email template |

**Quan hệ đặc biệt:**
- UC06 `<<include>>` UC05 (Đặt hàng bao gồm Thêm vào giỏ hàng)
- UC06 `<<include>>` UC07 (Đặt hàng bao gồm Thanh toán)
- UC06 `<<extend>>` UC10 (Đặt hàng có thể mở rộng Sử dụng voucher)
- UC14 `<<extend>>` UC17 (Quản lý đơn hàng có thể mở rộng Quản lý giao hàng)
- Quản lý kế thừa (generalization) từ Nhân viên → có tất cả quyền của Nhân viên

### 3.5. Đặc tả Use-Case (Viết trong Word)
**Thuộc chương:** 3 & 4

**Mẫu đặc tả cho mỗi Use Case:**

---

> **UC01: Đăng ký tài khoản**
>
> | Mục | Nội dung |
> |-----|---------|
> | **Tên Use Case** | Đăng ký tài khoản |
> | **Mã** | UC01 |
> | **Tác nhân** | Khách hàng |
> | **Mô tả** | Khách hàng tạo tài khoản mới trên hệ thống |
> | **Điều kiện trước** | Khách hàng chưa có tài khoản, truy cập trang đăng ký |
> | **Luồng sự kiện chính** | 1. Khách hàng chọn "Đăng ký" |
> | | 2. Hệ thống hiển thị form đăng ký |
> | | 3. Khách hàng nhập: Họ tên, Email, Số điện thoại, Mật khẩu |
> | | 4. Hệ thống kiểm tra email chưa tồn tại |
> | | 5. Hệ thống tạo tài khoản, gửi email xác thực |
> | | 6. Khách hàng nhận email, nhấn link xác thực |
> | | 7. Hệ thống kích hoạt tài khoản |
> | **Luồng thay thế** | 4a. Email đã tồn tại → Thông báo lỗi |
> | | 3a. Mật khẩu không đủ mạnh → Thông báo yêu cầu |
> | **Điều kiện sau** | Tài khoản được tạo và xác thực thành công |

---

> **UC06: Đặt hàng**
>
> | Mục | Nội dung |
> |-----|---------|
> | **Tên Use Case** | Đặt hàng |
> | **Mã** | UC06 |
> | **Tác nhân** | Khách hàng |
> | **Mô tả** | Khách hàng tạo đơn hàng từ giỏ hàng |
> | **Điều kiện trước** | Khách hàng đã đăng nhập, giỏ hàng có sản phẩm |
> | **Luồng sự kiện chính** | 1. Khách hàng chọn "Thanh toán" từ giỏ hàng |
> | | 2. Hệ thống hiển thị trang checkout |
> | | 3. Khách hàng chọn/nhập địa chỉ giao hàng |
> | | 4. Khách hàng chọn phương thức vận chuyển |
> | | 5. Khách hàng chọn phương thức thanh toán |
> | | 6. (Tùy chọn) Khách hàng nhập mã khuyến mãi |
> | | 7. Hệ thống tính tổng tiền (sản phẩm + ship - giảm giá) |
> | | 8. Khách hàng xác nhận đặt hàng |
> | | 9. Hệ thống tạo đơn hàng, trừ tồn kho |
> | | 10. Hệ thống gửi email xác nhận |
> | **Luồng thay thế** | 9a. Sản phẩm hết hàng → Thông báo, không cho đặt |
> | | 6a. Mã khuyến mãi không hợp lệ → Thông báo lỗi |
> | **Điều kiện sau** | Đơn hàng được tạo, trạng thái PENDING |

*Lặp lại mẫu này cho tất cả 23 Use Cases (UC01 - UC23)*

### 3.6. Biểu đồ hoạt động (Activity Diagram) — Tối thiểu 5-7 biểu đồ
**Thuộc chương:** 3 — Phân tích hệ thống

**Cần vẽ Activity Diagram cho các Use Case chính:**

1. **UC01 - Đăng ký tài khoản:** Start → Nhập thông tin → [Hợp lệ?] → Tạo tài khoản → Gửi email → Xác thực → End
2. **UC06 - Đặt hàng:** Start → Xem giỏ hàng → Nhập địa chỉ → Chọn vận chuyển → Chọn thanh toán → [Voucher?] → Xác nhận → Tạo đơn → End
3. **UC07 - Thanh toán VNPay:** Start → Chọn VNPay → Redirect → Nhập thông tin thẻ → [Thành công?] → Callback → Cập nhật → End
4. **UC14 - Quản lý đơn hàng:** Start → Xem danh sách → Chọn đơn → [Hành động?] → Cập nhật trạng thái → Thông báo KH → End
5. **UC16 - Tạo phiếu nhập kho:** Start → Chọn NCC → Tạo GRN → Thêm sản phẩm → [Xác nhận?] → Cập nhật kho → End
6. **UC12 - Yêu cầu đổi trả:** Start → Chọn đơn hàng → Chọn sản phẩm trả → Nhập lý do → Gửi yêu cầu → [Admin phê duyệt?] → Hoàn tiền → End
7. **UC22 - Thống kê báo cáo:** Start → Chọn loại báo cáo → Chọn thời gian → Xem kết quả → [Xuất?] → Export CSV → End

### 3.7. Sơ đồ lớp (Class Diagram)
**Thuộc chương:** 3 — Phân tích hệ thống
**File tham chiếu:** `backend/prisma/schema.prisma`

**Hướng dẫn vẽ trong draw.io:**
- Dùng shape "UML Class" (hình chữ nhật 3 ngăn: Tên lớp | Thuộc tính | Phương thức)
- Vẽ quan hệ bằng mũi tên: Association, Composition, Aggregation

**Danh sách các lớp chính và thuộc tính:**

#### Lớp User (Người dùng)
```
┌──────────────────────┐
│       User           │
├──────────────────────┤
│ - id: String (PK)    │
│ - email: String      │
│ - password: String   │
│ - firstName: String  │
│ - lastName: String   │
│ - phone: String      │
│ - avatar: String     │
│ - role: Role         │
│ - isActive: Boolean  │
│ - emailVerified: Bool│
│ - createdAt: DateTime│
├──────────────────────┤
│ + đăngKý()           │
│ + đăngNhập()         │
│ + cậpNhậtHồSơ()      │
│ + đổiMậtKhẩu()       │
└──────────────────────┘
```

#### Lớp Product (Sản phẩm)
```
┌──────────────────────────┐
│       Product            │
├──────────────────────────┤
│ - id: String (PK)        │
│ - name: String           │
│ - slug: String           │
│ - description: String    │
│ - price: Decimal         │
│ - compareAtPrice: Decimal│
│ - costPrice: Decimal     │
│ - stockQuantity: Int     │
│ - sku: String            │
│ - material: String       │
│ - color: String          │
│ - weight: Decimal        │
│ - status: ProductStatus  │
│ - isFeatured: Boolean    │
│ - categoryId: String (FK)│
├──────────────────────────┤
│ + tạoSảnPhẩm()           │
│ + cậpNhậtSảnPhẩm()       │
│ + xóaSảnPhẩm()           │
│ + tìmKiếm()              │
└──────────────────────────┘
```

#### Lớp Order (Đơn hàng)
```
┌──────────────────────────┐
│       Order              │
├──────────────────────────┤
│ - id: String (PK)        │
│ - orderCode: String      │
│ - userId: String (FK)    │
│ - status: OrderStatus    │
│ - subtotal: Decimal      │
│ - shippingFee: Decimal   │
│ - discountAmount: Decimal│
│ - totalAmount: Decimal   │
│ - recipientName: String  │
│ - phone: String          │
│ - province: String       │
│ - district: String       │
│ - ward: String           │
│ - addressDetail: String  │
│ - notes: String          │
│ - createdAt: DateTime    │
├──────────────────────────┤
│ + tạoĐơnHàng()           │
│ + cậpNhậtTrạngThái()     │
│ + hủyĐơn()               │
│ + xemChiTiết()            │
└──────────────────────────┘
```

*Lặp lại cho tất cả các lớp: Category, ProductVariant, ProductImage, CartItem, OrderItem, OrderStatusHistory, Payment, Voucher, VoucherUsage, Supplier, GoodsReceiptNote, GoodsReceiptNoteItem, InventoryTransaction, Review, Notification, AuditLog, UserAddress, EmailTemplate, Banner, SystemSetting, Blog, Wishlist, ReturnRequest*

**Quan hệ giữa các lớp:**

| Lớp A | Quan hệ | Lớp B | Mô tả |
|-------|---------|-------|-------|
| User | 1 ——< N | Order | Một user có nhiều đơn hàng |
| User | 1 ——< N | CartItem | Một user có nhiều item trong giỏ |
| User | 1 ——< N | UserAddress | Một user có nhiều địa chỉ |
| User | 1 ——< N | Review | Một user viết nhiều đánh giá |
| User | 1 ——< N | Notification | Một user nhận nhiều thông báo |
| Category | 1 ——< N | Product | Một danh mục có nhiều sản phẩm |
| Category | 1 ——< N | Category | Danh mục cha-con (self-ref) |
| Product | 1 ——< N | ProductVariant | Một SP có nhiều biến thể |
| Product | 1 ——< N | ProductImage | Một SP có nhiều hình ảnh |
| ProductVariant | 1 ——< N | ProductVariantAttribute | Biến thể có nhiều thuộc tính |
| Order | 1 ——< N | OrderItem | Đơn hàng có nhiều mục |
| Order | 1 ——< N | OrderStatusHistory | Đơn hàng có lịch sử trạng thái |
| Order | 1 ——— 1 | Payment | Mỗi đơn có 1 thanh toán |
| Supplier | 1 ——< N | GoodsReceiptNote | NCC có nhiều phiếu nhập |
| GoodsReceiptNote | 1 ——< N | GoodsReceiptNoteItem | Phiếu nhập có nhiều mục |
| Product | 1 ——< N | InventoryTransaction | SP có nhiều giao dịch kho |
| Voucher | 1 ——< N | VoucherUsage | Voucher được sử dụng nhiều lần |

### 3.8. Sơ đồ ER (Entity-Relationship Diagram)
**Thuộc chương:** 4 — Thiết kế hệ thống
**File tham chiếu:** `backend/prisma/schema.prisma`

**Hướng dẫn:** Giống Class Diagram nhưng thể hiện dưới dạng bảng database:
- Mỗi entity = 1 bảng với tên cột, kiểu dữ liệu
- Đánh dấu PK (khóa chính), FK (khóa ngoại)
- Vẽ đường nối với cardinality: 1:1, 1:N, N:M

**Danh sách 24 bảng (entities) cần vẽ:**
1. User
2. UserAddress
3. RefreshToken
4. PasswordResetToken
5. EmailVerificationToken
6. Category
7. Product
8. ProductImage
9. ProductVariant
10. ProductVariantAttribute
11. CartItem
12. Order
13. OrderItem
14. OrderStatusHistory
15. Payment
16. Voucher
17. VoucherUsage
18. VoucherCategory
19. VoucherProduct
20. Supplier
21. GoodsReceiptNote
22. GoodsReceiptNoteItem
23. InventoryTransaction
24. Review
25. Notification
26. AuditLog
27. EmailTemplate
28. Banner
29. SystemSetting
30. Blog
31. Wishlist
32. ReturnRequest

> **Mẹo:** ER Diagram có thể rất lớn. Bạn có thể chia thành nhiều sơ đồ nhỏ theo nhóm:
> - Nhóm 1: User & Authentication (User, UserAddress, RefreshToken, PasswordResetToken, EmailVerificationToken)
> - Nhóm 2: Product & Category (Category, Product, ProductImage, ProductVariant, ProductVariantAttribute)
> - Nhóm 3: Order & Payment (Order, OrderItem, OrderStatusHistory, Payment, CartItem)
> - Nhóm 4: Inventory & Supplier (Supplier, GoodsReceiptNote, GoodsReceiptNoteItem, InventoryTransaction)
> - Nhóm 5: Marketing & System (Voucher, VoucherUsage, Banner, Blog, Notification, AuditLog, EmailTemplate, SystemSetting)

### 3.9. Sơ đồ tuần tự (Sequence Diagrams) — 7 biểu đồ
**Thuộc chương:** 4 — Thiết kế hệ thống

**Hướng dẫn vẽ trong draw.io:**
- Dùng shape "UML Sequence Diagram"
- Các đối tượng (lifeline): Actor, Frontend (UI), Backend (API), Database
- Mũi tên: request (→), response (←- -)

#### Sequence 1: Đăng ký & Đăng nhập

| # | Từ | Đến | Hành động |
|---|-----|------|----------|
| 1 | Khách hàng | Frontend | Nhấn "Đăng ký", nhập thông tin |
| 2 | Frontend | Backend | POST /api/auth/signup {email, password, firstName, lastName} |
| 3 | Backend | Database | Kiểm tra email tồn tại |
| 4 | Database | Backend | Trả kết quả |
| 5 | Backend | Database | INSERT User (password đã hash bcrypt) |
| 6 | Backend | Database | INSERT EmailVerificationToken |
| 7 | Backend | Email Service | Gửi email xác thực |
| 8 | Backend | Frontend | 201 Created {message: "Đăng ký thành công"} |
| 9 | Khách hàng | Frontend | Nhấn link xác thực trong email |
| 10 | Frontend | Backend | GET /api/auth/verify-email?token=xxx |
| 11 | Backend | Database | UPDATE User SET emailVerified = true |
| 12 | Backend | Frontend | 200 OK {message: "Xác thực thành công"} |
| 13 | Khách hàng | Frontend | Nhấn "Đăng nhập", nhập email + password |
| 14 | Frontend | Backend | POST /api/auth/signin {email, password} |
| 15 | Backend | Database | SELECT User WHERE email = ? |
| 16 | Backend | Backend | So sánh password (bcrypt.compare) |
| 17 | Backend | Database | INSERT RefreshToken |
| 18 | Backend | Frontend | 200 OK {accessToken, user} + Set-Cookie: refreshToken |

#### Sequence 2: Xem & Tìm kiếm sản phẩm

| # | Từ | Đến | Hành động |
|---|-----|------|----------|
| 1 | Khách hàng | Frontend | Truy cập trang danh mục / nhập từ khóa |
| 2 | Frontend | Backend | GET /api/products?category=xxx&search=yyy&page=1 |
| 3 | Backend | Database | SELECT Product WHERE category AND name LIKE... |
| 4 | Database | Backend | Trả danh sách sản phẩm + tổng số |
| 5 | Backend | Frontend | 200 OK {products[], pagination} |
| 6 | Frontend | Khách hàng | Hiển thị danh sách sản phẩm |
| 7 | Khách hàng | Frontend | Nhấn vào sản phẩm |
| 8 | Frontend | Backend | GET /api/products/:slug |
| 9 | Backend | Database | SELECT Product + Variants + Images + Reviews |
| 10 | Backend | Frontend | 200 OK {product, variants, images, reviews} |
| 11 | Frontend | Khách hàng | Hiển thị chi tiết sản phẩm |

#### Sequence 3: Thêm giỏ hàng & Đặt hàng

| # | Từ | Đến | Hành động |
|---|-----|------|----------|
| 1 | Khách hàng | Frontend | Chọn biến thể, nhấn "Thêm vào giỏ" |
| 2 | Frontend | Backend | POST /api/cart {productId, variantId, quantity} |
| 3 | Backend | Database | UPSERT CartItem |
| 4 | Backend | Frontend | 200 OK {cartItem} |
| 5 | Khách hàng | Frontend | Nhấn "Thanh toán" |
| 6 | Frontend | Backend | GET /api/cart (lấy tất cả items) |
| 7 | Backend | Frontend | 200 OK {items[], total} |
| 8 | Khách hàng | Frontend | Nhập địa chỉ, chọn ship, chọn thanh toán |
| 9 | Frontend | Backend | POST /api/orders {items, address, shippingMethod, paymentMethod, voucherCode?} |
| 10 | Backend | Database | Kiểm tra tồn kho cho từng item |
| 11 | Backend | Database | INSERT Order + OrderItems |
| 12 | Backend | Database | INSERT InventoryTransaction (ORDER_DEDUCT) |
| 13 | Backend | Database | UPDATE Product/Variant stockQuantity -= quantity |
| 14 | Backend | Database | INSERT Payment |
| 15 | Backend | Database | DELETE CartItems |
| 16 | Backend | Email Service | Gửi email xác nhận đơn hàng |
| 17 | Backend | Frontend | 201 Created {order} |
| 18 | Frontend | Khách hàng | Hiển thị trang xác nhận đơn hàng |

#### Sequence 4: Thanh toán VNPay

| # | Từ | Đến | Hành động |
|---|-----|------|----------|
| 1 | Khách hàng | Frontend | Chọn thanh toán VNPay |
| 2 | Frontend | Backend | POST /api/payments/vnpay/create {orderId, amount} |
| 3 | Backend | Backend | Tạo VNPay payment URL (hash HMAC) |
| 4 | Backend | Frontend | 200 OK {paymentUrl} |
| 5 | Frontend | VNPay | Redirect đến trang VNPay |
| 6 | Khách hàng | VNPay | Nhập thông tin thẻ, xác nhận |
| 7 | VNPay | Backend | GET /api/payments/vnpay/ipn?vnp_ResponseCode=00&... |
| 8 | Backend | Backend | Xác thực chữ ký HMAC |
| 9 | Backend | Database | UPDATE Payment SET status = PAID |
| 10 | Backend | Database | UPDATE Order SET status = CONFIRMED |
| 11 | Backend | VNPay | RspCode: 00 (thành công) |
| 12 | VNPay | Frontend | Redirect về trang kết quả |
| 13 | Frontend | Khách hàng | Hiển thị thanh toán thành công |

#### Sequence 5: Cập nhật trạng thái đơn hàng

| # | Từ | Đến | Hành động |
|---|-----|------|----------|
| 1 | Nhân viên | Admin Frontend | Xem danh sách đơn hàng |
| 2 | Admin Frontend | Backend | GET /api/orders?status=PENDING |
| 3 | Backend | Database | SELECT Orders WHERE status = PENDING |
| 4 | Backend | Admin Frontend | 200 OK {orders[]} |
| 5 | Nhân viên | Admin Frontend | Chọn đơn, nhấn "Xác nhận" |
| 6 | Admin Frontend | Backend | PATCH /api/orders/:id/status {status: CONFIRMED, note} |
| 7 | Backend | Database | UPDATE Order SET status = CONFIRMED |
| 8 | Backend | Database | INSERT OrderStatusHistory |
| 9 | Backend | Database | INSERT Notification cho khách hàng |
| 10 | Backend | Admin Frontend | 200 OK {order} |

#### Sequence 6: Tạo phiếu nhập kho (GRN)

| # | Từ | Đến | Hành động |
|---|-----|------|----------|
| 1 | Nhân viên | Admin Frontend | Chọn "Tạo phiếu nhập mới" |
| 2 | Admin Frontend | Backend | GET /api/suppliers (lấy danh sách NCC) |
| 3 | Backend | Admin Frontend | 200 OK {suppliers[]} |
| 4 | Nhân viên | Admin Frontend | Chọn NCC, thêm sản phẩm, số lượng, đơn giá |
| 5 | Admin Frontend | Backend | POST /api/grn {supplierId, items[], notes} |
| 6 | Backend | Database | INSERT GoodsReceiptNote (status: DRAFT) |
| 7 | Backend | Database | INSERT GoodsReceiptNoteItems |
| 8 | Backend | Admin Frontend | 201 Created {grn} |
| 9 | Nhân viên | Admin Frontend | Kiểm tra hàng, nhấn "Xác nhận" |
| 10 | Admin Frontend | Backend | PATCH /api/grn/:id/confirm |
| 11 | Backend | Database | UPDATE GRN SET status = CONFIRMED |
| 12 | Backend | Database | INSERT InventoryTransaction cho từng item (type: IMPORT) |
| 13 | Backend | Database | UPDATE Product/Variant stockQuantity += quantity |
| 14 | Backend | Admin Frontend | 200 OK {grn} |

#### Sequence 7: Xuất báo cáo

| # | Từ | Đến | Hành động |
|---|-----|------|----------|
| 1 | Quản lý | Admin Frontend | Truy cập trang Báo cáo |
| 2 | Admin Frontend | Backend | GET /api/reports/dashboard |
| 3 | Backend | Database | Aggregate: COUNT users, products, orders; SUM revenue |
| 4 | Backend | Admin Frontend | 200 OK {totalUsers, totalProducts, totalOrders, totalRevenue} |
| 5 | Quản lý | Admin Frontend | Chọn "Doanh thu theo tháng", chọn khoảng thời gian |
| 6 | Admin Frontend | Backend | GET /api/reports/revenue?startDate=...&endDate=... |
| 7 | Backend | Database | GROUP BY month, SUM(totalAmount) FROM Orders WHERE status=DELIVERED |
| 8 | Backend | Admin Frontend | 200 OK {revenueByMonth[]} |
| 9 | Admin Frontend | Quản lý | Hiển thị biểu đồ doanh thu |
| 10 | Quản lý | Admin Frontend | Nhấn "Xuất CSV" |
| 11 | Admin Frontend | Backend | GET /api/reports/export?type=revenue&format=csv |
| 12 | Backend | Database | Query dữ liệu |
| 13 | Backend | Admin Frontend | 200 OK (file CSV) |
| 14 | Admin Frontend | Quản lý | Tải file CSV |

---

## 4. BƯỚC 2: VIẾT BÁO CÁO WORD

### Cấu trúc file Word

```
BaoCao_DoAn_A08_NguyenDatThong.docx
│
├── Trang bìa
│   - Trường ĐH Công Thương TP.HCM
│   - Khoa Công nghệ Thông tin
│   - Đồ án chuyên ngành CNTT 2025-2026
│   - Tên đề tài: Xây dựng Website bán phụ kiện online
│   - GVHD: Vũ Văn Vinh
│   - SVTH: Nguyễn Đạt Thống - 2001190273
│
├── Mục lục
│
├── Chương 1: Giới thiệu đề tài
│   1.1 Lý do chọn đề tài
│   1.2 Mục tiêu
│   1.3 Phạm vi
│   1.4 Phương pháp thực hiện
│   1.5 Công nghệ sử dụng
│
├── Chương 2: Khảo sát nghiệp vụ
│   2.1 Cơ cấu tổ chức → [Chèn sơ đồ tổ chức]
│   2.2 Quy trình nghiệp vụ → [Chèn flowcharts]
│   2.3 Biểu mẫu liên quan → [Chèn mẫu biểu mẫu]
│
├── Chương 3: Phân tích hệ thống
│   3.1 Sơ đồ Use-Case nghiệp vụ → [Chèn biểu đồ]
│   3.2 Sơ đồ Use-Case hệ thống → [Chèn biểu đồ]
│       3.2.1 Đặc tả Use-Case (bảng cho mỗi UC)
│       3.2.2 Biểu đồ hoạt động → [Chèn activity diagrams]
│   3.3 Sơ đồ lớp → [Chèn class diagram]
│
├── Chương 4: Thiết kế hệ thống
│   4.1 Sơ đồ Use-Case hệ thống chi tiết → [Chèn biểu đồ]
│   4.2 Mô hình dữ liệu (ER Diagram) → [Chèn ER diagram]
│   4.3 Sơ đồ tuần tự → [Chèn 7 sequence diagrams]
│
├── Chương 5: Thiết kế giao diện
│   → [Chèn screenshots + giải thích]
│
├── Chương 6: Xây dựng website
│   → [Mô tả từng chức năng + screenshots]
│
├── Chương 7: Kiểm thử
│   → [Test cases + kết quả]
│
├── Chương 8: Kết luận
│   8.1 Kết quả đạt được
│   8.2 Hạn chế
│   8.3 Hướng phát triển
│
├── Tài liệu tham khảo
│
└── Phụ lục (nếu có)
```

### Nội dung Chương 1: Lý do chọn đề tài

**Gợi ý nội dung viết:**

> **1.1 Lý do chọn đề tài**
>
> Trong thời đại công nghệ số hiện nay, thương mại điện tử đang phát triển mạnh mẽ tại Việt Nam. Theo thống kê, thị trường phụ kiện thời trang online tăng trưởng đáng kể mỗi năm. Việc xây dựng một website bán phụ kiện online giúp:
> - Mở rộng kênh bán hàng, tiếp cận khách hàng rộng hơn
> - Quản lý sản phẩm, đơn hàng, kho hàng hiệu quả hơn
> - Giảm chi phí vận hành so với cửa hàng truyền thống
> - Cung cấp trải nghiệm mua sắm tiện lợi cho khách hàng 24/7
> - Tích hợp thanh toán trực tuyến an toàn (VNPay)
>
> **1.2 Mục tiêu đề tài**
> - Xây dựng website bán phụ kiện online hoàn chỉnh với đầy đủ chức năng
> - Quản lý sản phẩm, kho, đơn hàng, khuyến mãi, nhà cung cấp
> - Phân quyền người dùng (Quản lý, Nhân viên, Khách hàng)
> - Thống kê báo cáo doanh thu, tồn kho
> - Giao diện thân thiện, responsive, dễ sử dụng
>
> **1.5 Công nghệ sử dụng**
>
> | Thành phần | Công nghệ |
> |-----------|----------|
> | Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui |
> | Backend | Node.js, Express.js, TypeScript |
> | Database | PostgreSQL (Neon) |
> | ORM | Prisma |
> | Authentication | JWT (JSON Web Token) |
> | Payment | VNPay |
> | Image Upload | Cloudinary |
> | State Management | Zustand, React Query |

---

## 5. BƯỚC 3: SỬA TÍNH NĂNG CÒN THIẾU

### 5.1 Quản lý giao hàng (Shipping Management)
**Cần bổ sung:**
- Model `ShippingMethod` trong Prisma schema
- Model `ShippingRate` (phí ship theo khu vực)
- API endpoints cho CRUD shipping methods
- Tính phí ship động dựa trên địa chỉ + phương thức
- Admin UI quản lý phương thức vận chuyển

### 5.2 Biểu mẫu in ấn
**Cần bổ sung:**
- Template hóa đơn (Invoice) có thể in
- Template phiếu nhập kho (GRN) có thể in
- Template phiếu giao hàng (Packing Slip)
- Xuất báo cáo PDF

---

## 6. BƯỚC 4: SLIDE POWERPOINT

### Cấu trúc slide
1. **Slide 1:** Trang bìa (tên đề tài, thông tin SV, GVHD)
2. **Slide 2:** Mục lục trình bày
3. **Slide 3-4:** Giới thiệu đề tài & lý do chọn
4. **Slide 5:** Công nghệ sử dụng
5. **Slide 6-7:** Khảo sát nghiệp vụ (sơ đồ tổ chức, quy trình)
6. **Slide 8-10:** Phân tích hệ thống (Use-Case, Class Diagram)
7. **Slide 11-13:** Thiết kế hệ thống (ER, Sequence Diagrams)
8. **Slide 14-18:** Demo chức năng (screenshots)
9. **Slide 19:** Kết quả & hạn chế
10. **Slide 20:** Q&A

---

## 7. CHECKLIST KIỂM TRA CUỐI CÙNG

### Biểu đồ draw.io
- [ ] Sơ đồ tổ chức (Organization Chart)
- [ ] Flowchart: Quy trình đặt hàng online
- [ ] Flowchart: Quy trình nhập hàng từ NCC
- [ ] Flowchart: Quy trình xử lý đơn hàng & giao hàng
- [ ] Flowchart: Quy trình đổi trả & hoàn tiền
- [ ] Business Use-Case Diagram
- [ ] System Use-Case Diagram
- [ ] Activity Diagram: UC01 - Đăng ký
- [ ] Activity Diagram: UC06 - Đặt hàng
- [ ] Activity Diagram: UC07 - Thanh toán VNPay
- [ ] Activity Diagram: UC14 - Quản lý đơn hàng
- [ ] Activity Diagram: UC16 - Tạo phiếu nhập kho
- [ ] Activity Diagram: UC12 - Yêu cầu đổi trả
- [ ] Activity Diagram: UC22 - Thống kê báo cáo
- [ ] Class Diagram
- [ ] ER Diagram (có thể chia nhóm)
- [ ] Sequence Diagram: Đăng ký & Đăng nhập
- [ ] Sequence Diagram: Xem & Tìm kiếm sản phẩm
- [ ] Sequence Diagram: Giỏ hàng & Đặt hàng
- [ ] Sequence Diagram: Thanh toán VNPay
- [ ] Sequence Diagram: Cập nhật trạng thái đơn
- [ ] Sequence Diagram: Tạo phiếu nhập kho
- [ ] Sequence Diagram: Xuất báo cáo

### Báo cáo Word
- [ ] Trang bìa đúng format trường
- [ ] Mục lục
- [ ] Chương 1: Giới thiệu đề tài (lý do, mục tiêu, công nghệ)
- [ ] Chương 2: Khảo sát nghiệp vụ + biểu đồ
- [ ] Chương 3: Phân tích hệ thống + biểu đồ + đặc tả UC
- [ ] Chương 4: Thiết kế hệ thống + biểu đồ
- [ ] Chương 5: Thiết kế giao diện + screenshots
- [ ] Chương 6: Xây dựng website + mô tả chức năng
- [ ] Chương 7: Kiểm thử
- [ ] Chương 8: Kết luận
- [ ] Tài liệu tham khảo

### Tính năng code
- [ ] Quản lý giao hàng (shipping methods/rates)
- [ ] Biểu mẫu in ấn (hóa đơn, phiếu nhập kho)

### Slide PowerPoint
- [ ] 15-20 slides
- [ ] Bao gồm biểu đồ chính
- [ ] Screenshots demo

---

> **Ghi chú:** File này là hướng dẫn thực hiện. Bắt đầu từ BƯỚC 1 (vẽ biểu đồ trong draw.io) vì đây là phần chiếm nhiều điểm nhất và hiện đang hoàn toàn thiếu.
