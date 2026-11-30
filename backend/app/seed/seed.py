from collections import Counter
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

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


def get_week_start() -> date:
    today = datetime.now(ZoneInfo("Europe/Helsinki")).date()
    return today - timedelta(days=today.weekday())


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

            week_start = get_week_start()

            employees = seed_employees(db)
            customers = seed_customers(db)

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
                assignment_counts[shift.id] == shift.required_employees
                for shift in shifts
            )

            open_shifts = sum(
                assignment_counts[shift.id] == 0
                for shift in shifts
            )

            partially_filled = (
                len(shifts) - fully_filled - open_shifts
            )

            db.commit()

            print("\n--- CleanPlanner Demo Data ---")
            print(f"Week start: {week_start}")
            print(f"Employees: {len(employees)}")
            print(f"Customers: {len(customers)}")
            print(f"Shifts: {len(shifts)}")
            print(f"Unavailabilities: {len(unavailabilities)}")
            print(f"Assignments: {len(assignments)}")
            print(f"Required employee slots: {required_slots}")
            print(f"Open employee slots: {required_slots - len(assignments)}")
            print(f"Fully filled shifts: {fully_filled}")
            print(f"Partially filled shifts: {partially_filled}")
            print(f"Completely open shifts: {open_shifts}")
            print("Seed completed successfully.")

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