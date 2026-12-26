export const tag = {
  name: 'Products',
  description: 'Products: public pages, admin management and image upload',
};

const productListQuery = [
  { $ref: '#/components/parameters/PageParam' },
  { $ref: '#/components/parameters/LimitParam' },
  { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Searches name and description' },
  { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest', 'price_asc', 'price_desc', 'best_selling', 'discount', 'name_asc', 'name_desc'] } },
  { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
  { name: 'categoryId', in: 'query', schema: { type: 'string' } },
  { name: 'minPrice', in: 'query', schema: { type: 'number' } },
  { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
  { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE'] } },
  { name: 'isFeatured', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
  { name: 'material', in: 'query', schema: { type: 'string' } },
  { name: 'onSale', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
];

export const paths = {
  '/products/autocomplete': {
    get: {
      summary: 'Suggest products while typing',
      tags: ['Products'],
      parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Up to 8 matching products' } },
    },
  },
  '/products': {
    get: {
      summary: 'List products in the shop',
      description: 'Returns ACTIVE products in active categories, with filters, sorting and pages.',
      tags: ['Products'],
      parameters: productListQuery,
      responses: {
        200: {
          description: 'One page of products with page information',
          content: {
            'application/json': {
              example: {
                success: true,
                data: {
                  products: [{ id: 'clxx', name: 'Vòng tay bạc 925', price: 1290000 }],
                  pagination: { page: 1, limit: 12, total: 50, totalPages: 5 },
                },
              },
            },
          },
        },
      },
    },
    post: {
      summary: 'Create a product (Admin/Staff)',
      description: 'Multipart form data: images in `images[]`, other values in text fields.',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['name', 'slug', 'categoryId', 'price'],
              properties: {
                name: { type: 'string' },
                slug: { type: 'string' },
                description: { type: 'string' },
                categoryId: { type: 'string' },
                price: { type: 'number' },
                discountPrice: { type: 'number' },
                stockQuantity: { type: 'integer' },
                status: { type: 'string', enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE'] },
                isFeatured: { type: 'boolean' },
                materials: { type: 'string', description: 'JSON string of MaterialInput[]' },
                sizes: { type: 'string', description: 'JSON string of SizeInput[]' },
                images: { type: 'array', items: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Created' }, 400: { $ref: '#/components/responses/BadRequest' } },
    },
  },
  '/products/slug/{slug}': {
    get: {
      summary: 'Get a product by slug',
      description: 'Used by the product page. Returns 404 when the category is hidden.',
      tags: ['Products'],
      parameters: [{ $ref: '#/components/parameters/SlugParam' }],
      responses: { 200: { description: 'The product' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
  },
  '/products/by-id/{id}': {
    get: {
      summary: 'Get a product by ID (cart and wishlist)',
      description: 'Does not check category.isActive, so a cart keeps its items when an admin hides a category.',
      tags: ['Products'],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'The product' } },
    },
  },
  '/products/related/{slug}': {
    get: {
      summary: 'List related products',
      description: 'Returns 4 to 8 products of the same category, without the current one.',
      tags: ['Products'],
      parameters: [{ $ref: '#/components/parameters/SlugParam' }],
      responses: { 200: { description: 'Related products' } },
    },
  },
  '/products/admin': {
    get: {
      summary: 'List products in the admin site (Admin/Staff)',
      description: 'Includes DRAFT and INACTIVE products, and products in hidden categories.',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: productListQuery,
      responses: { 200: { description: 'One page of products for the admin site' } },
    },
  },
  '/products/images/upload': {
    post: {
      summary: 'Upload a product image (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: { file: { type: 'string', format: 'binary' } },
            },
          },
        },
      },
      responses: { 200: { description: 'URL of the image on Cloudinary' } },
    },
  },
  '/products/images': {
    delete: {
      summary: 'Delete a product image (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['publicId'],
              properties: { publicId: { type: 'string' } },
            },
          },
        },
      },
      responses: { 200: { description: 'Deleted' } },
    },
  },
  '/products/bulk-status': {
    patch: {
      summary: 'Change the status of several products (Admin Only)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['productIds', 'status'],
              properties: {
                productIds: { type: 'array', items: { type: 'string' }, minItems: 1 },
                status: { type: 'string', enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE'] },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Products updated' } },
    },
  },
  '/products/{id}': {
    get: {
      summary: 'Get a product by ID (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Details' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
    put: {
      summary: 'Update a product (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object' } } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Delete a product (Admin Only)',
      description: 'Sets the status to DELETED. The product stays in past orders.',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
};
