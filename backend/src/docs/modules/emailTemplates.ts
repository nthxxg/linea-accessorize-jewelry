export const tag = {
  name: 'Email Templates',
  description: 'Quản lý template email — chỉnh subject + HTML body (variable Handlebars-like)',
};

export const paths = {
  '/email-templates': {
    get: {
      summary: 'Danh sách email template (Admin Only)',
      tags: ['Email Templates'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Danh sách template' } },
    },
  },
  '/email-templates/{slug}': {
    get: {
      summary: 'Chi tiết template theo slug (Admin Only)',
      tags: ['Email Templates'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string', example: 'order-confirmation' } }],
      responses: {
        200: {
          description: 'Template detail',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { data: { $ref: '#/components/schemas/EmailTemplate' } },
              },
            },
          },
        },
      },
    },
    put: {
      summary: 'Cập nhật template (Admin Only)',
      tags: ['Email Templates'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                subject: { type: 'string' },
                body: { type: 'string' },
                isActive: { type: 'boolean' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
  },
};
