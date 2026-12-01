# CleanPlanner – Technical Decisions

## 1. Overview

CleanPlanner prioritizes correctness, maintainability, and simplicity. Technical decisions are guided by pragmatic software engineering principles and the project's primary objective: automating workforce scheduling through Smart Fill optimization.

## 2. Technology Decisions

| Decision | Rationale | Trade-off |
|---|---|---|
| Python | Strong optimization ecosystem and straightforward development. | Less suitable for some CPU-intensive operations implemented directly in Python. |
| FastAPI | Explicit API contracts, automatic validation, and OpenAPI documentation. | Requires careful separation of business logic from endpoints. |
| PostgreSQL | Relational integrity, transactions, and resource locking. | Requires database infrastructure and migration management. |
| SQLAlchemy | ORM-based database access and transaction management. | Requires understanding session lifecycle and query behavior. |
| Pydantic | Explicit request and response validation. | Additional schema definitions alongside database models. |
| OR-Tools CP-SAT | Supports complex scheduling constraints and multiple optimization objectives. | Requires mathematical modeling and controlled solver execution. |

## 3. Architectural Decisions

### ADR-001 – Modular Monolith

**Decision:** Implement the backend as a modular monolith with separate API, service, persistence, and optimization components.

**Alternative:** Microservice architecture.

**Rationale:** The project does not require independently deployed services. A modular monolith provides clear separation of responsibilities without distributed system complexity.

### ADR-002 – CP-SAT Instead of Greedy Scheduling

**Decision:** Use CP-SAT