from dataclasses import dataclass
from datetime import timedelta

from app.core.time_utils import (
    overlaps,
    overlap_minutes,
    get_week_start,
    get_week_bounds,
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

    # no overlappin shifts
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

        # employee must be available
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
                        f"Employee is unavailable during the shift."
                    )
                )
                break


        # weekly working time limit
        week_start = get_week_start(shift.start_time)

        while True:
            start, end = get_week_bounds(week_start)

            if start >= shift.end_time:
                break

            current_minutes = sum(
                overlap_minutes(
                    existing.start_time,
                    existing.end_time,
                    start,
                    end,
                )

                for existing in employee_shifts
                if existing.status != ShiftStatus.CANCELLED and existing.id != shift.id
            )

            additional_minutes = overlap_minutes(
                shift.start_time,
                shift.end_time,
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
                        f"for week {week_start}"
                    )
                ) 
                break

            week_start += timedelta(days=7)

    return issues