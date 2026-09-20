import threading
import unittest

from harness.control import AuthorityRevoked, ControlCancelled, ControlChannel


class StubEvent:
    def __init__(self):
        self.cancelled = threading.Event()
        self.reason = None
        self.checkpoints = 0

    def cancel(self, reason):
        self.reason = reason
        self.cancelled.set()

    def checkpoint(self):
        self.checkpoints += 1


class ControlChannelTests(unittest.TestCase):
    def test_snapshots_are_immutable_revisioned_values(self):
        channel = ControlChannel(capabilities=["observe"], permissions=["reason"])
        before = channel.snapshot()
        after = channel.grant_capability("move")
        self.assertEqual(before.capabilities, frozenset({"observe"}))
        self.assertEqual(after.capabilities, frozenset({"observe", "move"}))
        self.assertEqual(after.revision, before.revision + 1)
        self.assertEqual(channel.grant_capability("move").revision, after.revision)
        with self.assertRaises(AttributeError):
            before.capabilities.add("other")

    def test_binding_checks_initial_authority(self):
        channel = ControlChannel(capabilities=["observe"])
        with self.assertRaises(AuthorityRevoked):
            channel.bind_event(StubEvent(), required_permissions=["act"])

    def test_revoke_only_cancels_events_depending_on_authority(self):
        channel = ControlChannel(capabilities=["observe", "move"])
        observer = StubEvent()
        mover = StubEvent()
        observer_binding = channel.bind_event(observer, required_capabilities=["observe"])
        mover_binding = channel.bind_event(mover, required_capabilities=["move"])
        snapshot = channel.revoke_capability("move")
        self.assertFalse(observer.cancelled.is_set())
        self.assertTrue(mover.cancelled.is_set())
        self.assertEqual(mover.reason, "capability revoked: move")
        self.assertNotIn("move", snapshot.capabilities)
        with self.assertRaises(AuthorityRevoked):
            mover_binding.checkpoint()
        observer_binding.checkpoint()

    def test_permission_can_be_granted_then_revoked_live(self):
        channel = ControlChannel()
        channel.grant_permission("tool.use")
        event = StubEvent()
        binding = channel.bind_event(event, required_permissions=["tool.use"])
        binding.require_permission("tool.use")
        channel.revoke_permission("tool.use")
        self.assertTrue(event.cancelled.is_set())
        with self.assertRaises(AuthorityRevoked):
            binding.require_permission("tool.use")

    def test_being_cancel_signal_reaches_all_bound_events(self):
        channel = ControlChannel(capabilities=["observe"])
        first, second = StubEvent(), StubEvent()
        first_binding = channel.bind_event(first)
        second_binding = channel.bind_event(second)
        result = channel.cancel("owner stopped event")
        self.assertTrue(result.cancelled)
        self.assertEqual(first.reason, "owner stopped event")
        self.assertEqual(second.reason, "owner stopped event")
        with self.assertRaisesRegex(ControlCancelled, "owner stopped event"):
            first_binding.checkpoint()
        second_binding.close()

    def test_closed_binding_receives_no_future_signal(self):
        channel = ControlChannel(capabilities=["observe"])
        event = StubEvent()
        binding = channel.bind_event(event, required_capabilities=["observe"])
        binding.close()
        binding.close()
        channel.revoke_capability("observe")
        self.assertFalse(event.cancelled.is_set())

    def test_thread_safe_concurrent_grants_have_exact_revision(self):
        channel = ControlChannel()
        threads = [
            threading.Thread(target=channel.grant_capability, args=(f"cap-{index}",))
            for index in range(20)
        ]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        snapshot = channel.snapshot()
        self.assertEqual(snapshot.revision, 20)
        self.assertEqual(len(snapshot.capabilities), 20)


if __name__ == "__main__":
    unittest.main()
