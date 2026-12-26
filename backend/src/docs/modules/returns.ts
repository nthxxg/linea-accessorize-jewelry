export const tag = {
  name: 'Returns',
  description: 'Return requests: evidence upload, approval, rejection and refund',
};

export const paths = {
  '/returns/upload-signature': {
    get: {
      summary: 'Get a Cloudinary signature for direct upload',
      description: 'The customer uploads photos and videos straight to Cloudinary, not through the server.',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Signature + apiKey + timestamp' } },
    },
  },
  '/returns/upload-evidence': {
    post: {
      summary: 'Upload evidence through the server',
      description: 'Used when the direct upload fails. The backend forwards the files to Cloudinary.',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: {
                files: { type: 'array', items: { type: 'string', format: 'binary' }, maxItems: 5 },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'URLs of the uploaded files' } },
    },
  },
  '/returns': {
    get: {
      summary: 'List return requests (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'REFUND_PROCESSING', 'COMPLETED'] } },
      ],
      responses: { 200: { description: 'Trang return requests' } },
    },
  },
  '/returns/{id}': {
    get: {
      summary: 'Get a return request (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'The request and its status history' } },
    },
  },
  '/returns/{id}/approve': {
    put: {
      summary: 'Approve a return request (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { type: 'object', required: ['refundAmount'], properties: { refundAmount: { type: 'integer', minimum: 1 }, adminNotes: { type: 'string' } } },
          },
        },
      },
      responses: { 200: { description: 'Approved, the status is APPROVED' } },
    },
  },
  '/returns/{id}/reject': {
    put: {
      summary: 'Reject a return request (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['adminNotes'],
              properties: { adminNotes: { type: 'string', description: 'Reason, sent to the customer' } },
            },
          },
        },
      },
      responses: { 200: { description: 'Rejected' } },
    },
  },
  '/returns/{id}/refund': {
    post: {
      summary: 'Record a refund (Admin/Staff)',
      description: 'Use it after the request is APPROVED and the goods are back. The request becomes COMPLETED, the order RETURNED and the payment REFUNDED, and the goods go back into stock.',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['refundAmount', 'refundMethod'],
              properties: {
                refundAmount: { type: 'integer', minimum: 1 },
                refundMethod: { type: 'string', enum: ['ORIGINAL', 'STORE_CREDIT', 'BANK_TRANSFER'] },
                adminNotes: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Refunded, the order is RETURNED' } },
    },
  },
  '/returns/{id}/cancel': {
    put: {
      summary: 'Cancel a return request (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['adminNotes'], properties: { adminNotes: { type: 'string' } } } } } },
      responses: { 200: { description: 'The approved request becomes REJECTED and the order DELIVERED' } },
    },
  },
};
