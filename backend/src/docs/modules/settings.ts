export const tag = {
  name: 'Settings',
  description: 'Cài đặt hệ thống dạng key-value. Các route này không validate body',
};

export const paths = {
  '/settings': {
    get: {
      summary: 'Mọi cài đặt (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Danh sách theo key' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/settings/{key}': {
    get: {
      summary: 'Một cài đặt theo key (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'key', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Cài đặt. data = null nếu key chưa có' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
    put: {
      summary: 'Tạo hoặc cập nhật cài đặt (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'key', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['value'], properties: { value: { type: 'string' } } } } } },
      responses: {
        200: { description: 'Đã lưu' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
    delete: {
      summary: 'Xoá cài đặt (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'key', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Đã xoá' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
