# API Integration

## Overview

The frontend communicates with the FastAPI backend through Axios. TanStack Query manages asynchronous requests and mutations.

## HTTP Client

The shared Axios client is located in `src/api/client.ts`.

It centralizes:

- API base URL configuration.
- Request timeouts.
- HTTP communication.
- Error normalization.

## Feature API Modules

| File | Responsibility |
|---|---|
| `planning/api/planningApi.ts` | Retrieve weekly planning data |
| `optimization/api/optimization.ts` | Run optimization and apply proposals |
| `demo/api/demoApi.ts` | Reset demonstration data |

Feature-specific hooks connect API functions to the application interface.

## API Communication Flow

```mermaid
flowchart LR
    A[UI Component] --> B[Custom Hook]
    B --> C[Feature API]
    C --> D[Axios Client]
    D --> E[Backend]
```

## Error Handling

API errors are normalized into a consistent `ApiError` representation.

| File | Responsibility |
|---|---|
| `api/errors.ts` | Normalize HTTP, network, timeout, and validation errors |
| `api/operationErrors.ts` | Classify uncertain operation outcomes and stale optimization errors |
| `planning/utils/operationFeedback.ts` | Generate user-facing operation feedback |

This separation keeps error classification and feedback logic outside UI components.

## Request Safety

Write operations are not automatically retried to avoid unintended duplicate operations.

When the outcome of a write operation is uncertain, the application refreshes planning data to establish the current backend state.

## Related Documentation

- [Backend API](../../backend/docs/api.md)
- [State Management](state-management.md)
- [Configuration](configuration.md)