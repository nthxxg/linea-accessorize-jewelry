export const tag = {
  name: 'Settings',
  description: 'System settings saved as key and value. These routes do not validate the body',
};

export const paths = {
  '/settings': {
    get: {
      summary: 'List all settings (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Settings by key' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/settings/{key}': {
    get: {
      summary: 'Get a setting by key (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'key', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'The setting. data is null when the key does not exist' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
    put: {
      summary: 'Create or update a setting (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'key', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['value'], properties: { value: { type: 'string' } } } } } },
      responses: {
        200: { description: 'Saved' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
    delete: {
      summary: 'Delete a setting (Admin Only)',
      tags: ['Settings'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'key', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Deleted' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};
