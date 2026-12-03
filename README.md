# CleanPlanner AI

**Intelligent workforce scheduling assistant for cleaning service companies.**

CleanPlanner simplifies workforce scheduling by automatically generating employee assignment recommendations using constraint-based optimization.

The project focuses on solving one operational problem: filling understaffed shifts efficiently while respecting employee availability, skills, working hour limits, and existing assignments.

## Key Features

- **Smart Fill:** Automatically generates employee assignment recommendations using Google OR-Tools CP-SAT.
- **Planning Board:** Provides weekly shifts, staffing requirements, employee workloads, and coverage metrics.
- **Constraint-Based Scheduling:** Prevents overlapping assignments, skill mismatches, and working hour violations.
- **Optimization Preview:** Compares current and projected scheduling metrics before applying changes.
- **Human-in-the-Loop Approval:** Supervisors review and approve optimization proposals.
- **Atomic Assignment Processing:** Ensures that assignment batches are either fully applied or rolled back.
- **Explainable Results:** Provides information about unfilled shifts and employee eligibility failures.



## Technical Documentation

- [Backend Documentation](backend/docs/README.md)
- [Frontend Documentation](frontend/docs/README.md)


## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python 3.11, FastAPI |
| Optimization | Google OR-Tools CP-SAT |
| Database | PostgreSQL |
| ORM | SQLAlchemy 2 |
| Validation | Pydantic v2 |
| Database migrations | Alembic |
| Testing | Pytest |
| Infrastructure | Docker |
| Frontend | React, TypeScript (planned) |

## System Architecture

```mermaid id="y9kpxe"
flowchart TD
    A[Frontend - Planned] --> B[FastAPI REST API]
    B --> C[Service Layer]
    C --> D[Optimization Engine]
    C --> E[SQLAlchemy ORM]
    D --> F[OR-Tools CP-SAT]
    E --> G[(PostgreSQL)]
```

The backend follows a modular monolith architecture with separate responsibilities for API communication, business logic, mathematical optimization, and database persistence.

## How Smart Fill Works

1. Load scheduling data for the selected planning week.
2. Identify understaffed shifts.
3. Generate eligible employee-shift combinations.
4. Build the CP-SAT optimization model.
5. Apply mandatory scheduling constraints.
6. Solve prioritized optimization objectives.
7. Return assignment proposals and projected metrics.
8. Allow the supervisor to review and approve the proposals.
9. Revalidate and persist approved assignments atomically.

### Hard Constraints

Every proposed assignment must respect:

- Employee activity status.
- Required cleaning skills.
- Employee availability.
- Shift staffing capacity.
- Existing assignments.
- Overlapping shift restrictions.
- Maximum weekly working hours.

### Optimization Objectives

The engine uses lexicographic optimization to solve objectives in priority order.

| Priority | Objective |
|---|---|
| 1 | Maximize filled staffing positions |
| 2 | Maximize fully staffed shifts |
| 3 | Minimize working minutes exceeding employee targets |
| 4 | Minimize deviation from employee working hour targets |

Higher-priority objectives take precedence over lower-priority objectives.

## Demonstration Results

During manual testing with the demonstration dataset, the optimization engine achieved the following results:

| Metric | Result |
|---|---:|
| Employees | 8 |
| Weekly shifts | 50 |
| Required staffing positions | 69 |
| Initial staffing coverage | 66.67% |
| Projected staffing coverage | 100% |
| Generated assignments | 23 |
| Solver status | OPTIMAL |

Separate optimization approval tests verified database persistence, projected metric accuracy, workload accuracy, stale proposal rejection, and atomic rollback.

These results represent a specific demonstration dataset and do not guarantee full staffing coverage for every scheduling problem.

## Project Structure

```text id="0hmkg8"
cleanplanner/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── optimization/
│   │   ├── schemas/
│   │   ├── seed/
│   │   ├── services/
│   │   └── main.py
│   ├── alembic/
│   ├── docs/
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.11
- PostgreSQL or Docker
- Git

### 1. Set Up the Backend

Navigate to the backend directory:

```powershell id="t25ysw"
cd backend
```

Create and activate a virtual environment:

```powershell id="p9n4xq"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell id="zxq36g"
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Create a local environment file:

```powershell id="p73mda"
Copy-Item .env.example .env
```

Configure the database connection and application settings:

```env id="ydj9wu"
DATABASE_URL=your_postgresql_connection_url
DEMO_MODE=true
OPTIMIZATION_TIME_LIMIT_SECONDS=30
```

Ensure that PostgreSQL is running and the configured database exists before continuing.

### 3. Initialize the Database

Apply database migrations:

```powershell id="vx2sm9"
alembic upgrade head
```

Populate the database with demonstration data:

```powershell id="e89a2s"
python -m app.seed.seed
```

### 4. Start the Application

```powershell id="v4jvxb"
uvicorn app.main:app --reload
```

| Resource | URL |
|---|---|
| Backend | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| OpenAPI | http://localhost:8000/openapi.json |
| Database health | http://localhost:8000/health/db |

## Main API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/planning-board` | Retrieve weekly scheduling data and metrics |
| POST | `/api/assignments` | Create an individual assignment |
| DELETE | `/api/assignments/{id}` | Remove an assignment |
| POST | `/api/optimization/run` | Generate Smart Fill proposals |
| POST | `/api/optimization/apply` | Validate and persist proposed assignments |
| GET | `/health/db` | Check database connectivity |

Complete API schemas and endpoint definitions are available through Swagger UI.

## Testing

Run the automated test suite from the backend directory:

```powershell id="trw60n"
python -m pytest -v
```

Testing covers:

- Scheduling business rules.
- Time and workload calculations.
- Candidate generation.
- CP-SAT model construction.
- Hard constraints and optimization objectives.
- Solver execution.
- Optimization result generation.
- Assignment batch processing.
- Optimization service orchestration.

Manual database and API tests have also verified the main Smart Fill workflow.

## Engineering Principles

The project follows pragmatic software engineering principles:

- Separation of concerns.
- Single responsibility principle.
- Shared and reusable business logic.
- Explicit request and response contracts.
- Defensive programming and fail-fast validation.
- Centralized exception handling.
- Database transactions and resource locking.
- Automated testing.
- Simplicity over unnecessary infrastructure.

The scheduling engine operates independently of large language models. Optimization decisions are determined by mathematical constraints and measurable objectives.

## Documentation

Detailed technical documentation is available in `backend/docs/`.

| Document | Description |
|---|---|
| [Project Overview](backend/docs/01-project-overview.md) | Business problem, objectives, and MVP scope |
| [Architecture](backend/docs/02-architecture.md) | System architecture and component responsibilities |
| [Database Design](backend/docs/03-database-design.md) | Database entities, relationships, and constraints |
| [Business Rules](backend/docs/04-business-rules.md) | Scheduling validation and operational requirements |
| [Optimization Engine](backend/docs/05-optimization-engine.md) | CP-SAT model, constraints, and optimization objectives |
| [API Reference](backend/docs/06-api-reference.md) | REST API contracts and workflows |
| [Technical Decisions](backend/docs/10-technical-decisions.md) | Architectural decisions, alternatives, and trade-offs |

## Project Status

The project is currently under active development as a focused technical demonstration.

- [x] Backend architecture and database design
- [x] Database migrations and demonstration data
- [x] REST API and planning board
- [x] Assignment validation and management
- [x] CP-SAT optimization engine
- [x] Optimization preview and approval
- [x] Atomic batch assignment processing
- [x] Backend unit testing
- [x] Manual API and database verification
- [ ] Automated API integration testing
- [ ] Frontend implementation
- [ ] End-to-end testing
- [ ] Deployment

## MVP Scope

CleanPlanner is not intended to replace a complete workforce management system.

The MVP deliberately excludes production authentication, background job infrastructure, rate limiting, optimization history persistence, payroll management, and advanced absence management.

The primary objective is to demonstrate a reliable, maintainable, and technically sound solution to automated workforce scheduling.

## Author

**Bashkim Grepi**

Software Development Student – Haaga-Helia University of Applied Sciences.