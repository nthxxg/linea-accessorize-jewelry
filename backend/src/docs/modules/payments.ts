export const tag = {
  name: 'Payments',
  description: 'Thanh toán VNPay (sandbox) + manual update + reconciliation. IPN/Return URL callback từ VNPay.',
};

export const paths = {
  '/payments/vnpay/create-url': {
    post: {
      summary: 'Tạo URL thanh toán VNPay',
      description: 'Khách bấm "Thanh toán VNPay" ở checkout → frontend gọi endpoint này → nhận URL redirect.',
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
          description: 'URL VNPay sandbox để frontend redirect',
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
      summary: 'IPN từ VNPay (server-to-server callback)',
      description: 'VNPay gọi endpoint này khi thanh toán xong (kể cả khi khách đóng tab). Đây là **nguồn sự thật** để cập nhật paymentStatus.',
      tags: ['Payments'],
      parameters: [
        { name: 'vnp_TxnRef', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_Amount', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_ResponseCode', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_SecureHash', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Trả về { RspCode: "00" } nếu xử lý OK' },
      },
    },
  },
  '/payments/vnpay/verify-return': {
    get: {
      summary: 'Verify return URL từ VNPay (browser callback)',
      description: 'Khi VNPay redirect user về frontend, frontend gọi endpoint này để xác minh signature và status.',
      tags: ['Payments'],
      parameters: [
        { name: 'vnp_TxnRef', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_ResponseCode', in: 'query', schema: { type: 'string' } },
        { name: 'vnp_SecureHash', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Trạng thái thanh toán' } },
    },
  },
  '/payments/vnpay/callback': {
    get: {
      summary: 'Callback URL (alias của IPN)',
      tags: ['Payments'],
      responses: { 200: { description: 'OK' } },
    },
  },
  '/payments/{orderId}/manual': {
    put: {
      summary: 'Manual update payment (Admin/Staff)',
      description: 'Dùng cho COD — admin xác nhận đã nhận tiền khi giao hàng.',
      tags: ['Payments'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['paymentStatus'],
              properties: {
                paymentStatus: { type: 'string', enum: ['PAID', 'FAILED'] },
                note: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Đã cập nhật' } },
    },
  },
  '/payments/reconcile': {
    get: {
      summary: 'Đối soát thanh toán (Admin Only)',
      description: 'So sánh order trong DB với log VNPay để phát hiện discrepancy.',
      tags: ['Payments'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: { 200: { description: 'Báo cáo đối soát' } },
    },
  },
  '/payments/{orderId}/confirm-refund': {
    put: {
      summary: 'Xác nhận hoàn tiền (Admin Only)',
      description: 'Đặt paymentStatus=REFUNDED + ghi log VNPay refund. Dùng sau khi đã hoàn tiền thực tế qua VNPay portal.',
      tags: ['Payments'],
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Đã xác nhận' } },
    },
  },
};
