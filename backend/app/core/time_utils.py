from datetime import (
    date,
    datetime,
    time,
    timedelta,
    timezone,
)
from zoneinfo import ZoneInfo
from app.core.constants import HELSINKI_TIMEZONE


def to_utc(value: datetime) -> datetime:
    # converts a timezone aware datetime to utc

    if value.tzinfo is None or value.utcoffset() is None:
        raise ValueError(
            "Datetime must be timezone-aware."
        )

    return value.astimezone(timezone.utc)


def normalize_interval(
    start: datetime,
    end: datetime,
) -> tuple[datetime, datetime]:
    # validate a time interval and normalize it to utc

    start = to_utc(start)
    end = to_utc(end)

    if end <= start:
        raise ValueError(
            "Interval end must be after start."
        )

    return start, end


# validate if the two time intervals overlap in time
def overlaps(
        start_a: datetime,
        end_a: datetime,
        start_b: datetime,
        end_b: datetime
) -> bool:
    # return whether the two time intervals overlap
    start_a, end_a = normalize_interval(
        start_a, end_a
    )

    start_b, end_b = normalize_interval(
        start_b, end_b
    )

    return start_a < end_b and start_b < end_a


def duration_minutes(
        start: datetime,
        end: datetime
) -> int:

    # return the duration in whole minutes

    start, end = normalize_interval(start, end)

    return int(
        (end - start).total_seconds() / 60
    )


# get the start of the week (Monday) for a given datetime
def get_week_start(value: datetime) -> date:

    value = to_utc(value)

    local_date = value.astimezone(
        ZoneInfo(HELSINKI_TIMEZONE)
    ).date()

    return local_date - timedelta(
        days=local_date.weekday()
    )

# get the start and end datetime of a week given the week start date
def get_week_bounds(
        week_start: date,
) -> tuple[datetime, datetime]:

    # return the UTC boundaries of a Helsinki-local week

    if week_start.weekday() != 0:
        raise ValueError(
            "week_start must be a Monday."
        )

    start = datetime.combine(
        week_start,
        time.min,
        tzinfo=ZoneInfo(HELSINKI_TIMEZONE),
    )

    end = datetime.combine(
        week_start + timedelta(days=7),
        time.min,
        tzinfo=ZoneInfo(HELSINKI_TIMEZONE),
    )

    return to_utc(start), to_utc(end)



# calculate the overlap duration in minutes between two time intervals
def overlap_minutes(
    start_a: datetime,
    end_a: datetime,
    start_b: datetime,
    end_b: datetime
) -> int:
     
    start_a, end_a = normalize_interval(
        start_a, end_a
    )

    start_b, end_b = normalize_interval(
        start_b, end_b
    )

    start = max(start_a, start_b)
    end = min(end_a, end_b)

    if start >= end:
        return 0

    return int(
        (end - start).total_seconds() / 60
    )

def get_weeks_for_interval(
    start: datetime,
    end: datetime,
) -> list[date]:
    # Return all Helsinki-local weeks touched by an interval.

    start, end = normalize_interval(start, end)

    weeks: list[date] = []
    current_week = get_week_start(start)

    while True:
        week_start, _ = get_week_bounds(current_week)

        if week_start >= end:
            break

        weeks.append(current_week)
        current_week += timedelta(days=7)

    return weeks