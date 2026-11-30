from datetime import date

from pydantic import BaseModel

from app.schemas.employee import EmployeeResponse
from app.schemas.shift import ShiftResponse
from app.schemas.unavailability import UnavailabilityResponse


class EmployeeWorkload(BaseModel):
    employee_id: int
    assigned_minutes: int
    target_weekly_minutes: int
    max_weekly_minutes: int
    remaining_minutes: int


class PlanningMetrics(BaseModel):
    total_shifts: int
    fully_filled_shifts: int
    partially_filled_shifts: int
    open_shifts: int

    required_slots: int
    assigned_slots: int
    open_slots: int

    fill_rate: float


class PlanningBoardResponse(BaseModel):
    week_start: date
    week_end: date

    employees: list[EmployeeResponse]
    shifts: list[ShiftResponse]
    unavailabilities: list[UnavailabilityResponse]

    workloads: list[EmployeeWorkload]
    metrics: PlanningMetrics