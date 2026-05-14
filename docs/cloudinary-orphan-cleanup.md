# Hướng dẫn xoá file orphan trên Cloudinary (folder `returns/`)

> Áp dụng 1 lần sau khi deploy fix `docs/return-evidence-upload-fix.md`. Sau đó, do timeout đã được mở rộng và preemptive refresh đã ngăn cycle 401-retry, orphan mới gần như không sinh ra.

## Bối cảnh

Trước khi fix, khi axios huỷ request `/upload-evidence` sau 15s mà backend đã upload file lên Cloudinary, file sẽ ở lại folder `linea-accessorize-jewelry/returns/` mà không có bản ghi `ReturnRequest` nào trỏ tới → tốn storage.

## Bước 1 — Lấy danh sách URL hợp lệ từ database

Kết nối Postgres (Prisma datasource trong `backend/.env`):

```sql
SELECT DISTINCT url
FROM return_requests, unnest(evidence) AS url
ORDER BY url;
```

Lưu kết quả vào file `good_urls.txt` (mỗi URL 1 dòng).

> **Ý nghĩa**: `evidence` là cột `text[]` (PostgreSQL array). `unnest()` "trải" mảng ra thành các hàng riêng để dễ so sánh.

## Bước 2 — Liệt kê asset trong folder `returns/` trên Cloudinary

Cách A — qua **Cloudinary Console (UI)**:
1. Đăng nhập `https://console.cloudinary.com`
2. Vào **Media Library** → folder `linea-accessorize-jewelry/returns/`
3. Click icon "Display columns" → bật cột **Public ID** và **Uploaded At**
4. Lọc theo "Uploaded At" trước ngày deploy fix → xuất danh sách

Cách B — qua **Cloudinary Admin API** (cho admin có quyền):
```bash
curl -u "$API_KEY:$API_SECRET" \
  "https://api.cloudinary.com/v1_1/$CLOUD_NAME/resources/image?prefix=linea-accessorize-jewelry/returns/&max_results=500" \
  | jq -r '.resources[].secure_url' > all_returns_urls.txt

# Tương tự cho video (resource_type=video)
curl -u "$API_KEY:$API_SECRET" \
  "https://api.cloudinary.com/v1_1/$CLOUD_NAME/resources/video?prefix=linea-accessorize-jewelry/returns/&max_results=500" \
  | jq -r '.resources[].secure_url' >> all_returns_urls.txt
```

## Bước 3 — Tìm orphan = (tất cả) - (hợp lệ)

```bash
# Sắp xếp + so sánh
sort good_urls.txt > good_sorted.txt
sort all_returns_urls.txt > all_sorted.txt
comm -23 all_sorted.txt good_sorted.txt > orphan_urls.txt
```

`comm -23` in các dòng có trong `all_sorted.txt` nhưng KHÔNG có trong `good_sorted.txt` → đó là các file orphan.

> **Kiểm tra lại bằng tay** ít nhất 5 URL ngẫu nhiên trong `orphan_urls.txt`:
> - Mở URL trên trình duyệt → phải truy cập được (ảnh/video phát được)
> - Tra cứu trong DB: `SELECT * FROM return_requests WHERE 'URL' = ANY(evidence);` → phải trả 0 hàng

## Bước 4 — Xoá orphan

⚠ **Backup trước**: lưu `orphan_urls.txt` + chụp screenshot folder Cloudinary trước khi xoá.

Cách A — **qua UI** (chỉ vài file):
- Trong Media Library, tick từng file → menu Actions → Delete

Cách B — **qua API** (số lượng lớn):
```bash
# Cloudinary cần public_id, không phải URL
# Extract public_id từ URL bằng sed:
sed -n 's|.*upload/v[0-9]*/||p' orphan_urls.txt | sed 's|\.[^.]*$||' > orphan_public_ids.txt

# Xoá theo batch (tối đa 100 mỗi lần)
while read -r batch; do
  curl -X POST -u "$API_KEY:$API_SECRET" \
    "https://api.cloudinary.com/v1_1/$CLOUD_NAME/resources/image/upload" \
    -d "public_ids[]=$batch"
done < orphan_public_ids.txt
```

## Bước 5 — Xác minh sau khi xoá

```sql
-- DB không thay đổi
SELECT count(*) FROM return_requests;
```

Vào lại Cloudinary Console → folder `returns/` → số asset đã giảm đúng bằng số orphan đã xoá.

## Phòng ngừa orphan trong tương lai

Sau khi đã apply fix `docs/return-evidence-upload-fix.md`:
- Preemptive refresh + timeout 120s cho video → axios ít huỷ request hơn → backend ít upload thừa
- Orphan vẫn có thể xuất hiện nếu mạng customer ngắt giữa chừng — chấp nhận được, có thể tự động hoá cleanup định kỳ sau (xem "Ngoài phạm vi" trong plan file)
