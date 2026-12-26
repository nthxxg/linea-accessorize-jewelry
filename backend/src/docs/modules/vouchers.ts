export const tag = {
  name: 'Vouchers',
  description: 'Vouchers: public list, check at checkout and admin management',
};

const voucherBody = {
  type: 'object',
  required: ['code', 'type', 'value', 'validFrom', 'validTo'],
  properties: {
    code: { type: 'string', example: 'SUMMER2026' },
    type: { type: 'string', enum: ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'] },
    value: { type: 'number', example: 10, description: 'Percent (0 to 100) or an amount in VND' },
    minOrderValue: { type: 'number', nullable: true },
    maxDiscount: { type: 'number', nullable: true },
    usageLimit: { type: 'integer', nullable: true },
    usageLimitPerUser: { type: 'integer', nullable: true },
    validFrom: { type: 'string', format: 'date-time' },
    validTo: { type: 'string', format: 'date-time' },
    isActive: { type: 'boolean', default: true },
    isPublic: { type: 'boolean', default: false, description: 'true: shown on the promotions page' },
    categoryIds: { type: 'array', items: { type: 'string' } },
    productIds: { type: 'array', items: { type: 'string' } },
  },
};

export const paths = {
  '/vouchers/public': {
    get: {
      summary: 'List public vouchers',
      description: 'Returns vouchers with isPublic = true that are inside their dates. Used by the promotions page.',
      tags: ['Vouchers'],
      responses: { 200: { description: 'Vouchers available now' } },
    },
  },
  '/vouchers/validate': {
    post: {
      summary: 'Check a voucher at checkout',
      description: 'Takes a code and a subtotal and returns the discount. For a signed-in user the limit per user is checked too.',
      tags: ['Vouchers'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['code', 'subtotal'],
              properties: {
                code: { type: 'string' },
                subtotal: { type: 'number' },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: 'The voucher is valid',
          content: {
            'application/json': {
              example: { success: true, data: { discountAmount: 50000, finalTotal: 1240000 } },
            },
          },
        },
        400: { description: 'The voucher is not valid, has expired, or the subtotal is below minOrderValue' },
      },
    },
  },
  '/vouchers': {
    get: {
      summary: 'List vouchers (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: { 200: { description: 'Trang voucher' } },
    },
    post: {
      summary: 'Create a voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: voucherBody } } },
      responses: { 201: { description: 'Created' } },
    },
  },
  '/vouchers/{id}': {
    get: {
      summary: 'Get a voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Details' } },
    },
    put: {
      summary: 'Update a voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: voucherBody } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Delete a voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
};
