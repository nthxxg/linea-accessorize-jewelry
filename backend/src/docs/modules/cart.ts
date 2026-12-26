export const tag = {
  name: 'Cart',
  description: 'Cart of a signed-in user. The cart of a guest stays in localStorage',
};

export const paths = {
  '/cart': {
    get: {
      summary: 'Get my cart',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Cart items and total',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { data: { $ref: '#/components/schemas/Cart' } },
              },
            },
          },
        },
      },
    },
    post: {
      summary: 'Add a product to the cart',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['productId', 'quantity'],
              properties: {
                productId: { type: 'string' },
                variantId: { type: 'string', nullable: true },
                quantity: { type: 'integer', minimum: 1, example: 1 },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Added. If the product is already in the cart, the quantity is increased.' },
        400: { $ref: '#/components/responses/BadRequest' },
        404: { description: 'The product does not exist or is out of stock' },
      },
    },
    delete: {
      summary: 'Empty the cart',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Cart emptied' } },
    },
  },
  '/cart/{productId}': {
    put: {
      summary: 'Change the quantity of a cart item',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['quantity'],
              properties: { quantity: { type: 'integer', minimum: 0 } },
            },
          },
        },
      },
      responses: { 200: { description: 'Updated. A quantity of 0 removes the item' } },
    },
    delete: {
      summary: 'Remove a product from the cart',
      tags: ['Cart'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
};
