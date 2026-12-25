export const tag = {
  name: 'Returns',
  description: 'Yêu cầu đổi/trả hàng — flow approve/reject/refund, có upload bằng chứng',
};

export const paths = {
  '/returns/upload-signature': {
    get: {
      summary: 'Lấy chữ ký Cloudinary để upload trực tiếp',
      description: 'Customer upload ảnh/video bằng chứng trực tiếp lên Cloudinary, không qua server (tiết kiệm băng thông).',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Signature + apiKey + timestamp' } },
    },
  },
  '/returns/upload-evidence': {
    post: {
      summary: 'Upload bằng chứng qua proxy (fallback)',
      description: 'Dùng khi direct upload thất bại (CORS, quota). Backend nhận file rồi forward lên Cloudinary.',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: {
                files: { type: 'array', items: { type: 'string', format: 'binary' }, maxItems: 5 },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Mảng URLs đã upload' } },
    },
  },
  '/returns': {
    get: {
      summary: 'Danh sách yêu cầu đổi trả (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'REFUND_PROCESSING', 'COMPLETED'] } },
      ],
      responses: { 200: { description: 'Trang return requests' } },
    },
  },
  '/returns/{id}': {
    get: {
      summary: 'Chi tiết yêu cầu đổi trả (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết + lịch sử status' } },
    },
  },
  '/returns/{id}/approve': {
    put: {
      summary: 'Duyệt yêu cầu đổi trả (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { type: 'object', required: ['refundAmount'], properties: { refundAmount: { type: 'integer', minimum: 1 }, adminNotes: { type: 'string' } } },
          },
        },
      },
      responses: { 200: { description: 'Đã duyệt, chuyển sang APPROVED' } },
    },
  },
  '/returns/{id}/reject': {
    put: {
      summary: 'Từ chối yêu cầu đổi trả (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['adminNotes'],
              properties: { adminNotes: { type: 'string', description: 'Lý do, gửi cho khách' } },
            },
          },
        },
      },
      responses: { 200: { description: 'Đã từ chối' } },
    },
  },
  '/returns/{id}/refund': {
    post: {
      summary: 'Xử lý hoàn tiền (Admin/Staff)',
      description: 'Sau khi APPROVED và đã nhận lại hàng, ghi nhận hoàn tiền: yêu cầu sang COMPLETED, đơn sang RETURNED, thanh toán sang REFUNDED, hàng cộng lại kho.',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['refundAmount', 'refundMethod'],
              properties: {
                refundAmount: { type: 'integer', minimum: 1 },
                refundMethod: { type: 'string', enum: ['ORIGINAL', 'STORE_CREDIT', 'BANK_TRANSFER'] },
                adminNotes: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Đã hoàn tiền, đơn chuyển sang RETURNED' } },
    },
  },
  '/returns/{id}/cancel': {
    put: {
      summary: 'Huỷ yêu cầu đổi trả (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['adminNotes'], properties: { adminNotes: { type: 'string' } } } } } },
      responses: { 200: { description: 'Yêu cầu đã duyệt chuyển sang REJECTED, đơn về DELIVERED' } },
    },
  },
};
