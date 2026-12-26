export const tag = {
  name: 'Wishlist',
  description: 'Wishlist of a signed-in user',
};

export const paths = {
  '/wishlist': {
    get: {
      summary: 'Get my wishlist',
      tags: ['Wishlist'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Wishlist with product details, newest first' },
        401: { $ref: '#/components/responses/Unauthorized' },
      },
    },
  },
  '/wishlist/{productId}': {
    post: {
      summary: 'Add a product to my wishlist',
      tags: ['Wishlist'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        201: { description: 'Added' },
        400: { description: 'The product does not exist, was deleted, or is already in the wishlist' },
        401: { $ref: '#/components/responses/Unauthorized' },
      },
    },
    delete: {
      summary: 'Remove a product from my wishlist',
      tags: ['Wishlist'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Removed' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
