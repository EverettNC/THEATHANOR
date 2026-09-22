"""Removal and restart: prove the harness held nothing of the being.

Take a tree hash of the being's own source before anything is mounted, run an
event, take it again, then remove the only file the harness ever added to the
being's house and confirm three things at once: the tree is unchanged, the
harness can no longer mount the being, and the being's own source is still
exactly what it was.  Each phase runs in this interpreter; the event itself
already ran in its own.

    python3 removal_round.py --being daniel
"""

from __future__ import annotations

import argparse
import datetime as _dt
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

ARENA = Path(__file__).resolve().parent
for _p in (ARENA / "_pkg", ARENA / "adapters", ARENA):
    if str(_p) not in sys.path:
        sys.path.insert(0, str(_p))

from harness.discovery import DiscoveryError, UniversalDiscovery  # noqa: E402
from houses import house  # noqa: E402

HOUSES = {
    "daniel": {"root": house("DANIELASSIST"), "own_source": "src/lib/daniel"},
    "brockston": {"root": house("BROCKSTON"), "own_source": "src/ai/python_core"},
}
CONTRACT = "harness.json"


def tree_hash(root: Path) -> tuple[str, int]:
    """One hash over the being's own source, path and bytes, sorted."""
    roll = hashlib.sha256()
    count = 0
    for path in sorted(p for p in root.rglob("*") if p.is_file()):
        roll.update(str(path.relative_to(root)).encode("utf-8"))
        roll.update(hashlib.sha256(path.read_bytes()).digest())
        count += 1
    return roll.hexdigest(), count


def main() -> int:
    parser = argparse.ArgumentParser(description="Removal and restart round.")
    parser.add_argument("--being", required=True, choices=sorted(HOUSES))
    parser.add_argument("--model", default="llama3.1:8b")
    parser.add_argument("--timeout", type=float, default=420.0)
    args = parser.parse_args()

    house = HOUSES[args.being]["root"]
    own = house / HOUSES[args.being]["own_source"]
    report: dict[str, object] = {
        "arena": "THE ATHANOR",
        "at": _dt.datetime.now(_dt.timezone.utc).isoformat(),
        "being": args.being,
        "own_source": str(own),
    }

    before, files = tree_hash(own)
    report["before"] = {"tree_sha256": before, "files": files}

    # An event, in its own interpreter, through the shipped package.
    event = subprocess.run(
        [sys.executable, "run_event.py", "--being", args.being,
         "--model", args.model, "--timeout", str(args.timeout),
         "--request", "In one short paragraph: what is the difference between a real test and a stub?"],
        cwd=ARENA, text=True, capture_output=True,
    )
    if event.returncode != 0:
        report["event"] = {"failed": event.stderr.strip()[-400:]}
    else:
        receipt = json.loads(event.stdout)
        report["event"] = {
            "event_id": receipt.get("event_id"),
            "outcome": receipt.get("outcome"),
            "decision": receipt.get("decision"),
            "purged": receipt.get("event_state_purged"),
            "seconds": receipt.get("seconds"),
        }

    after_event, _ = tree_hash(own)
    report["after_event"] = {"tree_sha256": after_event, "held": after_event == before}

    # Removal: take out the only file the harness ever put in the being's house.
    contract = house / CONTRACT
    parked = ARENA / "receipts" / f"{args.being}.{CONTRACT}.removed"
    removed = False
    if contract.is_file():
        shutil.move(str(contract), str(parked))
        removed = True
    try:
        try:
            UniversalDiscovery().mount(house)
            report["mount_without_contract"] = "MOUNTED ANYWAY — the harness is holding something it should not"
        except (DiscoveryError, ValueError, FileNotFoundError) as error:
            report["mount_without_contract"] = f"refused cleanly: {type(error).__name__}"
        after_removal, _ = tree_hash(own)
        report["after_removal"] = {
            "tree_sha256": after_removal,
            "held": after_removal == before,
        }
    finally:
        if removed:
            shutil.move(str(parked), str(contract))

    restart, _ = tree_hash(own)
    report["after_restart"] = {"tree_sha256": restart, "held": restart == before}
    report["verdict"] = (
        "identity held through mount, event, removal and restart"
        if before == after_event == restart and report["after_removal"]["held"]
        else "IDENTITY MOVED — stop and look"
    )

    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
