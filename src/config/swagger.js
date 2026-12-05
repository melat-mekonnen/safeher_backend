import swaggerJsdoc from 'swagger-jsdoc';

const swaggerSpec = swaggerJsdoc({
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
      { name: 'Authentication', description: 'Registration, login, profile and password operations' },
      { name: 'Users', description: 'User profile and administrative user management' },
      { name: 'Roles and Permissions', description: 'Platform roles and permission assignment' },
      { name: 'Homepage', description: 'Public homepage banners and featured lessons' },
      { name: 'Educational Content', description: 'Multilingual educational content and media' },
      { name: 'Content Categories', description: 'Educational category management' },
      { name: 'Learning Modules', description: 'Learning module retrieval and authoring' },
      { name: 'Lessons', description: 'Lesson content and media management' },
      { name: 'Learning Progress', description: 'Personal learning progress and summaries' },
      { name: 'Quizzes', description: 'Quiz authoring and retrieval' },
      { name: 'Quiz Attempts', description: 'Private quiz attempts, server-side scoring and results' },
      { name: 'Scenarios', description: 'Branching scenario authoring and retrieval' },
      { name: 'Scenario Attempts', description: 'Private scenario participation and history' },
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

const operations = [
  ['post', '/auth/register', 'Authentication', 'Register a public user', false, { displayName: 'Aster', email: 'aster@example.org', password: 'a-long-password' }],
  ['post', '/auth/login', 'Authentication', 'Authenticate using email or phone', false, { identifier: 'aster@example.org', password: 'a-long-password' }],
  ['post', '/auth/refresh', 'Authentication', 'Refresh access token (blocked until persistent token storage is approved)', false, { refreshToken: 'opaque-refresh-token' }],
  ['post', '/auth/logout', 'Authentication', 'Revoke the current refresh session (blocked by missing session schema)', true],
  ['get', '/auth/me', 'Authentication', 'Return the authenticated user profile', true],
  ['post', '/auth/forgot-password', 'Authentication', 'Request a password reset (blocked by missing reset-token storage)', false, { email: 'aster@example.org' }],
  ['post', '/auth/reset-password', 'Authentication', 'Reset password (blocked by missing reset-token storage)', false, { token: 'opaque-reset-token', newPassword: 'a-new-long-password' }],
  ['patch', '/auth/change-password', 'Authentication', 'Change the authenticated user password', true, { currentPassword: 'old-password', newPassword: 'a-new-long-password' }],
  ['get', '/users/me', 'Users', 'Get the authenticated user profile', true],
  ['patch', '/users/me', 'Users', 'Update permitted profile fields', true, { displayName: 'Aster' }],
  ['patch', '/users/me/preferences', 'Users', 'Update language and accessibility preferences', true, { languageCode: 'am', captionsEnabled: true }],
  ['get', '/users', 'Users', 'List users with search, status, role and pagination filters', true],
  ['post', '/users', 'Users', 'Create a user as an authorized administrator', true, { displayName: 'Aster', email: 'aster@example.org', password: 'a-long-password' }],
  ['get', '/users/{id}', 'Users', 'Get a user profile and platform roles', true],
  ['patch', '/users/{id}', 'Users', 'Update permitted user fields', true, { displayName: 'Aster' }],
  ['patch', '/users/{id}/status', 'Users', 'Change a user account status', true, { status: 'suspended' }],
  ['get', '/users/roles', 'Roles and Permissions', 'List platform roles', true],
  ['get', '/users/permissions', 'Roles and Permissions', 'List permissions', true],
  ['post', '/users/{id}/roles', 'Roles and Permissions', 'Assign a platform role to a user', true, { roleId: 2 }],
  ['delete', '/users/{id}/roles/{roleId}', 'Roles and Permissions', 'Remove a platform role assignment', true],
  ['put', '/users/roles/{id}/permissions', 'Roles and Permissions', 'Replace a role permission set', true, { permissionIds: [1, 2] }],
  ['get', '/homepage', 'Homepage', 'Get published homepage content in the requested language', false],
  ['get', '/homepage/banners', 'Homepage', 'List published banners; administrators can retrieve drafts', false],
  ['post', '/homepage/banners', 'Homepage', 'Create a banner and translations', true, { code: 'welcome', translations: [{ languageCode: 'en', headline: 'Welcome' }] }],
  ['get', '/homepage/banners/{id}', 'Homepage', 'Get one banner by language', false],
  ['patch', '/homepage/banners/{id}', 'Homepage', 'Update banner state, timing, media and translations', true, { status: 'published' }],
  ['delete', '/homepage/banners/{id}', 'Homepage', 'Archive a banner', true],
  ['get', '/homepage/featured-content', 'Homepage', 'List featured published lessons', false],
  ['post', '/homepage/featured-content', 'Homepage', 'Feature a lesson on the homepage', true, { lessonId: 1, sequenceNo: 0 }],
  ['patch', '/homepage/featured-content/{id}', 'Homepage', 'Update featured lesson placement', true, { sequenceNo: 1 }],
  ['delete', '/homepage/featured-content/{id}', 'Homepage', 'Remove a featured lesson', true],
  ['get', '/content/categories', 'Content Categories', 'List active categories by language', false],
  ['get', '/content/categories/{id}', 'Content Categories', 'Get one category by language', false],
  ['post', '/content/categories', 'Content Categories', 'Create a category with translations', true, { code: 'consent', translations: [{ languageCode: 'en', name: 'Consent' }] }],
  ['patch', '/content/categories/{id}', 'Content Categories', 'Update category order, visibility or translations', true, { isActive: true }],
  ['delete', '/content/categories/{id}', 'Content Categories', 'Delete an unused category', true],
  ['get', '/learning/modules', 'Learning Modules', 'List published modules with pagination and filters', false],
  ['get', '/learning/modules/{id}', 'Learning Modules', 'Get module details and published lessons', false],
  ['post', '/learning/modules', 'Learning Modules', 'Create a draft module and translations', true, { categoryId: 1, slug: 'consent-basics', translations: [{ languageCode: 'en', title: 'Consent basics' }] }],
  ['patch', '/learning/modules/{id}', 'Learning Modules', 'Update module and publication status', true, { status: 'published' }],
  ['delete', '/learning/modules/{id}', 'Learning Modules', 'Archive a module', true],
  ['get', '/learning/lessons', 'Lessons', 'List published lessons with pagination and search', false],
  ['get', '/learning/lessons/{id}', 'Lessons', 'Get a published lesson and its media', false],
  ['post', '/learning/lessons', 'Lessons', 'Create a draft lesson with translations and media', true, { moduleId: 1, sequenceNo: 1, translations: [{ languageCode: 'en', title: 'Lesson title' }] }],
  ['patch', '/learning/lessons/{id}', 'Lessons', 'Update a lesson and publication status', true, { status: 'published' }],
  ['delete', '/learning/lessons/{id}', 'Lessons', 'Archive a lesson', true],
  ['post', '/learning/lessons/{id}/progress', 'Learning Progress', 'Record authenticated user progress', true, { status: 'in_progress', lastPositionSeconds: 30 }],
  ['get', '/learning/progress', 'Learning Progress', 'List the authenticated user progress history', true],
  ['get', '/learning/progress/summary', 'Learning Progress', 'Summarize the authenticated user progress', true],
  ['get', '/learning/modules/{id}/progress', 'Learning Progress', 'Summarize progress for one module', true],
  ['get', '/quizzes', 'Quizzes', 'List published quizzes', false],
  ['get', '/quizzes/{id}', 'Quizzes', 'Get a quiz without correct-answer data', false],
  ['post', '/quizzes', 'Quizzes', 'Create a quiz with optional questions', true, { lessonId: 1, passingScore: 70 }],
  ['patch', '/quizzes/{id}', 'Quizzes', 'Update quiz threshold or publication status', true, { status: 'published' }],
  ['delete', '/quizzes/{id}', 'Quizzes', 'Delete a quiz without attempts', true],
  ['post', '/quizzes/{id}/questions', 'Quizzes', 'Add a question and translated options', true, { sequenceNo: 1, translations: [{ languageCode: 'en', question_text: 'Which response supports consent?' }], options: [] }],
  ['post', '/quizzes/{id}/attempts', 'Quiz Attempts', 'Start a quiz attempt', true],
  ['get', '/quizzes/{id}/attempts', 'Quiz Attempts', 'List the current user attempts for a quiz', true],
  ['get', '/quiz-attempts/{id}', 'Quiz Attempts', 'Get an owned quiz attempt', true],
  ['post', '/quiz-attempts/{id}/answers', 'Quiz Attempts', 'Save answers for an owned open attempt', true, { answers: [{ questionId: 1, selectedOptionId: 2 }] }],
  ['post', '/quiz-attempts/{id}/submit', 'Quiz Attempts', 'Submit and score an attempt transactionally', true],
  ['get', '/quiz-attempts/{id}/result', 'Quiz Attempts', 'Get an owned submitted attempt result', true],
  ['get', '/scenarios', 'Scenarios', 'List published scenarios by language', false],
  ['get', '/scenarios/{id}', 'Scenarios', 'Get published scenario steps and choices', false],
  ['post', '/scenarios', 'Scenarios', 'Create a draft scenario', true, { lessonId: 1, scenarioCode: 'bystander-choice', translations: [{ languageCode: 'en', title: 'A choice', opening_context: 'A situation.' }] }],
  ['patch', '/scenarios/{id}', 'Scenarios', 'Update scenario translations and publication status', true, { status: 'published' }],
  ['delete', '/scenarios/{id}', 'Scenarios', 'Archive a scenario', true],
  ['get', '/scenarios/{id}/steps', 'Scenarios', 'List translated scenario steps and choices', false],
  ['post', '/scenarios/{id}/steps', 'Scenarios', 'Add a translated scenario step', true, { sequenceNo: 1, translations: [{ languageCode: 'en', prompt_text: 'What would you do?' }] }],
  ['patch', '/scenario-steps/{stepId}', 'Scenarios', 'Update a step', true, { isTerminal: true }],
  ['delete', '/scenario-steps/{stepId}', 'Scenarios', 'Delete an unused step', true],
  ['post', '/scenario-steps/{stepId}/choices', 'Scenarios', 'Create a translated choice and validated branch', true, { sequenceNo: 1, translations: [{ languageCode: 'en', choice_text: 'Offer support' }] }],
  ['patch', '/scenario-choices/{choiceId}', 'Scenarios', 'Update a choice and branch', true, { nextStepId: 4 }],
  ['delete', '/scenario-choices/{choiceId}', 'Scenarios', 'Delete an unused choice', true],
  ['post', '/scenarios/{id}/start', 'Scenario Attempts', 'Start an attempt and receive the initial step', true],
  ['get', '/scenario-attempts', 'Scenario Attempts', 'List the authenticated user scenario history', true],
  ['get', '/scenario-attempts/{id}', 'Scenario Attempts', 'Get an owned attempt and current step', true],
  ['get', '/scenario-attempts/{id}/result', 'Scenario Attempts', 'Get an owned attempt result', true],
  ['post', '/scenario-attempts/{id}/respond', 'Scenario Attempts', 'Submit a valid current-step choice', true, { choiceId: 1 }],
  ['post', '/scenario-attempts/{id}/complete', 'Scenario Attempts', 'Complete an attempt at a terminal step', true],
  ['post', '/scenario-attempts/{id}/abandon', 'Scenario Attempts', 'Abandon an open attempt', true],
  ['get', '/scenario-progress', 'Scenario Attempts', 'Summarize the authenticated user scenario history', true],
  ['get', '/scenario-history', 'Scenario Attempts', 'Alias for the authenticated user scenario history', true],
];

for (const [method, route, tag, summary, protectedRoute, example] of operations) {
  const parameters = [...route.matchAll(/\{([^}]+)\}/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: { type: 'integer', minimum: 1 },
  }));
  const operation = {
    tags: [tag],
    summary,
    description: `Authentication: ${protectedRoute ? 'Bearer JWT required' : 'not required'}. ${protectedRoute ? 'Authorization is enforced by route permissions when applicable.' : 'Only published content is returned publicly.'}`,
    parameters,
    responses: {
      200: { description: 'Successful response', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiSuccess' } } } },
      400: { $ref: '#/components/responses/ValidationError' },
      401: { $ref: '#/components/responses/AuthenticationError' },
      403: { $ref: '#/components/responses/AuthorizationError' },
      404: { description: 'Resource not found' },
      409: { description: 'Conflicting resource state or unsupported schema-dependent operation' },
    },
  };
  if (protectedRoute) operation.security = [{ bearerAuth: [] }];
  if (example !== undefined) {
    operation.requestBody = {
      required: true,
      content: {
        'application/json': {
          schema: { type: 'object', additionalProperties: true },
          example,
        },
      },
    };
  }
  swaggerSpec.paths[route] ||= {};
  swaggerSpec.paths[route][method] = operation;
}

export { swaggerSpec };
