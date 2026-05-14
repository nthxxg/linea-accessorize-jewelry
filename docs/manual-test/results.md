# Manual Testing Results — Linea Jewelry

> Tổng hợp kết quả PASS/FAIL/BLOCKED/N/A của 402 test cases trong `PLAN.md`.
> Cập nhật bảng này sau mỗi nhóm module hoàn thành.

## Tóm tắt tổng thể

| Metric | Số lượng |
|---|---|
| Tổng test cases | 402 |
| PASS | 0 |
| FAIL | 0 |
| BLOCKED | 0 |
| N/A | 0 |
| **Chưa chạy** | **402** |

% hoàn thành: 0/402 = **0%**

---

## Kết quả theo Priority

### P0 — CRITICAL (114 cases)

| Module | Total | PASS | FAIL | BLOCKED | N/A | Hoàn thành |
|---|---|---|---|---|---|---|
| INV (4.11) | 24 | 0 | 0 | 0 | 0 | 0/24 |
| GRN (4.12) | 22 | 0 | 0 | 0 | 0 | 0/22 |
| RET (4.14) | 22 | 0 | 0 | 0 | 0 | 0/22 |
| REP (4.17) | 25 | 0 | 0 | 0 | 0 | 0/25 |
| STF (4.18) | 21 | 0 | 0 | 0 | 0 | 0/21 |
| **P0 Total** | **114** | **0** | **0** | **0** | **0** | **0/114** |

### P1 — Core flow (122 cases)

| Module | Total | PASS | FAIL | BLOCKED | N/A | Hoàn thành |
|---|---|---|---|---|---|---|
| AUTH (4.1) | 18 | 0 | 0 | 0 | 0 | 0/18 |
| PROD (4.3) | 25 | 0 | 0 | 0 | 0 | 0/25 |
| CAT (4.4) | 10 | 0 | 0 | 0 | 0 | 0/10 |
| CART (4.6) | 15 | 0 | 0 | 0 | 0 | 0/15 |
| CHK (4.8) | 20 | 0 | 0 | 0 | 0 | 0/20 |
| PAY (4.9) | 8 | 0 | 0 | 0 | 0 | 0/8 |
| ORD (4.10) | 26 | 0 | 0 | 0 | 0 | 0/26 |
| **P1 Total** | **122** | **0** | **0** | **0** | **0** | **0/122** |

### P2 — Supporting (88 cases)

| Module | Total | PASS | FAIL | BLOCKED | N/A | Hoàn thành |
|---|---|---|---|---|---|---|
| USER (4.2) | 14 | 0 | 0 | 0 | 0 | 0/14 |
| MAT (4.5) | 9 | 0 | 0 | 0 | 0 | 0/9 |
| WISH (4.7) | 8 | 0 | 0 | 0 | 0 | 0/8 |
| SUP (4.13) | 9 | 0 | 0 | 0 | 0 | 0/9 |
| VOU (4.15) | 16 | 0 | 0 | 0 | 0 | 0/16 |
| REV (4.16) | 11 | 0 | 0 | 0 | 0 | 0/11 |
| CUST (4.27) | 21 | 0 | 0 | 0 | 0 | 0/21 |
| **P2 Total** | **88** | **0** | **0** | **0** | **0** | **0/88** |

### P3 — Smoke test (78 cases)

| Module | Total | PASS | FAIL | BLOCKED | N/A | Hoàn thành |
|---|---|---|---|---|---|---|
| NOT (4.19) | 8 | 0 | 0 | 0 | 0 | 0/8 |
| BAN (4.20) | 10 | 0 | 0 | 0 | 0 | 0/10 |
| BLOG (4.21) | 8 | 0 | 0 | 0 | 0 | 0/8 |
| AUD (4.22) | 6 | 0 | 0 | 0 | 0 | 0/6 |
| EML (4.23) | 11 | 0 | 0 | 0 | 0 | 0/11 |
| SET (4.24) | 6 | 0 | 0 | 0 | 0 | 0/6 |
| ABOUT (4.25) | 10 | 0 | 0 | 0 | 0 | 0/10 |
| MARK (4.26) | 4 | 0 | 0 | 0 | 0 | 0/4 |
| CMP (4.28) | 6 | 0 | 0 | 0 | 0 | 0/6 |
| PROMO (4.29) | 9 | 0 | 0 | 0 | 0 | 0/9 |
| **P3 Total** | **78** | **0** | **0** | **0** | **0** | **0/78** |

---

## Cross-Module Golden Paths

| Path | Tên | Status |
|---|---|---|
| GP-01 | Customer Happy Path (đăng ký → mua → review) | Chưa chạy |
| GP-02 | Customer Return Flow | Chưa chạy |
| GP-03 | Admin Product Lifecycle (DRAFT → ACTIVE) | Chưa chạy |
| GP-04 | Inventory Flow End-to-End (Supplier → GRN → Stock → Adjust) | Chưa chạy |
| GP-05 | Voucher Flow with Reporting | Chưa chạy |
| GP-06 | VNPay Payment End-to-End | Chưa chạy |
| GP-07 | Staff Permission Flow | Chưa chạy |
| GP-08 | Report Data Integrity | Chưa chạy |

---

## CLO3 Mapping Verification (12 tiêu chí — 4.75đ)

> Mỗi mục cần **≥1 test PASS** để claim đầy đủ điểm.

| # | Tiêu chí | Điểm | Module verify | Test ID đại diện | Status |
|---|---|---|---|---|---|
| 1 | QL nhân viên/quản lý | 0.5 | STF | STF-H04 (tạo staff) | ⬜ |
| 2 | QL khách hàng | 0.5 | CUST | CUST-H06+H11 (xem detail + khoá account) | ⬜ |
| 3 | QL danh mục+SP+search | 0.5 | PROD + CAT | PROD-H07 + CAT-H02 | ⬜ |
| 4 | QL mua bán | 0.5 | CART + CHK + PAY | CHK-H01 (checkout COD) | ⬜ |
| 5 | QL giao hàng | 0.5 | ORD | ORD-H07..H09 (PACKAGING → DELIVERED) | ⬜ |
| 6 | QL trạng thái + lịch sử | 0.5 | ORD | ORD-H13 (status timeline) | ⬜ |
| 7 | QL kho, nhập xuất | 0.5 | INV | INV-H07 + H08 (adjust simple + variant) | ⬜ |
| 8 | NCC + nhập hàng | 0.25 | SUP + GRN | GRN-H08 (confirm GRN) | ⬜ |
| 9 | Khuyến mãi | 0.25 | VOU | VOU-H02 (tạo voucher) | ⬜ |
| 10 | Doanh thu | 0.25 | REP | REP-H02..H04 | ⬜ |
| 11 | Tồn kho | 0.25 | INV + REP | INV-H02 + REP-H06 | ⬜ |
| 12 | Biểu mẫu | 0.25 | REP + ORD | REP-H12..H17 | ⬜ |
| **Tổng CLO3** | | **4.75** | | | **0/12 verified** |

---

## Bug Statistics

> Đồng bộ với `bug-log.md` sau mỗi phiên test.

| Severity | Open | Fixed | Won't Fix |
|---|---|---|---|
| CRIT | 0 | 0 | 0 |
| HIGH | 0 | 0 | 0 |
| MED | 0 | 0 | 0 |
| LOW | 0 | 0 | 0 |

---

## Sign-Off Status

- [ ] Pre-test gate PF-01..PF-12 PASS (Section 1 trong PLAN.md)
- [ ] P0 modules: tất cả PASS hoặc có BUG entry
- [ ] P1 modules: ≥95% PASS
- [ ] P2 modules: tất cả PASS, đặc biệt CUST cho CLO3 mục 2
- [ ] P3 modules: ≥80% PASS
- [ ] 8 Golden paths PASS
- [ ] 12 mục CLO3 verified
- [ ] Bug log: 0 CRIT/HIGH ở Status Open
- [ ] Screenshots P0 đủ trong `screenshots/`
- [ ] PLAN.md commit vào git

**🎯 Tất cả checked → SẴN SÀNG NỘP BÁO CÁO.**
