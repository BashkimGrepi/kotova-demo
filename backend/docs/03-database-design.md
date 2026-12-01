# CleanPlanner – Database Design

## 1. Overview

CleanPlanner uses PostgreSQL as its relational database, SQLAlchemy for database access, and Alembic for schema migrations.

The database consists of five core entities designed to support workforce scheduling and optimization.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    EMPLOYEE ||--o{ ASSIGNMENT : receives
    EMPLOYEE ||--o{ UNAVAILABILITY : has
    CUSTOMER ||--o{ SHIFT : requires
    SHIFT ||--o{ ASSIGNMENT : contains

    EMPLOYEE {
        int id PK
        string name
        string email UK
        boolean is_active
        int target_weekly_minutes
        int max_weekly_minutes
        jsonb skills
    }

    CUSTOMER {
        int id PK
        string name
        string address
        string phone
        string email
    }

    SHIFT {
        int id PK
        int customer_id FK
        datetime start_time
        datetime end_time
        int required_employees
        enum required_skill
        enum status
    }

    ASSIGNMENT {
        int id PK
        int employee_id FK
        int shift_id FK
        datetime created_at
    }

    UNAVAILABILITY {
        int id PK
        int employee_id FK
        datetime start_time
        datetime end_time
        string reason
    }
```

## 3. Entity Responsibilities

| Entity | Responsibility |
|---|---|
| Employee | Stores employee information, skills, availability status, and working hour limits. |
| Customer | Represents customers and their service locations. |
| Shift | Defines scheduled work, required skills, and staffing capacity. |
| Assignment | Connects employees to work shifts. |
| Unavailability | Defines periods during which employees cannot work. |

The Assignment entity implements the many-to-many relationship between employees and shifts.

## 4. Database Constraints

Database constraints provide an additional layer of protection beyond application-level validation.

| Entity | Constraint |
|---|---|
| Employee | Unique email address |
| Employee | Target weekly minutes must be non-negative |
| Employee | Maximum weekly minutes must be positive |
| Employee | Target weekly minutes cannot exceed maximum weekly minutes |
| Shift | End time must be after start time |
| Shift | Required employees must be at least one |
| Assignment | Employee-shift combination must be unique |
| Unavailability | End time must be after start time |

Foreign keys maintain referential integrity between related entities.

More complex scheduling rules, such as overlapping shifts and weekly working hour limits, are enforced in the service layer.

## 5. Enumerations

### ShiftStatus

| Value | Description |
|---|---|
| PENDING | Shift available for scheduling modifications |
| COMPLETED | Finished shift |
| CANCELLED | Cancelled shift excluded from optimization |

### CleaningSkill

| Value | Description |
|---|---|
| BASIC | General cleaning |
| DEEP_CLEANING | Deep cleaning |
| SPECIALIZED | Specialized cleaning services |

## 6. Time and Workload Management

Timestamps are stored using timezone-aware database fields and handled in UTC.

Planning weeks follow the Europe/Helsinki time zone and begin on Monday.

Working hour targets and limits are stored as integer minutes rather than floating-point hours. This simplifies workload calculations and CP-SAT integer modeling.

Shifts crossing weekly boundaries contribute only their overlapping working minutes to each respective week.

## 7. Computed Data

The following values are calculated dynamically rather than stored as redundant database fields:

- Shift duration.
- Assigned employee count.
- Remaining staffing positions.
- Shift fill status.
- Employee workload.
- Weekly staffing metrics.

This reduces the risk of inconsistent or outdated derived data.

## 8. Design Decisions

| Decision | Rationale |
|---|---|
| Rel