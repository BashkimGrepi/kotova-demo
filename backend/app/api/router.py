from fastapi import APIRouter

from app.api import (
    employees,
    customers,
    shifts,
    assignments,
    unavailabilities,
    planning,
    demo,
    optimization,
)


api_router = APIRouter(prefix="/api")

api_router.include_router(employees.router)
api_router.include_router(customers.router)
api_router.include_router(shifts.router)
api_router.include_router(assignments.router)
api_router.include_router(unavailabilities.router)
api_router.include_router(planning.router)
api_router.include_router(demo.router)
api_router.include_router(optimization.router)
    