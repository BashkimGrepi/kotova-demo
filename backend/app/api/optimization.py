from fastapi import APIRouter, status

from app.api.dependencies import DbSession
from app.schemas.error import (
    ErrorResponse,
    RequestValidationErrorResponse,
)
from app.schemas.optimization import (
    OptimizationRunRequest,
    OptimizationRunResponse,
    OptimizationApplyRequest,
    OptimizationApplyResponse,
)
from app.services.optimization_service import (
    run_optimization,
    apply_optimization,
)


router = APIRouter(
    prefix="/optimization",
    tags=["Optimization"],
)

@router.post(
    "/run",
    response_model=OptimizationRunResponse,
    status_code=status.HTTP_200_OK,
    responses={
        422: {"model": RequestValidationErrorResponse},
        500: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
)
def run_optimization_endpoint(
    request: OptimizationRunRequest,
    db: DbSession,
) -> OptimizationRunResponse:
    # Generate optimization proposals without persisting them.

    return run_optimization(
        db=db,
        week_start=request.week_start,
    )


@router.post(
    "/apply",
    response_model=OptimizationApplyResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
        422: {"model": RequestValidationErrorResponse},
        500: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
)
def apply_optimization_endpoint(
    request: OptimizationApplyRequest,
    db: DbSession,
) -> OptimizationApplyResponse:
    """Validate and persist optimization proposals atomically."""

    return apply_optimization(
        db=db,
        week_start=request.week_start,
        proposed_assignments=request.proposed_assignments,
    )