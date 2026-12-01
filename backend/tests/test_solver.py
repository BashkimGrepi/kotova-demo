from unittest.mock import Mock

import pytest

from ortools.sat.python import cp_model

from app.optimization.candidate_generator import Candidate
from app.optimization.model_builder import build_model
from app.optimization.objectives import OptimizationObjectives

from app.optimization.solver import (
    solve_optimization,
    map_solver_status,
)

from app.schemas.optimization import SolverStatus


@pytest.fixture
def problem():

    optimization_model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
    ])

    model = optimization_model.model

    x1 = optimization_model.variables[(1, 1)]
    x2 = optimization_model.variables[(2, 1)]

    model.add(x1 + x2 <= 1)

    objectives = OptimizationObjectives(
        total_assignments=x1 + x2,
        fully_filled_shifts=x1 + x2,
        total_target_overtime=120 * x1,
        total_workload_deviation=60 * x2,
    )

    return optimization_model, objectives


def test_solves_all_objectives(problem):

    model, objectives = problem

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.OPTIMAL
    assert result.completed_objectives == 4
    assert len(result.selected_candidates) == 1
    assert result.execution_time_seconds >= 0


def test_assignment_count_has_highest_priority():

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    x = model.variables[(1, 1)]

    objectives = OptimizationObjectives(
        total_assignments=x,
        fully_filled_shifts=x,
        total_target_overtime=120 * x,
        total_workload_deviation=120 * x,
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.OPTIMAL

    assert result.selected_candidates == [
        Candidate(employee_id=1, shift_id=1),
    ]



def test_fully_filled_shifts_have_priority(problem):

    model, objectives = problem

    x1 = model.variables[(1, 1)]
    x2 = model.variables[(2, 1)]

    objectives.fully_filled_shifts = x1
    objectives.total_target_overtime = 120 * x1
    objectives.total_workload_deviation = 60 * x2

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.OPTIMAL

    assert result.selected_candidates == [
        Candidate(employee_id=1, shift_id=1),
    ]


def test_minimizes_target_overtime(problem):

    model, objectives = problem

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.OPTIMAL

    assert result.selected_candidates == [
        Candidate(employee_id=2, shift_id=1),
    ]


def test_minimizes_workload_deviation(problem):

    model, objectives = problem

    x1 = model.variables[(1, 1)]
    x2 = model.variables[(2, 1)]

    objectives.total_target_overtime = 0

    objectives.total_workload_deviation = (
        120 * x1 + 60 * x2
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.OPTIMAL

    assert result.selected_candidates == [
        Candidate(employee_id=2, shift_id=1),
    ]


@pytest.mark.parametrize(
    "status, expected",
    [
        (cp_model.OPTIMAL, SolverStatus.OPTIMAL),
        (cp_model.FEASIBLE, SolverStatus.FEASIBLE),
        (cp_model.UNKNOWN, SolverStatus.UNKNOWN),
        (cp_model.INFEASIBLE, SolverStatus.INFEASIBLE),
        (cp_model.MODEL_INVALID, SolverStatus.MODEL_INVALID),
    ],
)
def test_maps_solver_status(status, expected):

    assert map_solver_status(status) == expected


@pytest.mark.parametrize(
    "time_limit",
    [
        0,
        -1,
        float("inf"),
        float("-inf"),
        float("nan"),
    ],
)
def test_rejects_invalid_time_limit(
    problem,
    time_limit,
):

    model, objectives = problem

    with pytest.raises(
        ValueError,
        match="Time limit must be finite and positive",
    ):
        solve_optimization(
            model,
            objectives,
            time_limit_seconds=time_limit,
        )


def test_no_candidates():

    model = build_model([])

    objectives = OptimizationObjectives(
        total_assignments=0,
        fully_filled_shifts=0,
        total_target_overtime=0,
        total_workload_deviation=0,
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.NO_CANDIDATES
    assert result.selected_candidates == []
    assert result.completed_objectives == 0


def test_infeasible_model(problem):

    model, objectives = problem

    x1 = model.variables[(1, 1)]

    model.model.add(x1 == 0)
    model.model.add(x1 == 1)

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.INFEASIBLE
    assert result.selected_candidates == []
    assert result.completed_objectives == 0


def test_invalid_model(problem):

    model, objectives = problem

    model.model.new_int_var(
        10,
        0,
        "invalid_domain",
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.MODEL_INVALID
    assert result.selected_candidates == []
    assert result.completed_objectives == 0


def test_stops_on_feasible_status(
    problem,
    monkeypatch,
):

    model, objectives = problem

    mock_solver = Mock()

    mock_solver.solve.return_value = cp_model.FEASIBLE
    mock_solver.value.side_effect = [1, 0, 1]

    monkeypatch.setattr(
        "app.optimization.solver.cp_model.CpSolver",
        lambda: mock_solver,
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.FEASIBLE
    assert result.completed_objectives == 0

    assert result.selected_candidates == [
        Candidate(employee_id=1, shift_id=1),
    ]

    assert mock_solver.solve.call_count == 1


def test_unknown_without_previous_solution(
    problem,
    monkeypatch,
):

    model, objectives = problem

    mock_solver = Mock()

    mock_solver.solve.return_value = cp_model.UNKNOWN

    monkeypatch.setattr(
        "app.optimization.solver.cp_model.CpSolver",
        lambda: mock_solver,
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.UNKNOWN
    assert result.selected_candidates == []
    assert result.completed_objectives == 0

    mock_solver.value.assert_not_called()


def test_preserves_previous_solution_on_unknown(
    problem,
    monkeypatch,
):

    model, objectives = problem

    mock_solver = Mock()

    mock_solver.solve.side_effect = [
        cp_model.OPTIMAL,
        cp_model.UNKNOWN,
    ]

    mock_solver.value.side_effect = [1, 0, 1]

    monkeypatch.setattr(
        "app.optimization.solver.cp_model.CpSolver",
        lambda: mock_solver,
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.FEASIBLE
    assert result.completed_objectives == 1

    assert result.selected_candidates == [
        Candidate(employee_id=1, shift_id=1),
    ]

    assert mock_solver.solve.call_count == 2
    assert mock_solver.value.call_count == 3


def test_preserves_empty_feasible_solution(
    problem,
    monkeypatch,
):

    model, objectives = problem

    mock_solver = Mock()

    mock_solver.solve.side_effect = [
        cp_model.OPTIMAL,
        cp_model.UNKNOWN,
    ]

    mock_solver.value.side_effect = [0, 0, 0]

    monkeypatch.setattr(
        "app.optimization.solver.cp_model.CpSolver",
        lambda: mock_solver,
    )

    result = solve_optimization(model, objectives)

    assert result.status == SolverStatus.FEASIBLE
    assert result.selected_candidates == []
    assert result.completed_objectives == 1


@pytest.mark.parametrize(
    "failure_status, expected",
    [
        (
            cp_model.INFEASIBLE,
            SolverStatus.INFEASIBLE,
        ),
        (
            cp_model.MODEL_INVALID,
            SolverStatus.MODEL_INVALID,
        ),
    ],
)
def test_discards_solution_on_later_failure(
    problem,
    monkeypatch,
    failure_status,
    expected,
):

    model, objectives = problem

    mock_solver = Mock()

    mock_solver.solve.side_effect = [
        cp_model.OPTIMAL,
        failure_status,
    ]

    mock_solver.value.side_effect = [1, 0, 1]

    monkeypatch.setattr(
        "app.optimization.solver.cp_model.CpSolver",
        lambda: mock_solver,
    )

    result = solve_optimization(model, objectives)

    assert result.status == expected
    assert result.selected_candidates == []
    assert result.completed_objectives == 1

    assert mock_solver.solve.call_count == 2


def test_stops_when_time_budget_is_exhausted(
    problem,
    monkeypatch,
):

    model, objectives = problem

    mock_solver = Mock()

    mock_solver.solve.return_value = cp_model.OPTIMAL
    mock_solver.value.side_effect = [1, 0, 1]

    mock_clock = Mock(
        side_effect=[
            0.0,
            1.0,
            31.0,
            31.0,
        ]
    )

    monkeypatch.setattr(
        "app.optimization.solver.monotonic",
        mock_clock,
    )

    monkeypatch.setattr(
        "app.optimization.solver.cp_model.CpSolver",
        lambda: mock_solver,
    )

    result = solve_optimization(
        model,
        objectives,
        time_limit_seconds=30.0,
    )

    assert result.status == SolverStatus.FEASIBLE
    assert result.completed_objectives == 1

    assert mock_solver.solve.call_count == 1

    assert (
        mock_solver.parameters.max_time_in_seconds
        == 29.0
    )

    assert result.execution_time_seconds == 31.0



def test_uses_remaining_time_budget(
    problem,
    monkeypatch,
):

    model, objectives = problem

    mock_solver = Mock()

    mock_solver.value.side_effect = [
        1, 0, 1,
        1, 0, 1,
        1, 0, 120,
        1, 0, 0,
    ]

    used_time_limits = []

    def solve_side_effect(_model):

        used_time_limits.append(
            mock_solver.parameters.max_time_in_seconds
        )

        return cp_model.OPTIMAL

    mock_solver.solve.side_effect = solve_side_effect

    monkeypatch.setattr(
        "app.optimization.solver.cp_model.CpSolver",
        lambda: mock_solver,
    )

    monkeypatch.setattr(
        "app.optimization.solver.monotonic",
        Mock(
            side_effect=[
                0.0,
                1.0,
                5.0,
                10.0,
                20.0,
                25.0,
            ]
        ),
    )

    result = solve_optimization(
        model,
        objectives,
        time_limit_seconds=30.0,
    )

    print(mock_solver.value.call_args_list)
    print(result)

    assert result.status == SolverStatus.OPTIMAL
    assert result.completed_objectives == 4

    assert used_time_limits == [
        29.0,
        25.0,
        20.0,
        10.0,
    ]

    assert result.execution_time_seconds == 25.0