from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.api.dependencies import DbSession
from app.models import Employee
from app.schemas.employee import EmployeeResponse

router = APIRouter(
    prefix="/employees",
    tags=["employees"]
)

# get /api/employees
# api/employees?active_only=true
# api/employees?active_only=false

@router.get("", response_model=list[EmployeeResponse])
def get_employees(
    db: DbSession,
    active_only: bool = True
):
    statement = select(Employee).order_by(Employee.name)

    if active_only:
        statement = statement.where(
            Employee.is_active.is_(True)
        )

    return db.scalars(statement)