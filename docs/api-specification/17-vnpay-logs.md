# VNPay Logs

> Nhật ký giao dịch VNPay — debug + đối soát thanh toán

**Tổng số endpoint:** 1

## Bảng tóm tắt

| Method | Path | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/vnpay-logs` | Authenticated | Danh sách log VNPay |

## Chi tiết từng endpoint

### `GET` `/vnpay-logs`

**Danh sách log VNPay**

- **Auth:** Authenticated
- **Parameters:**
  - `PageParam` (ref)
  - `LimitParam` (ref)
  - `orderId` (query, string) — 
  - `action` (query, string) — 
- **Responses:**
  - `200` — Danh sách log VNPay

