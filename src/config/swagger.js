// OpenAPI description of the API, shown at /api-docs
const secured = [{ bearerAuth: [] }];

const body = (properties, required = []) => ({
  required: true,
  content: { 'application/json': { schema: { type: 'object', properties, required } } },
});

const text = (example) => ({ type: 'string', example });
const flag = (example) => ({ type: 'boolean', example });

const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Link ID' };
const query = (name, type, description) => ({ name, in: 'query', schema: { type }, description });
const pageParams = [query('page', 'integer', 'Page number'), query('limit', 'integer', 'Items per page (max 100)')];
const listParams = [
  ...pageParams,
  query('search', 'string', 'Search destination or short code'),
  query('isActive', 'boolean', 'Filter by status'),
];

const MEANINGS = {
  200: 'Success', 201: 'Created', 302: 'Redirect to the original URL', 400: 'Invalid input',
  401: 'Not logged in', 403: 'Not allowed', 404: 'Not found', 409: 'Already exists',
  410: 'Link disabled or expired', 429: 'Too many requests',
};
const responses = (...codes) =>
  Object.fromEntries(codes.map((code) => [code, { description: MEANINGS[code] }]));

const op = (tag, summary, codes, extra = {}) => ({
  tags: [tag], summary, responses: responses(...codes), ...extra,
});

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'URL Shortener API',
    version: '1.0.0',
    description:
      'All responses look like { success, message, data }. Register or log in, copy data.token, then click Authorize.',
  },
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/api/auth/register': {
      post: op('Auth', 'Create an account', [201, 400, 409, 429], {
        requestBody: body(
          { name: text('Ada Obi'), email: text('ada@example.com'), password: text('Passw0rd123') },
          ['name', 'email', 'password']
        ),
      }),
    },
    '/api/auth/login': {
      post: op('Auth', 'Log in and receive a token', [200, 400, 401, 429], {
        requestBody: body({ email: text('ada@example.com'), password: text('Passw0rd123') }, ['email', 'password']),
      }),
    },
    '/api/auth/me': { get: op('Auth', 'My profile', [200, 401], { security: secured }) },
    '/api/urls': {
      post: op('Links', 'Create a short link', [201, 400, 401, 409], {
        security: secured,
        requestBody: body(
          {
            originalUrl: text('https://www.wikipedia.org/wiki/Aba,_Nigeria'),
            customCode: { type: 'string', description: 'Optional, 4-20 characters' },
            expiresAt: { type: 'string', format: 'date-time', description: 'Optional, must be in the future' },
          },
          ['originalUrl']
        ),
      }),
      get: op('Links', 'List my links', [200, 400, 401], { security: secured, parameters: listParams }),
    },
    '/api/urls/{id}': {
      get: op('Links', 'View one link', [200, 400, 401, 403, 404], { security: secured, parameters: [idParam] }),
      patch: op('Links', 'Update my link (send at least one field)', [200, 400, 401, 403, 404], {
        security: secured,
        parameters: [idParam],
        requestBody: body({
          originalUrl: text('https://example.com/new-page'),
          isActive: flag(true),
          expiresAt: { type: 'string', format: 'date-time', nullable: true },
        }),
      }),
      delete: op('Links', 'Delete a link', [200, 400, 401, 403, 404], { security: secured, parameters: [idParam] }),
    },
    '/api/urls/{id}/stats': {
      get: op('Links', 'Click statistics', [200, 400, 401, 403, 404], { security: secured, parameters: [idParam] }),
    },
    '/api/admin/users': {
      get: op('Admin', 'List all users', [200, 401, 403], { security: secured, parameters: pageParams }),
    },
    '/api/admin/urls': {
      get: op('Admin', 'List all links', [200, 401, 403], { security: secured, parameters: listParams }),
    },
    '/api/admin/urls/{id}/status': {
      patch: op('Admin', 'Disable or re-enable any link', [200, 400, 401, 403, 404], {
        security: secured,
        parameters: [idParam],
        requestBody: body({ isActive: flag(false) }, ['isActive']),
      }),
    },
    '/{code}': {
      get: op('Public', 'Open a short link (test this in a browser tab)', [302, 404, 410], {
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string' } }],
      }),
    },
  },
};
