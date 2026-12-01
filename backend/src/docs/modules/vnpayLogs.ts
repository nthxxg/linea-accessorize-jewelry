export const tag = {
  name: 'VNPay Logs',
  description: 'Nhật ký giao dịch VNPay — debug + đối soát thanh toán',
};

export const paths = {
  '/vnpay-logs': {
    get: {
      summary: 'Danh sách log VNPay',
      tags: ['VNPay Logs'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'orderId', in: 'query', schema: { type: 'string' } },
        { name: 'action', in: 'query', schema: { type: 'string', enum: ['CREATE_URL', 'IPN_RECEIVED', 'IPN_VALID', 'IPN_INVALID', 'RETURN_RECEIVED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'REFUND'] } },
      ],
      responses: {
        200: {
          description: 'Danh sách log VNPay',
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
