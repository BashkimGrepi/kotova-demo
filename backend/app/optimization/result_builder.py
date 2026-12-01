from app.optimization.candidate_generator import Candidate
from app.schemas.assignment import AssignmentCreate
from app.schemas.shift import ShiftResponse
from app.schemas.optimization import OptimizationMetrics
from app.services.planning_service import calculate_metrics
from app.optimization.data_loader import OptimizationData
from app.schemas.optimization import OptimizationWorkloads
from app.services.planning_service import calculate_workloads
from collections import defaultdict
from app.models.enums import ValidationCode
from app.optimization.candidate_generator import (
    CandidateGenerationResult,
)
from app.schemas.optimization import CandidateRejection
from app.schemas.optimization import (
    SolverStatus,
    UnfilledShift,
)
from app.optimization.solver import SolverResult
from app.core.exceptions import DataConsistencyError
from app.schemas.optimization import OptimizationRunResponse


REJECTION_MESSAGES: dict[ValidationCode, str] = {
    ValidationCode.EMPLOYEE_INACTIVE:
        "Employees are inactive.",

    ValidationCode.SHIFT_NOT_PENDING:
        "The shift is not pending.",

    ValidationCode.SHIFT_FULL:
        "The shift has no available slots.",

    ValidationCode.MISSING_SKILL:
        "Employees lack the required cleaning skill.",

    ValidationCode.ALREADY_ASSIGNED:
        "Employees are already assigned to this shift.",

    ValidationCode.SHIFT_OVERLAP:
        "Employees have overlapping assignments.",

    ValidationCode.EMPLOYEE_UNAVAILABLE:
        "Employees are unavailable during the shift.",

    ValidationCode.WEEKLY_LIMIT_EXCEEDED:
        "Assignments would exceed employees' maximum weekly working hours.",
}



def build_optimization_result(
    data: OptimizationData,
    candidate_result: CandidateGenerationResult,
    solver_result: SolverResult,
) -> OptimizationRunResponse:
    # build the complete optimization response

    validate_solver_result(
        data,
        candidate_result,
        solver_result
    )

    proposed_assignments = build_proposed_assignments(
        solver_result.selected_candidates
    )

    shifts = [
        ShiftResponse.model_validate(shift)
        for shift in data.shifts
    ]

    metrics = build_optimization_metrics(
        shifts,
        proposed_assignments,
    )

    workloads = build_optimization_workloads(
        data,
        shifts,
        proposed_assignments,
    )

    unfilled_shifts = build_unfilled_shifts(
        data,
        candidate_result,
        solver_result,
    )


    return OptimizationRunResponse(
        solver_status=solver_result.status,
        week_start=data.week_start,
        proposed_assignments=proposed_assignments,
        unfilled_shifts=unfilled_shifts,
        metrics=metrics,
        workloads=workloads,
        decision_variable_count=len(
            candidate_result.candidates
        ),
        execution_time_seconds=(
            solver_result.execution_time_seconds
        ),
    )


def build_proposed_assignments(
    selected_candidates: list[Candidate],
) -> list[AssignmentCreate]:
    # Convert selected candidates into assignment proposals.

    return [
        AssignmentCreate(
            employee_id=candidate.employee_id,
            shift_id=candidate.shift_id,
        )
        for candidate in selected_candidates
    ]


def build_optimization_metrics(
        shifts: list[ShiftResponse],
        proposed_assignments: list[AssignmentCreate],
) -> OptimizationMetrics:

    # build actual and projected planning metrics

    return OptimizationMetrics(
        before=calculate_metrics(shifts),
        after=calculate_metrics(
            shifts,
            proposed_assignments=proposed_assignments
        )
    )

def build_optimization_workloads(
        data: OptimizationData,
        shifts: list[ShiftResponse],
        proposed_assignments: list[AssignmentCreate],
) -> OptimizationWorkloads:

    # builds actual and projected weekly workloads

    before = calculate_workloads(
        employees=data.employees,
        shifts=shifts,
        start=data.start,
        end=data.end,
    )

    after = calculate_workloads(
        employees=data.employees,
        shifts=shifts,
        start=data.start,
        end=data.end,
        proposed_assignments=proposed_assignments,
    )

    return OptimizationWorkloads(
        before=before,
        after=after
    )


def aggregate_candidate_rejections(
    candidate_result: CandidateGenerationResult,
) -> dict[int, list[CandidateRejection]]:
    # Aggregate candidate rejection reasons by shift.

    rejected_employees: dict[
        int,
        dict[ValidationCode, set[int]],
    ] = defaultdict(lambda: defaultdict(set))

    for (
        employee_id,
        shift_id,
    ), issues in candidate_result.rejected_candidates.items():

        for issue in issues:
            rejected_employees[shift_id][issue.code].add(
                employee_id
            )

    return {
        shift_id: [
            CandidateRejection(
                code=code,
                message=REJECTION_MESSAGES[code],
                employee_count=len(employee_ids),
            )
            for code, employee_ids in sorted(
                reasons.items(),
                key=lambda item: (
                    -len(item[1]),
                    item[0].value,
                ),
            )
        ]
        for shift_id, reasons in rejected_employees.items()
    }


def build_unfilled_explanation(
    *,
    eligible_candidate_count: int,
    initial_open_slots: int,
    solver_status: SolverStatus,
) -> str:
    # Explain why a shift remains unfilled.

    if solver_status == SolverStatus.MODEL_INVALID:
        return (
            "The optimization model was invalid. "
            "No assignment proposal could be generated."
        )

    if solver_status == SolverStatus.INFEASIBLE:
        return (
            "The optimization model had no feasible solution."
        )

    if solver_status == SolverStatus.UNKNOWN:
        return (
            "The optimizer did not return a usable solution."
        )

    if eligible_candidate_count == 0:
        return (
            "No employees passed the initial "
            "assignment validation for this shift."
        )

    if eligible_candidate_count < initial_open_slots:
        return (
            "There were not enough eligible employees "
            "to fill all initially open slots."
        )

    if solver_status == SolverStatus.FEASIBLE:
        return (
            "The shift remains partially or fully unfilled "
            "in the available feasible solution. "
            "Optimality was not established."
        )

    return (
        "Eligible employees were available, but the shift "
        "remained unfilled in the overall optimization "
        "solution due to scheduling constraints "
        "or optimization priorities."
    )


def build_unfilled_shifts(
    data: OptimizationData,
    candidate_result: CandidateGenerationResult,
    solver_result: SolverResult,
) -> list[UnfilledShift]:
    """Build information about remaining unfilled shifts."""

    eligible_counts: dict[int, int] = defaultdict(int)

    proposed_counts: dict[int, int] = defaultdict(int)

    for candidate in candidate_result.candidates:
        eligible_counts[candidate.shift_id] += 1

    for candidate in solver_result.selected_candidates:
        proposed_counts[candidate.shift_id] += 1

    rejections_by_shift = aggregate_candidate_rejections(
        candidate_result
    )

    unfilled_shifts: list[UnfilledShift] = []

    for shift in data.optimizable_shifts:

        assigned_before = len(
            data.assigned_employee_ids_by_shift[shift.id]
        )

        proposed_count = proposed_counts[shift.id]

        initial_open_slots = (
            shift.required_employees - assigned_before
        )

        remaining_slots = (
            initial_open_slots - proposed_count
        )

        if remaining_slots <= 0:
            continue

        eligible_count = eligible_counts[shift.id]

        unfilled_shifts.append(
            UnfilledShift(
                shift_id=shift.id,
                required_employees=shift.required_employees,
                assigned_before=assigned_before,
                proposed_count=proposed_count,
                remaining_slots=remaining_slots,
                eligible_candidate_count=eligible_count,
                rejection_reasons=rejections_by_shift.get(
                    shift.id,
                    [],
                ),
                explanation=build_unfilled_explanation(
                    eligible_candidate_count=eligible_count,
                    initial_open_slots=initial_open_slots,
                    solver_status=solver_result.status,
                ),
            )
        )

    return unfilled_shifts


def validate_solver_result(
    data: OptimizationData,
    candidate_result: CandidateGenerationResult,
    solver_result: SolverResult,
) -> None:
    # Validate the structural integrity of solver proposals.

    selected = solver_result.selected_candidates

    if (
        selected
        and solver_result.status not in (
            SolverStatus.OPTIMAL,
            SolverStatus.FEASIBLE,
        )
    ):
        raise DataConsistencyError(
            "Solver returned assignments without a usable solution."
        )

    eligible_pairs = {
        (candidate.employee_id, candidate.shift_id)
        for candidate in candidate_result.candidates
    }

    employee_ids = {
        employee.id
        for employee in data.employees
    }

    shifts_by_id = {
        shift.id: shift
        for shift in data.optimizable_shifts
    }

    seen_pairs: set[tuple[int, int]] = set()

    proposed_counts: dict[int, int] = defaultdict(int)

    for candidate in selected:

        employee_id = candidate.employee_id
        shift_id = candidate.shift_id

        pair = (employee_id, shift_id)

        if pair in seen_pairs:
            raise DataConsistencyError(
                f"Duplicate solver proposal: {pair}."
            )

        seen_pairs.add(pair)

        if employee_id not in employee_ids:
            raise DataConsistencyError(
                f"Unknown employee in solver proposal: "
                f"{employee_id}."
            )

        if shift_id not in shifts_by_id:
            raise DataConsistencyError(
                f"Shift {shift_id} is not optimizable."
            )

        if pair not in eligible_pairs:
            raise DataConsistencyError(
                f"Solver selected an ineligible candidate: "
                f"{pair}."
            )

        assigned_employee_ids = (
            data.assigned_employee_ids_by_shift[shift_id]
        )

        if employee_id in assigned_employee_ids:
            raise DataConsistencyError(
                f"Employee {employee_id} is already assigned "
                f"to shift {shift_id}."
            )

        proposed_counts[shift_id] += 1

        shift = shifts_by_id[shift_id]

        total_assigned = (
            len(assigned_employee_ids)
            + proposed_counts[shift_id]
        )

        if total_assigned > shift.required_employees:
            raise DataConsistencyError(
                f"Solver proposals exceed capacity "
                f"for shift {shift_id}."
            )