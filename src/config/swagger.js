import swaggerJsdoc from 'swagger-jsdoc';

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'SafeHer API',
      version: '1.0.0',
      description: 'Ethiopian Gender-Based Violence prevention and awareness platform API.',
      contact: {
        name: 'SafeHer API',
      },
    },
    servers: [
      { url: '/api/v1', description: 'API v1' },
    ],
    tags: [
      { name: 'Health', description: 'API availability and database readiness' },
      { name: 'Authentication', description: 'Application-managed JWT authentication' },
      { name: 'Users', description: 'User and profile management' },
      { name: 'Awareness', description: 'Multilingual GBV awareness and educational content' },
      { name: 'Community', description: 'Anonymous community discussions and moderation' },
      { name: 'Challenges', description: 'Challenge Arena rooms, matching, contributions, and submissions' },
      { name: 'Services', description: 'Verified support service directory' },
      { name: 'Events', description: 'Events, meetings, and training' },
      { name: 'Organizations', description: 'Organizations and programs' },
      { name: 'Administration', description: 'RBAC and super-administration operations' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        ApiSuccess: {
          type: 'object',
          required: ['success', 'data'],
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'object', additionalProperties: true },
            error: { nullable: true, example: null },
          },
        },
        ApiError: {
          type: 'object',
          required: ['success', 'data', 'error'],
          properties: {
            success: { type: 'boolean', example: false },
            data: { nullable: true, example: null },
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string', example: 'VALIDATION_ERROR' },
                message: { type: 'string', example: 'Validation failed' },
                details: { type: 'array', items: { type: 'object' } },
              },
            },
          },
        },
        HealthStatus: {
          type: 'object',
          required: ['status', 'service'],
          properties: {
            status: { type: 'string', example: 'ok' },
            service: { type: 'string', example: 'safeher-backend' },
          },
        },
        ReadinessStatus: {
          type: 'object',
          required: ['status', 'apiPrefix', 'database'],
          properties: {
            status: { type: 'string', example: 'ready' },
            apiPrefix: { type: 'string', example: '/api/v1' },
            database: {
              type: 'object',
              required: ['status', 'configured', 'connected'],
              properties: {
                status: { type: 'string', enum: ['disconnected', 'not-tested', 'connected', 'error'] },
                configured: { type: 'boolean', example: false },
                connected: { type: 'boolean', example: false },
                error: { type: 'string', nullable: true },
              },
            },
          },
        },
      },
      responses: {
        ValidationError: {
          description: 'Request validation failed',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
            },
          },
        },
        AuthenticationError: {
          description: 'Authentication is required or the token is invalid',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
            },
          },
        },
        AuthorizationError: {
          description: 'The authenticated principal lacks the required permission',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
            },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Check API liveness',
          description: 'Returns a successful response while the API process is running.',
          operationId: 'getHealth',
          responses: {
            200: {
              description: 'API is running',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiSuccess' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/HealthStatus' },
                        },
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      },
      '/health/ready': {
        get: {
          tags: ['Health'],
          summary: 'Check API readiness',
          description: 'Reports database configuration and connection state without exposing credentials.',
          operationId: 'getReadiness',
          responses: {
            200: {
              description: 'Readiness status',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiSuccess' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/ReadinessStatus' },
                        },
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: [],
});
