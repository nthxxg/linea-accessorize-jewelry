export const tag = {
  name: 'Sizes',
  description: 'Sizes of a product, for example S, M, L or 40 cm',
};

export const paths = {
  '/sizes': {
    get: {
      summary: 'List sizes',
      tags: ['Sizes'],
      parameters: [{ name: 'productId', in: 'query', required: false, schema: { type: 'string' } }],
      responses: { 200: { description: 'List of sizes' } },
    },
    post: {
      summary: 'Create a size (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/Size' }], required: ['productId', 'value'] } } } },
      responses: { 201: { description: 'Created' } },
    },
  },
  '/sizes/{id}': {
    get: {
      summary: 'Get a size (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Details' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
    put: {
      summary: 'Update a size (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Size' } } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Delete a size (Admin/Staff)',
      tags: ['Sizes'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
};
