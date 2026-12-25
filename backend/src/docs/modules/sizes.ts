export const tag = {
  name: 'Sizes',
  description: 'Kích cỡ sản phẩm (vd: Size S/M/L, vòng cổ 40cm) — gắn theo từng product',
};

export const paths = {
  '/sizes': {
    get: {
      summary: 'Danh sách kích cỡ (public)',
      tags: ['Sizes'],
      parameters: [{ name: 'productId', in: 'query', required: false, schema: { type: 'string' } }],
      responses: { 200: { description: 'Danh sách kích cỡ' } },
    },
    post: {
      summary: 'Tạo kích cỡ (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/Size' }], required: ['productId', 'value'] } } } },
      responses: { 201: { description: 'Tạo thành công' } },
    },
  },
  '/sizes/{id}': {
    get: {
      summary: 'Chi tiết kích cỡ (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
    put: {
      summary: 'Cập nhật kích cỡ (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Size' } } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Xoá kích cỡ (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
};
