# v0.6 addendum — 2026-09-18, the conscience seat

126 unittest cases pass under Python 3.11 (117 carried from v0.5, 9 new in
tests/test_conscience.py). The new seat is universal: it is built from the
being's declared prohibitions by default and accepts any being-owned engine
through the same call. Judged stages: request (before provider contact),
reasoning (before the offer), tool_result (before the model sees it). A refused
request raises ConscienceViolation; refused reasoning yields a rejected event
that the being's decision callback is never offered; the result carries
`refused_by_conscience`. `readiness_probe` lets the being answer health live.
Limits unchanged from v0.5: substring matching is deliberately broad and will
refuse innocent text that contains a prohibited phrase; a richer engine is the
being's to supply.

# v0.5 hardened-release audit — 2026-09-18

## Verdict

Functional first-release candidate implementing the directive's anonymous-target
acceptance scope. Provider/model cognition and approved tool calls run inside
revocable event boundaries; process work is terminated and reaped before cleanup.
This is NOT production certification and has NOT been validated against Everett's
actual being runtime. Passing tests do not certify universal compatibility.

## Verified in this environment

117 unittest cases passed under Python 3.12, including hostile late-writer,
process-tree termination, transactional rollback, and repeated-event leak
regressions. The late-writer test
regression that previously recreated purged event state after timeout.
Existing tests that expected automatic acceptance, synthesized contracts, or
automatic disclosure were updated to assert the intentionally stricter API.

| Requirement | Evidence / status |
| --- | --- |
| Same harness mounts two anonymous beings | Integration tests with distinct external contracts |
| Missing handshake fields fail closed | Mandatory fields checked individually; no derived instance identifier |
| Provider independence | Mock, local-compatible and remote-compatible adapters; local HTTP transport tested end to end |
| Explicit decision authority | No default acceptance; accept/reject/modify callback tests |
| Being-owned persistence | Only caller-supplied memory callback can write; harness file writer removed |
| Rejection does not persist | Callback invocation and filesystem assertions |
| Minimal disclosure | Request-only default; selected handshake fields opt in; raw-request bypass corrected |
| Permission boundary | request_reasoning required; matching prohibition blocks it; event type checked |
| Isolation | Distinct event IDs; no cross-event conversation store; nested foreign identity markers rejected |
| Cleanup | Provider subprocess is terminated/reaped before temporary-directory removal on success, failure, cancellation and timeout; hostile late recreation is tested |
| Identity survives removal/provider change | Contract and executable bytes unchanged in regression test |
| Remote credentials/text | Secret field checks plus conservative credential-shaped text detection; not comprehensive DLP |
| Live control | Revocation during decision prevents subsequent persistence; late timed-out provider output is rejected |
| Event-bound tools | Model tool requests require lifecycle authority, manifest declaration, permission, and absence of prohibition |
| Readiness | Unhealthy or unready declarations stop before provider contact |
| Destination control | Remote transport requires HTTPS; fallback cannot silently change location class |
| Output limits | Provider and tool results are bounded; secret-shaped tool results are blocked |
| Spawn-safe service | Serializable provider work uses fresh spawned processes; cancellation uses a process-visible file signal |
| Transactional memory | Prepare/authority-check/commit is supported; commit failure invokes rollback |
| Stress and tree cleanup | Repeated events leave no workers/directories; timeout kills provider descendants |

## Defects corrected from v0.1

1. Default acceptance and automatic harness-owned file append bypassed the being's decision.
2. The HTTP API coerced values such as the string "false" to true.
3. Missing fields, instance identity and passive scan results could silently become a mountable contract.
4. Full identity metadata was disclosed without event-specific selection.
5. The raw request bypassed any transformation applied by the upward baffles.
6. Reasoning could proceed without request_reasoning permission.
7. Provider output and modified decisions lacked strict string/type validation.
8. Nonfinite deadlines were accepted; nested cross-being markers were not checked.
9. Internal exception text was returned over HTTP. Unexpected errors are now generic.
10. The returned receipt could bypass downward filtering; it now contains only filtered reasoning.
11. Cleanup failures prematurely marked the event closed; failed cleanup can now be retried.
12. A cancelled operation could return success in a completion race; a final checkpoint now rejects it.

## Remaining limits — do not overclaim

- **Hardware-secure zeroization is not claimed.** Provider cognition is now
  process-isolated and reaped, but parent-side Python objects, exceptions,
  caller-held receipts, OS buffers and remote providers may retain data. Process
  exit is an isolation boundary, not a hardware secure-erasure guarantee.
- **Custom adapters must be spawn-serializable in multithreaded hosts.** Built-in
  production providers use fresh spawned workers. Non-serializable local closures
  may use POSIX fork only from the main thread; a service worker fails closed
  instead of performing an unsafe multithreaded fork.
- **External side effects are not universally reversible.** Process termination
  stops harness-owned computation but cannot retract a network request, undo a
  remote provider action, or reverse an external system commit. Real adapters
  still need transactional prepare/commit semantics.
- **No real being adapter supplied.** Actual decision logic, tools, memory stores,
  identity behavior and selected model must be connected and acceptance-tested.
- **Not a semantic prompt-injection firewall.** Field/type and known-pattern
  checks cannot reliably identify all private data or instructions inside prose.
  The owner must select disclosure content. Prohibitions other than the defined
  request_reasoning and declared tool checks require application-specific
  enforcement. Health and readiness gates trust the being's declarations rather
  than independently diagnosing it.
- **Provider retention remains external.** No live external service was tested.
  Cross-location fallback is blocked by default but provider-side storage and
  deletion remain outside the harness's control.
- **HTTP is trusted-local preview infrastructure only.** No authentication, mount
  confinement, tenant isolation, or robust browser-origin protection. Do not
  expose it on LAN/public interfaces or treat it as a multi-user service.
- **Trust is explicit.** Python callbacks, custom providers, policies and raw
  dataclass constructors are trusted extension points, not security sandboxes.
  Use validated discovery for external contracts. Integrity fingerprints are
  tamper checks, not identity authentication; optional HMAC relies on key trust.

## Next deployment gate

Supply the actual being runtime/adapter contract and the intended local or remote
model. Validate its real decisions, accepted-memory transaction, revocation,
identity preservation and retention requirements end to end before deployment.
The implementation can run preview events now without those production claims.
