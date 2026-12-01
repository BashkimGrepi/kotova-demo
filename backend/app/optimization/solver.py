import logging
import math

from dataclasses import dataclass
from time import monotonic

from ortools.sat.python import cp_model

from app.optimization.candidate_generator import Candidate
from app.optimization.model_builder import OptimizationModel
from app.optimization.objectives import OptimizationObjectives

from app.schemas.optimization import SolverStatus


logger = logging.getLogger(__name__)


@dataclass
class SolverResult:
    status: SolverStatus
    selected_candidates: list[Candidate]
    completed_objectives: int
    execution_time_seconds: float


def map_solver_status(
        status: cp_model.CpSolverStatus,
) -> SolverStatus:

    #converts an or-tools status into an application status

    statuses = {
        cp_model.OPTIMAL: SolverStatus.OPTIMAL,
        cp_model.FEASIBLE: SolverStatus.FEASIBLE,
        cp_model.INFEASIBLE: SolverStatus.INFEASIBLE,
        cp_model.MODEL_INVALID: SolverStatus.MODEL_INVALID,
        cp_model.UNKNOWN: SolverStatus.UNKNOWN,
    }

    return statuses[status]


def extract_selected_candidate(
        optimization_model: OptimizationModel,
        solver: cp_model.CpSolver,
) -> list[Candidate]:

    #extract selected employee-shift pairs
    # called only when solver status is OPTIMAL or FEASIBLE
    return [
        Candidate(
            employee_id=employee_id,
            shift_id=shift_id
        )
        for (employee_id, shift_id), variable 
        in optimization_model.variables.items()
        if solver.value(variable) == 1
    ]


def solve_optimization(
        optimization_model: OptimizationModel,
        objectives: OptimizationObjectives,
        time_limit_seconds: float = 30.0,
) -> SolverResult:
    # solve objectives in lexicographic priority order

    if (
        not math.isfinite(time_limit_seconds)
        or time_limit_seconds <= 0
    ): 
        raise ValueError("Time limit must be finite and positive")

    started_at = monotonic()

    if not optimization_model.variables:
        return SolverResult(
            status=SolverStatus.NO_CANDIDATES,
            selected_candidates=[],
            completed_objectives=0,
            execution_time_seconds=monotonic() - started_at,
        )

    model = optimization_model.model

    validation_error = model.validate()

    if validation_error:
        logger.error(
            "Invalid optimization model: %s", validation_error
        )

        return SolverResult(
            status=SolverStatus.MODEL_INVALID,
            selected_candidates=[],
            completed_objectives=0,
            execution_time_seconds=monotonic() - started_at,
        )

    solver = cp_model.CpSolver()

    stages = [
        (
            "total_assignments",
            objectives.total_assignments,
            True
        ),
        (
            "fully_filled_shifts",
            objectives.fully_filled_shifts,
            True
        ),
        (
            "total_target_overtime",
            objectives.total_target_overtime,
            False
        ),
        (
            "total_workload_deviation",
            objectives.total_workload_deviation,
            False
        ),
    ]

    best_candidates: list[Candidate] = []

    has_solution = False
    completed_objectives = 0

    final_status = SolverStatus.UNKNOWN

    for name, expression, maximize in stages:
        remaining_seconds = (
            time_limit_seconds - (monotonic() - started_at)
        )

        if remaining_seconds <= 0:
            final_status = (
                SolverStatus.FEASIBLE
                if has_solution
                else SolverStatus.UNKNOWN
            )

            logger.warning(
                "Optimization time budget exceeded"
            )

            break

        solver.parameters.max_time_in_seconds = (
            remaining_seconds
        )

        if maximize:
            model.maximize(expression)
        else:
            model.minimize(expression)

        status = solver.solve(model)

        mapped_status = map_solver_status(status)

        logger.info(
            "Optimization stage %s: %s",
            name,
            mapped_status.value
        )

        if status in (
            cp_model.OPTIMAL,
            cp_model.FEASIBLE
        ):
            best_candidates = extract_selected_candidate(
                optimization_model=optimization_model,
                solver=solver,
            )

            has_solution = True

            objective_value =solver.value(expression)

       
            logger.info(
                "Objective %s value: %s",
                name,
                objective_value
            )

            if status == cp_model.FEASIBLE:
                final_status = SolverStatus.FEASIBLE
                break

            completed_objectives += 1

            final_status = SolverStatus.OPTIMAL

            if completed_objectives < len(stages):
                model.add(
                    expression == objective_value
                )

        elif status == cp_model.UNKNOWN:

            final_status = (
                SolverStatus.FEASIBLE
                if has_solution
                else SolverStatus.UNKNOWN
            )

            break

        else:
            logger.error(
                "Optimization failed at stage %s: %s",
                name,
                mapped_status.value
            )

            final_status = mapped_status

            best_candidates = []
            break

    return SolverResult(
        status=final_status,
        selected_candidates=best_candidates,
        completed_objectives=completed_objectives,
        execution_time_seconds=monotonic() - started_at
    )