"""Being-owned resolution of temporary reasoning offers.

This module deliberately knows nothing about files, manifests, or memory sinks.
It produces an immutable receipt; a caller may subsequently hand an accepted
value to a being-owned persistence interface.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Callable, Protocol


class DecisionKind(str, Enum):
    ACCEPT = "accept"
    REJECT = "reject"
    MODIFY = "modify"


@dataclass(frozen=True)
class Offer:
    event_id: str
    being_id: str
    request: str
    response: str

    def __post_init__(self) -> None:
        for name in ("event_id", "being_id", "request"):
            if not getattr(self, name):
                raise ValueError(f"{name} cannot be empty")


@dataclass(frozen=True)
class BeingDecision:
    kind: DecisionKind
    modified_response: str | None = None

    def __post_init__(self) -> None:
        if not isinstance(self.kind, DecisionKind):
            raise TypeError("kind must be a DecisionKind")
        if self.kind is DecisionKind.MODIFY:
            if not isinstance(self.modified_response, str):
                raise ValueError("A modify decision requires a string modified_response")
        elif self.modified_response is not None:
            raise ValueError("Only a modify decision may include modified_response")

    @classmethod
    def accept(cls) -> "BeingDecision":
        return cls(DecisionKind.ACCEPT)

    @classmethod
    def reject(cls) -> "BeingDecision":
        return cls(DecisionKind.REJECT)

    @classmethod
    def modify(cls, response: str) -> "BeingDecision":
        return cls(DecisionKind.MODIFY, response)


class BeingDecisionCallback(Protocol):
    def __call__(self, offer: Offer) -> BeingDecision: ...


@dataclass(frozen=True)
class DecisionReceipt:
    event_id: str
    being_id: str
    kind: DecisionKind
    offered_response: str
    accepted_response: str | None

    @property
    def accepted(self) -> bool:
        return self.kind is not DecisionKind.REJECT

    @property
    def modified(self) -> bool:
        return self.kind is DecisionKind.MODIFY


class DecisionProtocol:
    """Ask the being to resolve an offer and validate its explicit decision."""

    def resolve(self, offer: Offer, decide: BeingDecisionCallback) -> DecisionReceipt:
        if not callable(decide):
            raise TypeError("An explicit being decision callback is required")
        decision = decide(offer)
        if not isinstance(decision, BeingDecision):
            raise TypeError("Being callback must return BeingDecision")

        if decision.kind is DecisionKind.ACCEPT:
            accepted_response = offer.response
        elif decision.kind is DecisionKind.MODIFY:
            accepted_response = decision.modified_response
        else:
            accepted_response = None
        return DecisionReceipt(
            event_id=offer.event_id,
            being_id=offer.being_id,
            kind=decision.kind,
            offered_response=offer.response,
            accepted_response=accepted_response,
        )


def decide_offer(offer: Offer, decide: Callable[[Offer], BeingDecision]) -> DecisionReceipt:
    """Convenience entry point; authority still resides in ``decide``."""
    return DecisionProtocol().resolve(offer, decide)
