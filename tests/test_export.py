"""Unit tests for DiscoSynth AI CSV export integrity."""

from backend.generator import generate_dataset, SCHEMA_COLUMNS
from backend.exporter import dataframe_to_csv_string


def test_csv_export_header_and_row_count():
    df = generate_dataset(25, seed=12)
    csv_output = dataframe_to_csv_string(df).strip().splitlines()
    assert csv_output[0] == ",".join(SCHEMA_COLUMNS)
    assert len(csv_output) == 26
