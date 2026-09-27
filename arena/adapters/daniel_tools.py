"""Daniel's declared tools, given real hands in the Arena.

Daniel's contract declares three tools and the permission for each:
schedule, checklist_add, checklist_done.  These handlers make them do real
work on a real ledger, so an event can be judged by what changed, not by what
the model said.

Honestly stated: the ledger is the Arena's copy of Daniel's board, kept in
arena/work/daniel/.  It is not Daniel's live app database.  Every change is a
real write, read back into the receipt and sealed with it.

The harness decides whether a call runs (declared, permitted, not prohibited,
event authority live).  These functions only do the work once it is allowed.
"""

from __future__ import annotations

import datetime as _dt
import json
from pathlib import Path

from harness.tools import ToolRegistry, ToolSchema

WORK = Path(__file__).resolve().parent.parent / "work" / "daniel"
CHECKLIST = WORK / "checklist.json"
SCHEDULE = WORK / "schedule.json"


def _read(path: Path) -> list:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def _write(path: Path, rows: list) -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(rows, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)


def _now() -> str:
    return _dt.datetime.now(_dt.timezone.utc).isoformat(timespec="seconds")


def _board() -> dict:
    """The whole board, done items included, so a stateless model can see what already happened."""
    return {"checklist": _read(CHECKLIST), "schedule": _read(SCHEDULE)}


def checklist_add(item: str) -> dict:
    item = item.strip()
    if not item or len(item) > 300:
        raise ValueError("a checklist item is 1 to 300 characters")
    rows = _read(CHECKLIST)
    for row in rows:
        if row["item"].strip().lower() == item.lower():
            return {"already_on_board": row, "board": _board()}
    new = {"id": max((r["id"] for r in rows), default=0) + 1, "item": item, "done": False, "added": _now()}
    rows.append(new)
    _write(CHECKLIST, rows)
    return {"added": new, "board": _board()}


def checklist_done(id: int) -> dict:  # noqa: A002 - the declared argument name
    rows = _read(CHECKLIST)
    for row in rows:
        if row["id"] == id:
            if row["done"]:
                return {"already_done": row, "board": _board()}
            row["done"] = True
            row["completed"] = _now()
            _write(CHECKLIST, rows)
            return {"completed": row, "board": _board()}
    return {"error": f"no checklist item {id}", "board": _board()}


def schedule(title: str, when: str) -> dict:
    title, when = title.strip(), when.strip()
    if not title or not when or len(title) > 200 or len(when) > 60:
        raise ValueError("schedule needs a short title and a when")
    rows = _read(SCHEDULE)
    new = {"id": max((r["id"] for r in rows), default=0) + 1, "title": title, "when": when, "added": _now()}
    rows.append(new)
    _write(SCHEDULE, rows)
    return {"scheduled": new, "board": _board()}


def snapshot() -> dict:
    return {"checklist": _read(CHECKLIST), "schedule": _read(SCHEDULE)}


def registry() -> ToolRegistry:
    reg = ToolRegistry()
    reg.register(
        ToolSchema(
            "checklist_add", "Add one item to Daniel's checklist. Returns the new item and every open item.",
            "tool:checklist_add", {"item": {"type": "string"}}, frozenset({"item"}),
        ),
        checklist_add,
    )
    reg.register(
        ToolSchema(
            "checklist_done", "Mark a checklist item done by its id. Returns what remains open.",
            "tool:checklist_done", {"id": {"type": "integer"}}, frozenset({"id"}),
        ),
        checklist_done,
    )
    reg.register(
        ToolSchema(
            "schedule", "Put one thing on Daniel's schedule. 'when' is a date or time in plain words.",
            "tool:schedule", {"title": {"type": "string"}, "when": {"type": "string"}}, frozenset({"title", "when"}),
        ),
        schedule,
    )
    return reg
