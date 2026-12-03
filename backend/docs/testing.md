# Testing

## Overview

The backend uses Pytest to verify scheduling logic, optimization behavior, data processing, and API error handling.

Tests are located in the `backend/tests/` directory.

## Test Coverage

| Area | Test Files |
|---|---|
| Scheduling rules | `test_scheduling_rules.py` |
| Planning and workloads | `test_planning_service.py`, `test_workload_service.py` |
| Optimization pipeline | `test_data_loader.py`, `test_candidate_generator.py`, `test_model_builder.py`, `test_result_builder.py` |
| Constraints and objectives | `test_constraints.py`, `test_objectives.py` |
| Solver behavior | `test_solver.py` |
| Optimization service | `test_optimization_service.py` |
| Schema validation | `test_optimization_schemas.py` |
| Error handling | `test_exception_handlers.py` |
| Health checks | `test_health.py` |
| Date and time handling | `test_time_utils.py` |

## Running Tests

Run all backend tests from the `backend/` directory with the virtual environment activated:

```bash
python -m pytest -v
```

Run a specific test file:

```bash
python -m pytest tests/test_scheduling_rules.py -v
```

## Testing Principles

- Verify business rules independently of the frontend.
- Test valid inputs, invalid inputs, and edge cases.
- Verify that optimization results respect mandatory constraints.
- Test solver behavior under different solution statuses.
- Prevent regressions when modifying existing functionality.

## Continuous Integration

GitHub Actions provides automated backend verification, including dependency installation, database migrations, and test execution.

The CI environment uses a separate PostgreSQL database to avoid modifying demonstration or development data.

## Related Documentation

- [Business Rules](business-rules.md)
- [Optimization](optimization.md)