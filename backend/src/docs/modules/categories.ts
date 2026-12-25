export const tag = {
  name: 'Categories',
  description: 'Danh mục sản phẩm — phân cấp parent/child, có thể bật/tắt hiển thị',
};

export const paths = {
  '/categories': {
    get: {
      summary: 'Danh sách danh mục (public)',
      description: 'Trả về mọi danh mục, kể cả danh mục đang tắt (isActive = false).',
      tags: ['Categories'],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm theo tên và slug' },
        { name: 'sort', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Danh sách danh mục',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/Category' } },
                },
              },
            },
          },
        },
      },
    },
    post: {
      summary: 'Tạo danh mục mới (Admin/Staff)',
      tags: ['Categories'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name', 'slug'],
              properties: {
                name: { type: 'string', example: 'Vòng tay' },
                slug: { type: 'string', example: 'vong-tay' },
                description: { type: 'string', nullable: true },
                parentId: { type: 'string', nullable: true },
                imageUrl: { type: 'string', format: 'uri', nullable: true },
                isActive: { type: 'boolean', default: true },
                displayOrder: { type: 'integer', default: 0 },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Tạo thành công' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/categories/tree': {
    get: {
      summary: 'Danh mục dạng cây phân cấp (public)',
      description: 'Trả về cây danh mục lồng nhau (parent → children) — phù hợp cho menu mega.',
      tags: ['Categories'],
      responses: {
        200: { description: 'Cây danh mục' },
      },
    },
  },
  '/categories/{id}': {
    get: {
      summary: 'Chi tiết danh mục theo ID',
      tags: ['Categories'],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: {
        200: { description: 'Chi tiết danh mục' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      summary: 'Cập nhật danh mục (Admin/Staff)',
      tags: ['Categories'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Category' } } } },
      responses: {
        200: { description: 'Cập nhật thành công' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Xoá danh mục (Admin Only)',
      description: 'Xoá mềm. Không xoá được nếu còn sản phẩm gắn với category.',
      tags: ['Categories'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: {
        200: { description: 'Xoá thành công' },
        409: { description: 'Còn sản phẩm gắn với category, không thể xoá' },
      },
    },
  },
};
