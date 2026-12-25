export const tag = {
  name: 'Audit Logs',
  description: 'Nhật ký thay đổi dữ liệu và đăng nhập, chỉ đọc',
};

export const paths = {
  '/audit-logs': {
    get: {
      summary: 'Danh sách nhật ký (Admin/Staff)',
      tags: ['Audit Logs'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'userId', in: 'query', schema: { type: 'string' } },
        { name: 'action', in: 'query', schema: { type: 'string' } },
        { name: 'entity', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Tìm trong action, entity, details' },
      ],
      responses: {
        200: { description: 'Trang nhật ký, mới nhất trước' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
};
