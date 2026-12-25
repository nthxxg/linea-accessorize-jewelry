export const tag = {
  name: 'Auth',
  description: 'Đăng ký, đăng nhập, refresh token, quên/đặt lại mật khẩu, xác thực email',
};

const signupBody = {
  type: 'object',
  required: ['email', 'username', 'password', 'firstName', 'lastName'],
  properties: {
    email: { type: 'string', format: 'email', example: 'customer@linea.local' },
    username: { type: 'string', minLength: 3, example: 'customer1' },
    password: { type: 'string', minLength: 6, example: 'Test@123' },
    firstName: { type: 'string', example: 'Thông' },
    lastName: { type: 'string', example: 'Đạt' },
    phone: { type: 'string', nullable: true, example: '0901234567' },
  },
};

const signinBody = {
  type: 'object',
  required: ['username', 'password'],
  properties: {
    username: { type: 'string', example: 'admin', description: 'Nhập username' },
    password: { type: 'string', example: 'Demo123@' },
  },
};

export const paths = {
  '/auth/signup': {
    post: {
      summary: 'Đăng ký tài khoản mới',
      description: 'Tạo tài khoản CUSTOMER mới, gửi email xác thực. Mật khẩu được hash bằng bcrypt trước khi lưu.',
      tags: ['Auth'],
      requestBody: { required: true, content: { 'application/json': { schema: signupBody } } },
      responses: {
        201: {
          description: 'Tạo tài khoản thành công, đã gửi email xác thực',
          content: {
            'application/json': {
              example: {
                success: true,
                message: 'Vui lòng kiểm tra email để xác thực tài khoản',
                data: { userId: 'clxx1234' },
              },
            },
          },
        },
        400: { $ref: '#/components/responses/BadRequest' },
        409: {
          description: 'Email hoặc username đã được sử dụng',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
        },
      },
    },
  },
  '/auth/signin': {
    post: {
      summary: 'Đăng nhập',
      description: 'Trả về access token (15 phút) trong body + refresh token (7 ngày) trong HTTP-only cookie. Rate-limited 5 lần/phút/IP.',
      tags: ['Auth'],
      requestBody: { required: true, content: { 'application/json': { schema: signinBody } } },
      responses: {
        200: {
          description: 'Đăng nhập thành công',
          content: {
            'application/json': {
              example: {
                success: true,
                message: 'Đăng nhập thành công',
                data: {
                  accessToken: 'eyJhbGciOiJIUzI1NiIs...',
                  user: { id: 'clxx', email: 'customer@linea.local', role: 'CUSTOMER' },
                },
              },
            },
          },
        },
        401: {
          description: 'Sai username/password hoặc tài khoản chưa kích hoạt',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
        },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/logout': {
    post: {
      summary: 'Đăng xuất',
      description: 'Xoá refresh token cookie. Access token sẽ hết hạn tự nhiên sau 15 phút.',
      tags: ['Auth'],
      responses: {
        200: { description: 'Đăng xuất thành công' },
      },
    },
  },
  '/auth/refresh-token': {
    post: {
      summary: 'Làm mới access token',
      description: 'Đọc refresh token từ HTTP-only cookie, trả về access token mới. Frontend gọi tự động qua interceptor khi access token sắp hết hạn (<60s).',
      tags: ['Auth'],
      responses: {
        200: { description: 'Access token mới' },
        401: { description: 'Refresh token không hợp lệ hoặc đã hết hạn' },
      },
    },
  },
  '/auth/forgot-password': {
    post: {
      summary: 'Quên mật khẩu — gửi email đặt lại',
      description: 'Gửi email chứa link reset password (token có hiệu lực 1h). Rate-limited 3 lần/giờ/IP để chống spam.',
      tags: ['Auth'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email'],
              properties: { email: { type: 'string', format: 'email' } },
            },
          },
        },
      },
      responses: {
        200: { description: 'Email đã được gửi (luôn trả 200 để tránh user enumeration)' },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/reset-password': {
    post: {
      summary: 'Đặt lại mật khẩu bằng token',
      description: 'Sử dụng token từ email forgot-password để đặt mật khẩu mới.',
      tags: ['Auth'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['token', 'newPassword'],
              properties: {
                token: { type: 'string' },
                newPassword: { type: 'string', minLength: 6 },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Đặt lại mật khẩu thành công' },
        400: { $ref: '#/components/responses/BadRequest' },
      },
    },
  },
  '/auth/verify-email': {
    post: {
      summary: 'Xác thực email bằng token',
      description: 'Token được gửi qua email sau khi signup. Token có hiệu lực 24h.',
      tags: ['Auth'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['token'],
              properties: { token: { type: 'string' } },
            },
          },
        },
      },
      responses: {
        200: { description: 'Xác thực thành công, tài khoản được kích hoạt' },
        400: { description: 'Token không hợp lệ hoặc đã hết hạn' },
      },
    },
  },
  '/auth/resend-verification-by-email': {
    post: {
      summary: 'Gửi lại email xác thực (chưa đăng nhập)',
      description: 'Dùng khi user chưa verify email và đã đăng xuất. Rate-limited.',
      tags: ['Auth'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } },
          },
        },
      },
      responses: {
        200: { description: 'Đã gửi lại email' },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/resend-verification': {
    post: {
      summary: 'Gửi lại email xác thực (đã đăng nhập)',
      description: 'Yêu cầu access token. Dùng khi user đã đăng nhập nhưng email chưa verify.',
      tags: ['Auth'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Đã gửi lại email' },
        401: { $ref: '#/components/responses/Unauthorized' },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/me': {
    get: {
      summary: 'Lấy thông tin profile hiện tại',
      description: 'Trả về user object dựa trên access token.',
      tags: ['Auth'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Profile của user đang đăng nhập',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  data: { $ref: '#/components/schemas/User' },
                },
              },
            },
          },
        },
        401: { $ref: '#/components/responses/Unauthorized' },
      },
    },
  },
};
