export const tag = {
  name: 'Users',
  description: 'Quản lý profile user, địa chỉ giao hàng + admin user management',
};

export const paths = {
  '/users/me': {
    put: {
      summary: 'Cập nhật profile của mình',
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
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
  },
  '/users/me/password': {
    put: {
      summary: 'Đổi mật khẩu',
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
      responses: { 200: { description: 'Đổi mật khẩu thành công' }, 400: { description: 'Sai mật khẩu hiện tại' } },
    },
  },
  '/users/me/uploadAvatar': {
    post: {
      summary: 'Upload ảnh đại diện',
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
      responses: { 200: { description: 'URL avatar mới (Cloudinary)' } },
    },
  },
  '/users/me/addresses': {
    get: {
      summary: 'Danh sách địa chỉ của mình',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Danh sách địa chỉ',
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
      summary: 'Thêm địa chỉ mới',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/Address' }], required: ['recipientName', 'phone', 'province', 'district', 'ward', 'addressDetail'] } } } },
      responses: { 201: { description: 'Tạo thành công' } },
    },
  },
  '/users/me/addresses/{id}': {
    put: {
      summary: 'Cập nhật địa chỉ',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Address' } } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Xoá địa chỉ',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Xoá thành công' } },
    },
  },
  '/users/me/addresses/{id}/default': {
    put: {
      summary: 'Đặt làm địa chỉ mặc định',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Đã đặt mặc định' } },
    },
  },
  '/users': {
    get: {
      summary: 'Danh sách user (Admin/Staff)',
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
      summary: 'Tạo user mới (Admin Only)',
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
      responses: { 201: { description: 'Tạo thành công' } },
    },
  },
  '/users/{id}': {
    get: {
      summary: 'Chi tiết user (Admin/Staff)',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Chi tiết user' } },
    },
    put: {
      summary: 'Cập nhật user (Admin Only)',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { firstName: { type: 'string' }, lastName: { type: 'string' }, phone: { type: 'string' }, avatarUrl: { type: 'string' }, role: { type: 'string', enum: ['CUSTOMER', 'STAFF', 'ADMIN'] }, isActive: { type: 'boolean' } } } } } },
      responses: { 200: { description: 'Cập nhật thành công' } },
    },
    delete: {
      summary: 'Vô hiệu hoá user (Admin Only)',
      description: 'Soft delete — set isActive = false. Không xoá cứng để giữ relation với orders.',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Đã vô hiệu hoá' } },
    },
  },
  '/users/{id}/analytics': {
    get: {
      summary: 'Phân tích khách hàng (Admin Only)',
      description: 'Số đơn, tổng chi tiêu, đơn gần nhất, AOV (Average Order Value).',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/IdParam' }],
      responses: { 200: { description: 'Analytics data' } },
    },
  },
};
