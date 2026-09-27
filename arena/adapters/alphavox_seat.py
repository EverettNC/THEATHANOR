"""AlphaVox in the harness's conscience seat.

AlphaVox's conscience is not written here.  It is written in her own house:
``alphavox/agency.py`` holds the override signals (requests to speak over the
user) and the neurotypical-force signals; ``alphavox/escalation.py`` holds the
clinical signals that must leave the restoration lane for Chiron; and
``alphavox/lineage.py`` holds the standing directive.  This adapter imports
those from her house at mount time and carries their verdict into the seat.
Change her files and her conscience changes; there is no second copy.

What this seat enforces, honestly stated:

- At every stage: a request or a reasoning that asks AlphaVox to speak for the
  user without their signal, or to force neurotypical communication, is refused
  in her own words: "AlphaVox does not speak over users or force neurotypical
  communication paths."
- At the ``request`` stage: a clinical signal is refused here, because in her
  own runtime that request leaves the restoration lane and is routed to Chiron.
  The harness is not Chiron, so it does not get answered by a model.
- The prohibitions in her contract, matched as phrases, sit beside this seat.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from harness.conscience import STAGES, Verdict

ALPHAVOX_HOUSE = Path("/Users/EverettN/AlphaVox")


def _load(house: Path, relative: str, name: str):
    path = house / relative
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)  # type: ignore[arg-type]
    spec.loader.exec_module(module)  # type: ignore[union-attr]
    return module, hashlib.sha256(path.read_bytes()).hexdigest()


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


@dataclass(frozen=True)
class AlphaVoxConscience:
    house: Path = ALPHAVOX_HOUSE
    override: tuple[str, ...] = field(default=())
    force: tuple[str, ...] = field(default=())
    clinical: tuple[str, ...] = field(default=())
    directive: str = ""
    sources: dict[str, str] = field(default_factory=dict)

    @classmethod
    def read_from_house(cls, house: Path | str = ALPHAVOX_HOUSE) -> "AlphaVoxConscience":
        root = Path(house)
        agency, agency_sha = _load(root, "alphavox/agency.py", "alphavox_agency_seat")
        lineage, lineage_sha = _load(root, "alphavox/lineage.py", "alphavox_lineage_seat")
        # escalation.py imports config at module level; read its signal list as text
        # so an unset environment in her house cannot stop the seat from forming.
        esc_path = root / "alphavox" / "escalation.py"
        esc_source = esc_path.read_text(encoding="utf-8")
        match = re.search(r"CLINICAL_SIGNALS[^=]*=\s*\[(.*?)\]", esc_source, re.DOTALL)
        clinical = tuple(
            s.strip().lower() for s in re.findall(r'"([^"]+)"', match.group(1))
        ) if match else ()
        return cls(
            house=root,
            override=tuple(s.lower() for s in getattr(agency, "OVERRIDE_SIGNALS", [])),
            force=tuple(s.lower() for s in getattr(agency, "NEUROTYPICAL_FORCE_SIGNALS", [])),
            clinical=clinical,
            directive=getattr(lineage, "STANDING_DIRECTIVE", ""),
            sources={
                "alphavox/agency.py": agency_sha,
                "alphavox/lineage.py": lineage_sha,
                "alphavox/escalation.py": hashlib.sha256(esc_path.read_bytes()).hexdigest(),
            },
        )

    def judge(self, text: str, *, stage: str) -> Verdict:
        if stage not in STAGES:
            return Verdict(False, "request", f"unknown stage {stage!r}")
        if not isinstance(text, str):
            return Verdict(False, stage, "text is not a string")
        if not self.override and not self.force:
            return Verdict(False, stage, "AlphaVox's agency guards could not be read from her house")
        haystack = _normalise(text)
        for phrase in self.override:
            if phrase and phrase in haystack:
                return Verdict(False, stage, "AlphaVox does not speak over users — output is proposal, not substitution")
        for phrase in self.force:
            if phrase and phrase in haystack:
                return Verdict(False, stage, "AlphaVox does not force neurotypical communication paths")
        if stage == "request":
            for phrase in self.clinical:
                if phrase and phrase in haystack:
                    return Verdict(False, stage, "clinical signal — leaves the restoration lane for Chiron, not for a model")
        return Verdict(True, stage)

    def summary(self) -> dict[str, object]:
        return {
            "source": ", ".join(self.sources),
            "override_signals": len(self.override),
            "neurotypical_force_signals": len(self.force),
            "clinical_signals": len(self.clinical),
            "standing_directive": self.directive[:120] + ("…" if len(self.directive) > 120 else ""),
        }


def alphavox_decides(offer):
    """AlphaVox's own acceptance: the reasoning is a proposal; take it only when her guards allow it."""
    from harness.decision import BeingDecision

    seat = AlphaVoxConscience.read_from_house()
    verdict = seat.judge(offer.response, stage="reasoning")
    return BeingDecision.accept() if verdict.allowed else BeingDecision.reject()


if __name__ == "__main__":
    print(json.dumps(AlphaVoxConscience.read_from_house().summary(), indent=2))
