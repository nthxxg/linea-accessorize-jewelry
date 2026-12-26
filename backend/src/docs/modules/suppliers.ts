export const tag = {
  name: 'Suppliers',
  description: 'Suppliers, used by goods receipts',
};

const supplierBody = {
  type: 'object',
  required: ['name', 'contactPerson', 'phone', 'email', 'address'],
  properties: {
    name: { type: 'string' },
    contactPerson: { type: 'string' },
    taxCode: { type: 'string' },
    paymentTerms: { type: 'string' },
    email: { type: 'string', format: 'email' },
    phone: { type: 'string' },
    address: { type: 'string' },
    isActive: { type: 'boolean', default: true },
  },
};

export const paths = {
  '/suppliers': {
    get: {
      summary: 'List suppliers (Admin/Staff)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: { description: 'Trang supplier' } },
    },
    post: {
      summary: 'Create a supplier (Admin/Staff)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: supplierBody } } },
      responses: { 201: { description: 'Created' } },
    },
  },
  '/suppliers/{id}': {
    get: {
      summary: 'Get a supplier (Admin/Staff)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Details' } },
    },
    put: {
      summary: 'Update a supplier (Admin/Staff)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: supplierBody } } },
      responses: { 200: { description: 'Updated' } },
    },
    delete: {
      summary: 'Delete a supplier (Admin Only)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Deleted' } },
    },
  },
};
