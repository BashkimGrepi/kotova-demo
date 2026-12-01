from collections import defaultdict
from collections.abc import Sequence
from datetime import date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Employee, Shift, Unavailability
from app.models.enums import ShiftStatus

from app.schemas.employee import EmployeeResponse
from app.schemas.shift import ShiftResponse
from app.schemas.unavailability import UnavailabilityResponse
from app.schemas.planning import (
    EmployeeWorkload,
    PlanningMetrics,
    PlanningBoardResponse,
)
from app.core.time_utils import (
    get_week_bounds,    
)
from app.services.workload_service import (
    calculate_shift_minutes,
)
from app.schemas.assignment import AssignmentCreate


def get_planning_board(
        db: Session,
        week_start: date,
) -> PlanningBoardResponse:

    start, end = get_week_bounds(week_start)

    employees = db.scalars(
        select(Employee).order_by(Employee.name)
    ).all()

    shifts =db.scalars(
        select(Shift)
        .options(
            selectinload(Shift.customer),
            selectinload(Shift.assignment)
        )
        .where(
            Shift.start_time < end,
            Shift.end_time > start,
            Shift.status != ShiftStatus.CANCELLED,
        )
        .order_by(Shift.start_time, Shift.id)
    ).all()


    unavailabilities = db.scalars(
        select(Unavailability)
        .where(
            Unavailability.start_time < end,
            Unavailability.end_time > start
        )
        .order_by(Unavailability.start_time)
    ).all()

    shift_responses = [
        ShiftResponse.model_validate(shift)
        for shift in shifts
    ]

    workloads = calculate_workloads(
        employees,
        shift_responses,
        start,
        end
    )

    metrics = calculate_metrics(shift_responses)

    return PlanningBoardResponse(
        week_start=week_start,
        week_end=week_start + timedelta(days=6),
        employees=[
            EmployeeResponse.model_validate(employee)
            for employee in employees
        ],
        shifts=shift_responses,
        unavailabilities=[
            UnavailabilityResponse.model_validate(item)
            for item in unavailabilities
        ],
        workloads=workloads,
        metrics=metrics
    )



def calculate_workloads(
    employees: Sequence[Employee],
    shifts: list[ShiftResponse],
    start: datetime,
    end: datetime,
    *,
    proposed_assignments: Sequence[AssignmentCreate] = (),
) -> list[EmployeeWorkload]:
    # Calculate actual or projected employee workloads

    assigned_minutes: dict[int, int] = defaultdict(int)

    shift_minutes: dict[int, int] = {}

    for shift in shifts:

        minutes = calculate_shift_minutes(
            shift,
            start,
            end,
        )

        shift_minutes[shift.id] = minutes

        for assignment in shift.assignment:
            assigned_minutes[assignment.employee_id] += minutes

    for assignment in proposed_assignments:

        assigned_minutes[assignment.employee_id] += (
            shift_minutes[assignment.shift_id]
        )

    return [
        EmployeeWorkload(
            employee_id=employee.id,
            assigned_minutes=assigned_minutes[employee.id],
            target_weekly_minutes=employee.target_weekly_minutes,
            max_weekly_minutes=employee.max_weekly_minutes,
            remaining_minutes=max(
                0,
                employee.max_weekly_minutes
                - assigned_minutes[employee.id],
            ),
        )
        for employee in employees
    ]

def calculate_metrics(
    shifts: list[ShiftResponse],
    *,
    proposed_assignments: Sequence[AssignmentCreate] = (),
) -> PlanningMetrics:
    # Calculate actual or projected planning metrics.

    proposed_counts: dict[int, int] = defaultdict(int)

    for assignment in proposed_assignments:
        proposed_counts[assignment.shift_id] += 1

    required_slots = 0
    assigned_slots = 0
    open_slots = 0
    covered_slots = 0

    fully_filled = 0
    partially_filled = 0
    open_shifts = 0

    for shift in shifts:

        required = shift.required_employees

        assigned = (
            shift.assigned_employees
            + proposed_counts[shift.id]
        )

        required_slots += required
        assigned_slots += assigned

        open_slots += max(0, required - assigned)
        covered_slots += min(assigned, required)

        if assigned == 0:
            open_shifts += 1

        elif assigned < required:
            partially_filled += 1

        else:
            fully_filled += 1

    fill_rate = (
        round(covered_slots / required_slots * 100, 2)
        if required_slots > 0
        else 0.0
    )

    return PlanningMetrics(
        total_shifts=len(shifts),
        fully_filled_shifts=fully_filled,
        partially_filled_shifts=partially_filled,
        open_shifts=open_shifts,
        required_slots=required_slots,
        assigned_slots=assigned_slots,
        open_slots=open_slots,
        fill_rate=fill_rate,
    )