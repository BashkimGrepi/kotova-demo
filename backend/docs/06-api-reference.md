# CleanPlanner – API Reference

## 1. Overview

CleanPlanner exposes a REST API implemented with FastAPI.

The API provides access to scheduling data, assignment management, planning metrics, and Smart Fill optimization.

| Resource | URL |
|---|---|
| Local server | `http://localhost:8000` |
| API base path | `/api` |
| Swagger UI | `/docs` |
| OpenAPI specification | `/openapi.json` |

Request validation and response serialization are handled by Pydantic.

## 2. Planning Board

### GET /api/planning-board

Returns the scheduling situation for a selected planning week.

**Example request:**

```http
GET /api/planning-board?week_start=2026-11-30
```

The response includes:

- Employees and customer shifts.
- Existing assignments.
- Employee unavailability.
- Employee workloads.
- Staffing metrics.

The selected planning week begins on Monday.

## 3. Assignment Management

### POST /api/assignments

Creates an individual employee assignment.

**Request body:**

```json
{
  "employee_id": 13,
  "shift_id": 1
}
```

The assignment is validated against shared scheduling rules before persistence.

**Success status:** `201 Created`

### DELETE /api/assignments/{assignment_id}

Removes an existing assignment from a pending shift.

The operation validates the assignment and shift state before deletion.

## 4. Smart Fill Optimization

### POST /api/optimization/run

Generates optimization proposals for a selected planning week without modifying the database.

**Request body:**

```json
{
  "week_start": "2026-11-30"
}
```

**Success status:** `200 OK`

| Response Field | Description |
|---|---|
| `solver_status` | Optimization outcome |
| `week_start` | Selected planning week |
| `proposed_assignments` | Generated employee-shift assignments |
| `unfilled_shifts` | Remaining staffing gaps and explanations |
| `metrics` | Current and projected staffing metrics |
| `workloads` | Current and projected employee workloads |
| `decision_variable_count` | Number of assignment decision variables |
| `execution_time_seconds` | Total optimization service execution time |

A successful HTTP response does not necessarily indicate that all staffing positions have been filled. The solver status and projected metrics describe the optimization outcome.

### POST /api/optimization/apply

Validates and persists a batch of proposed assignments.

**Request body:**

```json
{
  "week_start": "2026-11-30",
  "proposed_assignments": [
    {
      "employee_id": 13,
      "shift_id": 1
    },
    {
      "employee_id": 12,
      "shift_id": 2
    }
  ]
}
```

**Example response:**

```json
{
  "week_start": "2026-11-30",
  "created_count": 2,
  "assignments": [
    {
      "id": 100,
      "employee_id": 13,
      "shift_id": 1,
      "created_at": "2026-12-01T10:00:00Z"
    },
    {
      "id": 101,
      "employee_id": 12,
      "shift_id": 2,
      "created_at": "2026-12-01T10:00:00Z"
    }
  ]
}
```

**Success status:** `201 Created`

All assignments are revalidated against the current database state and persisted within a single transaction.

Empty batches, duplicate employee-shift combinations, and invalid planning dates are rejected.

If any assignment violates a scheduling rule, the entire batch is rolled back.

## 5. Supporting Resources

Additional API routers provide access to the following scheduling resources:

| Resource | Purpose |
|---|---|
| Employees | Employee information, skills, and working hour limits |
| Customers | Customer and service location information |
| Shifts | Scheduled work and staffing requirements |
| Unavailabilities | Employee unavailable time intervals |

The complete endpoint definitions and response schemas are available through Swagger UI.

## 6. Health Checks

The database health endpoint checks database connectivity.

```http
GET /health/db
```

A successful response indicates that the application can communicate with the database.

Database connectivity failures return `503 Service Unavailable`.

## 7. HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 OK | Successful request or optimization execution |
| 201 Created | Assignments successfully created |
| 404 Not Found | Requested resource does not exist |
| 409 Conflict | Scheduling business rule violation |
| 422 Unprocessable Content | Invalid request data |
| 500 Internal Server Error | Unexpected application or data consistency error |
| 503 Service Unavailable | Database connectivity failure classified as unavailable |

### Business Rule Error Example

```json
{
  "code": "SHIFT_FULL",
  "message": "Shift has no available employee slots."
}
```

Centralized exception handlers ensure consistent error response structures.

## 8. Smart Fill API Workflow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Database

    Client->>API: GET /api/planning-board
    API->>Database: Load scheduling data
    API-->>Client: Current planning board

    Client->>API: POST /api/optimization/run
    API->>Database: Load read-only snapshot
    API->>API: Execute CP-SAT optimization
    API-->>Client: Optimization proposal

    Note over Client: Review and approve proposal

    Client->>API: POST /api/optimization/apply
    API->>Database: Lock, validate and persist
    API-->>Client: Created assignments

    Client->>API: GET /api/planning-board
    API-->>Client: Updated planning board
```

## 9. API Design Principles

- Thin endpoints delegate business logic to the service layer.
- Pydantic schemas define explicit request and response contracts.
- Optimization execution does not modify scheduling data.
- Assignment approval requires server-side revalidation.
- Optimization proposals are stateless.
- Assignment batches are persisted atomically.
- Errors are handled centrally.

The current API is intended for demonstration purposes. Authentication and production access controls are outside the current MVP implementation.