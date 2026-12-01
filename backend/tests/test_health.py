import logging
from unittest.mock import Mock

import pytest

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.main import app
from app.db.session import get_db


@pytest.fixture
def db():
    return Mock(spec=Session)


@pytest.fixture
def client(db):

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as test_client:
            yield test_client

    finally:
        app.dependency_overrides.pop(
            get_db,
            None,
        )

def test_application_health(client, db):

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"

    db.execute.assert_not_called()


def test_database_health_success(client, db):

    response = client.get("/health/db")

    assert response.status_code == 200

    assert response.json() == {
        "status": "ok",
        "database": "connected",
    }

    db.execute.assert_called_once()

    statement = db.execute.call_args.args[0]

    assert str(statement) == "SELECT 1"


def test_database_health_failure(
    client,
    db,
    caplog,
):
    db.execute.side_effect = OperationalError(
        "SELECT 1",
        {},
        Exception("Database connection refused"),
    )

    with caplog.at_level(
        logging.ERROR,
        logger="app.main",
    ):
        response = client.get("/health/db")

    assert response.status_code == 503

    assert response.json() == {
        "code": "DATABASE_UNAVAILABLE",
        "message": "Database health check failed.",
    }

    assert (
        "Database connection refused"
        not in response.text
    )

    assert any(
        record.name == "app.main"
        and "Database health check failed"
        in record.getMessage()
        and record.exc_info is not None
        for record in caplog.records
    )