from pydantic import BaseModel, ConfigDict
from app.models.enums import CleaningSkill

# Employee response schema
# use from_attributes=True to populate model from ORM objects
class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    target_weekly_minutes: int
    max_weekly_minutes: int
    skills: list[CleaningSkill]
    is_active: bool


