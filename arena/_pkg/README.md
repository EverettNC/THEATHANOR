# Universal Harness v0.6 — the conscience seat

The being owns its identity, decisions, permissions, and memory. The harness
provides a removable connection to temporary LLM reasoning. This is tested alpha
software, not a production-certified or zero-retention system. See AUDIT.md.

Version 0.5 isolates temporary provider/model cognition in a per-event process.
Serializable production adapters use the spawn start method, avoiding inherited
multithreaded host state. POSIX process groups provide whole-tree termination.
Timeout or cancellation terminates and reaps that process before the event
directory is purged; being-owned decisions and durable memory commits remain in
the parent process.

Transactional memory adapters may implement `prepare`, `commit`, and `rollback`.
The harness prepares accepted learning, re-checks live authority, then commits;
commit failure invokes rollback. Legacy callable memory adapters remain supported.

Version 0.6 seats a conscience in every event. The default conscience is the
being's own declared `prohibitions`, enforced rather than displayed: a request
that names one is refused before any provider is contacted, reasoning that
names one is refused before the being is offered it, and a tool result that
names one never reaches the model. A being with a richer engine of its own
passes it as `conscience=`; the harness never learns that engine's name, and
`CompositeConscience` lets several seats sit together with the first refusal
winning. Every seat fails closed: a raised error, a wrong stage or a non-Verdict
answer is a refusal. `readiness_probe=` lets the being's own probe answer
`health` and `readiness` at mount time instead of a typed contract field; the
contract on disk is never rewritten.

Reasoning events now include an event-bound tool loop. A model tool request is
accepted only when the being declared the tool and permission, did not prohibit
either, and the lifecycle-issued event authority remains live. Tool results are
size-limited and pass disclosure baffles before returning to the model.

## Start here

Python 3.11+; no third-party runtime packages required. From this folder:

```bash
python3 -m unittest discover -s tests -v
python3 -m harness.cli --help
python3 -m harness.cli inspect /path/to/your-being
python3 -m harness.cli event /path/to/your-being --provider mock --request "Review this event"
```

The CLI and HTTP service return preview answers only. They do not accept answers
or write learning. A mock answer is a transport demonstration, not model cognition.
The included anonymous targets exist only in the test suite.

## Being-owned contract

The mounted directory must expose `harness.json` or `.harness.json`. All these
fields are mandatory; missing fields are named and mounting stops:

| Field | Type / meaning |
| --- | --- |
| manifest_version | Integer 1 |
| being_id | Nonempty, being-declared instance identifier |
| identity | Nonempty, being-declared identity |
| capabilities, talents, skills | Lists of distinct nonempty strings |
| permissions, prohibitions | Lists of distinct nonempty strings |
| senses, tools | Lists of distinct nonempty strings |
| memory_interfaces | Exactly `input` and `output`, each a list of distinct nonempty strings |
| health, readiness | Nonempty being-declared status strings |
| supported_event_types | List of distinct nonempty event names |
| memory_sink | Relative path confined to the mount; metadata only, never written by the harness |

`name` is optional; its display fallback is "Mounted Being", not an inferred identity.
For reasoning events declare `request_reasoning` in permissions and `reasoning`
in supported_event_types. A prohibition of `request_reasoning` overrides permission.
Passive surface probes remain available for inventory, but cannot authorize a mount.

## Integrate from the being's runtime

The following functions must be implemented and owned outside this package by
the actual being. Do not substitute automatic acceptance for its decision.

```python
from harness.core import Harness
from harness.discovery import UniversalDiscovery
from harness.providers import LocalProvider

manifest = UniversalDiscovery().mount(being_directory)
result = Harness(LocalProvider()).run_event(
    manifest,
    request=being_selected_request,
    model=being_selected_model,
    decide=being_decision_callback,       # Offer -> BeingDecision.accept/reject/modify
    remember=being_memory_callback,       # (event_id, request, accepted_response) -> None
    disclose=("capabilities", "skills"), # optional explicit disclosure; default is request only
    control=being_control_channel,        # optional ControlChannel
    conscience=being_conscience,          # optional; default is the manifest's prohibitions, enforced
    readiness_probe=being_probe,          # optional; () -> (health, readiness), the being speaking live
)
```

Declare `accepted_learning` in memory_interfaces.output to supply a memory
callback. Omitting that callback means no persistence, even after acceptance.
Omitting `decide` returns an unaccepted preview. The callback sees the complete
offer after the downward baffles; rejected results never reach `remember`.
Callbacks are trusted in-process integrations, not authenticated remote agents.

Identity, instance ID, and the rest of the handshake are not sent to the provider
by default. `disclose` may select name, identity, capabilities, talents, skills,
or permissions. The request itself is approved for disclosure by the caller.
Only the baffled request is used in the provider's user message.

## Providers

```bash
# Locally controlled, compatible inference server:
export HARNESS_LOCAL_LLM_URL="http://127.0.0.1:8000/v1/chat/completions"
python3 -m harness.cli event /path/to/your-being --provider local --model YOUR_MODEL --request "Review this event"

# Remote compatible server (configure HARNESS_LLM_KEY securely in the environment):
export HARNESS_LLM_URL="https://your-provider/v1/chat/completions"
python3 -m harness.cli event /path/to/your-being --provider openai-compatible --model YOUR_MODEL --request "Review this event"
```

The router supports explicitly configured fallback providers. By default it
refuses fallback to a different location class (for example local to remote);
that change requires explicit `allow_location_change=True`. Sending
`store: false` is not evidence of provider-side erasure. No external model service
was contacted during this release's tests.

## Local HTTP previews

```bash
python3 -m harness.service --host 127.0.0.1 --port 8765
```

POST `/mount` with `{"target":"/path/to/your-being"}`; use the returned mount_id
for GET/DELETE `/mounts/{mount_id}`, POST `/mounts/{mount_id}/event`, and POST
`/mounts/{mount_id}/cancel`. Event JSON contains request, optional provider and
model. `accept: true` and nonboolean accept values are rejected. There is no
HTTP persistence endpoint. See DEPLOYMENT.md before running the service.

## Migration from v0.1

- Complete the contract explicitly; identities and missing handshake fields are
  no longer synthesized to allow mounting.
- Replace `accept=True` with a being-owned decision callback. Defaults reject.
- Move memory writing into the being's own adapter and pass `remember` explicitly.
  The manifest's former `accept_learning` file writer has been removed.
- Select any needed handshake disclosures with `disclose`; they are no longer automatic.
- CLI/HTTP acceptance is removed until a proper being-owned decision protocol is integrated.

Core events no longer write prompts/responses to temporary files. Temporary
directories are cleaned after completion, failure, and cancellation. This does
not imply secure RAM erasure, deletion of provider logs, or interruption of an
already-running callback. See the audit for exact limits.
