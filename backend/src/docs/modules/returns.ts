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
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'REFUNDED', 'CANCELLED'] } },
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
        required: false,
        content: {
          'application/json': {
            schema: { type: 'object', properties: { adminNote: { type: 'string' } } },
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
              required: ['reason'],
              properties: { reason: { type: 'string' } },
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
      description: 'Sau khi APPROVED và đã nhận lại hàng, admin click để chuyển sang REFUNDED.',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['refundAmount'],
              properties: {
                refundAmount: { type: 'number' },
                refundMethod: { type: 'string', enum: ['VNPAY', 'BANK_TRANSFER', 'CASH'] },
                note: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Đã refund, đơn gốc chuyển sang REFUND_PENDING' } },
    },
  },
  '/returns/{id}/cancel': {
    put: {
      summary: 'Huỷ yêu cầu đổi trả (Admin/Staff)',
      tags: ['Returns'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Đã huỷ' } },
    },
  },
};
