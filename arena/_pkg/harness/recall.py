"""Held knowledge: what a being already accepted, recalled on the being's side.

Knowledge flows down from the model to the being. The being decides what to
keep. On the next event the being looks in what it holds first; when it already
has the answer it answers itself and no model is contacted. Nothing recalled
here ever travels upward through the baffle.

A being may bring its own recall. The default reads the being's own memory sink,
the JSONL file the Saddle's owner callbacks write: one object per line with
"request" and "accepted_learning".
"""
from __future__ import annotations

import json
import re
from typing import Callable

from .being import BeingManifest

Recall = Callable[[BeingManifest, str], "str | None"]


def normalise_request(text: str) -> str:
    """Same question, same key: case, spacing and trailing punctuation ignored."""
    return re.sub(r"\s+", " ", text).strip().lower().rstrip("?.!")


def recall_from_sink(manifest: BeingManifest, request: str) -> str | None:
    """Return the most recent accepted answer the being holds for this request."""
    sink = manifest.memory_sink
    if not sink.is_file():
        return None
    key = normalise_request(request)
    held: str | None = None
    with sink.open("r", encoding="utf-8") as stream:
        for line in stream:
            line = line.strip()
            if not line:
                continue
            try:
                entry = json.loads(line)
            except json.JSONDecodeError:
                continue
            if not isinstance(entry, dict):
                continue
            asked = entry.get("request")
            answer = entry.get("accepted_learning")
            if isinstance(asked, str) and isinstance(answer, str) and answer.strip():
                if normalise_request(asked) == key:
                    held = answer
    return held


__all__ = ["Recall", "normalise_request", "recall_from_sink"]
