from dataclasses import dataclass

from ortools.sat.python import cp_model

from app.optimization.candidate_generator import Candidate


@dataclass
class OptimizationModel:
    model: cp_model.CpModel
    variables: dict[tuple[int, int], cp_model.IntVar]


def build_model(
        candidates: list[Candidate]
) -> OptimizationModel:

    model = cp_model.CpModel()

    variables: dict[
        tuple[int, int],
        cp_model.IntVar
    ] = {}

    for candidate in candidates:
        key = (
            candidate.employee_id,
            candidate.shift_id,
        )

        if key in variables:
            raise ValueError(
                f"Duplicate candidate: {key}"
            )


        variables[key] = model.new_bool_var(
            f"x_{candidate.employee_id}_{candidate.shift_id}"
        )

    return OptimizationModel(
        model=model,
        variables=variables,
    )
