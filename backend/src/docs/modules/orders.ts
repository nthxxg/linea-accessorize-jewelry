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
              required: ['items', 'shippingAddress', 'paymentMethod'],
              properties: {
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      productId: { type: 'string' },
                      variantId: { type: 'string', nullable: true },
                      quantity: { type: 'integer', minimum: 1 },
                    },
                  },
                },
                shippingAddress: {
                  type: 'object',
                  properties: {
                    fullName: { type: 'string' },
                    phone: { type: 'string' },
                    addressLine1: { type: 'string' },
                    ward: { type: 'string' },
                    district: { type: 'string' },
                    city: { type: 'string' },
                  },
                },
                paymentMethod: { type: 'string', enum: ['COD', 'VNPAY'] },
                voucherCode: { type: 'string', nullable: true },
                guestEmail: { type: 'string', nullable: true, description: 'Bắt buộc nếu là guest' },
                note: { type: 'string', nullable: true },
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
                data: { orderId: 'clxx', orderNumber: 'LIN-2026-00123', total: 1290000, paymentStatus: 'PENDING' },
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
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'PROCESSING', 'COMPLETED', 'CANCELLED', 'REFUNDED'] } },
        { name: 'paymentStatus', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm theo orderNumber/email/phone' },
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
      summary: 'Khách tự huỷ đơn (chỉ khi PENDING)',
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
              properties: { reason: { type: 'string', minLength: 5 } },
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
                evidenceUrls: { type: 'array', items: { type: 'string', format: 'uri' } },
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
      description: 'Chuyển: PENDING → CONFIRMED → PROCESSING → COMPLETED. Cuối flow gửi email thông báo cho khách.',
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
              properties: { status: { type: 'string', enum: ['CONFIRMED', 'PROCESSING', 'COMPLETED'] } },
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
              required: ['reason'],
              properties: { reason: { type: 'string' } },
            },
          },
        },
      },
      responses: { 200: { description: 'Đã huỷ' } },
    },
  },
};
