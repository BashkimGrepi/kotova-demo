# Database Design

## 1. Overview

Smart Planner uses PostgreSQL as its relational database, SQLAlchemy 2 as its ORM, and Alembic for database migrations.

The database consists of five main entities:

- Employee
- Customer
- Shift
- Assignment
- Unavailability

The database stores scheduling data, while application services enforce more complex scheduling rules.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    EMPLOYEE ||--o{ ASSIGNMENT : receives
    EMPLOYEE ||--o{ UNAVAILABILITY : has
    CUSTOMER ||--o{ SHIFT : requires
    SHIFT ||--o{ ASSIGNMENT : contains

    EMPLOYEE {
        integer id PK
        varchar name
        varchar email UK
        integer target_weekly_minutes
        integer max_weekly_minutes
        jsonb skills
        boolean is_active
    }

    CUSTOMER {
        integer id PK
        varchar name
        varchar address
    }

    SHIFT {
        integer id PK
        integer customer_id FK
        timestamptz start_time
        timestamptz end_time
        enum required_skill
        integer required_employees
        enum status
    }

    ASSIGNMENT {
        integer id PK
        integer shift_id FK
        integer employee_id FK
        timestamptz created_at
    }

    UNAVAILABILITY {
        integer id PK
        integer employee_id FK
        timestamptz start_time
        timestamptz end_time
        varchar reason
    }
```


## 3. Data Integrity

Database constraints provide a fundamental layer of protection against invalid data.

### Check Constraints

| Constraint | Rule |
|---|---|
| `ck_employee_target_minutes` | Target weekly minutes must be non-negative |
| `ck_employee_max_minutes` | Maximum weekly minutes must be positive |
| `ck_employee_weekly_minutes` | Target minutes cannot exceed maximum minutes |
| `ck_shift_time_range` | Shift end must be after its start |
| `ck_shift_required_employees` | A shift must require at least one employee |
| `ck_unavailability_time_range` | Unavailability end must be after its start |

### Unique Constraints

- Employee email addresses must be unique.
- `uq_assignment_shift_employee` prevents duplicate employee-shift combinations.

### Foreign Key Constraints

Foreign keys prevent assignments, shifts, and unavailability records from referencing nonexistent related entities.

### Application-Level Validation

More complex scheduling rules are enforced by the application services and optimization engine.

These include employee eligibility, skill matching, shift capacity, overlapping shifts, employee unavailability, and weekly working time limits.

For further details, see [Business Rules](business-rules.md).

## 4. Enumerations

### CleaningSkill

| Value | Description |
|---|---|
| `BASIC` | Standard cleaning |
| `DEEP_CLEANING` | Deep cleaning |
| `SPECIALIZED` | Specialized cleaning |

Shift skill requirements use the PostgreSQL enum type `cleaning_skill`.

Employee skills are stored as a JSONB list of strings rather than a PostgreSQL enum array. The JSONB column does not independently enforce membership in the `CleaningSkill` enumeration.

### ShiftStatus

| Value | Description |
|---|---|
| `PENDING` | Scheduled shift awaiting completion |
| `COMPLETED` | Completed shift |
| `CANCELLED` | Cancelled shift |

Shift status uses the PostgreSQL enum type `shift_status`.

Shift lifecycle status is separate from staffing coverage. Staffing coverage is derived from the number of assigned and required employees rather than stored as an additional database column.

## 5. Indexing

Explicit indexes are defined on columns commonly used to locate related records or filter scheduling data.

| Table | Indexed column |
|---|---|
| `shifts` | `customer_id` |
| `shifts` | `start_time` |
| `assignments` | `employee_id` |
| `unavailabilities` | `employee_id` |

PostgreSQL also creates indexes for primary keys and unique constraints, including the composite assignment uniqueness constraint.

