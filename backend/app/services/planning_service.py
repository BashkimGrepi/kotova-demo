from collections import defaultdict
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Employee, Shift, Unavailability
from app.models.enums import ShiftStatus

from app.schemas.employee import EmployeeResponse
from app.schemas.shift import ShiftResponse, FillStatus
from app.schemas.unavailability import UnavailabilityResponse
from app.schemas.planning import (
    EmployeeWorkload,
    PlanningMetrics,
    PlanningBoardResponse,
)


HELSINKI = ZoneInfo("Europe/Helsinki")


def get_week_bounds(
        week_start: date,
) -> tuple[datetime, datetime]:
    if week_start.weekday() != 0:
        raise ValueError("Week start must be Monday")

    start = datetime.combine(
        week_start,
        time.min,
        tzinfo=HELSINKI,
    )

    end = datetime.combine(
        week_start + timedelta(days=7),
        time.min,
        tzinfo=HELSINKI,
    )

    return (
        start.astimezone(timezone.utc),
        end.astimezone(timezone.utc),
    )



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
    employees,
    shifts: list[ShiftResponse],
    start: datetime,
    end: datetime,
) -> list[EmployeeWorkload]:

    assigned_minutes: dict[int, int] = defaultdict(int)

    for shift in shifts:
        effective_start = max(shift.start_time, start)
        effective_end = min(shift.end_time, end)

        duration = max(
            0,
            int(
                (effective_end - effective_start)
                .total_seconds() / 60
            ),
        )

        for assignment in shift.assignment:
            assigned_minutes[assignment.employee_id] += duration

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
) -> PlanningMetrics:

    required_slots = sum(
        shift.required_employees
        for shift in shifts
    )

    assigned_slots = sum(
        shift.assigned_employees
        for shift in shifts
    )

    open_slots = sum(
        shift.open_slots
        for shift in shifts
    )

    covered_slots = sum(
        min(shift.assigned_employees, shift.required_employees)
        for shift in shifts
    )

    fully_filled = sum(
        shift.fill_status == FillStatus.FILLED
        for shift in shifts
    )

    partially_filled = sum(
        shift.fill_status == FillStatus.PARTIALLY_FILLED
        for shift in shifts
    )

    open_shifts = sum(
        shift.fill_status == FillStatus.OPEN
        for shift in shifts
    )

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