from dataclasses import dataclass

from app.core.time_utils import (
    overlaps,
    get_weeks_for_interval,
    get_week_bounds,
)

from app.services.workload_service import (
    calculate_assigned_minutes,
    calculate_shift_minutes,
)

from app.models.employee import Employee
from app.models.shift import Shift
from app.models.unavailability import Unavailability

from app.models.enums import (
    ShiftStatus,
    ValidationCode
)

@dataclass(frozen=True)
class ValidationIssue:
    code: ValidationCode
    message: str



def validate_assignment(
        employee: Employee,
        shift: Shift,
        assigned_employee_ids: set[int],
        employee_shifts: list[Shift],
        unavailabilities: list[Unavailability],
) -> list[ValidationIssue]:
    issues: list[ValidationIssue] = []

    # employee must be active
    if not employee.is_active:
        issues.append(
            ValidationIssue(
                ValidationCode.EMPLOYEE_INACTIVE,
                "Employee is not active."
            )
        )

    # shift must be pending
    if shift.status != ShiftStatus.PENDING:
        issues.append(
            ValidationIssue(
                ValidationCode.SHIFT_NOT_PENDING,
                "Only pending shifts can be assigned."
            )
        )


    # shift must have available capacity
    if len(assigned_employee_ids) >= shift.required_employees:
        issues.append(
            ValidationIssue(
                ValidationCode.SHIFT_FULL,
                "Shift has no available employee slots."
            )
        )


    # employee must have the required skill
    if shift.required_skill.value not in employee.skills:
        issues.append(
            ValidationIssue(
                ValidationCode.MISSING_SKILL,
                f"Employee is missing required skill: "
                f"{shift.required_skill.value}."
            )
        )


    # employee must not already be assigned
    if employee.id in assigned_employee_ids:
        issues.append(
            ValidationIssue(
                ValidationCode.ALREADY_ASSIGNED,
                "Employee is already assigned to this shift."
            )
        )

       # No overlapping shifts
    for existing in employee_shifts:
        if existing.id == shift.id:
            continue

        if existing.status == ShiftStatus.CANCELLED:
            continue

        if overlaps(
            shift.start_time,
            shift.end_time,
            existing.start_time,
            existing.end_time,
        ):
            issues.append(
                ValidationIssue(
                    ValidationCode.SHIFT_OVERLAP,
                    f"Overlapping shift: {existing.id}",
                )
            )
            break

    # Employee must be available
    for unavailable in unavailabilities:
        if unavailable.employee_id != employee.id:
            continue

        if overlaps(
            shift.start_time,
            shift.end_time,
            unavailable.start_time,
            unavailable.end_time,
        ):
            issues.append(
                ValidationIssue(
                    ValidationCode.EMPLOYEE_UNAVAILABLE,
                    "Employee is unavailable during the shift.",
                )
            )
            break

        # Weekly working time limit
    relevant_weeks = get_weeks_for_interval(
        shift.start_time,
        shift.end_time,
    )

    for week_start in relevant_weeks:

        start, end = get_week_bounds(week_start)

        current_minutes = calculate_assigned_minutes(
            employee_shifts,
            start,
            end,
            exclude_shift_id=shift.id,
        )

        additional_minutes = calculate_shift_minutes(
            shift,
            start,
            end,
        )

        if (
            current_minutes + additional_minutes
            > employee.max_weekly_minutes
        ):
            issues.append(
                ValidationIssue(
                    ValidationCode.WEEKLY_LIMIT_EXCEEDED,
                    f"Weekly working time limit exceeded "
                    f"for week {week_start}",
                )
            )
            break

    return issues