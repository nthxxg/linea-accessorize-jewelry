export const tag = {
  name: 'Notifications',
  description: 'Messages inside the account, for example a new order',
};

export const paths = {
  '/notifications': {
    get: {
      summary: 'List my notifications',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'isRead', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: { 200: { description: 'Notifications and unreadCount' } },
    },
  },
  '/notifications/{id}/read': {
    put: {
      summary: 'Mark a notification as read',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'OK' } },
    },
  },
  '/notifications/read-all': {
    put: {
      summary: 'Mark all notifications as read',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'OK' } },
    },
  },
  '/notifications/{id}': {
    delete: {
      summary: 'Delete a notification',
      tags: ['Notifications'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
};
