from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.models.employee import Employee
from app.models.unavailability import Unavailability


HELSINKI = ZoneInfo("Europe/Helsinki")


def seed_unavailabilities(
    db: Session,
    employees: list[Employee],
    week_start: date,
) -> list[Unavailability]:

    data = [
        (0, 1, 6, 20, "Personal appointment"),
        (2, 2, 8, 14, "Unavailable"),
        (4, 3, 6, 12, "Training"),
        (6, 4, 12, 20, "Personal appointment"),
    ]

    unavailabilities = []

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