from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException

from app.api.dependencies import DbSession
from app.schemas.planning import PlanningBoardResponse
from app.services.planning_service import get_planning_board
from app.core.constants import HELSINKI_TIMEZONE

router = APIRouter(
    prefix="/planning-board",
    tags=["Planning"],
)


@router.get("", response_model=PlanningBoardResponse)
def planning_board(
    db: DbSession,
    week_start: date | None = None,
):
    if week_start is None:
        today = datetime.now(
            ZoneInfo(HELSINKI_TIMEZONE)
        ).date()

        week_start = today - timedelta(
            days=today.weekday()
        )

    if week_start.weekday() != 0:
        raise HTTPException(
            status_code=400,
            detail="Week start must be Monday",
        )

    return get_planning_board(db, week_start)