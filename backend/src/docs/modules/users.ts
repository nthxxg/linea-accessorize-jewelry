export const tag = {
  name: 'Users',
  description: 'Own account, delivery addresses and user management',
};

export const paths = {
  '/users/me': {
    put: {
      summary: 'Update my account',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                phone: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Updated' } },
    },
  },
  '/users/me/password': {
    put: {
      summary: 'Change my password',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['currentPassword', 'newPassword'],
              properties: {
                currentPassword: { type: 'string' },
                newPassword: { type: 'string', minLength: 6 },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Password changed' }, 400: { description: 'The current password is wrong' } },
    },
  },
  '/users/me/uploadAvatar': {
    post: {
      summary: 'Upload my avatar',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
          },
        },
      },
      responses: { 200: { description: 'URL of the new avatar on Cloudinary' } },
    },
  },
  '/users/me/addresses': {
    get: {
      summary: 'List my addresses',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'List of addresses',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { data: { type: 'array', items: { $ref: '#/components/schemas/Address' } } },
              },
            },
          },
        },
      },
    },
    post: {
      summary: 'Add an address',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/Address' }], required: ['recipientName', 'phone', 'province', 'district', 'ward', 'addressDetail'] } } } },
      responses: { 201: { description: 'Created' } },
    },
  },
  '/users/me/addresses/{id}': {
    put: {
      summary: 'Update an address',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Address' } } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Delete an address',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
  '/users/me/addresses/{id}/default': {
    put: {
      summary: 'Set the default address',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Set as default' } },
    },
  },
  '/users': {
    get: {
      summary: 'List users (Admin/Staff)',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'role', in: 'query', schema: { type: 'string', enum: ['CUSTOMER', 'STAFF', 'ADMIN'] } },
        { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Trang user' } },
    },
    post: {
      summary: 'Create a user (Admin Only)',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'username', 'password', 'firstName', 'lastName'],
              properties: {
                email: { type: 'string', format: 'email' },
                username: { type: 'string' },
                password: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                phone: { type: 'string' },
                role: { type: 'string', enum: ['CUSTOMER', 'STAFF', 'ADMIN'] },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Created' } },
    },
  },
  '/users/{id}': {
    get: {
      summary: 'Get a user (Admin/Staff)',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'The user' } },
    },
    put: {
      summary: 'Update a user (Admin Only)',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { firstName: { type: 'string' }, lastName: { type: 'string' }, phone: { type: 'string' }, avatarUrl: { type: 'string' }, role: { type: 'string', enum: ['CUSTOMER', 'STAFF', 'ADMIN'] }, isActive: { type: 'boolean' } } } } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Deactivate a user (Admin Only)',
      description: 'Sets isActive to false. The user is not erased, because past orders refer to it.',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deactivated' } },
    },
  },
  '/users/{id}/analytics': {
    get: {
      summary: 'Get statistics of a customer (Admin Only)',
      description: 'Number of orders, total spent, last order and average order value.',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Analytics data' } },
    },
  },
};
