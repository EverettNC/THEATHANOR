"""v0.2 authority and disclosure regression tests independent of legacy expectations."""
import json
import math
import multiprocessing
import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from dataclasses import replace
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

from harness.being import BeingManifest
from harness.control import ControlChannel
from harness.core import Harness
from harness.decision import BeingDecision
from harness.lifecycle import CleanupError, EventCancelled, EventTimedOut, Lifecycle
from harness.pipeline import BaffleViolation, CrossBeingIsolationPolicy, EventContext
from harness.providers import MockProvider, OpenAICompatibleProvider
from harness.service import HarnessService, ServiceError
from fixtures import contract_fields, owner_callbacks


class Regressions(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.raw = dict(contract_fields(), manifest_version=1, identity="private identity",
                        capabilities=["observe"], talents=[], skills=[],
                        permissions=["request_reasoning"], memory_sink="memory.jsonl")
        (self.root / "harness.json").write_text(json.dumps(self.raw))
        self.being = BeingManifest.from_discovery(self.raw, self.root)

    def test_default_does_not_accept_or_write(self):
        result = Harness(MockProvider()).run_event(self.being, "question", "mock")
        self.assertFalse(result.accepted_by_being)
        self.assertFalse(self.being.memory_sink.exists())

    def test_returned_receipt_cannot_bypass_downward_baffle(self):
        class Policy:
            def upward(self, payload, context): return payload
            def downward(self, payload, context): return dict(payload, reasoning="filtered answer")
        result = Harness(MockProvider(), Policy()).run_event(self.being, "q", "m")
        self.assertEqual(result.response, "filtered answer")

    def test_noncallable_decision_is_not_silently_ignored(self):
        with self.assertRaises(TypeError):
            Harness(MockProvider()).run_event(self.being, "q", "m", decide=False)

    def test_cleanup_failure_can_be_retried_and_cannot_claim_closed(self):
        lifecycle = Lifecycle()
        lifecycle.mount(self.being)
        event = lifecycle.open_event()
        try:
            with patch("harness.lifecycle.shutil.rmtree", side_effect=OSError("busy")):
                with self.assertRaises(CleanupError):
                    event.close()
            self.assertIs(lifecycle.active_event, event)
            self.assertTrue(event.directory.exists())
            event.close()
            self.assertFalse(event.directory.exists())
            self.assertIsNone(lifecycle.active_event)
        finally:
            lifecycle.unmount()

    def test_worker_cannot_return_success_after_cancelling_its_event(self):
        lifecycle = Lifecycle()
        with lifecycle.mounted(self.being), lifecycle.event() as event:
            def operation(current):
                current.cancel("cancelled before return")
                return "must not succeed"
            with self.assertRaises(EventCancelled):
                event.run(operation)

    def test_accept_flag_cannot_stand_in_for_being(self):
        for value in (True, "false", 1, None):
            with self.subTest(value=value), self.assertRaises(ValueError):
                Harness(MockProvider()).run_event(self.being, "q", "m", accept=value)

    def test_acceptance_without_memory_callback_does_not_write(self):
        result = Harness(MockProvider()).run_event(self.being, "q", "m", decide=lambda _: BeingDecision.accept())
        self.assertTrue(result.accepted_by_being)
        self.assertFalse(self.being.memory_sink.exists())

    def test_rejected_offer_never_calls_memory_callback(self):
        calls = []
        Harness(MockProvider()).run_event(self.being, "q", "m", decide=lambda _: BeingDecision.reject(),
                                          remember=lambda *args: calls.append(args))
        self.assertEqual(calls, [])

    def test_missing_or_prohibited_reasoning_permission_fails_before_provider(self):
        for being in (replace(self.being, permissions=()),
                      replace(self.being, prohibitions=("request_reasoning",))):
            with self.assertRaises(PermissionError):
                Harness(MockProvider()).run_event(being, "q", "m")

    def test_unsupported_event_type_is_rejected(self):
        with self.assertRaises(ValueError):
            Harness(MockProvider()).run_event(self.being, "q", "m", event_type="act")

    def test_unhealthy_or_unready_being_cannot_open_event(self):
        for being, message in (
            (replace(self.being, health="degraded"), "health gate"),
            (replace(self.being, readiness="not-ready"), "readiness gate"),
        ):
            with self.subTest(message=message), self.assertRaisesRegex(RuntimeError, message):
                Harness(MockProvider()).run_event(being, "q", "m")

    def test_memory_requires_declared_output_and_decision(self):
        with self.assertRaises(ValueError):
            Harness(MockProvider()).run_event(self.being, "q", "m", remember=lambda *args: None)
        being = replace(self.being, memory_interfaces=replace(self.being.memory_interfaces, output=()))
        with self.assertRaises(PermissionError):
            Harness(MockProvider()).run_event(being, "q", "m", **owner_callbacks(being))

    def test_model_is_told_who_the_being_is_but_never_its_permissions(self):
        call_log = self.root / "provider-calls.jsonl"
        class Provider:
            def reason(self, **kwargs):
                with call_log.open("a", encoding="utf-8") as stream:
                    stream.write(json.dumps(kwargs) + "\n")
                return "answer"
        harness = Harness(Provider())
        harness.run_event(self.being, "q", "m", recall=None)
        calls = [json.loads(line) for line in call_log.read_text(encoding="utf-8").splitlines()]
        self.assertIn("private identity", calls[-1]["system"])
        self.assertIn("observe", calls[-1]["system"])
        self.assertNotIn("request_reasoning", calls[-1]["system"])
        self.assertNotIn(self.being.being_id, calls[-1]["system"])
        harness.run_event(self.being, "q", "m", disclose=(), recall=None)
        calls = [json.loads(line) for line in call_log.read_text(encoding="utf-8").splitlines()]
        self.assertNotIn("private identity", calls[-1]["system"])

    def test_baffled_request_is_the_only_provider_request(self):
        call_log = self.root / "baffled-call.json"
        class Policy:
            def upward(self, payload, context): return {"request": "approved"}
            def downward(self, payload, context): return payload
        class Provider:
            def reason(self, **kwargs):
                call_log.write_text(json.dumps(kwargs), encoding="utf-8")
                return "answer"
        Harness(Provider(), Policy()).run_event(self.being, "unapproved", "m")
        call = json.loads(call_log.read_text(encoding="utf-8"))
        self.assertEqual(call["request"], "approved")
        self.assertNotIn("unapproved", call["system"])

    def test_credential_shaped_request_is_blocked(self):
        with self.assertRaises(BaffleViolation):
            Harness(MockProvider()).run_event(self.being, "api_key=do-not-send", "m")

    def test_nested_foreign_identity_is_blocked(self):
        with self.assertRaises(BaffleViolation):
            CrossBeingIsolationPolicy().apply(None, {"observations": [{"being_id": "other"}]},
                                              EventContext("e", self.being.being_id))

    def test_invalid_provider_output_is_rejected(self):
        class Provider:
            def reason(self, **kwargs): return {"command": "act"}
        with self.assertRaises(TypeError):
            Harness(Provider()).run_event(self.being, "q", "m", **owner_callbacks(self.being))
        self.assertFalse(self.being.memory_sink.exists())

    def test_invalid_decisions_are_rejected(self):
        with self.assertRaises(TypeError): BeingDecision("accept")
        with self.assertRaises(ValueError): BeingDecision.modify({"command": "act"})

    def test_service_rejects_acceptance_and_type_coercion(self):
        service = HarnessService()
        mount_id = service.mount(str(self.root))["mount_id"]
        for value in (True, "false", 0, None):
            with self.subTest(value=value), self.assertRaises(ServiceError):
                service.event(mount_id, "q", accept=value)
        self.assertFalse(self.being.memory_sink.exists())

    def test_contract_and_executable_identity_are_unchanged_by_provider_switch(self):
        executable = self.root / "being.py"
        executable.write_text("# externally owned identity\n")
        before = {p.name: p.read_bytes() for p in self.root.iterdir()}
        Harness(MockProvider()).run_event(self.being, "q", "model-a")
        Harness(MockProvider()).run_event(self.being, "q", "model-b")
        self.assertEqual(before, {p.name: p.read_bytes() for p in self.root.iterdir()})

    def test_nonfinite_deadlines_fail_closed_without_leftover_directories(self):
        root = self.root / "temporary"
        lifecycle = Lifecycle(temp_root=root)
        with lifecycle.mounted(self.being):
            for value in (math.nan, math.inf, -1, True, "1"):
                with self.subTest(value=value), self.assertRaises(ValueError):
                    lifecycle.open_event(timeout=value)
        self.assertEqual(list(root.iterdir()), [])

    def test_revocation_inside_decision_prevents_memory_callback(self):
        control = ControlChannel(permissions=self.being.permissions)
        calls = []
        def decide(offer):
            control.revoke_permission("request_reasoning")
            return BeingDecision.accept()
        with self.assertRaises(RuntimeError):
            Harness(MockProvider()).run_event(self.being, "q", "m", decide=decide,
                                              remember=lambda *args: calls.append(args), control=control)
        self.assertEqual(calls, [])

    def test_transactional_memory_prepares_then_commits_and_rolls_back_on_failure(self):
        class Transaction:
            def __init__(self): self.events = []
            def prepare(self, *values): self.events.append(("prepare", values)); return values
            def commit(self, token): self.events.append(("commit", token))
            def rollback(self, token): self.events.append(("rollback", token))

        transaction = Transaction()
        result = Harness(MockProvider()).run_event(
            self.being, "q", "m", decide=lambda _: BeingDecision.accept(), remember=transaction
        )
        self.assertTrue(result.accepted_by_being)
        self.assertEqual([name for name, _ in transaction.events], ["prepare", "commit"])

        class FailingTransaction(Transaction):
            def commit(self, token):
                super().commit(token)
                raise RuntimeError("commit failed")

        failing = FailingTransaction()
        with self.assertRaisesRegex(RuntimeError, "commit failed"):
            Harness(MockProvider()).run_event(
                self.being, "q", "m", decide=lambda _: BeingDecision.accept(), remember=failing
            )
        self.assertEqual([name for name, _ in failing.events], ["prepare", "commit", "rollback"])

    def test_timeout_late_answer_never_reaches_memory(self):
        calls = []
        class Provider:
            def reason(self, **kwargs):
                import time
                time.sleep(5)
                return "late"
        with self.assertRaises(EventTimedOut):
            Harness(Provider()).run_event(self.being, "q", "m", timeout=0.02,
                                          decide=lambda _: BeingDecision.accept(),
                                          remember=lambda *args: calls.append(args))
        self.assertEqual(calls, [])

    def test_timed_out_provider_cannot_recreate_purged_event_state(self):
        recreated = self.root / "late-recreation.txt"

        class Provider:
            def reason(provider_self, **kwargs):
                # A hostile provider attempts to outlive cancellation and write
                # after the parent has begun cleanup.
                time.sleep(0.25)
                recreated.write_text("late", encoding="utf-8")
                return "late"

        import time
        with self.assertRaises(EventTimedOut):
            Harness(Provider()).run_event(self.being, "q", "m", timeout=0.03)
        time.sleep(0.35)
        self.assertFalse(recreated.exists())

    def test_repeated_events_leave_no_cognition_processes_or_state_directories(self):
        created = []
        real_mkdtemp = tempfile.mkdtemp

        def tracked_mkdtemp(*args, **kwargs):
            path = Path(real_mkdtemp(*args, **kwargs))
            created.append(path)
            return str(path)

        with patch("harness.lifecycle.tempfile.mkdtemp", tracked_mkdtemp):
            for index in range(25):
                result = Harness(MockProvider()).run_event(self.being, f"q-{index}", "m")
                self.assertTrue(result.event_state_purged)
        self.assertTrue(created)
        self.assertTrue(all(not path.exists() for path in created))
        self.assertEqual(
            [child for child in multiprocessing.active_children() if child.name == "harness-cognition"], []
        )

    @unittest.skipUnless(hasattr(os, "killpg"), "requires POSIX process groups")
    def test_timeout_terminates_provider_process_tree(self):
        pid_file = self.root / "grandchild.pid"

        class TreeProvider:
            def reason(provider_self, **kwargs):
                child = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(30)"])
                pid_file.write_text(str(child.pid), encoding="utf-8")
                child.wait()
                return "late"

        with self.assertRaises(EventTimedOut):
            Harness(TreeProvider()).run_event(self.being, "q", "m", timeout=0.1)
        pid = int(pid_file.read_text(encoding="utf-8"))
        deadline = time.monotonic() + 2
        while time.monotonic() < deadline:
            stat = Path(f"/proc/{pid}/stat")
            if not stat.exists() or stat.read_text().split()[2] == "Z":
                break
            time.sleep(0.02)
        stat = Path(f"/proc/{pid}/stat")
        self.assertTrue(not stat.exists() or stat.read_text().split()[2] == "Z")

    def test_remote_compatible_transport_against_real_loopback_http(self):
        seen = []
        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                seen.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
                payload = json.dumps({"choices": [{"message": {"content": "transport verified"}}]}).encode()
                self.send_response(200)
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
            def log_message(self, *args): pass
        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with patch.dict(os.environ, {"HARNESS_LLM_URL": f"http://127.0.0.1:{server.server_port}/chat"}):
                result = Harness(OpenAICompatibleProvider(require_key=False, require_https=False)).run_event(self.being, "q", "m")
            self.assertEqual(result.response, "transport verified")
            self.assertFalse(seen[0]["store"])
            self.assertEqual(seen[0]["messages"][1]["content"], "q")
        finally:
            server.shutdown()
            server.server_close()
            thread.join(2)


if __name__ == "__main__": unittest.main()
