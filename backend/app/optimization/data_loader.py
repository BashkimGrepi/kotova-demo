from dataclasses import dataclass
from datetime import date, datetime
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.time_utils import (
    get_week_bounds,
    get_weeks_for_interval,
    normalize_interval,
)

from app.services.workload_service import (
    calculate_assigned_minutes,
)

from app.models import (
    Employee,
    Shift,
    Assignment,
    Unavailability,
)
from app.core.exceptions import DataConsistencyError
from app.models.enums import ShiftStatus


@dataclass
class OptimizationData:
    week_start: date
    start: datetime
    end: datetime

    employees: list[Employee]
    shifts: list[Shift]
    optimizable_shifts: list[Shift]

    relevant_weeks: list[date]

    assigned_employee_ids_by_shift: dict[int, set[int]]

    employee_shifts: dict[int, list[Shift]]

    employee_unavailabilities: dict[int, list[Unavailability]]

    existing_weekly_minutes: dict[tuple[int, date], int]



# data loader orchestrator

def load_optimization_data(
    db: Session,
    week_start: date,
) -> OptimizationData:

    # load and prepare the data required for shift optimization

    start, end = get_week_bounds(
        week_start
    )

    employees = load_employees(db)

    shifts = load_shifts(
        db,
        start,
        end,
    )

    optimizable_shifts = get_optimizable_shifts(
        shifts
    )

    relevant_weeks = get_relevant_weeks(
    week_start,
    optimizable_shifts,
    )

    relevant_start, _ = get_week_bounds(
        relevant_weeks[0]
    )

    _, relevant_end = get_week_bounds(
        relevant_weeks[-1]
    )

    assignments = load_existing_assignments(
        db,
        relevant_start,
        relevant_end,
    )

    unavailabilities = load_unavailabilities(
        db,
        relevant_start,
        relevant_end,
    )

    assigned_employee_ids_by_shift = (
        group_assigned_employee_ids(shifts)
    )

    employee_shifts = group_employee_shifts(
        employees,
        assignments,
    )

    employee_unavailabilities = (
        group_employee_unavailabilities(
            employees,
            unavailabilities,
        )
    )

    existing_weekly_minutes = (
        calculate_existing_weekly_minutes(
            employees,
            employee_shifts,
            relevant_weeks,
        )
    )

    return OptimizationData(
        week_start=week_start,
        start=start,
        end=end,
        employees=employees,
        shifts=shifts,
        optimizable_shifts=optimizable_shifts,
        relevant_weeks=relevant_weeks,
        assigned_employee_ids_by_shift=(
            assigned_employee_ids_by_shift
        ),
        employee_shifts=employee_shifts,
        employee_unavailabilities=(
            employee_unavailabilities
        ),
        existing_weekly_minutes=(
            existing_weekly_minutes
        ),
    )




def load_employees(
    db: Session,
) -> list[Employee]:

    return list(
        db.scalars(
            select(Employee)
            .order_by(Employee.id)
        ).all()

    )

def load_shifts(
    db: Session,
    start: datetime,
    end: datetime,
) -> list[Shift]:
    # Load non-cancelled shifts overlapping an interval.

    start, end = normalize_interval(start, end)

    return list(
        db.scalars(
            select(Shift)
            .options(
                selectinload(Shift.assignment),
                selectinload(Shift.customer),
            )
            .where(
                Shift.start_time < end,
                Shift.end_time > start,
                Shift.status != ShiftStatus.CANCELLED,
            )
            .order_by(
                Shift.start_time,
                Shift.id,
            )
        ).all()
    )

def get_optimizable_shifts(
    shifts: list[Shift],
) -> list[Shift]:

    return [
        shift
        for shift in shifts
        if (
            shift.status == ShiftStatus.PENDING
            and len(shift.assignment)
            < shift.required_employees
        )
    ]

def get_relevant_weeks(
    week_start: date,
    optimizable_shifts: list[Shift],
) -> list[date]:
    # Return all weeks affected by the optimization.

    # Ensure the week_start is normalized to the start of the week.
    get_week_bounds(week_start)

    weeks = {week_start}

    for shift in optimizable_shifts:
        weeks.update(
            get_weeks_for_interval(
                shift.start_time,
                shift.end_time,
            )
        )

    return sorted(weeks)



def load_existing_assignments(
    db: Session,
    start: datetime,
    end: datetime,
) -> list[Assignment]:
    # Load non-cancelled assignments overlapping an interval.

    start, end = normalize_interval(start, end)

    return list(
        db.scalars(
            select(Assignment)
            .join(Assignment.shift)
            .options(
                selectinload(Assignment.shift)
            )
            .where(
                Shift.start_time < end,
                Shift.end_time > start,
                Shift.status != ShiftStatus.CANCELLED,
            )
            .order_by(
                Assignment.employee_id,
                Assignment.shift_id,
            )
        ).all()
    )

def load_unavailabilities(
    db: Session,
    start: datetime,
    end: datetime,
) -> list[Unavailability]:
    # Load employee unavailabilities overlapping an interval.

    start, end = normalize_interval(start, end)

    return list(
        db.scalars(
            select(Unavailability)
            .where(
                Unavailability.start_time < end,
                Unavailability.end_time > start,
            )
            .order_by(
                Unavailability.employee_id,
                Unavailability.start_time,
                Unavailability.id,
            )
        ).all()
    )

def group_assigned_employee_ids(
    shifts: list[Shift],
) -> dict[int, set[int]]:

    return {
        shift.id: {
            assignment.employee_id
            for assignment in shift.assignment
        }
        for shift in shifts
    }


def group_employee_shifts(
    employees: list[Employee],
    assignments: list[Assignment],
) -> dict[int, list[Shift]]:
    # Group existing shifts by employee ID.

    result: dict[int, list[Shift]] = {
        employee.id: []
        for employee in employees
    }

    for assignment in assignments:

        if assignment.employee_id not in result:
            raise DataConsistencyError(
                f"Assignment references unknown employee "
                f"{assignment.employee_id}."
            )

        result[assignment.employee_id].append(
            assignment.shift
        )

    return result

def group_employee_unavailabilities(
    employees: list[Employee],
    unavailabilities: list[Unavailability],
) -> dict[int, list[Unavailability]]:

    result: dict[int, list[Unavailability]] = {
        employee.id: []
        for employee in employees
    }

    for unavailability in unavailabilities:

        if unavailability.employee_id not in result:
            raise DataConsistencyError(
                f"Unavailability references unknown employee "
                f"{unavailability.employee_id}."
            )

        result[unavailability.employee_id].append(
            unavailability
        )

    return result


def calculate_existing_weekly_minutes(
    employees: list[Employee],
    employee_shifts: dict[int, list[Shift]],
    relevant_weeks: list[date],
) -> dict[tuple[int, date], int]:
    # Calculate existing working minutes per employee and week.

    result: dict[tuple[int, date], int] = {}

    week_bounds = {
        week: get_week_bounds(week)
        for week in relevant_weeks
    }

    for employee in employees:

        shifts = employee_shifts[employee.id]

        for week in relevant_weeks:

            start, end = week_bounds[week]

            result[(employee.id, week)] = (
                calculate_assigned_minutes(
                    shifts,
                    start,
                    end,
                )
            )

    return result