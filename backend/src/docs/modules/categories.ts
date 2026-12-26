export const tag = {
  name: 'Categories',
  description: 'Product categories. A category can have a parent and can be hidden',
};

export const paths = {
  '/categories': {
    get: {
      summary: 'List categories',
      description: 'Returns all categories, inactive ones included (isActive = false).',
      tags: ['Categories'],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Searches name and slug' },
        { name: 'sort', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'List of categories',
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
      summary: 'Create a category (Admin/Staff)',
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
        201: { description: 'Created' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/categories/tree': {
    get: {
      summary: 'Get the category tree',
      description: 'Returns categories nested under their parent, for the menu.',
      tags: ['Categories'],
      responses: {
        200: { description: 'Category tree' },
      },
    },
  },
  '/categories/{id}': {
    get: {
      summary: 'Get a category by ID',
      tags: ['Categories'],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: {
        200: { description: 'The category' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      summary: 'Update a category (Admin/Staff)',
      tags: ['Categories'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Category' } } } },
      responses: {
        200: { description: 'Updated' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Delete a category (Admin Only)',
      description: 'Refused while the category has products or sub-categories.',
      tags: ['Categories'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: {
        200: { description: 'Deleted' },
        400: { description: 'The category still has products or sub-categories' },
      },
    },
  },
};
