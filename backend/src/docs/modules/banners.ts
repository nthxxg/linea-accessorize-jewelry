export const tag = {
  name: 'Banners',
  description: 'Banner quảng cáo. Các route này không validate body',
};

const bannerFields = {
  title: { type: 'string' },
  imageUrl: { type: 'string' },
  linkUrl: { type: 'string' },
  displayOrder: { type: 'integer', default: 0 },
  isActive: { type: 'boolean', default: true },
  startDate: { type: 'string', format: 'date-time', nullable: true },
  endDate: { type: 'string', format: 'date-time', nullable: true },
};

export const paths = {
  '/banners': {
    get: {
      summary: 'Banner đang hiển thị (public)',
      tags: ['Banners'],
      responses: {
        200: { description: 'Banner đang bật và trong thời hạn, theo displayOrder' },
      },
    },
    post: {
      summary: 'Tạo banner (Admin Only)',
      tags: ['Banners'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['imageUrl'], properties: bannerFields } } } },
      responses: {
        201: { description: 'Đã tạo' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/banners/all': {
    get: {
      summary: 'Mọi banner (Admin Only)',
      tags: ['Banners'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Danh sách theo displayOrder' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/banners/{id}': {
    put: {
      summary: 'Cập nhật banner (Admin Only)',
      tags: ['Banners'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: bannerFields } } } },
      responses: {
        200: { description: 'Đã cập nhật' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Xoá banner (Admin Only)',
      tags: ['Banners'],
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
