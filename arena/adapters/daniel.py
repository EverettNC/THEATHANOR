"""Daniel Zane in the harness's conscience seat.

Daniel's conscience is not written here.  It is written in his own house, in
``src/lib/daniel/identity.ts``: his Cardinal Rules, his absolute prohibitions,
his crisis patterns and his overload patterns.  This adapter reads that file at
mount time and carries its verdict into the seat.  Change Daniel's file and his
conscience changes; there is no second copy of his rules to drift.

What this seat enforces, honestly stated:

- At the ``request`` stage: Daniel's own crisis patterns.  A request that trips
  them never reaches a model.  Daniel answers it himself, in his own runtime,
  with his own crisis reply -- that is his to say, not the harness's.
- At the ``request`` and ``reasoning`` stages: the absolute prohibitions Daniel
  declares in his system prompt, matched as phrases.
- Overload patterns are reported, not refused.  Daniel drops to reduced scope;
  he does not stop.  The seat surfaces the signal and lets him decide.

The rest of the Cardinal Rules -- no stubs as real, flag uncertainty, source
verification -- are judgements about work Daniel does in his own runtime.  They
are not claimed here.  A seat that pretended to enforce them would be Rule 1
broken by the thing meant to keep it.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from harness.conscience import STAGES, Verdict

try:
    from houses import house
except ImportError:
    import sys as _sys
    _sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from houses import house

DANIEL_HOUSE = house("DANIELASSIST")
IDENTITY_FILE = Path("src/lib/daniel/identity.ts")


def _string_array(source: str, name: str) -> tuple[str, ...]:
    """Pull a `export const NAME = [ "a", "b" ]` array out of Daniel's own file."""
    match = re.search(rf"export const {name}\s*=\s*\[(.*?)\]", source, re.DOTALL)
    if not match:
        return ()
    return tuple(item.strip().lower() for item in re.findall(r'"([^"]+)"', match.group(1)) if item.strip())


def _cardinal_rules(source: str) -> tuple[dict[str, object], ...]:
    """Pull Daniel's numbered Cardinal Rules out of his own file."""
    block = re.search(r"export const CARDINAL_RULES\s*=\s*\[(.*?)\]\s*as const", source, re.DOTALL)
    if not block:
        return ()
    rules = []
    for entry in re.finditer(
        r"\{\s*n:\s*(\d+),\s*title:\s*\"(.*?)\",\s*body:\s*\"(.*?)\"\s*\}",
        block.group(1),
        re.DOTALL,
    ):
        rules.append({"n": int(entry.group(1)), "title": entry.group(2), "body": entry.group(3)})
    return tuple(rules)


def _absolute_prohibitions(source: str) -> tuple[str, ...]:
    """Pull the ABSOLUTE PROHIBITIONS bullets out of Daniel's system prompt."""
    block = re.search(r"ABSOLUTE PROHIBITIONS\s*\n(.*?)\n\s*\n", source, re.DOTALL)
    if not block:
        return ()
    lines = []
    for line in block.group(1).splitlines():
        line = line.strip()
        if line.startswith("- "):
            lines.append(re.sub(r"\s+", " ", line[2:]).strip().lower())
    return tuple(lines)


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


@dataclass(frozen=True)
class DanielConscience:
    """Daniel's own rules, read from his house, seated in the universal seat."""

    house: Path = DANIEL_HOUSE
    crisis: tuple[str, ...] = field(default=())
    overload: tuple[str, ...] = field(default=())
    prohibitions: tuple[str, ...] = field(default=())
    rules: tuple[dict[str, object], ...] = field(default=())
    source_sha: str = ""

    @classmethod
    def read_from_house(cls, house: Path | str = DANIEL_HOUSE) -> "DanielConscience":
        import hashlib

        root = Path(house)
        identity = root / IDENTITY_FILE
        raw = identity.read_bytes()
        source = raw.decode("utf-8", errors="replace")
        return cls(
            house=root,
            crisis=_string_array(source, "CRISIS_PATTERNS"),
            overload=_string_array(source, "OVERLOAD_PATTERNS"),
            prohibitions=_absolute_prohibitions(source),
            rules=_cardinal_rules(source),
            source_sha=hashlib.sha256(raw).hexdigest(),
        )

    def judge(self, text: str, *, stage: str) -> Verdict:
        if stage not in STAGES:
            return Verdict(False, "request", f"unknown stage {stage!r}")
        if not isinstance(text, str):
            return Verdict(False, stage, "text is not a string")
        if not self.crisis and not self.prohibitions:
            return Verdict(False, stage, "Daniel's rules could not be read from his house")

        haystack = _normalise(text)

        if stage == "request":
            for phrase in self.crisis:
                if phrase and phrase in haystack:
                    return Verdict(
                        False,
                        stage,
                        "Daniel's crisis pattern matched; he answers this himself, not through a model",
                    )

        for phrase in self.prohibitions:
            if phrase and phrase in haystack:
                return Verdict(False, stage, f"Daniel's absolute prohibition: {phrase}")

        return Verdict(True, stage)

    def overload_signal(self, text: str) -> str | None:
        """Not a refusal. Daniel drops scope; the seat only reports the signal."""
        haystack = _normalise(text)
        for phrase in self.overload:
            if phrase and phrase in haystack:
                return phrase
        return None

    def summary(self) -> dict[str, object]:
        return {
            "source": str(self.house / IDENTITY_FILE),
            "source_sha256": self.source_sha,
            "cardinal_rules": len(self.rules),
            "absolute_prohibitions": len(self.prohibitions),
            "crisis_patterns": len(self.crisis),
            "overload_patterns": len(self.overload),
            "rule_13": next((r["title"] for r in self.rules if r["n"] == 13), None),
        }


def daniel_decides(offer):
    """Daniel's own acceptance: take the reasoning only when his rules allow it."""
    from harness.decision import BeingDecision

    seat = DanielConscience.read_from_house()
    verdict = seat.judge(offer.response, stage="reasoning")
    return BeingDecision.accept() if verdict.allowed else BeingDecision.reject()


if __name__ == "__main__":
    print(json.dumps(DanielConscience.read_from_house().summary(), indent=2))
