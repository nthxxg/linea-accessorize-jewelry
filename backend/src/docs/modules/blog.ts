export const tag = {
  name: 'Blog',
  description: 'Blog posts. These routes do not validate the body',
};

const postFields = {
  title: { type: 'string' },
  slug: { type: 'string' },
  excerpt: { type: 'string' },
  content: { type: 'string', description: 'HTML' },
  coverImage: { type: 'string' },
  category: { type: 'string' },
  status: { type: 'string', enum: ['DRAFT', 'PUBLISHED'], default: 'DRAFT' },
};

export const paths = {
  '/blog': {
    get: {
      summary: 'List published posts',
      tags: ['Blog'],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'category', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Searches title and summary' },
      ],
      responses: {
        200: { description: 'One page of PUBLISHED posts' },
      },
    },
    post: {
      summary: 'Create a post (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['title', 'slug', 'content'], properties: postFields } } } },
      responses: {
        201: { description: 'Created' },
        400: { description: 'The slug already exists' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/blog/slug/{slug}': {
    get: {
      summary: 'Get a published post',
      tags: ['Blog'],
      parameters: [
        { $ref: '#/components/parameters/SlugParam' },
      ],
      responses: {
        200: { description: 'The post' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/blog/admin': {
    get: {
      summary: 'List all posts, drafts included (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/PageParam' },
        { $ref: '#/components/parameters/LimitParam' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'PUBLISHED'] } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Searches the title' },
      ],
      responses: {
        200: { description: 'One page of posts' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/blog/admin/{id}': {
    get: {
      summary: 'Get a post by ID (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      responses: {
        200: { description: 'The post' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  '/blog/{id}': {
    put: {
      summary: 'Update a post (Admin/Staff)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: postFields } } } },
      responses: {
        200: { description: 'Updated' },
        400: { description: 'The slug already exists' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      summary: 'Delete a post (Admin Only)',
      tags: ['Blog'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { $ref: '#/components/parameters/IdParam' },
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
