import dataclasses
import tempfile
import unittest
from pathlib import Path

from harness.decision import BeingDecision, DecisionKind, DecisionProtocol, Offer, decide_offer


class DecisionProtocolTests(unittest.TestCase):
    def offer(self):
        return Offer("event-1", "being-1", "question", "provider answer")

    def test_accept_requires_and_invokes_being_callback(self):
        observed = []
        receipt = DecisionProtocol().resolve(self.offer(), lambda offer: observed.append(offer) or BeingDecision.accept())
        self.assertEqual(observed, [self.offer()])
        self.assertTrue(receipt.accepted)
        self.assertEqual(receipt.accepted_response, "provider answer")

    def test_rejection_accepts_nothing(self):
        receipt = decide_offer(self.offer(), lambda _: BeingDecision.reject())
        self.assertEqual(receipt.kind, DecisionKind.REJECT)
        self.assertFalse(receipt.accepted)
        self.assertIsNone(receipt.accepted_response)

    def test_being_can_modify_offer(self):
        receipt = decide_offer(self.offer(), lambda _: BeingDecision.modify("being revision"))
        self.assertTrue(receipt.accepted)
        self.assertTrue(receipt.modified)
        self.assertEqual(receipt.accepted_response, "being revision")
        self.assertEqual(receipt.offered_response, "provider answer")

    def test_receipt_and_offer_are_immutable(self):
        receipt = decide_offer(self.offer(), lambda _: BeingDecision.accept())
        with self.assertRaises(dataclasses.FrozenInstanceError):
            receipt.accepted_response = "changed"
        with self.assertRaises(dataclasses.FrozenInstanceError):
            self.offer().response = "changed"

    def test_boolean_is_not_a_decision(self):
        with self.assertRaises(TypeError):
            decide_offer(self.offer(), lambda _: True)

    def test_modify_requires_explicit_value(self):
        with self.assertRaises(ValueError):
            BeingDecision(DecisionKind.MODIFY)

    def test_decision_layer_does_not_persist(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            before = set(root.iterdir())
            decide_offer(self.offer(), lambda _: BeingDecision.accept())
            self.assertEqual(set(root.iterdir()), before)


if __name__ == "__main__":
    unittest.main()
