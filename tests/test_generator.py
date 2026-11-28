"""Unit tests for DiscoSynth AI synthetic metadata generator."""

import pytest
from backend.generator import (
    generate_dataset,
    validate_count,
    CATEGORY_PROBABILITIES,
    CONFIDENTIALITY_LEVELS,
    SCHEMA_COLUMNS,
)


def test_generate_single_record():
    df = generate_dataset(1, seed=42)
    assert len(df) == 1
    assert list(df.columns) == SCHEMA_COLUMNS


def test_generate_boundary_counts():
    assert len(generate_dataset(100, seed=7)) == 100
    assert len(generate_dataset(1000, seed=7)) == 1000


def test_reject_invalid_counts():
    with pytest.raises(ValueError):
        validate_count(0)
    with pytest.raises(ValueError):
        validate_count(1001)


def test_schema_constraints():
    df = generate_dataset(200, seed=99)
    assert set(df["Document_Type"]).issubset(set(CATEGORY_PROBABILITIES.keys()))
    assert set(df["Confidentiality"]).issubset(set(CONFIDENTIALITY_LEVELS))
    assert df["File_Size_KB"].between(50, 5000).all()
    non_emails = df[df["Document_Type"] != "Email"]
    assert (~non_emails["Privilege_Flag"]).all()
    for kw_str in df["Keywords"]:
        parts = [k.strip() for k in kw_str.split(",")]
        assert len(parts) == 3 and len(set(parts)) == 3
