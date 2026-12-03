# REST API

## Overview

Smart Planner exposes a REST API built with FastAPI. Requests and responses use JSON, with Pydantic providing data validation and serialization.

Application endpoints use the `/api` prefix.

## API Documentation

Interactive API documentation and detailed request and response schemas are available through Swagger UI.

- Local: http://localhost:8000/docs
- Live demo: https://smart-planner-api-20ds.onrender.com/docs

The OpenAPI specification is available at `/openapi.json`.

## Main Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/planning-board` | Retrieve weekly scheduling data, staffing metrics, and employee workloads. |
| POST | `/api/optimization/run` | Generate optimized assignment proposals without modifying the database. |
| POST | `/api/optimization/apply` | Validate and persist approved assignment proposals. |
| POST | `/api/demo/reset` | Restore the original demonstration data. |
| GET | `/health` | Check application availability. |
| GET | `/health/db` | Check database connectivity. |

## Resource Endpoints

Additional resource endpoints are organized into the following API modules:

- Employees
- Customers
- Shifts
- Assignments
- Unavailabilities

See Swagger UI for supported operations and parameters.

## Planning Period

Weekly planning and optimization operations use a `week_start` value in `YYYY-MM-DD` format, representing Monday in the Europe/Helsinki timezone.

Example:

```http
GET /api/planning-board?week_start=2026-11-30
```

## HTTP Status Codes

| Status | Meaning |
|---|---|
| `200 OK` | Successful request |
| `201 Created` | Resource successfully created |
| `404 Not Found` | Requested resource does not exist |
| `409 Conflict` | Business rule violation or conflicting application state |
| `422 Unprocessable Entity` | Request validation failed |
| `500 Internal Server Error` | Unexpected server error |
| `503 Service Unavailable` | Required service is unavailable |

For error response details, see [Error Handling](error-handling.md).

## Access and Security

The published demonstration uses fictional data and does not require authentication.

CORS restricts cross-origin browser access to configured origins. It does not provide authentication or authorization.

The API is intended for demonstration purposes rather than production workforce management.