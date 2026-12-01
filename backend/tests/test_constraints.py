from datetime import date, datetime, timezone

import pytest

from ortools.sat.python import cp_model

from app.core.time_utils import get_week_bounds

from app.models.employee import Employee
from app.models.shift import Shift
from app.models.enums import CleaningSkill, ShiftStatus

from app.optimization.data_loader import OptimizationData
from app.optimization.candidate_generator import Candidate
from app.optimization.model_builder import build_model

from app.optimization.constraints import (
    add_shift_capacity_constraints,
    add_shift_overlap_constraints,
    add_weekly_workload_constraints,
    add_hard_constraints,
)
from app.optimization.model_builder import OptimizationModel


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
            id=1,
            customer_id=1,
            start_time=datetime(
                2026, 11, 30, 8,
                tzinfo=timezone.utc,
            ),
            end_time=datetime(
                2026, 11, 30, 12,
                tzinfo=timezone.utc,
            ),
            required_employees=1,
            required_skill=CleaningSkill.BASIC,
            status=ShiftStatus.PENDING,
        ),
        Shift(
            id=2,
            customer_id=1,
            start_time=datetime(
                2026, 11, 30, 12,
                tzinfo=timezone.utc,
            ),
            end_time=datetime(
                2026, 11, 30, 16,
                tzinfo=timezone.utc,
            ),
            required_employees=1,
            required_skill=CleaningSkill.BASIC,
            status=ShiftStatus.PENDING,
        ),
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


def solve_with_all_selected(
    optimization_model: OptimizationModel,
) -> cp_model.CpSolverStatus:
    """Solve the model with every candidate selected."""

    for variable in optimization_model.variables.values():
        optimization_model.model.add(variable == 1)

    solver = cp_model.CpSolver()

    solver.parameters.max_time_in_seconds = 5.0

    return solver.solve(optimization_model.model)

def test_shift_capacity_cannot_be_exceeded(data):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
    ])

    add_shift_capacity_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.INFEASIBLE


def test_existing_assignments_reduce_capacity(data):

    data.shifts[0].required_employees = 2

    data.assigned_employee_ids_by_shift[1] = {3}

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
    ])

    add_shift_capacity_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.INFEASIBLE


def test_assignment_within_capacity_is_allowed(data):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_shift_capacity_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.OPTIMAL


def test_overlapping_shifts_are_rejected(data):

    data.shifts[1].start_time = datetime(
        2026, 11, 30, 10,
        tzinfo=timezone.utc,
    )

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=1, shift_id=2),
    ])

    add_shift_overlap_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.INFEASIBLE


def test_adjacent_shifts_are_allowed(data):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=1, shift_id=2),
    ])

    add_shift_overlap_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.OPTIMAL



def test_overlapping_shifts_for_different_employees(data):

    data.shifts[1].start_time = datetime(
        2026, 11, 30, 10,
        tzinfo=timezone.utc,
    )

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=2),
    ])

    add_shift_overlap_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.OPTIMAL



def test_weekly_workload_cannot_be_exceeded(data):

    data.existing_weekly_minutes[
        (1, data.week_start)
    ] = 60

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=1, shift_id=2),
    ])

    add_weekly_workload_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.INFEASIBLE


def test_exact_weekly_limit_is_allowed(data):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=1, shift_id=2),
    ])

    add_weekly_workload_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.OPTIMAL


@pytest.mark.parametrize(
    "first_week_minutes, second_week_minutes, expected_status",
    [
        (360, 360, cp_model.OPTIMAL),
        (361, 360, cp_model.INFEASIBLE),
        (360, 361, cp_model.INFEASIBLE),
    ],
)
def test_cross_week_workload(
    data,
    first_week_minutes,
    second_week_minutes,
    expected_status,
):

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
        (1, data.week_start): first_week_minutes,
        (1, next_week): second_week_minutes,
        (2, next_week): 0,
    })

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_weekly_workload_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == expected_status


def test_existing_overload_prevents_new_work(data):

    data.existing_weekly_minutes[
        (1, data.week_start)
    ] = 600

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_weekly_workload_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.INFEASIBLE

    # Without forcing the new assignment,
    # the model must still be solvable.

    clean_model = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    add_weekly_workload_constraints(clean_model, data)

    solver = cp_model.CpSolver()

    status = solver.solve(clean_model.model)

    assert status == cp_model.OPTIMAL

    assert solver.value(
        clean_model.variables[(1, 1)]
    ) == 0


def test_empty_model_with_constraints(data):

    model = build_model([])

    add_hard_constraints(model, data)

    assert model.model.validate() == ""

    solver = cp_model.CpSolver()

    status = solver.solve(model.model)

    assert status == cp_model.OPTIMAL


def test_all_constraints_allow_valid_solution(data):

    model = build_model([
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=1, shift_id=2),
    ])

    add_hard_constraints(model, data)

    status = solve_with_all_selected(model)

    assert status == cp_model.OPTIMAL