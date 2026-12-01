import logging

from datetime import date
from time import monotonic

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.time_utils import get_week_bounds

from app.optimization.data_loader import (
    OptimizationData,
    load_optimization_data,
)
from app.optimization.candidate_generator import (
    generate_candidates,
)
from app.optimization.model_builder import build_model
from app.optimization.constraints import add_hard_constraints
from app.optimization.objectives import build_objectives
from app.optimization.solver import solve_optimization
from app.optimization.result_builder import (
    build_optimization_result,
)

from app.schemas.assignment import (
    AssignmentCreate,
    AssignmentResponse,
)

from app.schemas.optimization import (
    OptimizationRunResponse,
    OptimizationApplyResponse,
)

from app.services.assignment_service import (
    create_assignments,
)



logger = logging.getLogger(__name__)



def load_optimization_snapshot(
        db: Session,
        week_start: date,
) -> OptimizationData:
    # load a consistent, reand-only optimization snapshot

    if db.in_transaction():
        raise RuntimeError(
            "An active transaction is in progress. Optimization requires a read-only session."
        )

    if db.new or db.dirty or db.deleted:
        raise RuntimeError(
            "Optimization requires a clean database session "
        )

    with db.begin():

        db.execute(
            text(
                "SET TRANSACTION "
                "ISOLATION LEVEL REPEATABLE READ, "
                "READ ONLY"
            )
        )

        data = load_optimization_data(
            db=db,
            week_start=week_start
        )

    return data


def run_optimization(
        db: Session,
        week_start: date,
) -> OptimizationRunResponse:
    # run shift optimization without persisting proposals

    started_at = monotonic()

    #validating the selected week before accessing db
    get_week_bounds(week_start)

    logger.info(
        "Optimization started | week: %s",
        week_start
    )

    data = load_optimization_snapshot(
        db=db,
        week_start=week_start
    )

    logger.info(
        "Optimization data loaded | "
        "Employees: %d | Shifts: %d | Optimizable shifts: %d",
        len(data.employees),
        len(data.shifts),
        len(data.optimizable_shifts)
    )

    candidate_result = generate_candidates(data)

    logger.info(
        "Candidates generated | Eligible: %d | Rejected: %d",
        len(candidate_result.candidates),
        len(candidate_result.rejected_candidates)
    )

    optimization_model = build_model(
        candidate_result.candidates
    )

    add_hard_constraints(
        optimization_model,
        data
    )

    objectives = build_objectives(
        optimization_model,
        data
    )

    solver_result = solve_optimization(
        optimization_model,
        objectives,
        time_limit_seconds=(
            settings.optimization_time_limit_seconds
        ),
    )

    result = build_optimization_result(
        data,
        candidate_result,
        solver_result
    )

    result.execution_time_seconds = (
        monotonic() - started_at
    )

    logger.info(
        "Optimization completed | "
        "Status: %s | "
        "Proposals: %d | "
        "Unfilled shifts: %d | "
        "Completed objectives: %d | "
        "Solver duration: %.3fs | "
        "Total duration: %.3fs",
        result.solver_status.value,
        len(result.proposed_assignments),
        len(result.unfilled_shifts),
        solver_result.completed_objectives,
        solver_result.execution_time_seconds,
        result.execution_time_seconds,
    )

    return result


def apply_optimization(
    db: Session,
    week_start: date,
    proposed_assignments: list[AssignmentCreate],
) -> OptimizationApplyResponse:
    # apply optimizatio proposals in an atomic transaction 

    logger.info(
        "Optimization apply started | "
        "Week: %s | Proposals: %d",
        week_start,
        len(proposed_assignments),
    )

    created_assignments = create_assignments(
        db=db,
        assignments=proposed_assignments,
        week_start=week_start,
    )

    assignments = [
        AssignmentResponse.model_validate(assignment)
        for assignment in created_assignments
    ]

    result = OptimizationApplyResponse(
        week_start=week_start,
        created_count=len(assignments),
        assignments=assignments,
    )

    logger.info(
        "Optimization apply completed | week: %s | created: %d",
        week_start,
        len(assignments),
        result.created_count
    )

    return result