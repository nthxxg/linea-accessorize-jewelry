/**
 * OpenAPI 3.0 Specification — Linea Jewelry REST API
 *
 * Tổng hợp toàn bộ paths từ các module trong thư mục `modules/` rồi build
 * thành document OpenAPI 3.0 chuẩn — dùng cho cả Swagger UI (`/api-docs`)
 * và endpoint tải spec (`/api/openapi.json`).
 *
 * Nguyên tắc thiết kế:
 *  - Mỗi module = 1 file trong `modules/`, export `{ tag, paths }`.
 *  - Schema dùng chung tập trung trong `components.ts` để tránh trùng lặp.
 *  - Không phụ thuộc runtime — đây là tài liệu thuần (không thực thi business logic).
 */

import {
  securitySchemes,
  responseSchemas,
  entitySchemas,
  commonParameters,
  commonResponses,
} from './components.js';

import * as authModule from './modules/auth.js';
import * as categoriesModule from './modules/categories.js';
import * as productsModule from './modules/products.js';
import * as variantsModule from './modules/variants.js';
import * as usersModule from './modules/users.js';
import * as cartModule from './modules/cart.js';

import * as ordersModule from './modules/orders.js';
import * as paymentsModule from './modules/payments.js';
import * as notificationsModule from './modules/notifications.js';
import * as vouchersModule from './modules/vouchers.js';
import * as reportsModule from './modules/reports.js';
import * as inventoryModule from './modules/inventory.js';
import * as suppliersModule from './modules/suppliers.js';
import * as vnpayLogsModule from './modules/vnpayLogs.js';
import * as emailTemplatesModule from './modules/emailTemplates.js';
import * as returnsModule from './modules/returns.js';
import * as grnModule from './modules/grn.js';
import * as materialsModule from './modules/materials.js';
import * as sizesModule from './modules/sizes.js';
import * as healthModule from './modules/health.js';
import * as wishlistModule from './modules/wishlist.js';
import * as reviewsModule from './modules/reviews.js';
import * as bannersModule from './modules/banners.js';
import * as settingsModule from './modules/settings.js';
import * as auditLogsModule from './modules/auditLogs.js';
import * as blogModule from './modules/blog.js';

const allModules = [
  healthModule,
  authModule,
  usersModule,
  categoriesModule,
  productsModule,
  variantsModule,
  materialsModule,
  sizesModule,
  cartModule,
  ordersModule,
  paymentsModule,
  notificationsModule,
  vouchersModule,
  reportsModule,
  inventoryModule,
  suppliersModule,
  vnpayLogsModule,
  emailTemplatesModule,
  returnsModule,
  grnModule,
  wishlistModule,
  reviewsModule,
  bannersModule,
  settingsModule,
  auditLogsModule,
  blogModule,
];

function mergePaths(): Record<string, unknown> {
  const merged: Record<string, unknown> = {};
  for (const mod of allModules) {
    for (const [path, methods] of Object.entries(mod.paths as Record<string, unknown>)) {
      if (merged[path]) {
        // Merge methods (vd: GET + POST cùng path) — không overwrite
        merged[path] = { ...(merged[path] as object), ...(methods as object) };
      } else {
        merged[path] = methods;
      }
    }
  }
  return merged;
}

function collectTags(): Array<{ name: string; description: string }> {
  return allModules.map((mod) => mod.tag);
}

export function buildOpenApiDocument(serverUrl = 'http://localhost:3001/api') {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Linea Jewelry API',
      version: '1.0.0',
      description: `
#  Backend API

Tài liệu chính thức cho REST API của website bán hàng phụ kiện online


## Mô hình quyền

| Role | Mô tả |
|---|---|
| **CUSTOMER** | Khách hàng — đặt hàng, xem đơn của mình|
| **STAFF** | Nhân viên — quản lý đơn hàng/kho, thêm sản phẩm và không có quyền xóa |
| **ADMIN** | Quản trị — toàn quyền, bao gồm voucher |

## Format response chuẩn

\`\`\`json
{
  "success": true,
  "message": "Thao tác thành công",
  "data": { ... }
}
\`\`\`

Response lỗi:
\`\`\`json
{
  "success": false,
  "message": "Mô tả lỗi cho người dùng",
  "code": "INVALID_CREDENTIALS",
  "errors": [...]
}
\`\`\`

## Cách dùng

1. Đăng nhập qua \`POST /api/auth/signin\` → lấy \`accessToken\`.

2. Bấm nút **Authorize** ở góc phải, dán token vào ô \`bearerAuth\`.
3. Chọn endpoint cần test → bấm **Try it out** → **Execute**.
      `.trim(),
      
      
    },
    servers: [
      { url: serverUrl, description: 'Local development' },
    ],
    tags: collectTags(),
    paths: mergePaths(),
    components: {
      securitySchemes,
      schemas: {
        ...responseSchemas,
        ...entitySchemas,
      },
      parameters: commonParameters,
      responses: commonResponses,
    },
  };
}

/** Access level of an operation, read from the role label in its summary. */
export function accessLevel(op: { summary?: string; security?: unknown[] }): string {
  if (!op.security?.length) return 'Public';
  if (/\(Admin Only\)/i.test(op.summary ?? '')) return 'Admin';
  if (/\(Admin\/Staff\)/i.test(op.summary ?? '')) return 'Admin, Staff';
  return 'Signed in';
}
