"""
DiscoSynth AI — Synthetic Legal Metadata Generator (Python / Pandas / NumPy / Faker).
Generates 1 to 1,000 structured synthetic legal metadata records across 11 columns.
"""

import random
from datetime import date, timedelta
from typing import Optional
import numpy as np
import pandas as pd
from faker import Faker

from classifier import classify_document

CATEGORY_PROBABILITIES = {
    "Contract": 0.85,
    "Email": 0.65,
    "Court Filing": 0.95,
    "Financial Record": 0.75,
    "Legal Notice": 0.90,
    "Evidence": 0.95,
}

CATEGORY_KEYWORDS = {
    "Contract": [
        "indemnity", "termination", "liability", "breach", "non-disclosure",
        "arbitration", "consideration", "amendment", "covenant", "warranty",
    ],
    "Email": [
        "counsel", "privileged", "settlement", "compliance", "review",
        "escalation", "directive", "negotiation", "follow-up", "draft",
    ],
    "Court Filing": [
        "motion", "subpoena", "docket", "affidavit", "injunction",
        "jurisdiction", "plaintiff", "defendant", "stipulation", "deposition",
    ],
    "Financial Record": [
        "audit", "ledger", "disbursement", "escrow", "invoice",
        "valuation", "reconciliation", "damages", "payroll", "statement",
    ],
    "Legal Notice": [
        "cease-and-desist", "demand", "default", "statutory", "cure-period",
        "compliance", "infringement", "violation", "remedy", "citation",
    ],
    "Evidence": [
        "exhibit", "forensic", "chain-of-custody", "transcript", "witness",
        "corroboration", "artifact", "timestamp", "verification", "record",
    ],
}

CONFIDENTIALITY_LEVELS = ["Low", "Medium", "High"]

SCHEMA_COLUMNS = [
    "Document_ID",
    "Document_Type",
    "Sender",
    "Recipient",
    "Date",
    "Confidentiality",
    "Keywords",
    "File_Size_KB",
    "Case_Related",
    "Privilege_Flag",
    "Classification",
]


def validate_count(record_count: int) -> int:
    if not isinstance(record_count, int) or isinstance(record_count, bool):
        raise ValueError("Record count must be an integer between 1 and 1,000.")
    if record_count < 1 or record_count > 1000:
        raise ValueError("Record count must be between 1 and 1,000 inclusive.")
    return record_count


def generate_dataset(record_count: int, seed: Optional[int] = None) -> pd.DataFrame:
    """Generate a Pandas DataFrame of synthetic legal document metadata."""
    count = validate_count(record_count)
    fake = Faker()

    if seed is not None:
        random.seed(seed)
        np.random.seed(seed)
        Faker.seed(seed)

    categories = list(CATEGORY_PROBABILITIES.keys())
    today = date.today()
    three_years_ago = today - timedelta(days=365 * 3)
    records = []

    for idx in range(1, count + 1):
        doc_type = random.choice(categories)
        case_prob = CATEGORY_PROBABILITIES[doc_type]
        case_related = bool(np.random.choice([True, False], p=[case_prob, 1.0 - case_prob]))
        privilege_flag = bool(random.random() < 0.25) if doc_type == "Email" else False

        keywords = ", ".join(random.sample(CATEGORY_KEYWORDS[doc_type], 3))
        file_size_kb = random.randint(50, 5000)
        doc_date = fake.date_between(start_date=three_years_ago, end_date=today).isoformat()
        confidentiality = random.choice(CONFIDENTIALITY_LEVELS)

        result = classify_document(doc_type, case_related, privilege_flag)

        records.append({
            "Document_ID": f"DOC-{idx:04d}",
            "Document_Type": doc_type,
            "Sender": fake.email(),
            "Recipient": fake.email(),
            "Date": doc_date,
            "Confidentiality": confidentiality,
            "Keywords": keywords,
            "File_Size_KB": file_size_kb,
            "Case_Related": case_related,
            "Privilege_Flag": privilege_flag,
            "Classification": result["classification"],
        })

    return pd.DataFrame(records, columns=SCHEMA_COLUMNS)
