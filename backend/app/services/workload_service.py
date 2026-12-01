from collections.abc import Iterable
from datetime import datetime
from typing import Protocol

from app.core.time_utils import (
    normalize_interval,
    overlap_minutes,
)

from app.models.enums import ShiftStatus


class WorkloadShift(Protocol):

    @property
    def id(self) -> int: ...

    @property
    def start_time(self) -> datetime: ...

    @property
    def end_time(self) -> datetime: ...

    @property
    def status(self) -> ShiftStatus: ...


def calculate_shift_minutes(
    shift: WorkloadShift,
    start: datetime,
    end: datetime,
) -> int:
   # Calculate working minutes contributed by a shift.

    start, end = normalize_interval(start, end)

    if shift.status == ShiftStatus.CANCELLED:
        return 0

    return overlap_minutes(
        shift.start_time,
        shift.end_time,
        start,
        end,
    )


def calculate_assigned_minutes(
    shifts: Iterable[WorkloadShift],
    start: datetime,
    end: datetime,
    *,
    exclude_shift_id: int | None = None,
) -> int:
    # Calculate assigned working minutes within an interval.

    start, end = normalize_interval(start, end)

    return sum(
        calculate_shift_minutes(
            shift,
            start,
            end,
        )
        for shift in shifts
        if shift.id != exclude_shift_id
    )