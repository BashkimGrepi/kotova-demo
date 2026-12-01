import pytest

from app.optimization.candidate_generator import Candidate

from app.optimization.model_builder import build_model


def test_creates_variable_for_each_candidate():

    candidates = [
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
        Candidate(employee_id=1, shift_id=2),
    ]

    result = build_model(candidates)

    assert len(result.variables) == 3

    assert set(result.variables) == {
        (1, 1),
        (2, 1),
        (1, 2),
    }

    assert len(result.model.proto.variables) == 3


def test_creates_boolean_variables():

    result = build_model([
        Candidate(employee_id=1, shift_id=1),
    ])

    variable = result.model.proto.variables[0]

    assert list(variable.domain) == [0, 1]


def test_duplicate_candidates_are_rejected():

    candidates = [
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=1, shift_id=1),
    ]

    with pytest.raises(
        ValueError,
        match="Duplicate candidate",
    ):
        build_model(candidates)


def test_empty_candidates():

    result = build_model([])

    assert result.variables == {}

    assert len(
        result.model.proto.variables
    ) == 0

    assert result.model.validate() == ""


def test_generated_model_is_valid():

    candidates = [
        Candidate(employee_id=1, shift_id=1),
        Candidate(employee_id=2, shift_id=1),
    ]

    result = build_model(candidates)

    assert result.model.validate() == ""

    assert len(
        result.model.proto.constraints
    ) == 0