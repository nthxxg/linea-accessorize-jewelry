export const tag = {
  name: 'Product Variants',
  description: 'Product variants: one combination of material and size',
};

export const paths = {
  '/products/{productId}/variants': {
    get: {
      summary: 'List variants of a product',
      tags: ['Product Variants'],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'List of variants' } },
    },
  },
  '/products/{productId}/variants/admin': {
    get: {
      summary: 'List variants in the admin site (Admin/Staff)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'List' } },
    },
  },
  '/products/{productId}/variants/generate': {
    post: {
      summary: 'Generate variants from materials and sizes (Admin/Staff)',
      description: 'Creates one variant for each combination of the materials and sizes of the product.',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 201: { description: 'Variants created' } },
    },
  },
  '/products/{productId}/variants/{variantId}': {
    put: {
      summary: 'Update a variant (Admin/Staff)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'variantId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductVariant' } } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Delete a variant (Admin Only)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'variantId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Deleted' } },
    },
  },
  '/products/{productId}/variants/bulk': {
    delete: {
      summary: 'Delete several variants (Admin Only)',
      tags: ['Product Variants'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['variantIds'],
              properties: { variantIds: { type: 'array', items: { type: 'string' } } },
            },
          },
        },
      },
      responses: { 200: { description: 'Variants deleted' } },
    },
  },
};
