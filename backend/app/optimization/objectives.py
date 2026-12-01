from collections import defaultdict
from dataclasses import dataclass

from ortools.sat.python import cp_model

from app.core.time_utils import get_week_bounds
from app.optimization.data_loader import OptimizationData
from app.optimization.model_builder import OptimizationModel

from app.services.workload_service import (
    calculate_shift_minutes,
)


@dataclass
class OptimizationObjectives:
    total_assignments: cp_model.LinearExpr | int
    fully_filled_shifts: cp_model.LinearExpr | int
    total_target_overtime: cp_model.LinearExpr | int
    total_workload_deviation: cp_model.LinearExpr | int



 # builds all lexicographic obtimizaiton objectives

def build_objectives(
        optimization_model: OptimizationModel,
        data: OptimizationData,
) -> OptimizationObjectives:


    total_assignments = build_assignment_objective(optimization_model)

    fully_filled_shifts = build_fully_filled_objective(
        optimization_model,
        data
    )
    overtime, deviation = build_workload_objectives(
        optimization_model,
        data
    )

    return OptimizationObjectives(
        total_assignments=total_assignments,
        fully_filled_shifts=fully_filled_shifts,
        total_target_overtime=overtime,
        total_workload_deviation=deviation
    )



def build_assignment_objective(
        optimization_model: OptimizationModel,
) -> cp_model.LinearExpr | int:
    # return the total number of new assignments

    return sum(
        optimization_model.variables.values()
    )


def build_fully_filled_objective(
        optimization_model: OptimizationModel,
        data: OptimizationData,
) -> cp_model.LinearExpr | int:
    # return the total number of fully filled shifts

    model = optimization_model.model

    variables_by_shift: dict[
        int, list[cp_model.IntVar]
    ] = defaultdict(list)

    for (_, shift_id), variable in (
        optimization_model.variables.items()
    ):
        variables_by_shift[shift_id].append(variable)

    fully_filled_variables: list[
        cp_model.IntVar
    ] = []

    for shift in data.optimizable_shifts:

        assigned_count = len(
            data.assigned_employee_ids_by_shift[shift.id]
        )

        remaining_slots = (
            shift.required_employees - assigned_count
        )

        variables = variables_by_shift[shift.id]

        if len(variables) < remaining_slots:
            continue

        filled = model.new_bool_var(
            f"fully_filled_{shift.id}"
        ) 

        assigned = sum(variables)

        model.add(
            assigned == remaining_slots
        ).only_enforce_if(filled)

        model.add(
            assigned <= remaining_slots - 1
        ).only_enforce_if(filled.Not())

        fully_filled_variables.append(filled) 


    return sum(
        fully_filled_variables
    )


def build_workload_objectives(
        optimization_model: OptimizationModel,
        data: OptimizationData,
) -> tuple[
    cp_model.LinearExpr | int,
    cp_model.LinearExpr | int,
]:
    # builds target overtime and workload deviation objectives

    model = optimization_model.model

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
        variables_by_employee[employee_id].append((shift_id, variable))


    overtime_variables: list[cp_model.IntVar] = []
    deviation_variables: list[cp_model.IntVar] = []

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

            terms = []

            for shift_id, variable in (
                variables_by_employee[employee.id]
            ):
                minutes = shift_minutes[shift_id]

                if minutes > 0:
                    terms.append(minutes * variable)

            if not terms:
                continue

            total_minutes = (
                existing_minutes + sum(terms)
            )

            target = employee.target_weekly_minutes

            upper_bound = max(
                existing_minutes,
                employee.max_weekly_minutes,
            )

            overtime = model.new_int_var(
                0,
                max(0, upper_bound - target),
                f"overtime_{employee.id}_{week_start}"
            )

            model.add_max_equality(
                overtime,
                [0, total_minutes - target]
            )

            deviation= model.new_int_var(
                0,
                max(
                    abs(existing_minutes - target),
                    abs(upper_bound - target)
                ),
                f"deviation_{employee.id}_{week_start}"
            )

            model.add_abs_equality(
                deviation,
                total_minutes - target
            )

            overtime_variables.append(overtime)
            deviation_variables.append(deviation)


    return (
        sum(overtime_variables),
        sum(deviation_variables)
    )


