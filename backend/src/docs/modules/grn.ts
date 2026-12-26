export const tag = {
  name: 'GRN',
  description: 'Goods receipts from suppliers. Confirming a receipt adds to the stock',
};

const grnBody = {
  type: 'object',
  required: ['supplierId', 'items'],
  properties: {
    supplierId: { type: 'string' },
    note: { type: 'string', nullable: true },
    items: {
      type: 'array',
      items: {
        type: 'object',
        required: ['productId', 'quantity', 'unitCost'],
        properties: {
          productId: { type: 'string' },
          variantId: { type: 'string', nullable: true },
          quantity: { type: 'integer', minimum: 1 },
          unitCost: { type: 'number' },
        },
      },
    },
  },
};

export const paths = {
  '/grn': {
    get: {
      summary: 'List goods receipts (Admin/Staff)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'CONFIRMED', 'REJECTED'] } },
        { name: 'supplierId', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Trang GRN' } },
    },
    post: {
      summary: 'Create a goods receipt (Admin/Staff)',
      description: 'Starts as DRAFT. The stock does not change until the receipt is confirmed.',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: grnBody } } },
      responses: { 201: { description: 'Created as DRAFT' } },
    },
  },
  '/grn/{id}': {
    get: {
      summary: 'Get a goods receipt (Admin/Staff)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'The receipt and its items' } },
    },
    put: {
      summary: 'Update a DRAFT goods receipt (Admin/Staff)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: grnBody } } },
      responses: { 200: { description: 'Updated' }, 409: { description: 'The receipt is CONFIRMED and cannot be changed' } },
    },
    delete: {
      summary: 'Delete a goods receipt (Admin Only)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
  '/grn/{id}/confirm': {
    put: {
      summary: 'Confirm a goods receipt (Admin Only)',
      description: 'Moves the receipt from DRAFT to CONFIRMED, adds the received quantities to the stock and records an IMPORT transaction.',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Confirmed' } },
    },
  },
  '/grn/{id}/reject': {
    put: {
      summary: 'Reject a goods receipt (Admin Only)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['reason'],
              properties: { reason: { type: 'string' } },
            },
          },
        },
      },
      responses: { 200: { description: 'Rejected' } },
    },
  },
  '/grn/bulk-import': {
    post: {
      summary: 'Import goods receipts from Excel (Admin Only)',
      description: 'Receipts are confirmed right after import. Admin only, because this skips the approval step.',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
          },
        },
      },
      responses: { 201: { description: 'Receipts imported and confirmed' } },
    },
  },
};
