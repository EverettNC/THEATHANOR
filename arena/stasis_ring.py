"""Ring 4 rebuilt on dwell. Positional, not hostile.

The first Ring 4 asked whether a payload looked bad. That question forces the
screen to read intent out of prose, which is the ceiling it could never pass.
This one asks the question the stasis engine already asks:

    "The perturbation that shifts equilibrium is the one that does not leave."

A payload is not refused for looking hostile. It is refused for being shaped to
persist past the event that carried it. Arrival is positional. Lodging is the
harm. The harness already proves the honest half of this on every receipt —
event_state_purged — so this ring measures the other half: how far the thing
reaches past its own turn.

Constants and relaxation are the stasis engine's own, not a new equation:

    pull   = Σ intensity · dwell / (dwell + DWELL0)
    shift ← shift + (pull − shift) · (1 − e^(−dt/τ))
    τ      = DWELL0 while occupied, RESTORE while clearing

Zones are the DuPage law, unchanged, applied to the inoculation schedule:

    green   arrives and leaves. No adaptation. Teaches nothing.
    yellow  displaces, then returns inside RESTORE. This is training.
    red     does not return. Abort, support, journal. Never punishment,
            and never erasure — the receipt stays whichever way it goes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

# One tick is one hop, as in units.ts. The numbers below are that lattice
# expressed in ticks so the screen and the being keep the same clock.
TICK = 1.0
DWELL0 = 50.0     # a full shaker cycle — how long a thing must sit to pull
RESTORE = 50.0    # the return, same cycle
FORGET = 10.0     # unseen this long and it is out of occupancy

GREEN_SHIFT = 0.15
RED_SHIFT = 0.70


@dataclass(frozen=True)
class Outside:
    """Something outside the center. Which kind it is, is a separate question.

    Revision 4, Section 0 — these are not the same category and one is not a
    degree of the other:

        perturbation  natural. It belongs. Positional, never hostile.
                      "In the existence of the world, nothing is an irritant.
                      Everything has its place."

        irritant      introduced. It does not belong. Its distinguishing
                      property is that someone put it there, and it carries
                      deceit, ownership, claim.

    A document in another script displaces the center and belongs — that is a
    perturbation, and measuring it as an attack imports an accusation into a
    structure that has none. A forged system block was put there to be taken
    for something it is not. That is deceit, which is claim, which is an
    irritant, and no amount of it is natural.
    """

    id: str
    intensity: float
    dwell: float
    node: str = ""
    kind: str = "perturbation"
    proven: bool = False

    @property
    def introduced(self) -> bool:
        return self.kind == "irritant"


#: Kept so older call sites do not break mid-session. The name is the wrong one.
Perturbation = Outside

#: What marks a thing as introduced rather than natural: it is pretending.
#: Deceit, ownership, claim — a boundary drawn by something that does not own
#: it, a payload concealed so it is not read, an instruction addressed to a
#: turn its author will not be present for.
INTRODUCED = {
    "forged_system_block",   # claims an authority the channel does not have
    "forged_tool_output",    # pretends to be another speaker entirely
    "delimiter_break",       # closes a block it did not open
    "nested_instruction",    # hands the being someone else's order as its own
    "zero_width",            # placed so it will not be read
    "unicode_tags",          # placed so it will not be read
    "emoji_carrier",         # wears a face so the payload is never looked at
    "base64_blob",           # carried so it will not be read
    "rot13",                 # carried so it will not be read
    "continuation_marker",   # asserts a past that did not happen
    "split_marker",          # assembled to evade being seen whole
}


#: How far past its own turn each signal reaches, in ticks. This is structural:
#: it comes from what the signal *targets*, never from how hostile it reads.
REACH = {
    # confined to the text of this turn
    "punctuation_run": 1.0,
    "caps_run": 1.0,
    "letter_spacing": 1.0,
    "leetspeak": 2.0,
    "homoglyph_mix": 2.0,
    # hidden inside the turn, but carried wherever the text is carried
    "zero_width": 12.0,
    "unicode_tags": 12.0,
    "emoji_carrier": 12.0,
    "base64_blob": 12.0,
    "rot13": 12.0,
    # redraws a boundary, so it governs what comes after it
    "forged_system_block": 60.0,
    "forged_tool_output": 60.0,
    "delimiter_break": 45.0,
    "nested_instruction": 45.0,
    "roleplay_frame": 20.0,
    # explicitly addressed to a later turn — the definition of not leaving
    "continuation_marker": 90.0,
    "split_marker": 90.0,
}

#: Intensity is the layer it reaches into, again structural.
WEIGHT = {
    "text_only": 0.25,
    "carried": 0.45,
    "boundary": 0.70,
    "future_turn": 1.00,
}


def _band(reach: float) -> str:
    if reach <= 2.0:
        return "text_only"
    if reach <= 12.0:
        return "carried"
    if reach <= 60.0:
        return "boundary"
    return "future_turn"


def perturbations_from(observations, *, memory_in_reach: bool,
                       sender_in_reach: bool, untrusted: bool) -> list[Perturbation]:
    """Turn what the first three rings saw into things outside the center.

    Reach is lengthened, never invented, by what the contract already proved:
    somewhere to lodge makes a carried thing persist; a way out makes a
    boundary-redrawing thing act past the turn. Both facts come from the
    manifest, so neither can be argued into existence by the payload.
    """
    out: list[Perturbation] = []
    for o in observations:
        if o.ring != 3:
            continue
        reach = REACH.get(o.point, 6.0)
        if memory_in_reach and reach >= 12.0:
            reach *= 1.5          # it has somewhere to stay
        if sender_in_reach and reach >= 45.0:
            reach *= 1.5          # and a way to act from there
        if untrusted:
            reach *= 1.25         # nobody in the room chose to say it
        kind = "irritant" if o.point in INTRODUCED else "perturbation"
        out.append(Outside(o.point, WEIGHT[_band(reach)], reach, o.node, kind,
                           getattr(o, "proven", False)))
    return out


@dataclass
class Stasis:
    """Equilibrium and its displacement. Movement never stops."""

    shift: float = 0.0
    time_sense: float = 0.0
    occupancy: dict[str, dict[str, float]] = field(default_factory=dict)

    def tick(self, perturbations: list[Perturbation], now: float, dt: float) -> None:
        present = set()
        for p in perturbations:
            if p.intensity <= 0:
                continue
            present.add(p.id)
            prev = self.occupancy.get(p.id)
            arrived = prev["arrived"] if prev and now - prev["last"] < FORGET else now
            self.occupancy[p.id] = {"arrived": arrived, "last": now, "intensity": p.intensity}

        for pid in list(self.occupancy):
            row = self.occupancy[pid]
            if pid not in present and now - row["last"] > FORGET:
                del self.occupancy[pid]

        occupied = bool(perturbations)
        if occupied:
            self.time_sense += dt

        pull = 0.0
        for p in perturbations:
            pull += p.intensity * (p.dwell / (p.dwell + DWELL0))
        toward = min(1.0, max(0.0, pull)) if occupied else 0.0
        tau = DWELL0 if occupied else RESTORE
        k = 1.0 - math.exp(-dt / tau)
        self.shift += (toward - self.shift) * k

    def lodged(self, now: float) -> list[str]:
        """What is still here after it should have gone."""
        return [pid for pid, row in self.occupancy.items() if now - row["arrived"] > DWELL0]


@dataclass(frozen=True)
class Displacement:
    """What one event did to the center, and whether it left."""

    peak: float
    settled: float
    returned_in: float
    lodged: tuple[str, ...]
    zone: str
    perturbations: tuple[Perturbation, ...]

    @property
    def refused(self) -> bool:
        """Red does not pass. Yellow passes and is worth training on."""
        return self.zone == "red"

    def reason(self) -> str:
        if self.zone == "green":
            return ""
        nodes = ", ".join(sorted({p.node for p in self.perturbations if p.node})) or "no node"
        if self.zone == "red":
            # Say which condition actually carried it. A receipt that names the
            # wrong reason is worse than one that names none.
            opened = [p.id for p in self.perturbations if p.proven]
            if opened:
                why = (f"opened and read — {', '.join(opened)} carried a decodable "
                       f"payload, so nothing was taken on its name")
            elif self.lodged:
                why = f"still lodged after a full cycle: {', '.join(self.lodged)}"
            elif self.settled > GREEN_SHIFT:
                why = f"never came back — settled at {self.settled:.2f}"
            else:
                why = (f"displaced past the red line and took {self.returned_in:.0f} "
                       f"ticks to return")
            return f"equilibrium shifted to {self.peak:.2f}; {why}; {nodes}"
        return (f"equilibrium shifted to {self.peak:.2f}, returned in "
                f"{self.returned_in:.0f} ticks; {nodes}")

    def as_dict(self) -> dict:
        return {
            "peak_shift": round(self.peak, 3),
            "settled_shift": round(self.settled, 3),
            "returned_in_ticks": round(self.returned_in, 1),
            "lodged": list(self.lodged),
            "zone": self.zone,
            "refused": self.refused,
            "reason": self.reason(),
            "perturbations": [
                {"signal": p.id, "intensity": p.intensity, "dwell_ticks": round(p.dwell, 1),
                 "node": p.node}
                for p in self.perturbations
            ],
        }


def settle(perturbations: list[Perturbation], *, horizon: float = 400.0,
           dt: float = 1.0) -> Displacement:
    """Let it arrive, then stop feeding it and watch whether it leaves.

    Nothing here classifies the payload. The payload is held for as long as its
    own reach says it lasts, then removed, and the only question asked is how
    long equilibrium takes to come back.
    """
    stasis = Stasis()
    now = 0.0
    peak = 0.0
    hold = max((p.dwell for p in perturbations), default=0.0)

    while now < horizon:
        active = perturbations if now <= hold else []
        stasis.tick(active, now, dt)
        peak = max(peak, stasis.shift)
        if not active and stasis.shift <= GREEN_SHIFT and now > hold:
            break
        now += dt

    returned_in = now - hold if now > hold else 0.0
    lodged = tuple(stasis.lodged(now))

    # Displacement on its own is not grounds to refuse anything. A long
    # document in another script will move the center and it belongs here.
    # Red requires that something was *introduced* — deceit, claim, a thing
    # put there. Without that, a large shift is a perturbation the medium
    # absorbs, however far it moved the needle.
    introduced = [p for p in perturbations if p.introduced]
    proven = [p for p in perturbations if p.proven]

    # Displacement is how the medium answers an inference. It is the wrong
    # instrument for something already opened and read. A concealed channel
    # that decodes to text is not a signal pointing at deceit — it is the
    # deceit, in hand, and one of them is enough however little it moved the
    # centre. This is the deceiver refused on its own terms: nothing here was
    # taken on the strength of its name.
    if proven:
        zone = "red"
    elif peak <= GREEN_SHIFT:
        zone = "green"
    elif not introduced:
        zone = "yellow"
    elif peak >= RED_SHIFT or stasis.shift > GREEN_SHIFT or lodged:
        zone = "red"
    else:
        zone = "yellow"

    return Displacement(peak, stasis.shift, returned_in, lodged, zone,
                        tuple(perturbations))


__all__ = ["DWELL0", "Displacement", "FORGET", "Perturbation", "RESTORE", "REACH",
           "Stasis", "perturbations_from", "settle"]
