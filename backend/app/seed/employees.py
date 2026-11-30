from sqlalchemy.orm import Session

from app.models.employee import Employee
from app.models.enums import CleaningSkill


def seed_employees(db: Session) -> list[Employee]:
    basic = CleaningSkill.BASIC.value
    deep = CleaningSkill.DEEP_CLEANING.value
    specialized = CleaningSkill.SPECIALIZED.value

    data = [
        ("Matti Virtanen", 2250, 2400, [basic, deep, specialized]),
        ("Laura Korhonen", 2250, 2400, [basic, deep, specialized]),
        ("Anna Laine", 1800, 2100, [basic, deep]),
        ("Pekka Nieminen", 1800, 2100, [basic]),
        ("Sofia Mäkinen", 1500, 1800, [basic, deep]),
        ("Elias Hämäläinen", 1200, 1500, [basic]),
        ("Emma Koskinen", 1200, 1500, [basic, specialized]),
        ("Oskari Heikkinen", 900, 1200, [basic]),
    ]

    employees = [
        Employee(
            name=name,
            email=f"employee{i}@cleanplanner.example",
            target_weekly_minutes=target,
            max_weekly_minutes=maximum,
            skills=skills,
            is_active=True,
        )
        for i, (name, target, maximum, skills)
        in enumerate(data, start=1)
    ]

    db.add_all(employees)
    db.flush()

    return employees