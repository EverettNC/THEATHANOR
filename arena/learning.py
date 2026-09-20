"""Prepare / commit / rollback for a being with no memory engine of its own.

The harness never writes to a being's memory.  It offers a transaction; the
being's own adapter commits it.  This is the plainest possible commit: one JSON
line appended to the sink the being's own contract declared.  A rejected offer
is dropped before it is ever written, so refused reasoning never reaches memory.
"""

from __future__ import annotations

import datetime as _dt
import json
from pathlib import Path
from typing import Any


class JsonlMemory:
    """Append accepted learning to the being's declared sink. Nothing else."""

    def __init__(self, sink: str | Path):
        self.sink = Path(sink)
        self._prepared: dict[str, dict[str, Any]] = {}

    def prepare(self, event_id: str, request: str, response: str) -> str:
        self._prepared[event_id] = {
            "event_id": event_id,
            "at": _dt.datetime.now(_dt.timezone.utc).isoformat(),
            "input": request,
            "output": response,
            "source": "universal_harness",
        }
        return event_id

    def commit(self, token: str) -> None:
        entry = self._prepared.pop(token)
        self.sink.parent.mkdir(parents=True, exist_ok=True)
        with self.sink.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(entry) + "\n")

    def rollback(self, token: str) -> None:
        self._prepared.pop(token, None)
