export const tag = {
  name: 'Orders',
  description: 'Đơn hàng — tạo, xem, huỷ, đổi trả. Hỗ trợ cả guest checkout và authenticated checkout',
};

export const paths = {
  '/orders': {
    post: {
      summary: 'Tạo đơn hàng (Authenticated hoặc Guest)',
      description: 'Endpoint chính của flow checkout. Trừ tồn kho ngay khi tạo. Hỗ trợ guest qua optionalAuth.',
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
                guestEmail: { type: 'string', format: 'email', description: 'Bắt buộc nếu là guest' },
                notes: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: 'Đơn hàng được tạo (status=PENDING)',
          content: {
            'application/json': {
              example: {
                success: true,
                data: { id: 'clxx', orderCode: 'ORD-20261225-001', status: 'PENDING', totalAmount: '1290000' },
              },
            },
          },
        },
        400: { description: 'Voucher không hợp lệ, hoặc SP không đủ tồn kho' },
      },
    },
    get: {
      summary: 'Danh sách đơn hàng (Admin/Staff)',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'PACKAGING', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'] } },
        { name: 'userId', in: 'query', schema: { type: 'string' } },
        { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm theo mã đơn và tên người nhận' },
      ],
      responses: { 200: { description: 'Trang đơn hàng' } },
    },
  },
  '/orders/me': {
    get: {
      summary: 'Đơn hàng của tôi',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/PageParam' }, { $ref: '#/components/parameters/LimitParam' }],
      responses: { 200: { description: 'Danh sách đơn' } },
    },
  },
  '/orders/me/{id}': {
    get: {
      summary: 'Chi tiết đơn hàng của tôi',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
  },
  '/orders/me/{id}/cancel': {
    put: {
      summary: 'Khách tự huỷ đơn (khi PENDING, CONFIRMED hoặc PACKAGING)',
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
      responses: { 200: { description: 'Đã huỷ, tồn kho được hoàn lại' }, 409: { description: 'Đơn không ở trạng thái cho phép huỷ' } },
    },
  },
  '/orders/me/{id}/return': {
    post: {
      summary: 'Khách yêu cầu đổi trả',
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
      responses: { 201: { description: 'Đã tạo yêu cầu đổi trả' } },
    },
  },
  '/orders/{id}': {
    get: {
      summary: 'Chi tiết đơn hàng (Admin/Staff)',
      tags: ['Orders'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết đơn' } },
    },
  },
  '/orders/{id}/status': {
    put: {
      summary: 'Cập nhật trạng thái đơn (Admin/Staff)',
      description: 'Chuyển: PENDING → CONFIRMED → PACKAGING → SHIPPING → DELIVERED, từng bước một. DELIVERED đặt thanh toán thành PAID và gửi email cho khách có tài khoản.',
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
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
  },
  '/orders/{id}/cancel': {
    put: {
      summary: 'Admin huỷ đơn (Admin Only)',
      description: 'Admin huỷ với lý do — hoàn tồn kho, gửi email.',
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
      responses: { 200: { description: 'Đã huỷ' } },
    },
  },
};
