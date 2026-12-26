/**
 * OpenAPI 3.0 document of the Linea Jewelry API.
 * Used by Swagger UI (`/api-docs`) and by `/api/openapi.json`.
 * Each file in `modules/` exports `{ tag, paths }`. Shared schemas are in `components.ts`.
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
        // Two modules can share a path: keep the methods of both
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
REST API of Linea Jewelry, an online jewelry shop. Messages in responses are in Vietnamese, like the user interface.

## Roles

| Role | Can do |
|---|---|
| **CUSTOMER** | Order products and see own orders |
| **STAFF** | Work with products, orders, returns and stock |
| **ADMIN** | Everything, including approvals, vouchers and settings |

## Response format

\`\`\`json
{
  "success": true,
  "message": "...",
  "data": { ... }
}
\`\`\`

Errors:

\`\`\`json
{
  "success": false,
  "message": "...",
  "code": "INVALID_CREDENTIALS",
  "errors": [...]
}
\`\`\`

## How to use this page

1. Call \`POST /api/auth/signin\` and copy \`accessToken\`.
2. Press **Authorize** and paste the token.
3. Open an endpoint, press **Try it out**, then **Execute**.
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
