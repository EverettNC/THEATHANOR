"""Distribution metadata and installed-command contract tests."""

from __future__ import annotations

import contextlib
import io
import tomllib
import unittest
from pathlib import Path
from unittest.mock import patch

from harness import cli, service


ROOT = Path(__file__).resolve().parents[1]


class PackageMetadataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.configuration = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))

    def test_declares_supported_python_and_no_runtime_dependencies(self) -> None:
        project = self.configuration["project"]
        self.assertEqual(project["requires-python"], ">=3.11")
        self.assertEqual(project["dependencies"], [])

    def test_console_entry_points_resolve_to_callable_mains(self) -> None:
        scripts = self.configuration["project"]["scripts"]
        self.assertEqual(scripts["universal-harness"], "harness.cli:main")
        self.assertEqual(scripts["universal-harness-service"], "harness.service:main")
        self.assertTrue(callable(cli.main))
        self.assertTrue(callable(service.main))

    def test_only_the_harness_package_is_shipped(self) -> None:
        self.assertEqual(self.configuration["tool"]["setuptools"]["packages"], ["harness"])

    def test_cli_entry_point_exposes_help(self) -> None:
        output = io.StringIO()
        with patch("sys.argv", ["universal-harness", "--help"]), contextlib.redirect_stdout(output):
            with self.assertRaises(SystemExit) as exit_context:
                cli.main()
        self.assertEqual(exit_context.exception.code, 0)
        self.assertIn("inspect", output.getvalue())
        self.assertIn("event", output.getvalue())

    def test_service_entry_point_exposes_loopback_default(self) -> None:
        output = io.StringIO()
        with patch("sys.argv", ["universal-harness-service", "--help"]), contextlib.redirect_stdout(output):
            with self.assertRaises(SystemExit) as exit_context:
                service.main()
        self.assertEqual(exit_context.exception.code, 0)
        self.assertIn("--host", output.getvalue())
        signature_default = service.make_server.__defaults__
        self.assertIsNotNone(signature_default)
        self.assertEqual(signature_default[0], "127.0.0.1")


if __name__ == "__main__":
    unittest.main()
