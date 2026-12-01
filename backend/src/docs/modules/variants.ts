export const tag = {
  name: 'Product Variants',
  description: 'Biến thể sản phẩm (kết hợp Material × Size) — nested dưới /products/:productId/variants',
};

export const paths = {
  '/products/{productId}/variants': {
    get: {
      summary: 'Danh sách variants của 1 sản phẩm (public)',
      tags: ['Product Variants'],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Danh sách variants' } },
    },
  },
  '/products/{productId}/variants/admin': {
    get: {
      summary: 'Danh sách variants cho admin (Admin/Staff)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Danh sách' } },
    },
  },
  '/products/{productId}/variants/generate': {
    post: {
      summary: 'Tự động sinh variants từ Material × Size (Admin/Staff)',
      description: 'Lấy danh sách Material và Size đã đăng ký cho product, sinh tổ hợp Cartesian, tạo variants.',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 201: { description: 'Đã sinh N variants' } },
    },
  },
  '/products/{productId}/variants/{variantId}': {
    put: {
      summary: 'Cập nhật 1 variant (Admin/Staff)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'variantId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductVariant' } } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Xoá 1 variant (Admin Only)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'variantId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
  '/products/{productId}/variants/bulk': {
    delete: {
      summary: 'Xoá hàng loạt variants (Admin Only)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['variantIds'],
              properties: { variantIds: { type: 'array', items: { type: 'string' } } },
            },
          },
        },
      },
      responses: { 200: { description: 'Đã xoá N variants' } },
    },
  },
};
