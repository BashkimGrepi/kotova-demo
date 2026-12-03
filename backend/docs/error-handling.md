# Error Handling

## Overview

Smart Planner uses centralized exception handling to provide consistent API error responses and separate error handling from business logic.

## Components

| File | Responsibility |
|---|---|
| `core/exceptions.py` | Application-specific exceptions |
| `core/exception_handlers.py` | Mapping exceptions to HTTP responses |
| `schemas/error.py` | Structured error response models |

## Error Categories

- **Business rule errors:** Operations that violate scheduling requirements.
- **Not found errors:** Requests referencing nonexistent resources.
- **Validation errors:** Invalid request parameters or payloads.
- **Unexpected errors:** Internal application or infrastructure failures.

## Error Response

Errors are represented using structured responses containing a machine-readable error code and a human-readable message.

Example:

```json
{
    "code": "SHIFT_FULL",
    "message": "The shift has no available positions."
}
```

## Error Handling Flow

```mermaid
flowchart LR
    A[API Request] --> B[Application Logic]
    B --> C[Exception]
    C --> D[Exception Handler]
    D --> E[Structured HTTP Response]
```

## Data Integrity

Optimization proposals are revalidated before persistence. Invalid proposals must not result in partially applied scheduling changes.

## Related Documentation

- [Business Rules](business-rules.md)
- [API](api.md)