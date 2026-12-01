import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from sqlalchemy.exc import OperationalError

from app.core.exceptions import (
    BusinessRuleError,
    NotFoundError,
    DataConsistencyError,
)

from app.schemas.error import (
    ErrorResponse,
    ValidationErrorDetail,
    RequestValidationErrorResponse,
)
from http import HTTPStatus
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger(__name__)




def error_response(
    status_code: int,
    code: str,
    message: str,
) -> JSONResponse:
    # Build a consistent API error response.

    body = ErrorResponse(
        code=code,
        message=message,
    )

    return JSONResponse(
        status_code=status_code,
        content=body.model_dump(mode="json"),
    )



async def http_exception_handler(
    _request: Request,
    exc: StarletteHTTPException,
) -> JSONResponse:

    try:
        http_status = HTTPStatus(exc.status_code)
        code = http_status.name
        default_message = http_status.phrase
    except ValueError:
        code = "HTTP_ERROR"
        default_message = "An HTTP error occurred."

    message = (
        exc.detail
        if isinstance(exc.detail, str)
        else default_message
    )

    body = ErrorResponse(
        code=code,
        message=message,
    )

    return JSONResponse(
        status_code=exc.status_code,
        content=body.model_dump(mode="json"),
        headers=exc.headers,
    )

async def business_rule_handler(
    _request: Request,
    exc: BusinessRuleError,
) -> JSONResponse:

    return error_response(
        status_code=status.HTTP_409_CONFLICT,
        code=exc.code.value,
        message=exc.message,
    )


async def not_found_handler(
    _request: Request,
    exc: NotFoundError,
) -> JSONResponse:

    return error_response(
        status_code=status.HTTP_404_NOT_FOUND,
        code="NOT_FOUND",
        message=exc.message,
    )


async def request_validation_handler(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:

    details = [
        ValidationErrorDetail(
            location=list(error["loc"]),
            message=error["msg"],
            type=error["type"],
        )
        for error in exc.errors()
    ]

    body = RequestValidationErrorResponse(
        code="VALIDATION_ERROR",
        message="Request validation failed.",
        details=details,
    )

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content=body.model_dump(mode="json"),
    )


async def data_consistency_handler(
    request: Request,
    exc: DataConsistencyError,
) -> JSONResponse:

    logger.error(
        "Data consistency error: %s %s",
        request.method,
        request.url.path,
        exc_info=exc,
    )

    return error_response(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        code="DATA_CONSISTENCY_ERROR",
        message="An internal data consistency error occurred.",
    )


async def database_error_handler(
    request: Request,
    exc: OperationalError,
) -> JSONResponse:

    logger.error(
        "Database operational error: %s %s",
        request.method,
        request.url.path,
        exc_info=exc,
    )

    if exc.connection_invalidated:
        return error_response(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="DATABASE_UNAVAILABLE",
            message="Database is temporarily unavailable.",
        )

    return error_response(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        code="INTERNAL_SERVER_ERROR",
        message="An internal server error occurred.",
    )


async def unexpected_error_handler(
    request: Request,
    exc: Exception,
) -> JSONResponse:

    logger.error(
        "Unexpected error: %s %s",
        request.method,
        request.url.path,
        exc_info=exc,
    )

    return error_response(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        code="INTERNAL_SERVER_ERROR",
        message="An unexpected server error occurred.",
    )


def register_exception_handlers(
    app: FastAPI,
) -> None:

    app.add_exception_handler(
        BusinessRuleError,
        business_rule_handler,
    )

    app.add_exception_handler(
        NotFoundError,
        not_found_handler,
    )

    app.add_exception_handler(
        RequestValidationError,
        request_validation_handler,
    )

    app.add_exception_handler(
        DataConsistencyError,
        data_consistency_handler,
    )

    app.add_exception_handler(
        OperationalError,
        database_error_handler,
    )

    app.add_exception_handler(
        Exception,
        unexpected_error_handler,
    )

    app.add_exception_handler(
        StarletteHTTPException,
        http_exception_handler,
    )