# Deployment and verification

## Run without installation

Use Python 3.11+ from the extracted project directory:

```bash
python3 -m unittest discover -s tests -v
python3 -m harness.cli --help
python3 -m harness.service --help
```

Optional installation into an isolated virtual environment:

```bash
python3 -m venv .venv
. .venv/bin/activate
python -m pip install .
universal-harness --help
```

The build requires setuptools; runtime requires only the Python standard library.
No live provider credential is required for the tests. The transport test starts
its own loopback HTTP endpoint; it is not proof of external provider integration.

## Local service boundary

```bash
python3 -m harness.service --host 127.0.0.1 --port 8765
```

The service is preview-only. No answer is accepted or written to memory over HTTP.
It retains mounted manifests until explicit unmount, not event history. Responses
have Cache-Control: no-store. Unexpected errors omit exception text.

Do not bind to 0.0.0.0, a LAN address or a public address. There is no caller
authentication, tenant separation, origin protection or mount-root allowlist.
Loopback alone does not protect against all hostile local processes or browsers.
Run under a dedicated unprivileged account with OS-level filesystem confinement.
A reverse proxy alone does not supply those missing protections.

## Production gate

Read AUDIT.md. This release implements spawn-based process isolation for
serializable production providers and POSIX process-tree termination, but not
hardware RAM erasure. Custom adapters used by multithreaded hosts must be
spawn-serializable. It has not been connected to the actual being. Do not
advertise complete zero-retention compliance.
Real decision/memory callbacks must be supplied by the being, and external side
effects require transactional adapter semantics if they must be reversible.

For remote providers use a verified HTTPS endpoint, configure the API key securely
in the process environment, and inspect provider retention terms independently.
Never put keys into requests, contracts, source code or shared shell history.
For local inference configure HARNESS_LOCAL_LLM_URL and use --provider local.

## Acceptance checklist

1. Run all tests on the deployment Python version.
2. Validate the actual being's complete explicit contract.
3. Confirm preview events neither accept nor write learning.
4. Integrate and test the being's own decision and memory callbacks.
5. Exercise rejection, modification, provider failure, timeout and live revocation.
6. Verify identity/executable bytes remain unchanged and no cross-being context is disclosed.
7. Verify host isolation, model endpoint, all fallback destinations and retention policy.
8. Keep the service local; do not deploy as an authenticated multi-user API.
