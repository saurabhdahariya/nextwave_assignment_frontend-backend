# Team Task Tracker

Full-stack team task tracker built with Node.js, Express, TypeScript, PostgreSQL, Prisma, Redis, JWT, Swagger, Docker, and a React + Rsbuild frontend.

## Quick start

```bash
docker compose up --build
```

After startup:

- Frontend: `http://localhost:3001`
- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/docs`
- OpenAPI JSON: `http://localhost:3000/openapi.json`

Seeded demo users:

- Organization slug: `demo-org`
- `admin@example.com` / `Password123!`
- `manager@example.com` / `Password123!`
- `member@example.com` / `Password123!`

Use the frontend login page with:

- `organizationSlug`: `demo-org`
- one of the seeded email/password pairs above

Login requests are tenant-aware and require:

- `organizationSlug`
- `email`
- `password`

Example login payload:

```json
{
  "organizationSlug": "demo-org",
  "email": "admin@example.com",
  "password": "Password123!"
}
```

## Scripts

- `npm run dev`
- `npm run build`
- `npm test`
- `npm run prisma:generate`
- `npm run prisma:push`

Frontend scripts live in `frontend/`:

- `npm run dev`
- `npm run build`
- `npm run preview`

## Architecture summary

- Modular monolith with thin controllers and service-focused business logic
- Prisma ORM over PostgreSQL
- Redis cache-aside strategy for task lists scoped per assignee
- Middleware-based authentication and RBAC enforcement
- Explicit task status transition policy enforced server-side

## RBAC

- `ADMIN`: manage users, projects, tasks within the organization
- `MANAGER`: manage projects and tasks, assign members
- `MEMBER`: view only assigned tasks and update status only on assigned tasks

RBAC is enforced in middleware before controller execution.

## Database design

Main tables:

- `organizations`
- `users`
- `projects`
- `tasks`
- `refresh_tokens`
- `task_status_history`

Users can share the same email across different organizations. Authentication is tenant-aware and resolves a user by `organization.slug + email` instead of global email alone.

### Indexes

The `tasks` table includes indexes on:

- `organizationId + status`
- `organizationId + assigneeId`
- `organizationId + dueDate`
- `organizationId + assigneeId + status + priority + dueDate`

## DB design decision

`tasks` stores `organizationId` directly even though it can be derived through `project -> organization`. This intentionally denormalizes one foreign key to simplify org-scoped authorization checks, reduce join-heavy filtering, and make the required `status`, `assignee`, and `due_date` query patterns faster and easier to audit.

## Refresh token rotation

- Access tokens are short lived
- Refresh tokens are stored hashed in the database
- Each refresh token belongs to a token family
- On refresh, the current token is revoked and replaced atomically
- If a revoked token is replayed, the full family is revoked

## Task status transitions

Allowed forward flow:

- `TODO -> IN_PROGRESS -> IN_REVIEW -> DONE`
- `TODO | IN_PROGRESS | IN_REVIEW -> BLOCKED`
- `BLOCKED -> last_active_status`

Only the assignee or a manager may update task status.

## Caching strategy

Redis caches paginated task-list responses **per assignee** using versioned cache keys.

Example key shape:

- `tasks:list:org:{orgId}:assignee:{assigneeId}:v:{version}:page:{page}:limit:{limit}:status:{status}:priority:{priority}`

## Cache invalidation strategy

The API does not scan and delete list keys directly. Instead, it keeps a per-assignee cache version key:

- `tasks:list:version:org:{orgId}:assignee:{assigneeId}`

When task data changes in a way that affects list results, the version is incremented for the affected assignee(s). This invalidates all filtered and paginated variants in O(1).

Invalidation happens on:

- task create
- task update
- task status change
- task delete
- task reassignment (both old and new assignee versions are bumped)

## Real-time notifications

Authenticated clients can subscribe to `GET /events` for organization-scoped server-sent events.

When a task status changes, the API emits:

```json
{
  "type": "TASK_STATUS_UPDATED",
  "taskId": "task-123",
  "status": "IN_REVIEW"
}
```

The SSE implementation is in-memory and intentionally simple. It is suitable for a single API instance and does not use Redis pub/sub.

## Error response shape

```json
{
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "dueDate must be a future date"
}
```

## Tests

Included critical-flow tests cover:

- tenant-aware login with duplicate emails across organizations
- refresh token rotation and replay detection
- task status transition policy
- task RBAC middleware for member task access

Run with:

```bash
npm test
```

## What I would improve with more time

- add end-to-end integration tests against PostgreSQL + Redis containers
- add structured logging and request correlation IDs
- add analytics endpoint for overdue counts and completion-time aggregation
- add optimistic concurrency for task updates
- add invite-based organization onboarding and multi-device session management