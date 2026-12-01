from datetime import date, datetime, timezone

import pytest

from app.models.employee import Employee
from app.models.shift import Shift
from app.models.enums import (
    CleaningSkill,
    ShiftStatus,
    ValidationCode,
)

from app.optimization.data_loader import OptimizationData

from app.optimization.candidate_generator import (
    Candidate,
    generate_candidates,
)

from app.core.time_utils import get_week_bounds


@pytest.fixture
def data() -> OptimizationData:

    week_start = date(2026, 11, 30)
    start, end = get_week_bounds(week_start)

    employee = Employee(
        id=1,
        name="Test Employee",
        email="employee@example.com",
        is_active=True,
        skills=[CleaningSkill.BASIC.value],
        target_weekly_minutes=1800,
        max_weekly_minutes=2400,
    )

    shift = Shift(
        id=1,
        customer_id=1,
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
    )

    return OptimizationData(
        week_start=week_start,
        start=start,
        end=end,
        employees=[employee],
        shifts=[shift],
        optimizable_shifts=[shift],
        relevant_weeks=[week_start],
        assigned_employee_ids_by_shift={1: set()},
        employee_shifts={1: []},
        employee_unavailabilities={1: []},
        existing_weekly_minutes={
            (1, week_start): 0,
        },
    )

def test_generates_eligible_candidate(data):

    result = generate_candidates(data)

    assert result.candidates == [
        Candidate(employee_id=1, shift_id=1)
    ]

    assert result.rejected_candidates == {}


def test_preserves_multiple_rejection_reasons(data):

    employee = data.employees[0]

    employee.is_active = False
    employee.skills = []

    result = generate_candidates(data)

    assert result.candidates == []

    issues = result.rejected_candidates[(1, 1)]

    codes = {issue.code for issue in issues}

    assert codes == {
        ValidationCode.EMPLOYEE_INACTIVE,
        ValidationCode.MISSING_SKILL,
    }

def test_processes_all_employees(data):

    second_employee = Employee(
        id=2,
        name="Second Employee",
        email="second@example.com",
        is_active=True,
        skills=[],
        target_weekly_minutes=1800,
        max_weekly_minutes=2400,
    )

    data.employees.append(second_employee)

    data.employee_shifts[2] = []
    data.employee_unavailabilities[2] = []

    data.existing_weekly_minutes[
        (2, data.week_start)
    ] = 0

    result = generate_candidates(data)

    assert result.candidates == [
        Candidate(employee_id=1, shift_id=1)
    ]

    assert set(result.rejected_candidates) == {
        (2, 1)
    }

    assert (
        len(result.candidates)
        + len(result.rejected_candidates)
        == 2
    )


def test_no_employees(data):

    data.employees.clear()
    data.employee_shifts.clear()
    data.employee_unavailabilities.clear()
    data.existing_weekly_minutes.clear()

    result = generate_candidates(data)

    assert result.candidates == []
    assert result.rejected_candidates == {}


def test_no_optimizable_shifts(data):

    data.optimizable_shifts.clear()

    result = generate_candidates(data)

    assert result.candidates == []
    assert result.rejected_candidates == {}


def test_missing_employee_shift_data_fails(data):

    del data.employee_shifts[1]

    with pytest.raises(KeyError):
        generate_candidates(data)