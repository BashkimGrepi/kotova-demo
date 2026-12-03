
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.models.shift import Shift
from app.models.enums import CleaningSkill, ShiftStatus
from app.core.constants import HELSINKI_TIMEZONE

HELSINKI = ZoneInfo(HELSINKI_TIMEZONE)

BASIC = CleaningSkill.BASIC
DEEP = CleaningSkill.DEEP_CLEANING
SPECIALIZED = CleaningSkill.SPECIALIZED

ShiftTemplate = tuple[int, int, int, int, CleaningSkill]


# Customer index, start hour, end hour,
# required employees, required skill.

WEEK_49_WEEKDAYS: list[ShiftTemplate] = [
    (0, 6, 9, 2, BASIC),
    (1, 8, 11, 1, BASIC),
    (2, 9, 13, 2, BASIC),
    (3, 10, 13, 1, DEEP),
    (4, 12, 15, 1, BASIC),
    (5, 13, 16, 2, SPECIALIZED),
    (6, 15, 18, 1, DEEP),
    (7, 17, 20, 1, BASIC),
]

WEEK_49_WEEKENDS: list[ShiftTemplate] = [
    (2, 8, 12, 2, BASIC),
    (3, 9, 12, 1, DEEP),
    (6, 11, 15, 2, BASIC),
    (8, 13, 16, 1, SPECIALIZED),
    (9, 16, 19, 1, BASIC),
]


# Week 50: Normal scheduling scenario.

WEEK_50_WEEKDAYS: list[ShiftTemplate] = [
    (0, 6, 9, 2, BASIC),
    (1, 7, 10, 1, BASIC),
    (2, 9, 12, 2, BASIC),
    (3, 10, 14, 1, DEEP),
    (9, 11, 14, 2, BASIC),
    (5, 13, 16, 2, SPECIALIZED),
    (6, 15, 18, 1, DEEP),
    (7, 17, 21, 1, BASIC),
]

WEEK_50_WEEKENDS: list[ShiftTemplate] = [
    (2, 8, 11, 2, BASIC),
    (4, 9, 12, 1, BASIC),
    (6, 12, 15, 1, DEEP),
    (8, 14, 17, 1, SPECIALIZED),
    (9, 17, 20, 1, BASIC),
]


# Week 51: Challenging scheduling scenario.
# Overlapping specialized shifts deliberately
# create competition for qualified employees.

WEEK_51_WEEKDAYS: list[ShiftTemplate] = [
    (0, 6, 10, 2, BASIC),
    (1, 8, 12, 2, BASIC),
    (2, 9, 13, 2, BASIC),
    (3, 10, 14, 1, DEEP),
    (5, 11, 15, 2, SPECIALIZED),
    (8, 12, 16, 2, SPECIALIZED),
    (6, 15, 19, 1, DEEP),
    (7, 17, 21, 1, BASIC),
]

WEEK_51_WEEKENDS: list[ShiftTemplate] = [
    (2, 8, 12, 2, BASIC),
    (3, 9, 13, 1, DEEP),
    (5, 11, 15, 2, SPECIALIZED),
    (8, 12, 16, 2, SPECIALIZED),
    (6, 16, 20, 1, DEEP),
]


WEEK_TEMPLATES = {
    date(2026, 11, 30): (
        WEEK_49_WEEKDAYS,
        WEEK_49_WEEKENDS,
    ),
    date(2026, 12, 7): (
        WEEK_50_WEEKDAYS,
        WEEK_50_WEEKENDS,
    ),
    date(2026, 12, 14): (
        WEEK_51_WEEKDAYS,
        WEEK_51_WEEKENDS,
    ),
}


def seed_shifts(
    db: Session,
    customers: list[Customer],
    week_start: date,
) -> list[Shift]:

    if week_start not in WEEK_TEMPLATES:
        raise ValueError(
            f"No shift templates configured for {week_start}"
        )

    weekday_templates, weekend_templates = (
        WEEK_TEMPLATES[week_start]
    )

    shifts: list[Shift] = []

    for day_offset in range(7):
        current_date = week_start + timedelta(days=day_offset)

        templates = (
            weekday_templates
            if day_offset < 5
            else weekend_templates
        )

        for customer_idx, start, end, required, skill in templates:
            shifts.append(
                Shift(
                    customer_id=customers[customer_idx].id,
                    start_time=datetime.combine(
                        current_date,
                        time(hour=start),
                        tzinfo=HELSINKI,
                    ),
                    end_time=datetime.combine(
                        current_date,
                        time(hour=end),
                        tzinfo=HELSINKI,
                    ),
                    required_employees=required,
                    required_skill=skill,
                    status=ShiftStatus.PENDING,
                )
            )

    db.add_all(shifts)
    db.flush()

    return shifts
