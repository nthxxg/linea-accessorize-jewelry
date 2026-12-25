export const tag = {
  name: 'GRN',
  description: 'Goods Receipt Note — Phiếu nhập kho từ nhà cung cấp. Confirm sẽ cộng tồn kho.',
};

const grnBody = {
  type: 'object',
  required: ['supplierId', 'items'],
  properties: {
    supplierId: { type: 'string' },
    note: { type: 'string', nullable: true },
    items: {
      type: 'array',
      items: {
        type: 'object',
        required: ['productId', 'quantity', 'unitCost'],
        properties: {
          productId: { type: 'string' },
          variantId: { type: 'string', nullable: true },
          quantity: { type: 'integer', minimum: 1 },
          unitCost: { type: 'number' },
        },
      },
    },
  },
};

export const paths = {
  '/grn': {
    get: {
      summary: 'Danh sách phiếu nhập (Admin/Staff)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'CONFIRMED', 'REJECTED'] } },
        { name: 'supplierId', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Trang GRN' } },
    },
    post: {
      summary: 'Tạo phiếu nhập (Admin/Staff)',
      description: 'Tạo ở trạng thái DRAFT. Tồn kho chưa được cộng cho tới khi confirm.',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: grnBody } } },
      responses: { 201: { description: 'Tạo thành công (DRAFT)' } },
    },
  },
  '/grn/{id}': {
    get: {
      summary: 'Chi tiết phiếu nhập (Admin/Staff)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết + items' } },
    },
    put: {
      summary: 'Cập nhật phiếu nhập DRAFT (Admin/Staff)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: grnBody } } },
      responses: { 200: { description: 'Cập nhật thành công' }, 409: { description: 'Phiếu đã CONFIRMED, không thể sửa' } },
    },
    delete: {
      summary: 'Xoá phiếu nhập (Admin Only)',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
  '/grn/{id}/confirm': {
    put: {
      summary: 'Xác nhận phiếu nhập (Admin Only)',
      description: 'Chuyển từ DRAFT → CONFIRMED. **Tồn kho được cộng** + sinh inventory transaction STOCK_IN.',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Đã confirm' } },
    },
  },
  '/grn/{id}/reject': {
    put: {
      summary: 'Từ chối phiếu nhập (Admin Only)',
      tags: ['GRN'],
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
      responses: { 200: { description: 'Đã từ chối' } },
    },
  },
  '/grn/bulk-import': {
    post: {
      summary: 'Import nhiều phiếu nhập từ Excel (Admin Only)',
      description: 'Auto-confirm sau khi parse. Chỉ Admin được phép vì bypass quy tắc duyệt.',
      tags: ['GRN'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
          },
        },
      },
      responses: { 201: { description: 'Đã import + confirm N phiếu' } },
    },
  },
};
