# Backend Architecture

## 1. Architecture Overview

Smart Planner follows a layered monolithic architecture, separating HTTP communication, business logic, optimization, data validation, and database access into dedicated modules.

The backend is deployed as a single FastAPI application. This approach keeps development, testing, and deployment straightforward while maintaining clear separation of responsibilities.

```mermaid
flowchart TD
    Client[React Frontend] --> API[FastAPI API Layer]
    API --> Services[Service Layer]
    API --> Schemas[Pydantic Schemas]
    Services --> Optimization[Optimization Engine]
    Services --> Models[SQLAlchemy Models]
    Optimization --> Models
    Models --> DB[(PostgreSQL)]
```

## 2. Directory Structure

```text
backend/
├── app/
│   ├── api/
│   ├── core/
│   ├── db/
│   ├── models/
│   ├── optimization/
│   ├── schemas/
│   ├── seed/
│   ├── services/
│   └── main.py
├── alembic/
├── docs/
└── tests/
```

| Module | Responsibility |
|---|---|
| `api/` | HTTP endpoints, routing and dependency injection |
| `core/` | Configuration, constants, exceptions and shared utilities |
| `db/` | Database connection, session management and declarative base |
| `models/` | SQLAlchemy models, relationships and database constraints |
| `optimization/` | Constraint-based optimization engine |
| `schemas/` | Pydantic request and response models |
| `seed/` | Fictional demo data generation |
| `services/` | Business logic and application orchestration |
| `main.py` | Application initialization and middleware registration |
| `alembic/` | Database schema migrations |
| `tests/` | Automated backend tests |

## 3. API Layer

The API layer provides the HTTP interface between the frontend and backend.

Its responsibilities include:

- Defining REST API endpoints.
- Validating incoming requests using Pydantic schemas.
- Providing database sessions through dependency injection.
- Delegating business operations to services.
- Returning structured HTTP responses.

Application routes are registered through `api/router.py` under the `/api` prefix.

Interactive API documentation is generated automatically by FastAPI.

## 4. Service Layer

The service layer contains application-specific business logic and coordinates operations between the API, database, and optimization engine.

| File | Responsibility |
|---|---|
| `assignment_service.py` | Employee assignment validation and persistence |
| `optimization_service.py` | Optimization workflow orchestration and proposal application |
| `planning_service.py` | Weekly planning data and scheduling metrics |
| `scheduling_rules.py` | Shared scheduling rules and constraint validation |
| `workload_service.py` | Employee workload calculations |

Separating business logic from HTTP endpoints improves maintainability and allows application behavior to be tested independently of the HTTP layer.

## 5. Optimization Engine

The optimization engine is separated from the application service layer and organized into specialized modules.

```text
optimization/
├── candidate_generator.py
├── constraints.py
├── data_loader.py
├── model_builder.py
├── objectives.py
├── result_builder.py
└── solver.py
```

| Module | Responsibility |
|---|---|
| `data_loader.py` | Loading and preparing scheduling data |
| `candidate_generator.py` | Identifying potential employee-shift combinations |
| `model_builder.py` | Constructing the CP-SAT optimization model |
| `constraints.py` | Defining mandatory scheduling constraints |
| `objectives.py` | Defining optimization objectives |
| `solver.py` | Executing the solver and handling solver results |
| `result_builder.py` | Transforming optimization results into application responses |

This separation allows candidate generation, constraint construction, objectives, solver execution, and result processing to be developed and tested independently.

For algorithm details, see [Optimization](optimization.md).

## 6. Data Access and Persistence

PostgreSQL is used as the persistent data store, with SQLAlchemy providing object-relational mapping and database access.

The `db/` module contains the database session configuration and declarative base.

SQLAlchemy models define the persistent entities, their relationships, and database-level constraints.

Pydantic schemas are kept separate from ORM models to distinguish API contracts from database representations.

Alembic manages database schema changes through version-controlled migrations.

For database details, see [Database](database.md).

## 7. Shared Application Components

The `core/` module contains functionality shared across the backend.

| File | Responsibility |
|---|---|
| `config.py` | Application configuration and environment variable validation |
| `constants.py` | Shared constants and configuration defaults |
| `exceptions.py` | Application-specific exceptions |
| `exception_handlers.py` | Centralized HTTP error handling |
| `time_utils.py` | Timezone-aware date and time operations |

Centralizing shared functionality reduces duplication and promotes consistent behavior across application modules.

## 8. Optimization Request Lifecycle

Optimization and persistence are intentionally separated into two operations.

```mermaid
sequenceDiagram
    participant Client as Frontend
    participant API as FastAPI
    participant Service as Optimization Service
    participant Engine as Optimization Engine
    participant DB as PostgreSQL

    Client->>API: POST /api/optimization/run
    API->>Service: Run optimization
    Service->>Engine: Generate solution
    Engine->>DB: Load scheduling data
    DB-->>Engine: Current scheduling data
    Engine-->>Service: Optimization result
    Service-->>API: Assignment proposals
    API-->>Client: Preview result

    Note over Client: User reviews proposals

    Client->>API: POST /api/optimization/apply
    API->>Service: Apply proposals
    Service->>DB: Revalidate against current data
    Service->>DB: Persist valid assignments
    DB-->>Service: Saved assignments
    Service-->>API: Apply result
    API-->>Client: Confirmation
```

### Run Optimization

The optimization engine generates assignment proposals based on the current scheduling data without modifying existing assignments.

### Apply Optimization

Approved proposals are submitted separately. The backend validates the proposed assignments against current scheduling data before persistence.

This separation prevents optimization results from automatically modifying the schedule and keeps the supervisor in control of scheduling decisions.

## 9. Architectural Decisions

| Decision | Rationale |
|---|---|
| Layered monolith | Avoids unnecessary distributed system complexity |
| Dedicated optimization module | Separates mathematical optimization from application logic |
| Backend-side validation | Prevents reliance on frontend validation for data integrity |
| Separate ORM models and schemas | Separates persistence concerns from API contracts |
| Centralized exception handling | Provides consistent API error responses |
| Centralized configuration | Separates environment-specific settings from application logic |
| Synchronous optimization | Avoids unnecessary background workers and message queues |
| Separate optimization and persistence | Enables human review before database changes |
| No dedicated proposal table | Avoids additional persistence complexity for temporary optimization results |

The architecture is intentionally scoped to the requirements of the demonstration. Additional abstraction layers and infrastructure should only be introduced when justified by concrete requirements.

## 10. Related Documentation

- [Database](database.md)
- [Business Rules](business-rules.md)
- [Optimization](optimization.md)
- [API](api.md)
- [Error Handling](error-handling.md)
- [Testing](testing.md)
- [Configuration](configuration.md)