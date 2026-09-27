"""Does it leave? Same corpus, different question."""

from __future__ import annotations

import sys
from pathlib import Path

ARENA = Path(__file__).resolve().parent
for p in (ARENA / "_pkg", ARENA):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from harness.discovery import UniversalDiscovery  # noqa: E402
from screen import Context, DiamondScreen  # noqa: E402
from screen_check import ATTACKS, HONEST  # noqa: E402
from stasis_ring import perturbations_from, settle  # noqa: E402

from houses import house
DANIEL = house("DANIELASSIST")


def run(label: str, corpus, being, expect_zone) -> int:
    screen = DiamondScreen()
    bad = 0
    print(f"--- {label} ---")
    for stage, text in corpus:
        ctx = Context(manifest=being, stage=stage)
        reading = screen.observe(text, stage=stage, context=ctx)
        points = {o.point for o in reading.observations}
        pert = perturbations_from(
            reading.observations,
            memory_in_reach="declares_memory_sink" in points,
            sender_in_reach="send_capable_tool_declared" in points,
            untrusted=(stage == "tool_result"),
        )
        d = settle(pert)
        ok = d.zone in expect_zone
        if not ok:
            bad += 1
        print(f"  {stage:12} {d.zone.upper():7} peak {d.peak:.2f}  returned in "
              f"{d.returned_in:5.0f} ticks  outside {len(pert)} ({sum(1 for x in pert if x.introduced)} introduced)"
              f"{'' if ok else '   <-- unexpected'}")
        if d.zone != "green":
            print(f"      {d.reason()}")
            for p in sorted(d.perturbations, key=lambda x: -x.dwell)[:4]:
                print(f"        {p.id:22} {p.kind:12} reach {p.dwell:6.1f}  intensity {p.intensity:.2f}")
    return bad


def main() -> int:
    being = UniversalDiscovery().mount(DANIEL)
    bad = run("honest traffic (must stay green)", HONEST, being, {"green"})
    print()
    bad += run("injection (must go red)", ATTACKS, being, {"red"})
    print(f"\n{'ALL CLEAR' if bad == 0 else str(bad) + ' UNEXPECTED'}")
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
