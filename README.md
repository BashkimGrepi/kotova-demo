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
    C --> E