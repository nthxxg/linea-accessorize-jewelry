/**
 * OpenAPI Components — Schemas, Responses, Parameters, Security
 *
 * Trung tâm chứa các schema dùng chung (User, Product, Order, ...) và
 * response chuẩn để các path file tham chiếu bằng $ref. Mục đích: tránh
 * trùng lặp, đồng nhất shape, dễ bảo trì.
 */

export const securitySchemes = {
  bearerAuth: {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'JWT access token (lấy từ POST /api/auth/signin)',
  },
} as const;

// ─── Response wrappers ──────────────────────────────────────────────────
export const responseSchemas = {
  ApiSuccess: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      message: { type: 'string', example: 'Thao tác thành công' },
      data: {},
    },
  },
  ApiError: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      message: { type: 'string', example: 'Lỗi xảy ra' },
      errorCode: { type: 'string', example: 'VALIDATION_ERROR' },
      errors: { type: 'array', items: { type: 'object' }, nullable: true },
    },
  },
  PaginationMeta: {
    type: 'object',
    properties: {
      page: { type: 'integer', example: 1 },
      limit: { type: 'integer', example: 10 },
      total: { type: 'integer', example: 142 },
      totalPages: { type: 'integer', example: 15 },
    },
  },
} as const;

// ─── Entity schemas ─────────────────────────────────────────────────────
export const entitySchemas = {
  User: {
    type: 'object',
    properties: {
      id: { type: 'string', example: 'clxx1234abcd' },
      email: { type: 'string', format: 'email', example: 'customer@linea.local' },
      username: { type: 'string', example: 'customer1' },
      firstName: { type: 'string', example: 'Thông' },
      lastName: { type: 'string', example: 'Đạt' },
      phone: { type: 'string', nullable: true, example: '0901234567' },
      avatarUrl: { type: 'string', nullable: true, example: 'https://res.cloudinary.com/.../avatar.jpg' },
      role: { type: 'string', enum: ['CUSTOMER', 'STAFF', 'ADMIN'], example: 'CUSTOMER' },
      isActive: { type: 'boolean', example: true },
      isEmailVerified: { type: 'boolean', example: true },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  Category: {
    type: 'object',
    properties: {
      id: { type: 'string', example: 'clxx1234' },
      name: { type: 'string', example: 'Vòng tay' },
      slug: { type: 'string', example: 'vong-tay' },
      description: { type: 'string', nullable: true },
      parentId: { type: 'string', nullable: true },
      imageUrl: { type: 'string', nullable: true },
      isActive: { type: 'boolean', example: true },
      displayOrder: { type: 'integer', example: 1 },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  Product: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string', example: 'Vòng tay bạc 925 mặt đá' },
      slug: { type: 'string', example: 'vong-tay-bac-925-mat-da' },
      description: { type: 'string', nullable: true },
      shortDescription: { type: 'string', nullable: true },
      categoryId: { type: 'string' },
      category: { $ref: '#/components/schemas/Category' },
      price: { type: 'number', example: 1290000 },
      discountPrice: { type: 'number', nullable: true, example: 990000 },
      costPrice: { type: 'number', nullable: true },
      sku: { type: 'string', nullable: true, example: 'LIN-VT-001' },
      barcode: { type: 'string', nullable: true },
      stockQuantity: { type: 'integer', example: 50 },
      minStockLevel: { type: 'integer', example: 5 },
      weight: { type: 'number', nullable: true, example: 12.5 },
      status: { type: 'string', enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE', 'DELETED'] },
      isFeatured: { type: 'boolean' },
      hasVariants: { type: 'boolean' },
      averageRating: { type: 'number', nullable: true, example: 4.5 },
      reviewCount: { type: 'integer', example: 12 },
      images: { type: 'array', items: { $ref: '#/components/schemas/ProductImage' } },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  ProductImage: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      url: { type: 'string', format: 'uri' },
      publicId: { type: 'string', nullable: true },
      altText: { type: 'string', nullable: true },
      isPrimary: { type: 'boolean' },
      displayOrder: { type: 'integer' },
      materialId: { type: 'string', nullable: true },
    },
  },
  ProductVariant: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      productId: { type: 'string' },
      sku: { type: 'string' },
      price: { type: 'number' },
      discountPrice: { type: 'number', nullable: true },
      stockQuantity: { type: 'integer' },
      materialId: { type: 'string', nullable: true },
      sizeId: { type: 'string', nullable: true },
    },
  },
  Material: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      productId: { type: 'string' },
      name: { type: 'string', example: 'Bạc 925' },
      hexCode: { type: 'string', nullable: true, example: '#C0C0C0' },
    },
  },
  Size: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      productId: { type: 'string' },
      name: { type: 'string', example: 'Size M' },
      displayOrder: { type: 'integer' },
    },
  },
  Address: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      fullName: { type: 'string', example: 'Nguyễn Văn A' },
      phone: { type: 'string', example: '0901234567' },
      addressLine1: { type: 'string', example: '123 Nguyễn Huệ' },
      addressLine2: { type: 'string', nullable: true },
      ward: { type: 'string', example: 'Phường Bến Nghé' },
      district: { type: 'string', example: 'Quận 1' },
      city: { type: 'string', example: 'TP. Hồ Chí Minh' },
      isDefault: { type: 'boolean' },
    },
  },
  CartItem: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      productId: { type: 'string' },
      product: { $ref: '#/components/schemas/Product' },
      variantId: { type: 'string', nullable: true },
      quantity: { type: 'integer', example: 2 },
      priceAtAddition: { type: 'number' },
    },
  },
  Cart: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      items: { type: 'array', items: { $ref: '#/components/schemas/CartItem' } },
      subtotal: { type: 'number' },
      totalItems: { type: 'integer' },
    },
  },
  Order: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      orderNumber: { type: 'string', example: 'LIN-2026-00123' },
      userId: { type: 'string', nullable: true },
      guestEmail: { type: 'string', nullable: true },
      status: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'PROCESSING', 'COMPLETED', 'CANCELLED', 'REFUNDED'] },
      paymentStatus: { type: 'string', enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'REFUND_PENDING'] },
      paymentMethod: { type: 'string', enum: ['COD', 'VNPAY'] },
      subtotal: { type: 'number' },
      shippingFee: { type: 'number' },
      discountAmount: { type: 'number' },
      total: { type: 'number' },
      voucherCode: { type: 'string', nullable: true },
      shippingAddress: { type: 'object' },
      items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  OrderItem: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      productId: { type: 'string' },
      productSlug: { type: 'string' },
      productName: { type: 'string' },
      variantId: { type: 'string', nullable: true },
      quantity: { type: 'integer' },
      unitPrice: { type: 'number' },
      subtotal: { type: 'number' },
    },
  },
  Voucher: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      code: { type: 'string', example: 'SUMMER2026' },
      type: { type: 'string', enum: ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'] },
      value: { type: 'number', example: 10 },
      minOrderValue: { type: 'number', nullable: true },
      maxDiscount: { type: 'number', nullable: true },
      usageLimit: { type: 'integer', nullable: true },
      usageLimitPerUser: { type: 'integer', nullable: true },
      usedCount: { type: 'integer' },
      validFrom: { type: 'string', format: 'date-time' },
      validTo: { type: 'string', format: 'date-time' },
      isActive: { type: 'boolean' },
      isPublic: { type: 'boolean' },
    },
  },

  Notification: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      title: { type: 'string' },
      message: { type: 'string' },
      type: { type: 'string', example: 'ORDER_UPDATE' },
      isRead: { type: 'boolean' },
      link: { type: 'string', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  Supplier: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string' },
      contactName: { type: 'string', nullable: true },
      email: { type: 'string', nullable: true },
      phone: { type: 'string', nullable: true },
      address: { type: 'string', nullable: true },
      isActive: { type: 'boolean' },
    },
  },
  ReturnRequest: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      orderId: { type: 'string' },
      userId: { type: 'string' },
      status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'REFUNDED', 'CANCELLED'] },
      reason: { type: 'string' },
      evidenceUrls: { type: 'array', items: { type: 'string', format: 'uri' } },
      refundAmount: { type: 'number', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
  GoodsReceiptNote: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      grnNumber: { type: 'string', example: 'GRN-2026-0042' },
      supplierId: { type: 'string' },
      status: { type: 'string', enum: ['DRAFT', 'CONFIRMED', 'REJECTED'] },
      totalAmount: { type: 'number' },
      items: { type: 'array', items: { type: 'object' } },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  
  VNPayLog: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      orderId: { type: 'string' },
      action: { type: 'string', enum: ['CREATE_URL', 'IPN_RECEIVED', 'IPN_VALID', 'IPN_INVALID', 'RETURN_RECEIVED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'REFUND'] },
      payload: { type: 'object' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
  EmailTemplate: {
    type: 'object',
    properties: {
      slug: { type: 'string', example: 'order-confirmation' },
      subject: { type: 'string' },
      htmlBody: { type: 'string' },
      variables: { type: 'array', items: { type: 'string' } },
    },
  },
  InventoryTransaction: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      productId: { type: 'string' },
      variantId: { type: 'string', nullable: true },
      type: { type: 'string', enum: ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'] },
      quantity: { type: 'integer' },
      note: { type: 'string', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
  
} as const;

// ─── Common parameters ──────────────────────────────────────────────────
export const commonParameters = {
  PageParam: {
    name: 'page',
    in: 'query',
    description: 'Số trang (bắt đầu từ 1)',
    required: false,
    schema: { type: 'integer', default: 1, minimum: 1 },
  },
  LimitParam: {
    name: 'limit',
    in: 'query',
    description: 'Số bản ghi mỗi trang',
    required: false,
    schema: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
  },
  IdParam: {
    name: 'id',
    in: 'path',
    description: 'ID của bản',
    required: true,
    schema: { type: 'string' },
  },
  SlugParam: {
    name: 'slug',
    in: 'path',
    description: 'Slug định danh thân thiện URL',
    required: true,
    schema: { type: 'string' },
  },
} as const;

// ─── Reusable response definitions ──────────────────────────────────────
export const commonResponses = {
  Unauthorized: {
    description: 'Thiếu hoặc sai access token',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ApiError' },
        example: { success: false, message: 'Bạn cần đăng nhập', errorCode: 'UNAUTHORIZED' },
      },
    },
  },
  Forbidden: {
    description: 'Không đủ quyền (role không phù hợp)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ApiError' },
        example: { success: false, message: 'Bạn không có quyền truy cập', errorCode: 'FORBIDDEN' },
      },
    },
  },
  NotFound: {
    description: 'Không tìm thấy bản ghi',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ApiError' },
        example: { success: false, message: 'Không tìm thấy bản ghi', errorCode: 'NOT_FOUND' },
      },
    },
  },
  BadRequest: {
    description: 'Dữ liệu đầu vào không hợp lệ',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ApiError' },
        example: {
          success: false,
          message: 'Dữ liệu không hợp lệ',
          errorCode: 'VALIDATION_ERROR',
          errors: [{ path: 'email', message: 'Địa chỉ email không hợp lệ' }],
        },
      },
    },
  },
  TooManyRequests: {
    description: 'Vượt quá giới hạn rate limit',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ApiError' },
        example: { success: false, message: 'Quá nhiều yêu cầu, vui lòng thử lại sau', errorCode: 'RATE_LIMIT_EXCEEDED' },
      },
    },
  },
  ServerError: {
    description: 'Lỗi máy chủ',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ApiError' },
        example: { success: false, message: 'Lỗi máy chủ', errorCode: 'INTERNAL_ERROR' },
      },
    },
  },
} as const;
