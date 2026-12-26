export const tag = {
  name: 'Banners',
  description: 'Home page banners. These routes do not validate the body',
};

const bannerFields = {
  title: { type: 'string' },
  imageUrl: { type: 'string' },
  linkUrl: { type: 'string' },
  displayOrder: { type: 'integer', default: 0 },
  isActive: { type: 'boolean', default: true },
  startDate: { type: 'string', format: 'date-time', nullable: true },
  endDate: { type: 'string', format: 'date-time', nullable: true },
};

export const paths = {
  '/banners': {
    get: {
      summary: 'List visible banners',
      tags: ['Banners'],
      responses: {
        200: { description: 'Banners that are active and inside their dates, by displayOrder' },
      },
    },
    post: {
      summary: 'Create a banner (Admin Only)',
      tags: ['Banners'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['imageUrl'], properties: bannerFields } } } },
      responses: {
        201: { description: 'Created' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/banners/all': {
    get: {
      summary: 'List all banners (Admin Only)',
      tags: ['Banners'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Banners by displayOrder' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/banners/{id}': {
    put: {
      summary: 'Update a banner (Admin Only)',
      tags: ['Banners'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: bannerFields } } } },
      responses: {
        200: { description: 'Updated' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Delete a banner (Admin Only)',
      tags: ['Banners'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'Deleted' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
