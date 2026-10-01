#!/usr/bin/env python3
"""Verify benchmark shape and print explicit metric denominators."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATASET = ROOT / "fixtures" / "evaluation-cases.json"


def main() -> None:
    payload = json.loads(DATASET.read_text(encoding="utf-8"))
    cases = payload["cases"]
    splits = Counter(case["split"] for case in cases)
    categories = Counter(case["category"] for case in cases)
    assert len(cases) == 200
    assert splits == {"development": 120, "holdout": 80}
    assert categories == {
        "answerable": 80,
        "ambiguous": 30,
        "unsupported": 30,
        "access_control": 40,
        "workflow_failure": 20,
    }
    print(
        json.dumps(
            {
                "datasetHash": payload["datasetHash"],
                "splits": splits,
                "categories": categories,
                "note": "Recorded UI metrics are synthetic demonstration results, not workplace claims.",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
