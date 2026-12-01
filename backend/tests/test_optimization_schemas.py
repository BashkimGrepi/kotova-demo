from datetime import date

import pytest
from pydantic import ValidationError

from app.schemas.optimization import (
    OptimizationRunRequest,
    OptimizationApplyRequest,
    SolverStatus,
)
from app.schemas.assignment import AssignmentCreate


def test_run_request_accepts_monday():
    request = OptimizationRunRequest(
        week_start=date(2026, 11, 30)
    )

    assert request.week_start == date(2026, 11, 30)


def test_run_request_rejects_non_monday():
    with pytest.raises(ValidationError):
        OptimizationRunRequest(
            week_start=date(2026, 12, 1)
        )


def test_apply_request_accepts_assignments():
    request = OptimizationApplyRequest(
        week_start=date(2026, 11, 30),
        proposed_assignments=[
            AssignmentCreate(
                employee_id=1,
                shift_id=1,
            ),
            AssignmentCreate(
                employee_id=2,
                shift_id=1,
            ),
        ],
    )

    assert len(request.proposed_assignments) == 2


def test_apply_request_rejects_empty_assignments():
    with pytest.raises(ValidationError):
        OptimizationApplyRequest(
            week_start=date(2026, 11, 30),
            proposed_assignments=[],
        )


def test_apply_request_rejects_duplicate_assignments():
    with pytest.raises(ValidationError):
        OptimizationApplyRequest(
            week_start=date(2026, 11, 30),
            proposed_assignments=[
                AssignmentCreate(
                    employee_id=1,
                    shift_id=1,
                ),
                AssignmentCreate(
                    employee_id=1,
                    shift_id=1,
                ),
            ],
        )


def test_apply_request_rejects_non_monday():
    with pytest.raises(ValidationError):
        OptimizationApplyRequest(
            week_start=date(2026, 12, 1),
            proposed_assignments=[
                AssignmentCreate(
                    employee_id=1,
                    shift_id=1,
                ),
            ],
        )


@pytest.mark.parametrize(
    "employee_id, shift_id",
    [
        (0, 1),
        (-1, 1),
        (1, 0),
        (1, -1),
    ],
)
def test_assignment_rejects_invalid_ids(
    employee_id,
    shift_id,
):
    with pytest.raises(ValidationError):
        AssignmentCreate(
            employee_id=employee_id,
            shift_id=shift_id,
        )


def test_solver_status_values():
    assert {status.value for status in SolverStatus} == {
        "OPTIMAL",
        "FEASIBLE",
        "INFEASIBLE",
        "MODEL_INVALID",
        "UNKNOWN",
        "NO_CANDIDATES",
    }