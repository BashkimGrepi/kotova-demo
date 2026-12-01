from datetime import datetime, timezone
from types import SimpleNamespace

import pytest

from app.models.enums import ShiftStatus

from app.services.workload_service import (
    calculate_shift_minutes,
    calculate_assigned_minutes,
)


def utc(day: int, hour: int) -> datetime:
    return datetime(
        2026,
        12,
        day,
        hour,
        tzinfo=timezone.utc,
    )


def make_shift(
    shift_id: int,
    start: datetime,
    end: datetime,
    status: ShiftStatus = ShiftStatus.PENDING,
):
    return SimpleNamespace(
        id=shift_id,
        start_time=start,
        end_time=end,
        status=status,
    )


def test_calculate_shift_minutes():
    shift = make_shift(
        1, utc(1, 8), utc(1, 12)
    )

    assert calculate_shift_minutes(
        shift,
        utc(1, 0),
        utc(2, 0),
    ) == 240


def test_cancelled_shift_contributes_zero_minutes():
    shift = make_shift(
        1,
        utc(1, 8),
        utc(1, 12),
        ShiftStatus.CANCELLED,
    )

    assert calculate_shift_minutes(
        shift,
        utc(1, 0),
        utc(2, 0),
    ) == 0


def test_completed_shift_contributes_minutes():
    shift = make_shift(
        1,
        utc(1, 8),
        utc(1, 12),
        ShiftStatus.COMPLETED,
    )

    assert calculate_shift_minutes(
        shift,
        utc(1, 0),
        utc(2, 0),
    ) == 240


def test_shift_outside_interval():
    shift = make_shift(
        1, utc(1, 8), utc(1, 12)
    )

    assert calculate_shift_minutes(
        shift,
        utc(2, 0),
        utc(3, 0),
    ) == 0


def test_shift_partially_inside_interval():
    shift = make_shift(
        1, utc(1, 8), utc(1, 12)
    )

    assert calculate_shift_minutes(
        shift,
        utc(1, 10),
        utc(1, 14),
    ) == 120


def test_calculate_assigned_minutes():
    shifts = [
        make_shift(
            1, utc(1, 8), utc(1, 12)
        ),
        make_shift(
            2, utc(2, 8), utc(2, 14)
        ),
        make_shift(
            3,
            utc(3, 8),
            utc(3, 12),
            ShiftStatus.CANCELLED,
        ),
    ]

    assert calculate_assigned_minutes(
        shifts,
        utc(1, 0),
        utc(4, 0),
    ) == 600


def test_calculate_assigned_minutes_excludes_shift():
    shifts = [
        make_shift(
            1, utc(1, 8), utc(1, 12)
        ),
        make_shift(
            2, utc(2, 8), utc(2, 14)
        ),
    ]

    assert calculate_assigned_minutes(
        shifts,
        utc(1, 0),
        utc(3, 0),
        exclude_shift_id=1,
    ) == 360


def test_calculate_assigned_minutes_empty():
    assert calculate_assigned_minutes(
        [],
        utc(1, 0),
        utc(2, 0),
    ) == 0


def test_calculate_assigned_minutes_invalid_interval():
    with pytest.raises(ValueError):
        calculate_assigned_minutes(
            [],
            utc(2, 0),
            utc(1, 0),
        )


def test_calculate_shift_minutes_invalid_interval():
    shift = make_shift(
        1, utc(1, 8), utc(1, 12)
    )

    with pytest.raises(ValueError):
        calculate_shift_minutes(
            shift,
            utc(2, 0),
            utc(1, 0),
        )


def test_calculate_shift_minutes_invalid_shift():
    shift = make_shift(
        1, utc(1, 12), utc(1, 8)
    )

    with pytest.raises(ValueError):
        calculate_shift_minutes(
            shift,
            utc(1, 0),
            utc(2, 0),
        )