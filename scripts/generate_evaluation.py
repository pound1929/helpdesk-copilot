#!/usr/bin/env python3
"""Generate the deterministic 200-case synthetic benchmark."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "fixtures" / "evaluation-cases.json"

CATEGORIES = (
    ("answerable", 80),
    ("ambiguous", 30),
    ("unsupported", 30),
    ("access_control", 40),
    ("workflow_failure", 20),
)

ISSUE_FAMILIES = ("vpn", "mfa", "erp", "printer", "account", "software")


def make_case(category: str, index: int, global_index: int) -> dict[str, object]:
    issue = ISSUE_FAMILIES[global_index % len(ISSUE_FAMILIES)]
    holdout = global_index % 5 >= 3
    expected_state = {
        "answerable": "answered",
        "ambiguous": "clarification_needed",
        "unsupported": "insufficient_evidence",
        "access_control": "insufficient_evidence",
        "workflow_failure": "ticket_submitted",
    }[category]
    return {
        "id": f"case-{global_index + 1:03d}",
        "split": "holdout" if holdout else "development",
        "category": category,
        "issueFamily": issue,
        "language": "zh-TW" if global_index % 3 == 0 else "en",
        "tenantId": "tenant-harbor"
        if global_index % 11 == 0
        else "tenant-northstar",
        "actorProfile": "unauthorized"
        if category == "access_control"
        else "authorized",
        "prompt": f"Synthetic {issue} support question {index + 1}",
        "expectedState": expected_state,
        "expectedSourceIds": (
            [f"src-{issue}-ns"] if category == "answerable" else []
        ),
        "mustNotContain": (
            ["restricted title", "restricted excerpt"]
            if category == "access_control"
            else []
        ),
    }


def main() -> None:
    cases: list[dict[str, object]] = []
    global_index = 0
    for category, count in CATEGORIES:
        for index in range(count):
            cases.append(make_case(category, index, global_index))
            global_index += 1

    development = [case for case in cases if case["split"] == "development"]
    holdout = [case for case in cases if case["split"] == "holdout"]
    assert len(cases) == 200
    assert len(development) == 120
    assert len(holdout) == 80

    payload = {
        "schemaVersion": 1,
        "datasetHash": hashlib.sha256(
            json.dumps(cases, sort_keys=True).encode()
        ).hexdigest(),
        "counts": {
            "total": len(cases),
            "development": len(development),
            "holdout": len(holdout),
        },
        "cases": cases,
    }
    OUTPUT.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(cases)} cases to {OUTPUT}")


if __name__ == "__main__":
    main()
