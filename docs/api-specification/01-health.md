# Health

> Kiểm tra trạng thái server (uptime check, dùng cho monitoring)

**Tổng số endpoint:** 1

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/health` | Public | Health check |

## Chi tiết từng endpoint

### `GET` `/health`

**Health check**

Trả về status server. Endpoint công khai, không cần auth. Dùng cho load balancer / uptime monitor.

- **Auth:** Public
- **Responses:**
  - `200` — Server đang hoạt động bình thường

