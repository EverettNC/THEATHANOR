import io
import json
import os
import unittest
from unittest.mock import patch

from harness.providers import LocalProvider, MockProvider, OpenAICompatibleProvider, ProviderRouter, RetentionMetadata


class Response(io.BytesIO):
    def __enter__(self): return self
    def __exit__(self, *args): self.close()


class RecordingProvider:
    retention = RetentionMetadata("local", "none", "test")
    def __init__(self, result="ok", error=None): self.result, self.error, self.models = result, error, []
    def reason(self, *, system, request, model):
        self.models.append(model)
        if self.error: raise self.error
        return self.result
    def stream(self, **kwargs): yield self.reason(**kwargs)


class ProviderTests(unittest.TestCase):
    def test_router_is_provider_neutral_and_strips_prefix(self):
        local = RecordingProvider()
        router = ProviderRouter({"mock": MockProvider(), "local": local}, default="mock")
        self.assertEqual(router.reason(system="s", request="r", model="local:brain"), "ok")
        self.assertEqual(local.models, ["brain"])

    def test_router_falls_back_after_failure(self):
        router = ProviderRouter({"primary": RecordingProvider(error=TimeoutError("late")), "backup": RecordingProvider("fallback")}, default="primary", fallbacks=("backup",))
        self.assertEqual(router.reason(system="s", request="r", model="m"), "fallback")

    def test_stream_falls_back_before_first_chunk(self):
        router = ProviderRouter({"a": RecordingProvider(error=ConnectionError("offline")), "b": RecordingProvider("chunk")}, default="a", fallbacks=("b",))
        self.assertEqual(list(router.stream(system="s", request="r", model="m")), ["chunk"])

    def test_fallback_cannot_silently_change_destination_location(self):
        local = RecordingProvider(error=ConnectionError("offline"))
        remote = RecordingProvider("must not receive request")
        remote.retention = RetentionMetadata("remote", "provider-controlled")
        router = ProviderRouter({"local": local, "remote": remote}, default="local", fallbacks=("remote",))
        with self.assertRaisesRegex(RuntimeError, "All providers failed"):
            router.reason(system="s", request="private", model="m")
        self.assertEqual(remote.models, [])
        allowed = ProviderRouter({"local": local, "remote": remote}, default="local",
                                 fallbacks=("remote",), allow_location_change=True)
        self.assertEqual(allowed.reason(system="s", request="approved", model="m"), "must not receive request")

    @patch.dict(os.environ, {"HARNESS_LOCAL_LLM_URL": "http://localhost/v1/chat"}, clear=True)
    @patch("urllib.request.urlopen")
    def test_local_provider_needs_no_key_and_honors_timeout(self, urlopen):
        urlopen.return_value = Response(json.dumps({"choices": [{"message": {"content": "local"}}]}).encode())
        self.assertEqual(LocalProvider(timeout=2.5).reason(system="s", request="r", model="m"), "local")
        self.assertEqual(urlopen.call_args.kwargs["timeout"], 2.5)
        self.assertNotIn("Authorization", urlopen.call_args.args[0].headers)

    @patch.dict(os.environ, {"HARNESS_LLM_URL": "https://example.test", "HARNESS_LLM_KEY": "secret"}, clear=True)
    @patch("urllib.request.urlopen")
    def test_openai_stream_parses_sse_and_disables_storage(self, urlopen):
        urlopen.return_value = Response(b'data: {"choices":[{"delta":{"content":"a"}}]}\n\ndata: {"choices":[{"delta":{"content":"b"}}]}\n\ndata: [DONE]\n\n')
        provider = OpenAICompatibleProvider()
        self.assertEqual(list(provider.stream(system="s", request="r", model="m")), ["a", "b"])
        payload = json.loads(urlopen.call_args.args[0].data)
        self.assertTrue(payload["stream"])
        self.assertFalse(payload["store"])

    def test_retention_is_disclosed_but_not_overclaimed(self):
        self.assertFalse(OpenAICompatibleProvider().retention.no_retention_verified)
        self.assertTrue(MockProvider().retention.no_retention_verified)

    @patch.dict(os.environ, {"HARNESS_LLM_URL": "http://remote.example/chat", "HARNESS_LLM_KEY": "secret"}, clear=True)
    def test_remote_provider_rejects_insecure_transport(self):
        with self.assertRaisesRegex(RuntimeError, "HTTPS"):
            OpenAICompatibleProvider().reason(system="s", request="r", model="m")


if __name__ == "__main__": unittest.main()
