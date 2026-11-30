from datetime import datetime

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.dependencies import DbSession
from app.models.shift import Shift
from app.models.enums import ShiftStatus
from app.schemas.shift import ShiftResponse


router = APIRouter(
    prefix="/shifts",
    tags=["Shifts"]
)


@router.get("", response_model=list[ShiftResponse])
def get_shifts(
    db: DbSession,
    start: datetime | None = None,
    end: datetime | None = None,
    customerId: int | None = None,
    status: ShiftStatus | None = None
):
    for value in (start, end):
        if value is not None and value.utcoffset() is None:
            raise HTTPException(
                status_code=422,
                detail="Datetime must include timezone",
            )

        if start and end and start >= end:
            raise HTTPException(
                status_code=400,
                detail="Start datetime must be before end datetime",
            )

        statement = (
            select(Shift)
            .options(
                selectinload(Shift.customer),
                selectinload(Shift.assignment),
            )
            .order_by(Shift.start_time, Shift.id)
        )

        if start is not None:
            statement = statement.where(
                Shift.end_time > start
            )

        if end is not None:
            statement = statement.where(
                Shift.start_time < end
            )

        if customerId is not None:
            statement = statement.where(
                Shift.customer_id == customerId
            )

        if status is not None:
            statement = statement.where(
                Shift.status == status
            )

        return db.scalars(statement).all()


@router.get("/{shift_id}", response_model=ShiftResponse)
def get_shift(
    shift_id: int,
    db: DbSession,
):
    statement = (
        select(Shift)
        .options(
            selectinload(Shift.customer),
            selectinload(Shift.assignment),
        )
        .where(Shift.id == shift_id)
    )

    shift = db.scalar(statement)

    if shift is None:
        raise HTTPException(
            status_code=404,
            detail="Shift not found.",
        )

    return shift