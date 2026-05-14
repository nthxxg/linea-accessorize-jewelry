# Bug Log — Linea Jewelry Manual Testing

> File này ghi nhận MỌI bug phát hiện trong quá trình thực thi `PLAN.md`.
> Quy ước severity & status xem `PLAN.md` Section 6.

## Severity Legend

| Severity | Định nghĩa | Hành động bắt buộc trước Sign-Off |
|---|---|---|
| **CRIT** | Block CLO3, demo không chạy được | PHẢI Status=Fixed |
| **HIGH** | Block 1 module quan trọng, có workaround | PHẢI Status=Fixed (hoặc document workaround) |
| **MED** | UX issue, không block business | Có thể carry-over (document trong báo cáo) |
| **LOW** | Cosmetic, không ảnh hưởng test pass | Có thể carry-over |

## Status Legend

- `Open` — vừa phát hiện, chưa fix
- `In Progress` — đang fix
- `Fixed` — đã fix + đã re-test PASS
- `Won't Fix` — quyết định không fix (document lý do)

---

## Bảng Bug Log

| BUG-ID | Test ID liên quan | Module | Severity | Mô tả | Steps to reproduce | Screenshot | Status | Ngày phát hiện | Ngày fix | Commit fix |
|---|---|---|---|---|---|---|---|---|---|---|
| BUG-001 | _example_ | _example_ | LOW | _Ví dụ: Toast tiếng Anh thay vì Việt khi login fail_ | _1. /dang-nhap → password sai → Toast hiện "Invalid credentials"_ | screenshots/BUG-001.png | Open | 2026-05-03 | | |

---

## Tổng kết bug

| Severity | Open | In Progress | Fixed | Won't Fix |
|---|---|---|---|---|
| CRIT | 0 | 0 | 0 | 0 |
| HIGH | 0 | 0 | 0 | 0 |
| MED | 0 | 0 | 0 | 0 |
| LOW | 0 | 0 | 0 | 0 |
| **Tổng** | **0** | **0** | **0** | **0** |

> Cập nhật bảng tổng kết khi thêm/đổi status bug. Mục tiêu Sign-Off: 0 CRIT/HIGH ở Status `Open`.
