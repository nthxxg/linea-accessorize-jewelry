export const tag = {
  name: 'Reviews',
  description: 'Đánh giá sản phẩm (1-5 sao)',
};

const reviewFields = {
  rating: { type: 'integer', minimum: 1, maximum: 5 },
  comment: { type: 'string' },
  images: { type: 'array', items: { type: 'string', format: 'uri' } },
};

export const paths = {
  '/reviews/product/{productId}': {
    get: {
      summary: 'Đánh giá của một sản phẩm (public)',
      tags: ['Reviews'],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'minRating', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 5 } },
        { name: 'maxRating', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 5 } },
      ],
      responses: {
        200: { description: 'Trang đánh giá kèm summary: averageRating, totalReviews' },
      },
    },
  },
  '/reviews': {
    get: {
      summary: 'Danh sách mọi đánh giá (Admin/Staff)',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'productId', in: 'query', schema: { type: 'string' } },
        { name: 'userId', in: 'query', schema: { type: 'string' } },
        { name: 'minRating', in: 'query', schema: { type: 'integer' } },
        { name: 'maxRating', in: 'query', schema: { type: 'integer' } },
        { name: 'reported', in: 'query', schema: { type: 'string', enum: ['true'] }, description: 'true: chỉ đánh giá bị báo cáo và chưa bỏ qua' },
      ],
      responses: {
        200: { description: 'Trang đánh giá' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      summary: 'Tạo đánh giá',
      description: 'Mỗi người dùng đánh giá một sản phẩm một lần. isVerifiedPurchase = true khi người dùng có đơn DELIVERED chứa sản phẩm.',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['productId', 'rating'], properties: { productId: { type: 'string' }, ...reviewFields } } } } },
      responses: {
        201: { description: 'Đã tạo' },
        400: { description: 'Dữ liệu không hợp lệ, hoặc đã đánh giá sản phẩm này' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/reviews/{id}': {
    put: {
      summary: 'Sửa đánh giá của mình',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: reviewFields } } } },
      responses: {
        200: { description: 'Đã cập nhật' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: 'Không phải đánh giá của mình' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Xoá đánh giá',
      description: 'Người viết xoá đánh giá của mình. ADMIN xoá được mọi đánh giá.',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'Đã xoá' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: 'Không phải người viết và không phải ADMIN' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/reviews/{id}/report': {
    post: {
      summary: 'Báo cáo đánh giá',
      description: 'Route này không validate body.',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['reason'], properties: { reason: { type: 'string' }, details: { type: 'string' } } } } } },
      responses: {
        200: { description: 'Đã báo cáo' },
        400: { description: 'Đánh giá đã bị báo cáo trước đó' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/reviews/{id}/dismiss-report': {
    put: {
      summary: 'Bỏ qua báo cáo đánh giá (Admin Only)',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'Đã bỏ qua' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
