export const tag = {
  name: 'Materials',
  description: 'Materials of a product, for example silver 925 or 14k gold',
};

export const paths = {
  '/materials/distinct': {
    get: {
      summary: 'List distinct materials',
      description: 'Returns each material in use once, for the filter.',
      tags: ['Materials'],
      responses: { 200: { description: 'List materials unique' } },
    },
  },
  '/materials': {
    get: {
      summary: 'List materials',
      tags: ['Materials'],
      parameters: [
        { name: 'productId', in: 'query', required: false, schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'List' } },
    },
    post: {
      summary: 'Create a material (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/Material' }], required: ['productId', 'value', 'label'] } } } },
      responses: { 201: { description: 'Created' } },
    },
  },
  '/materials/{id}': {
    get: {
      summary: 'Get a material (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Details' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
    put: {
      summary: 'Update a material (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Material' } } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Delete a material (Admin/Staff)',
      tags: ['Materials'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
};
