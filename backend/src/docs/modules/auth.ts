export const tag = {
  name: 'Auth',
  description: 'Register, sign in, refresh the token, reset the password, verify the email',
};

const signupBody = {
  type: 'object',
  required: ['email', 'username', 'password', 'firstName', 'lastName'],
  properties: {
    email: { type: 'string', format: 'email', example: 'customer@linea.local' },
    username: { type: 'string', minLength: 3, example: 'customer1' },
    password: { type: 'string', minLength: 6, example: 'Test@123' },
    firstName: { type: 'string', example: 'An' },
    lastName: { type: 'string', example: 'Nguyễn' },
    phone: { type: 'string', nullable: true, example: '0901234567' },
  },
};

const signinBody = {
  type: 'object',
  required: ['username', 'password'],
  properties: {
    username: { type: 'string', example: 'admin', description: 'Username' },
    password: { type: 'string', example: 'Demo123@' },
  },
};

export const paths = {
  '/auth/signup': {
    post: {
      summary: 'Register a new account',
      description: 'Creates a CUSTOMER account and sends a verification email. The password is hashed with bcrypt.',
      tags: ['Auth'],
      requestBody: { required: true, content: { 'application/json': { schema: signupBody } } },
      responses: {
        201: {
          description: 'Account created, verification email sent',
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
        400: {
          description: 'Invalid data, or the email or username is already used (decided status 409, bug LQ-28)',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
        },
      },
    },
  },
  '/auth/signin': {
    post: {
      summary: 'Sign in',
      description: 'Returns an access token (15 minutes) in the body and a refresh token (7 days) in an HTTP-only cookie. Limit per IP address: the decided rule is 5 per minute, the code uses 10 per 15 minutes (business rule BR-07).',
      tags: ['Auth'],
      requestBody: { required: true, content: { 'application/json': { schema: signinBody } } },
      responses: {
        200: {
          description: 'Signed in',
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
          description: 'Sai username/password',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
        },
        403: {
          description: 'The account is locked (ACCOUNT_DISABLED) or the email is not verified (EMAIL_NOT_VERIFIED, decided status 401, bug LQ-25)',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
        },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/logout': {
    post: {
      summary: 'Sign out',
      description: 'Clears the refresh token cookie. The access token stays valid until it expires, at most 15 minutes.',
      tags: ['Auth'],
      responses: {
        200: { description: 'Signed out' },
      },
    },
  },
  '/auth/refresh-token': {
    post: {
      summary: 'Get a new access token',
      description: 'Reads the refresh token from the HTTP-only cookie and returns a new access token. The frontend calls this when less than 60 seconds are left.',
      tags: ['Auth'],
      responses: {
        200: { description: 'New access token' },
        401: { description: 'The refresh token is invalid or expired' },
      },
    },
  },
  '/auth/forgot-password': {
    post: {
      summary: 'Request a password reset email',
      description: 'Sends an email with a reset link. The decided rule is a link valid for 1 hour and 3 requests per hour per IP address. The code uses 15 minutes and 3 requests per 15 minutes (business rules BR-07 and BR-08).',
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
        200: { description: 'Always 200, so that nobody can find out which emails are registered' },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/reset-password': {
    post: {
      summary: 'Reset the password with a token',
      description: 'Sets a new password with the token from the reset email.',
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
        200: { description: 'Password changed' },
        400: { $ref: '#/components/responses/BadRequest' },
      },
    },
  },
  '/auth/verify-email': {
    post: {
      summary: 'Verify the email with a token',
      description: 'The token is sent by email after registration and is valid for 24 hours.',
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
        200: { description: 'Email verified, account ready to use' },
        400: { description: 'The token is invalid or expired' },
      },
    },
  },
  '/auth/resend-verification-by-email': {
    post: {
      summary: 'Send the verification email again (signed out)',
      description: 'For a user who has not verified the email and is signed out. Rate limited.',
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
        200: { description: 'Email sent again' },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/resend-verification': {
    post: {
      summary: 'Send the verification email again (signed in)',
      description: 'Needs an access token. For a signed-in user whose email is not verified.',
      tags: ['Auth'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Email sent again' },
        401: { $ref: '#/components/responses/Unauthorized' },
        429: { $ref: '#/components/responses/TooManyRequests' },
      },
    },
  },
  '/auth/me': {
    get: {
      summary: 'Get my account',
      description: 'Returns the user that the access token belongs to.',
      tags: ['Auth'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'The signed-in user',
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
