from pydantic import BaseModel


class ErrorResponse(BaseModel):
    code: str
    message: str


class ValidationErrorDetail(BaseModel):
    location: list[str | int]
    message: str
    type: str


class RequestValidationErrorResponse(ErrorResponse):
    details: list[ValidationErrorDetail]