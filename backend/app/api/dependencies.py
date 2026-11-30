from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.db.session import get_db


# Dependency for getting a database session
DbSession = Annotated[Session, Depends(get_db)]