
from collections import Counter
from datetime import date

from sqlalchemy import delete, func, select

from app.db.session import SessionLocal

from app.models import (
    Assignment,
    Customer,
    Employee,
    Shift,
    Unavailability,
)

from app.seed.employees import seed_employees
from app.seed.customers import seed_customers
from app.seed.shifts import seed_shifts
from app.seed.unavailabilities import seed_unavailabilities
from app.seed.assignments import seed_assignments


# Week start, open_every, partial_every
SEED_WEEKS = [
    (date(2026, 11, 30), 5, 3),
    (date(2026, 12, 7), 5, 4),
    (date(2026, 12, 14), 3, 2),
]


def seed_database(reset: bool = False) -> None:

    with SessionLocal() as db:
        try:
            models = (
                Assignment,
                Unavailability,
                Shift,
                Customer,
                Employee,
            )

            if reset:
                for model in models:
                    db.execute(delete(model))

                db.flush()

            elif any(
                db.scalar(select(func.count()).select_from(model))
                for model in models
            ):
                print("Database already contains data.")
                print("Use --reset to recreate demo data.")
                return

            employees = seed_employees(db)
            customers = seed_customers(db)

            total_shifts = 0
            total_assignments = 0
            total_unavailabilities = 0
            total_required_slots = 0

            weekly_summaries: list[str] = []

            for week_start, open_every, partial_every in SEED_WEEKS:

                shifts = seed_shifts(
                    db,
                    customers,
                    week_start,
                )

                unavailabilities = seed_unavailabilities(
                    db,
                    employees,
                    week_start,
                )

                assignments = seed_assignments(
                    db,
                    employees,
                    shifts,
                    unavailabilities,
                    open_every=open_every,
                    partial_every=partial_every,
                )

                assignment_counts = Counter(
                    assignment.shift_id
                    for assignment in assignments
                )

                required_slots = sum(
                    shift.required_employees
                    for shift in shifts
                )

                fully_filled = sum(
                    assignment_counts[shift.id]
                    == shift.required_employees
                    for shift in shifts
                )

                open_shifts = sum(
                    assignment_counts[shift.id] == 0
                    for shift in shifts
                )

                partially_filled = (
                    len(shifts)
                    - fully_filled
                    - open_shifts
                )

                open_slots = required_slots - len(assignments)

                fill_rate = (
                    len(assignments) / required_slots * 100
                    if required_slots > 0
                    else 0.0
                )

                total_shifts += len(shifts)
                total_assignments += len(assignments)
                total_unavailabilities += len(unavailabilities)
                total_required_slots += required_slots

                weekly_summaries.append(
                    f"\n--- Week {week_start.isocalendar().week} ---\n"
                    f"Week start: {week_start}\n"
                    f"Shifts: {len(shifts)}\n"
                    f"Unavailabilities: {len(unavailabilities)}\n"
                    f"Assignments: {len(assignments)}\n"
                    f"Required employee slots: {required_slots}\n"
                    f"Open employee slots: {open_slots}\n"
                    f"Fully filled shifts: {fully_filled}\n"
                    f"Partially filled shifts: {partially_filled}\n"
                    f"Completely open shifts: {open_shifts}\n"
                    f"Fill rate: {fill_rate:.1f}%"
                )

            db.commit()

            print("\n--- Smart Planner Demo Data ---")
            print(f"Employees: {len(employees)}")
            print(f"Customers: {len(customers)}")
            print(f"Weeks: {len(SEED_WEEKS)}")

            for summary in weekly_summaries:
                print(summary)

            print("\n--- Total Summary ---")
            print(f"Total shifts: {total_shifts}")
            print(f"Total assignments: {total_assignments}")
            print(f"Total unavailabilities: {total_unavailabilities}")
            print(f"Total required slots: {total_required_slots}")
            print(
                f"Total open slots: "
                f"{total_required_slots - total_assignments}"
            )

            print("\nSeed completed successfully.")

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete existing data and recreate demo data.",
    )

    args = parser.parse_args()

    seed_database(reset=args.reset)
