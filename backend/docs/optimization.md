# Optimization Engine

## Overview

Smart Planner uses Google OR-Tools CP-SAT to solve employee assignment problems through constraint-based optimization.

The objective is to maximize staffing coverage and balance employee workloads while respecting mandatory scheduling constraints.

## Why CP-SAT?

Shift planning is a combinatorial optimization problem involving multiple employees, shifts, and scheduling restrictions.

CP-SAT provides:

- Constraint-based decision-making.
- Binary and integer decision variables.
- Support for multiple optimization objectives.
- Feasible solutions under execution time limits.

Unlike a greedy assignment algorithm, CP-SAT can evaluate combinations of assignments across the planning period.

## Optimization Pipeline

```mermaid
flowchart TD
    A[Load Scheduling Data] --> B[Generate Candidates]
    B --> C[Build CP-SAT Model]
    C --> D[Add Constraints]
    D --> E[Define Objectives]
    E --> F[Execute Solver]
    F --> G[Build Optimization Result]
```

## Decision Variables

Each eligible employee-shift combination is represented by a binary decision variable:

```text
x[employee, shift] = 1  → Employee is assigned
x[employee, shift] = 0  → Employee is not assigned
```

Candidate generation reduces the search space by excluding unsuitable employee-shift combinations.

## Hard Constraints

Hard constraints define conditions that a valid solution must satisfy.

The optimization model respects employee eligibility, required skills, shift capacity, overlapping assignments, unavailability, and maximum weekly working time.

Existing assignments are preserved.

See [Business Rules](business-rules.md) for individual scheduling rules.

## Optimization Objectives

The optimization engine aims to:

1. Maximize the number of filled employee positions.
2. Balance employee workloads relative to their weekly targets.

Weekly workload targets are optimization preferences, while maximum weekly working time is a mandatory constraint.

## Solver Statuses

| Status | Meaning |
|---|---|
| `OPTIMAL` | An optimal solution has been found. |
| `FEASIBLE` | A valid solution has been found, but optimality is not guaranteed. |
| `INFEASIBLE` | No solution satisfies the model constraints. |
| `UNKNOWN` | No solution or infeasibility has been established. |
| `MODEL_INVALID` | The optimization model is invalid. |
| `NO_CANDIDATES` | Application-specific status indicating that no assignment candidates are available. |

The solver operates within a configurable execution time limit.

## Optimization Result

The optimization response contains:

- Proposed employee assignments.
- Before-and-after staffing metrics.
- Before-and-after employee workloads.
- Remaining unfilled shifts and rejection reasons.
- Solver status.
- Decision variable count and execution time.

Optimization results are proposals rather than persisted assignments. Users can review the results before applying them.

## Limitations

The optimization engine does not guarantee complete staffing coverage when available resources are insufficient.

Travel distances, employee preferences, and external workforce management systems are outside the current demonstration scope.