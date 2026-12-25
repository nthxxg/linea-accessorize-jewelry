export const tag = {
  name: 'Suppliers',
  description: 'Nhà cung cấp — dùng cho module GRN (nhập hàng)',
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
      summary: 'Danh sách nhà cung cấp (Admin/Staff)',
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
      summary: 'Tạo nhà cung cấp (Admin/Staff)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: supplierBody } } },
      responses: { 201: { description: 'Tạo thành công' } },
    },
  },
  '/suppliers/{id}': {
    get: {
      summary: 'Chi tiết nhà cung cấp (Admin/Staff)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết' } },
    },
    put: {
      summary: 'Cập nhật nhà cung cấp (Admin/Staff)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: supplierBody } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Xoá nhà cung cấp (Admin Only)',
      tags: ['Suppliers'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
};
