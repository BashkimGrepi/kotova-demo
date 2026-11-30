from fastapi import APIRouter
from sqlalchemy import select

from app.api.dependencies import DbSession
from app.models.assignment import Assignment
from app.schemas.assignment import AssignmentResponse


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