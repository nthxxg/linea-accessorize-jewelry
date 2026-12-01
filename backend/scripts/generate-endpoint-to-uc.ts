/**
 * Generate ENDPOINT-TO-UC.md — bảng ngược "endpoint → UC nào dùng".
 *
 * Nguồn: map cứng UC → endpoint pattern (đối ứng với UC-ENDPOINT-MAPPING.md).
 * Output: docs/api-specification/ENDPOINT-TO-UC.md
 */

import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { buildOpenApiDocument } from '../src/docs/openapi.js';

const OUTPUT = resolve(import.meta.dirname, '../../docs/api-specification/ENDPOINT-TO-UC.md');

type UcEntry = { uc: string; name: string };

// Map: METHOD path-pattern → list UC. Path-pattern dùng so khớp chính xác với key trong OpenAPI paths.
const endpointUcMap: Record<string, UcEntry[]> = {
  // UC01 — Đăng ký
  'POST /auth/signup': [{ uc: 'UC01', name: 'Đăng ký tài khoản' }],
  'POST /auth/verify-email': [{ uc: 'UC01', name: 'Đăng ký tài khoản' }],
  'POST /auth/resend-verification-by-email': [{ uc: 'UC01', name: 'Đăng ký tài khoản' }],
  // UC02 — Đăng nhập
  'POST /auth/signin': [{ uc: 'UC02', name: 'Đăng nhập' }],
  'POST /auth/logout': [{ uc: 'UC02', name: 'Đăng nhập' }],
  'POST /auth/refresh-token': [{ uc: 'UC02', name: 'Đăng nhập' }],
  'POST /auth/forgot-password': [{ uc: 'UC02', name: 'Đăng nhập' }],
  'POST /auth/reset-password': [{ uc: 'UC02', name: 'Đăng nhập' }],
  'POST /auth/resend-verification': [{ uc: 'UC02', name: 'Đăng nhập' }],
  'GET /auth/me': [{ uc: 'UC02', name: 'Đăng nhập' }],
  // UC03 — Xem SP
  'GET /categories': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /categories/tree': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /categories/{id}': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /products': [{ uc: 'UC03', name: 'Xem sản phẩm' }, { uc: 'UC04', name: 'Tìm kiếm & lọc' }],
  'GET /products/slug/{slug}': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /products/by-id/{id}': [{ uc: 'UC03', name: 'Xem sản phẩm' }, { uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'GET /products/related/{slug}': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /products/{productId}/variants': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /materials/distinct': [{ uc: 'UC03', name: 'Xem sản phẩm' }, { uc: 'UC04', name: 'Tìm kiếm & lọc' }],
  'GET /materials': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /sizes': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /reviews/product/{productId}': [{ uc: 'UC03', name: 'Xem sản phẩm' }, { uc: 'UC09', name: 'Đánh giá sản phẩm' }],
  'GET /banners': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /blog': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  'GET /blog/slug/{slug}': [{ uc: 'UC03', name: 'Xem sản phẩm' }],
  // UC04 — Tìm kiếm
  'GET /products/autocomplete': [{ uc: 'UC04', name: 'Tìm kiếm & lọc' }],
  // UC05 — Giỏ hàng & wishlist
  'GET /cart': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'POST /cart': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'PUT /cart/{productId}': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'DELETE /cart/{productId}': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'DELETE /cart': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'GET /wishlist': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'POST /wishlist/{productId}': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  'DELETE /wishlist/{productId}': [{ uc: 'UC05', name: 'Giỏ hàng & yêu thích' }],
  // UC06 — Đặt hàng
  'POST /orders': [{ uc: 'UC06', name: 'Đặt hàng' }],
  // UC07 — Thanh toán
  'POST /payments/vnpay/create-url': [{ uc: 'UC07', name: 'Thanh toán VNPay' }, { uc: 'UC06', name: 'Đặt hàng' }],
  'GET /payments/vnpay/verify-return': [{ uc: 'UC07', name: 'Thanh toán VNPay' }],
  'GET /payments/vnpay/ipn': [{ uc: 'UC07', name: 'Thanh toán VNPay' }, { uc: 'UC33', name: 'VNPay callback' }],
  'GET /payments/vnpay/callback': [{ uc: 'UC07', name: 'Thanh toán VNPay' }, { uc: 'UC33', name: 'VNPay callback' }],
  // UC08 — Đơn hàng cá nhân
  'GET /orders/me': [{ uc: 'UC08', name: 'Đơn hàng cá nhân' }],
  'GET /orders/me/{id}': [{ uc: 'UC08', name: 'Đơn hàng cá nhân' }],
  'PUT /orders/me/{id}/cancel': [{ uc: 'UC08', name: 'Đơn hàng cá nhân' }],
  // UC09 — Đánh giá
  'POST /reviews': [{ uc: 'UC09', name: 'Đánh giá sản phẩm' }],
  'PUT /reviews/{id}': [{ uc: 'UC09', name: 'Đánh giá sản phẩm' }],
  'DELETE /reviews/{id}': [{ uc: 'UC09', name: 'Đánh giá sản phẩm' }],
  'POST /reviews/{id}/report': [{ uc: 'UC09', name: 'Đánh giá sản phẩm' }],
  // UC10 — Voucher (sử dụng)
  'GET /vouchers/public': [{ uc: 'UC10', name: 'Mã khuyến mãi (sử dụng)' }],
  'POST /vouchers/validate': [{ uc: 'UC10', name: 'Mã khuyến mãi (sử dụng)' }, { uc: 'UC06', name: 'Đặt hàng' }],
  // UC11 — Địa chỉ
  'GET /users/me/addresses': [{ uc: 'UC11', name: 'Địa chỉ giao hàng' }],
  'POST /users/me/addresses': [{ uc: 'UC11', name: 'Địa chỉ giao hàng' }],
  'PUT /users/me/addresses/{id}': [{ uc: 'UC11', name: 'Địa chỉ giao hàng' }],
  'DELETE /users/me/addresses/{id}': [{ uc: 'UC11', name: 'Địa chỉ giao hàng' }],
  'PUT /users/me/addresses/{id}/default': [{ uc: 'UC11', name: 'Địa chỉ giao hàng' }],
  // UC12 — Đổi/trả (KH)
  'POST /orders/me/{id}/return': [{ uc: 'UC12', name: 'Đổi/trả hàng (KH)' }],
  'GET /returns/upload-signature': [{ uc: 'UC12', name: 'Đổi/trả hàng (KH)' }],
  'POST /returns/upload-evidence': [{ uc: 'UC12', name: 'Đổi/trả hàng (KH)' }],
  // UC13 — Thông báo
  'GET /notifications': [{ uc: 'UC13', name: 'Thông báo cá nhân' }],
  'PUT /notifications/{id}/read': [{ uc: 'UC13', name: 'Thông báo cá nhân' }],
  'PUT /notifications/read-all': [{ uc: 'UC13', name: 'Thông báo cá nhân' }],
  'DELETE /notifications/{id}': [{ uc: 'UC13', name: 'Thông báo cá nhân' }],
  // UC14 — Hồ sơ
  'PUT /users/me': [{ uc: 'UC14', name: 'Hồ sơ cá nhân' }],
  'PUT /users/me/password': [{ uc: 'UC14', name: 'Hồ sơ cá nhân' }],
  'POST /users/me/uploadAvatar': [{ uc: 'UC14', name: 'Hồ sơ cá nhân' }],
  // UC15 — Quản lý SP & variants
  'GET /products/admin': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'GET /products/{id}': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'POST /products': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'PUT /products/{id}': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'DELETE /products/{id}': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'POST /products/images/upload': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'DELETE /products/images': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'PATCH /products/bulk-status': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'GET /products/{productId}/variants/admin': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'POST /products/{productId}/variants/generate': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'PUT /products/{productId}/variants/{variantId}': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'DELETE /products/{productId}/variants/{variantId}': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'DELETE /products/{productId}/variants/bulk': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'GET /reviews': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  'PUT /reviews/{id}/dismiss-report': [{ uc: 'UC15', name: 'Quản lý sản phẩm' }],
  // UC16 — Quản lý đơn
  'GET /orders': [{ uc: 'UC16', name: 'Quản lý đơn hàng' }],
  'GET /orders/{id}': [{ uc: 'UC16', name: 'Quản lý đơn hàng' }],
  'PUT /orders/{id}/status': [{ uc: 'UC16', name: 'Quản lý đơn hàng' }],
  'PUT /orders/{id}/cancel': [{ uc: 'UC16', name: 'Quản lý đơn hàng' }],
  // UC17 — Tồn kho
  'GET /inventory/stats': [{ uc: 'UC17', name: 'Quản lý tồn kho' }],
  'GET /inventory': [{ uc: 'UC17', name: 'Quản lý tồn kho' }],
  'GET /inventory/transactions': [{ uc: 'UC17', name: 'Quản lý tồn kho' }],
  'GET /inventory/low-stock': [{ uc: 'UC17', name: 'Quản lý tồn kho' }],
  'POST /inventory': [{ uc: 'UC17', name: 'Quản lý tồn kho' }],
  // UC18 — GRN
  'GET /grn': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  'POST /grn': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  'GET /grn/{id}': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  'PUT /grn/{id}': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  'PUT /grn/{id}/confirm': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  'PUT /grn/{id}/reject': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  'DELETE /grn/{id}': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  'POST /grn/bulk-import': [{ uc: 'UC18', name: 'Phiếu nhập kho (GRN)' }],
  // UC19 — NCC
  'GET /suppliers': [{ uc: 'UC19', name: 'Nhà cung cấp' }],
  'GET /suppliers/{id}': [{ uc: 'UC19', name: 'Nhà cung cấp' }],
  'POST /suppliers': [{ uc: 'UC19', name: 'Nhà cung cấp' }],
  'PUT /suppliers/{id}': [{ uc: 'UC19', name: 'Nhà cung cấp' }],
  'DELETE /suppliers/{id}': [{ uc: 'UC19', name: 'Nhà cung cấp' }],
  // UC20 — Tài khoản
  'GET /users': [{ uc: 'UC20', name: 'Quản lý tài khoản' }],
  'GET /users/{id}': [{ uc: 'UC20', name: 'Quản lý tài khoản' }],
  'GET /users/{id}/analytics': [{ uc: 'UC20', name: 'Quản lý tài khoản' }],
  'POST /users': [{ uc: 'UC20', name: 'Quản lý tài khoản' }],
  'PUT /users/{id}': [{ uc: 'UC20', name: 'Quản lý tài khoản' }],
  'DELETE /users/{id}': [{ uc: 'UC20', name: 'Quản lý tài khoản' }],
  // UC21 — Voucher (admin)
  'GET /vouchers': [{ uc: 'UC21', name: 'Quản lý voucher' }],
  'GET /vouchers/{id}': [{ uc: 'UC21', name: 'Quản lý voucher' }],
  'POST /vouchers': [{ uc: 'UC21', name: 'Quản lý voucher' }],
  'PUT /vouchers/{id}': [{ uc: 'UC21', name: 'Quản lý voucher' }],
  'DELETE /vouchers/{id}': [{ uc: 'UC21', name: 'Quản lý voucher' }],
  // UC22 — Reports
  'GET /reports/dashboard': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/revenue': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/revenue-comparison': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/revenue-by-category': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/orders-by-status': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/products-by-status': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/products-by-category': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/top-selling': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/customer-analytics': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  'GET /reports/export': [{ uc: 'UC22', name: 'Báo cáo thống kê' }],
  // UC23 — Danh mục
  'POST /categories': [{ uc: 'UC23', name: 'Quản lý danh mục' }],
  'PUT /categories/{id}': [{ uc: 'UC23', name: 'Quản lý danh mục' }],
  'DELETE /categories/{id}': [{ uc: 'UC23', name: 'Quản lý danh mục' }],
  // UC24 — Banner
  'GET /banners/all': [{ uc: 'UC24', name: 'Quản lý banner' }],
  'POST /banners': [{ uc: 'UC24', name: 'Quản lý banner' }],
  'PUT /banners/{id}': [{ uc: 'UC24', name: 'Quản lý banner' }],
  'DELETE /banners/{id}': [{ uc: 'UC24', name: 'Quản lý banner' }],
  // UC25 — Blog
  'GET /blog/admin': [{ uc: 'UC25', name: 'Quản lý blog' }],
  'GET /blog/admin/{id}': [{ uc: 'UC25', name: 'Quản lý blog' }],
  'POST /blog': [{ uc: 'UC25', name: 'Quản lý blog' }],
  'PUT /blog/{id}': [{ uc: 'UC25', name: 'Quản lý blog' }],
  'DELETE /blog/{id}': [{ uc: 'UC25', name: 'Quản lý blog' }],
  // UC26 — Material/Size CRUD
  'GET /materials/{id}': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  'POST /materials': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  'PUT /materials/{id}': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  'DELETE /materials/{id}': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  'GET /sizes/{id}': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  'POST /sizes': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  'PUT /sizes/{id}': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  'DELETE /sizes/{id}': [{ uc: 'UC26', name: 'Quản lý material/size' }],
  // UC27 — Email template
  'GET /email-templates': [{ uc: 'UC27', name: 'Email template' }],
  'GET /email-templates/{slug}': [{ uc: 'UC27', name: 'Email template' }],
  'PUT /email-templates/{slug}': [{ uc: 'UC27', name: 'Email template' }],
  // UC28 — Settings
  'GET /settings': [{ uc: 'UC28', name: 'System settings' }],
  'GET /settings/{key}': [{ uc: 'UC28', name: 'System settings' }],
  'PUT /settings/{key}': [{ uc: 'UC28', name: 'System settings' }],
  'DELETE /settings/{key}': [{ uc: 'UC28', name: 'System settings' }],
  // UC29 — Logs
  'GET /audit-logs': [{ uc: 'UC29', name: 'Nhật ký hoạt động' }],
  'GET /vnpay-logs': [{ uc: 'UC29', name: 'Nhật ký hoạt động' }],
  // UC30 — Payment manual
  'PUT /payments/{orderId}/manual': [{ uc: 'UC30', name: 'Đối soát thanh toán' }],
  'GET /payments/reconcile': [{ uc: 'UC30', name: 'Đối soát thanh toán' }],
  'PUT /payments/{orderId}/confirm-refund': [{ uc: 'UC30', name: 'Đối soát thanh toán' }],
  // UC31 — Duyệt đổi trả (admin)
  'GET /returns': [{ uc: 'UC31', name: 'Duyệt đổi trả' }],
  'GET /returns/{id}': [{ uc: 'UC31', name: 'Duyệt đổi trả' }],
  'PUT /returns/{id}/approve': [{ uc: 'UC31', name: 'Duyệt đổi trả' }],
  'PUT /returns/{id}/reject': [{ uc: 'UC31', name: 'Duyệt đổi trả' }],
  'POST /returns/{id}/refund': [{ uc: 'UC31', name: 'Duyệt đổi trả' }],
  'PUT /returns/{id}/cancel': [{ uc: 'UC31', name: 'Duyệt đổi trả' }],
  // UC32 — Health
  'GET /health': [{ uc: 'UC32', name: 'Health check' }],
};

async function main() {
  const spec = buildOpenApiDocument() as any;
  const paths = spec.paths as Record<string, Record<string, { summary?: string; tags?: string[] }>>;

  const rows: Array<{ tag: string; method: string; path: string; summary: string; ucList: UcEntry[] }> = [];
  for (const [path, methods] of Object.entries(paths)) {
    for (const [method, op] of Object.entries(methods)) {
      if (!['get', 'post', 'put', 'patch', 'delete'].includes(method.toLowerCase())) continue;
      const key = `${method.toUpperCase()} ${path}`;
      const tag = op.tags?.[0] || 'Untagged';
      const summary = op.summary || '';
      const ucList = endpointUcMap[key] || [{ uc: '???', name: 'Chưa map' }];
      rows.push({ tag, method: method.toUpperCase(), path, summary, ucList });
    }
  }

  // Group by tag
  const byTag = new Map<string, typeof rows>();
  for (const r of rows) {
    if (!byTag.has(r.tag)) byTag.set(r.tag, []);
    byTag.get(r.tag)!.push(r);
  }

  let md = `# Endpoint → Use Case Mapping\n\n`;
  md += `> Bảng tra ngược: với mỗi endpoint biết được thuộc UC nào. Đối ứng với [UC-ENDPOINT-MAPPING.md](./UC-ENDPOINT-MAPPING.md).\n\n`;
  md += `**Tổng:** ${rows.length} endpoint trên ${byTag.size} module.\n\n`;

  // Order theo tag spec order
  const tagOrder = (spec.tags as Array<{ name: string }>).map((t) => t.name);
  for (const tag of tagOrder) {
    const tagRows = byTag.get(tag);
    if (!tagRows) continue;
    md += `## ${tag} (${tagRows.length} endpoint)\n\n`;
    md += `| Method | Path | UC liên quan | Mô tả |\n|---|---|---|---|\n`;
    for (const r of tagRows) {
      const ucLabel = r.ucList.map((u) => `**${u.uc}** ${u.name}`).join(', ');
      md += `| \`${r.method}\` | \`${r.path}\` | ${ucLabel} | ${r.summary.replace(/\|/g, '\\|')} |\n`;
    }
    md += `\n`;
  }

  // Find unmapped
  const unmapped = rows.filter((r) => r.ucList[0].uc === '???');
  if (unmapped.length > 0) {
    md += `## ⚠️ Endpoint chưa map UC (cần bổ sung)\n\n`;
    for (const r of unmapped) {
      md += `- \`${r.method} ${r.path}\` — ${r.summary}\n`;
    }
  } else {
    md += `## ✅ Tất cả endpoint đều đã map vào UC\n`;
  }

  await writeFile(OUTPUT, md, 'utf-8');
  console.log(`✓ ENDPOINT-TO-UC.md — ${rows.length} endpoint, ${unmapped.length} chưa map`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
