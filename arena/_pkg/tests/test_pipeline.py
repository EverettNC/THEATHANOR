import unittest

from harness.pipeline import (BafflePipeline, BafflePolicy, BaffleViolation,
    CrossBeingIsolationPolicy, EventContext, EventLifetimePolicy,
    PermissionsPolicy, RelevanceScopePolicy, SecretsPolicy)


class PipelineTests(unittest.TestCase):
    def context(self, **changes):
        values = {"event_id": "event-1", "being_id": "being-1"}
        values.update(changes)
        return EventContext(**values)

    def test_pipeline_chains_policies_in_both_directions(self):
        pipeline = BafflePolicy().pipeline()
        context = self.context(permissions=frozenset({"receive_proposed_actions"}), scope=frozenset({"observations"}))
        self.assertEqual(pipeline.upward({"being_id": "being-1", "observations": ["rain"]}, context),
                         {"being_id": "being-1", "observations": ["rain"]})
        self.assertEqual(pipeline.downward({"proposed_actions": ["take umbrella"]}, context),
                         {"proposed_actions": ["take umbrella"]})

    def test_secret_policy_finds_nested_secret(self):
        with self.assertRaises(BaffleViolation):
            BafflePipeline((SecretsPolicy(),)).upward({"event_context": {"api_key": "nope"}}, self.context())

    def test_permission_policy_fails_closed(self):
        with self.assertRaisesRegex(BaffleViolation, "receive_tool_results"):
            BafflePipeline((PermissionsPolicy(),)).downward({"tool_results": []}, self.context())

    def test_relevance_scope_must_be_declared(self):
        with self.assertRaises(BaffleViolation):
            BafflePipeline((RelevanceScopePolicy(),)).upward({"relevant_experience": []}, self.context())

    def test_cross_being_context_is_rejected_in_either_direction(self):
        pipeline = BafflePipeline((CrossBeingIsolationPolicy(),))
        with self.assertRaises(BaffleViolation):
            pipeline.upward({"being_id": "being-2"}, self.context())
        with self.assertRaises(BaffleViolation):
            pipeline.downward({"destination_being_id": "being-2"}, self.context())

    def test_closed_and_foreign_events_are_rejected(self):
        pipeline = BafflePipeline((EventLifetimePolicy(),))
        with self.assertRaises(BaffleViolation):
            pipeline.upward({}, self.context(active=False))
        with self.assertRaises(BaffleViolation):
            pipeline.downward({"event_id": "event-2"}, self.context())


if __name__ == "__main__":
    unittest.main()
