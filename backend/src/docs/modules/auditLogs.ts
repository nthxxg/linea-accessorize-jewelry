export const tag = {
  name: 'Audit Logs',
  description: 'History of data changes and sign-ins, read only',
};

export const paths = {
  '/audit-logs': {
    get: {
      summary: 'List audit logs (Admin/Staff)',
      tags: ['Audit Logs'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'userId', in: 'query', schema: { type: 'string' } },
        { name: 'action', in: 'query', schema: { type: 'string' } },
        { name: 'entity', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Searches action, entity and details' },
      ],
      responses: {
        200: { description: 'One page of logs, newest first' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
};
