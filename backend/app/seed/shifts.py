from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.models.shift import Shift
from app.models.enums import CleaningSkill, ShiftStatus


HELSINKI = ZoneInfo("Europe/Helsinki")


def seed_shifts(
    db: Session,
    customers: list[Customer],
    week_start: date,
) -> list[Shift]:

    basic = CleaningSkill.BASIC
    deep = CleaningSkill.DEEP_CLEANING
    specialized = CleaningSkill.SPECIALIZED

    weekday_templates = [
        # customer index, start, end, employees, skill
        (0, 6, 9, 2, basic),
        (1, 8, 11, 1, basic),
        (2, 9, 13, 2, basic),
        (3, 10, 13, 1, deep),
        (4, 12, 15, 1, basic),
        (5, 13, 16, 2, specialized),
        (6, 15, 18, 1, deep),
        (7, 17, 20, 1, basic),
    ]

    weekend_templates = [
        (2, 8, 12, 2, basic),
        (3, 9, 12, 1, deep),
        (6, 11, 15, 2, basic),
        (8, 13, 16, 1, specialized),
        (9, 16, 19, 1, basic),
    ]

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