export const tag = {
  name: 'Reports',
  description: 'Báo cáo, thống kê, phân tích cho admin dashboard',
};

const dateRangeParams = [
  { name: 'from', in: 'query', schema: { type: 'string', format: 'date', example: '2026-01-01' } },
  { name: 'to', in: 'query', schema: { type: 'string', format: 'date', example: '2026-05-18' } },
];

export const paths = {
  '/reports/dashboard': {
    get: {
      summary: 'KPI tổng quan dashboard (Admin/Staff)',
      description: 'Tổng doanh thu, số đơn, số khách, top sản phẩm — dùng cho trang admin home.',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'KPI metrics' } },
    },
  },
  '/reports/revenue': {
    get: {
      summary: 'Doanh thu theo tháng (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'year', in: 'query', schema: { type: 'integer', example: 2026 } }],
      responses: { 200: { description: 'Mảng 12 tháng + revenue' } },
    },
  },
  '/reports/revenue-comparison': {
    get: {
      summary: 'So sánh doanh thu kỳ này vs kỳ trước (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'So sánh % tăng/giảm' } },
    },
  },
  '/reports/revenue-by-category': {
    get: {
      summary: 'Doanh thu theo danh mục (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'Pie chart data' } },
    },
  },
  '/reports/orders-by-status': {
    get: {
      summary: 'Phân bổ đơn theo trạng thái (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'Count theo PENDING/CONFIRMED/...' } },
    },
  },
  '/reports/products-by-status': {
    get: {
      summary: 'Phân bổ sản phẩm theo trạng thái (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Count theo DRAFT/ACTIVE/INACTIVE' } },
    },
  },
  '/reports/products-by-category': {
    get: {
      summary: 'Phân bổ sản phẩm theo danh mục (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Count product mỗi category' } },
    },
  },
  '/reports/top-selling': {
    get: {
      summary: 'Top sản phẩm bán chạy (Admin/Staff)',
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
      summary: 'Phân tích khách hàng (RFM, AOV, retention) (Admin/Staff)',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: dateRangeParams,
      responses: { 200: { description: 'Customer metrics' } },
    },
  },
  '/reports/export': {
    get: {
      summary: 'Xuất báo cáo Excel (Admin/Staff)',
      description: 'Trả về file .xlsx (exceljs). Chọn phần cần xuất qua query param `sections`.',
      tags: ['Reports'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'sections', in: 'query', schema: { type: 'string', default: 'revenue,orders' }, description: 'Danh sách cách nhau bằng dấu phẩy' },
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
