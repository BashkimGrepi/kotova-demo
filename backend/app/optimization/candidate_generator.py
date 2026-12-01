from dataclasses import dataclass

from app.optimization.data_loader import OptimizationData

from app.services.scheduling_rules import (
    ValidationIssue,
    validate_assignment,
)


@dataclass(frozen=True)
class Candidate:
    employee_id: int
    shift_id: int


@dataclass
class CandidateGenerationResult:
    candidates: list[Candidate]
    rejected_candidates: dict[
        tuple[int, int],
        list[ValidationIssue],
    ]

def generate_candidates(
        data: OptimizationData,
) -> CandidateGenerationResult:
    # generates eligible employee-shift pairs and rejection reason

    candidates: list[Candidate] = []

    rejected_candidates: dict[
        tuple[int, int],
        list[ValidationIssue],
    ] = {}

    for shift in data.optimizable_shifts:

        assigned_employee_ids = (
            data.assigned_employee_ids_by_shift[shift.id]
        )

        for employee in data.employees:

            issues = validate_assignment(
                employee=employee,
                shift=shift,
                assigned_employee_ids=assigned_employee_ids,
                employee_shifts=data.employee_shifts[employee.id],
                unavailabilities=data.employee_unavailabilities[
                    employee.id
                ],
            )

            if issues:
                rejected_candidates[
                    (employee.id, shift.id)
                ] = issues

                continue


            candidates.append(
                Candidate(
                    employee_id=employee.id,
                    shift_id=shift.id,
                )
            )

    return CandidateGenerationResult(
        candidates=candidates,
        rejected_candidates=rejected_candidates,
    )