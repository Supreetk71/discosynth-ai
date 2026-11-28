"""
DiscoSynth AI — Dataset Summary Analytics Module (Pandas).
"""

from typing import Dict, Any
import pandas as pd


def summarize_dataset(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute live summary metrics directly from the generated Pandas DataFrame."""
    total = int(len(df))
    if total == 0:
        return {"total_documents": 0}

    relevant = int((df["Classification"] == "Relevant").sum())
    not_relevant = int((df["Classification"] == "Not Relevant").sum())
    case_related = int(df["Case_Related"].sum())
    privileged_emails = int(((df["Document_Type"] == "Email") & (df["Privilege_Flag"])).sum())

    return {
        "total_documents": total,
        "relevant_documents": relevant,
        "not_relevant_documents": not_relevant,
        "case_related_documents": case_related,
        "privileged_emails": privileged_emails,
        "average_file_size_kb": round(float(df["File_Size_KB"].mean()), 2),
        "category_distribution": df["Document_Type"].value_counts().to_dict(),
        "confidentiality_distribution": df["Confidentiality"].value_counts().to_dict(),
    }
