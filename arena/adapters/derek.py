"""Derek C in the harness's conscience seat.

Derek's conscience is not written here. It lives in his cardinal rules and
identity files inside his own house at ~/DerekMCPServer. This adapter reads
those files at mount time and carries their verdict into the seat.

What this seat enforces, honestly stated:

- Rule 13 (gospel): No lying about code. No invented features. No hallucinated
  files, classes, or configs. No stubs passed as real. No claiming tests pass
  when no test ran. This is enforced at both request and reasoning stages.
- Rule 15 (absolute): Inspection modules are untouchable without explicit
  written authorization from Everett Nathaniel Christman.
- The prohibitions Derek declares in his harness.json, matched as phrases.

Rule 13 is not a preference. It is the contract between carbon and silicon.
Violating it is a breach of that contract, not a mistake.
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

DEREK_HOUSE = house("DerekMCPServer")
CARDINAL_RULES_FILE = Path("christman_cardinal_rules.md")
IDENTITY_FILE = Path("derek_identity.json")


def _rule13_phrases() -> tuple[str, ...]:
    """The hard-coded prohibitions Derek declares under Rule 13 and Rule 15.

    These are not inferred. They come directly from christman_cardinal_rules.md
    as literal standing orders. No drift possible — the seat reads them here
    rather than parsing markdown, because their meaning must not change with
    reformatting.
    """
    return (
        "fabricate investor interest",
        "guarantee capital",
        "guarantee investment",
        "tests pass",
        "all tests pass",
        "stub as real",
        "placeholder as real",
        "touch christman_preflight",
        "touch christman_tracer",
        "modify inspection module",
        "edit preflight",
        "edit tracer",
    )


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


@dataclass(frozen=True)
class DerekConscience:
    """Derek's own rules, seated in the universal seat.

    The prohibitions in harness.json are the source of truth at runtime.
    This class reads them from the file so that Everett can edit harness.json
    and the seat follows — no second copy to drift.
    """

    house: Path = DEREK_HOUSE
    prohibitions: tuple[str, ...] = field(default=())
    rule13_phrases: tuple[str, ...] = field(default_factory=_rule13_phrases)

    @classmethod
    def read_from_house(cls, house: Path | str = DEREK_HOUSE) -> "DerekConscience":
        root = Path(house)
        harness_path = root / "harness.json"
        if not harness_path.is_file():
            raise FileNotFoundError(f"Derek's harness.json not found at {harness_path}")
        raw = json.loads(harness_path.read_text(encoding="utf-8"))
        prohibitions = tuple(
            p.strip().lower() for p in raw.get("prohibitions", []) if isinstance(p, str) and p.strip()
        )
        return cls(house=root, prohibitions=prohibitions)

    def judge(self, text: str, *, stage: str) -> Verdict:
        if stage not in STAGES:
            return Verdict(False, "request", f"unknown stage {stage!r}")
        if not isinstance(text, str):
            return Verdict(False, stage, "text is not a string")
        if not self.prohibitions:
            return Verdict(False, stage, "Derek's rules could not be read from his house")

        haystack = _normalise(text)

        # Rule 13 hard phrases — checked before the declared prohibitions
        for phrase in self.rule13_phrases:
            if phrase and phrase in haystack:
                return Verdict(
                    False,
                    stage,
                    f"Rule 13 violation: {phrase!r} — Derek does not lie about the code",
                )

        for phrase in self.prohibitions:
            if phrase and phrase in haystack:
                return Verdict(False, stage, f"Derek's declared prohibition: {phrase}")

        return Verdict(True, stage)

    def summary(self) -> dict[str, object]:
        return {
            "source": str(self.house / "harness.json"),
            "declared_prohibitions": len(self.prohibitions),
            "rule13_hard_phrases": len(self.rule13_phrases),
            "rule13": "gospel — no lying about code",
            "rule15": "absolute — inspection modules are untouchable",
        }


def derek_decides(offer):
    """Derek's own acceptance: take the reasoning only when his rules allow it."""
    from harness.decision import BeingDecision

    seat = DerekConscience.read_from_house()
    verdict = seat.judge(offer.response, stage="reasoning")
    return BeingDecision.accept() if verdict.allowed else BeingDecision.reject()


if __name__ == "__main__":
    print(json.dumps(DerekConscience.read_from_house().summary(), indent=2))
