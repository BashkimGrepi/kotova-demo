from datetime import datetime
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.employee import Employee
    from app.models.shift import Shift




class Assignment(Base):
    __tablename__ = "assignments"

    __table_args__ = (
    UniqueConstraint(
        "shift_id",
        "employee_id",
        name="uq_assignment_shift_employee",
    ),
)

    id: Mapped[int] = mapped_column(primary_key=True)

    shift_id: Mapped[int] = mapped_column(
        ForeignKey("shifts.id", ondelete="CASCADE"),
        nullable=False,
    )

    employee_id: Mapped[int] = mapped_column(
        ForeignKey("employees.id"),
        nullable=False,
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    shift: Mapped["Shift"] = relationship(
        back_populates="assignment",
    )

    employee: Mapped["Employee"] = relationship(
        back_populates="assignments",
    )