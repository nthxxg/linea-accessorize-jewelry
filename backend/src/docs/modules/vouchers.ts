export const tag = {
  name: 'Vouchers',
  description: 'Mã giảm giá — public listing (isPublic=true), validate ở checkout, admin CRUD',
};

const voucherBody = {
  type: 'object',
  required: ['code', 'type', 'value', 'validFrom', 'validTo'],
  properties: {
    code: { type: 'string', example: 'SUMMER2026' },
    type: { type: 'string', enum: ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'] },
    value: { type: 'number', example: 10, description: 'Percent (0-100) hoặc số tiền VND' },
    minOrderValue: { type: 'number', nullable: true },
    maxDiscount: { type: 'number', nullable: true },
    usageLimit: { type: 'integer', nullable: true },
    usageLimitPerUser: { type: 'integer', nullable: true },
    validFrom: { type: 'string', format: 'date-time' },
    validTo: { type: 'string', format: 'date-time' },
    isActive: { type: 'boolean', default: true },
    isPublic: { type: 'boolean', default: false, description: 'true = hiển thị trong trang Khuyến mãi' },
    categoryIds: { type: 'array', items: { type: 'string' } },
    productIds: { type: 'array', items: { type: 'string' } },
  },
};

export const paths = {
  '/vouchers/public': {
    get: {
      summary: 'Danh sách voucher public (public)',
      description: 'Chỉ trả về voucher isPublic=true và đang trong validFrom..validTo. Dùng cho trang "Khuyến mãi" trên storefront.',
      tags: ['Vouchers'],
      responses: { 200: { description: 'Danh sách voucher đang khuyến mãi' } },
    },
  },
  '/vouchers/validate': {
    post: {
      summary: 'Kiểm tra mã giảm giá ở checkout',
      description: 'Nhập mã + subtotal → trả về số tiền giảm. Validate cả usageLimit + usageLimitPerUser nếu đã đăng nhập.',
      tags: ['Vouchers'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['code', 'subtotal'],
              properties: {
                code: { type: 'string' },
                subtotal: { type: 'number' },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: 'Voucher hợp lệ',
          content: {
            'application/json': {
              example: { success: true, data: { discountAmount: 50000, finalTotal: 1240000 } },
            },
          },
        },
        400: { description: 'Voucher không hợp lệ / hết hạn / không đủ minOrderValue' },
      },
    },
  },
  '/vouchers': {
    get: {
      summary: 'Danh sách voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: { 200: { description: 'Trang voucher' } },
    },
    post: {
      summary: 'Tạo voucher mới (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: voucherBody } } },
      responses: { 201: { description: 'Tạo thành công' } },
    },
  },
  '/vouchers/{id}': {
    get: {
      summary: 'Chi tiết voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết' } },
    },
    put: {
      summary: 'Cập nhật voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: voucherBody } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Xoá voucher (Admin Only)',
      tags: ['Vouchers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
};
