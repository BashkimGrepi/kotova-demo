from collections import defaultdict
from itertools import combinations

from ortools.sat.python import cp_model

from app.core.time_utils import (
    get_week_bounds,
    overlaps,
)

from app.optimization.data_loader import OptimizationData
from app.optimization.model_builder import OptimizationModel

from app.services.workload_service import (
    calculate_shift_minutes,
)


def add_hard_constraints(
        optimization_model: OptimizationModel,
        data: OptimizationData,
) -> None:
    # Apply all hard scheduling constraints

    add_shift_capacity_constraints(
        optimization_model=optimization_model,
        data=data,
    )

    add_shift_overlap_constraints(
        optimization_model=optimization_model,
        data=data,
    )
    add_weekly_workload_constraints(
        optimization_model=optimization_model,
        data=data,
    )



def add_shift_capacity_constraints(
        optimization_model: OptimizationModel,
        data: OptimizationData,
) -> None:

    # this prevents assignments from exceeding shift capacity

    variables_by_shift: dict[
        int, list[cp_model.IntVar]
    ] = defaultdict(list)

    for (_, shift_id), variable in (
        optimization_model.variables.items()
    ):
        variables_by_shift[shift_id].append(variable)


    for shift in data.optimizable_shifts:
        assigned_count = len(
            data.assigned_employee_ids_by_shift[shift.id]
        )

        remaining_slots = (
            shift.required_employees - assigned_count
        )

        variables = variables_by_shift[shift.id]

        if not variables:
            continue

        optimization_model.model.add(
            sum(variables) <= remaining_slots
        )



def add_shift_overlap_constraints(
        optimization_model: OptimizationModel,
        data: OptimizationData,
) -> None:
    # this prevents overlapping new shifts for each employee

    shifts_by_id = {
        shift.id: shift
        for shift in data.optimizable_shifts
    }

    variables_by_employee: dict[
        int, list[tuple[int, cp_model.IntVar]]
    ] = defaultdict(list)

    for (employee_id, shift_id), variable in (
        optimization_model.variables.items()
    ):
        variables_by_employee[employee_id].append(
            (shift_id, variable)
        )

    for employee_variables in (
        variables_by_employee.values()
    ):

        for first, second in combinations(
            employee_variables, 2
        ):

            first_shift_id, first_variable = first
            second_shift_id, second_variable = second

            first_shift = shifts_by_id[first_shift_id]
            second_shift = shifts_by_id[second_shift_id]

            if overlaps(
                first_shift.start_time, first_shift.end_time,
                second_shift.start_time, second_shift.end_time
            ):
                optimization_model.model.add(
                    first_variable + second_variable <= 1
                )



def add_weekly_workload_constraints(
        optimization_model: OptimizationModel,
        data: OptimizationData,
) -> None:

    # this prevents new assignments from exceeding weekly limits

    shifts_by_id = {
        shift.id: shift
        for shift in data.optimizable_shifts
    }

    variables_by_employee: dict[
        int, list[tuple[int, cp_model.IntVar]]
    ] = defaultdict(list)

    for (employee_id, shift_id), variable in (
        optimization_model.variables.items()
    ):

        variables_by_employee[employee_id].append(
            (shift_id, variable)
        )

    for week_start in data.relevant_weeks:
        start, end = get_week_bounds(week_start)

        shift_minutes = {
            shift_id: calculate_shift_minutes(
                shift, start, end
            ) 
            for shift_id, shift in shifts_by_id.items()
        }

        for employee in data.employees:

            existing_minutes = (
                data.existing_weekly_minutes[
                    (employee.id, week_start)
                ]
            )

            remaining_minutes = max(
                0,
                employee.max_weekly_minutes - existing_minutes
            )

            terms = []

            for shift_id, variable in (
                variables_by_employee[employee.id]
            ):

                minutes = shift_minutes[shift_id]

                if minutes > 0:
                    terms.append(minutes * variable)

            if terms:
                optimization_model.model.add(
                    sum(terms) <= remaining_minutes
                )



