from fastapi import APIRouter
from sqlalchemy import select

from app.api.dependencies import DbSession
from app.models.customer import Customer
from app.schemas.customer import CustomerResponse


router = APIRouter(
    prefix="/customers",
    tags=["Customers"],
)

# get /api/customers
@router.get("", response_model=list[CustomerResponse])
def get_customers(
    db: DbSession
):
    statement = select(Customer).order_by(Customer.name)
    return db.scalars(statement).all()