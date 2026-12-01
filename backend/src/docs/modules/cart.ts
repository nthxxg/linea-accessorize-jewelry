export const tag = {
  name: 'Cart',
  description: 'Giỏ hàng của user — chỉ user đã đăng nhập (guest dùng localStorage ở frontend)',
};

export const paths = {
  '/cart': {
    get: {
      summary: 'Lấy giỏ hàng hiện tại',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Giỏ hàng + tổng tiền',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { data: { $ref: '#/components/schemas/Cart' } },
              },
            },
          },
        },
      },
    },
    post: {
      summary: 'Thêm sản phẩm vào giỏ',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['productId', 'quantity'],
              properties: {
                productId: { type: 'string' },
                variantId: { type: 'string', nullable: true },
                quantity: { type: 'integer', minimum: 1, example: 1 },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Đã thêm. Nếu SP đã có trong giỏ, quantity sẽ được cộng dồn.' },
        400: { $ref: '#/components/responses/BadRequest' },
        404: { description: 'Sản phẩm không tồn tại hoặc đã hết hàng' },
      },
    },
    delete: {
      summary: 'Xoá toàn bộ giỏ hàng',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Đã xoá hết' } },
    },
  },
  '/cart/{productId}': {
    put: {
      summary: 'Cập nhật quantity của 1 SP trong giỏ',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['quantity'],
              properties: { quantity: { type: 'integer', minimum: 0 } },
            },
          },
        },
      },
      responses: { 200: { description: 'Cập nhật thành công (quantity=0 sẽ xoá item)' } },
    },
    delete: {
      summary: 'Xoá 1 SP khỏi giỏ',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Đã xoá' } },
    },
  },
};
