from datetime import datetime, timezone

import pytest

from app.models.employee import Employee
from app.models.shift import Shift
from app.models.unavailability import Unavailability
from app.models.enums import (
    CleaningSkill,
    ShiftStatus,
    ValidationCode,
)
from app.services.scheduling_rules import validate_assignment
from datetime import datetime, timezone
from types import SimpleNamespace

@pytest.fixture
def employee():
    return Employee(
        id=1,
        name="Test Employee",
        email="employee@example.com",
        target_weekly_minutes=1800,
        max_weekly_minutes=2400,
        skills=[CleaningSkill.BASIC.value],
        is_active=True,
    )


@pytest.fixture
def shift():
    return Shift(
        id=1,
        customer_id=1,
        start_time=datetime(
            2026, 11, 30, 8, 0,
            tzinfo=timezone.utc,
        ),
        end_time=datetime(
            2026, 11, 30, 12, 0,
            tzinfo=timezone.utc,
        ),
        required_employees=2,
        required_skill=CleaningSkill.BASIC,
        status=ShiftStatus.PENDING,
    )


def test_valid_assignment(employee, shift):
    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert issues == []


def test_unavailable_employee_without_existing_shifts(
    employee,
    shift,
):
    unavailability = Unavailability(
        id=1,
        employee_id=employee.id,
        start_time=shift.start_time,
        end_time=shift.end_time,
        reason="Sick leave",
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[unavailability],
    )

    assert ValidationCode.EMPLOYEE_UNAVAILABLE in {
        issue.code for issue in issues
    }


def test_weekly_limit_without_existing_shifts(
    employee,
    shift,
):
    employee.max_weekly_minutes = 180

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert ValidationCode.WEEKLY_LIMIT_EXCEEDED in {
        issue.code for issue in issues
    }


def test_inactive_employee(employee, shift):
    employee.is_active = False

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert ValidationCode.EMPLOYEE_INACTIVE in {
        issue.code for issue in issues
    }


def test_missing_skill(employee, shift):
    shift.required_skill = CleaningSkill.SPECIALIZED

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert ValidationCode.MISSING_SKILL in {
        issue.code for issue in issues
    }


def test_shift_full(employee, shift):
    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids={2, 3},
        employee_shifts=[],
        unavailabilities=[],
    )

    assert ValidationCode.SHIFT_FULL in {
        issue.code for issue in issues
    }


def test_employee_already_assigned(employee, shift):
    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids={employee.id},
        employee_shifts=[],
        unavailabilities=[],
    )

    assert ValidationCode.ALREADY_ASSIGNED in {
        issue.code for issue in issues
    }


def test_cancelled_shift(employee, shift):
    shift.status = ShiftStatus.CANCELLED

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert ValidationCode.SHIFT_NOT_PENDING in {
        issue.code for issue in issues
    }


def test_weekly_limit_exactly_at_maximum(
    employee,
    shift,
):
    employee.max_weekly_minutes = 240

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert issues == []


def test_weekly_limit_exceeded_by_one_minute(
    employee,
    shift,
):
    employee.max_weekly_minutes = 239

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert any(
        issue.code == ValidationCode.WEEKLY_LIMIT_EXCEEDED
        for issue in issues
    )


def test_existing_workload_counts_towards_limit(
    employee,
    shift,
):
    employee.max_weekly_minutes = 479

    existing_shift = SimpleNamespace(
        id=999,
        start_time=datetime(
            2026, 12, 1, 8,
            tzinfo=timezone.utc,
        ),
        end_time=datetime(
            2026, 12, 1, 12,
            tzinfo=timezone.utc,
        ),
        status=ShiftStatus.PENDING,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[existing_shift],
        unavailabilities=[],
    )

    assert any(
        issue.code == ValidationCode.WEEKLY_LIMIT_EXCEEDED
        for issue in issues
    )

def test_overlapping_shift_is_rejected(
    employee,
    shift,
):
    existing_shift = SimpleNamespace(
        id=999,
        start_time=datetime(
            2026, 11, 30, 10,
            tzinfo=timezone.utc,
        ),
        end_time=datetime(
            2026, 11, 30, 14,
            tzinfo=timezone.utc,
        ),
        status=ShiftStatus.PENDING,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[existing_shift],
        unavailabilities=[],
    )

    assert any(
        issue.code == ValidationCode.SHIFT_OVERLAP
        for issue in issues
    )

def test_adjacent_shifts_are_allowed(
    employee,
    shift,
):
    existing_shift = SimpleNamespace(
        id=999,
        start_time=datetime(
            2026, 11, 30, 12,
            tzinfo=timezone.utc,
        ),
        end_time=datetime(
            2026, 11, 30, 16,
            tzinfo=timezone.utc,
        ),
        status=ShiftStatus.PENDING,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[existing_shift],
        unavailabilities=[],
    )

    assert issues == []

def test_cancelled_existing_shift_is_ignored(
    employee,
    shift,
):
    employee.max_weekly_minutes = 240

    existing_shift = SimpleNamespace(
        id=999,
        start_time=shift.start_time,
        end_time=shift.end_time,
        status=ShiftStatus.CANCELLED,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[existing_shift],
        unavailabilities=[],
    )

    assert issues == []

def test_unavailability_at_shift_end_is_allowed(
    employee,
    shift,
):
    absence = SimpleNamespace(
        employee_id=employee.id,
        start_time=datetime(
            2026, 11, 30, 12,
            tzinfo=timezone.utc,
        ),
        end_time=datetime(
            2026, 11, 30, 16,
            tzinfo=timezone.utc,
        ),
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[absence],
    )

    assert issues == []

def test_other_employee_unavailability_is_ignored(
    employee,
    shift,
):
    absence = SimpleNamespace(
        employee_id=999,
        start_time=shift.start_time,
        end_time=shift.end_time,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[absence],
    )

    assert issues == []

def test_cross_week_shift_within_both_limits(
    employee,
    shift,
):
    employee.max_weekly_minutes = 120

    shift.start_time = datetime(
        2026, 12, 6, 20,
        tzinfo=timezone.utc,
    )

    shift.end_time = datetime(
        2026, 12, 7, 0,
        tzinfo=timezone.utc,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[],
        unavailabilities=[],
    )

    assert issues == []

def test_cross_week_shift_exceeds_first_week(
    employee,
    shift,
):
    employee.max_weekly_minutes = 240

    shift.start_time = datetime(
        2026, 12, 6, 20,
        tzinfo=timezone.utc,
    )

    shift.end_time = datetime(
        2026, 12, 7, 0,
        tzinfo=timezone.utc,
    )

    existing_shift = SimpleNamespace(
        id=999,
        start_time=datetime(
            2026, 12, 1, 8,
            tzinfo=timezone.utc,
        ),
        end_time=datetime(
            2026, 12, 1, 11,
            tzinfo=timezone.utc,
        ),
        status=ShiftStatus.PENDING,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[existing_shift],
        unavailabilities=[],
    )

    assert any(
        issue.code == ValidationCode.WEEKLY_LIMIT_EXCEEDED
        and "2026-11-30" in issue.message
        for issue in issues
    )

def test_cross_week_shift_exceeds_second_week(
    employee,
    shift,
):
    employee.max_weekly_minutes = 240

    shift.start_time = datetime(
        2026, 12, 6, 20,
        tzinfo=timezone.utc,
    )

    shift.end_time = datetime(
        2026, 12, 7, 0,
        tzinfo=timezone.utc,
    )

    existing_shift = SimpleNamespace(
        id=999,
        start_time=datetime(
            2026, 12, 8, 8,
            tzinfo=timezone.utc,
        ),
        end_time=datetime(
            2026, 12, 8, 11,
            tzinfo=timezone.utc,
        ),
        status=ShiftStatus.PENDING,
    )

    issues = validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=set(),
        employee_shifts=[existing_shift],
        unavailabilities=[],
    )

    assert any(
        issue.code == ValidationCode.WEEKLY_LIMIT_EXCEEDED
        and "2026-12-07" in issue.message
        for issue in issues
    )