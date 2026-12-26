export const tag = {
  name: 'Reviews',
  description: 'Product reviews, 1 to 5 stars',
};

const reviewFields = {
  rating: { type: 'integer', minimum: 1, maximum: 5 },
  comment: { type: 'string' },
  images: { type: 'array', items: { type: 'string', format: 'uri' } },
};

export const paths = {
  '/reviews/product/{productId}': {
    get: {
      summary: 'List reviews of a product',
      tags: ['Reviews'],
      parameters: [
        { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'minRating', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 5 } },
        { name: 'maxRating', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 5 } },
      ],
      responses: {
        200: { description: 'One page of reviews with averageRating and totalReviews' },
      },
    },
  },
  '/reviews': {
    get: {
      summary: 'List all reviews (Admin/Staff)',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'productId', in: 'query', schema: { type: 'string' } },
        { name: 'userId', in: 'query', schema: { type: 'string' } },
        { name: 'minRating', in: 'query', schema: { type: 'integer' } },
        { name: 'maxRating', in: 'query', schema: { type: 'integer' } },
        { name: 'reported', in: 'query', schema: { type: 'string', enum: ['true'] }, description: 'true: only reviews that were reported and not dismissed' },
      ],
      responses: {
        200: { description: 'One page of reviews' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      summary: 'Create a review',
      description: 'One review per user and product. isVerifiedPurchase is true when the user has a DELIVERED order with the product.',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['productId', 'rating'], properties: { productId: { type: 'string' }, ...reviewFields } } } } },
      responses: {
        201: { description: 'Created' },
        400: { description: 'Invalid data, or the user already reviewed this product' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/reviews/{id}': {
    put: {
      summary: 'Update my review',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: reviewFields } } } },
      responses: {
        200: { description: 'Updated' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: 'The review belongs to someone else' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Delete a review',
      description: 'Users delete their own reviews. An admin can delete any review.',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'Deleted' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: 'Not the author and not an admin' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/reviews/{id}/report': {
    post: {
      summary: 'Report a review',
      description: 'This route does not validate the body.',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['reason'], properties: { reason: { type: 'string' }, details: { type: 'string' } } } } } },
      responses: {
        200: { description: 'Reported' },
        400: { description: 'The review was already reported' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/reviews/{id}/dismiss-report': {
    put: {
      summary: 'Dismiss a review report (Admin Only)',
      tags: ['Reviews'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'Dismissed' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
