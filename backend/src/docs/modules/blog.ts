export const tag = {
  name: 'Blog',
  description: 'Bài viết. Các route này không validate body',
};

const postFields = {
  title: { type: 'string' },
  slug: { type: 'string' },
  excerpt: { type: 'string' },
  content: { type: 'string', description: 'HTML' },
  coverImage: { type: 'string' },
  category: { type: 'string' },
  status: { type: 'string', enum: ['DRAFT', 'PUBLISHED'], default: 'DRAFT' },
};

export const paths = {
  '/blog': {
    get: {
      summary: 'Bài viết đã đăng (public)',
      tags: ['Blog'],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'category', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm trong tiêu đề và tóm tắt' },
      ],
      responses: {
        200: { description: 'Trang bài viết PUBLISHED' },
      },
    },
    post: {
      summary: 'Tạo bài viết (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['title', 'slug', 'content'], properties: postFields } } } },
      responses: {
        201: { description: 'Đã tạo' },
        400: { description: 'Slug đã tồn tại' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/blog/slug/{slug}': {
    get: {
      summary: 'Chi tiết bài viết đã đăng (public)',
      tags: ['Blog'],
      parameters: [
        { $ref: '#/components/parameters/SlugParam' },
      ],
      responses: {
        200: { description: 'Bài viết' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/blog/admin': {
    get: {
      summary: 'Mọi bài viết, kể cả bản nháp (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'PUBLISHED'] } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm trong tiêu đề' },
      ],
      responses: {
        200: { description: 'Trang bài viết' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/blog/admin/{id}': {
    get: {
      summary: 'Chi tiết bài viết theo id (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'Bài viết' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/blog/{id}': {
    put: {
      summary: 'Cập nhật bài viết (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: postFields } } } },
      responses: {
        200: { description: 'Đã cập nhật' },
        400: { description: 'Slug đã tồn tại' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Xoá bài viết (Admin Only)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'Đã xoá' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
