from __future__ import annotations

import json
import os
import urllib.request
from urllib.parse import urlsplit
from dataclasses import dataclass, field
from typing import Iterable, Iterator, Mapping, Protocol


@dataclass(frozen=True)
class RetentionMetadata:
    """A disclosure, not a promise made by the harness on a provider's behalf."""
    location: str
    policy: str
    evidence: str | None = None

    @property
    def no_retention_verified(self) -> bool:
        return self.policy == "none" and bool(self.evidence)


class Provider(Protocol):
    retention: RetentionMetadata
    def reason(self, *, system: str, request: str, model: str) -> str: ...
    def stream(self, *, system: str, request: str, model: str) -> Iterable[str]: ...


@dataclass
class MockProvider:
    retention: RetentionMetadata = field(default_factory=lambda: RetentionMetadata("local", "none", "in-memory test provider"))

    def reason(self, *, system: str, request: str, model: str) -> str:
        return f"[{model}] Temporary reasoning for: {request}"

    def stream(self, *, system: str, request: str, model: str) -> Iterator[str]:
        yield self.reason(system=system, request=request, model=model)


@dataclass
class OpenAICompatibleProvider:
    endpoint_env: str = "HARNESS_LLM_URL"
    key_env: str = "HARNESS_LLM_KEY"
    timeout: float = 60.0
    require_key: bool = True
    require_https: bool = True
    max_response_bytes: int = 4_194_304
    retention: RetentionMetadata = field(default_factory=lambda: RetentionMetadata("remote", "provider-controlled"))

    def _configuration(self) -> tuple[str, str | None]:
        endpoint = os.environ.get(self.endpoint_env)
        key = os.environ.get(self.key_env)
        if not endpoint or (self.require_key and not key):
            required = self.endpoint_env + (f" and {self.key_env}" if self.require_key else "")
            raise RuntimeError(f"Set {required}")
        scheme = urlsplit(endpoint).scheme.lower()
        if self.require_https and scheme != "https":
            raise RuntimeError("Remote provider endpoint must use HTTPS")
        if not self.require_https and scheme not in {"http", "https"}:
            raise RuntimeError("Provider endpoint must use HTTP or HTTPS")
        return endpoint, key

    def _request(self, *, system: str, request: str, model: str, stream: bool):
        endpoint, key = self._configuration()
        payload = json.dumps({
            "model": model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": request},
            ],
            "store": False,
            "stream": stream,
        }).encode("utf-8")
        headers = {"Content-Type": "application/json"}
        if key:
            headers["Authorization"] = f"Bearer {key}"
        req = urllib.request.Request(
            endpoint, data=payload, method="POST", headers=headers,
        )
        return urllib.request.urlopen(req, timeout=self.timeout)

    def reason(self, *, system: str, request: str, model: str) -> str:
        with self._request(system=system, request=request, model=model, stream=False) as response:
            raw = response.read(self.max_response_bytes + 1)
            if len(raw) > self.max_response_bytes:
                raise RuntimeError("Provider response exceeded the size limit")
            body = json.loads(raw.decode("utf-8"))
        return body["choices"][0]["message"]["content"]

    def stream(self, *, system: str, request: str, model: str) -> Iterator[str]:
        with self._request(system=system, request=request, model=model, stream=True) as response:
            received = 0
            for raw_line in response:
                received += len(raw_line)
                if received > self.max_response_bytes:
                    raise RuntimeError("Provider stream exceeded the size limit")
                line = raw_line.decode("utf-8").strip()
                if not line or line.startswith(":"):
                    continue
                if line.startswith("data:"):
                    line = line[5:].strip()
                if line == "[DONE]":
                    return
                content = json.loads(line)["choices"][0].get("delta", {}).get("content")
                if content:
                    yield content


@dataclass
class LocalProvider(OpenAICompatibleProvider):
    """OpenAI-compatible local inference (Ollama, llama.cpp, vLLM, etc.)."""
    endpoint_env: str = "HARNESS_LOCAL_LLM_URL"
    key_env: str = "HARNESS_LOCAL_LLM_KEY"
    require_key: bool = False
    require_https: bool = False
    retention: RetentionMetadata = field(default_factory=lambda: RetentionMetadata("local", "owner-controlled"))


LocalOpenAICompatibleProvider = LocalProvider


class ProviderRouter:
    """Route ``provider:model`` (or ``provider/model``) and fail over in order."""

    def __init__(self, providers: Mapping[str, Provider], *, default: str,
                 fallbacks: Iterable[str] = (), allow_location_change: bool = False) -> None:
        self.providers = dict(providers)
        self.default = default
        self.fallbacks = tuple(fallbacks)
        self.allow_location_change = allow_location_change
        missing = [name for name in (default, *self.fallbacks) if name not in self.providers]
        if missing:
            raise ValueError(f"Unknown provider(s): {', '.join(missing)}")

    def _route(self, model: str) -> tuple[str, str]:
        for separator in (":", "/"):
            name, found, routed_model = model.partition(separator)
            if found and name in self.providers:
                if not routed_model:
                    raise ValueError("Model name cannot be empty")
                return name, routed_model
        return self.default, model

    def _candidates(self, model: str):
        primary, routed_model = self._route(model)
        primary_location = self.providers[primary].retention.location
        for name in dict.fromkeys((primary, *self.fallbacks)):
            if (name != primary and not self.allow_location_change
                    and self.providers[name].retention.location != primary_location):
                continue
            yield name, self.providers[name], routed_model

    @property
    def retention(self) -> RetentionMetadata:
        return self.providers[self.default].retention

    def retention_for(self, model: str) -> RetentionMetadata:
        return self.providers[self._route(model)[0]].retention

    def reason(self, *, system: str, request: str, model: str) -> str:
        errors = []
        for name, provider, routed_model in self._candidates(model):
            try:
                return provider.reason(system=system, request=request, model=routed_model)
            except Exception as error:
                errors.append((name, error))
        detail = ", ".join(name for name, _ in errors)
        raise RuntimeError(f"All providers failed: {detail}") from errors[-1][1]

    def stream(self, *, system: str, request: str, model: str) -> Iterator[str]:
        errors = []
        for name, provider, routed_model in self._candidates(model):
            emitted = False
            try:
                stream = getattr(provider, "stream", None)
                chunks = stream(system=system, request=request, model=routed_model) if stream else (provider.reason(system=system, request=request, model=routed_model),)
                for chunk in chunks:
                    emitted = True
                    yield chunk
                return
            except Exception as error:
                if emitted:
                    raise
                errors.append((name, error))
        detail = ", ".join(name for name, _ in errors)
        raise RuntimeError(f"All providers failed: {detail}") from errors[-1][1]
