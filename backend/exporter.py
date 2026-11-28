"""
DiscoSynth AI — Dataset CSV and JSON Exporter (Pandas).
"""

import io
import pandas as pd


def dataframe_to_csv_string(df: pd.DataFrame) -> str:
    buffer = io.StringIO()
    df.to_csv(buffer, index=False)
    return buffer.getvalue()


def export_csv_file(df: pd.DataFrame, output_path: str) -> str:
    df.to_csv(output_path, index=False)
    return output_path
