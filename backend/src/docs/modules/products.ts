export const tag = {
  name: 'Products',
  description: 'Quản lý sản phẩm trang sức — public listing + admin CRUD + upload ảnh',
};

const productListQuery = [
  { $ref: '#/components/parameters/PageParam' },
  { $ref: '#/components/parameters/LimitParam' },
  { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm theo tên và mô tả' },
  { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest', 'price_asc', 'price_desc', 'best_selling', 'discount', 'name_asc', 'name_desc'] } },
  { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
  { name: 'categoryId', in: 'query', schema: { type: 'string' } },
  { name: 'minPrice', in: 'query', schema: { type: 'number' } },
  { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
  { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE'] } },
  { name: 'isFeatured', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
  { name: 'material', in: 'query', schema: { type: 'string' } },
  { name: 'onSale', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
];

export const paths = {
  '/products/autocomplete': {
    get: {
      summary: 'Gợi ý sản phẩm khi gõ thanh tìm kiếm (public)',
      tags: ['Products'],
      parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Top 8 sản phẩm khớp' } },
    },
  },
  '/products': {
    get: {
      summary: 'Danh sách sản phẩm cho storefront (public)',
      description: 'Trả về sản phẩm có status=ACTIVE và category active. Hỗ trợ filter, sort, paginate.',
      tags: ['Products'],
      parameters: productListQuery,
      responses: {
        200: {
          description: 'Trang sản phẩm + metadata phân trang',
          content: {
            'application/json': {
              example: {
                success: true,
                data: {
                  products: [{ id: 'clxx', name: 'Vòng tay bạc 925', price: 1290000 }],
                  pagination: { page: 1, limit: 12, total: 50, totalPages: 5 },
                },
              },
            },
          },
        },
      },
    },
    post: {
      summary: 'Tạo sản phẩm mới (Admin/Staff)',
      description: 'Multipart upload — body là form-data có field `images[]` cho ảnh và các text field khác.',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['name', 'slug', 'categoryId', 'price'],
              properties: {
                name: { type: 'string' },
                slug: { type: 'string' },
                description: { type: 'string' },
                categoryId: { type: 'string' },
                price: { type: 'number' },
                discountPrice: { type: 'number' },
                stockQuantity: { type: 'integer' },
                status: { type: 'string', enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE'] },
                isFeatured: { type: 'boolean' },
                materials: { type: 'string', description: 'JSON string of MaterialInput[]' },
                sizes: { type: 'string', description: 'JSON string of SizeInput[]' },
                images: { type: 'array', items: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Tạo thành công' }, 400: { $ref: '#/components/responses/BadRequest' } },
    },
  },
  '/products/slug/{slug}': {
    get: {
      summary: 'Chi tiết sản phẩm theo slug (public)',
      description: 'Endpoint chính cho trang product detail. Tự động 404 nếu category bị tắt.',
      tags: ['Products'],
      parameters: [{ $ref: '#/components/parameters/SlugParam' }],
      responses: { 200: { description: 'Chi tiết sản phẩm' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
  },
  '/products/by-id/{id}': {
    get: {
      summary: 'Lấy sản phẩm theo ID (giỏ hàng / wishlist)',
      description: 'Dùng cho cart/wishlist — KHÔNG filter category.isActive để giữ trải nghiệm khi admin tắt category.',
      tags: ['Products'],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết sản phẩm' } },
    },
  },
  '/products/related/{slug}': {
    get: {
      summary: 'Sản phẩm liên quan (public)',
      description: 'Trả về 4-8 sản phẩm cùng category, loại trừ chính SP đang xem.',
      tags: ['Products'],
      parameters: [{ $ref: '#/components/parameters/SlugParam' }],
      responses: { 200: { description: 'Danh sách sản phẩm liên quan' } },
    },
  },
  '/products/admin': {
    get: {
      summary: 'Danh sách sản phẩm cho admin panel (Admin/Staff)',
      description: 'Khác với public: thấy cả DRAFT/INACTIVE, không filter category.isActive.',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: productListQuery,
      responses: { 200: { description: 'Trang sản phẩm cho admin' } },
    },
  },
  '/products/images/upload': {
    post: {
      summary: 'Upload 1 ảnh sản phẩm (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: { file: { type: 'string', format: 'binary' } },
            },
          },
        },
      },
      responses: { 200: { description: 'URL ảnh đã upload lên Cloudinary' } },
    },
  },
  '/products/images': {
    delete: {
      summary: 'Xoá ảnh sản phẩm (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['publicId'],
              properties: { publicId: { type: 'string' } },
            },
          },
        },
      },
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
  '/products/bulk-status': {
    patch: {
      summary: 'Cập nhật status hàng loạt (Admin Only)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['productIds', 'status'],
              properties: {
                productIds: { type: 'array', items: { type: 'string' }, minItems: 1 },
                status: { type: 'string', enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE'] },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Đã cập nhật N sản phẩm' } },
    },
  },
  '/products/{id}': {
    get: {
      summary: 'Chi tiết sản phẩm theo ID (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết' }, 404: { $ref: '#/components/responses/NotFound' } },
    },
    put: {
      summary: 'Cập nhật sản phẩm (Admin/Staff)',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object' } } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Xoá sản phẩm (Admin Only)',
      description: 'Set status = DELETED. Không xoá cứng, vẫn giữ trong order history.',
      tags: ['Products'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
};
