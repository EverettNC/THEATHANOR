import os
import tempfile
import unittest
from pathlib import Path

from harness.discovery import DiscoveryError, InterfaceSurfaceProbe, ProcessSurfaceProbe, RuntimeSurfaceProbe, UniversalDiscovery


class PassiveDiscoveryTests(unittest.TestCase):
    def test_runtime_probe_inspects_executable_without_running_it(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            marker = root / "marker"
            executable = root / "anything"
            executable.write_text(f"#!/bin/sh\ntouch {marker}\n", encoding="utf-8")
            executable.chmod(0o700)

            result = RuntimeSurfaceProbe().discover(root)

            self.assertEqual(result["discovery"]["executable_file_count"], 1)
            self.assertEqual(result["capabilities"], [])
            self.assertFalse(marker.exists())
            with self.assertRaises(DiscoveryError):
                UniversalDiscovery().mount(root)

    @unittest.skipUnless(Path("/proc/self/cwd").exists(), "requires procfs")
    def test_process_probe_associates_process_by_cwd_without_reading_command(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            fake_proc = root.parent / f"fake-proc-{root.name}"
            fake_process = fake_proc / "123"
            fake_process.mkdir(parents=True)
            os.symlink(root, fake_process / "cwd")
            try:
                result = ProcessSurfaceProbe(fake_proc).discover(root)
                self.assertEqual(result["discovery"]["mounted_process_count"], 1)
                self.assertNotIn("command", result["discovery"])
            finally:
                (fake_process / "cwd").unlink()
                fake_process.rmdir()
                fake_proc.rmdir()

    def test_interface_probe_only_observes_filesystem_ipc(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            os.mkfifo(root / "channel")
            result = InterfaceSurfaceProbe().discover(root)
            self.assertEqual(result["discovery"]["fifo_count"], 1)
            self.assertEqual(result["discovery"]["unix_socket_count"], 0)
            self.assertEqual(result["capabilities"], [])


if __name__ == "__main__":
    unittest.main()
