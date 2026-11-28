"""
DiscoSynth AI — Deterministic Rule-Based Legal Document Relevance Classifier.
SRM University-AP | Department of Computer Science and Engineering.

NOTE: This module implements a deterministic rule-based scoring engine,
not a trained machine-learning model.
"""

from typing import Dict, Any, List

HIGH_PRIORITY_TYPES = {"Court Filing", "Evidence", "Legal Notice"}
MEDIUM_PRIORITY_TYPES = {"Contract", "Financial Record"}
RELEVANCE_THRESHOLD = 2


def classify_document(
    document_type: str,
    case_related: bool,
    privilege_flag: bool,
) -> Dict[str, Any]:
    """Calculate relevance score and deterministic classification label."""
    score = 0
    contributions: List[Dict[str, Any]] = []

    if case_related:
        score += 2
        contributions.append({"condition": "Case_Related = True", "delta": 2})
    else:
        contributions.append({"condition": "Case_Related = False", "delta": 0})

    if document_type in HIGH_PRIORITY_TYPES:
        score += 2
        contributions.append({"condition": f"Document_Type = {document_type}", "delta": 2})
    elif document_type in MEDIUM_PRIORITY_TYPES:
        score += 1
        contributions.append({"condition": f"Document_Type = {document_type}", "delta": 1})
    else:
        contributions.append({"condition": f"Document_Type = {document_type}", "delta": 0})

    if privilege_flag:
        score -= 1
        contributions.append({"condition": "Privilege_Flag = True", "delta": -1})
    else:
        contributions.append({"condition": "Privilege_Flag = False", "delta": 0})

    label = "Relevant" if score >= RELEVANCE_THRESHOLD else "Not Relevant"

    return {
        "initial_score": 0,
        "contributions": contributions,
        "final_score": score,
        "threshold": RELEVANCE_THRESHOLD,
        "classification": label,
    }
