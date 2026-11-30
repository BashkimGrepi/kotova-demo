from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    shift_id: int
    employee_id: int
    created_at: datetime