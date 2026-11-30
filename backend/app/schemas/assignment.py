from datetime import datetime
from app.services.scheduling_rules import ValidationCode
from pydantic import BaseModel, ConfigDict, Field


class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    shift_id: int
    employee_id: int
    created_at: datetime


class AssignmentCreate(BaseModel):
    shift_id: int = Field(gt=0)
    employee_id: int = Field(gt=0)


class ValidationIssueResponse(BaseModel):
    code: ValidationCode
    message: str


class AssignmentValidationResponse(BaseModel):
    valid: bool
    issues: list[ValidationIssueResponse]

