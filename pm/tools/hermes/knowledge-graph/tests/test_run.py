"""Behavioral tests for the deterministic knowledge-graph launcher."""

from __future__ import annotations

import json
import fcntl
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "run.py"
ROOT = Path(__file__).resolve().parents[5]


class DryRunTests(unittest.TestCase):
    def test_dry_run_prints_the_full_sunday_codex_command_without_running_it(self) -> None:
        """A missing --json/--sandbox/result target would make this fail."""
        completed = subprocess.run(
            [sys.executable, str(SCRIPT), "--dry-run", "--now", "2026-07-26T03:04:05Z"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )

        self.assertEqual(completed.returncode, 0, completed.stderr)
        payload = json.loads(completed.stdout)
        root = ROOT
        result_path = root / "pm/tools/hermes/knowledge-graph/runs/2026-07-26/20260726T030405Z.result.json"
        self.assertEqual(payload["runId"], "20260726T030405Z")
        self.assertEqual(payload["mode"], "full")
        self.assertEqual(
            payload["argv"],
            [
                "codex",
                "exec",
                "--json",
                "--sandbox",
                "workspace-write",
                "--output-last-message",
                str(result_path),
                "Read pm/tools/hermes/knowledge-graph/prompt.md and follow it. "
                "Runtime context: {\"eventLogPath\": \"%s\", \"mode\": \"full\", "
                "\"repositories\": [{\"branch\": \"dev\", \"name\": \"heymoa-server\", "
                "\"path\": \"/home/soma/Project/heymoa-server\"}, {\"branch\": \"dev\", "
                "\"name\": \"heymoa-web\", \"path\": \"/home/soma/Project/heymoa-web\"}, "
                "{\"branch\": \"dev\", \"name\": \"heymoa-ai\", "
                "\"path\": \"/home/soma/Project/heymoa-ai\"}], \"resultPath\": \"%s\", "
                "\"resultSchemaPath\": \"pm/tools/hermes/knowledge-graph/result.schema.json\", "
                "\"runId\": \"20260726T030405Z\", \"stagingRoot\": "
                "\"pm/tools/hermes/knowledge-graph/graphs/.staging/20260726T030405Z\"}."
                % (
                    root / "pm/tools/hermes/knowledge-graph/logs/2026-07-26/20260726T030405Z.events.jsonl",
                    result_path,
                ),
            ],
        )

    def test_dry_run_rejects_a_repository_path_or_branch_other_than_the_three_dev_inputs(self) -> None:
        """Accepting a non-dev source would let the graph describe the wrong code."""
        for field, invalid_value in (("branch", "main"), ("path", "/tmp/heymoa-server")):
            with self.subTest(field=field):
                config = self._valid_config()
                config["repositories"][0][field] = invalid_value

                completed = self._run_with_config(config)

                self.assertEqual(completed.returncode, 2)
                self.assertIn("repositories must be exactly", completed.stderr)

    def test_dry_run_rejects_an_output_directory_outside_the_docs_root(self) -> None:
        """Allowing this path would make the docs repository cease to be the single output source."""
        config = self._valid_config()
        config["output_root"] = "/tmp/knowledge-graph-results"

        completed = self._run_with_config(config)

        self.assertEqual(completed.returncode, 2)
        self.assertIn("must be inside the docs root", completed.stderr)

    def test_dry_run_rejects_substituted_approved_contract_paths(self) -> None:
        """Using another in-repository contract could direct Codex to an unreviewed contract."""
        for field, substituted_path in (
            ("prompt_path", "automation/knowledge-graph/alternate-prompt.md"),
            ("result_schema_path", "automation/knowledge-graph/alternate-result.schema.json"),
        ):
            with self.subTest(field=field):
                config = self._valid_config()
                config[field] = substituted_path

                completed = self._run_with_config(config)

                self.assertEqual(completed.returncode, 2)
                self.assertIn(f"{field} must be exactly", completed.stderr)

    def test_dry_run_rejects_event_prompt_and_schema_paths_outside_docs(self) -> None:
        """An outside path could leak logs or replace the reviewed launcher contract."""
        for field in ("event_log_root", "prompt_path", "result_schema_path"):
            with self.subTest(field=field):
                config = self._valid_config()
                config[field] = "/tmp/outside-docs"

                completed = self._run_with_config(config)

                self.assertEqual(completed.returncode, 2)
                self.assertIn("must be inside the docs root", completed.stderr)

    def test_dry_run_never_invokes_the_codex_executable(self) -> None:
        """Launching Codex in dry-run would turn a safe inspection into a state-changing operation."""
        with tempfile.TemporaryDirectory() as directory:
            marker = Path(directory) / "codex-invoked"
            environment = self._fake_codex_environment(Path(directory), marker)

            completed = subprocess.run(
                [sys.executable, str(SCRIPT), "--dry-run", "--now", "2026-07-26T03:04:05Z"],
                cwd=ROOT,
                capture_output=True,
                text=True,
                env=environment,
            )
            self.assertFalse(marker.exists())

        self.assertEqual(completed.returncode, 0, completed.stderr)

    def test_second_run_for_the_same_second_fails_without_replacing_the_first_result(self) -> None:
        """Reusing a run ID must not let a later run overwrite an earlier result."""
        config = self._valid_config()
        config["output_root"] = "pm/tools/hermes/knowledge-graph/test-runs"
        config["event_log_root"] = "pm/tools/hermes/knowledge-graph/test-logs"
        output_root = ROOT / "pm/tools/hermes/knowledge-graph/test-runs"
        event_root = ROOT / "pm/tools/hermes/knowledge-graph/test-logs"
        shutil.rmtree(output_root, ignore_errors=True)
        shutil.rmtree(event_root, ignore_errors=True)
        try:
            with tempfile.TemporaryDirectory() as directory:
                marker = Path(directory) / "codex-invocations"
                environment = self._fake_codex_environment(Path(directory), marker)

                first = self._run_with_config(
                    config,
                    dry_run=False,
                    now="2026-07-26T03:04:05Z",
                    env=environment,
                )
                second = self._run_with_config(
                    config,
                    dry_run=False,
                    now="2026-07-26T03:04:05Z",
                    env=environment,
                )

                self.assertEqual(first.returncode, 0, first.stderr)
                self.assertEqual(second.returncode, 2)
                self.assertIn("result path already exists", second.stderr)
                self.assertEqual(marker.read_text(encoding="utf-8"), "1")
        finally:
            shutil.rmtree(output_root, ignore_errors=True)
            shutil.rmtree(event_root, ignore_errors=True)

    def test_an_existing_flock_prevents_a_second_launcher_from_starting(self) -> None:
        """Ignoring this lock would allow two Codex runs to publish the same graph."""
        lock_path = ROOT / "pm/tools/hermes/knowledge-graph/runs/run.lock"
        lock_path.parent.mkdir(parents=True, exist_ok=True)
        with lock_path.open("a+", encoding="utf-8") as lock_file:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            try:
                completed = subprocess.run(
                    [sys.executable, str(SCRIPT)],
                    cwd=ROOT,
                    capture_output=True,
                    text=True,
                )
            finally:
                fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)
        lock_path.unlink(missing_ok=True)

        self.assertEqual(completed.returncode, 2)
        self.assertIn("another knowledge-graph run is already active", completed.stderr)

    def test_dry_run_uses_date_partitioned_paths_without_config_or_environment_secrets(self) -> None:
        """Dropping the date partition or inserting a token into a path would be a logging bug."""
        completed = subprocess.run(
            [sys.executable, str(SCRIPT), "--dry-run", "--now", "2026-07-27T03:04:05Z"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            env={"PATH": os.environ["PATH"], "KNOWLEDGE_GRAPH_TOKEN": "do-not-log-me"},
        )

        self.assertEqual(completed.returncode, 0, completed.stderr)
        payload = json.loads(completed.stdout)
        self.assertEqual(payload["mode"], "incremental")
        self.assertEqual(
            payload["eventLogPath"],
            str(
                ROOT
                / "pm/tools/hermes/knowledge-graph/logs/2026-07-27/20260727T030405Z.events.jsonl"
            ),
        )
        self.assertNotIn("do-not-log-me", payload["eventLogPath"])
        self.assertNotIn("do-not-log-me", payload["resultPath"])

    def test_sunday_mode_and_log_date_follow_asia_seoul_at_the_utc_boundary(self) -> None:
        """Using UTC here would skip the required Sunday full analysis for seven Seoul hours."""
        completed = subprocess.run(
            [sys.executable, str(SCRIPT), "--dry-run", "--now", "2026-07-25T17:04:05Z"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )

        self.assertEqual(completed.returncode, 0, completed.stderr)
        payload = json.loads(completed.stdout)
        self.assertEqual(payload["mode"], "full")
        self.assertIn("/logs/2026-07-26/", payload["eventLogPath"])

    @staticmethod
    def _valid_config() -> dict[str, object]:
        return {
            "repositories": [
                {
                    "name": "heymoa-server",
                    "path": "/home/soma/Project/heymoa-server",
                    "branch": "dev",
                },
                {
                    "name": "heymoa-web",
                    "path": "/home/soma/Project/heymoa-web",
                    "branch": "dev",
                },
                {
                    "name": "heymoa-ai",
                    "path": "/home/soma/Project/heymoa-ai",
                    "branch": "dev",
                },
            ],
            "prompt_path": "pm/tools/hermes/knowledge-graph/prompt.md",
            "result_schema_path": "pm/tools/hermes/knowledge-graph/result.schema.json",
            "output_root": "pm/tools/hermes/knowledge-graph/runs",
            "event_log_root": "pm/tools/hermes/knowledge-graph/logs",
        }

    @staticmethod
    def _fake_codex_environment(directory: Path, marker: Path) -> dict[str, str]:
        executable = directory / "codex"
        executable.write_text(
            f"#!{sys.executable}\n"
            "from pathlib import Path\n"
            "import sys\n"
            f"marker = Path({str(marker)!r})\n"
            "marker.write_text(marker.read_text() + '1' if marker.exists() else '1', encoding='utf-8')\n"
            "result_path = Path(sys.argv[sys.argv.index('--output-last-message') + 1])\n"
            "result_path.parent.mkdir(parents=True, exist_ok=True)\n"
            "result_path.write_text('{\\\"status\\\": \\\"ok\\\"}', encoding='utf-8')\n",
            encoding="utf-8",
        )
        executable.chmod(0o755)
        return {"PATH": str(directory)}

    def _run_with_config(
        self,
        config: dict[str, object],
        *,
        dry_run: bool = True,
        now: str | None = None,
        env: dict[str, str] | None = None,
    ) -> subprocess.CompletedProcess[str]:
        with tempfile.TemporaryDirectory() as directory:
            config_path = Path(directory) / "config.json"
            config_path.write_text(json.dumps(config), encoding="utf-8")
            command = [sys.executable, str(SCRIPT)]
            if dry_run:
                command.append("--dry-run")
            if now:
                command.extend(["--now", now])
            command.extend(["--config", str(config_path)])
            return subprocess.run(
                command,
                cwd=ROOT,
                capture_output=True,
                text=True,
                env=env,
            )


if __name__ == "__main__":
    unittest.main()
