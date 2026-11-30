from fastapi import APIRouter, HTTPException

from app.core.config import settings
from app.seed.seed import seed_database


router = APIRouter(
    prefix="/demo",
    tags=["Demo"],
)


@router.post("/reset")
def reset_demo():

    if not settings.demo_mode:
        raise HTTPException(
            status_code=403,
            detail="Demo mode is disabled.",
        )

    seed_database(reset=True)

    return {
        "status": "success",
        "message": "Demo data restored.",
    }