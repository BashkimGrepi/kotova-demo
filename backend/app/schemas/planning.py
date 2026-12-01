from datetime import date

from pydantic import BaseModel, Field

from app.schemas.employee import EmployeeResponse
from app.schemas.shift import ShiftResponse
from app.schemas.unavailability import UnavailabilityResponse


class EmployeeWorkload(BaseModel):
    employee_id: int = Field(gt=0)
    assigned_minutes: int = Field(ge=0)
    target_weekly_minutes: int = Field(ge=0)
    max_weekly_minutes: int = Field(gt=0)
    remaining_minutes: int = Field(ge=0)


class PlanningMetrics(BaseModel):
    total_shifts: int = Field(ge=0)
    fully_filled_shifts: int = Field(ge=0)
    partially_filled_shifts: int = Field(ge=0)
    open_shifts: int = Field(ge=0)

    required_slots: int = Field(ge=0)
    assigned_slots: int = Field(ge=0)
    open_slots: int = Field(ge=0)

    fill_rate: float = Field(ge=0, le=100)


class PlanningBoardResponse(BaseModel):
    week_start: date
    week_end: date

    employees: list[EmployeeResponse]
    shifts: list[ShiftResponse]
    unavailabilities: list[UnavailabilityResponse]

    workloads: list[EmployeeWorkload]
    metrics: PlanningMetrics