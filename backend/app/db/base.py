from sqlalchemy.orm import DeclarativeBase


# base class for all db models to enherit from
# all models should inherit from this class to get the declarative base functionality

class Base(DeclarativeBase):
    pass

