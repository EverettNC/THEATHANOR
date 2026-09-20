"""End-to-end lifecycle tests using anonymous, externally mounted beings."""

from __future__ import annotations

import json
import tempfile
import unittest
from dataclasses import dataclass, field
from pathlib import Path
from unittest.mock import patch

from harness.core import Harness
from harness.decision import BeingDecision
from harness.discovery import UniversalDiscovery
from harness.integrity import seal
from fixtures import contract_fields, owner_callbacks


@dataclass
class RecordingProvider:
    calls: list[dict[str, str]] = field(default_factory=list)

    def reason(self, *, system: str, request: str, model: str) -> str:
        self.calls.append({"system": system, "request": request, "model": model})
        return f"offer:{request}"


@dataclass
class FailingProvider:
    error: Exception = field(default_factory=lambda: RuntimeError("provider unavailable"))

    def reason(self, *, system: str, request: str, model: str) -> str:
        raise self.error


TRACKED_PATHS: list[Path] = []
ORIGINAL_MKDTEMP = tempfile.mkdtemp


def tracked_mkdtemp(*, prefix: str, dir=None) -> str:
    path = Path(ORIGINAL_MKDTEMP(prefix=prefix, dir=dir))
    TRACKED_PATHS.append(path)
    return str(path)


class AnonymousTargetIntegrationTests(unittest.TestCase):
    def setUp(self) -> None:
        TRACKED_PATHS.clear()
        self.workspace = tempfile.TemporaryDirectory()
        root = Path(self.workspace.name)
        self.alpha_root = root / "target-a"
        self.beta_root = root / "target-b"
        self._write_contract(
            self.alpha_root,
            being_id="anonymous-a",
            capabilities=["observe"],
            skills=["classification"],
        )
        self._write_contract(
            self.beta_root,
            being_id="anonymous-b",
            capabilities=["navigate", "signal"],
            skills=["routing"],
        )

    def tearDown(self) -> None:
        self.workspace.cleanup()

    @staticmethod
    def _write_contract(root: Path, *, being_id: str, capabilities: list[str], skills: list[str]) -> None:
        root.mkdir()
        (root / "harness.json").write_text(json.dumps({
            **contract_fields(),
            "manifest_version": 1,
            "being_id": being_id,
            "name": "Anonymous fixture",
            "identity": "Anonymous sovereign test target",
            "capabilities": capabilities,
            "talents": [],
            "skills": skills,
            "permissions": ["request_reasoning"],
            "memory_sink": "accepted.jsonl",
        }), encoding="utf-8")

    def test_discovers_two_targets_through_the_same_universal_mount(self) -> None:
        discovery = UniversalDiscovery()

        alpha = discovery.mount(self.alpha_root)
        beta = discovery.mount(self.beta_root)

        self.assertEqual(alpha.being_id, "anonymous-a")
        self.assertEqual(alpha.capabilities, ("observe",))
        self.assertEqual(beta.being_id, "anonymous-b")
        self.assertEqual(beta.capabilities, ("navigate", "signal"))
        self.assertNotEqual(alpha.capabilities, beta.capabilities)

    def test_events_do_not_leak_context_or_memory_between_beings(self) -> None:
        alpha = UniversalDiscovery().mount(self.alpha_root)
        beta = UniversalDiscovery().mount(self.beta_root)
        call_log = Path(self.workspace.name) / "provider-calls.jsonl"
        class FileRecordingProvider:
            def reason(provider_self, *, system, request, model):
                with call_log.open("a", encoding="utf-8") as stream:
                    stream.write(json.dumps({"system": system, "request": request, "model": model}) + "\n")
                return f"offer:{request}"
        provider = FileRecordingProvider()
        harness = Harness(provider)

        alpha_result = harness.run_event(alpha, "alpha-only-context", "model-one", **owner_callbacks(alpha))
        beta_result = harness.run_event(beta, "beta-only-context", "model-two", **owner_callbacks(beta))

        calls = [json.loads(line) for line in call_log.read_text(encoding="utf-8").splitlines()]
        self.assertEqual(len(calls), 2)
        self.assertNotIn("anonymous-a", calls[0]["system"])
        self.assertIn("alpha-only-context", calls[0]["system"])
        self.assertNotIn("anonymous-b", calls[0]["system"])
        self.assertNotIn("beta-only-context", calls[0]["system"])
        self.assertNotIn("anonymous-b", calls[1]["system"])
        self.assertIn("beta-only-context", calls[1]["system"])
        self.assertNotIn("anonymous-a", calls[1]["system"])
        self.assertNotIn("alpha-only-context", calls[1]["system"])
        self.assertNotEqual(alpha_result.event_id, beta_result.event_id)
        self.assertIn("alpha-only-context", alpha.memory_sink.read_text(encoding="utf-8"))
        self.assertNotIn("beta-only-context", alpha.memory_sink.read_text(encoding="utf-8"))
        self.assertIn("beta-only-context", beta.memory_sink.read_text(encoding="utf-8"))
        self.assertNotIn("alpha-only-context", beta.memory_sink.read_text(encoding="utf-8"))

    def test_success_purges_event_files_and_accepts_only_to_being_sink(self) -> None:
        being = UniversalDiscovery().mount(self.alpha_root)

        with patch("harness.lifecycle.tempfile.mkdtemp", tracked_mkdtemp):
            result = Harness(RecordingProvider()).run_event(being, "retain this offer", "model", **owner_callbacks(being))

        self.assertTrue(result.accepted_by_being)
        self.assertTrue(result.event_state_purged)
        self.assertEqual(len(TRACKED_PATHS), 1)
        self.assertFalse(TRACKED_PATHS[0].exists())
        records = [json.loads(line) for line in being.memory_sink.read_text(encoding="utf-8").splitlines()]
        self.assertEqual(records, [{
            "event_id": result.event_id,
            "request": "retain this offer",
            "accepted_learning": "offer:retain this offer",
        }])

    def test_rejected_offer_is_purged_and_not_persisted(self) -> None:
        being = UniversalDiscovery().mount(self.alpha_root)

        with patch("harness.lifecycle.tempfile.mkdtemp", tracked_mkdtemp):
            result = Harness(RecordingProvider()).run_event(
                being, "discard this offer", "model", accept=False
            )

        self.assertFalse(result.accepted_by_being)
        self.assertTrue(result.event_state_purged)
        self.assertFalse(being.memory_sink.exists())
        self.assertEqual(len(TRACKED_PATHS), 1)
        self.assertFalse(TRACKED_PATHS[0].exists())

    def test_provider_failure_purges_event_state_and_writes_no_memory(self) -> None:
        being = UniversalDiscovery().mount(self.beta_root)

        with patch("harness.lifecycle.tempfile.mkdtemp", tracked_mkdtemp):
            with self.assertRaisesRegex(RuntimeError, "provider unavailable"):
                Harness(FailingProvider()).run_event(being, "failure-context", "model")

        self.assertFalse(being.memory_sink.exists())
        self.assertEqual(len(TRACKED_PATHS), 1)
        self.assertFalse(TRACKED_PATHS[0].exists())

    def test_being_can_modify_offer_before_owning_memory(self) -> None:
        being = UniversalDiscovery().mount(self.alpha_root)
        result = Harness(RecordingProvider()).run_event(
            being,
            "draft",
            "model",
            decide=lambda offer: BeingDecision.modify("being-approved revision"),
            remember=owner_callbacks(being)["remember"],
        )
        self.assertTrue(result.accepted_by_being)
        self.assertTrue(result.modified_by_being)
        self.assertEqual(result.decision, "modify")
        memory = being.memory_sink.read_text(encoding="utf-8")
        self.assertIn("being-approved revision", memory)
        self.assertNotIn("offer:draft", memory)

    def test_sealed_contract_is_verified_during_mount(self) -> None:
        root = Path(self.workspace.name) / "sealed-target"
        root.mkdir()
        payload = {
            **contract_fields(),
            "manifest_version": 1,
            "identity": "Sealed anonymous target",
            "capabilities": [], "talents": [], "skills": [], "permissions": [],
            "memory_sink": "memory.jsonl",
        }
        (root / "harness.json").write_text(json.dumps(seal(payload)), encoding="utf-8")
        mounted = UniversalDiscovery().mount(root)
        self.assertEqual(mounted.identity, "Sealed anonymous target")


if __name__ == "__main__":
    unittest.main()
