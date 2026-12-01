from sqlalchemy import select
from sqlalchemy.orm import Session
from datetime import date
from app.core.time_utils import (
    get_week_bounds,
    overlaps
)
from app.models.enums import (
    ShiftStatus,
    ValidationCode,
)

from app.schemas.assignment import AssignmentCreate
from app.core.exceptions import (
    BusinessRuleError,
    NotFoundError,
)

from app.models import (
    Assignment,
    Employee,
    Shift,
    Unavailability,
)
from app.services.scheduling_rules import (
    ValidationIssue,
    validate_assignment,
)



def create_assignments(
    db: Session,
    assignments: list[AssignmentCreate],
    week_start: date,
) -> list[Assignment]:

    #create assignments in a single atomic transaction

    _validate_batch_input(assignments)

    get_week_bounds(week_start)

    if db.in_transaction():
        raise RuntimeError(
            "Batch assignment creation requires a session without an active transaction. "
        )

    if db.new or db.dirty or db.deleted:
        raise RuntimeError(
            "Batch assignment creation requires a clean db session"
        )

    employee_ids = {
        item.employee_id
        for item in assignments
    }

    shift_ids = {
        item.shift_id
        for item in assignments
    }

    created_assignments: list[Assignment] = []

    with db.begin():

        locked_shifts = _lock_assignment_resources(
            db=db,
            employee_ids=employee_ids,
            shift_ids=shift_ids
        )

        _validate_planning_week(
            shifts=locked_shifts,
            week_start=week_start,
        )

        for item in assignments:
            assignment = _create_assignment_without_commit(
                db=db,
                employee_id=item.employee_id,
                shift_id=item.shift_id
            )

            created_assignments.append(assignment)

    return created_assignments


def create_assignment(
    db: Session,
    employee_id: int,
    shift_id: int,
) -> Assignment:
    # create and commit a single assignment

    try:
        _lock_assignment_resources(
            db=db,
            employee_ids={employee_id},
            shift_ids={shift_id}
        )

        assignment = _create_assignment_without_commit(
            db=db,
            employee_id=employee_id,
            shift_id=shift_id
        )

        db.commit()
        return assignment

    except Exception:
        db.rollback()
        raise




def check_assignment(
    db: Session,
    employee_id: int,
    shift_id: int,
) -> list[ValidationIssue]:

    employee = db.get(Employee, employee_id)

    if employee is None:
        raise NotFoundError("Employee", employee_id)

    shift = db.get(Shift, shift_id)

    if shift is None:
        raise NotFoundError("Shift", shift_id)

    assigned_employee_ids = set(
        db.scalars(
            select(Assignment.employee_id)
            .where(Assignment.shift_id == shift_id)
        ).all()
    )

    employee_shifts = list(
        db.scalars(
            select(Shift)
            .join(
                Assignment,
                Assignment.shift_id == Shift.id,
            )
            .where(
                Assignment.employee_id == employee_id,
                Shift.status != ShiftStatus.CANCELLED,
            )
        ).all()
    )

    unavailabilities = list(
        db.scalars(
            select(Unavailability)
            .where(
                Unavailability.employee_id == employee_id,
                Unavailability.start_time < shift.end_time,
                Unavailability.end_time > shift.start_time
            )
        ).all()
    )


    return validate_assignment(
        employee=employee,
        shift=shift,
        assigned_employee_ids=assigned_employee_ids,
        employee_shifts=employee_shifts,
        unavailabilities=unavailabilities
    )

def _validate_batch_input(
    assignments: list[AssignmentCreate],
) -> None:
    # validate assignment batch input

    if not assignments:
        raise ValueError("Assignment batch cannot be empty.")

    pairs = {
        (item.employee_id, item.shift_id)
        for item in assignments
    }

    if len(pairs) != len(assignments):
        raise ValueError("Duplicate assignments found in the batch.")



def _validate_planning_week(
    shifts: dict[int, Shift],
    week_start: date,
) -> None:
    # ensure all proposed shifts overlap the planning week

    start, end = get_week_bounds(week_start)

    for shift in shifts.values():

        if not overlaps(
            shift.start_time,
            shift.end_time,
            start,
            end
        ):
            raise BusinessRuleError(
                ValidationCode.SHIFT_OUTSIDE_PLANNING_WEEK,
                f"Shift {shift.id} is outside the planning week. "
                f"Planning week: {start} - {end}"
            )

    

def _lock_assignment_resources(
    db: Session,
    employee_ids: set[int],
    shift_ids: set[int],
) -> dict[int, Shift]:
    # Lock employees and shifts in a consistent order.

    for employee_id in sorted(employee_ids):

        employee = db.scalar(
            select(Employee)
            .where(Employee.id == employee_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        if employee is None:
            raise NotFoundError(
                "Employee",
                employee_id,
            )

    locked_shifts: dict[int, Shift] = {}

    for shift_id in sorted(shift_ids):

        shift = db.scalar(
            select(Shift)
            .where(Shift.id == shift_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        if shift is None:
            raise NotFoundError(
                "Shift",
                shift_id,
            )

        locked_shifts[shift_id] = shift

    return locked_shifts


def _create_assignment_without_commit(
    db: Session,
    employee_id: int,
    shift_id: int,
) -> Assignment:
    # validate and create an assignment without committing 

    # the caller must lock the requred resources and manage the transaction.

    issues = check_assignment(
        db,
        employee_id,
        shift_id
    )

    if issues:
        issue = issues[0]

        raise BusinessRuleError(
            issue.code,
            issue.message,
        )

    assignment = Assignment(
        employee_id=employee_id,
        shift_id=shift_id
    )

    db.add(assignment)
    db.flush()
    db.refresh(assignment)

    return assignment



def delete_assignment(
    db: Session,
    assignment_id: int,
) -> None:

    try:
        assignment = db.get(
            Assignment,
            assignment_id,
        )

        if assignment is None:
            raise NotFoundError(
                "Assignment",
                assignment_id,
            )

        employee_id = assignment.employee_id
        shift_id = assignment.shift_id

        db.scalar(
            select(Employee)
            .where(Employee.id == employee_id)
            .with_for_update()
        )

        shift = db.scalar(
            select(Shift)
            .where(Shift.id == shift_id)
            .with_for_update()
        )

        db.refresh(assignment)

        if shift.status != ShiftStatus.PENDING:

            raise BusinessRuleError(
                ValidationCode.SHIFT_NOT_PENDING,
                "Only pending shifts can be modified.",
            )

        db.delete(assignment)
        db.commit()

    except Exception:
        db.rollback()
        raise