# Prompt 03 — Backend API Core (Auth, Users, Songs, Venues, Machines)

## Context
The monorepo and database are set up (prompts 01-02). Now build the core REST API layer — authentication, user management, song catalog, venue management, and machine registration. Payment and queue APIs come in later prompts.

## Prerequisites
- Prompt 01 completed (project structure, Express skeleton)
- Prompt 02 completed (database schema, Prisma client, seed data)

## Task
Implement the core backend REST API with authentication, authorization, and CRUD operations for the main entities.

## Authentication System

### Auth Flow
1. **Registration**: `POST /api/auth/register` — creates user + wallet (for customers)
2. **Login**: `POST /api/auth/login` — returns JWT access token + refresh token
3. **Refresh**: `POST /api/auth/refresh` — exchanges refresh token for new access token
4. **Me**: `GET /api/auth/me` — returns current user profile

### JWT Strategy
- Access token: 15 minutes expiry, contains `{ userId, role }`
- Refresh token: 7 days expiry, stored in httpOnly cookie
- Use `jsonwebtoken` library
- Hash refresh tokens before storing (use bcrypt or sha256)

### Auth Middleware
```typescript
// middleware/auth.ts
export const authenticate = async (req, res, next) => {
  // Extract Bearer token from Authorization header
  // Verify JWT, attach user to req.user
  // Return 401 if invalid/expired
};

export const authorize = (...roles: UserRole[]) => {
  // Check if req.user.role is in allowed roles
  // Return 403 if not authorized
};
```

### Password Handling
- Hash with bcrypt (12 salt rounds)
- Never return passwordHash in API responses
- Minimum 6 characters

## API Endpoints

### Auth Module (`/api/auth/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/register` | Public | Register new user (customer by default) |
| POST | `/login` | Public | Login with email + password |
| POST | `/refresh` | Public | Refresh access token |
| GET | `/me` | Authenticated | Get current user profile |
| PATCH | `/me` | Authenticated | Update own profile (name, phone, avatar) |
| POST | `/change-password` | Authenticated | Change own password |

**POST /register** request body:
```json
{
  "email": "user@example.com",
  "password": "min6chars",
  "name": "João Silva",
  "phone": "+5511999999999"  // optional
}
```

**POST /login** response:
```json
{
  "accessToken": "eyJ...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "João Silva",
    "role": "CUSTOMER",
    "wallet": { "id": "uuid", "balance": 0 }
  }
}
```
- Refresh token set as httpOnly cookie.

### Users Module (`/api/users/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | ADMIN | List all users (paginated, filterable by role) |
| GET | `/:id` | ADMIN, EMPLOYEE | Get user by ID |
| PATCH | `/:id` | ADMIN | Update user (role, isActive) |
| DELETE | `/:id` | ADMIN | Soft-deactivate user (set isActive=false) |
| POST | `/create-staff` | ADMIN | Create EMPLOYEE or BAR_OWNER user |

**Pagination format** (use consistently across all list endpoints):
```json
{
  "data": [...],
  "meta": {
    "total": 150,
    "page": 1,
    "perPage": 20,
    "totalPages": 8
  }
}
```

### Songs Module (`/api/songs/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | Authenticated | List/search songs (paginated) |
| GET | `/:id` | Authenticated | Get song details |
| POST | `/` | ADMIN | Add new song |
| PATCH | `/:id` | ADMIN | Update song metadata |
| DELETE | `/:id` | ADMIN | Soft-deactivate song |
| GET | `/artists` | Authenticated | List artists (paginated) |
| GET | `/artists/:id` | Authenticated | Get artist with songs |
| GET | `/genres` | Authenticated | List all genres |
| GET | `/genres/:id/songs` | Authenticated | List songs by genre |

**GET /songs query parameters**:
- `search` — search by title or artist name (case-insensitive, partial match)
- `artistId` — filter by artist
- `genreId` — filter by genre
- `page` — page number (default 1)
- `perPage` — items per page (default 20, max 100)
- `sortBy` — `title`, `artist`, `createdAt` (default `title`)
- `sortOrder` — `asc` or `desc` (default `asc`)

**Song search implementation**:
```typescript
// Use Prisma's contains for search (case-insensitive with PostgreSQL)
where: {
  isActive: true,
  OR: [
    { title: { contains: search, mode: 'insensitive' } },
    { artist: { name: { contains: search, mode: 'insensitive' } } },
  ],
}
```

### Venues Module (`/api/venues/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | ADMIN, EMPLOYEE | List all venues (paginated, filterable) |
| GET | `/:id` | ADMIN, EMPLOYEE, BAR_OWNER(own) | Get venue details |
| POST | `/` | ADMIN | Create new venue |
| PATCH | `/:id` | ADMIN, BAR_OWNER(own) | Update venue |
| GET | `/:id/machines` | ADMIN, EMPLOYEE, BAR_OWNER(own) | List machines for venue |
| GET | `/:id/stats` | ADMIN, BAR_OWNER(own) | Revenue stats (daily, monthly) |
| PATCH | `/:id/pricing` | ADMIN, BAR_OWNER(own) | Update song pricing |
| PATCH | `/:id/commission` | ADMIN | Update commission config |

**Ownership check middleware**:
BAR_OWNER users can only access their own venue. Create a reusable middleware:
```typescript
export const checkVenueAccess = async (req, res, next) => {
  const { role, id: userId } = req.user;
  if (role === 'ADMIN' || role === 'EMPLOYEE') return next();
  if (role === 'BAR_OWNER') {
    const venue = await prisma.venue.findFirst({ where: { id: req.params.id, ownerId: userId } });
    if (!venue) return res.status(403).json({ error: 'Access denied' });
    return next();
  }
  return res.status(403).json({ error: 'Access denied' });
};
```

### Machines Module (`/api/machines/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | ADMIN, EMPLOYEE | List all machines (filterable by status, venue) |
| GET | `/:id` | ADMIN, EMPLOYEE, BAR_OWNER(own) | Get machine details |
| POST | `/` | ADMIN | Register new machine |
| PATCH | `/:id` | ADMIN | Update machine info |
| POST | `/:id/heartbeat` | Machine auth | Machine sends heartbeat |
| GET | `/:id/alerts` | ADMIN, EMPLOYEE, BAR_OWNER(own) | Get machine alerts |
| PATCH | `/alerts/:alertId/resolve` | ADMIN, EMPLOYEE | Resolve an alert |

**Heartbeat endpoint**:
- Called by the Android TV app every 30 seconds
- Updates `lastHeartbeat` timestamp and `status` to ONLINE
- Machine auth via a unique machine API key (generated on machine registration)
- If no heartbeat for 2 minutes, a background job marks machine as OFFLINE and creates an alert

**Machine status logic**:
```
ONLINE:  heartbeat received within last 2 minutes
OFFLINE: no heartbeat for 2+ minutes
ERROR:   machine reported an error via heartbeat
MAINTENANCE: manually set by admin
```

## Middleware Stack

### Request Validation (using Zod)
```typescript
// middleware/validate.ts
import { ZodSchema } from 'zod';

export const validate = (schema: ZodSchema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.error.issues,
    });
  }
  // Replace req.body/query/params with parsed (and transformed) values
  req.body = result.data.body;
  req.query = result.data.query;
  req.params = result.data.params;
  next();
};
```

### Global Error Handler
```typescript
// middleware/errorHandler.ts
export const errorHandler = (err, req, res, next) => {
  logger.error(err.message, { stack: err.stack, path: req.path });

  if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Resource already exists' });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Resource not found' });
    }
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
```

### Rate Limiter
```typescript
// General: 100 requests per 15 minutes per IP
// Auth endpoints: 10 requests per 15 minutes per IP
// Payment endpoints: 30 requests per 15 minutes per user
```

## Background Job: Machine Status Checker
- Run every 60 seconds (use `setInterval` or `node-cron`)
- Query all machines where `lastHeartbeat < NOW() - 2 minutes` and `status = ONLINE`
- Set their status to `OFFLINE`
- Create a `MachineAlert` with type `OFFLINE`
- Emit WebSocket event to admin/bar_owner dashboards (WebSocket setup is prompt 05, but design the alert creation here)

## Response Format Standards

**Success**:
```json
{ "data": { ... } }                    // single item
{ "data": [...], "meta": { ... } }     // paginated list
```

**Error**:
```json
{ "error": "Human-readable message", "details": [...] }  // validation
{ "error": "Human-readable message" }                     // other errors
```

## Acceptance Criteria
- [ ] All auth endpoints work (register, login, refresh, me)
- [ ] JWT authentication protects all non-public routes
- [ ] Role-based authorization correctly restricts access
- [ ] Song search returns results matching title or artist name
- [ ] Pagination works consistently across all list endpoints
- [ ] Machine heartbeat updates status and timestamp
- [ ] Background job detects offline machines and creates alerts
- [ ] Validation rejects malformed requests with clear error messages
- [ ] Rate limiting prevents abuse on auth endpoints
- [ ] All responses follow the standard format
- [ ] No passwordHash fields leak in any API response

## Do NOT
- Do not implement payment endpoints (that's prompt 04)
- Do not implement queue management (that's prompt 05)
- Do not implement WebSocket events (that's prompt 05)
- Do not implement file upload for songs (use URL references for now)
- Do not implement email verification or password reset (post-MVP)
