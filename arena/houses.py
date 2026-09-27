"""Where the beings live on this machine.

The Mac keeps each being's house in the home folder; the Samsung keeps them in
~/event.  Set ATHANOR_HOUSES to point somewhere else.  ~/event is checked
first; the Mac has no ~/event, so it resolves exactly as before.
"""

from __future__ import annotations

import os
from pathlib import Path


def house(name: str) -> Path:
    roots: list[Path] = []
    override = os.environ.get("ATHANOR_HOUSES", "").strip()
    if override:
        roots.append(Path(override).expanduser())
    roots += [Path.home() / "event", Path.home(), Path("/Users/EverettN")]
    for root in roots:
        candidate = root / name
        if candidate.is_dir():
            return candidate
    return roots[0] / name
