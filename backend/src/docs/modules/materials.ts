export const tag = {
  name: 'Materials',
  description: 'Chất liệu sản phẩm (vd: Bạc 925, Vàng 14k) — gắn theo từng product',
};

export const paths = {
  '/materials/distinct': {
    get: {
      summary: 'Danh sách chất liệu unique (public)',
      description: 'Trả về list các chất liệu khác nhau đang được dùng — phù hợp cho filter UI.',
      tags: ['Materials'],
      responses: { 200: { description: 'List materials unique' } },
    },
  },
  '/materials': {
    get: {
      summary: 'Danh sách chất liệu (public)',
      tags: ['Materials'],
      parameters: [
        { name: 'productId', in: 'query', required: false, schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Danh sách' } },
    },
    post: {
      summary: 'Tạo chất liệu (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/Material' }], required: ['productId', 'value', 'label'] } } } },
      responses: { 201: { description: 'Tạo thành công' } },
    },
  },
  '/materials/{id}': {
    get: {
      summary: 'Chi tiết chất liệu (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
    put: {
      summary: 'Cập nhật chất liệu (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Material' } } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Xoá chất liệu (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
};
