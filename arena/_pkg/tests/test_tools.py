import unittest
import tempfile
from dataclasses import replace
from pathlib import Path

from harness.being import BeingManifest, MemoryInterfaces
from harness.core import Harness
from harness.pipeline import EventAuthority, EventContext
from harness.providers import MockProvider
from harness.decision import BeingDecision
from harness.tools import ToolCall, ToolExecutor, ToolRegistry, ToolSchema, ToolViolation


class ToolTests(unittest.TestCase):
    def setUp(self):
        self.registry = ToolRegistry()
        self.schema = ToolSchema("observe", "Read one declared observation", "tool:observe",
                                 {"subject": {"type": "string"}}, frozenset({"subject"}))
        self.registry.register(self.schema, lambda subject: {"subject": subject})
        self.executor = ToolExecutor(self.registry)
        self.authority = EventAuthority("event-1", "being-1")
        self.context = self.authority.context(
            permissions={"tool:observe"}, declared_tools={"observe"}
        )

    def call(self, **changes):
        values = {"tool": "observe", "arguments": {"subject": "sky"},
                  "event_id": "event-1", "being_id": "being-1"}
        values.update(changes)
        return ToolCall(**values)

    def test_registered_declared_tool_returns_scoped_envelope(self):
        result = self.executor.execute(self.call(), self.context)
        self.assertTrue(result.ok)
        self.assertEqual(result.value, {"subject": "sky"})
        self.assertEqual((result.event_id, result.being_id), ("event-1", "being-1"))

    def test_unregistered_and_unpermitted_tools_fail_closed(self):
        with self.assertRaises(ToolViolation):
            self.executor.execute(self.call(tool="missing"), self.context)
        with self.assertRaisesRegex(ToolViolation, "permission denied"):
            self.executor.execute(self.call(), EventAuthority("event-1", "being-1").context(declared_tools={"observe"}))

    def test_argument_contract_rejects_missing_extra_and_wrong_type(self):
        for arguments in ({}, {"subject": "sky", "extra": 1}, {"subject": 3}):
            with self.subTest(arguments=arguments), self.assertRaises(ToolViolation):
                self.executor.execute(self.call(arguments=arguments), self.context)

    def test_event_and_being_isolation(self):
        with self.assertRaises(ToolViolation):
            self.executor.execute(self.call(event_id="event-2"), self.context)
        with self.assertRaises(ToolViolation):
            self.executor.execute(self.call(being_id="being-2"), self.context)
        self.authority.revoke()
        with self.assertRaises(ToolViolation):
            self.executor.execute(self.call(), self.context)

    def test_manifest_declaration_and_prohibition_are_enforced(self):
        undeclared = EventAuthority("event-1", "being-1").context(permissions={"tool:observe"})
        with self.assertRaisesRegex(ToolViolation, "not declared"):
            self.executor.execute(self.call(), undeclared)
        prohibited = EventAuthority("event-1", "being-1").context(
            permissions={"tool:observe"}, declared_tools={"observe"}, prohibitions={"observe"}
        )
        with self.assertRaisesRegex(ToolViolation, "prohibited"):
            self.executor.execute(self.call(), prohibited)

    def test_cancellation_checkpoint_wraps_execution(self):
        checkpoints = []
        self.executor.execute(self.call(), self.context, checkpoint=lambda: checkpoints.append(True))
        self.assertEqual(len(checkpoints), 2)
        with self.assertRaisesRegex(RuntimeError, "cancelled"):
            self.executor.execute(self.call(), self.context,
                                  checkpoint=lambda: (_ for _ in ()).throw(RuntimeError("cancelled")))

    def test_handler_failure_is_an_error_envelope(self):
        registry = ToolRegistry()
        registry.register(ToolSchema("fail", "fails", "tool:fail"),
                          lambda: (_ for _ in ()).throw(RuntimeError("broken")))
        result = ToolExecutor(registry).execute(
            ToolCall("fail", {}, "event-1", "being-1"),
            EventAuthority("event-1", "being-1").context(
                permissions={"tool:fail"}, declared_tools={"fail"}
            ),
        )
        self.assertFalse(result.ok)
        self.assertEqual(result.error, "tool handler failed: RuntimeError")

    def test_tool_result_limits_and_secret_baffle(self):
        registry = ToolRegistry()
        registry.register(ToolSchema("secret", "bad", "tool:secret"),
                          lambda: {"api_key": "must-not-cross"})
        context = EventAuthority("event-1", "being-1").context(
            permissions={"tool:secret"}, declared_tools={"secret"}
        )
        with self.assertRaises(ToolViolation):
            ToolExecutor(registry).execute(ToolCall("secret", {}, "event-1", "being-1"), context)

    def test_shell_tools_are_disabled_by_default(self):
        with self.assertRaisesRegex(ToolViolation, "shell tools are disabled"):
            ToolRegistry().register(ToolSchema("shell", "unsafe", "tool:shell", shell=True), lambda: None)

    def test_harness_tool_event_uses_manifest_and_revokes_event_authority(self):
        with tempfile.TemporaryDirectory() as root:
            being = BeingManifest(
                1, "being-1", "Fixture", "fixture", (), (), (), ("tool:observe",),
                Path(root) / "memory.jsonl", tools=("observe",),
                memory_interfaces=MemoryInterfaces(), health="healthy", readiness="ready",
                supported_event_types=("reasoning",),
            )
            result = Harness(MockProvider()).run_tool_event(
                being, self.executor, "observe", {"subject": "sky"}
            )
            self.assertTrue(result.ok)
            self.assertEqual(result.value, {"subject": "sky"})
            blocked = replace(being, prohibitions=("observe",))
            with self.assertRaisesRegex(RuntimeError, "prohibited"):
                Harness(MockProvider()).run_tool_event(
                    blocked, self.executor, "observe", {"subject": "sky"}
                )

    def test_reasoning_event_executes_only_approved_tool_request(self):
        class ToolCallingProvider:
            def reason(self, *, system, request, model):
                if "tool_results" not in request:
                    return '{"tool_call":{"name":"observe","arguments":{"subject":"sky"}}}'
                return "The observation was returned to the being."

        with tempfile.TemporaryDirectory() as root:
            being = BeingManifest(
                1, "being-1", "Fixture", "fixture", (), (), (),
                ("request_reasoning", "tool:observe", "receive_tool_results"),
                Path(root) / "memory.jsonl", tools=("observe",),
                memory_interfaces=MemoryInterfaces(), health="healthy", readiness="ready",
                supported_event_types=("reasoning",),
            )
            result = Harness(ToolCallingProvider()).run_event(
                being, "look", "model", tool_executor=self.executor,
                decide=lambda offer: BeingDecision.reject(),
            )
            self.assertEqual(result.response, "The observation was returned to the being.")


if __name__ == "__main__":
    unittest.main()
