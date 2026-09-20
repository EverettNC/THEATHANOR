import json
import tempfile
import unittest
from pathlib import Path

from harness.being import BeingManifest
from harness.core import Harness
from harness.discovery import DiscoveryError, UniversalDiscovery
from fixtures import contract_fields, owner_callbacks
from harness.providers import MockProvider
from harness.pipeline import BafflePolicy, BaffleViolation


class HarnessTests(unittest.TestCase):
    def make_being(self, root: Path) -> BeingManifest:
        manifest = root / "being.json"
        manifest.write_text(json.dumps({
            **contract_fields(),
            "manifest_version": 1,
            "being_id": "test-being",
            "name": "Test Being",
            "identity": "Sovereign test being",
            "capabilities": ["observe"],
            "talents": ["testing"],
            "skills": ["inspection"],
            "permissions": ["request_reasoning"],
            "memory_sink": "memory.jsonl",
        }), encoding="utf-8")
        return BeingManifest.load(manifest)

    def test_handshake_discovers_declared_capabilities(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory))
            self.assertEqual(being.capability_handshake()["capabilities"], ["observe"])

    def test_accepted_result_belongs_to_being_and_event_is_purged(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory))
            result = Harness(MockProvider()).run_event(being, "Inspect", "mock-brain", **owner_callbacks(being))
            self.assertTrue(result.event_state_purged)
            records = being.memory_sink.read_text(encoding="utf-8").splitlines()
            self.assertEqual(len(records), 1)
            self.assertEqual(json.loads(records[0])["event_id"], result.event_id)

    def test_rejected_result_is_not_persisted(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory))
            result = Harness(MockProvider()).run_event(being, "Inspect", "mock-brain", accept=False)
            self.assertFalse(result.accepted_by_being)
            self.assertFalse(being.memory_sink.exists())

    def test_upward_baffle_blocks_undeclared_field(self):
        with self.assertRaises(BaffleViolation):
            BafflePolicy().upward({"request": "allowed", "secret_key": "blocked"})

    def test_downward_baffle_blocks_authority_claim(self):
        with self.assertRaises(BaffleViolation):
            BafflePolicy().downward({"reasoning": "allowed", "being_identity": "blocked"})

    def test_two_beings_keep_separate_memory(self):
        with tempfile.TemporaryDirectory() as first, tempfile.TemporaryDirectory() as second:
            one = self.make_being(Path(first))
            two = self.make_being(Path(second))
            harness = Harness(MockProvider())
            harness.run_event(one, "First event", "mock-brain", **owner_callbacks(one))
            harness.run_event(two, "Second event", "mock-brain", **owner_callbacks(two))
            self.assertIn("First event", one.memory_sink.read_text(encoding="utf-8"))
            self.assertNotIn("Second event", one.memory_sink.read_text(encoding="utf-8"))
            self.assertIn("Second event", two.memory_sink.read_text(encoding="utf-8"))

    def test_universal_mount_discovers_contract_without_catalog(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "being.json"
            being = self.make_being(root)
            source.rename(root / "harness.json")
            discovered = UniversalDiscovery().mount(root)
            self.assertEqual(discovered.being_id, being.being_id)

    def test_source_probe_detects_programming_but_invents_no_capability(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "main.py").write_text("print('hello')", encoding="utf-8")
            with self.assertRaises(DiscoveryError):
                UniversalDiscovery().mount(root)

    def test_contract_requires_instance_id(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "harness.json").write_text(json.dumps({
                "manifest_version": 1,
                "identity": "Self-declared identity",
                "capabilities": [], "talents": [], "skills": [], "permissions": [],
                "memory_sink": "memory.jsonl",
            }), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "being_id"):
                UniversalDiscovery().mount(root)

    def test_memory_sink_cannot_escape_mounted_being(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = self.make_being(root)
            raw = json.loads((root / "being.json").read_text(encoding="utf-8"))
            raw["memory_sink"] = "../outside.jsonl"
            (root / "harness.json").write_text(json.dumps(raw), encoding="utf-8")
            with self.assertRaises(ValueError):
                UniversalDiscovery().mount(root)


if __name__ == "__main__":
    unittest.main()
