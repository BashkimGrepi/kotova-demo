
from collections import defaultdict
from datetime import datetime

from sqlalchemy.orm import Session

from app.models.assignment import Assignment
from app.models.employee import Employee
from app.models.shift import Shift
from app.models.unavailability import Unavailability


def overlaps(
    start_a: datetime,
    end_a: datetime,
    start_b: datetime,
    end_b: datetime,
) -> bool:
    return start_a < end_b and start_b < end_a


def seed_assignments(
    db: Session,
    employees: list[Employee],
    shifts: list[Shift],
    unavailabilities: list[Unavailability],
    *,
    open_every: int = 5,
    partial_every: int = 3,
) -> list[Assignment]:

    if open_every < 1 or partial_every < 1:
        raise ValueError(
            "Assignment seed intervals must be positive"
        )

    assignments: list[Assignment] = []

    assigned_shifts: dict[int, list[Shift]] = defaultdict(list)
    worked_minutes: dict[int, int] = defaultdict(int)

    for index, shift in enumerate(shifts):

        # Leave some shifts completely open.
        if index % open_every == 0:
            continue

        required = shift.required_employees

        # Leave some multi-employee shifts partially filled.
        if required > 1 and index % partial_every == 0:
            required -= 1

        duration = int(
            (shift.end_time - shift.start_time).total_seconds() / 60
        )

        candidates = sorted(
            employees,
            key=lambda employee: (
                worked_minutes[employee.id]
                / max(employee.target_weekly_minutes, 1)
            ),
        )

        assigned_count = 0

        for employee in candidates:
            if assigned_count >= required:
                break

            if not employee.is_active:
                continue

            if shift.required_skill.value not in employee.skills:
                continue

            if (
                worked_minutes[employee.id] + duration
                > employee.max_weekly_minutes
            ):
                continue

            has_conflict = any(
                overlaps(
                    shift.start_time,
                    shift.end_time,
                    existing.start_time,
                    existing.end_time,
                )
                for existing in assigned_shifts[employee.id]
            )

            if has_conflict:
                continue

            is_unavailable = any(
                unavailable.employee_id == employee.id
                and overlaps(
                    shift.start_time,
                    shift.end_time,
                    unavailable.start_time,
                    unavailable.end_time,
                )
                for unavailable in unavailabilities
            )

            if is_unavailable:
                continue

            assignments.append(
                Assignment(
                    shift_id=shift.id,
                    employee_id=employee.id,
                )
            )

            assigned_shifts[employee.id].append(shift)
            worked_minutes[employee.id] += duration
            assigned_count += 1

    db.add_all(assignments)
    db.flush()

    return assignments
