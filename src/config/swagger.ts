const bearerSecurity = [{ bearerAuth: [] }];

const jsonContent = (schema: Record<string, unknown>) => ({
  content: {
    'application/json': {
      schema,
    },
  },
});

const pathIdParameter = {
  in: 'path',
  name: 'id',
  required: true,
  schema: { type: 'string' },
};

const commonErrorResponses = {
  BadRequest: { $ref: '#/components/responses/BadRequest' },
  Unauthorized: { $ref: '#/components/responses/Unauthorized' },
  Forbidden: { $ref: '#/components/responses/Forbidden' },
  NotFound: { $ref: '#/components/responses/NotFound' },
  Conflict: { $ref: '#/components/responses/Conflict' },
};

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Team Task Tracker API',
    version: '1.0.0',
    description: 'REST API for a multi-tenant team task tracker with JWT auth, RBAC, Redis caching, and Prisma/PostgreSQL.',
  },
  servers: [{ url: process.env.SWAGGER_BASE_URL ?? 'http://localhost:3000' }],
  tags: [
    { name: 'Health', description: 'Operational health checks' },
    { name: 'Auth', description: 'Registration, login, token rotation, and session endpoints' },
    { name: 'Analytics', description: 'Organization-level aggregated task analytics' },
    { name: 'Events', description: 'Real-time server-sent event streams' },
    { name: 'Users', description: 'Organization user management endpoints' },
    { name: 'Projects', description: 'Project CRUD endpoints' },
    { name: 'Tasks', description: 'Task CRUD, filtering, pagination, and status workflow endpoints' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        required: ['status', 'code', 'message'],
        properties: {
          status: { type: 'integer', example: 400 },
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          message: { type: 'string', example: 'dueDate must be a future date' },
          details: { type: 'object', additionalProperties: true },
        },
      },
      MessageResponse: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string', example: 'Operation completed successfully' },
        },
      },
      PaginationMeta: {
        type: 'object',
        required: ['page', 'limit', 'total', 'totalPages'],
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 24 },
          totalPages: { type: 'integer', example: 3 },
        },
      },
      User: {
        type: 'object',
        required: ['id', 'organizationId', 'name', 'email', 'role', 'isActive', 'createdAt', 'updatedAt'],
        properties: {
          id: { type: 'string' },
          organizationId: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['ADMIN', 'MANAGER', 'MEMBER'] },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Project: {
        type: 'object',
        required: ['id', 'organizationId', 'name', 'createdById', 'createdAt', 'updatedAt'],
        properties: {
          id: { type: 'string' },
          organizationId: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string', nullable: true },
          createdById: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      TaskStatusHistory: {
        type: 'object',
        required: ['id', 'taskId', 'toStatus', 'changedById', 'changedAt'],
        properties: {
          id: { type: 'string' },
          taskId: { type: 'string' },
          fromStatus: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'], nullable: true },
          toStatus: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'] },
          changedById: { type: 'string' },
          changedAt: { type: 'string', format: 'date-time' },
        },
      },
      Task: {
        type: 'object',
        required: ['id', 'organizationId', 'projectId', 'title', 'priority', 'status', 'createdById', 'updatedById', 'createdAt', 'updatedAt'],
        properties: {
          id: { type: 'string' },
          organizationId: { type: 'string' },
          projectId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string', nullable: true },
          priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
          status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'] },
          assigneeId: { type: 'string', nullable: true },
          createdById: { type: 'string' },
          updatedById: { type: 'string' },
          dueDate: { type: 'string', format: 'date-time', nullable: true },
          completedAt: { type: 'string', format: 'date-time', nullable: true },
          lastActiveStatus: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'], nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          assignee: { allOf: [{ $ref: '#/components/schemas/User' }], nullable: true },
          project: { $ref: '#/components/schemas/Project' },
          statusHistory: {
            type: 'array',
            items: { $ref: '#/components/schemas/TaskStatusHistory' },
          },
        },
      },
      TaskListResponse: {
        type: 'object',
        required: ['items', 'meta', 'cached'],
        properties: {
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/Task' },
          },
          meta: { $ref: '#/components/schemas/PaginationMeta' },
          cached: { type: 'boolean', example: false },
        },
      },
      TaskAnalyticsRow: {
        type: 'object',
        required: ['userId', 'userName', 'overdueTaskCount', 'averageCompletionHours'],
        properties: {
          userId: { type: 'string', example: 'cm1xabc123' },
          userName: { type: 'string', example: 'Manager User' },
          overdueTaskCount: { type: 'integer', example: 5 },
          averageCompletionHours: { type: 'number', format: 'double', example: 18.4 },
        },
      },
      TaskStatusUpdatedEvent: {
        type: 'object',
        required: ['type', 'taskId', 'status'],
        properties: {
          type: { type: 'string', enum: ['TASK_STATUS_UPDATED'] },
          taskId: { type: 'string', example: 'task-123' },
          status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'], example: 'IN_REVIEW' },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['organizationName', 'organizationSlug', 'name', 'email', 'password'],
        properties: {
          organizationName: { type: 'string', example: 'Acme Inc' },
          organizationSlug: { type: 'string', example: 'acme-inc' },
          name: { type: 'string', example: 'Admin User' },
          email: { type: 'string', format: 'email', example: 'admin@example.com' },
          password: { type: 'string', format: 'password', example: 'Password123!' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['organizationSlug', 'email', 'password'],
        properties: {
          organizationSlug: { type: 'string', example: 'acme-inc' },
          email: { type: 'string', format: 'email', example: 'admin@example.com' },
          password: { type: 'string', format: 'password', example: 'Password123!' },
        },
      },
      RefreshRequest: {
        type: 'object',
        required: ['refreshToken'],
        properties: {
          refreshToken: { type: 'string' },
        },
      },
      AuthResponse: {
        type: 'object',
        required: ['message', 'user', 'accessToken', 'refreshToken'],
        properties: {
          message: { type: 'string', example: 'Login successful' },
          user: { $ref: '#/components/schemas/User' },
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
        },
      },
      RefreshResponse: {
        type: 'object',
        required: ['message', 'accessToken', 'refreshToken'],
        properties: {
          message: { type: 'string', example: 'Token refreshed successfully' },
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
        },
      },
      CreateUserRequest: {
        type: 'object',
        required: ['name', 'email', 'password', 'role'],
        properties: {
          name: { type: 'string', example: 'Manager User' },
          email: { type: 'string', format: 'email', example: 'manager@example.com' },
          password: { type: 'string', format: 'password', example: 'Password123!' },
          role: { type: 'string', enum: ['ADMIN', 'MANAGER', 'MEMBER'] },
        },
      },
      UpdateUserRequest: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' },
          role: { type: 'string', enum: ['ADMIN', 'MANAGER', 'MEMBER'] },
          isActive: { type: 'boolean' },
        },
        additionalProperties: false,
      },
      CreateProjectRequest: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'Launch API' },
          description: { type: 'string', nullable: true },
        },
      },
      UpdateProjectRequest: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string', nullable: true },
        },
        additionalProperties: false,
      },
      CreateTaskRequest: {
        type: 'object',
        required: ['projectId', 'title'],
        properties: {
          projectId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string', nullable: true },
          priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
          assigneeId: { type: 'string', nullable: true },
          dueDate: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      UpdateTaskRequest: {
        type: 'object',
        properties: {
          projectId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string', nullable: true },
          priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
          assigneeId: { type: 'string', nullable: true },
          dueDate: { type: 'string', format: 'date-time', nullable: true },
        },
        additionalProperties: false,
      },
      UpdateTaskStatusRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'] },
        },
      },
    },
    responses: {
      BadRequest: {
        description: 'Validation or business rule error',
        ...jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
      },
      Unauthorized: {
        description: 'Authentication failed',
        ...jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
      },
      Forbidden: {
        description: 'Caller lacks permission for this action',
        ...jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
      },
      NotFound: {
        description: 'Requested resource was not found',
        ...jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
      },
      Conflict: {
        description: 'Resource conflict',
        ...jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API health',
        responses: {
          '200': {
            description: 'API is reachable',
            ...jsonContent({
              type: 'object',
              properties: {
                status: { type: 'string', example: 'ok' },
              },
            }),
          },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Create an organization and its first admin user',
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/RegisterRequest' }),
        },
        responses: {
          '201': {
            description: 'Organization and admin user created',
            ...jsonContent({ $ref: '#/components/schemas/AuthResponse' }),
          },
          '400': commonErrorResponses.BadRequest,
          '409': commonErrorResponses.Conflict,
        },
      },
    },
    '/analytics/tasks': {
      get: {
        tags: ['Analytics'],
        summary: 'Get overdue task counts and average completion time per user',
        security: bearerSecurity,
        responses: {
          '200': {
            description: 'Aggregated analytics returned',
            ...jsonContent({
              type: 'array',
              items: { $ref: '#/components/schemas/TaskAnalyticsRow' },
            }),
          },
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
        },
      },
    },
    '/events': {
      get: {
        tags: ['Events'],
        summary: 'Subscribe to organization-scoped task status updates over SSE',
        security: bearerSecurity,
        responses: {
          '200': {
            description: 'SSE stream established',
            content: {
              'text/event-stream': {
                schema: {
                  type: 'string',
                  example: 'data: {"type":"TASK_STATUS_UPDATED","taskId":"task-123","status":"IN_REVIEW"}\n\n',
                },
              },
            },
          },
          '401': commonErrorResponses.Unauthorized,
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate a user by organization slug, email, and password',
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/LoginRequest' }),
        },
        responses: {
          '200': {
            description: 'Authentication successful',
            ...jsonContent({ $ref: '#/components/schemas/AuthResponse' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate a refresh token and issue a new access token pair',
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/RefreshRequest' }),
        },
        responses: {
          '200': {
            description: 'Token pair rotated successfully',
            ...jsonContent({ $ref: '#/components/schemas/RefreshResponse' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke the supplied refresh token',
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/RefreshRequest' }),
        },
        responses: {
          '200': {
            description: 'Refresh token revoked',
            ...jsonContent({ $ref: '#/components/schemas/MessageResponse' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Return the current authenticated user',
        security: bearerSecurity,
        responses: {
          '200': {
            description: 'Current user profile',
            ...jsonContent({ $ref: '#/components/schemas/User' }),
          },
          '401': commonErrorResponses.Unauthorized,
          '404': commonErrorResponses.NotFound,
        },
      },
    },
    '/users': {
      get: {
        tags: ['Users'],
        summary: 'List users in the current organization',
        security: bearerSecurity,
        responses: {
          '200': {
            description: 'Organization users returned',
            ...jsonContent({ type: 'array', items: { $ref: '#/components/schemas/User' } }),
          },
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
        },
      },
      post: {
        tags: ['Users'],
        summary: 'Create a user in the current organization',
        security: bearerSecurity,
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/CreateUserRequest' }),
        },
        responses: {
          '201': {
            description: 'User created',
            ...jsonContent({ $ref: '#/components/schemas/User' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '409': commonErrorResponses.Conflict,
        },
      },
    },
    '/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Get a single user from the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        responses: {
          '200': {
            description: 'User returned',
            ...jsonContent({ $ref: '#/components/schemas/User' }),
          },
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
        },
      },
      patch: {
        tags: ['Users'],
        summary: 'Update a user in the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/UpdateUserRequest' }),
        },
        responses: {
          '200': {
            description: 'User updated',
            ...jsonContent({ $ref: '#/components/schemas/User' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
          '409': commonErrorResponses.Conflict,
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Deactivate a user in the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        responses: {
          '200': {
            description: 'User deactivated',
            ...jsonContent({ $ref: '#/components/schemas/User' }),
          },
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
        },
      },
    },
    '/projects': {
      get: {
        tags: ['Projects'],
        summary: 'List projects in the current organization',
        security: bearerSecurity,
        responses: {
          '200': {
            description: 'Projects returned',
            ...jsonContent({ type: 'array', items: { $ref: '#/components/schemas/Project' } }),
          },
          '401': commonErrorResponses.Unauthorized,
        },
      },
      post: {
        tags: ['Projects'],
        summary: 'Create a project in the current organization',
        security: bearerSecurity,
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/CreateProjectRequest' }),
        },
        responses: {
          '201': {
            description: 'Project created',
            ...jsonContent({ $ref: '#/components/schemas/Project' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '409': commonErrorResponses.Conflict,
        },
      },
    },
    '/projects/{id}': {
      get: {
        tags: ['Projects'],
        summary: 'Get a project in the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        responses: {
          '200': {
            description: 'Project returned',
            ...jsonContent({ $ref: '#/components/schemas/Project' }),
          },
          '401': commonErrorResponses.Unauthorized,
          '404': commonErrorResponses.NotFound,
        },
      },
      patch: {
        tags: ['Projects'],
        summary: 'Update a project in the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/UpdateProjectRequest' }),
        },
        responses: {
          '200': {
            description: 'Project updated',
            ...jsonContent({ $ref: '#/components/schemas/Project' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
          '409': commonErrorResponses.Conflict,
        },
      },
      delete: {
        tags: ['Projects'],
        summary: 'Delete an empty project from the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        responses: {
          '200': {
            description: 'Project deleted',
            ...jsonContent({ $ref: '#/components/schemas/MessageResponse' }),
          },
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
          '409': commonErrorResponses.Conflict,
        },
      },
    },
    '/tasks': {
      get: {
        tags: ['Tasks'],
        summary: 'List tasks with pagination and filters',
        security: bearerSecurity,
        parameters: [
          { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 }, description: 'Page number' },
          { in: 'query', name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 }, description: 'Items per page' },
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'] }, description: 'Filter by task status' },
          { in: 'query', name: 'priority', schema: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] }, description: 'Filter by task priority' },
          { in: 'query', name: 'assigneeId', schema: { type: 'string' }, description: 'Filter by assignee id. Members are automatically restricted to themselves.' },
        ],
        responses: {
          '200': {
            description: 'Tasks returned',
            ...jsonContent({ $ref: '#/components/schemas/TaskListResponse' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
        },
      },
      post: {
        tags: ['Tasks'],
        summary: 'Create a task in the current organization',
        security: bearerSecurity,
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/CreateTaskRequest' }),
        },
        responses: {
          '201': {
            description: 'Task created',
            ...jsonContent({ $ref: '#/components/schemas/Task' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '409': commonErrorResponses.Conflict,
        },
      },
    },
    '/tasks/{id}': {
      get: {
        tags: ['Tasks'],
        summary: 'Get a task in the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        responses: {
          '200': {
            description: 'Task returned',
            ...jsonContent({ $ref: '#/components/schemas/Task' }),
          },
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
        },
      },
      patch: {
        tags: ['Tasks'],
        summary: 'Update task fields other than status',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/UpdateTaskRequest' }),
        },
        responses: {
          '200': {
            description: 'Task updated',
            ...jsonContent({ $ref: '#/components/schemas/Task' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
          '409': commonErrorResponses.Conflict,
        },
      },
      delete: {
        tags: ['Tasks'],
        summary: 'Delete a task in the current organization',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        responses: {
          '200': {
            description: 'Task deleted',
            ...jsonContent({ $ref: '#/components/schemas/MessageResponse' }),
          },
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
        },
      },
    },
    '/tasks/{id}/status': {
      patch: {
        tags: ['Tasks'],
        summary: 'Advance task status using the enforced workflow',
        security: bearerSecurity,
        parameters: [pathIdParameter],
        requestBody: {
          required: true,
          ...jsonContent({ $ref: '#/components/schemas/UpdateTaskStatusRequest' }),
        },
        responses: {
          '200': {
            description: 'Task status updated',
            ...jsonContent({ $ref: '#/components/schemas/Task' }),
          },
          '400': commonErrorResponses.BadRequest,
          '401': commonErrorResponses.Unauthorized,
          '403': commonErrorResponses.Forbidden,
          '404': commonErrorResponses.NotFound,
        },
      },
    },
  },
};
