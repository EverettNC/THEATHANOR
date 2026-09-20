from __future__ import annotations

import argparse
import json

from .being import BeingManifest
from .core import Harness
from .discovery import UniversalDiscovery
from .providers import LocalProvider, MockProvider, OpenAICompatibleProvider


def main() -> None:
    parser = argparse.ArgumentParser(prog="universal-harness")
    commands = parser.add_subparsers(dest="command", required=True)
    inspect = commands.add_parser("inspect", help="mount a target and perform universal discovery")
    inspect.add_argument("target")
    event = commands.add_parser("event", help="mount, run one event, purge, and unmount")
    event.add_argument("target")
    event.add_argument("--request", required=True)
    event.add_argument("--provider", choices=("mock", "local", "openai-compatible"), default="mock")
    event.add_argument("--model", default="temporary-reasoner")
    event.add_argument("--reject", action="store_true", help="being rejects result; persist nothing")
    args = parser.parse_args()
    being = UniversalDiscovery().mount(args.target)
    if args.command == "inspect":
        print(json.dumps(being.capability_handshake(), indent=2))
        return
    provider = {"mock": MockProvider, "local": LocalProvider,
                "openai-compatible": OpenAICompatibleProvider}[args.provider]()
    result = Harness(provider).run_event(being, args.request, args.model)
    print(json.dumps(result.__dict__, indent=2))


if __name__ == "__main__":
    main()
