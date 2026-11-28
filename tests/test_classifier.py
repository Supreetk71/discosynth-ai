"""Unit tests for DiscoSynth AI deterministic relevance classifier."""

from backend.classifier import classify_document


def test_example_a_contract_relevant():
    res = classify_document("Contract", case_related=True, privilege_flag=False)
    assert res["final_score"] == 3
    assert res["classification"] == "Relevant"


def test_example_b_privileged_email_not_relevant():
    res = classify_document("Email", case_related=False, privilege_flag=True)
    assert res["final_score"] == -1
    assert res["classification"] == "Not Relevant"


def test_example_c_financial_record_not_relevant():
    res = classify_document("Financial Record", case_related=False, privilege_flag=False)
    assert res["final_score"] == 1
    assert res["classification"] == "Not Relevant"


def test_high_priority_court_filing_boundary():
    res = classify_document("Court Filing", case_related=False, privilege_flag=False)
    assert res["final_score"] == 2
    assert res["classification"] == "Relevant"
