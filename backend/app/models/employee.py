from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Integer,
    String,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from typing import TYPE_CHECKING


# use type checking to avoid circular imports
if TYPE_CHECKING:
    from app.models.assignment import Assignment
    from app.models.customer import Customer
    from app.models.unavailability import Unavailability

class Employee(Base):
    __tablename__ = "employees"

    __table_args__ = (
        CheckConstraint(
            "target_weekly_minutes >= 0",
            name="ck_employee_target_minutes",
        ),
        CheckConstraint(
            "max_weekly_minutes > 0",
            name="ck_employee_max_minutes",
        ),
        CheckConstraint(
            "target_weekly_minutes <= max_weekly_minutes",
            name="ck_employee_weekly_minutes",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
    )

    target_weekly_minutes: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    max_weekly_minutes: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    skills: Mapped[list[str]] = mapped_column(
        JSONB,
        nullable=False,
        default=list,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        server_default=text("true"),
        nullable=False,
    )

    assignments: Mapped[list["Assignment"]] = relationship(
        back_populates="employee",
    )

    unavailabilities: Mapped[list["Unavailability"]] = relationship(
        back_populates="employee",
    )
