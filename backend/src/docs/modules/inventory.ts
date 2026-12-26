export const tag = {
  name: 'Inventory',
  description: 'Stock levels, stock transactions and low-stock alerts',
};

export const paths = {
  '/inventory/stats': {
    get: {
      summary: 'Get stock statistics (Admin/Staff)',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Number of products, total stock, products out of stock and low in stock' } },
    },
  },
  '/inventory': {
    get: {
      summary: 'List product stock (Admin/Staff)',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'stockLevel', in: 'query', schema: { type: 'string', enum: ['low', 'out', 'in'] } },
        { name: 'categoryId', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Trang inventory' } },
    },
    post: {
      summary: 'Create a stock transaction (import, export or adjustment) (Admin/Staff)',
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
                type: { type: 'string', enum: ['IMPORT', 'EXPORT', 'ADJUSTMENT'] },
                quantity: { type: 'integer' },
                reason: { type: 'string' },
                costPrice: { type: 'number' },
                supplierId: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Created, and the stock of the product is updated' } },
    },
  },
  '/inventory/transactions': {
    get: {
      summary: 'List stock transactions (Admin/Staff)',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'productId', in: 'query', schema: { type: 'string' } },
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['IMPORT', 'EXPORT', 'ADJUSTMENT', 'ORDER_DEDUCT', 'RETURN_ADD'] } },
      ],
      responses: { 200: { description: 'List of transactions' } },
    },
  },
  '/inventory/low-stock': {
    get: {
      summary: 'List products low in stock (Admin/Staff)',
      description: 'Returns products with stockQuantity at or below minStockLevel.',
      tags: ['Inventory'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Products low in stock' } },
    },
  },
};
