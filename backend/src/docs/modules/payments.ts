export const tag = {
  name: 'Payments',
  description: 'VNPay sandbox payments, manual updates and reconciliation',
};

export const paths = {
  '/payments/vnpay/create-url': {
    post: {
      summary: 'Create a VNPay payment link',
      description: 'Called by the checkout page when the buyer chooses VNPay. The browser is then sent to the returned URL.',
      tags: ['Payments'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['orderId'],
              properties: {
                orderId: { type: 'string' },
                returnUrl: { type: 'string', format: 'uri', nullable: true },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: 'URL of the VNPay sandbox page',
          content: {
            'application/json': {
              example: { success: true, data: { paymentUrl: 'https://sandbox.vnpayment.vn/...' } },
            },
          },
        },
      },
    },
  },
  '/payments/vnpay/ipn': {
    get: {
      summary: 'Receive the payment result from VNPay (IPN)',
      description: 'VNPay calls this from its server when a payment ends, even if the buyer closes the tab. Only this call records the result of a payment.',
      tags: ['Payments'],
      parameters: [
        { name: 'vnp_TxnRef', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_Amount', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_ResponseCode', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_SecureHash', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Returns { RspCode: "00" } when the result is accepted' },
      },
    },
  },
  '/payments/vnpay/verify-return': {
    get: {
      summary: 'Check the VNPay return URL',
      description: 'Called by the frontend after VNPay sends the buyer back. It checks the signature and returns the status.',
      tags: ['Payments'],
      parameters: [
        { name: 'vnp_TxnRef', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_ResponseCode', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_SecureHash', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Payment status' } },
    },
  },
  '/payments/vnpay/callback': {
    get: {
      summary: 'Callback URL (same as the IPN)',
      tags: ['Payments'],
      responses: { 200: { description: 'OK' } },
    },
  },
  '/payments/{orderId}/manual': {
    put: {
      summary: 'Update a payment by hand (Admin/Staff)',
      description: 'For cash on delivery: records that the money was received.',
      tags: ['Payments'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['status'],
              properties: {
                status: { type: 'string', enum: ['PAID', 'FAILED'] },
                note: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Updated' } },
    },
  },
  '/payments/reconcile': {
    get: {
      summary: 'Reconcile payments (Admin Only)',
      description: 'Compares orders in the database with the VNPay logs and reports differences.',
      tags: ['Payments'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: { 200: { description: 'Reconciliation report' } },
    },
  },
  '/payments/{orderId}/confirm-refund': {
    put: {
      summary: 'Confirm a refund (Admin Only)',
      description: 'Changes the payment from REFUND_PENDING to REFUNDED. Use it after the money was sent back.',
      tags: ['Payments'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Confirmed' } },
    },
  },
};
