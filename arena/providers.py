"""Outer intelligences the Arena can hire, and the truth about each one.

A provider is not a feature of the harness; it is something the harness hires
for one event and then lets go.  What changes between them is not capability,
it is *retention*: where the request goes and who keeps it afterward.  That is
the field this module is really about.  The harness discloses it; it never
promises a provider's policy on the provider's behalf.

Keys are read from the environment and never printed, never logged, never put
in a receipt.  ``available()`` reports only whether a key is present.

    export NVIDIA_API_KEY=...        # NVIDIA NIM
    export GROQ_API_KEY=...          # Groq
    export ANTHROPIC_API_KEY=...     # Anthropic
    export OPENAI_API_KEY=...        # OpenAI
    export TOGETHER_API_KEY=...      # Together
"""

from __future__ import annotations

import json
import os
import re
import sys
import urllib.error
import time
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

ARENA = Path(__file__).resolve().parent
if str(ARENA / "_pkg") not in sys.path:
    sys.path.insert(0, str(ARENA / "_pkg"))

from harness.providers import OpenAICompatibleProvider, RetentionMetadata  # noqa: E402

LOCAL_RETENTION = RetentionMetadata(
    "local", "owner-controlled", "Ollama on 127.0.0.1; no request leaves the machine"
)


def _trust_store() -> None:
    """Point OpenSSL at a real CA bundle. Verification is never turned off.

    This machine's Python 3.13 reports no default cafile, which is what the
    python.org installer leaves behind until 'Install Certificates.command' is
    run. Rather than depend on that, the arena names a bundle explicitly.
    """
    import ssl

    if ssl.get_default_verify_paths().cafile:
        return
    try:
        import certifi
    except ImportError:  # noqa: BLE001 - nothing to point at; let the failure be honest
        return
    bundle = certifi.where()
    os.environ.setdefault("SSL_CERT_FILE", bundle)
    os.environ.setdefault("REQUESTS_CA_BUNDLE", bundle)


_trust_store()


def _remote(vendor: str, note: str) -> RetentionMetadata:
    """Honest by default. A remote provider retains unless it has proved otherwise."""
    return RetentionMetadata("remote", "provider-controlled", f"{vendor}: {note}")


@dataclass(frozen=True)
class RemoteSpec:
    key: str
    label: str
    key_env: str
    endpoint: str
    default_model: str
    retention: RetentionMetadata
    shape: str = "openai"
    console: str = ""


CATALOG: tuple[RemoteSpec, ...] = (
    RemoteSpec(
        key="nim",
        label="NVIDIA NIM",
        key_env="NVIDIA_API_KEY",
        endpoint="https://integrate.api.nvidia.com/v1/chat/completions",
        # Verified serving on this account 19 Sept 2026. Other ids in the
        # catalog 404 per-account; the Arena lists what the vendor actually
        # serves rather than trusting a hardcoded guess.
        default_model="openai/gpt-oss-20b",
        retention=_remote(
            "NVIDIA",
            "requests leave the machine to NVIDIA-hosted inference; retention is theirs to state",
        ),
        console="build.nvidia.com",
    ),
    RemoteSpec(
        key="groq",
        label="Groq",
        key_env="GROQ_API_KEY",
        endpoint="https://api.groq.com/openai/v1/chat/completions",
        default_model="llama-3.3-70b-versatile",
        retention=_remote("Groq", "requests leave the machine; retention is theirs to state"),
        console="console.groq.com",
    ),
    RemoteSpec(
        key="anthropic",
        label="Anthropic",
        key_env="ANTHROPIC_API_KEY",
        endpoint="https://api.anthropic.com/v1/messages",
        default_model="claude-sonnet-4-5",
        retention=_remote("Anthropic", "requests leave the machine; retention is theirs to state"),
        shape="anthropic",
        console="console.anthropic.com",
    ),
    RemoteSpec(
        key="openai",
        label="OpenAI",
        key_env="OPENAI_API_KEY",
        endpoint="https://api.openai.com/v1/chat/completions",
        default_model="gpt-4.1",
        retention=_remote("OpenAI", "requests leave the machine; retention is theirs to state"),
        console="platform.openai.com",
    ),
    RemoteSpec(
        key="together",
        label="Together",
        key_env="TOGETHER_API_KEY",
        endpoint="https://api.together.xyz/v1/chat/completions",
        default_model="meta-llama/Llama-3.3-70B-Instruct-Turbo",
        retention=_remote("Together", "requests leave the machine; retention is theirs to state"),
        console="api.together.ai",
    ),
)

BY_KEY = {spec.key: spec for spec in CATALOG}


def available() -> list[dict[str, object]]:
    """Which outer intelligences are reachable. Presence only — never a key value."""
    rows: list[dict[str, object]] = [
        {
            "key": "local",
            "label": "Ollama (this machine)",
            "ready": _ollama_up(),
            "key_env": None,
            "default_model": "llama3.1:8b",
            "retention": LOCAL_RETENTION.location + " · " + LOCAL_RETENTION.policy,
            "evidence": LOCAL_RETENTION.evidence,
        }
    ]
    for spec in CATALOG:
        rows.append(
            {
                "key": spec.key,
                "label": spec.label,
                "ready": bool(os.environ.get(spec.key_env, "").strip()),
                "key_env": spec.key_env,
                "default_model": spec.default_model,
                "retention": spec.retention.location + " · " + spec.retention.policy,
                "evidence": spec.retention.evidence,
                "console": spec.console,
            }
        )
    return rows


def _ollama_up() -> bool:
    try:
        with urllib.request.urlopen("http://127.0.0.1:11434/api/tags", timeout=3):
            return True
    except Exception:  # noqa: BLE001
        return False


@dataclass
class AnthropicProvider:
    """Anthropic's Messages API takes the system prompt as its own field, not a turn."""

    timeout: float = 180.0
    max_tokens: int = 2048
    endpoint: str = "https://api.anthropic.com/v1/messages"
    key_env: str = "ANTHROPIC_API_KEY"
    retention: RetentionMetadata = field(default_factory=lambda: BY_KEY["anthropic"].retention)

    def reason(self, *, system: str, request: str, model: str) -> str:
        key = os.environ.get(self.key_env, "").strip()
        if not key:
            raise RuntimeError(f"Set {self.key_env}")
        payload = json.dumps(
            {
                "model": model,
                "max_tokens": self.max_tokens,
                "system": system,
                "messages": [{"role": "user", "content": request}],
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            self.endpoint,
            data=payload,
            method="POST",
            headers={
                "content-type": "application/json",
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
            },
        )
        with urllib.request.urlopen(req, timeout=self.timeout) as response:
            body = json.loads(response.read().decode("utf-8"))
        parts = [b.get("text", "") for b in body.get("content", []) if b.get("type") == "text"]
        text = "".join(parts)
        if not text.strip():
            raise RuntimeError("the outer intelligence returned nothing")
        return text


def build(provider_key: str, *, timeout: float):
    """Hand back a provider and the model it defaults to. Nothing is cached."""
    if provider_key == "local":
        from run_event import OllamaProvider

        return OllamaProvider(timeout=timeout), "llama3.1:8b"

    spec = BY_KEY.get(provider_key)
    if spec is None:
        raise SystemExit(f"the arena knows no provider called {provider_key!r}")
    if not os.environ.get(spec.key_env, "").strip():
        raise SystemExit(f"{spec.label} needs {spec.key_env} in the environment")

    if spec.shape == "anthropic":
        return Explained(AnthropicProvider(timeout=timeout), spec.label), spec.default_model

    # The shipped package already speaks OpenAI-compatible, over HTTPS, store off.
    os.environ["ARENA_LLM_URL"] = spec.endpoint
    os.environ["ARENA_LLM_KEY"] = os.environ[spec.key_env]
    return (
        Explained(
            OpenAICompatibleProvider(
                endpoint_env="ARENA_LLM_URL",
                key_env="ARENA_LLM_KEY",
                timeout=timeout,
                retention=spec.retention,
            ),
            spec.label,
        ),
        spec.default_model,
    )


@dataclass
class Explained:
    """Wrap a provider so a vendor's refusal arrives with the vendor's own words.

    The shipped provider raises urllib's HTTPError, whose body is never read, so
    a receipt would say only '404: Not Found'. This does not patch the package —
    it stands in front of it and reads the body the vendor actually sent.
    """

    inner: object
    label: str = "provider"

    @property
    def retention(self) -> RetentionMetadata:
        return self.inner.retention  # type: ignore[attr-defined]

    def reason(self, *, system: str, request: str, model: str) -> str:
        # A vendor that says "overloaded" (503) or "slow down" (429) gets two more
        # tries with a short wait. Anything else fails at once, in the vendor's words.
        for wait in (4, 10, None):
            try:
                return self.inner.reason(system=system, request=request, model=model)  # type: ignore[attr-defined]
            except urllib.error.HTTPError as error:
                if error.code in (429, 503) and wait is not None:
                    time.sleep(wait)
                    continue
                self._explain(error, model)
        raise RuntimeError("unreachable")

    def _explain(self, error: urllib.error.HTTPError, model: str) -> None:
        try:
            body = error.read().decode("utf-8", errors="replace")[:600].strip()
        except Exception:  # noqa: BLE001
            body = ""
        # A vendor's error body can carry an account identifier. Receipts get
        # read and passed around; identifiers do not belong in them.
        body = re.sub(r"[A-Za-z0-9_\-]{24,}", "[redacted]", body)
        detail = f" — {self.label} said: {body}" if body else ""
        raise RuntimeError(f"HTTP {error.code} for model {model!r}{detail}") from None


def models(provider_key: str) -> list[str]:
    """Ask the vendor what it actually serves. Model ids rot; never hardcode a guess."""
    if provider_key == "local":
        with urllib.request.urlopen("http://127.0.0.1:11434/api/tags", timeout=10) as response:
            tags = json.loads(response.read().decode("utf-8"))
        return sorted(entry.get("name", "") for entry in tags.get("models", []))

    spec = BY_KEY.get(provider_key)
    if spec is None:
        return []
    key = os.environ.get(spec.key_env, "").strip()
    if not key:
        return []

    if spec.shape == "anthropic":
        req = urllib.request.Request(
            "https://api.anthropic.com/v1/models?limit=100",
            headers={"x-api-key": key, "anthropic-version": "2023-06-01"},
        )
    else:
        base = spec.endpoint.split("/chat/completions")[0]
        req = urllib.request.Request(f"{base}/models", headers={"Authorization": f"Bearer {key}"})

    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            body = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        if error.code in (401, 403):
            raise SystemExit(
                f"{spec.label} rejected the credential in {spec.key_env} "
                f"(HTTP {error.code}). The key is present but not accepted."
            ) from None
        raise SystemExit(f"{spec.label} answered HTTP {error.code} to a model listing") from None
    except urllib.error.URLError as error:
        raise SystemExit(f"{spec.label} unreachable: {error.reason}") from None
    return sorted(entry.get("id", "") for entry in body.get("data", []) if entry.get("id"))


def _load_arena_env() -> None:
    """The page's lamp must read the same keys the run does: the same seat the
    Conductor uses (shell, ~/.env, the lab's .env, the arena's .env).

    Presence only is ever reported. The value never leaves this process."""
    from run_event import seat_keys

    seat_keys()


if __name__ == "__main__":
    _load_arena_env()
    if len(sys.argv) > 2 and sys.argv[1] == "--models":
        print(json.dumps(models(sys.argv[2]), indent=2))
    else:
        print(json.dumps(available(), indent=2))
