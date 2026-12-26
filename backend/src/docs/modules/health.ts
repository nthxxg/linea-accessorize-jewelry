export const tag = {
  name: 'Health',
  description: 'Server status',
};

export const paths = {
  '/health': {
    get: {
      summary: 'Health check',
      description: 'Returns the server status. No sign-in needed.',
      tags: ['Health'],
      responses: {
        200: {
          description: 'The server is running',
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
      summary: 'OpenAPI document as JSON',
      description: 'Can be imported into Postman or Insomnia.',
      tags: ['Health'],
      responses: { 200: { description: 'OpenAPI 3.0 document' } },
    },
  },
};
