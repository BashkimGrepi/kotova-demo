from app.models.enums import ValidationCode

class BusinessRuleError(Exception):
    def __init__(
            self,
            code: ValidationCode,
            message: str,
    ):
        self.code = code
        self.message = message
        super().__init__(message)



class NotFoundError(Exception):

    def __init__(
            self,
            resource: str,
            resource_id: int,
    ):
        self.message = (
            f"{resource} with id {resource_id} not found."
        )
        super().__init__(self.message)



class DataConsistencyError(RuntimeError):
    """Raised when loaded data contains inconsistent references."""
