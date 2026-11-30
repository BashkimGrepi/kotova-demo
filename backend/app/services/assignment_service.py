from sqlalchemy import select
from sqlalchemy.orm import Session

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

from app.models.enums import ShiftStatus

from app.services.scheduling_rules import (
    ValidationIssue,
    validate_assignment,
)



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


def create_assignment(
    db: Session,
    employee_id: int,
    shift_id: int,
) -> Assignment:
    
    try:
        employee = db.scalar(
            select(Employee)
            .where(Employee.id == employee_id)
            .with_for_update()
        )

        if employee is None:
            raise NotFoundError("Employee", employee_id)

        shift = db.scalar(
            select(Shift)
            .where(Shift.id == shift_id)
            .with_for_update()
        )

        if shift is None:
            raise NotFoundError("Shift", shift_id)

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
        db.commit()

        return assignment

    except Exception as e:
        db.rollback()
        raise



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
            from app.models.enums import ValidationCode

            raise BusinessRuleError(
                ValidationCode.SHIFT_NOT_PENDING,
                "Only pending shifts can be modified.",
            )

        db.delete(assignment)
        db.commit()

    except Exception:
        db.rollback()
        raise