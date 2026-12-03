
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.models.employee import Employee
from app.models.unavailability import Unavailability
from app.core.constants import HELSINKI_TIMEZONE
HELSINKI = ZoneInfo(HELSINKI_TIMEZONE)


# Employee index, day offset, start hour,
# end hour, reason.

WEEK_UNAVAILABILITIES = {
    date(2026, 11, 30): [
        (0, 1, 6, 20, "Personal appointment"),
        (2, 2, 8, 14, "Unavailable"),
        (4, 3, 6, 12, "Training"),
        (6, 4, 12, 20, "Personal appointment"),
    ],

    date(2026, 12, 7): [
        (1, 0, 6, 12, "Personal appointment"),
        (3, 1, 12, 20, "Unavailable"),
        (4, 2, 8, 14, "Training"),
        (6, 3, 6, 12, "Personal appointment"),
        (7, 5, 8, 16, "Family commitment"),
    ],

    date(2026, 12, 14): [
        (0, 0, 6, 21, "Annual leave"),
        (0, 1, 6, 21, "Annual leave"),
        (0, 2, 6, 21, "Annual leave"),

        (1, 3, 6, 16, "Training"),
        (1, 4, 10, 21, "Personal appointment"),

        (6, 1, 6, 21, "Unavailable"),
        (6, 4, 6, 21, "Unavailable"),

        (2, 2, 8, 16, "Personal appointment"),
        (4, 3, 6, 14, "Training"),
        (5, 5, 6, 21, "Family commitment"),
    ],
}


def seed_unavailabilities(
    db: Session,
    employees: list[Employee],
    week_start: date,
) -> list[Unavailability]:

    if week_start not in WEEK_UNAVAILABILITIES:
        raise ValueError(
            f"No unavailability data configured for {week_start}"
        )

    data = WEEK_UNAVAILABILITIES[week_start]

    unavailabilities: list[Unavailability] = []

    for employee_idx, day, start, end, reason in data:
        current_date = week_start + timedelta(days=day)

        unavailabilities.append(
            Unavailability(
                employee_id=employees[employee_idx].id,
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
                reason=reason,
            )
        )

    db.add_all(unavailabilities)
    db.flush()

    return unavailabilities
