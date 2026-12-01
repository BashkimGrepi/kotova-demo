import logging

import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from sqlalchemy.exc import OperationalError

from app.core.exception_handlers import (
    register_exception_handlers,
)

from app.core.exceptions import (
    BusinessRuleError,
    NotFoundError,
    DataConsistencyError,
)

from app.models.enums import ValidationCode
from app.schemas.assignment import AssignmentCreate


@pytest.fixture
def client():

    app = FastAPI()

    register_exception_handlers(app)

    @app.get("/business-error")
    def business_error():
        raise BusinessRuleError(
            ValidationCode.EMPLOYEE_INACTIVE,
            "Employee is not active.",
        )

    @app.get("/not-found")
    def not_found():
        raise NotFoundError("Employee", 999)

    @app.get("/consistency-error")
    def consistency_error():
        raise DataConsistencyError(
            "Internal employee reference 999."
        )

    @app.get("/database-error")
    def database_error():
        raise OperationalError(
            "SELECT employees",
            {},
            Exception("Connection lost"),
            connection_invalidated=True,
        )

    @app.get("/unexpected-error")
    def unexpected_error():
        raise RuntimeError(
            "Internal implementation details."
        )

    @app.post("/validate")
    def validate(payload: AssignmentCreate):
        return payload

    @app.get("/database-operation-error")
    def database_operation_error():
        raise OperationalError(
            "SELECT employees",
            {},
            Exception("Database operation failed"),
            connection_invalidated=False,
        )

    with TestClient(
        app,
        raise_server_exceptions=False,
    ) as test_client:
        yield test_client



def test_business_rule_error(client):

    response = client.get("/business-error")

    assert response.status_code == 409

    assert response.json() == {
        "code": "EMPLOYEE_INACTIVE",
        "message": "Employee is not active.",
    }

def test_not_found_error(client):

    response = client.get("/not-found")

    assert response.status_code == 404

    assert response.json() == {
        "code": "NOT_FOUND",
        "message": "Employee with id 999 not found.",
    }


def test_request_validation_error(client):

    response = client.post(
        "/validate",
        json={
            "employee_id": 0,
            "shift_id": 1,
        },
    )

    assert response.status_code == 422

    body = response.json()

    assert body["code"] == "VALIDATION_ERROR"
    assert len(body["details"]) == 1

    detail = body["details"][0]

    assert detail["location"] == [
        "body",
        "employee_id",
    ]

    assert detail["type"] == "greater_than"
    assert "input" not in detail


def test_data_consistency_error(client):

    response = client.get("/consistency-error")

    assert response.status_code == 500

    assert response.json() == {
        "code": "DATA_CONSISTENCY_ERROR",
        "message": (
            "An internal data consistency error occurred."
        ),
    }

    assert "999" not in response.text



def test_database_error(client):

    response = client.get("/database-error")

    assert response.status_code == 503

    assert response.json() == {
        "code": "DATABASE_UNAVAILABLE",
        "message": "Database is temporarily unavailable.",
    }

    assert "SELECT employees" not in response.text
    assert "Connection lost" not in response.text


def test_unexpected_error(client):

    response = client.get("/unexpected-error")

    assert response.status_code == 500

    assert response.json() == {
        "code": "INTERNAL_SERVER_ERROR",
        "message": (
            "An unexpected server error occurred."
        ),
    }

    assert (
        "Internal implementation details"
        not in response.text
    )


def test_unexpected_error_is_logged(
    client,
    caplog,
):

    with caplog.at_level(
        logging.ERROR,
        logger="app.core.exception_handlers",
    ):
        response = client.get("/unexpected-error")

    assert response.status_code == 500

    records = [
        record
        for record in caplog.records
        if record.name == "app.core.exception_handlers"
    ]

    assert any(
        "Unexpected error" in record.getMessage()
        and record.exc_info is not None
        for record in records
    )


def test_database_operation_error(client):

    response = client.get(
        "/database-operation-error"
    )

    assert response.status_code == 500

    assert response.json() == {
        "code": "INTERNAL_SERVER_ERROR",
        "message": "An internal server error occurred.",
    }

    assert "SELECT employees" not in response.text

    assert (
        "Database operation failed"
        not in response.text
    )