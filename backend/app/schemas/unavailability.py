from datetime import datetime

from pydantic import BaseModel, ConfigDict


class UnavailabilityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: int
    start_time: datetime
    end_time: datetime
    reason: str | None = None