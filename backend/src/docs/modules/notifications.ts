export const tag = {
  name: 'Notifications',
  description: 'Thông báo trong app cho user (status đơn, voucher mới, ...)',
};

export const paths = {
  '/notifications': {
    get: {
      summary: 'Danh sách thông báo của tôi',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'isRead', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: { 200: { description: 'Danh sách + unreadCount' } },
    },
  },
  '/notifications/{id}/read': {
    put: {
      summary: 'Đánh dấu đã đọc 1 thông báo',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'OK' } },
    },
  },
  '/notifications/read-all': {
    put: {
      summary: 'Đánh dấu đã đọc tất cả',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'OK' } },
    },
  },
  '/notifications/{id}': {
    delete: {
      summary: 'Xoá 1 thông báo',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Đã xoá' } },
    },
  },
};
