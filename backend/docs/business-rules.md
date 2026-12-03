# Business Rules

## Overview

Business rules ensure that employee assignments satisfy scheduling requirements and operational restrictions.

The shared scheduling logic is located in `app/services/scheduling_rules.py`.

## Assignment Rules

| Validation Code | Rule |
|---|---|
| `EMPLOYEE_INACTIVE` | The employee must be active. |
| `SHIFT_NOT_PENDING` | Only pending shifts accept new assignments. |
| `SHIFT_FULL` | The required number of employees must not be exceeded. |
| `MISSING_SKILL` | The employee must have the required cleaning skill. |
| `ALREADY_ASSIGNED` | An employee cannot be assigned to the same shift twice. |
| `SHIFT_OVERLAP` | Employee assignments must not overlap. |
| `EMPLOYEE_UNAVAILABLE` | Assignments must not overlap with employee unavailability. |
| `WEEKLY_LIMIT_EXCEEDED` | The employee's maximum weekly working time must not be exceeded. |
| `SHIFT_OUTSIDE_PLANNING_WEEK` | The shift must belong to the relevant planning period. |

## Validation

Scheduling rules are enforced during assignment creation, optimization, and the application of optimization proposals.

Proposed assignments are revalidated before persistence because scheduling data may have changed since optimization.

## Working Time

- Weekly working time is calculated in minutes.
- Planning weeks follow the Europe/Helsinki timezone.
- Maximum weekly working time is a mandatory constraint.
- Target weekly working time is an optimization preference rather than a mandatory requirement.

## Insufficient Staffing

When staffing requirements cannot be satisfied, remaining positions are left unfilled rather than violating mandatory scheduling constraints.

The optimization response provides information about unfilled shifts and employee rejection reasons.

## Related Documentation

- [Database Design](database.md)
- [Optimization](optimization.md)
- [Error Handling](error-handling.md)