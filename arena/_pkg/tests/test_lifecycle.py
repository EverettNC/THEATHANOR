import tempfile
import threading
import time
import unittest
from pathlib import Path

from harness.lifecycle import (
    EventCancelled,
    EventState,
    EventTimedOut,
    InvalidTransition,
    Lifecycle,
    MountState,
)


class LifecycleTests(unittest.TestCase):
    def test_mount_event_success_cleanup_and_unmount(self):
        with tempfile.TemporaryDirectory() as root:
            lifecycle = Lifecycle(temp_root=root)
            target = object()
            lifecycle.mount(target)
            self.assertIs(lifecycle.mounted_target, target)
            self.assertEqual(lifecycle.mount_state, MountState.MOUNTED)
            with lifecycle.event() as event:
                path = event.directory
                (path / "private.json").write_text("secret", encoding="utf-8")
                self.assertEqual(event.run(lambda: 42), 42)
            self.assertFalse(path.exists())
            self.assertEqual(lifecycle.event_state, EventState.SUCCEEDED)
            lifecycle.unmount()
            self.assertEqual(lifecycle.mount_state, MountState.UNMOUNTED)
            self.assertIsNone(lifecycle.mounted_target)

    def test_failure_purges_event_state_and_preserves_exception(self):
        lifecycle = Lifecycle()
        lifecycle.mount(object())
        path = None
        with self.assertRaisesRegex(ValueError, "provider failed"):
            with lifecycle.event() as event:
                path = event.directory
                event.run(lambda: (_ for _ in ()).throw(ValueError("provider failed")))
        self.assertIsNotNone(path)
        self.assertFalse(path.exists())
        self.assertEqual(lifecycle.event_state, EventState.FAILED)

    def test_external_cancellation_interrupts_and_cleans_up(self):
        lifecycle = Lifecycle()
        lifecycle.mount(object())
        entered = threading.Event()

        def cancel_soon():
            entered.wait(1)
            lifecycle.cancel("owner revoked permission")

        thread = threading.Thread(target=cancel_soon)
        thread.start()
        path = None
        with self.assertRaisesRegex(EventCancelled, "owner revoked permission"):
            with lifecycle.event() as event:
                path = event.directory

                def work(current):
                    entered.set()
                    while True:
                        current.checkpoint()
                        time.sleep(0.005)

                event.run(work)
        thread.join(1)
        self.assertFalse(path.exists())
        self.assertEqual(lifecycle.event_state, EventState.CANCELLED)

    def test_timeout_is_enforced_and_state_is_purged(self):
        lifecycle = Lifecycle()
        lifecycle.mount(object())
        started = time.monotonic()
        path = None
        with self.assertRaises(EventTimedOut):
            with lifecycle.event(timeout=0.03) as event:
                path = event.directory
                event.run(lambda: time.sleep(1))
        self.assertLess(time.monotonic() - started, 0.5)
        self.assertFalse(path.exists())
        self.assertEqual(lifecycle.event_state, EventState.TIMED_OUT)

    def test_unmount_cancels_open_event_and_is_idempotent(self):
        lifecycle = Lifecycle()
        lifecycle.mount(object())
        event = lifecycle.open_event()
        path = event.directory
        lifecycle.unmount()
        lifecycle.unmount()
        self.assertTrue(event.cancelled)
        self.assertFalse(path.exists())
        self.assertEqual(lifecycle.mount_state, MountState.UNMOUNTED)
        self.assertEqual(lifecycle.event_state, EventState.CANCELLED)

    def test_invalid_transitions_fail_closed(self):
        lifecycle = Lifecycle()
        with self.assertRaises(InvalidTransition):
            lifecycle.open_event()
        lifecycle.mount(object())
        first = lifecycle.open_event()
        with self.assertRaises(InvalidTransition):
            lifecycle.open_event()
        first.close()


if __name__ == "__main__":
    unittest.main()
