from datetime import date, datetime, timezone

import pytest

from ortools.sat.python import cp_model

from app.core.time_utils import get_week_bounds

from app.models.employee import Employee
from app.models.shift import Shift
from app.models.enums import CleaningSkill, ShiftStatus

from app.optimization.data_loader import OptimizationData
from app.optimization.candidate_generator import Candidate

from app.optimization.model_builder import (
    OptimizationModel,
    build_model,
)

from app.optimization.constraints import (
    add_hard_constraints,
)

from app.optimization.objectives import (
    build_assignment_objective,
    build_fully_filled_objective,
    build_workload_objectives,
    build_objectives,
)


@pytest.fixture
def data() -> OptimizationData:

    week_start = date(2026, 11, 30)
    start, end = get_week_bounds(week_start)

    employees = [
        Employee(
            id=employee_id,
            name=f"Employee {employee_id}",
            email=f"employee{employee_id}@example.com",
            is_active=True,
            skills=[CleaningSkill.BASIC.value],
            target_weekly_minutes=360,
            max_weekly_minutes=480,
        )
        for employee_id in (1, 2)
    ]

    shifts = [
        Shift(
            id=shift_id,
            customer_id=1,
            start_time=datetime(
                2026, 11, 30, start_hour,
                tzinfo=timezone.utc,
            ),
            end_time=datetime(
                2026, 11, 30, start_hour + 4,
                tzinfo=timezone.utc,
            ),
            required_employees=2,
            required_skill=CleaningSkill.BASIC,
            status=ShiftStatus.PENDING,
        )
        for shift_id, start_hour in [(1, 8), (2, 12)]
    ]

    return OptimizationData(
        week_start=week_start,
        start=start,
        end=end,
        employees=employees,
        shifts=shifts,
        optimizable_shifts=shifts.copy(),
        relevant_weeks=[week_start],
        assigned_employee_ids_by_shift={
            1: set(),
            2: set(),
        },
        employee_shifts={
            1: [],
            2: [],
        },
        employee_unavailabilities={
            1: [],
            2: [],
        },
        existing_weekly_minutes={
            (1, week_start): 0,
            (2, week_start): 0,
        },
    )

def solve_fixed_assignments(
    optimization_model: OptimizationModel,
    selected: set[tuple[int, int]],
) -> cp_model.CpSolver:

    for key, variable in (
        optimization_model.variables.items()
    ):
        optimization_model.model.add(
            variable == int(key in selected)
        )

    solver = cp_model.CpSolver()

    solver.parameters.max_time_in_seconds = 5.0

    status = solver.solve(
        optimization_model.model
    )

    assert status == cp_model.OPTIMAL

    return solver


def test_maximizes_assignments(data):

    data.shifts[0].required_employees = 1

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
    ])

    add_hard_constraints(model, data)

    objective = build_assignment_objective(model)

    model.model.maximize(objective)

    solver = cp_model.CpSolver()

    status = solver.solve(model.model)

    assert status == cp_model.OPTIMAL
    assert solver.value(objective) == 1


@pytest.mark.parametrize(
    "selected, expected",
    [
        (set(), 0),
        ({(1, 1)}, 0),
        ({(1, 1), (2, 1)}, 1),
    ],
)
def test_fully_filled_objective(
    data,
    selected,
    expected,
):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
    ])

    add_hard_constraints(model, data)

    objective = build_fully_filled_objective(
        model, data
    )

    solver = solve_fixed_assignments(
        model, selected
    )

    assert solver.value(objective) == expected


def test_insufficient_candidates(data):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_hard_constraints(model, data)

    objective = build_fully_filled_objective(
        model, data
    )

    assert objective == 0


def test_existing_assignment_counts_towards_fill(data):

    data.assigned_employee_ids_by_shift[1] = {2}

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_hard_constraints(model, data)

    objective = build_fully_filled_objective(
        model, data
    )

    solver = solve_fixed_assignments(
        model,
        {(1, 1)},
    )

    assert solver.value(objective) == 1


@pytest.mark.parametrize(
    "existing_minutes, expected_overtime, expected_deviation",
    [
        (0, 0, 120),
        (120, 0, 0),
        (240, 120, 120),
    ],
)
def test_workload_objectives(
    data,
    existing_minutes,
    expected_overtime,
    expected_deviation,
):

    data.existing_weekly_minutes[
        (1, data.week_start)
    ] = existing_minutes

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_hard_constraints(model, data)

    overtime, deviation = build_workload_objectives(
        model, data
    )

    solver = solve_fixed_assignments(
        model,
        {(1, 1)},
    )

    assert solver.value(overtime) == expected_overtime
    assert solver.value(deviation) == expected_deviation


def test_cross_week_workload_objectives(data):

    next_week = date(2026, 12, 7)

    shift = data.shifts[0]

    shift.start_time = datetime(
        2026, 12, 6, 20,
        tzinfo=timezone.utc,
    )

    shift.end_time = datetime(
        2026, 12, 7, 0,
        tzinfo=timezone.utc,
    )

    data.relevant_weeks = [
        data.week_start,
        next_week,
    ]

    data.existing_weekly_minutes.update({
        (1, data.week_start): 300,
        (1, next_week): 120,
        (2, next_week): 0,
    })

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_hard_constraints(model, data)

    overtime, deviation = build_workload_objectives(
        model, data
    )

    solver = solve_fixed_assignments(
        model,
        {(1, 1)},
    )

    assert solver.value(overtime) == 60
    assert solver.value(deviation) == 180


def test_existing_overload_remains_feasible(data):

    data.existing_weekly_minutes[
        (1, data.week_start)
    ] = 600

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_hard_constraints(model, data)

    overtime, deviation = build_workload_objectives(
        model, data
    )

    solver = solve_fixed_assignments(
        model,
        set(),
    )

    assert solver.value(overtime) == 240
    assert solver.value(deviation) == 240


def test_empty_objectives(data):

    model = build_model([])

    add_hard_constraints(model, data)

    objectives = build_objectives(model, data)

    assert objectives.total_assignments == 0
    assert objectives.fully_filled_shifts == 0
    assert objectives.total_target_overtime == 0
    assert objectives.total_workload_deviation == 0

    assert model.model.validate() == ""


def test_all_objectives_together(data):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
        Candidate(employee_id=1, shift_id=2),
    ])

    add_hard_constraints(model, data)

    objectives = build_objectives(model, data)

    solver = solve_fixed_assignments(
        model,
        {(1, 1), (2, 1), (1, 2)},
    )

    assert solver.value(
        objectives.total_assignments
    ) == 3

    assert solver.value(
        objectives.fully_filled_shifts
    ) == 1

    assert solver.value(
        objectives.total_target_overtime
    ) == 120

    assert solver.value(
        objectives.total_workload_deviation
    ) == 240