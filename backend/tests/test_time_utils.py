from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from app.core.time_utils import get_weeks_for_interval

import pytest
from app.core.constants import HELSINKI_TIMEZONE
from app.core.time_utils import (
    overlaps,
    duration_minutes,
    get_week_start,
    get_week_bounds,
    overlap_minutes,
    to_utc,
    normalize_interval,
)


HELSINKI = ZoneInfo(HELSINKI_TIMEZONE)


def utc(day: int, hour: int) -> datetime:
    return datetime(
        2026, 12, day, hour,
        tzinfo=timezone.utc,
    )

def test_overlapping_intervals():
    assert overlaps(
        utc(1, 8),
        utc(1, 12),
        utc(1, 10),
        utc(1, 14),
    )

def test_adjacent_intervals_do_not_overlap():
    assert not overlaps(
        utc(1, 8),
        utc(1, 12),
        utc(1, 12),
        utc(1, 16),
    )

def test_separate_intervals_do_not_overlap():
    assert not overlaps(
        utc(1, 8),
        utc(1, 12),
        utc(1, 14),
        utc(1, 18),
    )

def test_duration_minutes():
    assert duration_minutes(
        utc(1, 8),
        utc(1, 12),
    ) == 240

def test_overlap_minutes():
    assert overlap_minutes(
        utc(1, 8),
        utc(1, 12),
        utc(1, 10),
        utc(1, 14),
    ) == 120

def test_overlap_minutes_without_overlap():
    assert overlap_minutes(
        utc(1, 8),
        utc(1, 12),
        utc(1, 14),
        utc(1, 18),
    ) == 0

def test_get_week_start():
    assert get_week_start(
        utc(2, 12)
    ) == date(2026, 11, 30)

def test_week_start_uses_helsinki_timezone():
    value = datetime(
        2026, 12, 6, 23, 0,
        tzinfo=timezone.utc,
    )

    assert get_week_start(value) == date(
        2026, 12, 7
    )

def test_get_week_bounds():
    start, end = get_week_bounds(
        date(2026, 11, 30)
    )

    assert start == datetime(
        2026, 11, 29, 22, 0,
        tzinfo=timezone.utc,
    )

    assert end == datetime(
        2026, 12, 6, 22, 0,
        tzinfo=timezone.utc,
    )

def test_week_bounds_rejects_non_monday():
    with pytest.raises(ValueError):
        get_week_bounds(
            date(2026, 12, 1)
        )

def test_overlap_minutes_across_weeks():
    shift_start = utc(6, 20)
    shift_end = utc(7, 0)

    first_start, first_end = get_week_bounds(
        date(2026, 11, 30)
    )

    second_start, second_end = get_week_bounds(
        date(2026, 12, 7)
    )

    first_week_minutes = overlap_minutes(
        shift_start,
        shift_end,
        first_start,
        first_end,
    )

    second_week_minutes = overlap_minutes(
        shift_start,
        shift_end,
        second_start,
        second_end,
    )

    assert first_week_minutes == 120
    assert second_week_minutes == 120

    assert (
        first_week_minutes + second_week_minutes
        == 240
    )

def test_week_bounds_summer_time_transition():
    start, end = get_week_bounds(
        date(2026, 3, 23)
    )

    assert end - start == timedelta(hours=167)

def test_week_bounds_winter_time_transition():
    start, end = get_week_bounds(
        date(2026, 10, 19)
    )

    assert end - start == timedelta(hours=169)

def test_duration_across_dst_transition():
    start = datetime(
        2026, 3, 29, 2, 0,
        tzinfo=HELSINKI,
    )

    end = datetime(
        2026, 3, 29, 5, 0,
        tzinfo=HELSINKI,
    )

    assert duration_minutes(start, end) == 120


def test_to_utc_rejects_naive_datetime():
    value = datetime(2026, 12, 1, 8)

    with pytest.raises(
        ValueError,
        match="timezone-aware",
    ):
        to_utc(value)


def test_to_utc_converts_helsinki_time():
    value = datetime(
        2026, 12, 1, 10,
        tzinfo=HELSINKI,
    )

    assert to_utc(value) == utc(1, 8)


def test_get_week_start_rejects_naive_datetime():
    value = datetime(2026, 12, 1, 8)

    with pytest.raises(
        ValueError,
        match="timezone-aware",
    ):
        get_week_start(value)


@pytest.mark.parametrize(
    "start, end",
    [
        (utc(1, 12), utc(1, 8)),
        (utc(1, 8), utc(1, 8)),
    ],
)
def test_normalize_interval_rejects_invalid_range(
    start,
    end,
):
    with pytest.raises(
        ValueError,
        match="Interval end must be after start",
    ):
        normalize_interval(start, end)


def test_duration_rejects_invalid_interval():
    with pytest.raises(ValueError):
        duration_minutes(
            utc(1, 12),
            utc(1, 8),
        )


def test_overlaps_rejects_invalid_interval():
    with pytest.raises(ValueError):
        overlaps(
            utc(1, 12),
            utc(1, 8),
            utc(1, 10),
            utc(1, 14),
        )


def test_overlap_minutes_rejects_invalid_interval():
    with pytest.raises(ValueError):
        overlap_minutes(
            utc(1, 8),
            utc(1, 12),
            utc(1, 16),
            utc(1, 14),
        )


def test_duration_rejects_naive_datetime():
    with pytest.raises(ValueError):
        duration_minutes(
            datetime(2026, 12, 1, 8),
            utc(1, 12),
        )


def test_overlaps_rejects_naive_datetime():
    with pytest.raises(ValueError):
        overlaps(
            datetime(2026, 12, 1, 8),
            utc(1, 12),
            utc(1, 10),
            utc(1, 14),
        )


def test_overlap_minutes_rejects_naive_datetime():
    with pytest.raises(ValueError):
        overlap_minutes(
            utc(1, 8),
            utc(1, 12),
            datetime(2026, 12, 1, 10),
            utc(1, 14),
        )


def test_duration_across_repeated_hour():
    start = datetime(
        2026, 10, 25, 3, 0,
        tzinfo=HELSINKI,
        fold=0,
    )

    end = datetime(
        2026, 10, 25, 3, 0,
        tzinfo=HELSINKI,
        fold=1,
    )

    assert duration_minutes(start, end) == 60


def test_repeated_hour_intervals_do_not_overlap():
    start_a = datetime(
        2026, 10, 25, 3, 0,
        tzinfo=HELSINKI,
        fold=0,
    )

    end_a = datetime(
        2026, 10, 25, 3, 30,
        tzinfo=HELSINKI,
        fold=0,
    )

    start_b = datetime(
        2026, 10, 25, 3, 0,
        tzinfo=HELSINKI,
        fold=1,
    )

    end_b = datetime(
        2026, 10, 25, 3, 30,
        tzinfo=HELSINKI,
        fold=1,
    )

    assert not overlaps(
        start_a,
        end_a,
        start_b,
        end_b,
    )

    assert overlap_minutes(
        start_a,
        end_a,
        start_b,
        end_b,
    ) == 0


def test_get_weeks_for_interval_single_week():
    assert get_weeks_for_interval(
        utc(1, 8),
        utc(1, 12),
    ) == [date(2026, 11, 30)]


def test_get_weeks_for_interval_crosses_week_boundary():
    assert get_weeks_for_interval(
        utc(6, 20),
        utc(7, 0),
    ) == [
        date(2026, 11, 30),
        date(2026, 12, 7),
    ]


def test_get_weeks_for_interval_exact_boundary():
    assert get_weeks_for_interval(
        utc(6, 18),
        utc(6, 22),
    ) == [date(2026, 11, 30)]


def test_get_weeks_for_interval_multiple_weeks():
    assert get_weeks_for_interval(
        utc(1, 8),
        utc(15, 12),
    ) == [
        date(2026, 11, 30),
        date(2026, 12, 7),
        date(2026, 12, 14),
    ]


def test_get_weeks_for_interval_invalid_range():
    with pytest.raises(ValueError):
        get_weeks_for_interval(
            utc(1, 12),
            utc(1, 8),
        )


def test_get_weeks_for_interval_naive_datetime():
    with pytest.raises(ValueError):
        get_weeks_for_interval(
            datetime(2026, 12, 1, 8),
            utc(1, 12),
        )