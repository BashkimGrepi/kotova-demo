from datetime import (
    date,
    datetime,
    time,
    timedelta,
    timezone,
)
from zoneinfo import ZoneInfo


HELSINKI = ZoneInfo("Europe/Helsinki")


def overlaps(
        start_a: datetime,
        end_a: datetime,
        start_b: datetime,
        end_b: datetime
) -> bool:
    return start_a < end_b and start_b < end_a

def duration_minutes(
        start: datetime,
        end: datetime
) -> int:

    start = start.astimezone(timezone.utc)
    end = end.astimezone(timezone.utc)

    return int(
        (end - start).total_seconds() / 60
    )


def get_week_start(value: datetime) -> date:

    local_date = value.astimezone(HELSINKI).date()

    return local_date - timedelta(
        days=local_date.weekday()
    )


def get_week_bounds(
        week_start: date,
) -> tuple[datetime, datetime]:

    if week_start.weekday() != 0:
        raise ValueError("week_start must be a Monday")

    start = datetime.combine(
        week_start,
        time.min,
        tzinfo=HELSINKI,
    )

    end = datetime.combine(
        week_start + timedelta(days=7),
        time.min,
        tzinfo=HELSINKI,
    )

    return (
        start.astimezone(timezone.utc),
        end.astimezone(timezone.utc),
    )


def overlap_minutes(
    start_a: datetime,
    end_a: datetime,
    start_b: datetime,
    end_b: datetime
) -> int:

    start = max(start_a, start_b)
    end = min(end_a, end_b)

    if start >= end:
        return 0

    return duration_minutes(start, end)