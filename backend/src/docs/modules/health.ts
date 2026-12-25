export const tag = {
  name: 'Health',
  description: 'Kiểm tra trạng thái server (uptime check, dùng cho monitoring)',
};

export const paths = {
  '/health': {
    get: {
      summary: 'Health check',
      description: 'Trả về status server. Endpoint công khai, không cần auth. Dùng cho load balancer / uptime monitor.',
      tags: ['Health'],
      responses: {
        200: {
          description: 'Server đang hoạt động bình thường',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', example: 'ok' },
                  timestamp: { type: 'string', format: 'date-time', example: '2026-05-18T10:30:00.000Z' },
                },
              },
            },
          },
        },
      },
    },
  },
  '/openapi.json': {
    get: {
      summary: 'Tài liệu OpenAPI dạng JSON',
      description: 'Import vào Postman hoặc Insomnia.',
      tags: ['Health'],
      responses: { 200: { description: 'OpenAPI 3.0 document' } },
    },
  },
};
