# CleanPlanner – System Architecture

## 1. Architecture Overview

CleanPlanner follows a layered modular monolith architecture. The backend separates HTTP communication, business logic, optimization, and database operations into dedicated components.

This structure improves maintainability, testability, and separation of concerns without introducing unnecessary infrastructure.

```mermaid
flowchart TD
    A[React Frontend - Planned] --> B[FastAPI REST API]
    B --> C[Service Layer]
    C --> D[Optimization Engine]
    C --> E[SQLAlchemy ORM]
    D --> F[OR-Tools CP-SAT]
    E --> G[(PostgreSQL)]
```

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| FastAPI | REST API framework |
| Pydantic | Request validation and response serialization |
| SQLAlchemy | Database access and ORM |
| PostgreSQL | Relational database |
| Alembic | Database migrations |
| OR-Tools CP-SAT | Constraint-based scheduling optimization |
| Pytest | Automated testing |
| Docker | Local database environment |

React and TypeScript are planned for the frontend implementation.

## 3. Project Structure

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
├── tests/
├── docs/
├── requirements.txt
└── .env.example
```

## 4. Component Responsibilities

| Component | Responsibility |
|---|---|
| `api/` | HTTP endpoints and dependency injection |
| `core/` | Configuration, exceptions, error handling, and time utilities |
| `db/` | Database connection and session management |
| `models/` | SQLAlchemy database models and relationships |
| `schemas/` | Pydantic request and response contracts |
| `services/` | Business logic, orchestration, and transaction management |
| `optimization/` | Candidate generation, CP-SAT modeling, solving, and result generation |
| `seed/` | Demonstration dataset generation |
| `tests/` | Automated tests |
| `alembic/` | Database schema migrations |

## 5. Optimization Engine

The optimization engine is separated from the HTTP API and organized into focused modules.

| Module | Responsibility |
|---|---|
| `data_loader.py` | Load scheduling data and existing assignments |
| `candidate_generator.py` | Identify eligible employee-shift combinations |
| `model_builder.py` | Create the CP-SAT model and decision variables |
| `constraints.py` | Define mandatory scheduling constraints |
| `objectives.py` | Define prioritized optimization objectives |
| `solver.py` | Execute the optimization model |
| `result_builder.py` | Generate proposals, explanations, and projected metrics |

The optimization service coordinates these components without implementing their internal logic.

## 6. Request Flows

### Optimization Run

```mermaid
flowchart TD
    A[POST /api/optimization/run] --> B[Validate Request]
    B --> C[Optimization Service]
    C --> D[Load Read-Only Database Snapshot]
    D --> E[Generate Candidates]
    E --> F[Build CP-SAT Model]
    F --> G[Apply Constraints and Objectives]
    G --> H[Solve Model]
    H --> I[Build Optimization Response]
```

Optimization generates proposals without modifying existing database records.

### Optimization Apply

```mermaid
flowchart TD
    A[POST /api/optimization/apply] --> B[Validate Request]
    B --> C[Assignment Service]
    C --> D[Begin Transaction]
    D --> E[Lock Resources]
    E --> F[Revalidate and Create Assignments]
    F --> G{All Assignments Valid?}
    G -->|Yes| H[Commit Transaction]
    G -->|No| I[Rollback Transaction]
    H --> J[Success Response]
    I --> K[Error Response]
```

Optimization proposals are not stored separately. The client submits the selected proposal for validation and persistence.

## 7. Cross-Cutting Concerns

- **Validation:** Pydantic validates API inputs, while shared scheduling rules enforce business requirements.
- **Error handling:** Centralized exception handlers translate application exceptions into consistent HTTP responses.
- **Transactions:** Service-level transaction management protects assignment consistency.
- **Configuration:** Environment variables provide database and optimization settings.
- **Logging:** Application logging records optimization execution and unexpected errors.
- **Time management:** Timestamps are handled in UTC, while planning weeks follow the Europe/Helsinki time zone.

## 8. Architectural Decisions

The architecture intentionally avoids unnecessary complexity:

- A modular monolith instead of microservices.
- Synchronous endpoints for synchronous database and optimization operations.
- Shared business rules instead of duplicated validation logic.
- Stateless optimization proposals instead of a separate persistence model.
- Direct optimization execution instead of background job infrastructure.

These decisions reflect the scope of the MVP: delivering a reliable and maintainable Smart Fill optimization workflow.