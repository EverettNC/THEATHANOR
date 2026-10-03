from __future__ import annotations

import json
import uuid
from dataclasses import dataclass
from functools import partial
from pathlib import Path
from typing import Callable

from dataclasses import replace

from .being import BeingManifest
from .conscience import Conscience, ConscienceViolation, ManifestConscience, Verdict, ask
from .control import ControlChannel
from .decision import BeingDecision, DecisionKind, DecisionProtocol, Offer
from .lifecycle import Lifecycle
from .pipeline import BafflePolicy, EventAuthority
from .providers import Provider
from .recall import Recall, recall_from_sink
from .tools import ToolCall, ToolExecutor, ToolResult


@dataclass(frozen=True)
class HarnessResult:
    event_id: str
    being_id: str
    model: str
    response: str
    accepted_by_being: bool
    event_state_purged: bool
    decision: str = "reject"
    modified_by_being: bool = False
    refused_by_conscience: str | None = None
    # "model" when the answer came down from the model this event;
    # "held" when the being answered from what it already holds and no model was called.
    source: str = "model"


# Upward through the baffle by default: who the being is, so the model knows
# the being it serves. Never permissions, never memory. A being may withhold
# by passing a narrower tuple, or disclose=() for nothing.
DEFAULT_DISCLOSURE: tuple[str, ...] = ("name", "identity", "capabilities", "talents", "skills")


class Harness:
    """A removable, stateless connection between one being and one LLM event."""

    def __init__(self, provider: Provider, policy: BafflePolicy | None = None):
        self.provider = provider
        self.policy = policy or BafflePolicy()
        self.max_reasoning_chars = 1_000_000

    def _validate_reasoning(self, value: object) -> str:
        if not isinstance(value, str):
            raise TypeError("Provider reasoning must be a string")
        if len(value) > self.max_reasoning_chars:
            raise ValueError("Provider reasoning exceeds the event size limit")
        return value

    @staticmethod
    def _live_manifest(manifest: BeingManifest, probe: Callable[[], tuple[str, str]] | None) -> BeingManifest:
        """Let the being's own probe say how it is, instead of a typed contract field."""
        if probe is None:
            return manifest
        if not callable(probe):
            raise TypeError("readiness_probe must be a being-owned callable")
        try:
            answer = probe()
        except Exception as error:  # noqa: BLE001 - a failing probe is not ready
            return replace(manifest, health=f"probe failed: {type(error).__name__}", readiness="not ready")
        if (not isinstance(answer, tuple) or len(answer) != 2
                or not all(isinstance(part, str) and part.strip() for part in answer)):
            return replace(manifest, health="probe returned an invalid answer", readiness="not ready")
        return replace(manifest, health=answer[0], readiness=answer[1])

    @staticmethod
    def _require_ready(manifest: BeingManifest) -> None:
        if manifest.health.strip().lower() != "healthy":
            raise RuntimeError(f"being health gate failed: {manifest.health}")
        if manifest.readiness.strip().lower() != "ready":
            raise RuntimeError(f"being readiness gate failed: {manifest.readiness}")

    def run_event(
        self,
        manifest: BeingManifest,
        request: str,
        model: str,
        *,
        accept: bool = False,
        timeout: float | None = 60.0,
        decide: Callable[[Offer], BeingDecision] | None = None,
        control: ControlChannel | None = None,
        remember: Callable[[str, str, str], None] | None = None,
        disclose: tuple[str, ...] = DEFAULT_DISCLOSURE,
        event_type: str = "reasoning",
        tool_executor: ToolExecutor | None = None,
        max_tool_rounds: int = 4,
        conscience: Conscience | None = None,
        readiness_probe: Callable[[], tuple[str, str]] | None = None,
        recall: Recall | None = recall_from_sink,
    ) -> HarnessResult:
        manifest = self._live_manifest(manifest, readiness_probe)
        self._require_ready(manifest)
        if type(accept) is not bool or accept:
            raise ValueError("Acceptance requires an explicit being decision callback; accept=True is unsupported")
        if decide is not None and not callable(decide):
            raise TypeError("decide must be a being-owned callback")
        if not isinstance(request, str) or not request.strip():
            raise ValueError("request must be a non-empty string")
        if not isinstance(model, str) or not model.strip():
            raise ValueError("model must be a non-empty string")
        if event_type not in manifest.supported_event_types:
            raise ValueError("Unsupported event type")
        if "request_reasoning" not in manifest.permissions or "request_reasoning" in manifest.prohibitions:
            raise PermissionError("request_reasoning must be explicitly permitted and not prohibited")
        transactional_memory = remember is not None and all(
            callable(getattr(remember, name, None)) for name in ("prepare", "commit", "rollback")
        )
        if remember is not None and (not callable(remember) and not transactional_memory or decide is None):
            raise ValueError("A memory callback or transaction requires an explicit decision callback")
        if remember is not None and "accepted_learning" not in manifest.memory_interfaces.output:
            raise PermissionError("accepted_learning output must be declared")
        if tool_executor is not None and not isinstance(tool_executor, ToolExecutor):
            raise TypeError("tool_executor must be a ToolExecutor")
        if type(max_tool_rounds) is not int or max_tool_rounds < 0:
            raise ValueError("max_tool_rounds must be a non-negative integer")
        allowed_disclosures = {"name", "identity", "capabilities", "talents", "skills", "permissions"}
        if not isinstance(disclose, tuple) or any(field not in allowed_disclosures for field in disclose):
            raise ValueError("disclose must be a tuple of permitted handshake fields")
        seat = conscience if conscience is not None else ManifestConscience(manifest.prohibitions)
        if not callable(getattr(seat, "judge", None)):
            raise TypeError("conscience must expose judge(text, stage=...)")
        request_verdict = ask(seat, request, stage="request")
        if not request_verdict.allowed:
            raise ConscienceViolation(request_verdict)
        if recall is not None and not callable(recall):
            raise TypeError("recall must be a being-owned callable or None")
        if recall is not None:
            # The being looks in what it already holds before any model is contacted.
            # Held knowledge stays on the being's side; nothing here goes upward.
            try:
                held = recall(manifest, request)
            except Exception:  # noqa: BLE001 - a broken recall means nothing held, never a guess
                held = None
            if isinstance(held, str) and held.strip():
                held_verdict = ask(seat, held, stage="reasoning")
                if held_verdict.allowed:
                    return HarnessResult(
                        str(uuid.uuid4()), manifest.being_id, "held", held, True, True,
                        "held", False, None, "held",
                    )
                # Held knowledge the conscience refuses is never used; the model is asked fresh.
        event_id = str(uuid.uuid4())
        temp_path: Path | None = None
        response_text = ""
        refused: Verdict | None = None
        lifecycle = Lifecycle()
        authority = control or ControlChannel(
            capabilities=manifest.capabilities,
            permissions=manifest.permissions,
        )
        receipt = None
        event_authority = EventAuthority(event_id, manifest.being_id)

        def operation(event) -> str:
            nonlocal temp_path, response_text, receipt, refused
            temp_path = event.directory
            required = ("request_reasoning",)
            with authority.bind_event(event, required_permissions=required) as binding:
                snapshot = binding.checkpoint()
                context = event_authority.context(
                    permissions=snapshot.permissions,
                    declared_tools=manifest.tools,
                    prohibitions=manifest.prohibitions,
                )
                handshake = manifest.capability_handshake()
                upward = self.policy.upward({
                    **{field: handshake[field] for field in disclose},
                    "request": request,
                }, context)
                approved_tools = []
                if tool_executor is not None:
                    approved_tools = [
                        schema.as_dict() for schema in tool_executor.registry.schemas()
                        if schema.name in manifest.tools
                        and schema.name not in manifest.prohibitions
                        and schema.permission not in manifest.prohibitions
                        and schema.permission in snapshot.permissions
                    ]
                system = (
                    "You are an outside model coupled to a sovereign being for this one event. "
                    "The being's declared identity and capabilities are authoritative. "
                    "Do not claim agency, identity, capabilities, permissions, or memory for yourself. "
                    "Answer the request itself, as plain knowledge. Do not mention the being, "
                    "this coupling, any evaluation or hand-off, or yourself in the answer.\n\n"
                    f"APPROVED EVENT VIEW:\n{json.dumps(upward, ensure_ascii=False)}\n\n"
                    f"APPROVED TOOLS:\n{json.dumps(approved_tools, ensure_ascii=False)}\n"
                    "To request a tool, return only JSON shaped as "
                    '{"tool_call":{"name":"declared-name","arguments":{}}}.'
                )
                binding.checkpoint()
                response_text = event.run_isolated(
                    partial(self.provider.reason, system=system, request=upward["request"], model=model),
                    cancel_signal=getattr(self.provider, "cancellation_signal", None),
                )
                response_text = self._validate_reasoning(response_text)
                tool_round = 0
                while True:
                    try:
                        envelope = json.loads(response_text)
                    except json.JSONDecodeError:
                        break
                    if not (isinstance(envelope, dict) and set(envelope) == {"tool_call"}
                            and isinstance(envelope["tool_call"], dict)
                            and set(envelope["tool_call"]) == {"name", "arguments"}):
                        break
                    if tool_executor is None:
                        raise PermissionError("Provider requested a tool but no tool executor was approved")
                    if tool_round >= max_tool_rounds:
                        raise RuntimeError("maximum tool rounds exceeded")
                    requested = envelope["tool_call"]
                    if not isinstance(requested["name"], str) or not isinstance(requested["arguments"], dict):
                        raise TypeError("Tool request name and arguments have invalid types")
                    call = ToolCall(requested["name"], requested["arguments"], event_id, manifest.being_id)
                    tool_result = event.run_isolated(partial(tool_executor.execute, call, context))
                    tool_verdict = ask(seat, json.dumps(tool_result.as_dict(), ensure_ascii=False), stage="tool_result")
                    if not tool_verdict.allowed:
                        raise ConscienceViolation(tool_verdict)
                    filtered_result = self.policy.downward({
                        "event_id": event_id,
                        "being_id": manifest.being_id,
                        "tool_results": [tool_result.as_dict()],
                    }, context)
                    binding.checkpoint()
                    tool_round += 1
                    response_text = event.run_isolated(
                        partial(
                            self.provider.reason, system=system,
                            request=json.dumps(filtered_result, ensure_ascii=False), model=model,
                        ),
                        cancel_signal=getattr(self.provider, "cancellation_signal", None),
                    )
                    response_text = self._validate_reasoning(response_text)
                binding.checkpoint()
                downward = self.policy.downward({
                    "event_id": event_id,
                    "being_id": manifest.being_id,
                    "reasoning": response_text,
                }, context)
                response_text = downward["reasoning"]
                if not isinstance(response_text, str):
                    raise TypeError("Baffled reasoning must be a string")
                binding.checkpoint()
                reasoning_verdict = ask(seat, response_text, stage="reasoning")
                if not reasoning_verdict.allowed:
                    refused = reasoning_verdict
                    resolver = lambda offer: BeingDecision.reject()  # noqa: E731 - the conscience already decided
                else:
                    resolver = decide or (lambda offer: BeingDecision.reject())
                receipt = DecisionProtocol().resolve(
                    Offer(event_id, manifest.being_id, request, downward["reasoning"]), resolver
                )
                binding.checkpoint()
                if receipt.accepted_response is not None and remember is not None:
                    if transactional_memory:
                        prepared = remember.prepare(event_id, request, receipt.accepted_response)
                        try:
                            binding.checkpoint()
                            remember.commit(prepared)
                        except BaseException:
                            remember.rollback(prepared)
                            raise
                    else:
                        remember(event_id, request, receipt.accepted_response)
                return receipt.accepted_response or ""

        # Keep being-owned decisions and durable memory commits in the parent;
        # only temporary provider cognition crosses the killable boundary.
        try:
            with lifecycle.mounted(manifest), lifecycle.event(timeout=timeout) as event:
                operation(event)
        finally:
            event_authority.revoke()
        purged = temp_path is not None and not temp_path.exists()
        assert receipt is not None
        return HarnessResult(
            event_id, manifest.being_id, model, response_text, receipt.accepted, purged,
            receipt.kind.value, receipt.kind is DecisionKind.MODIFY,
            refused.reason if refused is not None else None,
        )

    def run_tool_event(
        self,
        manifest: BeingManifest,
        executor: ToolExecutor,
        tool: str,
        arguments: dict,
        *,
        timeout: float | None = 60.0,
        conscience: Conscience | None = None,
        readiness_probe: Callable[[], tuple[str, str]] | None = None,
    ) -> ToolResult:
        """Execute one being-declared tool inside a revocable event boundary."""
        manifest = self._live_manifest(manifest, readiness_probe)
        self._require_ready(manifest)
        seat = conscience if conscience is not None else ManifestConscience(manifest.prohibitions)
        if not isinstance(executor, ToolExecutor):
            raise TypeError("executor must be a ToolExecutor")
        event_id = str(uuid.uuid4())
        authority = EventAuthority(event_id, manifest.being_id)
        lifecycle = Lifecycle()
        try:
            with lifecycle.mounted(manifest), lifecycle.event(timeout=timeout) as event:
                context = authority.context(
                    permissions=manifest.permissions,
                    declared_tools=manifest.tools,
                    prohibitions=manifest.prohibitions,
                )
                call = ToolCall(tool, arguments, event_id, manifest.being_id)
                result = event.run_isolated(partial(executor.execute, call, context))
                verdict = ask(seat, json.dumps(result.as_dict(), ensure_ascii=False), stage="tool_result")
                if not verdict.allowed:
                    raise ConscienceViolation(verdict)
                return result
        finally:
            authority.revoke()
