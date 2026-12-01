from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, computed_field
from app.core.time_utils import duration_minutes
from app.models.enums import CleaningSkill, ShiftStatus
from app.schemas.customer import CustomerResponse
from app.schemas.assignment import AssignmentResponse


class FillStatus(str, Enum):
    OPEN = "OPEN"
    PARTIALLY_FILLED = "PARTIALLY_FILLED"
    FILLED = "FILLED"


class ShiftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    start_time: datetime
    end_time: datetime
    required_employees: int
    required_skill: CleaningSkill
    status: ShiftStatus

    customer: CustomerResponse
    assignment: list[AssignmentResponse]

    @computed_field
    @property
    def duration_minutes(self) -> int:
        return duration_minutes(
            self.start_time,
            self.end_time
        )

    @computed_field
    @property
    def assigned_employees(self) -> int:
        return len(self.assignment)

    @computed_field
    @property
    def open_slots(self) -> int:
        return max(
            0,
            self.required_employees - self.assigned_employees,
        )

    @computed_field
    @property
    def fill_status(self) -> FillStatus:
        if self.assigned_employees == 0:
            return FillStatus.OPEN

        if self.assigned_employees < self.required_employees:
            return FillStatus.PARTIALLY_FILLED

        return FillStatus.FILLED