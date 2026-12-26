export const tag = {
  name: 'Email Templates',
  description: 'Email templates: subject and HTML body with variables',
};

export const paths = {
  '/email-templates': {
    get: {
      summary: 'List email templates (Admin Only)',
      tags: ['Email Templates'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'List of templates' } },
    },
  },
  '/email-templates/{slug}': {
    get: {
      summary: 'Get a template by slug (Admin Only)',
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
      summary: 'Update a template (Admin Only)',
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
      responses: { 200: { description: 'Updated' } },
    },
  },
};
