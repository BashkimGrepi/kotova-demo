from datetime import date
from types import SimpleNamespace
from unittest.mock import MagicMock, Mock

import pytest

from app.core.exceptions import DataConsistencyError

from app.schemas.optimization import SolverStatus

from app.services import optimization_service as service


@pytest.fixture
def week_start():
    return date(2026, 11, 30)


@pytest.fixture
def db():

    session = MagicMock()

    session.in_transaction.return_value = False

    session.new = set()
    session.dirty = set()
    session.deleted = set()

    return session


def test_load_optimization_snapshot(
    db,
    week_start,
    monkeypatch,
):

    expected_data = Mock()

    loader = Mock(return_value=expected_data)

    monkeypatch.setattr(
        service,
        "load_optimization_data",
        loader,
    )

    result = service.load_optimization_snapshot(
        db,
        week_start,
    )

    assert result is expected_data

    db.begin.assert_called_once_with()

    db.execute.assert_called_once()

    statement = db.execute.call_args.args[0]

    assert str(statement) == (
        "SET TRANSACTION "
        "ISOLATION LEVEL REPEATABLE READ, "
        "READ ONLY"
    )

    loader.assert_called_once_with(
        db=db,
        week_start=week_start,
    )

    db.begin.return_value.__exit__.assert_called_once_with(
        None,
        None,
        None,
    )


def test_snapshot_rejects_active_transaction(
    db,
    week_start,
):

    db.in_transaction.return_value = True

    with pytest.raises(
        RuntimeError,
        match="active transaction",
    ):

        service.load_optimization_snapshot(
            db,
            week_start,
        )

    db.begin.assert_not_called()
    db.execute.assert_not_called()

@pytest.mark.parametrize(
    "attribute",
    [
        "new",
        "dirty",
        "deleted",
    ],
)
def test_snapshot_rejects_unclean_session(
    db,
    week_start,
    attribute,
):

    setattr(
        db,
        attribute,
        {object()},
    )

    with pytest.raises(
        RuntimeError,
        match="clean database session",
    ):

        service.load_optimization_snapshot(
            db,
            week_start,
        )

    db.begin.assert_not_called()
    db.execute.assert_not_called()

def test_snapshot_exits_transaction_on_error(
    db,
    week_start,
    monkeypatch,
):

    error = DataConsistencyError(
        "Invalid optimization data."
    )

    loader = Mock(side_effect=error)

    monkeypatch.setattr(
        service,
        "load_optimization_data",
        loader,
    )

    with pytest.raises(DataConsistencyError):

        service.load_optimization_snapshot(
            db,
            week_start,
        )

    transaction = db.begin.return_value

    transaction.__exit__.assert_called_once()

    exception_type, exception, traceback = (
        transaction.__exit__.call_args.args
    )

    assert exception_type is DataConsistencyError
    assert exception is error
    assert traceback is not None

@pytest.fixture
def pipeline(monkeypatch):

    data = SimpleNamespace(
        employees=[object()],
        shifts=[object()],
        optimizable_shifts=[object()],
    )

    candidate_result = SimpleNamespace(
        candidates=[object()],
        rejected_candidates={},
    )

    model = Mock()

    objectives = Mock()

    solver_result = SimpleNamespace(
        status=SolverStatus.OPTIMAL,
        selected_candidates=[object()],
        completed_objectives=4,
        execution_time_seconds=0.1,
    )

    response = SimpleNamespace(
        solver_status=SolverStatus.OPTIMAL,
        proposed_assignments=[object()],
        unfilled_shifts=[],
        execution_time_seconds=0.1,
    )

    mocks = {
        "load_optimization_snapshot": Mock(
            return_value=data
        ),
        "generate_candidates": Mock(
            return_value=candidate_result
        ),
        "build_model": Mock(
            return_value=model
        ),
        "add_hard_constraints": Mock(),
        "build_objectives": Mock(
            return_value=objectives
        ),
        "solve_optimization": Mock(
            return_value=solver_result
        ),
        "build_optimization_result": Mock(
            return_value=response
        ),
    }

    calls = Mock()

    for name, mock in mocks.items():

        monkeypatch.setattr(
            service,
            name,
            mock,
        )

        calls.attach_mock(mock, name)

    return SimpleNamespace(
        data=data,
        candidate_result=candidate_result,
        model=model,
        objectives=objectives,
        solver_result=solver_result,
        response=response,
        mocks=mocks,
        calls=calls,
    )


def test_run_optimization_pipeline(
    db,
    week_start,
    pipeline,
):

    result = service.run_optimization(
        db,
        week_start,
    )

    assert result is pipeline.response

    expected_order = [
        "load_optimization_snapshot",
        "generate_candidates",
        "build_model",
        "add_hard_constraints",
        "build_objectives",
        "solve_optimization",
        "build_optimization_result",
    ]

    actual_order = [
        item[0]
        for item in pipeline.calls.mock_calls
    ]

    assert actual_order == expected_order

    mocks = pipeline.mocks

    mocks[
        "load_optimization_snapshot"
    ].assert_called_once_with(
        db=db,
        week_start=week_start,
    )

    mocks[
        "generate_candidates"
    ].assert_called_once_with(
        pipeline.data
    )

    mocks[
        "build_model"
    ].assert_called_once_with(
        pipeline.candidate_result.candidates
    )

    mocks[
        "add_hard_constraints"
    ].assert_called_once_with(
        pipeline.model,
        pipeline.data,
    )

    mocks[
        "build_objectives"
    ].assert_called_once_with(
        pipeline.model,
        pipeline.data,
    )

    mocks[
        "solve_optimization"
    ].assert_called_once_with(
        pipeline.model,
        pipeline.objectives,
        time_limit_seconds=(
            service.settings.optimization_time_limit_seconds
        ),
    )

    mocks[
        "build_optimization_result"
    ].assert_called_once_with(
        pipeline.data,
        pipeline.candidate_result,
        pipeline.solver_result,
    )

def test_run_optimization_rejects_invalid_week(
    db,
    pipeline,
):

    tuesday = date(2026, 12, 1)

    with pytest.raises(ValueError):

        service.run_optimization(
            db,
            tuesday,
        )

    assert pipeline.calls.mock_calls == []

def test_run_optimization_measures_total_time(
    db,
    week_start,
    pipeline,
    monkeypatch,
):

    clock = Mock(
        side_effect=[
            100.0,
            100.5,
        ]
    )

    monkeypatch.setattr(
        service,
        "monotonic",
        clock,
    )

    result = service.run_optimization(
        db,
        week_start,
    )

    assert result.execution_time_seconds == (
        pytest.approx(0.5)
    )

    assert (
        pipeline.solver_result.execution_time_seconds
        == 0.1
    )


@pytest.mark.parametrize(
    "status",
    list(SolverStatus),
)
def test_run_optimization_preserves_solver_status(
    db,
    week_start,
    pipeline,
    status,
):

    pipeline.solver_result.status = status
    pipeline.response.solver_status = status

    if status not in (
        SolverStatus.OPTIMAL,
        SolverStatus.FEASIBLE,
    ):

        pipeline.solver_result.selected_candidates = []
        pipeline.solver_result.completed_objectives = 0

        pipeline.response.proposed_assignments = []

    if status == SolverStatus.NO_CANDIDATES:

        pipeline.candidate_result.candidates = []

    result = service.run_optimization(
        db,
        week_start,
    )

    assert result.solver_status == status

    pipeline.mocks[
        "build_optimization_result"
    ].assert_called_once_with(
        pipeline.data,
        pipeline.candidate_result,
        pipeline.solver_result,
    )

@pytest.mark.parametrize(
    "failing_component",
    [
        "load_optimization_snapshot",
        "generate_candidates",
        "solve_optimization",
    ],
)
def test_run_optimization_propagates_errors(
    db,
    week_start,
    pipeline,
    failing_component,
):

    error = RuntimeError(
        "Unexpected optimization error."
    )

    pipeline.mocks[
        failing_component
    ].side_effect = error

    with pytest.raises(
        RuntimeError,
        match="Unexpected optimization error",
    ) as exc_info:

        service.run_optimization(
            db,
            week_start,
        )

    assert exc_info.value is error

    pipeline.mocks[
        "build_optimization_result"
    ].assert_not_called()

    actual_calls = [
        item[0]
        for item in pipeline.calls.mock_calls
    ]

    assert actual_calls[-1] == failing_component