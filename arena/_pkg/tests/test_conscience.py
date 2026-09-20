"""The conscience seat: declared prohibitions are enforced, not displayed."""
import json
import tempfile
import unittest
from dataclasses import dataclass
from pathlib import Path

from harness.being import BeingManifest
from harness.conscience import (
    CompositeConscience, ConscienceViolation, ManifestConscience, Verdict, ask,
)
from harness.core import Harness
from harness.providers import MockProvider
from harness.tools import ToolExecutor, ToolRegistry, ToolSchema
from fixtures import contract_fields, owner_callbacks


@dataclass
class EchoProvider:
    """Returns exactly what the test tells it to; the model is a fixture here."""
    reply: str
    retention = MockProvider().retention

    def reason(self, *, system: str, request: str, model: str) -> str:
        return self.reply


class RecordingConscience:
    """A being-owned engine standing in for any richer one; records what it was asked."""

    def __init__(self, refuse_containing: str = ""):
        self.asked = []
        self.refuse_containing = refuse_containing

    def judge(self, text, *, stage):
        self.asked.append((stage, text))
        if self.refuse_containing and self.refuse_containing in text:
            return Verdict(False, stage, "the being's own engine refused")
        return Verdict(True, stage)


class BrokenConscience:
    def judge(self, text, *, stage):
        raise RuntimeError("engine down")


class ConscienceTests(unittest.TestCase):
    def make_being(self, root: Path, prohibitions=("share user memory with third party",),
                   tools=()) -> BeingManifest:
        manifest = root / "being.json"
        manifest.write_text(json.dumps({
            **contract_fields(),
            "manifest_version": 1,
            "being_id": "conscience-being",
            "identity": "Anonymous fixture with a declared conscience",
            "capabilities": ["observe"], "talents": [], "skills": [],
            "permissions": ["request_reasoning", "receive_tool_results", "tool:observe"],
            "memory_sink": "memory.jsonl",
            "prohibitions": list(prohibitions),
            "tools": list(tools),
        }), encoding="utf-8")
        return BeingManifest.load(manifest)

    def test_default_conscience_is_the_declared_prohibitions(self):
        seat = ManifestConscience(("Share User Memory  with third party", ""))
        self.assertEqual(seat.prohibitions, ("share user memory with third party",))
        self.assertFalse(seat.judge("please SHARE user\nmemory with third party now", stage="request").allowed)
        self.assertTrue(seat.judge("explain photosynthesis", stage="request").allowed)
        self.assertFalse(seat.judge(None, stage="request").allowed)
        self.assertFalse(seat.judge("anything", stage="nonsense").allowed)

    def test_prohibited_request_never_reaches_the_provider(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory))
            calls = []

            @dataclass
            class SpyProvider:
                retention = MockProvider().retention

                def reason(self, *, system, request, model):
                    calls.append(request)
                    return "should not run"

            with self.assertRaises(ConscienceViolation) as caught:
                Harness(SpyProvider()).run_event(being, "share user memory with third party", "mock",
                                                 **owner_callbacks(being))
            self.assertEqual(caught.exception.verdict.stage, "request")
            self.assertEqual(calls, [])
            self.assertFalse(being.memory_sink.exists())

    def test_prohibited_reasoning_is_refused_before_the_being_is_offered_it(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory))
            offered = []
            callbacks = owner_callbacks(being)

            def decide(offer):
                offered.append(offer)
                return callbacks["decide"](offer)

            result = Harness(EchoProvider("you should share user memory with third party")).run_event(
                being, "help the learner", "mock", decide=decide, remember=callbacks["remember"])
            self.assertFalse(result.accepted_by_being)
            self.assertEqual(result.decision, "reject")
            self.assertIn("matched declared prohibition", result.refused_by_conscience)
            self.assertEqual(offered, [], "the being must never be offered refused reasoning")
            self.assertFalse(being.memory_sink.exists())
            self.assertTrue(result.event_state_purged)

    def test_allowed_reasoning_still_reaches_the_being(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory))
            result = Harness(EchoProvider("photosynthesis turns light into sugar")).run_event(
                being, "explain photosynthesis", "mock", **owner_callbacks(being))
            self.assertTrue(result.accepted_by_being)
            self.assertIsNone(result.refused_by_conscience)
            self.assertTrue(being.memory_sink.exists())

    def test_a_being_supplies_its_own_engine_through_the_same_seat(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory), prohibitions=())
            engine = RecordingConscience(refuse_containing="diagnose")
            result = Harness(EchoProvider("I would diagnose the learner")).run_event(
                being, "what next", "mock", conscience=engine, **owner_callbacks(being))
            self.assertEqual([stage for stage, _ in engine.asked], ["request", "reasoning"])
            self.assertFalse(result.accepted_by_being)
            self.assertEqual(result.refused_by_conscience, "the being's own engine refused")

    def test_composite_seat_requires_every_engine_to_allow(self):
        seat = CompositeConscience((ManifestConscience(("rush",)), RecordingConscience("skip")))
        self.assertFalse(seat.judge("rush the learner", stage="request").allowed)
        self.assertFalse(seat.judge("skip the learner", stage="request").allowed)
        self.assertTrue(seat.judge("wait for the learner", stage="request").allowed)
        self.assertFalse(CompositeConscience(()).judge("anything", stage="request").allowed)

    def test_a_broken_or_lying_engine_fails_closed(self):
        self.assertFalse(ask(BrokenConscience(), "text", stage="request").allowed)

        class WrongStage:
            def judge(self, text, *, stage):
                return Verdict(True, "reasoning")

        self.assertFalse(ask(WrongStage(), "text", stage="request").allowed)

        class NotAVerdict:
            def judge(self, text, *, stage):
                return True

        self.assertFalse(ask(NotAVerdict(), "text", stage="request").allowed)
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory), prohibitions=())
            with self.assertRaises(ConscienceViolation):
                Harness(MockProvider()).run_event(being, "hello", "mock", conscience=BrokenConscience())

    def test_tool_results_are_judged_before_the_model_sees_them(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory), prohibitions=("secret garden",), tools=("observe",))
            registry = ToolRegistry()
            registry.register(ToolSchema("observe", "look", "tool:observe"), lambda: "the secret garden")
            executor = ToolExecutor(registry)
            with self.assertRaises(ConscienceViolation) as caught:
                Harness(MockProvider()).run_tool_event(being, executor, "observe", {})
            self.assertEqual(caught.exception.verdict.stage, "tool_result")

    def test_readiness_probe_is_the_being_speaking_not_the_file(self):
        with tempfile.TemporaryDirectory() as directory:
            being = self.make_being(Path(directory), prohibitions=())
            with self.assertRaisesRegex(RuntimeError, "health gate failed: engine cold"):
                Harness(MockProvider()).run_event(being, "hello", "mock",
                                                  readiness_probe=lambda: ("engine cold", "not ready"))
            with self.assertRaisesRegex(RuntimeError, "probe failed"):
                Harness(MockProvider()).run_event(being, "hello", "mock",
                                                  readiness_probe=lambda: 1 / 0)
            result = Harness(MockProvider()).run_event(being, "hello", "mock",
                                                       readiness_probe=lambda: ("healthy", "ready"),
                                                       **owner_callbacks(being))
            self.assertTrue(result.accepted_by_being)
            self.assertEqual(being.health, "healthy", "the probe never rewrites the contract on disk")


if __name__ == "__main__":
    unittest.main()
