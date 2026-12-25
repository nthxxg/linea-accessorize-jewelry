export const tag = {
  name: 'Wishlist',
  description: 'Danh sách yêu thích của người dùng đã đăng nhập',
};

export const paths = {
  '/wishlist': {
    get: {
      summary: 'Danh sách yêu thích của tôi',
      tags: ['Wishlist'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Danh sách, mới nhất trước, kèm thông tin sản phẩm' },
        401: { $ref: '#/components/responses/Unauthorized' },
      },
    },
  },
  '/wishlist/{productId}': {
    post: {
      summary: 'Thêm sản phẩm vào danh sách yêu thích',
      tags: ['Wishlist'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        201: { description: 'Đã thêm' },
        400: { description: 'Sản phẩm không tồn tại, đã xoá, hoặc đã có trong danh sách' },
        401: { $ref: '#/components/responses/Unauthorized' },
      },
    },
    delete: {
      summary: 'Bỏ sản phẩm khỏi danh sách yêu thích',
      tags: ['Wishlist'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Đã bỏ' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
