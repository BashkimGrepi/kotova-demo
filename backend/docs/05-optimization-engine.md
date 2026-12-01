# CleanPlanner – Optimization Engine

## 1. Overview

CleanPlanner uses Google OR-Tools CP-SAT (Constraint Programming and Boolean Satisfiability) to solve the workforce scheduling problem.

The engine generates employee assignment proposals for a selected planning week while respecting mandatory scheduling constraints and optimizing staffing coverage and workload distribution.

Existing assignments are preserved throughout the optimization process.

## 2. Why CP-SAT?

Workforce scheduling is a combinatorial optimization problem. Assigning an employee to one shift may affect their eligibility for several other shifts.

A greedy algorithm makes individual assignment decisions without necessarily finding the best overall combination.

CP-SAT evaluates combinations of assignments within a mathematical model, making it suitable for scheduling problems involving:

- Binary assignment decisions.
- Multiple interacting constraints.
- Limited employee availability.
- Staffing capacity requirements.
- Prioritized optimization objectives.

## 3. Optimization Pipeline

```mermaid
flowchart TD
    A[Optimization Service] --> B[Data Loader]
    B --> C[Candidate Generator]
    C --> D[Model Builder]
    D --> E[Hard Constraints]
    E --> F[Optimization Objectives]
    F --> G[CP-SAT Solver]
    G --> H[Result Builder]
    H --> I[Optimization Response]
```

| Component | Responsibility |
|---|---|
| Data Loader | Loads a consistent snapshot of scheduling data. |
| Candidate Generator | Filters invalid employee-shift combinations. |
| Model Builder | Creates binary decision variables. |
| Hard Constraints | Defines valid combinations of assignments. |
| Objectives | Defines optimization priorities. |
| Solver | Searches for the best feasible solution within the time budget. |
| Result Builder | Generates proposals, projected metrics, and explanations. |

## 4. Candidate Generation

Before constructing the optimization model, employee-shift combinations are evaluated using shared scheduling rules.

Invalid candidates are excluded based on employee status, skills, availability, existing assignments, shift capacity, and weekly working hour limits.

Rejection reasons are retained for result explanations.

This reduces the number of decision variables and prevents unnecessary solver calculations.

## 5. Decision Variables

Each eligible employee-shift combination is represented by a binary decision variable:

```text
x[e,s] = 1  Employee e is assigned to shift s
x[e,s] = 0  Employee e is not assigned to shift s
```

The solver determines which combination of variables produces the best valid solution.

Existing assignments are treated as fixed scheduling data rather than decision variables.

## 6. Hard Constraints

Hard constraints define the feasible solution space.

### Shift Capacity

The number of proposed assignments cannot exceed the remaining staffing capacity of a shift.

```text
sum(x[e,s]) <= remaining_capacity[s]
```

### Overlapping Shifts

An employee cannot receive two proposed assignments whose time intervals overlap.

```text
x[e,s1] + x[e,s2] <= 1
```

### Weekly Working Hours

Proposed working minutes cannot exceed an employee's remaining weekly working capacity.

```text
sum(shift_minutes[s,w] * x[e,s])
    <= max(0, max_weekly_minutes[e] - existing_minutes[e,w])
```

Shifts crossing weekly boundaries are evaluated separately for each affected week.

Other mandatory requirements, including skills and employee availability, are enforced during candidate generation.

## 7. Optimization Objectives

The engine uses lexicographic optimization, where objectives are solved sequentially in order of importance.

| Priority | Direction | Objective |
|---|---|---|
| 1 | Maximize | Number of newly filled staffing positions |
| 2 | Maximize | Number of newly fully staffed shifts |
| 3 | Minimize | Working minutes exceeding employee targets |
| 4 | Minimize | Absolute deviation from employee working minute targets |

### Workload Calculations

```text
projected_minutes = existing_minutes + proposed_minutes

target_overtime = max(0, projected_minutes - target_minutes)

workload_deviation = abs(projected_minutes - target_minutes)
```

Target working hours are optimization preferences. Maximum working hours are mandatory limits.

### Lexicographic Optimization

```mermaid
flowchart TD
    A[Maximize Filled Positions] --> B[Fix Optimal Objective Value]
    B --> C[Maximize Fully Staffed Shifts]
    C --> D[Fix Optimal Objective Value]
    D --> E[Minimize Target Overtime]
    E --> F[Fix Optimal Objective Value]
    F --> G[Minimize Workload Deviation]
    G --> H[Final Solution]
```

When an objective is solved optimally, its achieved value is fixed before solving the next objective.

This prevents lower-priority objectives from degrading higher-priority results.

Unlike a weighted objective function, this approach does not require manually balancing arbitrary objective weights.

## 8. Solver Execution

The solver uses a shared, configurable time budget across all optimization stages.

```env
OPTIMIZATION_TIME_LIMIT_SECONDS=30
```

If an optimization stage produces a feasible but unproven optimal solution, the engine stops progressing through the remaining objectives.

If a later stage returns UNKNOWN, a previously obtained valid solution can be retained.

| Solver Status | Meaning |
|---|---|
| OPTIMAL | The returned solution is proven optimal for the completed optimization stage. |
| FEASIBLE | A valid solution exists, but full optimality has not been established. |
| INFEASIBLE | No solution satisfies the model constraints. |
| MODEL_INVALID | The optimization model is invalid. |
| UNKNOWN | The solver could not establish a solution status. |
| NO_CANDIDATES | No eligible employee-shift combinations were found. |

NO_CANDIDATES is an application-defined status.

The time budget applies to solver execution rather than the complete HTTP request lifecycle.

## 9. Result Generation

The result builder converts selected decision variables into assignment proposals and calculates:

- Staffing metrics before and after optimization.
- Employee workloads before and after optimization.
- Remaining unfilled staffing positions.
- Eligible candidate counts.
- Aggregated candidate rejection reasons.
- Solver status and execution time.

Projected metrics are calculated without modifying database records.

Candidate rejection reasons explain individual eligibility failures. They do not necessarily establish why a globally optimized solution leaves a particular shift unfilled.

## 10. Demonstration Results

The following results were observed during manual end-to-end testing with the demonstration dataset.

| Metric | Before | After |
|---|---:|---:|
| Required staffing positions | 69 | 69 |
| Assigned positions | 47 | 69 |
| Open positions | 22 | 0 |
| Fill rate | 68.12% | 100% |

- Solver