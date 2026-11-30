from enum import Enum


class ShiftStatus(str, Enum):
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class CleaningSkill(str, Enum):
    BASIC = "BASIC"
    DEEP_CLEANING = "DEEP_CLEANING"
    SPECIALIZED = "SPECIALIZED"