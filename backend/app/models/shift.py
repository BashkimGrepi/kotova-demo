from datetime import datetime
from typing import TYPE_CHECKING
from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import CleaningSkill, ShiftStatus
if TYPE_CHECKING:
    from app.models.customer import Customer
    from app.models.assignment import Assignment


class Shift(Base):
    __tablename__ = "shifts"

    __table_args__ = (
        CheckConstraint(
            "end_time > start_time",
            name="ck_shift_time_range",
        ),
        CheckConstraint(
            "required_employees >= 1",
            name="ck_shift_required_employees",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    customer_id: Mapped[int] = mapped_column(
        ForeignKey("customers.id"),
        nullable=False,
        index=True,
    )

    start_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )

    end_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    required_skill: Mapped[CleaningSkill] = mapped_column(
        SAEnum(CleaningSkill, name="cleaning_skill"),
        nullable=False,
    )

    required_employees: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=1,
        server_default=text("1"),
    )

    status: Mapped[ShiftStatus] = mapped_column(
        SAEnum(ShiftStatus, name="shift_status"),
        default=ShiftStatus.PENDING,
        server_default=ShiftStatus.PENDING.value,
        nullable=False,
    )

    customer: Mapped["Customer"] = relationship(
        back_populates="shifts",
    )

    assignment: Mapped[list["Assignment"]] = relationship(
        back_populates="shift",
        uselist=True,
    )