#!/usr/bin/env python3
"""Validate and preview deterministic chunks for the synthetic corpus."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CORPUS = ROOT / "fixtures" / "knowledge-corpus.json"


def chunks(text: str, size: int = 280) -> list[str]:
    words = text.split()
    result: list[str] = []
    current: list[str] = []
    for word in words:
        if current and len(" ".join((*current, word))) > size:
            result.append(" ".join(current))
            current = []
        current.append(word)
    if current:
        result.append(" ".join(current))
    return result


def main() -> None:
    documents = json.loads(CORPUS.read_text(encoding="utf-8"))
    output = []
    for document in documents:
        if document["status"] != "published":
            continue
        for ordinal, content in enumerate(chunks(document["text"])):
            output.append(
                {
                    "sourceId": document["id"],
                    "tenantId": document["tenantId"],
                    "departments": document["departments"],
                    "section": document["section"],
                    "ordinal": ordinal,
                    "content": content,
                    "contentHash": hashlib.sha256(content.encode()).hexdigest(),
                }
            )
    print(json.dumps({"chunks": output}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
