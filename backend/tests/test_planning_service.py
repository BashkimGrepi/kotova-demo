from datetime import date, datetime, timezone
from types import SimpleNamespace
from itertools import count

import pytest

from app.core.time_utils import get_week_bounds
from app.models.enums import ShiftStatus
from app.schemas.shift import FillStatus
from app.services.planning_service import (
    calculate_workloads,
    calculate_metrics,
)


@pytest.fixture
def employees():
    return [
        SimpleNamespace(
            id=1,
            target_weekly_minutes=1800,
            max_weekly_minutes=2400,
        ),
        SimpleNamespace(
            id=2,
            target_weekly_minutes=1200,
            max_weekly_minutes=1800,
        ),
    ]


@pytest.fixture
def week_bounds():
    return get_week_bounds(date(2026, 11, 30))


shift_ids = count(1)
def make_shift(
    start_time,
    end_time,
    employee_ids,
    required_employees=2,
    status=ShiftStatus.PENDING,
):
    assigned = len(employee_ids)

    if assigned == 0:
        fill_status = FillStatus.OPEN
    elif assigned < required_employees:
        fill_status = FillStatus.PARTIALLY_FILLED
    else:
        fill_status = FillStatus.FILLED

    return SimpleNamespace(
        id=next(shift_ids),
        start_time=start_time,
        end_time=end_time,
        status=status,
        assignment=[
            SimpleNamespace(employee_id=employee_id)
            for employee_id in employee_ids
        ],
        required_employees=required_employees,
        assigned_employees=assigned,
        open_slots=max(0, required_employees - assigned),
        fill_status=fill_status,
    )


def utc(day, hour):
    return datetime(
        2026, 12, day, hour,
        tzinfo=timezone.utc,
    )


def test_calculate_workloads(employees, week_bounds):
    start, end = week_bounds

    shifts = [
        make_shift(
            utc(1, 8),
            utc(1, 12),
            [1, 2],
        ),
        make_shift(
            utc(2, 8),
            utc(2, 12),
            [1],
        ),
    ]

    workloads = calculate_workloads(
        employees, shifts, start, end
    )

    by_employee = {
        item.employee_id: item
        for item in workloads
    }

    assert by_employee[1].assigned_minutes == 480
    assert by_employee[2].assigned_minutes == 240

    assert by_employee[1].remaining_minutes == 1920
    assert by_employee[2].remaining_minutes == 1560



def test_workloads_without_assignments(
    employees,
    week_bounds,
):
    start, end = week_bounds

    workloads = calculate_workloads(
        employees, [], start, end
    )

    for workload in workloads:
        assert workload.assigned_minutes == 0
        assert (
            workload.remaining_minutes
            == workload.max_weekly_minutes
        )


def test_cancelled_shift_does_not_count(
    employees,
    week_bounds,
):
    start, end = week_bounds

    shifts = [
        make_shift(
            utc(1, 8),
            utc(1, 12),
            [1],
            status=ShiftStatus.CANCELLED,
        )
    ]

    workloads = calculate_workloads(
        employees, shifts, start, end
    )

    assert workloads[0].assigned_minutes == 0



def test_workload_across_week_boundary(
    employees,
    week_bounds,
):
    start, end = week_bounds

    shifts = [
        make_shift(
            utc(6, 20),
            utc(7, 0),
            [1],
        )
    ]

    workloads = calculate_workloads(
        employees, shifts, start, end
    )

    assert workloads[0].assigned_minutes == 120


def test_remaining_minutes_never_negative(
    employees,
    week_bounds,
):
    start, end = week_bounds

    employees[0].max_weekly_minutes = 180

    shifts = [
        make_shift(
            utc(1, 8),
            utc(1, 12),
            [1],
        )
    ]

    workloads = calculate_workloads(
        employees, shifts, start, end
    )

    assert workloads[0].assigned_minutes == 240
    assert workloads[0].remaining_minutes == 0


def test_calculate_metrics():
    shifts = [
        make_shift(
            utc(1, 8),
            utc(1, 12),
            [1, 2],
            required_employees=2,
        ),
        make_shift(
            utc(2, 8),
            utc(2, 12),
            [1],
            required_employees=2,
        ),
        make_shift(
            utc(3, 8),
            utc(3, 12),
            [],
            required_employees=2,
        ),
    ]

    metrics = calculate_metrics(shifts)

    assert metrics.total_shifts == 3
    assert metrics.fully_filled_shifts == 1
    assert metrics.partially_filled_shifts == 1
    assert metrics.open_shifts == 1

    assert metrics.required_slots == 6
    assert metrics.assigned_slots == 3
    assert metrics.open_slots == 3

    assert metrics.fill_rate == 50.0



def test_metrics_without_shifts():
    metrics = calculate_metrics([])

    assert metrics.total_shifts == 0
    assert metrics.fully_filled_shifts == 0
    assert metrics.partially_filled_shifts == 0
    assert metrics.open_shifts == 0

    assert metrics.required_slots == 0
    assert metrics.assigned_slots == 0
    assert metrics.open_slots == 0

    assert metrics.fill_rate == 0.0