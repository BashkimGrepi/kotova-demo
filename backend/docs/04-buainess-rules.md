# CleanPlanner – Business Rules

## 1. Overview

CleanPlanner enforces scheduling rules to ensure that employee assignments satisfy operational requirements.

Shared validation logic is implemented in `app/services/scheduling_rules.py` and reused during manual assignment creation, optimization candidate generation, and optimization proposal approval.

## 2. Assignment Validation Rules

| Validation Code | Rule |
|---|---|
| `EMPLOYEE_INACTIVE` | Only active employees can receive assignments. |
| `SHIFT_NOT_PENDING` | Assignments can only be created for pending shifts. |
| `SHIFT_FULL` | Assignments cannot exceed the required staffing capacity. |
| `MISSING_SKILL` | Employees must possess the required cleaning skill. |
| `ALREADY_ASSIGNED` | Employees cannot be assigned to the same shift twice. |
| `SHIFT_OVERLAP` | Employee assignments cannot overlap with existing non-cancelled shifts. |
| `EMPLOYEE_UNAVAILABLE` | Assignments cannot overlap with employee unavailability. |
| `WEEKLY_LIMIT_EXCEEDED` | Assignments cannot exceed the employee's maximum weekly working minutes. |
| `SHIFT_OUTSIDE_PLANNING_WEEK` | Batch assignments must overlap with the selected planning week. |

## 3. Time-Based Rules

### Overlapping Intervals

Time intervals follow a half-open interval convention: `[start, end)`.

Two intervals overlap when:

```python
start_a < end_b and start_b < end_a
```

For example:

| Existing Shift | Proposed Shift | Result |
|---|---|---|
| 08:00–12:00 | 11:00–14:00 | Rejected |
| 08:00–12:00 | 12:00–16:00 | Allowed |
| 08:00–12:00 | 13:00–16:00 | Allowed |

Consecutive shifts are permitted when all other scheduling requirements are satisfied.

### Weekly Working Hours

- Planning weeks begin on Monday in the Europe/Helsinki time zone.
- Working time is calculated in integer minutes.
- Cancelled shifts do not contribute to employee workloads.
- Shifts crossing weekly boundaries contribute working minutes to each affected week.
- Maximum weekly working minutes must not be exceeded.

## 4. Hard Constraints and Optimization Preferences

Hard constraints define valid scheduling solutions and cannot be violated.

Optimization preferences improve the quality of valid solutions.

| Hard Constraints | Optimization Preferences |
|---|---|
| Required employee skills | Maximize filled staffing positions |
| Employee availability | Maximize fully staffed shifts |
| Shift capacity | Minimize target working hour excess |
| No overlapping assignments | Minimize workload deviation |
| Maximum weekly working hours | |

An employee's target working hours may be exceeded when necessary, but their maximum weekly working hours must always be respected.

## 5. Shared Validation

```mermaid
flowchart TD
    A[Manual Assignment] --> D[Shared Scheduling Rules]
    B[Candidate Generation] --> D
    C[Optimization Apply] --> D
    D --> E{Valid Assignment?}
    E -->|Yes| F[Continue Processing]
    E -->|No| G[Validation Issues]
```

Candidate validation checks individual employee-shift combinations against existing scheduling data.

The CP-SAT model additionally enforces constraints between proposed assignments, preventing conflicts that would not be detected by evaluating candidates independently.

## 6. Optimization Approval Rules

Optimization proposals are not automatically persisted.

During approval:

1. Required database resources are locked.
2. Shifts are checked against the selected planning week.
3. Each proposed assignment is revalidated against the current database state.
4. Earlier assignments within the same batch are considered during subsequent validations.
5. The entire batch is committed only if every assignment is valid.

If any assignment fails validation, the transaction is rolled back.

## 7. Validation Error Handling

The shared validation function returns structured validation issues containing a code and a descriptive message.

Candidate generation uses these issues to explain rejected employee-shift combinations.

Assignment creation raises a `BusinessRuleError` when validation fails. Centralized exception handlers translate this exception into an HTTP `409 Conflict` response.

## 8. Design Principles

- Maintain a shared source of truth for individual assignment validation.
- Separate mandatory constraints from optimization objectives.
- Preserve existing assignments during optimization.
- Revalidate proposals before persistence.
- Reject invalid assignments rather than silently modifying them.
- Protect scheduling consistency through database constraints and transactions.