export const tag = {
  name: 'VNPay Logs',
  description: 'Nhật ký giao dịch VNPay — debug + đối soát thanh toán',
};

export const paths = {
  '/vnpay-logs': {
    get: {
      summary: 'Danh sách log VNPay (Admin/Staff)',
      tags: ['VNPay Logs'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm theo vnpTxnRef, vnpTransactionNo' },
        { name: 'endpoint', in: 'query', schema: { type: 'string', enum: ['IPN', 'RETURN'] } },
        { name: 'action', in: 'query', schema: { type: 'string', enum: ['MARKED_PAID', 'DUPLICATE', 'AMOUNT_MISMATCH', 'INVALID_SIGNATURE', 'ORDER_NOT_FOUND', 'PAYMENT_FAILED', 'PAID_AFTER_CANCEL', 'DISPLAY_ONLY'] } },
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
