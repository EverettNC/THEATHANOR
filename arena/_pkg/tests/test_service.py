import json
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from harness.providers import MockProvider
from harness.service import HarnessService, make_server
from fixtures import contract_fields


class BlockingProvider:
    def __init__(self, entered, release):
        self.entered = entered
        self.release = release

    def reason(self, *, system, request, model):
        Path(self.entered).touch()
        deadline = time.monotonic() + 5
        while not Path(self.release).exists() and time.monotonic() < deadline:
            time.sleep(0.01)
        return "late response"


class ServiceTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / "harness.json").write_text(json.dumps({
            **contract_fields(),
            "manifest_version": 1,
            "being_id": "service-test-being",
            "name": "Service Test Being",
            "identity": "Anonymous fixture",
            "capabilities": ["observe"],
            "talents": ["testing"],
            "skills": ["inspection"],
            "permissions": ["request_reasoning"],
            "memory_sink": "memory.jsonl",
        }), encoding="utf-8")
        self.service = HarnessService()
        self.server = make_server("127.0.0.1", 0, self.service)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(5)
        self.temp.cleanup()

    def call(self, method, path, body=None):
        data = None if body is None else json.dumps(body).encode()
        request = urllib.request.Request(self.base + path, data=data, method=method,
                                         headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(request, timeout=5) as response:
                return response.status, json.load(response)
        except urllib.error.HTTPError as error:
            return error.code, json.load(error)

    def mount(self):
        status, body = self.call("POST", "/mount", {"target": str(self.root)})
        self.assertEqual(status, 201)
        return body["mount_id"]

    def test_mount_inspect_event_and_unmount(self):
        mount_id = self.mount()
        status, inspected = self.call("GET", f"/mounts/{mount_id}")
        self.assertEqual(status, 200)
        self.assertEqual(inspected["being"]["capabilities"], ["observe"])

        status, result = self.call("POST", f"/mounts/{mount_id}/event", {
            "request": "Inspect locally", "model": "local-test",
        })
        self.assertEqual(status, 200)
        self.assertTrue(result["event_state_purged"])
        self.assertIn("Inspect locally", result["response"])
        self.assertFalse(result["accepted_by_being"])
        self.assertFalse(self.root.joinpath("memory.jsonl").exists())

        status, body = self.call("DELETE", f"/mounts/{mount_id}")
        self.assertEqual((status, body["unmounted"]), (200, True))
        self.assertEqual(self.call("GET", f"/mounts/{mount_id}")[0], 404)

    def test_rejected_event_is_not_persisted(self):
        mount_id = self.mount()
        status, result = self.call("POST", f"/mounts/{mount_id}/event", {
            "request": "Do not retain", "accept": False,
        })
        self.assertEqual(status, 200)
        self.assertFalse(result["accepted_by_being"])
        self.assertFalse((self.root / "memory.jsonl").exists())

    def test_cancel_blocks_late_response_from_memory(self):
        entered = str(self.root / "provider-entered")
        release = str(self.root / "provider-release")
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(5)
        service = HarnessService(provider_factory=lambda name: BlockingProvider(entered, release))
        self.server = make_server("127.0.0.1", 0, service)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"
        mount_id = self.mount()
        outcome = []
        worker = threading.Thread(target=lambda: outcome.append(self.call(
            "POST", f"/mounts/{mount_id}/event", {"request": "Wait"})))
        worker.start()
        deadline = time.monotonic() + 2
        while not Path(entered).exists() and time.monotonic() < deadline:
            time.sleep(0.01)
        self.assertTrue(Path(entered).exists())
        status, cancelled = self.call("POST", f"/mounts/{mount_id}/cancel", {})
        self.assertEqual((status, cancelled["cancelled"]), (200, True))
        Path(release).touch()
        worker.join(5)
        self.assertEqual(outcome[0][0], 409)
        self.assertFalse((self.root / "memory.jsonl").exists())

    def test_bad_requests_are_json_errors(self):
        status, body = self.call("POST", "/mount", {})
        self.assertEqual(status, 400)
        self.assertIn("target", body["error"])
        self.assertEqual(self.call("GET", "/mounts/not-there")[0], 404)


if __name__ == "__main__":
    unittest.main()
