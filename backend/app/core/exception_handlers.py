from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.core.exceptions import (
    BusinessRuleError,
    NotFoundError,
)


async def business_rule_handler(
    _request: Request,
    exc: BusinessRuleError,
):
    return JSONResponse(
        status_code=409,
        content={
            "code": exc.code.value,
            "message": exc.message,
        },
    )


async def not_found_handler(
    _request: Request,
    exc: NotFoundError,
):
    return JSONResponse(
        status_code=404,
        content={
            "code": "NOT_FOUND",
            "message": exc.message,
        },
    )


def register_exception_handlers(app: FastAPI) -> None:

    app.add_exception_handler(
        BusinessRuleError,
        business_rule_handler,
    )

    app.add_exception_handler(
        NotFoundError,
        not_found_handler,
    )