from datetime import date, datetime, timezone
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

from app.models.enums import ShiftStatus

from app.optimization import data_loader

from app.optimization.data_loader import (
    get_optimizable_shifts,
    get_relevant_weeks,
    group_assigned_employee_ids,
    group_employee_shifts,
    group_employee_unavailabilities,
    calculate_existing_weekly_minutes,
    load_optimization_data,
)
from sqlalchemy.exc import OperationalError

from app.core.exceptions import DataConsistencyError

from app.optimization.data_loader import (
    load_shifts,
    load_existing_assignments,
    load_unavailabilities,
)


WEEK_START = date(2026, 11, 30)
PREVIOUS_WEEK = date(2026, 11, 23)
NEXT_WEEK = date(2026, 12, 7)


def utc(month, day, hour):
    return datetime(
        2026,
        month,
        day,
        hour,
        tzinfo=timezone.utc,
    )


def make_shift(
    shift_id,
    start_time,
    end_time,
    employee_ids=None,
    required_employees=2,
    status=ShiftStatus.PENDING,
):
    return SimpleNamespace(
        id=shift_id,
        start_time=start_time,
        end_time=end_time,
        required_employees=required_employees,
        status=status,
        assignment=[
            SimpleNamespace(employee_id=employee_id)
            for employee_id in (employee_ids or [])
        ],
    )


@pytest.fixture
def employees():
    return [
        SimpleNamespace(id=1),
        SimpleNamespace(id=2),
        SimpleNamespace(id=3),
    ]


def test_get_optimizable_shifts():
    start = utc(12, 1, 8)
    end = utc(12, 1, 12)

    shifts = [
        make_shift(1, start, end, []),
        make_shift(2, start, end, [1]),
        make_shift(3, start, end, [1, 2]),
        make_shift(
            4, start, end, [],
            status=ShiftStatus.COMPLETED,
        ),
        make_shift(
            5, start, end, [],
            status=ShiftStatus.CANCELLED,
        ),
    ]

    result = get_optimizable_shifts(shifts)

    assert [shift.id for shift in result] == [1, 2]


def test_get_optimizable_shifts_empty():
    assert get_optimizable_shifts([]) == []



def test_get_relevant_weeks_single_week():
    shift = make_shift(
        1,
        utc(12, 1, 8),
        utc(12, 1, 12),
    )

    result = get_relevant_weeks(
        WEEK_START, [shift]
    )

    assert result == [WEEK_START]



def test_get_relevant_weeks_next_week():
    shift = make_shift(
        1,
        utc(12, 6, 20),
        utc(12, 7, 0),
    )

    result = get_relevant_weeks(
        WEEK_START, [shift]
    )

    assert result == [
        WEEK_START,
        NEXT_WEEK,
    ]


def test_get_relevant_weeks_previous_week():
    shift = make_shift(
        1,
        utc(11, 29, 20),
        utc(11, 30, 0),
    )

    result = get_relevant_weeks(
        WEEK_START, [shift]
    )

    assert result == [
        PREVIOUS_WEEK,
        WEEK_START,
    ]


def test_get_relevant_weeks_exact_boundary():
    shift = make_shift(
        1,
        utc(12, 6, 18),
        utc(12, 6, 22),
    )

    result = get_relevant_weeks(
        WEEK_START, [shift]
    )

    assert result == [WEEK_START]


def test_get_relevant_weeks_without_shifts():
    result = get_relevant_weeks(
        WEEK_START, []
    )

    assert result == [WEEK_START]



def test_group_assigned_employee_ids():
    start = utc(12, 1, 8)
    end = utc(12, 1, 12)

    shifts = [
        make_shift(1, start, end, [1, 2]),
        make_shift(2, start, end, [3]),
        make_shift(3, start, end, []),
    ]

    result = group_assigned_employee_ids(shifts)

    assert result == {
        1: {1, 2},
        2: {3},
        3: set(),
    }


def test_group_employee_shifts(employees):
    shift1 = make_shift(
        1, utc(12, 1, 8), utc(12, 1, 12)
    )

    shift2 = make_shift(
        2, utc(12, 2, 8), utc(12, 2, 12)
    )

    assignments = [
        SimpleNamespace(
            employee_id=1,
            shift=shift1,
        ),
        SimpleNamespace(
            employee_id=1,
            shift=shift2,
        ),
        SimpleNamespace(
            employee_id=2,
            shift=shift1,
        ),
    ]

    result = group_employee_shifts(
        employees, assignments
    )

    assert result == {
        1: [shift1, shift2],
        2: [shift1],
        3: [],
    }



def test_group_employee_unavailabilities(employees):
    absence1 = SimpleNamespace(employee_id=1)
    absence2 = SimpleNamespace(employee_id=1)
    absence3 = SimpleNamespace(employee_id=2)

    result = group_employee_unavailabilities(
        employees,
        [absence1, absence2, absence3],
    )

    assert result == {
        1: [absence1, absence2],
        2: [absence3],
        3: [],
    }



def test_calculate_existing_weekly_minutes(employees):
    shift1 = make_shift(
        1, utc(12, 1, 8), utc(12, 1, 12)
    )

    shift2 = make_shift(
        2, utc(12, 2, 8), utc(12, 2, 14)
    )

    employee_shifts = {
        1: [shift1, shift2],
        2: [shift1],
        3: [],
    }

    result = calculate_existing_weekly_minutes(
        employees,
        employee_shifts,
        [WEEK_START],
    )

    assert result == {
        (1, WEEK_START): 600,
        (2, WEEK_START): 240,
        (3, WEEK_START): 0,
    }


def test_existing_minutes_across_weeks(employees):
    shift = make_shift(
        1,
        utc(12, 6, 20),
        utc(12, 7, 0),
    )

    result = calculate_existing_weekly_minutes(
        employees,
        {
            1: [shift],
            2: [],
            3: [],
        },
        [WEEK_START, NEXT_WEEK],
    )

    assert result[(1, WEEK_START)] == 120
    assert result[(1, NEXT_WEEK)] == 120

    assert result[(2, WEEK_START)] == 0
    assert result[(2, NEXT_WEEK)] == 0


def test_existing_minutes_ignore_cancelled(employees):
    shift = make_shift(
        1,
        utc(12, 1, 8),
        utc(12, 1, 12),
        status=ShiftStatus.CANCELLED,
    )

    result = calculate_existing_weekly_minutes(
        employees,
        {
            1: [shift],
            2: [],
            3: [],
        },
        [WEEK_START],
    )

    assert result[(1, WEEK_START)] == 0


def test_existing_minutes_outside_selected_week(employees):
    shift = make_shift(
        1,
        utc(12, 8, 8),
        utc(12, 8, 12),
    )

    result = calculate_existing_weekly_minutes(
        employees,
        {
            1: [shift],
            2: [],
            3: [],
        },
        [WEEK_START, NEXT_WEEK],
    )

    assert result[(1, WEEK_START)] == 0
    assert result[(1, NEXT_WEEK)] == 240


def test_load_optimization_data(
    monkeypatch,
    employees,
):
    shift = make_shift(
        1,
        utc(12, 6, 20),
        utc(12, 7, 0),
        employee_ids=[1],
    )

    next_week_shift = make_shift(
        2,
        utc(12, 8, 8),
        utc(12, 8, 12),
        employee_ids=[1],
    )

    assignments = [
        SimpleNamespace(
            employee_id=1,
            shift=shift,
        ),
        SimpleNamespace(
            employee_id=1,
            shift=next_week_shift,
        ),
    ]

    absence = SimpleNamespace(employee_id=2)

    monkeypatch.setattr(
        data_loader,
        "load_employees",
        lambda db: employees,
    )

    monkeypatch.setattr(
        data_loader,
        "load_shifts",
        lambda db, start, end: [shift],
    )

    monkeypatch.setattr(
        data_loader,
        "load_existing_assignments",
        lambda db, start, end: assignments,
    )

    monkeypatch.setattr(
        data_loader,
        "load_unavailabilities",
        lambda db, start, end: [absence],
    )

    data = load_optimization_data(
        Mock(),
        WEEK_START,
    )

    assert data.week_start == WEEK_START
    assert len(data.employees) == 3
    assert len(data.shifts) == 1
    assert len(data.optimizable_shifts) == 1

    assert data.relevant_weeks == [
        WEEK_START,
        NEXT_WEEK,
    ]

    assert data.assigned_employee_ids_by_shift == {
        1: {1}
    }

    assert data.employee_shifts[1] == [
        shift,
        next_week_shift,
    ]

    assert data.employee_unavailabilities[2] == [
        absence
    ]

    assert data.existing_weekly_minutes[
        (1, WEEK_START)
    ] == 120

    assert data.existing_weekly_minutes[
        (1, NEXT_WEEK)
    ] == 360


@pytest.mark.parametrize(
    "loader",
    [
        load_shifts,
        load_existing_assignments,
        load_unavailabilities,
    ],
)
def test_loader_rejects_invalid_interval(loader):
    db = Mock()

    with pytest.raises(
        ValueError,
        match="Interval end must be after start",
    ):
        loader(
            db,
            utc(12, 1, 12),
            utc(12, 1, 8),
        )

    db.scalars.assert_not_called()


@pytest.mark.parametrize(
    "loader",
    [
        load_shifts,
        load_existing_assignments,
        load_unavailabilities,
    ],
)
def test_loader_rejects_naive_datetime(loader):
    db = Mock()

    with pytest.raises(
        ValueError,
        match="timezone-aware",
    ):
        loader(
            db,
            datetime(2026, 12, 1, 8),
            utc(12, 1, 12),
        )

    db.scalars.assert_not_called()


def test_group_employee_shifts_unknown_employee(
    employees,
):
    assignment = SimpleNamespace(
        employee_id=999,
        shift=make_shift(
            1,
            utc(12, 1, 8),
            utc(12, 1, 12),
        ),
    )

    with pytest.raises(
        DataConsistencyError,
        match="unknown employee 999",
    ):
        group_employee_shifts(
            employees,
            [assignment],
        )


def test_group_unavailabilities_unknown_employee(
    employees,
):
    absence = SimpleNamespace(
        employee_id=999,
    )

    with pytest.raises(
        DataConsistencyError,
        match="unknown employee 999",
    ):
        group_employee_unavailabilities(
            employees,
            [absence],
        )


def test_database_error_is_propagated():
    db = Mock()

    error = OperationalError(
        "SELECT employees",
        {},
        Exception("Database connection lost"),
    )

    db.scalars.side_effect = error

    with pytest.raises(OperationalError) as exc_info:
        load_optimization_data(
            db,
            WEEK_START,
        )

    assert exc_info.value is error

    db.commit.assert_not_called()
    db.rollback.assert_not_called()


def test_load_optimization_data_empty_database():
    db = Mock()

    db.scalars.return_value.all.return_value = []

    data = load_optimization_data(
        db,
        WEEK_START,
    )

    assert data.employees == []
    assert data.shifts == []
    assert data.optimizable_shifts == []

    assert data.relevant_weeks == [WEEK_START]

    assert data.assigned_employee_ids_by_shift == {}
    assert data.employee_shifts == {}
    assert data.employee_unavailabilities == {}
    assert data.existing_weekly_minutes == {}

    db.commit.assert_not_called()
    db.rollback.assert_not_called()


def test_loader_uses_extended_week_bounds(
    monkeypatch,
    employees,
):
    shift = make_shift(
        1,
        utc(12, 6, 20),
        utc(12, 7, 0),
    )

    db = Mock()

    assignment_loader = Mock(return_value=[])
    unavailability_loader = Mock(return_value=[])

    monkeypatch.setattr(
        data_loader,
        "load_employees",
        Mock(return_value=employees),
    )

    monkeypatch.setattr(
        data_loader,
        "load_shifts",
        Mock(return_value=[shift]),
    )

    monkeypatch.setattr(
        data_loader,
        "load_existing_assignments",
        assignment_loader,
    )

    monkeypatch.setattr(
        data_loader,
        "load_unavailabilities",
        unavailability_loader,
    )

    data = load_optimization_data(
        db,
        WEEK_START,
    )

    expected_start = utc(11, 29, 22)
    expected_end = utc(12, 13, 22)

    assignment_loader.assert_called_once_with(
        db,
        expected_start,
        expected_end,
    )

    unavailability_loader.assert_called_once_with(
        db,
        expected_start,
        expected_end,
    )

    assert data.relevant_weeks == [
        WEEK_START,
        NEXT_WEEK,
    ]

def test_optimization_data_without_shifts(
    monkeypatch,
    employees,
):
    monkeypatch.setattr(
        data_loader,
        "load_employees",
        Mock(return_value=employees),
    )

    monkeypatch.setattr(
        data_loader,
        "load_shifts",
        Mock(return_value=[]),
    )

    monkeypatch.setattr(
        data_loader,
        "load_existing_assignments",
        Mock(return_value=[]),
    )

    monkeypatch.setattr(
        data_loader,
        "load_unavailabilities",
        Mock(return_value=[]),
    )

    data = load_optimization_data(
        Mock(),
        WEEK_START,
    )

    assert data.employees == employees
    assert data.shifts == []
    assert data.optimizable_shifts == []
    assert data.relevant_weeks == [WEEK_START]

    assert data.existing_weekly_minutes == {
        (employee.id, WEEK_START): 0
        for employee in employees
    }

def test_invalid_week_rejected_before_database_access():
    db = Mock()

    with pytest.raises(
        ValueError,
        match="Monday",
    ):
        load_optimization_data(
            db,
            date(2026, 12, 1),
        )

    db.scalars.assert_not_called()