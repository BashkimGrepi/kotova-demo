from datetime import date, datetime, timezone

import pytest

from app.core.exceptions import DataConsistencyError
from app.core.time_utils import get_week_bounds

from app.models import Employee, Shift, Customer, Assignment
from app.models.enums import (
    CleaningSkill,
    ShiftStatus,
    ValidationCode,
)

from app.optimization.data_loader import OptimizationData
from app.optimization.candidate_generator import (
    Candidate,
    CandidateGenerationResult,
)
from app.optimization.solver import SolverResult

from app.optimization.result_builder import (
    build_proposed_assignments,
    build_optimization_metrics,
    build_optimization_workloads,
    aggregate_candidate_rejections,
    build_unfilled_explanation,
    build_unfilled_shifts,
    validate_solver_result,
    build_optimization_result,
)

from app.schemas.shift import ShiftResponse
from app.schemas.optimization import SolverStatus
from app.services.scheduling_rules import ValidationIssue


@pytest.fixture
def data() -> OptimizationData:

    week_start = date(2026, 11, 30)
    start, end = get_week_bounds(week_start)

    employees = [
        Employee(
            id=employee_id,
            name=f"Employee {employee_id}",
            email=f"employee{employee_id}@example.com",
            is_active=True,
            skills=[CleaningSkill.BASIC.value],
            target_weekly_minutes=360,
            max_weekly_minutes=480,
        )
        for employee_id in (1, 2)
    ]

    customer = Customer(
        id=1,
        name="Test Customer",
        address="Test Street 1",
    )

    shifts = [
        Shift(
            id=1,
            customer_id=1,
            customer=customer,
            start_time=datetime(
                2026, 11, 30, 8,
                tzinfo=timezone.utc,
            ),
            end_time=datetime(
                2026, 11, 30, 12,
                tzinfo=timezone.utc,
            ),
            required_employees=2,
            required_skill=CleaningSkill.BASIC,
            status=ShiftStatus.PENDING,
        ),
        Shift(
            id=2,
            customer_id=1,
            customer=customer,
            start_time=datetime(
                2026, 11, 30, 12,
                tzinfo=timezone.utc,
            ),
            end_time=datetime(
                2026, 11, 30, 16,
                tzinfo=timezone.utc,
            ),
            required_employees=1,
            required_skill=CleaningSkill.BASIC,
            status=ShiftStatus.PENDING,
        ),
    ]

    return OptimizationData(
        week_start=week_start,
        start=start,
        end=end,
        employees=employees,
        shifts=shifts,
        optimizable_shifts=shifts.copy(),
        relevant_weeks=[week_start],
        assigned_employee_ids_by_shift={
            1: set(),
            2: set(),
        },
        employee_shifts={
            1: [],
            2: [],
        },
        employee_unavailabilities={
            1: [],
            2: [],
        },
        existing_weekly_minutes={
            (1, week_start): 0,
            (2, week_start): 0,
        },
    )


@pytest.fixture
def candidate_result() -> CandidateGenerationResult:

    return CandidateGenerationResult(
        candidates=[
            Candidate(employee_id=1, shift_id=1),
            Candidate(employee_id=2, shift_id=1),
            Candidate(employee_id=1, shift_id=2),
        ],
        rejected_candidates={
            (2, 2): [
                ValidationIssue(
                    code=ValidationCode.EMPLOYEE_UNAVAILABLE,
                    message="Employee is unavailable.",
                )
            ],
        },
    )


def make_solver_result(
    candidates: list[Candidate],
    status: SolverStatus = SolverStatus.OPTIMAL,
) -> SolverResult:

    return SolverResult(
        status=status,
        selected_candidates=candidates,
        completed_objectives=(
            4 if status == SolverStatus.OPTIMAL else 0
        ),
        execution_time_seconds=0.1,
    )


def test_build_proposed_assignments():

    candidates = [
        Candidate(employee_id=1, shift_id=2),
    ]

    result = build_proposed_assignments(candidates)

    assert len(result) == 1
    assert result[0].employee_id == 1
    assert result[0].shift_id == 2


def test_empty_proposed_assignments():

    assert build_proposed_assignments([]) == []


def test_metrics_after_full_optimization(
    data,
    candidate_result,
):

    shifts = [
        ShiftResponse.model_validate(shift)
        for shift in data.shifts
    ]

    proposals = build_proposed_assignments(
        candidate_result.candidates
    )

    result = build_optimization_metrics(
        shifts,
        proposals,
    )

    assert result.before.assigned_slots == 0
    assert result.before.open_slots == 3
    assert result.before.fill_rate == 0.0

    assert result.after.assigned_slots == 3
    assert result.after.open_slots == 0
    assert result.after.fully_filled_shifts == 2
    assert result.after.fill_rate == 100.0


def test_metrics_after_partial_optimization(data):

    shifts = [
        ShiftResponse.model_validate(shift)
        for shift in data.shifts
    ]

    proposals = build_proposed_assignments([
        Candidate(employee_id=1, shift_id=1),
    ])

    result = build_optimization_metrics(
        shifts,
        proposals,
    )

    assert result.after.assigned_slots == 1
    assert result.after.open_slots == 2
    assert result.after.partially_filled_shifts == 1
    assert result.after.open_shifts == 1
    assert result.after.fill_rate == 33.33


def test_metrics_without_proposals(data):

    shifts = [
        ShiftResponse.model_validate(shift)
        for shift in data.shifts
    ]

    result = build_optimization_metrics(shifts, [])

    assert result.before == result.after


def test_metrics_without_shifts():

    result = build_optimization_metrics([], [])

    assert result.before.total_shifts == 0
    assert result.after.required_slots == 0
    assert result.after.fill_rate == 0.0


def test_projected_workloads(
    data,
    candidate_result,
):

    shifts = [
        ShiftResponse.model_validate(shift)
        for shift in data.shifts
    ]

    proposals = build_proposed_assignments(
        candidate_result.candidates
    )

    result = build_optimization_workloads(
        data,
        shifts,
        proposals,
    )

    before = {
        item.employee_id: item
        for item in result.before
    }

    after = {
        item.employee_id: item
        for item in result.after
    }

    assert before[1].assigned_minutes == 0
    assert before[2].assigned_minutes == 0

    assert after[1].assigned_minutes == 480
    assert after[1].remaining_minutes == 0

    assert after[2].assigned_minutes == 240
    assert after[2].remaining_minutes == 240


def test_workloads_preserve_existing_assignments(data):

    shift = data.shifts[0]

    shift.assignment.append(
        Assignment(
            id=1,
            employee_id=2,
            shift_id=shift.id,
            created_at=data.start,
        )
    )

    shifts = [
        ShiftResponse.model_validate(item)
        for item in data.shifts
    ]

    proposals = build_proposed_assignments([
        Candidate(employee_id=1, shift_id=1),
    ])

    result = build_optimization_workloads(
        data,
        shifts,
        proposals,
    )

    before = {
        item.employee_id: item.assigned_minutes
        for item in result.before
    }

    after = {
        item.employee_id: item.assigned_minutes
        for item in result.after
    }

    assert before == {1: 0, 2: 240}
    assert after == {1: 240, 2: 240}

    assert len(shift.assignment) == 1


def test_workloads_without_proposals(data):

    shifts = [
        ShiftResponse.model_validate(shift)
        for shift in data.shifts
    ]

    result = build_optimization_workloads(
        data,
        shifts,
        [],
    )

    assert result.before == result.after


def test_workload_crossing_week_boundary(data):

    shift = data.shifts[0]

    shift.start_time = datetime(
        2026, 12, 6, 20,
        tzinfo=timezone.utc,
    )

    shift.end_time = datetime(
        2026, 12, 7, 0,
        tzinfo=timezone.utc,
    )

    shifts = [
        ShiftResponse.model_validate(item)
        for item in data.shifts
    ]

    proposals = build_proposed_assignments([
        Candidate(employee_id=1, shift_id=1),
    ])

    result = build_optimization_workloads(
        data,
        shifts,
        proposals,
    )

    after = {
        item.employee_id: item
        for item in result.after
    }

    assert after[1].assigned_minutes == 120
    assert after[1].remaining_minutes == 360


def test_aggregate_rejection_reasons():

    candidate_result = CandidateGenerationResult(
        candidates=[],
        rejected_candidates={
            (1, 1): [
                ValidationIssue(
                    code=ValidationCode.SHIFT_OVERLAP,
                    message="Overlapping shift: 48",
                ),
            ],
            (2, 1): [
                ValidationIssue(
                    code=ValidationCode.SHIFT_OVERLAP,
                    message="Overlapping shift: 49",
                ),
            ],
        },
    )

    result = aggregate_candidate_rejections(
        candidate_result
    )

    assert len(result[1]) == 1

    reason = result[1][0]

    assert reason.code == ValidationCode.SHIFT_OVERLAP
    assert reason.employee_count == 2

    assert reason.message == (
        "Employees have overlapping assignments."
    )


def test_rejection_does_not_count_employee_twice():

    issue = ValidationIssue(
        code=ValidationCode.MISSING_SKILL,
        message="Missing skill.",
    )

    candidate_result = CandidateGenerationResult(
        candidates=[],
        rejected_candidates={
            (1, 1): [issue, issue],
        },
    )

    result = aggregate_candidate_rejections(
        candidate_result
    )

    assert result[1][0].employee_count == 1


def test_employee_can_have_multiple_rejection_reasons():

    candidate_result = CandidateGenerationResult(
        candidates=[],
        rejected_candidates={
            (1, 1): [
                ValidationIssue(
                    code=ValidationCode.MISSING_SKILL,
                    message="Missing skill.",
                ),
                ValidationIssue(
                    code=ValidationCode.SHIFT_OVERLAP,
                    message="Overlapping shift.",
                ),
            ],
        },
    )

    result = aggregate_candidate_rejections(
        candidate_result
    )

    assert len(result[1]) == 2

    assert all(
        reason.employee_count == 1
        for reason in result[1]
    )


def test_empty_candidate_rejections():

    result = aggregate_candidate_rejections(
        CandidateGenerationResult(
            candidates=[],
            rejected_candidates={},
        )
    )

    assert result == {}


def test_no_unfilled_shifts_after_full_optimization(
    data,
    candidate_result,
):

    solver_result = make_solver_result(
        candidate_result.candidates
    )

    result = build_unfilled_shifts(
        data,
        candidate_result,
        solver_result,
    )

    assert result == []


def test_partially_filled_shift(
    data,
    candidate_result,
):

    solver_result = make_solver_result(
        [
            Candidate(employee_id=1, shift_id=1),
            Candidate(employee_id=1, shift_id=2),
        ],
        status=SolverStatus.FEASIBLE,
    )

    result = build_unfilled_shifts(
        data,
        candidate_result,
        solver_result,
    )

    assert len(result) == 1

    shift = result[0]

    assert shift.shift_id == 1
    assert shift.required_employees == 2
    assert shift.assigned_before == 0
    assert shift.proposed_count == 1
    assert shift.remaining_slots == 1
    assert shift.eligible_candidate_count == 2


def test_unfilled_shifts_without_candidates(data):

    candidate_result = CandidateGenerationResult(
        candidates=[],
        rejected_candidates={},
    )

    solver_result = make_solver_result(
        [],
        status=SolverStatus.NO_CANDIDATES,
    )

    result = build_unfilled_shifts(
        data,
        candidate_result,
        solver_result,
    )

    assert len(result) == 2

    assert sum(
        shift.remaining_slots
        for shift in result
    ) == 3

    assert all(
        shift.eligible_candidate_count == 0
        for shift in result
    )


def test_unfilled_shift_includes_rejection_reasons(
    data,
    candidate_result,
):

    solver_result = make_solver_result(
        [
            Candidate(employee_id=1, shift_id=1),
            Candidate(employee_id=2, shift_id=1),
        ],
        status=SolverStatus.FEASIBLE,
    )

    result = build_unfilled_shifts(
        data,
        candidate_result,
        solver_result,
    )

    assert len(result) == 1
    assert result[0].shift_id == 2

    reasons = result[0].rejection_reasons

    assert len(reasons) == 1

    assert reasons[0].code == (
        ValidationCode.EMPLOYEE_UNAVAILABLE
    )

    assert reasons[0].employee_count == 1


@pytest.mark.parametrize(
    "status, eligible_count, open_slots, expected",
    [
        (
            SolverStatus.MODEL_INVALID,
            2, 1, "model was invalid",
        ),
        (
            SolverStatus.INFEASIBLE,
            2, 1, "no feasible solution",
        ),
        (
            SolverStatus.UNKNOWN,
            2, 1, "did not return a usable solution",
        ),
        (
            SolverStatus.NO_CANDIDATES,
            0, 1, "No employees passed",
        ),
        (
            SolverStatus.OPTIMAL,
            1, 2, "not enough eligible employees",
        ),
        (
            SolverStatus.FEASIBLE,
            2, 2, "Optimality was not established",
        ),
        (
            SolverStatus.OPTIMAL,
            2, 2, "scheduling constraints",
        ),
    ],
)
def test_unfilled_explanation(
    status,
    eligible_count,
    open_slots,
    expected,
):

    result = build_unfilled_explanation(
        eligible_candidate_count=eligible_count,
        initial_open_slots=open_slots,
        solver_status=status,
    )

    assert expected in result


def test_valid_solver_result(
    data,
    candidate_result,
):

    solver_result = make_solver_result(
        candidate_result.candidates
    )

    validate_solver_result(
        data,
        candidate_result,
        solver_result,
    )


@pytest.mark.parametrize(
    "status",
    [
        SolverStatus.UNKNOWN,
        SolverStatus.INFEASIBLE,
        SolverStatus.MODEL_INVALID,
        SolverStatus.NO_CANDIDATES,
    ],
)
def test_rejects_assignments_without_usable_solution(
    data,
    candidate_result,
    status,
):

    solver_result = make_solver_result(
        [Candidate(employee_id=1, shift_id=1)],
        status=status,
    )

    with pytest.raises(
        DataConsistencyError,
        match="without a usable solution",
    ):
        validate_solver_result(
            data,
            candidate_result,
            solver_result,
        )


def test_rejects_duplicate_solver_proposals(
    data,
    candidate_result,
):

    candidate = Candidate(
        employee_id=1,
        shift_id=1,
    )

    solver_result = make_solver_result([
        candidate,
        candidate,
    ])

    with pytest.raises(
        DataConsistencyError,
        match="Duplicate solver proposal",
    ):
        validate_solver_result(
            data,
            candidate_result,
            solver_result,
        )


def test_rejects_unknown_employee(
    data,
    candidate_result,
):

    solver_result = make_solver_result([
        Candidate(employee_id=999, shift_id=1),
    ])

    with pytest.raises(
        DataConsistencyError,
        match="Unknown employee",
    ):
        validate_solver_result(
            data,
            candidate_result,
            solver_result,
        )


def test_rejects_unknown_shift(
    data,
    candidate_result,
):

    solver_result = make_solver_result([
        Candidate(employee_id=1, shift_id=999),
    ])

    with pytest.raises(
        DataConsistencyError,
        match="not optimizable",
    ):
        validate_solver_result(
            data,
            candidate_result,
            solver_result,
        )

def test_rejects_ineligible_candidate(
    data,
    candidate_result,
):

    solver_result = make_solver_result([
        Candidate(employee_id=2, shift_id=2),
    ])

    with pytest.raises(
        DataConsistencyError,
        match="ineligible candidate",
    ):
        validate_solver_result(
            data,
            candidate_result,
            solver_result,
        )


def test_rejects_existing_assignment(
    data,
    candidate_result,
):

    data.assigned_employee_ids_by_shift[1].add(1)

    solver_result = make_solver_result([
        Candidate(employee_id=1, shift_id=1),
    ])

    with pytest.raises(
        DataConsistencyError,
        match="already assigned",
    ):
        validate_solver_result(
            data,
            candidate_result,
            solver_result,
        )


def test_rejects_shift_capacity_violation(
    data,
    candidate_result,
):

    data.shifts[0].required_employees = 1

    solver_result = make_solver_result([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
    ])

    with pytest.raises(
        DataConsistencyError,
        match="exceed capacity",
    ):
        validate_solver_result(
            data,
            candidate_result,
            solver_result,
        )

def test_build_complete_optimization_result(
    data,
    candidate_result,
):

    solver_result = make_solver_result(
        candidate_result.candidates
    )

    result = build_optimization_result(
        data,
        candidate_result,
        solver_result,
    )

    assert result.solver_status == SolverStatus.OPTIMAL
    assert result.week_start == data.week_start

    assert len(result.proposed_assignments) == 3
    assert result.unfilled_shifts == []

    assert result.metrics.before.fill_rate == 0.0
    assert result.metrics.after.fill_rate == 100.0

    assert result.decision_variable_count == 3

    assert result.execution_time_seconds == (
        solver_result.execution_time_seconds
    )

    assert len(result.workloads.before) == 2
    assert len(result.workloads.after) == 2


def test_result_builder_does_not_modify_source_data(
    data,
    candidate_result,
):

    solver_result = make_solver_result(
        candidate_result.candidates
    )

    shifts_before = [
        ShiftResponse.model_validate(shift).model_dump()
        for shift in data.shifts
    ]

    build_optimization_result(
        data,
        candidate_result,
        solver_result,
    )

    shifts_after = [
        ShiftResponse.model_validate(shift).model_dump()
        for shift in data.shifts
    ]

    assert shifts_before == shifts_after

    assert data.assigned_employee_ids_by_shift == {
        1: set(),
        2: set(),
    }

    assert len(solver_result.selected_candidates) == 3


def test_result_builder_without_usable_solution(
    data,
    candidate_result,
):

    solver_result = make_solver_result(
        [],
        status=SolverStatus.UNKNOWN,
    )

    result = build_optimization_result(
        data,
        candidate_result,
        solver_result,
    )

    assert result.solver_status == SolverStatus.UNKNOWN
    assert result.proposed_assignments == []

    assert result.metrics.before == result.metrics.after
    assert result.workloads.before == result.workloads.after

    assert len(result.unfilled_shifts) == 2


def test_result_builder_rejects_invalid_proposals(
    data,
    candidate_result,
):

    solver_result = make_solver_result([
        Candidate(employee_id=999, shift_id=1),
    ])

    with pytest.raises(DataConsistencyError):
        build_optimization_result(
            data,
            candidate_result,
            solver_result,
        )