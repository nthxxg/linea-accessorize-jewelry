export const tag = {
  name: 'Inventory',
  description: 'Quản lý tồn kho — stats, transactions (nhập/xuất/điều chỉnh), cảnh báo low-stock',
};

export const paths = {
  '/inventory/stats': {
    get: {
      summary: 'Thống kê tồn kho tổng quan',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Tổng SP, tổng tồn kho, SP hết hàng, SP low-stock' } },
    },
  },
  '/inventory': {
    get: {
      summary: 'Danh sách tồn kho sản phẩm',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'lowStockOnly', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: { 200: { description: 'Trang inventory' } },
    },
    post: {
      summary: 'Tạo giao dịch tồn kho (nhập/xuất/điều chỉnh)',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['productId', 'type', 'quantity'],
              properties: {
                productId: { type: 'string' },
                variantId: { type: 'string', nullable: true },
                type: { type: 'string', enum: ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'] },
                quantity: { type: 'integer' },
                note: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Tạo thành công, stockQuantity của SP được cập nhật' } },
    },
  },
  '/inventory/transactions': {
    get: {
      summary: 'Lịch sử giao dịch tồn kho',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'productId', in: 'query', schema: { type: 'string' } },
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'] } },
      ],
      responses: { 200: { description: 'Danh sách giao dịch' } },
    },
  },
  '/inventory/low-stock': {
    get: {
      summary: 'Sản phẩm sắp hết hàng',
      description: 'Trả về SP có stockQuantity ≤ minStockLevel. Dùng cho cảnh báo dashboard.',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Danh sách SP low-stock' } },
    },
  },
};
