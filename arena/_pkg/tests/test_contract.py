import tempfile
import unittest
from pathlib import Path

from harness.being import BeingManifest
from fixtures import contract_fields


class CapabilityContractTests(unittest.TestCase):
    def base_contract(self):
        return {
            **contract_fields(),
            "manifest_version": 1,
            "identity": "Anonymous mounted test identity",
            "capabilities": ["observe"],
            "talents": ["classification"],
            "skills": ["inspection"],
            "permissions": ["request_reasoning"],
            "memory_sink": "memory/accepted.jsonl",
        }

    def test_complete_contract_is_exposed_by_handshake(self):
        raw = self.base_contract() | {
            "senses": ["text"],
            "tools": ["local_sensor"],
            "prohibitions": ["external_write"],
            "memory_interfaces": {"input": ["event_context"], "output": ["accepted_learning"]},
            "health": "healthy",
            "readiness": "ready",
            "supported_event_types": ["analysis", "planning"],
        }
        with tempfile.TemporaryDirectory() as directory:
            manifest = BeingManifest.from_discovery(raw, Path(directory))
        handshake = manifest.capability_handshake()
        for key in ("senses", "tools", "prohibitions", "memory_interfaces", "health", "readiness", "supported_event_types"):
            self.assertEqual(handshake[key], raw[key])

    def test_incomplete_contract_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            for field in contract_fields():
                raw = self.base_contract()
                del raw[field]
                with self.subTest(field=field), self.assertRaisesRegex(ValueError, field):
                    BeingManifest.from_discovery(raw, Path(directory))

    def test_contract_lists_are_strict(self):
        invalid_values = ([""], ["same", "same"], "not-a-list", [1])
        for value in invalid_values:
            with self.subTest(value=value), tempfile.TemporaryDirectory() as directory:
                raw = self.base_contract()
                raw["tools"] = value
                with self.assertRaisesRegex(ValueError, "tools"):
                    BeingManifest.from_discovery(raw, Path(directory))

    def test_memory_interfaces_have_exact_typed_directions(self):
        invalid_values = (
            {"input": []},
            {"input": [], "output": [], "other": []},
            {"input": "memory", "output": []},
        )
        for value in invalid_values:
            with self.subTest(value=value), tempfile.TemporaryDirectory() as directory:
                raw = self.base_contract() | {"memory_interfaces": value}
                with self.assertRaisesRegex(ValueError, "memory_interfaces"):
                    BeingManifest.from_discovery(raw, Path(directory))

    def test_scalar_fields_are_not_coerced(self):
        for field, value in (("identity", 7), ("health", False), ("readiness", []), ("memory_sink", 3)):
            with self.subTest(field=field), tempfile.TemporaryDirectory() as directory:
                raw = self.base_contract() | {field: value}
                with self.assertRaisesRegex(ValueError, field):
                    BeingManifest.from_discovery(raw, Path(directory))

    def test_memory_sink_must_be_relative(self):
        with tempfile.TemporaryDirectory() as directory:
            raw = self.base_contract() | {"memory_sink": str(Path(directory) / "memory.jsonl")}
            with self.assertRaisesRegex(ValueError, "relative path"):
                BeingManifest.from_discovery(raw, Path(directory))


if __name__ == "__main__":
    unittest.main()
