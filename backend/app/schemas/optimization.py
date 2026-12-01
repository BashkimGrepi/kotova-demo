from datetime import date
from enum import Enum

from pydantic import BaseModel, Field, field_validator

from app.models.enums import ValidationCode
from app.schemas.assignment import (
    AssignmentCreate,
    AssignmentResponse,
)
from app.schemas.planning import (
    EmployeeWorkload,
    PlanningMetrics,
)


class SolverStatus(str, Enum):
    OPTIMAL = "OPTIMAL"
    FEASIBLE = "FEASIBLE"
    INFEASIBLE = "INFEASIBLE"
    MODEL_INVALID = "MODEL_INVALID"
    UNKNOWN = "UNKNOWN"
    NO_CANDIDATES = "NO_CANDIDATES"


class OptimizationRunRequest(BaseModel):
    week_start: date

    @field_validator("week_start")
    @classmethod
    def validate_week_start(cls, value: date) -> date:
        if value.weekday() != 0:
            raise ValueError("week_start must be a Monday")

        return value


class CandidateRejection(BaseModel):
    code: ValidationCode
    message: str
    employee_count: int = Field(ge=1)


class UnfilledShift(BaseModel):
    shift_id: int

    required_employees: int = Field(ge=1)
    assigned_before: int = Field(ge=0)
    proposed_count: int = Field(ge=0)
    remaining_slots: int = Field(gt=0)

    eligible_candidate_count: int = Field(ge=0)

    rejection_reasons: list[CandidateRejection]

    explanation: str


class OptimizationMetrics(BaseModel):
    before: PlanningMetrics
    after: PlanningMetrics


class OptimizationWorkloads(BaseModel):
    before: list[EmployeeWorkload]
    after: list[EmployeeWorkload]


class OptimizationRunResponse(BaseModel):
    solver_status: SolverStatus
    week_start: date

    proposed_assignments: list[AssignmentCreate]
    unfilled_shifts: list[UnfilledShift]

    metrics: OptimizationMetrics
    workloads: OptimizationWorkloads

    decision_variable_count: int = Field(ge=0)
    execution_time_seconds: float = Field(ge=0)


class OptimizationApplyRequest(OptimizationRunRequest):
    proposed_assignments: list[AssignmentCreate] = Field(
        min_length=1
    )

    @field_validator("proposed_assignments")
    @classmethod
    def validate_unique_assignments(
        cls,
        value: list[AssignmentCreate],
    ) -> list[AssignmentCreate]:

        pairs = {
            (item.employee_id, item.shift_id)
            for item in value
        }

        if len(pairs) != len(value):
            raise ValueError(
                "Duplicate assignments are not allowed"
            )

        return value


class OptimizationApplyResponse(BaseModel):
    week_start: date
    created_count: int = Field(ge=0)
    assignments: list[AssignmentResponse]