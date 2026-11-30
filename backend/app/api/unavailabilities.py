from datetime import datetime

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.api.dependencies import DbSession
from app.models.unavailability import Unavailability
from app.schemas.unavailability import UnavailabilityResponse


router = APIRouter(
    prefix="/unavailabilities",
    tags=["Unavailabilities"],
)


@router.get("", response_model=list[UnavailabilityResponse])
def get_unavailabilities(
    db: DbSession,
    employee_id: int | None = None,
    start: datetime | None = None,
    end: datetime | None = None,
):
    for value in (start, end):
        if value is not None and value.utcoffset() is None:
            raise HTTPException(
                status_code=422,
                detail="Datetime must include timezone.",
            )

    if start and end and start >= end:
        raise HTTPException(
            status_code=400,
            detail="Start must be before end.",
        )

    statement = select(Unavailability).order_by(
        Unavailability.start_time
    )

    if employee_id is not None:
        statement = statement.where(
            Unavailability.employee_id == employee_id
        )

    if start is not None:
        statement = statement.where(
            Unavailability.end_time > start
        )

    if end is not None:
        statement = statement.where(
            Unavailability.start_time < end
        )

    return db.scalars(statement).all()