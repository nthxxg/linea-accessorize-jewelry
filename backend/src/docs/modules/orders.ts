export const tag = {
  name: 'Orders',
  description: 'Create, view and cancel orders, and request a return. Guests can order too',
};

export const paths = {
  '/orders': {
    post: {
      summary: 'Create an order (signed in or guest)',
      description: 'Used by the checkout page. The stock is reduced at once. Guests can call it without a token.',
      tags: ['Orders'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['items', 'paymentMethod', 'recipientName', 'recipientPhone', 'shippingProvince', 'shippingDistrict', 'shippingWard', 'shippingAddress'],
              properties: {
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      productId: { type: 'string' },
                      variantId: { type: 'string' },
                      quantity: { type: 'integer', minimum: 1 },
                    },
                  },
                },
                recipientName: { type: 'string' },
                recipientPhone: { type: 'string' },
                shippingProvince: { type: 'string' },
                shippingDistrict: { type: 'string' },
                shippingWard: { type: 'string' },
                shippingAddress: { type: 'string' },
                paymentMethod: { type: 'string', enum: ['COD', 'VNPAY', 'BANK_TRANSFER'] },
                voucherCode: { type: 'string' },
                guestEmail: { type: 'string', format: 'email', description: 'Required for a guest' },
                notes: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: 'Order created with status PENDING',
          content: {
            'application/json': {
              example: {
                success: true,
                data: { id: 'clxx', orderCode: 'ORD-20261225-001', status: 'PENDING', totalAmount: '1290000' },
              },
            },
          },
        },
        400: { description: 'The voucher is not valid, or there is not enough stock' },
      },
    },
    get: {
      summary: 'List orders (Admin/Staff)',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'PACKAGING', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'] } },
        { name: 'userId', in: 'query', schema: { type: 'string' } },
        { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Searches order code and recipient name' },
      ],
      responses: { 200: { description: 'One page of orders' } },
    },
  },
  '/orders/me': {
    get: {
      summary: 'List my orders',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/PageParam' }, { $ref: '#/components/parameters/LimitParam' }],
      responses: { 200: { description: 'List of orders' } },
    },
  },
  '/orders/me/{id}': {
    get: {
      summary: 'Get one of my orders',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Details' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
  },
  '/orders/me/{id}/cancel': {
    put: {
      summary: 'Cancel my order (while PENDING, CONFIRMED or PACKAGING)',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['reason'],
              properties: { reason: { type: 'string', minLength: 1, maxLength: 300 } },
            },
          },
        },
      },
      responses: { 200: { description: 'Cancelled, the stock is given back' }, 409: { description: 'The order can no longer be cancelled' } },
    },
  },
  '/orders/me/{id}/return': {
    post: {
      summary: 'Request a return',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['reason'],
              properties: {
                reason: { type: 'string' },
                evidence: { type: 'array', items: { type: 'string', format: 'uri' } },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Return request created' } },
    },
  },
  '/orders/{id}': {
    get: {
      summary: 'Get an order (Admin/Staff)',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'The order' } },
    },
  },
  '/orders/{id}/status': {
    put: {
      summary: 'Update the order status (Admin/Staff)',
      description: 'One step at a time: PENDING, CONFIRMED, PACKAGING, SHIPPING, DELIVERED. DELIVERED sets the payment to PAID and sends an email to a customer with an account.',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['status'],
              properties: {
                status: { type: 'string', enum: ['CONFIRMED', 'PACKAGING', 'SHIPPING', 'DELIVERED'] },
                note: { type: 'string' },
                trackingNumber: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Updated' } },
    },
  },
  '/orders/{id}/cancel': {
    put: {
      summary: 'Cancel an order (Admin Only)',
      description: 'Cancels with a reason, gives the stock back and sends an email.',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: { reason: { type: 'string', maxLength: 300 } },
            },
          },
        },
      },
      responses: { 200: { description: 'Cancelled' } },
    },
  },
};
