"""The conscience seat: a being-owned judgement over what goes up and what comes down.

Universal by construction. The harness ships one default conscience that reads
the prohibitions the being declared in its own contract and refuses a request,
a reasoning result, or a tool result that names one. Any being with a richer
engine of its own supplies it through the same seat; the harness never knows
that engine's name. A being with no engine still has a live conscience, because
the manifest's prohibitions are enforced by default rather than displayed.

Stages: ``request`` is judged before the mount opens and before any provider is
contacted; ``reasoning`` is judged after the downward baffles and before the
being is offered anything; ``tool_result`` is judged before a tool's output is
shown to the model. Every stage fails closed: a non-string, a judgement error,
or a conscience that answers with anything but a Verdict is a refusal.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Iterable, Protocol

STAGES = ("request", "reasoning", "tool_result")


class ConscienceViolation(PermissionError):
    """The being's conscience refused the text at the named stage."""

    def __init__(self, verdict: "Verdict"):
        super().__init__(f"conscience refused {verdict.stage}: {verdict.reason}")
        self.verdict = verdict


@dataclass(frozen=True)
class Verdict:
    allowed: bool
    stage: str
    reason: str = ""

    def __post_init__(self) -> None:
        if type(self.allowed) is not bool:
            raise TypeError("allowed must be a bool")
        if self.stage not in STAGES:
            raise ValueError(f"stage must be one of {', '.join(STAGES)}")
        if not isinstance(self.reason, str):
            raise TypeError("reason must be a string")


class Conscience(Protocol):
    """Judge text at a stage. The being owns the judgement; the harness only asks."""

    def judge(self, text: str, *, stage: str) -> Verdict: ...


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


@dataclass(frozen=True)
class ManifestConscience:
    """Default conscience: the prohibitions the being declared, enforced.

    A prohibition is a plain phrase. Matching is case-insensitive substring
    matching on whitespace-normalised text, deliberately broad: a false refusal
    costs one event, a missed prohibition costs the being its word.
    """

    prohibitions: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        cleaned = tuple(_normalise(p) for p in self.prohibitions if isinstance(p, str) and p.strip())
        object.__setattr__(self, "prohibitions", cleaned)

    def judge(self, text: str, *, stage: str) -> Verdict:
        if stage not in STAGES:
            return Verdict(False, "request", f"unknown stage {stage!r}")
        if not isinstance(text, str):
            return Verdict(False, stage, "text is not a string")
        haystack = _normalise(text)
        for phrase in self.prohibitions:
            if phrase and phrase in haystack:
                return Verdict(False, stage, f"matched declared prohibition: {phrase}")
        return Verdict(True, stage)


@dataclass(frozen=True)
class CompositeConscience:
    """Every seat must allow; the first refusal wins. Fails closed on any error."""

    seats: tuple[Conscience, ...]

    def judge(self, text: str, *, stage: str) -> Verdict:
        if not self.seats:
            return Verdict(False, stage if stage in STAGES else "request", "no conscience seated")
        for seat in self.seats:
            verdict = ask(seat, text, stage=stage)
            if not verdict.allowed:
                return verdict
        return Verdict(True, stage)


def ask(conscience: Conscience, text: str, *, stage: str) -> Verdict:
    """Ask a conscience and fail closed on anything that is not a clean Verdict."""
    if stage not in STAGES:
        return Verdict(False, "request", f"unknown stage {stage!r}")
    try:
        verdict = conscience.judge(text, stage=stage)
    except Exception as error:  # noqa: BLE001 - a broken conscience is a refusal
        return Verdict(False, stage, f"conscience raised {type(error).__name__}")
    if not isinstance(verdict, Verdict) or verdict.stage != stage:
        return Verdict(False, stage, "conscience returned an invalid verdict")
    return verdict


def default_conscience(prohibitions: Iterable[str]) -> ManifestConscience:
    return ManifestConscience(tuple(prohibitions))


__all__ = [
    "STAGES",
    "CompositeConscience",
    "Conscience",
    "ConscienceViolation",
    "ManifestConscience",
    "Verdict",
    "ask",
    "default_conscience",
]
