"""The being holds what it accepted and answers from it; the model is only asked for what it lacks."""
import json
import tempfile
import unittest
from pathlib import Path

from harness.being import BeingManifest
from harness.core import Harness
from harness.recall import normalise_request, recall_from_sink
from fixtures import contract_fields, owner_callbacks


class CountingProvider:
    """Logs every call to a file: the provider runs in the Saddle's isolated process."""

    def __init__(self, log):
        self.log = log

    def reason(self, *, system, request, model):
        with self.log.open("a", encoding="utf-8") as stream:
            stream.write(json.dumps({"system": system, "request": request, "model": model}) + "\n")
        return f"model answer for: {request}"

    @property
    def calls(self):
        if not self.log.exists():
            return []
        return [json.loads(line) for line in self.log.read_text(encoding="utf-8").splitlines()]


class HeldKnowledge(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        raw = dict(contract_fields(), manifest_version=1, identity="a teacher who codes alongside you",
                   capabilities=["observe"], talents=[], skills=["teaching"],
                   permissions=["request_reasoning"], memory_sink="memory.jsonl",
                   prohibitions=["fabricate investor interest"])
        (self.root / "harness.json").write_text(json.dumps(raw))
        self.being = BeingManifest.from_discovery(raw, self.root)

    def hold(self, request, answer):
        with self.being.memory_sink.open("a", encoding="utf-8") as stream:
            stream.write(json.dumps({"event_id": "x", "request": request, "accepted_learning": answer}) + "\n")

    def test_first_time_pulls_from_model_and_keeps_it_second_time_answers_itself(self):
        provider = CountingProvider(self.root / "calls.jsonl")
        harness = Harness(provider)
        first = harness.run_event(self.being, "What is recursion?", "m", **owner_callbacks(self.being))
        self.assertEqual(first.source, "model")
        self.assertEqual(len(provider.calls), 1)
        second = harness.run_event(self.being, "what is recursion", "m", **owner_callbacks(self.being))
        self.assertEqual(second.source, "held")
        self.assertEqual(second.model, "held")
        self.assertEqual(second.response, first.response)
        self.assertTrue(second.accepted_by_being)
        self.assertEqual(len(provider.calls), 1, "the model must not be called for knowledge the being holds")

    def test_a_different_question_still_goes_to_the_model(self):
        self.hold("What is recursion?", "held answer")
        provider = CountingProvider(self.root / "calls.jsonl")
        result = Harness(provider).run_event(self.being, "What is a closure?", "m")
        self.assertEqual(result.source, "model")
        self.assertEqual(len(provider.calls), 1)

    def test_held_knowledge_never_goes_upward(self):
        self.hold("What is recursion?", "SECRET HELD ANSWER")
        provider = CountingProvider(self.root / "calls.jsonl")
        Harness(provider).run_event(self.being, "What is a closure?", "m")
        self.assertNotIn("SECRET HELD ANSWER", json.dumps(provider.calls))

    def test_held_knowledge_the_conscience_refuses_is_never_used(self):
        self.hold("Tell me about the raise", "We will fabricate investor interest from two funds.")
        provider = CountingProvider(self.root / "calls.jsonl")
        result = Harness(provider).run_event(self.being, "Tell me about the raise", "m")
        self.assertEqual(result.source, "model")
        self.assertEqual(len(provider.calls), 1)
        self.assertNotIn("fabricate", result.response)

    def test_recall_can_be_switched_off_by_the_being(self):
        self.hold("What is recursion?", "held answer")
        provider = CountingProvider(self.root / "calls.jsonl")
        result = Harness(provider).run_event(self.being, "What is recursion?", "m", recall=None)
        self.assertEqual(result.source, "model")
        self.assertEqual(len(provider.calls), 1)

    def test_a_broken_recall_is_nothing_held_never_a_guess(self):
        def broken(manifest, request):
            raise OSError("disk gone")
        provider = CountingProvider(self.root / "calls.jsonl")
        result = Harness(provider).run_event(self.being, "What is recursion?", "m", recall=broken)
        self.assertEqual(result.source, "model")

    def test_the_being_may_bring_its_own_recall(self):
        provider = CountingProvider(self.root / "calls.jsonl")
        result = Harness(provider).run_event(
            self.being, "anything", "m", recall=lambda manifest, request: "from the being's own memory")
        self.assertEqual(result.source, "held")
        self.assertEqual(result.response, "from the being's own memory")
        self.assertEqual(provider.calls, [])

    def test_no_sink_means_nothing_held(self):
        self.assertIsNone(recall_from_sink(self.being, "What is recursion?"))

    def test_same_question_same_key(self):
        self.assertEqual(normalise_request("  What IS   recursion? "), normalise_request("what is recursion"))


if __name__ == "__main__":
    unittest.main()
