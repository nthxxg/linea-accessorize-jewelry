export const tag = {
  name: 'VNPay Logs',
  description: 'Log of VNPay messages, for debugging and reconciliation',
};

export const paths = {
  '/vnpay-logs': {
    get: {
      summary: 'List VNPay logs (Admin/Staff)',
      tags: ['VNPay Logs'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Searches vnpTxnRef and vnpTransactionNo' },
        { name: 'endpoint', in: 'query', schema: { type: 'string', enum: ['IPN', 'RETURN'] } },
        { name: 'action', in: 'query', schema: { type: 'string', enum: ['MARKED_PAID', 'DUPLICATE', 'AMOUNT_MISMATCH', 'INVALID_SIGNATURE', 'ORDER_NOT_FOUND', 'PAYMENT_FAILED', 'PAID_AFTER_CANCEL', 'DISPLAY_ONLY'] } },
      ],
      responses: {
        200: {
          description: 'List of VNPay logs',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { data: { type: 'array', items: { $ref: '#/components/schemas/VNPayLog' } } },
              },
            },
          },
        },
      },
    },
  },
};
