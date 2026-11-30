from fastapi import APIRouter, Response, status
from sqlalchemy import select

from app.api.dependencies import DbSession
from app.models.assignment import Assignment
from app.schemas.assignment import AssignmentResponse
from app.schemas.assignment import (
    AssignmentCreate,
    AssignmentValidationResponse,
    ValidationIssueResponse,
)

from app.services.assignment_service import (
    check_assignment,
    create_assignment,
    delete_assignment,
)


router = APIRouter(
    prefix="/assignments",
    tags=["Assignments"],
)


@router.get("", response_model=list[AssignmentResponse])
def get_assignments(
    db: DbSession,
    employee_id: int | None = None,
    shift_id: int | None = None,
):
    statement = select(Assignment).order_by(Assignment.id)

    if employee_id is not None:
        statement = statement.where(
            Assignment.employee_id == employee_id
        )

    if shift_id is not None:
        statement = statement.where(
            Assignment.shift_id == shift_id
        )

    
    return db.scalars(statement).all()

@router.post(
    "/validate",
    response_model=AssignmentValidationResponse,
)
def validate_assignment(
    request: AssignmentCreate,
    db: DbSession,
):
    issues = check_assignment(
        db,
        request.employee_id,
        request.shift_id,
    )

    return AssignmentValidationResponse(
        valid=not issues,
        issues=[
            ValidationIssueResponse(
                code=issue.code,
                message=issue.message,
            )
            for issue in issues
        ],
    )


@router.post(
    "",
    response_model=AssignmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create(
    request: AssignmentCreate,
    db: DbSession,
):
    return create_assignment(
        db,
        request.employee_id,
        request.shift_id,
    )



@router.delete(
    "/{assignment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove(
    assignment_id: int,
    db: DbSession,
):
    delete_assignment(db, assignment_id)

    return Response(
        status_code=status.HTTP_204_NO_CONTENT
    )