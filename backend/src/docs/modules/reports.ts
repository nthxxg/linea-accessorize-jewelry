export const tag = {
  name: 'Reports',
  description: 'Reports and statistics for the admin site',
};

const dateRangeParams = [
  { name: 'from', in: 'query', schema: { type: 'string', format: 'date', example: '2026-01-01' } },
  { name: 'to', in: 'query', schema: { type: 'string', format: 'date', example: '2026-05-18' } },
];

export const paths = {
  '/reports/dashboard': {
    get: {
      summary: 'Get dashboard figures (Admin/Staff)',
      description: 'Revenue, number of orders and customers, and top products.',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'KPI metrics' } },
    },
  },
  '/reports/revenue': {
    get: {
      summary: 'Revenue by month (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'year', in: 'query', schema: { type: 'integer', example: 2026 } }],
      responses: { 200: { description: 'Revenue of 12 months' } },
    },
  },
  '/reports/revenue-comparison': {
    get: {
      summary: 'Compare revenue with the previous period (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'Change in percent' } },
    },
  },
  '/reports/revenue-by-category': {
    get: {
      summary: 'Revenue by category (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'Pie chart data' } },
    },
  },
  '/reports/orders-by-status': {
    get: {
      summary: 'Orders by status (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'Count theo PENDING/CONFIRMED/...' } },
    },
  },
  '/reports/products-by-status': {
    get: {
      summary: 'Products by status (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Count theo DRAFT/ACTIVE/INACTIVE' } },
    },
  },
  '/reports/products-by-category': {
    get: {
      summary: 'Products by category (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Number of products in each category' } },
    },
  },
  '/reports/top-selling': {
    get: {
      summary: 'Best-selling products (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: [
        ...dateRangeParams,
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
      ],
      responses: { 200: { description: 'Top N products' } },
    },
  },
  '/reports/customer-analytics': {
    get: {
      summary: 'Customer analysis: RFM, average order value, retention (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'Customer metrics' } },
    },
  },
  '/reports/export': {
    get: {
      summary: 'Export reports to Excel (Admin/Staff)',
      description: 'Returns an .xlsx file. Choose the parts with the query parameter `sections`.',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'sections', in: 'query', schema: { type: 'string', default: 'revenue,orders' }, description: 'Comma-separated list' },
        ...dateRangeParams,
      ],
      responses: {
        200: {
          description: 'File Excel',
          content: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: { type: 'string', format: 'binary' } } },
        },
      },
    },
  },
};
